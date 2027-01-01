import { figure, h2, note, ol, p, table, ul, type Section } from "@/presentation/docs/model";

export const sending: Section = {
  title: "Sending",
  pages: [
    {
      slug: "create-a-link",
      title: "Create a link",
      lead: "Type an amount in ZEC or USDT. Japri shows both sides while you type.",
      blocks: [
        figure("send", "The quote follows every key you press"),
        h2("Choose an amount"),
        ul(
          "Switch between **ZEC** and **USDT** to type in either one.",
          "Each link holds between **$5** and **$50** for the receiver.",
          "The box below always shows what you send and what they get.",
        ),
        h2("Pay"),
        ol(
          "Choose **Continue**. Japri prepares a vault that belongs to this link only.",
          "[Save the backup](/docs/back-up-a-link).",
          "Choose **Pay with test ZEC**. NoirWallet shows a readable message with the amount and the vault.",
        ),
        p("The quote is valid for 60 seconds. If it runs out, refresh it. You are never charged twice for the same link."),
        h2("Share it"),
        p("Copy the link, or open WhatsApp or Telegram from the page. For an agent, switch to **AI agent** and copy the prepared message."),
        figure("ready", "A funded link, ready to share"),
        note("Anyone who holds the link can claim it. Send it to one person, in a private chat."),
      ],
    },
    {
      slug: "lock-with-a-question",
      title: "Lock a link with a question",
      lead: "Add a question only the receiver can answer. The link alone is then not enough.",
      blocks: [
        h2("Add a lock"),
        ol(
          "Tick **Lock with a question** before you continue.",
          "Write a question and its answer.",
          "Tell the receiver nothing, or hint at the answer in another chat.",
        ),
        h2("How answers are compared"),
        p("Capital letters and spaces at the start or end do not matter. Everything else does, so keep the answer to one short, clear word."),
        h2("How strong is it?"),
        ul(
          "The question travels inside the link. The answer never does.",
          "The answer is stretched with `scrypt`, which makes each guess slow.",
          "Someone who has the link can still guess a short or obvious answer offline.",
        ),
        note("Treat the lock as a speed bump, not a safe. A name or a birthday is easy to guess."),
      ],
    },
    {
      slug: "back-up-a-link",
      title: "Back up a link",
      lead: "The recovery file takes the money back without your wallet and without the link.",
      blocks: [
        figure("backup", "The pay button turns on after the backup is saved"),
        h2("Save it"),
        p("Choose **Download recovery file**, or **Copy backup** and keep the text in a password manager. You need one backup for each link."),
        h2("What is inside"),
        table(
          ["Field", "Meaning"],
          ["`vault`", "The address that holds the money"],
          ["`cancelKey`", "The key that takes it back"],
          ["`netCents`", "The amount, in cents"],
          ["`expiresAt`", "When the link stops working"],
        ),
        note("Whoever has this file can take the money while the link is unclaimed. Never paste it into a chat."),
        h2("Do I always need it?"),
        p("No. Your wallet can [find your links](/docs/recover-with-your-wallet) on its own. The file is for the day you lose the wallet."),
      ],
    },
  ],
};

export const claiming: Section = {
  title: "Claiming",
  pages: [
    {
      slug: "claim-a-link",
      title: "Claim a link",
      lead: "Open the link, say where the money should go, and claim. You need no app and no BNB.",
      blocks: [
        figure("claim", "A wrong answer is refused. The right one pays."),
        h2("Claim it"),
        ol(
          "Open the link in any browser, on a phone or a laptop.",
          "Answer the question, if there is one.",
          "Paste your `0x` address on BNB Chain.",
          "Choose **Claim**. It usually takes a few seconds.",
        ),
        h2("What you receive"),
        p("The full amount in USDT, plus about **$0.30 in BNB** so you can pay for your next transaction. Fees were already paid by the sender."),
        h2("If it does not work"),
        table(
          ["Message", "What it means"],
          ["Each link works once", "Someone already claimed it"],
          ["This link is empty now", "The sender took it back"],
          ["It is too late to claim this", "The link is older than 72 hours"],
          ["This link is not complete", "Part of it is missing. Copy the whole link again"],
        ),
      ],
    },
    {
      slug: "claim-without-a-wallet",
      title: "Claim without a wallet",
      lead: "No wallet yet? Japri can make one in your browser. It is called a Private Pocket.",
      blocks: [
        ol(
          "On the claim page, choose **I don’t have a wallet**.",
          "Save the key with **Copy key** or **Download key file**.",
          "Choose **Claim**. The button stays off until the key is saved.",
        ),
        figure("pocket", "A Private Pocket, made for this one claim"),
        h2("Keep the key"),
        p("The key is made on your device and never sent to Japri. Nobody can recover it for you. Import it into any wallet that supports BNB Chain to use the money."),
        note("Chat apps often open links in their own small browser, where downloads can fail. Copying the key is safer there."),
      ],
    },
  ],
};

export const takingBack: Section = {
  title: "Taking Money Back",
  pages: [
    {
      slug: "recover-with-your-wallet",
      title: "Recover with your wallet",
      lead: "Your wallet finds every link it created, on any device. You do not need the link or the answer.",
      blocks: [
        figure("takeBack", "A new device finds the link and brings the money home"),
        h2("Take it back"),
        ol(
          "Open [Recover](/recover) and choose **Scan with NoirWallet**.",
          "Approve the signature. It moves no money.",
          "Choose **Take it back** on an unclaimed link, then **Confirm revoke**.",
        ),
        p("The balance returns to your wallet as test ZEC, minus a fee of **$0.08**. The link stops working at once."),
        h2("Why this works"),
        p("Every link key comes from one signature by your wallet. The same wallet gives the same signature, so the same keys come back. See [Keys and signatures](/docs/keys-and-signatures)."),
        h2("When it does not"),
        ul(
          "**Already claimed.** The money belongs to the receiver.",
          "**Another wallet.** Connect the one that created the link.",
          "**Signed differently.** Japri warns you if the signature changed. Use your [backup file](/docs/recover-with-a-backup).",
        ),
      ],
    },
    {
      slug: "recover-with-a-backup",
      title: "Recover with a backup",
      lead: "Lost your wallet? The recovery file is enough on its own.",
      blocks: [
        figure("recover", "Scan with a wallet, or drop in a recovery file"),
        ol(
          "Open [Recover](/recover).",
          "Drop the file into **Use your backup**, or choose **Paste backup instead**.",
          "Choose **Take it back**, then **Confirm revoke**.",
        ),
        h2("Where the money goes"),
        table(
          ["Wallet connected?", "You get"],
          ["Yes", "Test ZEC, in your wallet"],
          ["No", "Test USDT, at an address that only the backup opens"],
        ),
        p("To receive test ZEC, connect your wallet before you confirm."),
      ],
    },
  ],
};
