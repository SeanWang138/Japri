import Link from "next/link";
import { Garden } from "@/presentation/garden/garden";
import { Hologram } from "@/presentation/landing/hologram";
import { navigation } from "@/presentation/landing/navigation";
import { lightButton } from "@/presentation/ui/button";

export const Closing = () => (
  <footer className="relative z-10 bg-paper">
    <div
      data-motion="closing"
      className="inset-card flex min-h-[max(760px,calc(100svh-120px))] flex-col items-center px-6 pt-24 text-center"
    >
      <Garden>
        <Hologram />
      </Garden>
      <h2 data-motion="words" className="display">
        Skip asking for their address.
      </h2>
      <Link href="/app" className={`${lightButton} mt-8`}>
        Create a link
      </Link>
    </div>
    <div className="flex flex-wrap justify-between gap-x-8 gap-y-3 px-(--gutter) py-7 text-sm text-mist">
      <p>Japri, built for the BNB Privacy Hackathon</p>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
        {navigation.map(({ href, label }) => (
          <a key={href} href={href} className="hover:text-ink">
            {label}
          </a>
        ))}
      </nav>
    </div>
  </footer>
);
