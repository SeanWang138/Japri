import { formatUsd, type Receiver } from "@/domain/handoff";

type LinkMessageProps = {
  receiver: Receiver;
  netCents: number;
  link: string;
};

export const LinkMessage = ({ receiver, netCents, link }: LinkMessageProps) =>
  receiver === "person" ? (
    <div className="max-w-sm rounded-2xl rounded-bl-none bg-beam p-4 text-white">
      <p>{formatUsd(netCents)} for you.</p>
      <p className="mt-2 line-clamp-3 font-mono text-sm break-all">{link}</p>
    </div>
  ) : (
    <div className="rounded-lg bg-ink p-4 font-mono text-sm leading-relaxed">
      <p className="text-white">&gt; Claim this and set up your wallet</p>
      <p className="mt-2 line-clamp-3 break-all text-[#a9c4ff]">{link}</p>
    </div>
  );
