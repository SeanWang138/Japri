import { building, help, inside, safety } from "@/presentation/docs/content/inside";
import { start } from "@/presentation/docs/content/start";
import { claiming, sending, takingBack } from "@/presentation/docs/content/using";
import type { Page, Section } from "@/presentation/docs/model";

export const sections: Section[] = [
  start,
  sending,
  claiming,
  takingBack,
  inside,
  safety,
  building,
  help,
];

export const pages: Page[] = sections.flatMap((section) => section.pages);

export const findPage = (slug: string): Page | undefined =>
  pages.find((page) => page.slug === slug);

export const sectionOf = (slug: string): Section =>
  sections.find((section) => section.pages.some((page) => page.slug === slug)) ?? sections[0];
