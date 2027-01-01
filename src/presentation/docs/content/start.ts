import { code, figure, h2, note, ol, p, table, ul, type Section } from "@/presentation/docs/model";

export const start: Section = {
  title: "Start Here",
  pages: [
    {
      slug: "index",
      title: "What is Japri?",
      lead: "Japri sends money through a link. You pay in ZEC, they claim USDT on BNB Chain, and nobody asks for an address first.",
      blocks: [
        p("Paying someone in crypto usually starts with a question: what is your address? Japri removes it. You put money behind a link, send the link in any chat, and the receiver picks a wallet when they claim. If nobody claims it, you can [take it back](/docs/recover-with-your-wallet)."),
        figure("cover", "Japri turns a payment into a link that fits in a chat"),
        note("Japri runs on **BNB testnet**. Test ZEC and test USDT have no value, and the contracts are not audited. Never send real funds."),
        h2("Watch it"),
        figure("videoDemo", "Demo, 1:59. Pay, claim and take back on BNB testnet, signed in the real NoirWallet", "https://youtu.be/D7JZNv_cMs4"),
        figure("videoPitch", "Pitch, 1:53. The problem, the idea, and why ZEC belongs on BNB Chain", "https://youtu.be/YDwS--btBVI"),
        h2("What you can do with Japri"),
        ul(
          "**Send without an address.** One link works for a friend or an AI agent.",
          "**Claim without gas.** The receiver needs no BNB. A little is included for their next transaction.",
          "**Lock a link with a question.** Only someone who knows the answer can open it.",
          "**Undo it.** An unclaimed link can always come back, even if you lost it.",
        ),
        h2("What Japri is not"),
        ul(
          "**Not a wallet.** Your money stays in NoirWallet, in the link, or with the receiver.",
          "**Not a custodian.** Japri never holds a key that can move your money.",
          "**Not ready for real money.** See [What is real today](/docs/what-is-real).",
        ),
        h2("Next steps"),
        ul(
          "[Send your first link](/docs/your-first-link) in about five minutes.",
          "[Try the demo](/docs/try-the-demo) without any wallet.",
          "[Who sees what](/docs/who-sees-what), before you trust it with anything.",
        ),
      ],
    },
    {
      slug: "your-first-link",
      title: "Your first link",
      lead: "Connect a wallet, get free test ZEC, and send $10 to yourself. It takes about five minutes.",
      blocks: [
        h2("Before you start"),
        ul(
          "A laptop with Chrome or Brave.",
          "[NoirWallet](https://chromewebstore.google.com/detail/noir-wallet/mfoghjbpfanobmnoemoepenjjcmfpmdn), a free browser extension. Create a new wallet for testing.",
        ),
        h2("Connect and get test ZEC"),
        ol(
          "Open [the app](/app) and choose **Connect wallet**.",
          "Approve the connection, one signature, and your `0x` address. No money moves.",
          "Choose **Get test ZEC**. Your balance becomes `0.05 ZEC`.",
        ),
        figure("wallet", "The wallet menu shows your test balance and both addresses"),
        h2("Send and claim"),
        ol(
          "Pick **$10**, then **Continue**.",
          "Save the backup. The pay button stays off until you do.",
          "Choose **Pay with test ZEC** and approve the message in NoirWallet.",
          "Choose **Open claim page**, enter any `0x` address, and claim.",
        ),
        figure("send", "From an amount to a link, on BNB testnet"),
        h2("Check it on chain"),
        p("Open **Technical details** on the claim page. The transaction hash links to BscScan, where the status should be **Success**."),
      ],
    },
    {
      slug: "try-the-demo",
      title: "Try the demo",
      lead: "The demo is the whole product without a wallet. Everything in it is simulated in your browser.",
      blocks: [
        p("Open [the demo](/demo). You can create links, claim them, take them back, and watch an agent claim one. Nothing reaches a blockchain."),
        p("Short on time? [Watch the demo video](https://youtu.be/D7JZNv_cMs4). It shows the real app in two minutes."),
        h2("Demo or app?"),
        table(
          ["", "Demo", "App"],
          ["Wallet", "Simulated", "NoirWallet"],
          ["Transactions", "None", "Real, on BNB testnet"],
          ["Address", "`/demo`", "`/app`"],
          ["Best for", "A first look", "Testing the real thing"],
        ),
        h2("Keep them apart"),
        p("Demo links only open in the demo, in the same browser. A demo backup cannot restore a link from the app, and the app will tell you so."),
        code("https://japri-bnb.vercel.app/demo"),
      ],
    },
  ],
};
