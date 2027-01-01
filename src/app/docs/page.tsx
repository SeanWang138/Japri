import type { Metadata } from "next";
import { Article } from "@/presentation/docs/article";
import { pages } from "@/presentation/docs/content";

export const metadata: Metadata = {
  title: "Docs | Japri",
  description: pages[0].lead,
};

export default function DocsHome() {
  return <Article page={pages[0]} />;
}
