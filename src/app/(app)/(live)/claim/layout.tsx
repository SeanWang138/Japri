import type { ReactNode } from "react";
import { HomeLink } from "@/presentation/app-shell/home-link";

export default function ClaimLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="flex justify-center px-4 pt-6 md:pt-10">
        <HomeLink className="min-h-11" />
      </header>
      <main className="flex-1 px-4 py-6 md:py-8">{children}</main>
    </>
  );
}
