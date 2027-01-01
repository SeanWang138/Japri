import { draw, SIZE, type Box } from "@/presentation/privacy/iso";

const slab = (z: number): Box => ({ x: 0, y: 0, z, w: 4, d: 4, h: 0.8 });
const sheet = (x: number): Box => ({ x, y: 0, z: 0, w: 0.8, d: 2.4, h: 3.4 });
const rail = (z: number): Box => ({ x: 0, y: 0, z, w: 0.8, d: 6, h: 0.8 });
const post = (y: number): Box[] =>
  [[0, 1], [1.8, 2.4], [5, 1]].map(([z, h]) => ({ x: 0, y, z, w: 0.8, d: 0.8, h }));

const cards = [
  {
    title: "ZEC balance",
    text: "Your balance and where it came from stay in the shielded pool.",
    tag: "Shielded pool",
    art: draw([slab(0), slab(1.5), slab(3)]),
  },
  {
    title: "Separate sends",
    text: "Each link has its own cancel key, so your sends do not connect on BscScan.",
    tag: "One key per link",
    art: draw([sheet(0), sheet(3.2), sheet(6.4)]),
  },
  {
    title: "Link secret",
    text: "It sits after the # and never goes to a server.",
    tag: "Stays in the browser",
    art: draw([rail(1), rail(4.2), ...post(1), ...post(4.2)]),
  },
  {
    title: "Agent keys",
    text: "Made and kept on the agent's own machine.",
    tag: "Local only",
    art: draw([
      { x: 0, y: 0, z: 0, w: 4, d: 4, h: 1 },
      { x: 1.1, y: 1.1, z: 1, w: 1.8, d: 1.8, h: 1.8 },
    ]),
  },
];

const PHASE_MS = 28;
const pixel = "opacity-(--on) transition-opacity duration-[1ms] ease-[steps(1)]";
const delay = (phase: number) => ({ transitionDelay: `${phase * PHASE_MS}ms` });

const Drawing = ({ lines, phases }: ReturnType<typeof draw>) => (
  <svg
    aria-hidden
    width={SIZE + 1}
    height={SIZE + 1}
    viewBox={`-0.5 -0.5 ${SIZE + 1} ${SIZE + 1}`}
  >
    <g className="fill-paper stroke-ink" strokeLinejoin="round">
      {lines.map((line) => (
        <path key={line} d={line} />
      ))}
    </g>
    <g className="fill-paper stroke-paper" shapeRendering="crispEdges">
      {phases.map(({ blank }, phase) => (
        <path key={phase} d={blank} className={pixel} style={delay(phase)} />
      ))}
    </g>
    <g className="stroke-beam" shapeRendering="crispEdges">
      {phases.map(({ top, side }, phase) => (
        <g key={phase} className={pixel} style={delay(phase)}>
          <path d={top} className="fill-paper" />
          <path d={side} className="fill-beam" />
        </g>
      ))}
    </g>
  </svg>
);

export const PrivateCards = () => (
  <ul data-motion="group" className="mt-14 grid gap-1 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
    {cards.map(({ title, text, tag, art }, index) => (
      <li key={title}>
        <article
          tabIndex={0}
          className="flex h-full min-h-80 flex-col border border-line p-5 -outline-offset-2 [--on:0] [--tone:var(--color-ink)] hover:[--on:1] hover:[--tone:var(--color-beam)] focus-visible:[--on:1] focus-visible:[--tone:var(--color-beam)] lg:min-h-[23rem] [@media(hover:none)]:focus:[--on:1] [@media(hover:none)]:focus:[--tone:var(--color-beam)]"
        >
          <div className="flex items-start justify-between">
            <Drawing {...art} />
            <span aria-hidden className="font-mono text-xs">
              <span className="text-mist">{"// "}</span>00{index + 1}
            </span>
          </div>
          <h3 className="mt-8 text-xl tracking-[-0.02em] text-(--tone)">{title}</h3>
          <p className="mt-2 text-[15px] leading-snug text-mist lg:[@media(hover:hover)]:[clip-path:inset(0_0_calc((1-var(--on))*100%)_0)] lg:[@media(hover:hover)]:[transition:clip-path_200ms_steps(5)]">
            {text}
          </p>
          <p className="mt-auto pt-8 font-mono text-[11px] tracking-[-0.02em] text-mist uppercase">
            <span className="bg-soft px-1.5 py-1">{tag}</span>
          </p>
        </article>
      </li>
    ))}
  </ul>
);
