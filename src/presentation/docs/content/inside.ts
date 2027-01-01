import { code, figure, h2, note, ol, p, table, ul, type Section } from "@/presentation/docs/model";

export const inside: Section = {
  title: "How It Works",
  pages: [
    {
      slug: "vaults-and-links",
      title: "Vaults and links",
      lead: "Every link has its own vault. The secret that opens it never reaches a server.",
      blocks: [
        h2("One vault per link"),
        p("A vault is an address on BNB Chain that only one link can open. Japri works out the address before any contract exists there, so money can wait without a deployment fee. The contract appears in the same transaction that empties it."),
        h2("What is in a link"),
        code("https://japri-bnb.vercel.app/claim#<secret part>"),
        p("Browsers never send anything after the `#` to a server. Japri reads it on your device only. It holds the secret, the question, the amount, the expiry and a signature from the sender."),
        h2("Life of a link"),
        table(
          ["Status", "Meaning"],
          ["Not funded", "Prepared, never paid"],
          ["Unclaimed", "Money is waiting. You can take it back"],
          ["Claimed", "The receiver has it"],
          ["Taken back", "You have it again"],
        ),
        p("After 72 hours nobody can claim the link, but you can still take the money back."),
      ],
    },
    {
      slug: "keys-and-signatures",
      title: "Keys and signatures",
      lead: "Two keys guard each link. One can claim, the other can cancel, and Japri holds neither.",
      blocks: [
        h2("The cancel key"),
        ol(
          "NoirWallet signs one fixed message, `Japri Vault Seed v1`.",
          "The signature becomes a seed, kept in memory only.",
          "Link number 0, 1, 2 and so on each get their own key from that seed.",
        ),
        p("Nothing is saved, so you connect again after a reload. It also means your wallet can rebuild every key on a new device."),
        h2("The claim key"),
        p("It comes from the secret in the link. If the link is locked, the answer is mixed in with `scrypt`. A wrong answer gives a wrong key, and the contract refuses it."),
        h2("What gets signed"),
        table(
          ["Signature", "Signed by", "Fixes"],
          ["Delegation", "Cancel key", "Which claim key may open the vault, the minimum amount, the expiry"],
          ["Claim", "Claim key", "Receiver, fee, gas and deadline"],
          ["Cancel", "Cancel key", "Destination, fee and deadline"],
          ["Payment", "Your `0x` account", "Amount of test ZEC and the vault"],
        ),
        note("Every signature is tied to one network, one contract and one use. A copied signature is worthless."),
      ],
    },
    {
      slug: "the-relayer",
      title: "The relayer",
      lead: "The relayer pays gas so that nobody needs BNB. It can deliver your request or ignore it, but never change it.",
      blocks: [
        h2("What it does"),
        ol(
          "Receives a signed request.",
          "Checks it with a dry run, so a bad one costs nothing.",
          "Sends the transaction and pays the gas.",
          "Keeps the fee that was written in the signature.",
        ),
        h2("What it cannot do"),
        ul(
          "Send the money somewhere else.",
          "Raise its own fee or lower the included BNB.",
          "Open a vault without your signature.",
        ),
        h2("If it stops"),
        p("No money is lost. The contract accepts a valid signature from any sender, so another relayer could deliver it. Today there is only one, so the app would wait until it is back."),
      ],
    },
    {
      slug: "fees-and-limits",
      title: "Fees and limits",
      lead: "The sender pays everything up front. The receiver gets the full amount on the link.",
      blocks: [
        table(
          ["What", "Amount"],
          ["Smallest and largest link", "$5 to $50"],
          ["Fee to create a link", "$0.40, added to what you send"],
          ["BNB included for the receiver", "About $0.30"],
          ["Fee to take a link back", "$0.08, taken from the balance"],
          ["A link can be claimed for", "72 hours"],
          ["Test ZEC per request", "0.05"],
        ),
        h2("An example"),
        p("You send a $10 link. You pay **0.0104 test ZEC**, they get **$10.00**. If you take it back, **0.01032 test ZEC** returns to you."),
        h2("The rate"),
        p("On testnet the rate is fixed at **1 ZEC = 1,000 USDT**. It is not a market price."),
      ],
    },
  ],
};

export const safety: Section = {
  title: "Privacy & Safety",
  pages: [
    {
      slug: "who-sees-what",
      title: "Who sees what",
      lead: "Some details are private and some are public. This page names both.",
      blocks: [
        figure("privacy", "Your view on one side, the public view on the other"),
        table(
          ["", "Public", "Receiver", "Japri server", "You"],
          ["Amount, claim time, receiving address", "Yes", "Yes", "Yes", "Yes"],
          ["Lock question", "No", "Yes", "No", "Yes"],
          ["Link secret", "No", "Yes", "No", "Yes"],
          ["Lock answer", "No", "If they know it", "No", "Yes"],
          ["Key that takes money back", "No", "No", "No", "Yes"],
        ),
        h2("What Japri does not hide"),
        ul(
          "**The payer, on testnet.** Test ZEC lives on BNB testnet, so your `0x` address is public. Shielded ZEC is the plan for mainnet.",
          "**A group of your links, from one company.** Scanning asks a public RPC about several vaults at once. Its operator could guess they belong together.",
          "**The lock question, on your device.** It is kept in this browser so the list can show it.",
        ),
      ],
    },
    {
      slug: "stay-safe",
      title: "Stay safe",
      lead: "Four things can move money. Share none of them, except the link with its receiver.",
      blocks: [
        table(
          ["Secret", "What it can do"],
          ["Seed phrase", "Everything in your wallet"],
          ["Recovery file", "Take back one link"],
          ["Private Pocket key", "Spend what was claimed"],
          ["An unclaimed link", "Claim it, unless it is locked"],
        ),
        h2("Good habits"),
        ul(
          "Use a separate wallet for testing.",
          "Read the message in NoirWallet before you approve it. The amount should match.",
          "Send a link to one person, never to a group.",
          "Japri will never ask for your seed phrase.",
        ),
      ],
    },
    {
      slug: "what-is-real",
      title: "What is real today",
      lead: "Japri is a hackathon project on testnet. Here is exactly what works and what does not.",
      blocks: [
        table(
          ["Part", "Status"],
          ["Vaults, claims, take-backs, relayer", "Real transactions on BNB testnet"],
          ["Recovery from a wallet or a file", "Works on BNB testnet"],
          ["ZEC and USDT", "Test tokens without value"],
          ["NoirWallet", "Connect, pay, scan and take back were done by hand with the real extension. Automated tests use a stand-in"],
          ["Real ZEC", "Not built"],
          ["MCP server for agents", "Simulated, not published"],
          ["Audit", "None"],
        ),
        h2("Why not real ZEC yet?"),
        p("Real ZEC needs a swap to USDT that only works on mainnets, and it is not built yet. Testnet uses a token that copies the flow, so the rest can be tested without risk."),
      ],
    },
  ],
};

export const building: Section = {
  title: "Agents & Developers",
  pages: [
    {
      slug: "agents",
      title: "Agents and MCP",
      lead: "Give an agent a link instead of your wallet. This is a preview. The package is not published yet.",
      blocks: [
        figure("agent", "A simulated agent claims a link into its own new wallet"),
        p("An agent with an empty wallet cannot even pay for its first transaction. One Japri link gives it USDT and BNB in a single step, and it never sees your keys."),
        h2("Try the simulation"),
        p("Open [Connect AI](/demo/mcp) and choose **Use a sample link**. It runs in your browser with made-up funds."),
        h2("Planned tools"),
        table(
          ["Tool", "Job"],
          ["`japri_quote_provision`", "Price a link"],
          ["`japri_create_handoff`", "Prepare a link for you to approve"],
          ["`japri_track_capability`", "Check its status"],
          ["`japri_prepare_revoke`", "Prepare a take-back for you to approve"],
          ["`japri_inspect_link`", "Read a link on the agent’s machine"],
          ["`japri_claim_bootstrap`", "Claim into a new wallet on that machine"],
        ),
        note("Moving ZEC will always need your approval in NoirWallet. An agent can ask, never spend."),
      ],
    },
    {
      slug: "run-it-locally",
      title: "Run it locally",
      lead: "You need Node.js 22 and pnpm 10. Foundry is only needed for the contracts.",
      blocks: [
        code("pnpm install\ncp .env.example .env.local\npnpm dev"),
        p("Open `http://localhost:3000`. The demo works right away."),
        h2("Turn on the app"),
        p("The app needs a relayer. Create a fresh testnet wallet, send it a little [test BNB](https://www.bnbchain.org/en/testnet-faucet), and put its key in `.env.local`:"),
        code("RELAYER_PRIVATE_KEY=0x..."),
        note("Use a wallet made for this. Never a wallet that holds real money."),
        h2("Checks"),
        table(
          ["Command", "What it covers"],
          ["`pnpm test`", "Money rules, keys and stores"],
          ["`pnpm test:contracts`", "Contracts, with fuzzing"],
          ["`pnpm test:e2e`", "The protocol on a local chain"],
          ["`pnpm test:browser`", "The whole app in Chrome, on testnet"],
        ),
      ],
    },
    {
      slug: "contracts",
      title: "Contracts",
      lead: "Three small contracts on BNB testnet. None has an owner, a pause switch or an upgrade path.",
      blocks: [
        table(
          ["Contract", "Address"],
          ["Vault factory", "[`0xA51103F3…4B67fACf05Bc`](https://testnet.bscscan.com/address/0xA51103F39d9772B858C7e80C8dD24B67fACf05Bc)"],
          ["Test ZEC", "[`0x37Aa31Fe…8dEC04faaa8`](https://testnet.bscscan.com/address/0x37Aa31Fe929506B50081e741953AC8dEC04faaa8)"],
          ["Test USDT", "[`0xc79BA890…E83436455d`](https://testnet.bscscan.com/address/0xc79BA8904F5e1e4E3F6fc4ccA23fD7E83436455d)"],
        ),
        h2("Vault factory"),
        table(
          ["Function", "Job"],
          ["`deployAndClaim`", "Checks both signatures, then pays the receiver and the fee"],
          ["`deployAndCancel`", "Empties a vault for the cancel key. Works at any balance above the fee"],
          ["`vaultOf`", "Gives the address of a vault before it exists"],
          ["`settlements`", "Tells a claimed vault from a cancelled one"],
          ["`withdrawClaimableBnb`", "Collects BNB that a receiver could not accept"],
        ),
        h2("Attacks it refuses"),
        ul(
          "A changed receiver, fee or amount of gas.",
          "A signature used twice, or on another network.",
          "A receiver contract that burns gas or returns a huge answer. The USDT still arrives.",
          "A vault deployed early by someone else.",
        ),
      ],
    },
    {
      slug: "relay-api",
      title: "Relay API",
      lead: "One endpoint carries every signed request. It has no login, since the signature is the permission.",
      blocks: [
        h2("Send a request"),
        code("POST /api/relay\ncontent-type: application/json"),
        table(
          ["`kind`", "Does"],
          ["`pay`", "Turns test ZEC into test USDT inside a vault"],
          ["`claim`", "Pays a link to its receiver"],
          ["`return`", "Takes a link back as test ZEC"],
          ["`cancel`", "Takes a link back as test USDT"],
        ),
        h2("Answers"),
        code('{ "ok": true, "txHash": "0x..." }\n{ "ok": false, "reason": "not-funded" }'),
        table(
          ["`reason`", "Status", "Meaning"],
          ["`bad-request`", "400", "A field is missing or malformed"],
          ["`bad-signature`", "400", "Wrong key, wrong answer, or already used"],
          ["`expired`", "400", "The deadline has passed"],
          ["`not-funded`", "409", "The vault holds too little"],
          ["`not-enough-zec`", "409", "The payer needs more test ZEC"],
          ["`busy`", "429", "Too many requests, or this vault is in use"],
          ["`unavailable`", "503", "The relayer could not confirm in time"],
        ),
        h2("Limits"),
        p("20 requests a minute for each visitor, and 5 a minute for test ZEC. A deadline can be at most 5 minutes away."),
      ],
    },
  ],
};

export const help: Section = {
  title: "Help",
  pages: [
    {
      slug: "troubleshooting",
      title: "Troubleshooting",
      lead: "Most problems have a short fix. Find the message you saw.",
      blocks: [
        h2("Wallet"),
        table(
          ["You see", "Try this"],
          ["NoirWallet was not found", "Unlock the extension and reload the page"],
          ["It asks to connect again", "Normal after a reload. Keys are never saved"],
          ["No ZEC balance", "Choose **Share it** below the amount and approve your `0x` address"],
          ["Signed differently from last time", "Use your [backup file](/docs/recover-with-a-backup)"],
        ),
        h2("Paying and claiming"),
        table(
          ["You see", "Try this"],
          ["Not enough test ZEC", "Choose **Get test ZEC**. It is free"],
          ["This quote has expired", "Choose **Refresh quote**"],
          ["Too many requests", "Wait one minute"],
          ["The relayer did not answer", "Try again in a moment. A link is never charged twice"],
          ["That address has a typo", "Copy the address again from your wallet"],
        ),
        h2("Links"),
        table(
          ["You see", "Try this"],
          ["WhatsApp or Telegram does not open", "Copy the link and paste it yourself"],
          ["No links were found", "Connect the wallet that created them, or use a backup"],
        ),
      ],
    },
  ],
};
