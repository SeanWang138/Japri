import Image from "next/image";
import {
  amountIn,
  describeLimit,
  draftNetCents,
  formatUsd,
  formatZec,
  MAX_NET_CENTS,
  MIN_NET_CENTS,
  quoteDraft,
  reviewDraft,
  type AmountUnit,
  type Draft,
} from "@/domain/handoff";
import { Coin } from "@/presentation/ui/coin";
import usdt from "@/presentation/ui/coins/usdt.svg";
import zec from "@/presentation/ui/coins/zec.svg";
import { Segmented } from "@/presentation/ui/segmented";

type AmountFieldProps = {
  draft: Draft;
  presets: number[];
  error: string | null;
  onChange: (changes: Pick<Draft, "amount"> | Pick<Draft, "amount" | "unit">) => void;
};

const units: { value: AmountUnit; label: string; icon: React.ReactNode }[] = [
  { value: "ZEC", label: "ZEC", icon: <Image src={zec} alt="" className="size-[18px]" /> },
  { value: "USDT", label: "USDT", icon: <Image src={usdt} alt="" className="size-[18px]" /> },
];

export const AmountField = ({ draft, presets, error, onChange }: AmountFieldProps) => {
  const { amount, unit } = draft;
  const typed = draftNetCents(draft);
  const review = reviewDraft({ ...draft, locked: false });
  const quote = quoteDraft(draft);
  const problem = error ?? (quote && !review.ok ? review.message : null);

  const changeUnit = (next: AmountUnit) =>
    onChange({
      unit: next,
      amount: typed === null || typed < 0 ? amountIn(next, MIN_NET_CENTS) : amountIn(next, typed),
    });

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="amount" className="text-sm text-mist">
          Amount
        </label>
        <Segmented
          name="amount-unit"
          legend="Type the amount in"
          options={units}
          value={unit}
          onChange={changeUnit}
        />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          id="amount"
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          maxLength={10}
          placeholder="0"
          value={amount}
          onChange={(event) => onChange({ amount: event.target.value.replace(",", ".") })}
          aria-invalid={problem !== null}
          aria-describedby="amount-hint"
          className="h-14 w-0 min-w-0 grow-999 basis-32 rounded-lg border border-[#c5cfe6] bg-paper px-4 text-2xl tabular-nums text-ink placeholder:text-mist aria-invalid:border-signal disabled:bg-soft disabled:text-mist"
        />
        <div role="group" aria-label="Quick amounts" className="flex grow basis-54 gap-2">
          {presets.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={typed === preset}
              onClick={() => onChange({ amount: amountIn(unit, preset) })}
              className="pixel-fill h-14 min-w-12 flex-1 rounded-lg border border-[#c5cfe6] bg-paper px-3 text-ink transition-colors [--fill:var(--color-ink)] not-disabled:hover:text-white aria-pressed:border-ink disabled:text-mist"
            >
              ${preset / 100}
            </button>
          ))}
        </div>
      </div>
      <p
        id="amount-hint"
        role={error ? "alert" : undefined}
        className={`mt-2 text-sm ${problem ? "text-signal-text" : "text-mist"}`}
      >
        {problem ??
          `From ${describeLimit(unit, MIN_NET_CENTS)} to ${describeLimit(unit, MAX_NET_CENTS)} per link.`}
      </p>
      <dl className="mt-5 space-y-2 rounded-lg bg-paper p-4">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-mist">You send</dt>
          <dd className="text-lg tabular-nums">
            {formatZec(quote?.sendCents ?? 0)} <Coin symbol="ZEC" />
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-mist">They get</dt>
          <dd className="text-lg tabular-nums">
            {formatUsd(quote?.getCents ?? 0)} <Coin symbol="USDT" />
          </dd>
        </div>
      </dl>
    </div>
  );
};
