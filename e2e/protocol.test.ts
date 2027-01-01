import assert from "node:assert/strict";
import { execFile, spawn, type ChildProcess } from "node:child_process";
import { after, before, test } from "node:test";
import { promisify } from "node:util";
import { createPublicClient, createWalletClient, http, nonceManager, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import { bscTestnet } from "viem/chains";
import { factoryAbi, tokenAbi } from "../src/protocol/abi.ts";
import { cancelKey, claimKey, masterSeed } from "../src/protocol/keys.ts";
import { fundingCents } from "../src/domain/handoff.ts";
import { CANCEL_FEE, CLAIM_FEE, GAS_BNB, type PayRequest } from "../src/protocol/relay.ts";
import { signCancel, signClaim, signDelegation, signerOf } from "../src/protocol/sign.ts";
import { payMessage, signReturn, testZecAbi, toZats } from "../src/protocol/test-zec.ts";
import { toTokenUnits, vaultAddress, type Deployment } from "../src/protocol/vault.ts";
import { createRelayer } from "../src/server/relayer.ts";

const PORT = 8597;
const rpc = `http://127.0.0.1:${PORT}`;
const ANVIL_KEY: Hex = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const transport = http(rpc);
const reader = createPublicClient({ chain: bscTestnet, transport, pollingInterval: 50 });
const wallet = createWalletClient({
  account: privateKeyToAccount(ANVIL_KEY),
  chain: bscTestnet,
  transport,
});
const seed = masterSeed(new Uint8Array(64).fill(9));
const now = () => BigInt(Math.floor(Date.now() / 1000));

let anvil: ChildProcess;
let deployment: Deployment;
let relayer: ReturnType<typeof createRelayer>;

const usdt = (owner: Address) =>
  reader.readContract({ address: deployment.token, abi: tokenAbi, functionName: "balanceOf", args: [owner] });

const banker = createWalletClient({
  account: privateKeyToAccount("0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d", { nonceManager }),
  chain: bscTestnet,
  transport,
});

const fund = async (vault: Address, netCents: number) => {
  const hash = await banker.writeContract({
    address: deployment.token,
    abi: tokenAbi,
    functionName: "mint",
    args: [vault, toTokenUnits(fundingCents(netCents))],
  });
  await reader.waitForTransactionReceipt({ hash });
};

const zecOf = (owner: Address) =>
  reader.readContract({ address: deployment.zec, abi: testZecAbi, functionName: "balanceOf", args: [owner] });

const payRequest = async (owner: PrivateKeyAccount, vault: Address, cents: number): Promise<PayRequest> => {
  const nonce = await reader.readContract({
    address: deployment.zec,
    abi: testZecAbi,
    functionName: "payNonces",
    args: [owner.address],
  });
  const deadline = now() + BigInt(120);
  const message = payMessage(deployment, { vault, zats: toZats(cents), nonce, deadline });
  const signature = await owner.signMessage({ message });
  return { kind: "pay", owner: owner.address, vault, cents, deadline: Number(deadline), signature };
};

const nonceOf = (vault: Address) =>
  reader.readContract({ address: deployment.factory, abi: factoryAbi, functionName: "nonces", args: [vault] });

const openLink = async (index: number, answer: string | null, netCents = 1000) => {
  const cancel = cancelKey(seed, index);
  const cancelSigner = signerOf(cancel);
  const claim = await claimKey(`secret-${index}`, answer);
  const terms = { minClaimAmount: toTokenUnits(netCents), expiresAt: now() + BigInt(3600) };
  const delegationSig = await signDelegation(deployment, cancel, signerOf(claim), terms);
  const vault = vaultAddress(deployment, cancelSigner);
  return { cancel, cancelSigner, claim, terms, delegationSig, vault };
};

type Link = Awaited<ReturnType<typeof openLink>>;

const claimRequest = async (link: Link, recipient: Address, key = link.claim) =>
  signClaim(deployment, key, {
    ...link.terms,
    cancelSigner: link.cancelSigner,
    delegationSig: link.delegationSig,
    recipient,
    nonce: await nonceOf(link.vault),
    deadline: now() + BigInt(120),
  });

const newcomer = () => signerOf(generatePrivateKey());

before(async () => {
  anvil = spawn("anvil", ["--port", String(PORT), "--chain-id", "97", "--silent"], { stdio: "ignore" });
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await reader.getChainId().catch(() => null)) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const deploy = async (script: string, env: Record<string, string>, name: string) => {
    const { stdout } = await promisify(execFile)(
      "forge",
      ["script", `contracts/script/${script}.s.sol`, "--rpc-url", rpc, "--broadcast"],
      { env: { ...process.env, DEPLOYER_PRIVATE_KEY: ANVIL_KEY, NEXT_PUBLIC_BSC_RPC_URL: rpc, ...env } },
    );
    return (key: string) =>
      new RegExp(`${key}=(0x[0-9a-fA-F]{40})`).exec(stdout)?.[1] as Address ?? assert.fail(name);
  };
  const base = await deploy("Deploy", {}, "base contracts");
  const factory = base("NEXT_PUBLIC_VAULT_FACTORY_ADDRESS");
  const token = base("NEXT_PUBLIC_USDT_ADDRESS");
  const extra = await deploy(
    "DeployTestZec",
    { NEXT_PUBLIC_VAULT_FACTORY_ADDRESS: factory, NEXT_PUBLIC_USDT_ADDRESS: token },
    "test zec",
  );
  deployment = { chainId: 97, factory, token, zec: extra("NEXT_PUBLIC_TEST_ZEC_ADDRESS") };
  relayer = createRelayer({ deployment, reader, wallet });
});

after(() => anvil.kill());

test("the browser predicts the same vault address as the contract", async () => {
  for (const isFallback of [false, true]) {
    const signer = signerOf(cancelKey(seed, 0));
    const onChain = await reader.readContract({
      address: deployment.factory,
      abi: factoryAbi,
      functionName: "vaultOf",
      args: [signer, deployment.token, isFallback],
    });
    assert.equal(vaultAddress(deployment, signer, isFallback), onChain);
  }
});

test("a wallet with no BNB claims net USDT and gas", async () => {
  const link = await openLink(1, null);
  await fund(link.vault, 1000);
  const recipient = newcomer();
  assert.equal(await reader.getBalance({ address: recipient }), BigInt(0));

  const fees = await usdt(wallet.account.address);
  const result = await relayer.relay(await claimRequest(link, recipient));
  assert.equal(result.ok, true);
  assert.equal(await usdt(recipient), toTokenUnits(1000));
  assert.equal(await reader.getBalance({ address: recipient }), GAS_BNB);
  assert.equal(await usdt(wallet.account.address), fees + CLAIM_FEE);
  assert.equal(await usdt(link.vault), BigInt(0));

  assert.deepEqual(await relayer.relay(await claimRequest(link, recipient)), { ok: false, reason: "not-funded" });
});

test("a locked link opens only with the right answer", async () => {
  const link = await openLink(2, "Rex");
  await fund(link.vault, 1000);
  const recipient = newcomer();
  const guess = await claimKey("secret-2", "max");
  assert.deepEqual(await relayer.relay(await claimRequest(link, recipient, guess)), {
    ok: false,
    reason: "bad-signature",
  });
  assert.equal((await relayer.relay(await claimRequest(link, recipient, await claimKey("secret-2", " rex ")))).ok, true);
});

test("the sender revokes with nothing but the wallet signature, and the old claim dies", async () => {
  const link = await openLink(3, null);
  await fund(link.vault, 500);
  const stale = await claimRequest(link, newcomer());

  const restored = cancelKey(masterSeed(new Uint8Array(64).fill(9)), 3);
  const recipient = newcomer();
  const result = await relayer.relay(
    await signCancel(deployment, restored, {
      recipient,
      nonce: await nonceOf(link.vault),
      deadline: now() + BigInt(120),
    }),
  );
  assert.equal(result.ok, true);
  assert.equal(await usdt(recipient), toTokenUnits(540) - CANCEL_FEE);
  assert.equal((await relayer.relay(stale)).ok, false);

  await fund(link.vault, 500);
  assert.deepEqual(await relayer.relay(stale), { ok: false, reason: "bad-signature" });
});

test("the relayer spends no gas on unfunded, late or tampered requests", async () => {
  const link = await openLink(4, null);
  const recipient = newcomer();
  const spent = await reader.getBalance({ address: wallet.account.address });
  const nonce = await reader.getTransactionCount({ address: wallet.account.address });

  assert.deepEqual(await relayer.relay(await claimRequest(link, recipient)), { ok: false, reason: "not-funded" });
  const late = { ...(await claimRequest(link, recipient)), deadline: Number(now()) - 1 };
  assert.deepEqual(await relayer.relay(late), { ok: false, reason: "expired" });
  const distant = { ...(await claimRequest(link, recipient)), deadline: Number(now()) + 9999 };
  assert.deepEqual(await relayer.relay(distant), { ok: false, reason: "bad-request" });
  assert.equal(await reader.getBalance({ address: wallet.account.address }), spent);
  assert.equal(await reader.getTransactionCount({ address: wallet.account.address }), nonce);

  await fund(link.vault, 1000);
  const before = await reader.getTransactionCount({ address: wallet.account.address });
  const stolen = { ...(await claimRequest(link, recipient)), recipient: newcomer() };
  assert.deepEqual(await relayer.relay(stolen), { ok: false, reason: "bad-signature" });
  assert.equal(await reader.getTransactionCount({ address: wallet.account.address }), before);
});

test("two people racing for one link cannot both be paid", async () => {
  const link = await openLink(5, null);
  await fund(link.vault, 1000);
  const first = newcomer();
  const second = newcomer();
  const results = await Promise.all([
    relayer.relay(await claimRequest(link, first)),
    relayer.relay(await claimRequest(link, second)),
  ]);
  assert.equal(results.filter(({ ok }) => ok).length, 1);
  assert.equal((await usdt(first)) + (await usdt(second)), toTokenUnits(1000));
});

test("separate links settle side by side", async () => {
  const links = await Promise.all([6, 7, 8].map((index) => openLink(index, null)));
  await Promise.all(links.map(({ vault }) => fund(vault, 1000)));
  const requests = await Promise.all(links.map((link) => claimRequest(link, newcomer())));
  const results = await Promise.all(requests.map(relayer.relay));
  assert.ok(results.every(({ ok }) => ok));
});

test("the message NoirWallet shows is exactly the one the contract checks", async () => {
  const terms = { vault: newcomer(), zats: toZats(1040), nonce: BigInt(7), deadline: now() };
  const onChain = await reader.readContract({
    address: deployment.zec,
    abi: testZecAbi,
    functionName: "payMessage",
    args: [terms.vault, terms.zats, terms.nonce, terms.deadline],
  });
  assert.equal(payMessage(deployment, terms), onChain);
});

test("test ZEC pays for a link and comes back as test ZEC", async () => {
  const link = await openLink(20, null);
  const owner = privateKeyToAccount(generatePrivateKey());
  const poor = await relayer.relay(await payRequest(owner, link.vault, 1040));
  assert.deepEqual(poor, { ok: false, reason: "not-enough-zec" });

  assert.equal((await relayer.giveTestZec(owner.address)).balanceCents, 5000);
  const payment = await payRequest(owner, link.vault, 1040);
  assert.equal((await relayer.relay(payment)).ok, true);
  assert.equal(await zecOf(owner.address), toZats(5000 - 1040));
  assert.equal(await usdt(link.vault), toTokenUnits(1040));
  assert.deepEqual(await relayer.relay(payment), { ok: false, reason: "bad-signature" });

  const cancel = await signCancel(deployment, link.cancel, {
    recipient: deployment.zec,
    nonce: await nonceOf(link.vault),
    deadline: now() + BigInt(120),
  });
  const back = await signReturn(deployment, link.cancel, cancel, owner.address);
  assert.deepEqual(await relayer.relay({ ...back, payout: newcomer() }), { ok: false, reason: "bad-signature" });
  assert.equal((await relayer.relay(back)).ok, true);
  assert.equal(await zecOf(owner.address), toZats(5000 - 8));
  assert.equal(await usdt(link.vault), BigInt(0));
});

test("a transaction that fails to send does not block the ones after it", async () => {
  let refuse = true;
  const flaky = createRelayer({
    deployment,
    reader,
    wallet: {
      ...wallet,
      writeContract: ((request: Parameters<typeof wallet.writeContract>[0]) => {
        if (!refuse) return wallet.writeContract(request);
        refuse = false;
        throw new Error("network");
      }) as typeof wallet.writeContract,
    },
  });
  await assert.rejects(flaky.giveTestZec(newcomer()));
  const recipients = Array.from({ length: 5 }, newcomer);
  await Promise.all(recipients.map(flaky.giveTestZec));
  for (const recipient of recipients) assert.equal(await zecOf(recipient), toZats(5000));
});

test("a full transaction pool is retried, a lost answer is not", async () => {
  const answering = (problems: string[]) =>
    createRelayer({
      deployment,
      reader,
      wallet: {
        ...wallet,
        writeContract: ((request: Parameters<typeof wallet.writeContract>[0]) => {
          const problem = problems.shift();
          if (problem) throw new Error(problem);
          return wallet.writeContract(request);
        }) as typeof wallet.writeContract,
      },
    });
  const lucky = newcomer();
  await answering(["txpool is full", "txpool is full"]).giveTestZec(lucky);
  assert.equal(await zecOf(lucky), toZats(5000));
  await assert.rejects(answering(["The request timed out."]).giveTestZec(newcomer()));
});

test("a transaction whose place was taken by another server is sent again", async () => {
  let stolen = false;
  const robbed = createRelayer({
    deployment,
    reader,
    wallet: {
      ...wallet,
      writeContract: (async (request: Parameters<typeof wallet.writeContract>[0]) => {
        if (stolen) return wallet.writeContract(request);
        stolen = true;
        await wallet.sendTransaction({ to: wallet.account.address, value: BigInt(0), nonce: request.nonce });
        return `0x${"ab".repeat(32)}`;
      }) as typeof wallet.writeContract,
    },
  });
  const recipient = newcomer();
  const { txHash } = await robbed.giveTestZec(recipient);
  assert.notEqual(txHash, `0x${"ab".repeat(32)}`);
  assert.equal(await zecOf(recipient), toZats(5000));
});

test("several servers can share one relayer wallet", async () => {
  const servers = Array.from({ length: 4 }, () => createRelayer({ deployment, reader, wallet }));
  const recipients = Array.from({ length: 8 }, newcomer);
  await Promise.all(recipients.map((recipient, index) => servers[index % 4].giveTestZec(recipient)));
  for (const recipient of recipients) assert.equal(await zecOf(recipient), toZats(5000));
});
