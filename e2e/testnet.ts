import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createPublicClient, http, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { bscTestnet } from "viem/chains";
import { factoryAbi, tokenAbi } from "../src/protocol/abi.ts";
import { cancelKey, claimKey } from "../src/protocol/keys.ts";
import { CANCEL_FEE, GAS_BNB, type RelayRequest, type RelayResult } from "../src/protocol/relay.ts";
import { signCancel, signClaim, signDelegation, signerOf } from "../src/protocol/sign.ts";
import { fundingCents } from "../src/domain/handoff.ts";
import { payMessage, toZats } from "../src/protocol/test-zec.ts";
import { toTokenUnits, vaultAddress, type Deployment } from "../src/protocol/vault.ts";

const site = process.env.SITE_URL ?? "http://localhost:3000";
const deployment: Deployment = {
  chainId: bscTestnet.id,
  factory: process.env.NEXT_PUBLIC_VAULT_FACTORY_ADDRESS as Address,
  token: process.env.NEXT_PUBLIC_USDT_ADDRESS as Address,
  zec: process.env.NEXT_PUBLIC_TEST_ZEC_ADDRESS as Address,
};
const reader = createPublicClient({
  chain: bscTestnet,
  transport: http(process.env.NEXT_PUBLIC_BSC_RPC_URL),
});

const post = async (path: string, body: unknown) => {
  const response = await fetch(`${site}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await response.json()) as RelayResult;
};

const relay = (request: RelayRequest) => post("/api/relay", request);

const soon = () => BigInt(Math.floor(Date.now() / 1000) + 180);

const usdt = (owner: Address) =>
  reader.readContract({ address: deployment.token, abi: tokenAbi, functionName: "balanceOf", args: [owner] });

const settlement = (vault: Address) =>
  reader.readContract({ address: deployment.factory, abi: factoryAbi, functionName: "settlements", args: [vault] });

const until = async (read: () => Promise<bigint>, expected: bigint) => {
  for (let attempt = 0; attempt < 15; attempt++) {
    if ((await read()) === expected) return;
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  assert.equal(await read(), expected);
};

const fundedLink = async (netCents: number, answer: string | null) => {
  const cancel = cancelKey(generatePrivateKey(), 0);
  const secret = generatePrivateKey();
  const terms = { minClaimAmount: toTokenUnits(netCents), expiresAt: soon() };
  const claim = await claimKey(secret, answer);
  const vault = vaultAddress(deployment, signerOf(cancel));
  const delegationSig = await signDelegation(deployment, cancel, signerOf(claim), terms);
  const owner = privateKeyToAccount(generatePrivateKey());
  const gift = await post("/api/testnet/mint", { recipient: owner.address });
  assert.ok(gift.ok, JSON.stringify(gift));
  const deadline = soon();
  const cents = fundingCents(netCents);
  const message = payMessage(deployment, { vault, zats: toZats(cents), nonce: BigInt(0), deadline });
  const signature = await owner.signMessage({ message });
  const payment = await relay({ kind: "pay", owner: owner.address, vault, cents, deadline: Number(deadline), signature });
  assert.ok(payment.ok, JSON.stringify(payment));
  console.log(`paid ${payment.txHash}`);
  await until(() => usdt(vault), toTokenUnits(cents));

  const claimWith = (key: Hex, recipient: Address) =>
    signClaim(deployment, key, {
      ...terms,
      cancelSigner: signerOf(cancel),
      delegationSig,
      recipient,
      nonce: BigInt(0),
      deadline: soon(),
    });
  return { cancel, secret, claim, vault, claimWith };
};

describe("testnet", { concurrency: true }, () => {
  test("a wallet with no BNB claims a locked link", async () => {
    const link = await fundedLink(1000, "Rex");
    const recipient = signerOf(generatePrivateKey());

    const guess = await relay(await link.claimWith(await claimKey(link.secret, "max"), recipient));
    assert.deepEqual(guess, { ok: false, reason: "bad-signature" });

    const result = await relay(await link.claimWith(link.claim, recipient));
    assert.ok(result.ok, JSON.stringify(result));
    console.log(`claimed ${result.txHash}`);
    await until(() => usdt(recipient), toTokenUnits(1000));
    await until(() => reader.getBalance({ address: recipient }), GAS_BNB);
    assert.equal((await settlement(link.vault))[2], 1);
  });

  test("the sender revokes a link and the old claim stops working", async () => {
    const link = await fundedLink(500, null);
    const recipient = signerOf(generatePrivateKey());
    const result = await relay(
      await signCancel(deployment, link.cancel, { recipient, nonce: BigInt(0), deadline: soon() }),
    );
    assert.ok(result.ok, JSON.stringify(result));
    console.log(`revoked ${result.txHash}`);
    await until(() => usdt(recipient), toTokenUnits(540) - CANCEL_FEE);
    assert.equal((await settlement(link.vault))[2], 2);

    const late = await relay(await link.claimWith(link.claim, recipient));
    assert.equal(late.ok, false);
  });
});
