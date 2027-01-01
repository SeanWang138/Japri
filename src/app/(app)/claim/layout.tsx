import Link from "next/link";
import type { ReactNode } from "react";
import { BrandTile, Wordmark } from "@/presentation/ui/brand";

export default function ClaimLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="flex justify-center px-4 pt-6 md:pt-10">
        <Link href="/" aria-label="Japri home" className="flex min-h-11 items-center gap-2.5">
          <BrandTile size={28} />
          <Wordmark className="h-[26px] w-auto translate-y-[2px]" />
        </Link>
      </header>
      <main className="flex-1 px-4 py-6 md:py-8">{children}</main>
    </>
  );
}
