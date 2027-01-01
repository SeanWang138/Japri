import type { ReactNode } from "react";
import { numeric } from "@/presentation/app-shell/styles";

export const FactRow = ({ label, children }: { label: ReactNode; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4">
    <dt className="text-mist">{label}</dt>
    <dd className={`${numeric} shrink-0 text-right`}>{children}</dd>
  </div>
);
