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
