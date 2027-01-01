import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";

export const Disclosure = ({ summary, children }: { summary: string; children: ReactNode }) => (
  <details className="group border-t border-line">
    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-medium [&::-webkit-details-marker]:hidden">
      {summary}
      <CaretDownIcon
        size={16}
        aria-hidden
        className="transition-transform duration-200 group-open:rotate-180"
      />
    </summary>
    <div className="pb-4">{children}</div>
  </details>
);
