"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandTile, Wordmark } from "@/presentation/ui/brand";

export const HomeLink = ({ className }: { className: string }) => {
  const [wanted, setWanted] = useState(false);
  const want = () => setWanted(true);

  return (
    <Link
      href="/"
      prefetch={wanted ? null : false}
      onMouseEnter={want}
      onTouchStart={want}
      onFocus={want}
      aria-label="Japri home"
      className={`flex items-center gap-2.5 ${className}`}
    >
      <BrandTile size={28} />
      <Wordmark className="h-[26px] w-auto translate-y-[2px]" />
    </Link>
  );
};
