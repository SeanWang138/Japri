import { formatUsd, GAS_CENTS } from "@/domain/handoff";
import { label, numeric } from "@/presentation/app-shell/styles";
import { Coin } from "@/presentation/ui/coin";

export const ClaimAmount = ({ netCents, caption }: { netCents: number; caption: string }) => (
  <div>
    <p className={label}>
      {caption} <Coin symbol="USDT" />
    </p>
    <p className="mt-2 text-[3.25rem] leading-none tracking-[-0.03em] tabular-nums">
      {formatUsd(netCents)}
    </p>
    <p className={`${numeric} mt-3 text-mist`}>+ {formatUsd(GAS_CENTS)} BNB for gas</p>
  </div>
);
