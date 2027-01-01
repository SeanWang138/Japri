import Link from "next/link";
import { PrivateCards } from "@/presentation/privacy/private-cards";
import { ViewComparison } from "@/presentation/privacy/view-comparison";
import { primaryButton } from "@/presentation/ui/button";

const SectionRule = ({ index, name }: { index: string; name: string }) => (
  <p className="flex items-center gap-3 font-mono text-xs tracking-[-0.02em] text-mist uppercase">
    <span>[ {index}/02 ]</span>
    <span aria-hidden className="h-px w-6 bg-line" />
    <span>
      <span aria-hidden>&gt; </span>
      {name}
    </span>
    <span aria-hidden className="ml-6 h-px flex-1 bg-line" />
    <span aria-hidden className="-ml-3 size-1 bg-mist/40" />
  </p>
);

const Slash = () => (
  <span aria-hidden className="text-mist/40">
    /
  </span>
);

const Headline = ({ text }: { text: string }) => (
  <h2>
    <span className="sr-only">{text}</span>
    <span aria-hidden data-motion="words" className="display block">
      <Slash /> {text} <Slash />
    </span>
  </h2>
);

export const Privacy = () => (
  <section id="privacy" className="mx-auto max-w-6xl px-6 py-32 md:py-48">
    <SectionRule index="01" name="Private" />
    <div className="mt-6 flex flex-col items-start justify-between gap-8 md:flex-row">
      <Headline text="What stays private." />
      <Link href="/app" className={`${primaryButton} shrink-0 gap-3`}>
        <span aria-hidden className="size-1.5 bg-current" />
        Launch App
      </Link>
    </div>
    <PrivateCards />

    <div className="mt-32 md:mt-48">
      <SectionRule index="02" name="Public" />
      <div className="mt-6">
        <Headline text="What anyone can see." />
      </div>
      <p className="mt-4 text-lg text-mist">Drag to compare your view with the public one.</p>
      <ViewComparison />
      <p className="mt-6 max-w-2xl text-mist">
        The swap also records its time, size and your ZEC refund address. Contracts are unaudited,
        so links are capped at $50. Short lock answers can be guessed.
      </p>
    </div>
  </section>
);
