import Image from "next/image";
import { partners } from "@/presentation/partners/partners";

const LogoRow = ({ duplicate = false }: { duplicate?: boolean }) => (
  <ul aria-hidden={duplicate} className={`marquee-row ${duplicate ? "marquee-duplicate" : ""}`}>
    {partners.map(({ name, logo, height, tone, wordmark }) => (
      <li key={name} className="flex shrink-0 items-center gap-2.5 text-xl font-medium tracking-[-0.02em]">
        <Image
          src={logo}
          alt={wordmark ? name : ""}
          style={{ height, width: "auto" }}
          className={`max-w-none rounded-md ${tone === "ink" ? "brightness-0" : "grayscale"}`}
        />
        {!wordmark && name}
      </li>
    ))}
  </ul>
);

export const PartnerMarquee = () => (
  <section aria-label="Hackathon sponsors" className="pt-16 md:pt-20">
    <p className="px-6 text-center text-mist text-balance">
      Built on Zcash and BNB Chain, for the BNB Privacy Hackathon and its sponsors.
    </p>
    <div data-motion="marquee" className="marquee mt-9">
      <div data-motion="marquee-track" className="marquee-track">
        <LogoRow />
        <LogoRow duplicate />
      </div>
    </div>
  </section>
);
