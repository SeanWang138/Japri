type Stem = { x: number; height: number; phase: number; bloom: boolean };

const ROWS = 62;
const BLOOM = ["..##.##..", ".#######.", "###.#.###", ".#######.", "..#####.."];

const left: Stem[] = [
  { x: 7, height: 52, phase: 0, bloom: true },
  { x: 20, height: 35, phase: 2.1, bloom: true },
];

const square = (x: number, y: number, width = 1) => `M${x} ${y}h${width}v1h-${width}z`;

const sway = (row: number, phase: number) => Math.round(Math.sin(row / 6 + phase) * 1.8);

const stemPath = ({ x, height, phase }: Stem): string => {
  const cells: string[] = [];
  for (let row = 0; row < height; row++) {
    const at = x + sway(row, phase);
    cells.push(square(at, ROWS - 1 - row));
    if (row % 9 === 5) cells.push(square(at + 1, ROWS - 2 - row, 3), square(at + 2, ROWS - 3 - row, 2));
    if (row % 9 === 1) cells.push(square(at - 3, ROWS - 2 - row, 3), square(at - 3, ROWS - 3 - row, 2));
  }
  return cells.join("");
};

const bloomPath = ({ x, height, phase }: Stem): string => {
  const at = x + sway(height - 1, phase) - 4;
  return BLOOM.flatMap((line, row) =>
    Array.from(line, (cell, column) =>
      cell === "#" ? square(at + column, ROWS - height - 5 + row) : "",
    ),
  ).join("");
};

const stems = left.map(stemPath).join("");
const blooms = left.filter(({ bloom }) => bloom).map(bloomPath).join("");

const single = BLOOM.flatMap((line, row) =>
  Array.from(line, (cell, column) => (cell === "#" ? square(column, row) : "")),
).join("");

export const PixelBloom = () => (
  <svg aria-hidden viewBox="0 0 9 5" shapeRendering="crispEdges" className="h-[25px] w-[45px]">
    <path d={single} fill="#5b82f0" />
  </svg>
);

export const PixelMeadow = ({ mirrored = false }: { mirrored?: boolean }) => (
  <svg
    aria-hidden
    viewBox={`0 0 28 ${ROWS}`}
    shapeRendering="crispEdges"
    className={`pointer-events-none absolute bottom-0 hidden h-[266px] w-auto min-[1440px]:block ${mirrored ? "right-3 -scale-x-100" : "left-3"}`}
  >
    <path d={stems} fill="#1f3b97" opacity="0.65" />
    <path d={blooms} fill="#5b82f0" opacity="0.9" />
  </svg>
);
