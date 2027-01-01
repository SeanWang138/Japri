import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { after, before, describe, test } from "node:test";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright-core";
import { createPublicClient, http, type Address } from "viem";
import { generatePrivateKey, privateKeyToAddress } from "viem/accounts";
import { bscTestnet } from "viem/chains";
import { tokenAbi } from "../src/protocol/abi.ts";
import { GAS_BNB } from "../src/protocol/relay.ts";
import { toTokenUnits } from "../src/protocol/vault.ts";

const site = process.env.SITE_URL ?? "http://localhost:3000";
const executablePath = process.env.CHROME_PATH;
const reader = createPublicClient({
  chain: bscTestnet,
  transport: http(process.env.NEXT_PUBLIC_BSC_RPC_URL),
});

let browser: Browser;

const walletSignature = () =>
  createHash("sha512").update(generatePrivateKey()).digest("base64");

const installWallet = (context: BrowserContext, signature: string) =>
  context.addInitScript((signed) => {
    const accounts = { transparent: "t1JapriTestWallet", shielded: "u1japritestwallet000000", accounts: [] };
    const request = async ({ method }: { method: string }) => {
      if (method === "zcash_getAccounts") return null;
      if (method === "zcash_requestAccounts") return accounts;
      if (method === "zcash_signMessage") {
        return { signature: signed, pubkey: "02", address: "t1", signingMode: "derived" };
      }
      throw new Error(`Unexpected wallet call: ${method}`);
    };
    Object.assign(window, {
      noirwallet: { isNoirWallet: true, zcash: { request, on: () => undefined, disconnect: async () => undefined } },
    });
  }, signature);

const openSite = async (signature?: string) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  if (signature) await installWallet(context, signature);
  const problems: string[] = [];
  context.on("weberror", (error) => problems.push(error.error().message));
  return { context, problems, page: await context.newPage() };
};

const readLink = async (page: Page) =>
  (await page
    .getByRole("link", { name: "Open claim page" })
    .getAttribute("href", { timeout: 45_000 })) ?? "";

const createLink = async (page: Page, amount: string, lock?: { question: string; answer: string }) => {
  await page.goto(`${site}/app`);
  await page.getByRole("button", { name: `$${amount}`, exact: true }).click();
  if (lock) {
    await page.getByLabel("Lock with a question").check();
    await page.getByLabel("Question", { exact: true }).fill(lock.question);
    await page.getByLabel("Answer", { exact: true }).fill(lock.answer);
  }
  await page.getByRole("button", { name: "Connect NoirWallet" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download recovery file" }).click({ timeout: 30_000 });
  const backup = await (await download).path();
  await page.getByRole("button", { name: "Fund with test USDT" }).click();
  const link = await readLink(page);
  assert.ok(link.startsWith(`${site}/claim#`));
  return { link, backup };
};

const usdt = (owner: Address) =>
  reader.readContract({ address: process.env.NEXT_PUBLIC_USDT_ADDRESS as Address, abi: tokenAbi, functionName: "balanceOf", args: [owner] });

before(async () => {
  browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" });
});

after(() => browser.close());

describe("testnet in the browser", { concurrency: true }, () => {
  test("a locked link is created, claimed by someone with no BNB, and cannot be claimed twice", async () => {
    const sender = await openSite(walletSignature());
    const { link } = await createLink(sender.page, "10", { question: "Nama kucing?", answer: "Rex" });
    const recipient = privateKeyToAddress(generatePrivateKey());

    const receiver = await openSite();
    await receiver.page.goto(link);
    await receiver.page.getByLabel("Nama kucing?").fill("max");
    await receiver.page.getByLabel("Send it to").fill(recipient);
    await receiver.page.getByRole("button", { name: /^Claim/ }).click();
    await receiver.page.getByText("That answer is not right").waitFor({ timeout: 20_000 });
    await receiver.page.getByLabel("Nama kucing?").fill(" REX ");
    await receiver.page.getByRole("button", { name: /^Claim/ }).click();
    await receiver.page.getByRole("heading", { name: "The money is yours" }).waitFor({ timeout: 45_000 });
    await receiver.page.getByText("Technical details").click();
    const proof = await receiver.page.locator('a[href*="/tx/0x"]').getAttribute("href");
    console.log(`claimed ${proof}`);
    assert.equal(await usdt(recipient), toTokenUnits(1000));
    assert.equal(await reader.getBalance({ address: recipient }), GAS_BNB);

    const late = await openSite();
    await late.page.goto(link);
    await late.page.getByRole("heading", { name: "Each link works once" }).waitFor({ timeout: 20_000 });
    assert.deepEqual([...sender.problems, ...receiver.problems, ...late.problems], []);
  });

  test("on a new device the wallet alone finds the link, takes it back, and the link dies", async () => {
    const signature = walletSignature();
    const sender = await openSite(signature);
    const { link } = await createLink(sender.page, "5");

    const fresh = await openSite(signature);
    await fresh.page.goto(`${site}/recover`);
    await fresh.page.getByRole("button", { name: "Scan with NoirWallet" }).click();
    await fresh.page.getByText("Nobody has claimed this link yet").waitFor({ timeout: 30_000 });
    await fresh.page.getByRole("button", { name: "Take it back" }).click();
    await fresh.page.getByRole("button", { name: "Confirm revoke" }).click();
    await fresh.page.getByText("The test USDT is back").waitFor({ timeout: 45_000 });

    const receiver = await openSite();
    await receiver.page.goto(link);
    await receiver.page.getByRole("heading", { name: "This link is empty now" }).waitFor({ timeout: 20_000 });
    assert.deepEqual([...sender.problems, ...fresh.problems, ...receiver.problems], []);
  });

  test("the backup file works without any wallet, and a Private Pocket can claim", async () => {
    const sender = await openSite(walletSignature());
    const first = await createLink(sender.page, "5");
    const rescue = await openSite();
    await rescue.page.goto(`${site}/recover`);
    await rescue.page.getByLabel(/recovery file/).setInputFiles(first.backup);
    await rescue.page.getByText("The $5.00 link is in your list.").waitFor({ timeout: 20_000 });
    await rescue.page.getByRole("button", { name: "Take it back" }).click();
    await rescue.page.getByRole("button", { name: "Confirm revoke" }).click();
    await rescue.page.getByText("The test USDT is back").waitFor({ timeout: 45_000 });

    await sender.page.getByRole("button", { name: "Create another link" }).first().click();
    await sender.page.getByRole("button", { name: "Continue" }).click();
    const download = sender.page.waitForEvent("download");
    await sender.page.getByRole("button", { name: "Download recovery file" }).click({ timeout: 30_000 });
    await download;
    await sender.page.getByRole("button", { name: "Fund with test USDT" }).click();
    const second = await readLink(sender.page);
    assert.notEqual(second, first.link);

    const receiver = await openSite();
    await receiver.page.goto(second);
    await receiver.page.getByRole("button", { name: "I don’t have a wallet" }).click();
    const key = receiver.page.waitForEvent("download");
    await receiver.page.getByRole("button", { name: "Download key file" }).click();
    await key;
    await receiver.page.getByRole("button", { name: /^Claim/ }).click();
    await receiver.page.getByRole("heading", { name: "The money is yours" }).waitFor({ timeout: 45_000 });
    assert.deepEqual([...sender.problems, ...rescue.problems, ...receiver.problems], []);
  });

  test("the header connects and disconnects one wallet for every screen", async () => {
    const { page, problems } = await openSite(walletSignature());
    await page.goto(`${site}/app`);
    await page.getByRole("button", { name: "Connect wallet" }).click();
    const account = page.getByRole("button", { name: /^Wallet connected/ });
    await account.waitFor({ timeout: 20_000 });
    await page.getByRole("link", { name: "Recover", exact: true }).click();
    await page.getByText("Connected to").waitFor();
    await account.click();
    await page.getByRole("button", { name: "Disconnect" }).click();
    await page.getByRole("button", { name: "Connect wallet" }).waitFor();
    assert.equal(await page.getByRole("heading", { name: "Your links" }).count(), 0);
    assert.deepEqual(problems, []);
  });

  test("the faucet sends test USDT to an address with no BNB", async () => {
    const { page, problems } = await openSite();
    const recipient = privateKeyToAddress(generatePrivateKey());
    await page.goto(`${site}/faucet`);
    await page.getByLabel("Your 0x address").fill(recipient);
    await page.getByRole("button", { name: "$50" }).click();
    await page.getByRole("button", { name: "Mint test USDT" }).click();
    await page.getByText("$50.00 in test USDT has arrived.").waitFor({ timeout: 45_000 });
    assert.equal(await usdt(recipient), toTokenUnits(5000));
    assert.deepEqual(problems, []);
  });

  test("without NoirWallet the app says so and nothing is paid", async () => {
    const visitor = await openSite();
    await visitor.page.goto(`${site}/app`);
    await visitor.page.getByRole("button", { name: "Connect NoirWallet" }).click();
    await visitor.page.getByText("NoirWallet was not found in this browser").waitFor({ timeout: 15_000 });
  });
});
