import { noise } from "@/presentation/privacy/iso";
import { SplitView } from "@/presentation/privacy/split-view";
import { Coin } from "@/presentation/ui/coin";

const publicRows = [
  {
    id: "amount",
    name: "Amount",
    text: (
      <>
        $10.00 <Coin symbol="USDT" />
      </>
    ),
  },
  { id: "claimed", name: "Claimed", text: "Jan 1, 14:20" },
  { id: "recipient", name: "Recipient", text: "0x8f2c…41ab" },
  {
    id: "refund",
    name: (
      <>
        <Coin symbol="ZEC" /> refund address
      </>
    ),
    text: "u1q7…9fk2",
  },
];

const FIELD = 900;
const PITCH = 5;

const bars = (row: number) =>
  Array.from({ length: FIELD / PITCH }, (_, index) => {
    const swell = Math.sin(index / 11 + row * 2.1) * 16 + Math.sin(index / 4.3 + row) * 9;
    const height = Math.round(58 + swell + noise(index + 1 + row * FIELD) * 17);
    return `M${index * PITCH + 3} 100V${100 - height}`;
  }).join("");

const privateRows = [
  { label: "Paid from", value: "u1m4…c8de" },
  { label: "Your other sends", value: "3 links" },
  { label: "Link secret", value: "#eyJ2Ijox…" },
].map((row, index) => ({ ...row, field: bars(index) }));

const Bars = ({ field, className }: { field: string; className: string }) => (
  <svg
    aria-hidden
    viewBox={`0 0 ${FIELD} 100`}
    preserveAspectRatio="none"
    strokeWidth={2}
    shapeRendering="crispEdges"
    className={`absolute right-0 bottom-0 h-full max-w-none ${className}`}
    style={{ width: FIELD }}
  >
    <path d={field} />
  </svg>
);

const row = "grid grid-cols-[var(--label)_minmax(0,1fr)] items-center border-t border-line";
const label = "pr-1 pl-4 text-[13px] leading-tight text-mist md:pl-5 md:text-base";
const value = "font-mono text-xs tracking-[-0.03em] md:text-base";

export const ViewComparison = () => (
  <figure className="mt-14 border border-line [--tall:4.5rem] md:[--tall:6rem] [--seam:calc(var(--tall)*3)]">
    <figcaption className="px-4 py-3 font-mono text-[11px] tracking-[-0.02em] text-mist uppercase md:px-5">
      Example: one $10 link
    </figcaption>
    <SplitView>
      <dl>
        {publicRows.map(({ id, name, text }) => (
          <div key={id} className={`${row} h-14 md:h-16`}>
            <dt className={label}>{name}</dt>
            <dd className={`${value} pointer-events-none relative z-10 pr-4 text-right md:pr-5`}>
              <span className="bg-paper py-1">{text}</span>
            </dd>
          </div>
        ))}
        {privateRows.map(({ label: name, value: text, field }) => (
          <div key={name} className={`${row} h-(--tall)`}>
            <dt className={label}>
              {name}
              <span className="sr-only"> (only you can see this)</span>
            </dt>
            <dd className={`${value} relative h-full overflow-hidden`}>
              <div className="absolute inset-0 flex justify-end text-beam [clip-path:inset(0_0_0_var(--split))]">
                <Bars field={field} className="stroke-beam/25" />
                <span className="relative flex items-center bg-paper pr-4 pl-2 md:pr-5 md:pl-3">{text}</span>
              </div>
              <div className="absolute inset-0 [clip-path:inset(0_calc(100%-var(--split))_0_0)]">
                <Bars field={field} className="stroke-line" />
              </div>
            </dd>
          </div>
        ))}
      </dl>
    </SplitView>
  </figure>
);
