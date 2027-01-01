"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeLink } from "@/presentation/app-shell/home-link";
import { WalletButton } from "@/presentation/app-shell/wallet-button";
import { usePaths } from "@/presentation/app-shell/workspace";

export const DeskHeader = () => {
  const pathname = usePathname();
  const { send, recover, connect, faucet } = usePaths();
  const destinations = [
    { href: send, label: "Send" },
    { href: recover, label: "Recover" },
    { href: connect, label: "Connect AI" },
    ...(faucet ? [{ href: faucet, label: "Faucet" }] : []),
  ];

  return (
    <header className="relative z-10 flex flex-wrap items-center gap-x-12 px-4 pt-3 md:px-6">
      <HomeLink className="min-h-12" />
      <nav aria-label="App" className="-mx-3 flex max-md:order-last max-md:w-[calc(100%+24px)]">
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
      <div className="ml-auto">
        <WalletButton />
      </div>
    </header>
  );
};
