"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CaretDownIcon } from "@/presentation/ui/icons";

export type NavSection = {
  title: string;
  pages: { title: string; href: string }[];
};

const item =
  "block rounded-[10px] py-2 pr-2 pl-5 text-sm leading-5 text-[#8a91a8] transition-colors hover:text-white aria-[current=page]:bg-white/10 aria-[current=page]:text-white";

export const Sidebar = ({ sections, onPick }: { sections: NavSection[]; onPick?: () => void }) => {
  const pathname = usePathname();

  return (
    <nav aria-label="Docs" className="space-y-1 pb-16">
      {sections.map(({ title, pages }) => (
        <details key={title} open className="group/section">
          <summary className="flex list-none items-center justify-between rounded-[10px] px-2 py-2 text-sm leading-5 font-medium text-[#dfe4f5] transition-colors hover:text-white [&::-webkit-details-marker]:hidden">
            {title}
            <CaretDownIcon
              size={14}
              aria-hidden
              className="text-[#8a91a8] transition-transform group-not-open/section:-rotate-90"
            />
          </summary>
          <ul className="ml-2 border-l border-white/10">
            {pages.map(({ title: label, href }) => (
              <li key={href} className="-ml-px">
                <Link
                  href={href}
                  onClick={onPick}
                  aria-current={pathname === href ? "page" : undefined}
                  className={item}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </nav>
  );
};
