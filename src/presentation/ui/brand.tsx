import Image from "next/image";
import icon from "@/app/icon.svg";

export const BrandTile = ({ size }: { size: number }) => (
  <Image src={icon} alt="" width={size} height={size} />
);

export const ButterflyGlyph = ({ className }: { className?: string }) => (
  <svg viewBox="4 10 56 50" overflow="visible" fill="currentColor" aria-hidden className={className}>
    <g data-half>
      <path d="M30.700 31.500C29.500 20 20.500 11.500 10.500 12C6 12.200 5 16 6.500 20C9 27.500 17 33.500 30.700 33.500Z" />
      <path
        d="M30.700 35C20 34.500 12.500 37.500 12.500 43.500C12.500 49.500 17.500 52 21.500 51.500C21.500 54.500 20.500 56.500 19 58.500C26 56.500 30 47.500 30.700 36.500Z"
        opacity=".6"
      />
    </g>
    <g data-half>
      <path d="M33.300 31.500C34.500 20 43.500 11.500 53.500 12C58 12.200 59 16 57.500 20C55 27.500 47 33.500 33.300 33.500Z" />
      <path
        d="M33.300 35C44 34.500 51.500 37.500 51.500 43.500C51.500 49.500 46.500 52 42.500 51.500C42.500 54.500 43.500 56.500 45 58.500C38 56.500 34 47.500 33.300 36.500Z"
        opacity=".6"
      />
    </g>
  </svg>
);
