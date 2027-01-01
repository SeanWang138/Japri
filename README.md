<p align="center">
  <a href="https://japri-bnb.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/readme/logo-dark.svg" />
      <img src=".github/readme/logo.svg" alt="Japri" width="220" />
    </picture>
  </a>
</p>

<h1 align="center">Addressless money for chats and agents</h1>

<p align="center">
  Send a link instead of asking for a wallet address. You pay in ZEC, they claim USDT on BNB Chain,<br />
  and an unclaimed link can always come back to you.
</p>

<p align="center">
  <a href="https://japri-bnb.vercel.app"><img src="https://img.shields.io/badge/Live_app-3259D6?style=flat-square" alt="Live app" /></a>
  <a href="https://japri-bnb.vercel.app/demo"><img src="https://img.shields.io/badge/Demo-no_wallet_needed-0A0F24?style=flat-square" alt="Demo, no wallet needed" /></a>
  <a href="https://japri-bnb.vercel.app/docs"><img src="https://img.shields.io/badge/Docs-22_pages-3259D6?style=flat-square" alt="Docs, 22 pages" /></a>
  <a href="https://testnet.bscscan.com/address/0xA51103F39d9772B858C7e80C8dD24B67fACf05Bc"><img src="https://img.shields.io/badge/BNB_Chain-testnet-F0B90B?style=flat-square" alt="BNB Chain testnet" /></a>
</p>

<p align="center">
  <a href="#watch-it">Watch it</a> ·
  <a href="#see-it-work">See it work</a> ·
  <a href="#for-judges">For judges</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#who-sees-what">Privacy</a> ·
  <a href="#evidence">Evidence</a> ·
  <a href="#run-it-yourself">Setup</a> ·
  <a href="https://japri-bnb.vercel.app/docs">Docs</a>
</p>

<p align="center">
  <a href="https://japri-bnb.vercel.app"><img src=".github/readme/cover.webp" alt="Japri landing page: a glowing butterfly above a field of flowers" width="100%" /></a>
</p>

> [!WARNING]
> **Testnet only, and the contracts are not audited.** The ZEC in the app is a valueless test token on BNB testnet, not real Zcash. Never send real funds.

## Watch it

<table>
<tr>
<td width="50%"><a href="https://youtu.be/D7JZNv_cMs4"><img src=".github/readme/video-demo.webp" alt="Watch the demo, 1 minute 59 seconds" width="100%" /></a></td>
<td width="50%"><a href="https://youtu.be/YDwS--btBVI"><img src=".github/readme/video-pitch.webp" alt="Watch the pitch, 1 minute 53 seconds" width="100%" /></a></td>
</tr>
<tr>
<td><b><a href="https://youtu.be/D7JZNv_cMs4">Demo</a></b>: pay, claim and take back on BNB testnet, signed in the real NoirWallet.</td>
<td><b><a href="https://youtu.be/YDwS--btBVI">Pitch</a></b>: the problem, the idea and why ZEC belongs on BNB Chain.</td>
</tr>
</table>

## See it work

<table>
<tr>
<td width="42%">

### 1. Send

Type an amount in ZEC or USDT and see both sides at once. Add a question only the receiver can answer. Save a backup, then approve one readable message in your wallet.

</td>
<td><img src=".github/readme/send.gif" alt="Typing an amount, locking the link with a question and paying with test ZEC" width="100%" /></td>
</tr>
<tr>
<td>

### 2. Claim

The receiver needs no BNB and no app. A wrong answer is refused. The right one pays USDT plus a little BNB for gas, into their own wallet or a new one made on the spot.

</td>
<td><img src=".github/readme/claim.gif" alt="A wrong answer is refused, then the right answer claims 10 dollars" width="100%" /></td>
</tr>
<tr>
<td>

### 3. Take it back

Lost the link? Your wallet finds every unclaimed one on a fresh device, with no link and no answer. The balance returns as test ZEC and the old link dies.

</td>
<td><img src=".github/readme/take-back.gif" alt="Scanning with a wallet, revoking a link and getting test ZEC back" width="100%" /></td>
</tr>
<tr>
<td>

### 4. Hand it to an agent

An AI agent with an empty wallet could start working from one link. This part is a **simulation** today, since the MCP package is not published yet.

</td>
<td><img src=".github/readme/agent.gif" alt="A simulated agent claiming a link into its own new wallet" width="100%" /></td>
</tr>
</table>

<sub>Clips 1 to 3 were recorded on the live site with real BNB testnet transactions, a scripted stand-in for NoirWallet, and waits cut out.</sub>

## For judges

| Question | Short answer |
| --- | --- |
| Can I try it now? | Yes. Open the [demo](https://japri-bnb.vercel.app/demo) without a wallet, or the [live app](https://japri-bnb.vercel.app/app) with NoirWallet. |
| Is it really on chain? | Yes, on BNB testnet. See the [transactions](#evidence). |
| How is NoirWallet used? | One signature creates every link key, so the wallet alone can recover them. It also holds the address that pays. |
| What is new? | The link comes first and the address comes last. The sender can undo it, even after losing the link. |
| What is not done? | Swapping real ZEC and the MCP package. See [Real and not real](#real-and-not-real). |

## Why Japri

Paying someone in crypto starts with an awkward question: *what is your address?* They may not have a wallet. If they do, they may not have gas. And once you know the address, you can read everything it has ever done.

Japri turns that around.

- **No address up front.** Money waits behind a link that fits in any chat.
- **No gas problem.** A relayer pays the fee, and the claim includes BNB for the first transaction.
- **No dead links.** Whatever is not claimed can be taken back.
- **No custody.** Japri never holds a key that can move your money.

## How it works

```mermaid
sequenceDiagram
    actor S as Sender
    participant R as Relayer
    participant V as One-time vault
    actor C as Receiver
    S->>S: NoirWallet signature derives a key for this link
    S->>R: Signed payment in test ZEC
    R->>V: Test USDT
    S-->>C: Link, in any chat
    alt Claimed
        C->>R: Claim signed with the link secret
        R->>V: deployAndClaim
        V->>C: USDT, plus BNB for gas
    else Taken back
        S->>R: Cancel signed with the link key
        R->>V: returnToZec
        V->>S: Test ZEC
    end
```

- **Every link has its own vault.** Its address is known before any contract exists there, so money can wait for free.
- **The secret stays after the `#`.** Browsers never send that part of a URL to a server.
- **The relayer cannot cheat.** Recipient, fee and gas are all inside the signature. Changing one cancels the claim.
- **Locked links need the answer.** It is stretched with `scrypt` and mixed into the claim key. The answer itself is never stored or sent.

## Who sees what

<p align="center">
  <img src=".github/readme/privacy.gif" alt="A slider comparing what the public sees with what the sender sees" width="88%" />
</p>

| | Public | Receiver | Japri server | Sender |
| --- | :---: | :---: | :---: | :---: |
| Amount, claim time, receiving address | ✓ | ✓ | ✓ | ✓ |
| Lock question | – | ✓ | – | ✓ |
| Link secret | – | ✓ | – | ✓ |
| Lock answer, until shared | – | – | – | ✓ |
| Key that takes money back | – | – | – | ✓ |

What this does not hide:

- **On testnet, the payer is public.** Test ZEC lives on BNB testnet, so your `0x` address is visible. Shielded ZEC is the mainnet design.
- **Scanning for your links** asks a public RPC about several vaults at once, so its operator could guess they belong together.
- **Short lock answers can be guessed** by someone who already has the link.

## Real and not real

| Part | Status |
| --- | --- |
| Vaults, claims, take-backs and the relayer | Real transactions on BNB testnet |
| Recovery from a wallet signature or a backup file | Works on BNB testnet |
| ZEC and USDT in the app | Valueless test tokens, at a fixed rate of 1 ZEC = 1,000 USDT |
| NoirWallet | Connect, pay, scan and take back were done by hand with the real extension. Automated tests use a stand-in |
| Real ZEC through NEAR Intents | Not built. It works on mainnet only, and only quotes were checked |
| MCP server for agents | Simulated in the app. Not published |
| Audit | None |

## Evidence

One full round on BNB testnet, recorded for the clips above:

| Step | Transaction |
| --- | --- |
| Pay for a $10 link with 0.0104 test ZEC | [`0xd5f4fd85…1ae154`](https://testnet.bscscan.com/tx/0xd5f4fd859061f7cd7e025272f4bb432e0a0688de89305aa6ab2d118dba1ae154) |
| A wallet without BNB claims it | [`0x65dfcdf0…0ea56`](https://testnet.bscscan.com/tx/0x65dfcdf0de34985debcef6f8fd8b92064ae2861b03da3a9a3fa21c523260ea56) |
| Pay for a second link | [`0x8f8fc2ed…7d76b2`](https://testnet.bscscan.com/tx/0x8f8fc2ed6cc4d7fbf8d49e34acf93bd0f613556bcfa310e7b3e5171e7f7d76b2) |
| Take it back as test ZEC | [`0xb165a61c…b7234`](https://testnet.bscscan.com/tx/0xb165a61ce46e779507a6d4631c89d3355013af9e16b5715576fb3d9afcfb7234) |

| Contract | Address |
| --- | --- |
| Vault factory | [`0xA51103F39d9772B858C7e80C8dD24B67fACf05Bc`](https://testnet.bscscan.com/address/0xA51103F39d9772B858C7e80C8dD24B67fACf05Bc) |
| Test ZEC | [`0x37Aa31Fe929506B50081e741953AC8dEC04faaa8`](https://testnet.bscscan.com/address/0x37Aa31Fe929506B50081e741953AC8dEC04faaa8) |
| Test USDT | [`0xc79BA8904F5e1e4E3F6fc4ccA23fD7E83436455d`](https://testnet.bscscan.com/address/0xc79BA8904F5e1e4E3F6fc4ccA23fD7E83436455d) |

Each of these attempts has a [contract test](contracts/test):

| Attempt | Result |
| --- | --- |
| The relayer changes the recipient, fee or gas | Refused |
| A claim or payment signature is used twice | Refused |
| The vault holds less than the link promises | Refused, and the sender can still take it back |
| A stranger tries to take the money back | Refused |
| The receiving contract attacks the gas transfer | USDT still arrives, and the BNB waits to be collected |

## Run it yourself

You need Node.js 22 and pnpm 10. Contract tests also need [Foundry](https://getfoundry.sh).

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open <http://localhost:3000>. The demo works right away. The app on `/app` also needs `RELAYER_PRIVATE_KEY` in `.env.local`: a fresh testnet wallet holding a little [test BNB](https://www.bnbchain.org/en/testnet-faucet).

| Command | What it does |
| --- | --- |
| `pnpm test` | Money rules, keys and stores |
| `pnpm test:contracts` | Contract tests with fuzzing |
| `pnpm test:e2e` | Contracts, relayer and signatures on a local chain |
| `pnpm test:testnet` | Claim and take-back through the API on testnet |
| `pnpm test:browser` | The whole app in Chrome, on testnet |

<details>
<summary>Environment variables</summary>

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_CHAIN_ID`, `NEXT_PUBLIC_BSC_RPC_URL` | BNB testnet and its RPC |
| `NEXT_PUBLIC_VAULT_FACTORY_ADDRESS`, `NEXT_PUBLIC_USDT_ADDRESS`, `NEXT_PUBLIC_TEST_ZEC_ADDRESS` | The deployed contracts |
| `RELAYER_PRIVATE_KEY` | Pays gas. Server only, and testnet only |
| `DEPLOYER_PRIVATE_KEY` | Only for deploying contracts. Never put it on the server |

</details>

<details>
<summary>Where things live</summary>

| Folder | Role |
| --- | --- |
| [`src/domain`](src/domain) | Money rules, without any dependency |
| [`src/protocol`](src/protocol) | Keys, vault addresses and signatures, shared by browser and server |
| [`src/application`](src/application) | Use cases, as Zustand stores |
| [`src/infrastructure`](src/infrastructure) | NoirWallet, the testnet gateway and the demo gateway |
| [`src/server`](src/server) | The relayer and its limits |
| [`src/presentation`](src/presentation) | Screens, motion and design |
| [`contracts`](contracts) | Solidity contracts, tests and deployment |

Built with Next.js 16, React 19, Tailwind CSS 4, GSAP, viem, OpenZeppelin and the NoirWallet SDK.

</details>

## Next

- [ ] Pay with real shielded ZEC through NEAR Intents
- [ ] Publish the MCP server, so agents can claim for real
- [ ] Scan for links without revealing that they belong together
- [ ] Contract audit before any real money

---

<p align="center">
  Built for the Shielded Labs × NoirWallet track of the <a href="https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon">BNB Privacy Hackathon</a>.
</p>
