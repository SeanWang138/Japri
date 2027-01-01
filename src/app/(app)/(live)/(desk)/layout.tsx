import type { ReactNode } from "react";
import { DeskHeader } from "@/presentation/app-shell/desk-header";

export default function DeskLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <DeskHeader />
      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 pt-4 pb-10 md:px-6 md:pt-12">
        {children}
      </main>
    </>
  );
}
