import Link from "next/link";
import { BrandTile, Wordmark } from "@/presentation/ui/brand";

const links = [
  { href: "/", label: "Home" },
  { href: "/app", label: "App" },
  { href: "/demo", label: "Demo" },
  { href: "/docs", label: "Docs" },
];

const linkStyle = "text-sm text-[#a2a9bf] transition-colors hover:text-white";

export const DocsHeader = () => (
  <header className="sticky top-0 z-30 h-16 border-b border-white/8 bg-[#05070f]/85 backdrop-blur-md">
    <div className="mx-auto flex h-full max-w-[1760px] items-center px-4 lg:px-6">
      <Link href="/" className="flex items-center gap-2.5 text-white">
        <BrandTile size={26} />
        <Wordmark className="h-6 w-auto translate-y-[2px]" />
      </Link>
      <nav aria-label="Main" className="ml-10 hidden gap-6 md:flex">
        {links.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className={`${linkStyle} ${href === "/docs" ? "font-medium text-white!" : ""}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2.5">
        <Link
          href="/demo"
          className="hidden h-9 items-center rounded-lg border border-white/12 bg-white/4 px-4 text-sm font-medium text-white transition-colors hover:bg-white/10 sm:flex"
        >
          Open demo
        </Link>
        <Link
          href="/app"
          className="flex h-9 items-center rounded-lg bg-white px-4 text-sm font-medium text-[#05070f] transition-colors hover:bg-[#dce6ff]"
        >
          Launch App
        </Link>
        <button
          type="button"
          popoverTarget="docs-site-menu"
          aria-label="Site menu"
          className="grid size-9 place-items-center rounded-lg border border-white/12 text-white md:hidden"
        >
          <svg aria-hidden viewBox="0 0 16 16" className="size-4" stroke="currentColor" strokeWidth="1.500" strokeLinecap="round">
            <path d="M2.500 4.500h11M2.500 8h11M2.500 11.500h11" />
          </svg>
        </button>
        <div
          id="docs-site-menu"
          popover="auto"
          className="top-[60px] right-4 left-auto m-0 w-44 rounded-xl border border-white/12 bg-[#0e1322] p-2 text-white shadow-[0_20px_60px_rgb(0_0_0/0.6)]"
        >
          {links.map(({ href, label }) => (
            <Link key={href} href={href} className="block rounded-lg px-3 py-2.5 text-sm hover:bg-white/8">
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  </header>
);
