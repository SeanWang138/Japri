import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Article } from "@/presentation/docs/article";
import { findPage, pages } from "@/presentation/docs/content";

export const generateStaticParams = () =>
  pages.filter(({ slug }) => slug !== "index").map(({ slug }) => ({ slug }));

export const generateMetadata = async ({ params }: PageProps<"/docs/[slug]">): Promise<Metadata> => {
  const page = findPage((await params).slug);
  return page ? { title: `${page.title} | Japri Docs`, description: page.lead } : {};
};

export default async function DocsPage({ params }: PageProps<"/docs/[slug]">) {
  const { slug } = await params;
  const page = slug === "index" ? undefined : findPage(slug);
  if (!page) notFound();
  return <Article page={page} />;
}
