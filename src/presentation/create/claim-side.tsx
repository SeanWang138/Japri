import Link from "next/link";
import { useState } from "react";
import type { PreparedVault } from "@/application/japri-gateway";
import { formatUsd, type Receiver } from "@/domain/handoff";
import { DEFAULT_EXPIRY_HOURS } from "@/domain/vault";
import { CopyAction } from "@/presentation/app-shell/copy-action";
import { label, quietAction, textAction, title } from "@/presentation/app-shell/styles";
import { usePaths } from "@/presentation/app-shell/workspace";
import { useCreate, useSentLink } from "@/presentation/create/use-create";
import {
  ArrowSquareOutIcon,
  TelegramLogoIcon,
  WhatsappLogoIcon,
} from "@/presentation/ui/icons";
import { ClaimPreview } from "@/presentation/ui/claim-preview";
import { LinkMessage } from "@/presentation/ui/link-message";
import { receivers } from "@/presentation/ui/receivers";
import { Segmented } from "@/presentation/ui/segmented";

const PersonActions = ({ link, netCents }: { link: string; netCents: number }) => {
  const message = `I sent you ${formatUsd(netCents)} with Japri. Open this link to claim it:`;
  const targets = [
    {
      name: "WhatsApp",
      Icon: WhatsappLogoIcon,
      href: `whatsapp://send?text=${encodeURIComponent(`${message} ${link}`)}`,
    },
    {
      name: "Telegram",
      Icon: TelegramLogoIcon,
      href: `tg://msg_url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(message)}`,
    },
  ];

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {targets.map(({ name, Icon, href }) => (
          <a
            key={name}
            href={href}
            aria-label={`Share to ${name}`}
            className={`${quietAction} grow px-3!`}
          >
            <Icon size={20} aria-hidden />
            {name}
          </a>
        ))}
      </div>
      <p className={`${label} mt-3`}>If no app opens, copy the link instead.</p>
      <a href={link} target="_blank" rel="noopener noreferrer" className={`${textAction} mt-2`}>
        Open claim page
        <ArrowSquareOutIcon size={16} aria-hidden />
      </a>
    </div>
  );
};

const AgentActions = ({ link }: { link: string }) => {
  const { connect } = usePaths();

  return (
    <div>
      <CopyAction
        text={`Claim this and set up your wallet: ${link}`}
        label="Copy for your agent"
        className={`${quietAction} w-full`}
      />
      <Link href={connect} className={`${textAction} mt-2`}>
        Connect an AI agent
      </Link>
    </div>
  );
};

const LinkHandoff = ({ prepared, receiver }: { prepared: PreparedVault; receiver: Receiver }) => {
  const { link, vault } = prepared;
  const { recover } = usePaths();

  return (
    <div className="rise-in space-y-6">
      <LinkMessage receiver={receiver} netCents={vault.netCents} link={link} />
      {receiver === "person" ? (
        <PersonActions link={link} netCents={vault.netCents} />
      ) : (
        <AgentActions link={link} />
      )}
      <p className="leading-relaxed text-mist">
        Anyone with the link{vault.question && " and the answer"} can claim it for{" "}
        {DEFAULT_EXPIRY_HOURS} hours, unless you take it back first in{" "}
        <Link href={recover} className="text-ink underline underline-offset-4">
          Recover
        </Link>
        .
      </p>
    </div>
  );
};

export const ClaimSide = () => {
  const prepared = useCreate((state) => (state.step === "ready" ? state.prepared : null));
  const draft = useCreate((state) => state.draft);
  const arriving = useCreate((state) => state.step === "funding");
  const sent = useSentLink();
  const [receiver, setReceiver] = useState<Receiver>("person");

  return (
    <div className="min-w-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className={title}>They claim</h2>
        <Segmented
          name="receiver"
          legend="Who claims the link"
          options={receivers}
          value={receiver}
          onChange={setReceiver}
        />
      </div>
      {!prepared && <ClaimPreview receiver={receiver} draft={draft} arriving={arriving} />}
      {prepared && sent === "open" && (
        <LinkHandoff key={receiver} prepared={prepared} receiver={receiver} />
      )}
      {prepared && sent !== "open" && (
        <p className="leading-relaxed text-mist">This link is empty now.</p>
      )}
    </div>
  );
};
