import { Panel } from "@/presentation/app-shell/boxes";
import { code, divider, title } from "@/presentation/app-shell/styles";

type Tool = { name: string; does: string };

const localTools: Tool[] = [
  {
    name: "japri_inspect_link",
    does: "Reads a link: the amount, when it expires and whether it is locked.",
  },
  {
    name: "japri_claim_bootstrap",
    does: "Makes a wallet for the agent, then claims the USDT and BNB gas into it.",
  },
];

const sharedTools: Tool[] = [
  { name: "japri_quote_provision", does: "Tells you how much ZEC a link will cost." },
  { name: "japri_create_handoff", does: "Drafts a link and gives you a page to approve it." },
  { name: "japri_track_capability", does: "Checks if a link is funded, claimed or taken back." },
  { name: "japri_prepare_revoke", does: "Drafts a return to ZEC and gives you a page to approve it." },
];

type LaneProps = { name: string; note: string; tools: Tool[] };

const Lane = ({ name, note, tools }: LaneProps) => (
  <div className="min-w-0">
    <h3 className="text-lg leading-snug tracking-tight">{name}</h3>
    <p className="mt-2 leading-relaxed text-mist">{note}</p>
    <dl className="mt-6 space-y-4">
      {tools.map(({ name: tool, does }) => (
        <div key={tool}>
          <dt className={`${code} wrap-anywhere`}>{tool}</dt>
          <dd className="mt-1 text-[15px] leading-normal text-mist">{does}</dd>
        </div>
      ))}
    </dl>
  </div>
);

export const KeyBoundary = () => (
  <Panel>
    <h2 className={title}>Where the keys are</h2>
    <div className="mt-6 grid gap-x-16 gap-y-10 md:grid-cols-2">
      <Lane
        name="Only on your machine"
        note="The agent's wallet key and the secret part of the link, after the #, never leave it."
        tools={localTools}
      />
      <Lane
        name="Remote or local, no secrets"
        note="These tools work with amounts and public addresses. They never receive a key or a link secret."
        tools={sharedTools}
      />
    </div>
    <p className={`${divider} mt-8 pt-5 leading-relaxed`}>
      The agent never gets your ZEC key. Paying always needs your approval in NoirWallet.
    </p>
  </Panel>
);
