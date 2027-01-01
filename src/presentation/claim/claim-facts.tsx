import type { ReactNode } from "react";
import { divider, numeric } from "@/presentation/app-shell/styles";

export type Fact = { term: string; value: ReactNode };

export const ClaimFacts = ({ facts }: { facts: Fact[] }) => (
  <dl className={`${divider} space-y-3 pt-5`}>
    {facts.map(({ term, value }) => (
      <div key={term} className="flex justify-between gap-4">
        <dt className="text-mist">{term}</dt>
        <dd className={`${numeric} text-right`}>{value}</dd>
      </div>
    ))}
  </dl>
);
