import { findPage, pages } from "@/presentation/docs/content";
import { toMarkdown } from "@/presentation/docs/model";

export const generateStaticParams = () => pages.map(({ slug }) => ({ slug }));

export async function GET(_request: Request, { params }: RouteContext<"/docs/raw/[slug]">) {
  const page = findPage((await params).slug);
  return page
    ? new Response(toMarkdown(page), { headers: { "content-type": "text/markdown; charset=utf-8" } })
    : new Response("Not found", { status: 404 });
}
