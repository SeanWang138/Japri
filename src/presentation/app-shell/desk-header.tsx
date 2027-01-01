"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePaths } from "@/presentation/app-shell/workspace";
import { BrandTile, Wordmark } from "@/presentation/ui/brand";

export const DeskHeader = () => {
  const pathname = usePathname();
  const { send, recover, connect } = usePaths();
  const destinations = [
    { href: send, label: "Send" },
    { href: recover, label: "Recover" },
    { href: connect, label: "Connect AI" },
  ];

  return (
    <header className="flex flex-wrap items-center gap-x-12 px-4 pt-3 md:px-6">
      <Link href="/" aria-label="Japri home" className="flex min-h-12 items-center gap-2.5">
        <BrandTile size={28} />
        <Wordmark className="h-[26px] w-auto translate-y-[2px]" />
      </Link>
      <nav aria-label="App" className="-mx-3 flex max-sm:w-[calc(100%+24px)]">
        {destinations.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className="flex min-h-12 items-center px-3 font-mono text-[13px] font-medium tracking-[-0.02em] text-mist uppercase transition-colors hover:text-ink aria-[current=page]:text-beam"
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
};
