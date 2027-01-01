import Image from "next/image";
import icon from "@/app/icon.svg";

export const BrandTile = ({ size }: { size: number }) => (
  <Image src={icon} alt="" width={size} height={size} />
);

export const Wordmark = ({ className }: { className?: string }) => (
  <svg viewBox="-1.500 2 120 52" role="img" aria-label="Japri" className={className}>
    <g fill="none" stroke="currentColor" strokeWidth="5.2" strokeLinecap="round">
      <path d="M9 16V43A7.500 7.500 0 0 1 1.500 50.500" />
      <circle cx="31" cy="28" r="12" />
      <path d="M43 16V40" />
      <path d="M56 16V51" />
      <circle cx="68" cy="28" r="12" />
      <path d="M92 40V28A12 12 0 0 1 103 16.100" />
      <path d="M115 16V40" />
    </g>
    <g fill="currentColor">
      <circle cx="9" cy="6" r="3.300" />
      <circle cx="115" cy="6" r="3.300" />
    </g>
  </svg>
);

export const ButterflyGlyph = ({ className }: { className?: string }) => (
  <svg viewBox="4 10 56 50" overflow="visible" fill="currentColor" aria-hidden className={className}>
    <g data-half className="origin-[32px_32px]">
      <path d="M30.700 31.500C29.500 20 20.500 11.500 10.500 12C6 12.200 5 16 6.500 20C9 27.500 17 33.500 30.700 33.500Z" />
      <path
        d="M30.700 35C20 34.500 12.500 37.500 12.500 43.500C12.500 49.500 17.500 52 21.500 51.500C21.500 54.500 20.500 56.500 19 58.500C26 56.500 30 47.500 30.700 36.500Z"
        opacity=".6"
      />
    </g>
    <g data-half className="origin-[32px_32px]">
      <path d="M33.300 31.500C34.500 20 43.500 11.500 53.500 12C58 12.200 59 16 57.500 20C55 27.500 47 33.500 33.300 33.500Z" />
      <path
        d="M33.300 35C44 34.500 51.500 37.500 51.500 43.500C51.500 49.500 46.500 52 42.500 51.500C42.500 54.500 43.500 56.500 45 58.500C38 56.500 34 47.500 33.300 36.500Z"
        opacity=".6"
      />
    </g>
  </svg>
);
