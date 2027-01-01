import assert from "node:assert/strict";
import { test } from "node:test";
import { onDisconnect, walletStoreFor } from "./wallet-store.ts";

type Gateway = Parameters<typeof walletStoreFor>[0];

const gatewayWith = (connectWallet: () => Promise<{ address: string }>) =>
  ({ connectWallet, disconnectWallet: async () => undefined }) as Gateway;

test("two buttons pressed at once open the wallet only once", async () => {
  let opened = 0;
  const gateway = gatewayWith(async () => ({ address: `u1-${++opened}` }));
  const store = walletStoreFor(gateway);
  const [a, b] = await Promise.all([store.getState().connect(), store.getState().connect()]);
  assert.equal(a, b);
  assert.equal(opened, 1);
  assert.equal(walletStoreFor(gateway), store);
});

test("disconnecting clears the wallet and tells every screen", async () => {
  const gateway = gatewayWith(async () => ({ address: "u1" }));
  const store = walletStoreFor(gateway);
  let cleared = 0;
  onDisconnect(gateway, () => cleared++);
  await store.getState().connect();
  assert.equal(cleared, 0);
  await store.getState().disconnect();
  assert.equal(store.getState().wallet, null);
  assert.equal(cleared, 1);
});

test("a refused connection can be tried again", async () => {
  let refuse = true;
  const store = walletStoreFor(
    gatewayWith(async () => {
      if (refuse) throw new Error("no");
      return { address: "u1" };
    }),
  );
  await assert.rejects(store.getState().connect());
  assert.equal(store.getState().connecting, false);
  refuse = false;
  assert.equal((await store.getState().connect()).address, "u1");
});

test("the 0x address and balance follow the wallet and leave with it", async () => {
  const gateway = {
    ...gatewayWith(async () => ({ address: "u1" })),
    linkEvmAddress: async () => "0xabc",
    zecBalance: async () => 1000,
    getTestZec: async () => 6000,
  };
  const store = walletStoreFor(gateway);
  await store.getState().connect();
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(store.getState().evmAddress, "0xabc");
  assert.equal(store.getState().balanceCents, 1000);
  await store.getState().topUp();
  assert.equal(store.getState().balanceCents, 6000);
  await store.getState().disconnect();
  assert.equal(store.getState().evmAddress, null);
  assert.equal(store.getState().balanceCents, null);
});

test("refusing the 0x address keeps the wallet connected", async () => {
  const store = walletStoreFor({
    ...gatewayWith(async () => ({ address: "u1" })),
    linkEvmAddress: async () => {
      throw new Error("no");
    },
  });
  await store.getState().connect();
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(store.getState().wallet?.address, "u1");
  assert.equal(store.getState().linking, false);
});

test("a slow old balance never replaces the one that just arrived", async () => {
  let answerSlowly: (cents: number) => void = () => undefined;
  const store = walletStoreFor({
    ...gatewayWith(async () => ({ address: "u1" })),
    linkEvmAddress: async () => "0xabc",
    zecBalance: () => new Promise<number>((resolve) => (answerSlowly = resolve)),
    getTestZec: async () => 5000,
  });
  await store.getState().connect();
  await new Promise((resolve) => setTimeout(resolve, 5));
  await store.getState().topUp();
  answerSlowly(0);
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(store.getState().balanceCents, 5000);
});

test("after a payment it waits for a server that has seen the change", async () => {
  const answers = [5000, 5000, 3960];
  const store = walletStoreFor({
    ...gatewayWith(async () => ({ address: "u1" })),
    linkEvmAddress: async () => "0xabc",
    zecBalance: async () => answers.shift() ?? 3960,
  });
  await store.getState().connect();
  await new Promise((resolve) => setTimeout(resolve, 5));
  await store.getState().refreshBalance(true);
  assert.equal(store.getState().balanceCents, 3960);
});
