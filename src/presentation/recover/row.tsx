import type { ReactNode } from "react";
import { label as labelText, numeric } from "@/presentation/app-shell/styles";

export const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4">
    <dt className={`${labelText} shrink-0`}>{label}</dt>
    <dd className={`${numeric} min-w-0 text-right text-[15px] wrap-anywhere`}>{children}</dd>
  </div>
);
