import type { Receiver } from "@/domain/handoff";

const PixelGlyph = ({ d }: { d: string }) => (
  <svg aria-hidden width={18} height={18} viewBox="0 0 9 9" fill="currentColor" shapeRendering="crispEdges">
    <path d={d} />
  </svg>
);

const person = "M3 0h3v1h-3zM2 1h5v1h-5zM2 2h5v1h-5zM3 3h3v1h-3zM2 5h5v1h-5zM1 6h7v1h-7zM0 7h9v1h-9zM0 8h9v1h-9z";

const agent = "M1 0h1v1h-1zM7 0h1v1h-1zM2 1h1v1h-1zM6 1h1v1h-1zM1 2h7v1h-7zM0 3h9v1h-9zM0 4h2v1h-2zM3 4h3v1h-3zM7 4h2v1h-2zM0 5h2v1h-2zM3 5h3v1h-3zM7 5h2v1h-2zM0 6h9v1h-9zM0 7h9v1h-9zM1 8h7v1h-7z";

export const receivers = [
  { value: "person" as Receiver, label: "Person", icon: <PixelGlyph d={person} /> },
  { value: "agent" as Receiver, label: "AI agent", icon: <PixelGlyph d={agent} /> },
];
