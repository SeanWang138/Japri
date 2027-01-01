import { MobileMenu } from "@/presentation/landing/mobile-menu";
import { navigation } from "@/presentation/landing/navigation";
import { BrandTile } from "@/presentation/ui/brand";
import { primaryButton } from "@/presentation/ui/button";

export const SiteHeader = () => (
  <header data-motion="header" className="site-header">
    <div data-intro data-motion="header-row" className="flex h-full items-center">
      <a href="#top" className="flex items-center gap-2.5 text-xl font-medium">
        <BrandTile size={28} />
        Japri
      </a>
      <nav aria-label="Main" className="ml-14 hidden gap-7 lg:flex">
        {navigation.map(({ href, label }) => (
          <a key={href} href={href} className="text-[15px] transition-opacity hover:opacity-60">
            {label}
          </a>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-3">
        <a
          href="#simulate"
          className={`${primaryButton} h-10! px-4! in-[.is-dark]:bg-white in-[.is-dark]:text-ink in-[.is-dark]:hover:bg-[#dfe8ff]`}
        >
          Launch App
        </a>
        <MobileMenu />
      </div>
    </div>
  </header>
);
