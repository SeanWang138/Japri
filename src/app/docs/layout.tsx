import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { sections } from "@/presentation/docs/content";
import { DocsFooter } from "@/presentation/docs/docs-footer";
import { DocsHeader } from "@/presentation/docs/docs-header";
import { pathOf } from "@/presentation/docs/model";
import { Search } from "@/presentation/docs/search";
import { SmallScreenBar } from "@/presentation/docs/side-panel";
import { Sidebar } from "@/presentation/docs/sidebar";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], preload: false });

const navigation = sections.map(({ title, pages }) => ({
  title,
  pages: pages.map((page) => ({ title: page.title, href: pathOf(page) })),
}));

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={`docs ${geist.variable} ${geistMono.variable} min-h-svh bg-[#05070f] font-(family-name:--font-geist) font-normal text-[#f4f6ff]`}
    >
      <DocsHeader />
      <div className="mx-auto max-w-[1760px] lg:grid lg:grid-cols-[268px_minmax(0,1fr)]">
        <aside className="sticky top-16 hidden h-[calc(100svh-4rem)] flex-col border-r border-white/8 lg:flex">
          <div className="px-3.5 pt-7 pb-4">
            <Search />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3.5 [scrollbar-width:thin] mask-b-from-85%">
            <Sidebar sections={navigation} />
          </div>
        </aside>
        <div className="min-w-0">
          <SmallScreenBar sections={navigation} />
          {children}
        </div>
      </div>
      <DocsFooter />
    </div>
  );
}
