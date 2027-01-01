import assert from "node:assert/strict";
import { execFile, spawn, type ChildProcess } from "node:child_process";
import { after, before, test } from "node:test";
import { promisify } from "node:util";
import { createPublicClient, createWalletClient, http, nonceManager, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { bscTestnet } from "viem/chains";
import { factoryAbi, tokenAbi } from "../src/protocol/abi.ts";
import { cancelKey, claimKey, masterSeed } from "../src/protocol/keys.ts";
import { CANCEL_FEE, CLAIM_FEE, GAS_BNB } from "../src/protocol/relay.ts";
import { signCancel, signClaim, signDelegation, signerOf } from "../src/protocol/sign.ts";
import { toTokenUnits, vaultAddress, type Deployment } from "../src/protocol/vault.ts";
import { createRelayer } from "../src/server/relayer.ts";

const PORT = 8597;
const rpc = `http://127.0.0.1:${PORT}`;
const ANVIL_KEY: Hex = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const transport = http(rpc);
const reader = createPublicClient({ chain: bscTestnet, transport, pollingInterval: 50 });
const wallet = createWalletClient({
  account: privateKeyToAccount(ANVIL_KEY, { nonceManager }),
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
  const { stdout } = await promisify(execFile)(
    "forge",
    ["script", "contracts/script/Deploy.s.sol", "--rpc-url", rpc, "--broadcast"],
    { env: { ...process.env, DEPLOYER_PRIVATE_KEY: ANVIL_KEY, NEXT_PUBLIC_BSC_RPC_URL: rpc } },
  );
  const read = (name: string) => new RegExp(`${name}=(0x[0-9a-fA-F]{40})`).exec(stdout)?.[1] as Address;
  deployment = {
    chainId: 97,
    factory: read("NEXT_PUBLIC_VAULT_FACTORY_ADDRESS"),
    token: read("NEXT_PUBLIC_USDT_ADDRESS"),
  };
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
  await relayer.fundTestVault(link.vault, 1000);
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
  await relayer.fundTestVault(link.vault, 1000);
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
  await relayer.fundTestVault(link.vault, 500);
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

  await relayer.fundTestVault(link.vault, 500);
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

  await relayer.fundTestVault(link.vault, 1000);
  const before = await reader.getTransactionCount({ address: wallet.account.address });
  const stolen = { ...(await claimRequest(link, recipient)), recipient: newcomer() };
  assert.deepEqual(await relayer.relay(stolen), { ok: false, reason: "bad-signature" });
  assert.equal(await reader.getTransactionCount({ address: wallet.account.address }), before);
});

test("two people racing for one link cannot both be paid", async () => {
  const link = await openLink(5, null);
  await relayer.fundTestVault(link.vault, 1000);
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
  await Promise.all(links.map(({ vault }) => relayer.fundTestVault(vault, 1000)));
  const requests = await Promise.all(links.map((link) => claimRequest(link, newcomer())));
  const results = await Promise.all(requests.map(relayer.relay));
  assert.ok(results.every(({ ok }) => ok));
});
