import { sections } from "@/presentation/docs/content";
import { pathOf, plainText, toMarkdown } from "@/presentation/docs/model";

export async function GET() {
  return Response.json(
    sections.flatMap(({ title: trail, pages }) =>
      pages.map((page) => ({
        href: pathOf(page),
        title: page.title,
        trail,
        summary: page.lead,
        text: plainText(toMarkdown(page)),
      })),
    ),
  );
}
