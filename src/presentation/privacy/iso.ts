export type Box = { x: number; y: number; z: number; w: number; d: number; h: number };

type Point = [number, number];

type Face = { kind: "top" | "side"; points: Point[] };

const CELL = 6;
const CELLS = 20;
const SWEEP = 6;
const SCATTER = 4;

export const SIZE = CELL * CELLS;
export const PHASES = SWEEP + SCATTER;

const project = (x: number, y: number, z: number): Point => [
  (x - y) * Math.cos(Math.PI / 6),
  (x + y) / 2 - z,
];

export const noise = (seed: number) => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};

export const toFaces = (boxes: Box[]): Face[] =>
  [...boxes]
    .sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x)
    .flatMap(({ x, y, z, w, d, h }): Face[] => {
      const [right, front, top] = [x + w, y + d, z + h];
      return [
        {
          kind: "side",
          points: [
            project(x, front, top),
            project(right, front, top),
            project(right, front, z),
            project(x, front, z),
          ],
        },
        {
          kind: "side",
          points: [
            project(right, front, top),
            project(right, y, top),
            project(right, y, z),
            project(right, front, z),
          ],
        },
        {
          kind: "top",
          points: [
            project(x, y, top),
            project(right, y, top),
            project(right, front, top),
            project(x, front, top),
          ],
        },
      ];
    });

const fit = (faces: Face[]): Face[] => {
  const points = faces.flatMap((face) => face.points);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, bottom] = [Math.min(...xs), Math.max(...ys)];
  const span = Math.max(Math.max(...xs) - left, bottom - Math.min(...ys));
  const scale = (SIZE - 2) / span;

  return faces.map(({ kind, points }) => ({
    kind,
    points: points.map(([x, y]): Point => [
      (x - left) * scale + 1,
      (y - bottom) * scale + SIZE - 1,
    ]),
  }));
};

export const contains = (polygon: Point[], [x, y]: Point) => {
  const sides = polygon.map(([ax, ay], index) => {
    const [bx, by] = polygon[(index + 1) % polygon.length];
    return (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  });
  return sides.every((side) => side >= 0) || sides.every((side) => side <= 0);
};

const toPath = (points: Point[]) =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;

export const draw = (boxes: Box[]) => {
  const faces = fit(toFaces(boxes));
  const phases = Array.from({ length: PHASES }, () => ({ blank: "", top: "", side: "" }));

  for (let index = 0; index < CELLS * CELLS; index++) {
    const [column, row] = [index % CELLS, Math.floor(index / CELLS)];
    const [x, y] = [column * CELL, row * CELL];
    const face = faces.findLast(({ points }) => contains(points, [x + CELL / 2, y + CELL / 2]));
    const sweep = ((column + row) / (2 * CELLS)) * SWEEP;
    const phase = phases[Math.floor(sweep + noise(index + 1) * SCATTER)];
    const square = `M${x} ${y}h${CELL}v${CELL}h-${CELL}z`;

    phase.blank += square;
    if (face) phase[face.kind] += square;
  }

  return { lines: faces.map(({ points }) => toPath(points)), phases };
};
