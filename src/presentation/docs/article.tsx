import Link from "next/link";
import { Blocks } from "@/presentation/docs/blocks";
import { pages, sectionOf } from "@/presentation/docs/content";
import { CopyText } from "@/presentation/docs/copy-text";
import { anchorOf, headingsOf, pathOf, type Page } from "@/presentation/docs/model";
import { TableOfContents } from "@/presentation/docs/table-of-contents";

const PageActions = ({ slug }: { slug: string }) => (
  <div className="flex">
    <CopyText from={`/docs/raw/${slug}`} label="Copy page as Markdown" />
    <a
      href={`/docs/raw/${slug}`}
      aria-label="View page as Markdown"
      title="View page as Markdown"
      className="grid size-8 place-items-center rounded-md text-[#8a91a8] transition-colors hover:bg-white/8 hover:text-white"
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.300">
        <path d="M3.500 1.700h6l3 3v9.600h-9zM9.500 1.700v3h3M5.700 8h4.600M5.700 10.700h4.600" />
      </svg>
    </a>
  </div>
);

const Neighbour = ({ page, direction }: { page: Page; direction: "Previous" | "Next" }) => (
  <Link
    href={pathOf(page)}
    className={`rounded-xl border border-white/10 px-4 py-3.5 transition-colors hover:border-white/25 hover:bg-white/3 ${direction === "Next" ? "text-right sm:col-start-2" : ""}`}
  >
    <span className="block text-[13px] text-[#8a91a8]">{direction}</span>
    <span className="mt-1 block text-sm font-medium text-white">{page.title}</span>
  </Link>
);

export const Article = ({ page }: { page: Page }) => {
  const index = pages.indexOf(page);
  const previous = pages[index - 1];
  const next = pages[index + 1];
  const headings = headingsOf(page).map((text) => ({ id: anchorOf(text), text }));

  return (
    <div className="flex gap-10 px-4 pt-8 pb-20 lg:pt-6 lg:pl-[58px]">
      <main className="min-w-0 max-w-[792px] flex-1">
        <p className="mb-2 flex items-center gap-2 text-[13px] text-[#8a91a8]">
          <Link href="/docs" className="hover:text-white">
            Docs
          </Link>
          <span aria-hidden>›</span>
          {sectionOf(page.slug).title}
        </p>
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-4xl leading-10 font-bold tracking-[-0.025em] text-balance text-[#f7f8ff]">
            {page.title}
          </h1>
          <div className="xl:hidden">
            <PageActions slug={page.slug} />
          </div>
        </div>
        <p className="mt-3 mb-8 max-w-[672px] text-lg leading-[1.625] text-pretty text-[#8a91a8]">
          {page.lead}
        </p>
        <Blocks blocks={page.blocks} />
        <nav
          aria-label="More pages"
          className="mt-14 grid gap-3 border-t border-white/8 pt-8 sm:grid-cols-2"
        >
          {previous && <Neighbour page={previous} direction="Previous" />}
          {next && <Neighbour page={next} direction="Next" />}
        </nav>
      </main>
      <aside className="sticky top-24 hidden h-fit w-56 shrink-0 xl:block">
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-medium text-white">On this page</p>
          <PageActions slug={page.slug} />
        </div>
        {headings.length > 0 && <TableOfContents headings={headings} />}
      </aside>
    </div>
  );
};
