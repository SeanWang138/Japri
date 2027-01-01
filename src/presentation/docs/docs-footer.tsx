import Link from "next/link";
import { PixelMeadow } from "@/presentation/docs/pixel-meadow";
import { BrandTile, Wordmark } from "@/presentation/ui/brand";

const columns = [
  {
    title: "Product",
    links: [
      { href: "/app", label: "App" },
      { href: "/demo", label: "Demo" },
      { href: "/recover", label: "Recover" },
      { href: "/docs", label: "Docs" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/docs/your-first-link", label: "Your first link" },
      { href: "/docs/vaults-and-links", label: "How it works" },
      { href: "/docs/agents", label: "Agents" },
    ],
  },
  {
    title: "Trust",
    links: [
      { href: "/docs/who-sees-what", label: "Who sees what" },
      { href: "/docs/stay-safe", label: "Stay safe" },
      { href: "/docs/what-is-real", label: "What is real today" },
    ],
  },
];

export const DocsFooter = () => (
  <footer className="relative overflow-hidden border-t border-white/8">
    <PixelMeadow />
    <PixelMeadow mirrored />
    <div className="relative mx-auto max-w-[1184px] px-4 pt-20 pb-16">
      <div className="grid gap-12 sm:grid-cols-3 lg:grid-cols-[1.600fr_1fr_1fr_1fr]">
        <div className="sm:col-span-3 lg:col-span-1">
          <div className="flex items-center gap-2.5 text-white">
            <BrandTile size={26} />
            <Wordmark className="h-6 w-auto translate-y-[2px]" />
          </div>
          <p className="mt-5 max-w-[18rem] text-sm leading-6 text-[#8a91a8]">
            Addressless money for chats and agents. Testnet only, and not audited.
          </p>
        </div>
        {columns.map(({ title, links }) => (
          <div key={title}>
            <p className="text-sm font-medium text-white">{title}</p>
            <ul className="mt-4 space-y-3">
              {links.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="text-sm text-[#8a91a8] transition-colors hover:text-white">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-16 border-t border-white/8 pt-6 text-[13px] text-[#8a91a8]">
        Built for the BNB Privacy Hackathon
      </p>
    </div>
  </footer>
);
