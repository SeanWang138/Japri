export const PixelGlyph = ({ d, mark }: { d: string; mark?: string }) => (
  <svg
    aria-hidden
    width={18}
    height={18}
    viewBox="0 0 9 9"
    fill="currentColor"
    shapeRendering="crispEdges"
    className="shrink-0"
  >
    <path d={d} />
    {mark && <path d={mark} className="fill-verified" />}
  </svg>
);
