import type { ReactNode } from "react";
import { Garden } from "@/presentation/garden/garden";
import { StatusBar } from "@/presentation/app-shell/status-bar";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate flex min-h-svh flex-col text-ink">
      <div aria-hidden className="app-sky">
        <Garden still preload />
      </div>
      <div className="flex flex-1 flex-col pb-16 lg:pb-12">{children}</div>
      <StatusBar />
    </div>
  );
}
