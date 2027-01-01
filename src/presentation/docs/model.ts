import type { MediaName } from "@/presentation/docs/media";

export type Block =
  | { kind: "h2"; text: string }
  | { kind: "p"; text: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "note"; text: string }
  | { kind: "code"; text: string }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "figure"; media: MediaName; caption: string; href?: string };

export type Page = {
  slug: string;
  title: string;
  lead: string;
  blocks: Block[];
};

export type Section = {
  title: string;
  pages: Page[];
};

export const h2 = (text: string): Block => ({ kind: "h2", text });
export const p = (text: string): Block => ({ kind: "p", text });
export const ul = (...items: string[]): Block => ({ kind: "ul", items });
export const ol = (...items: string[]): Block => ({ kind: "ol", items });
export const note = (text: string): Block => ({ kind: "note", text });
export const code = (text: string): Block => ({ kind: "code", text });
export const table = (head: string[], ...rows: string[][]): Block => ({ kind: "table", head, rows });
export const figure = (media: MediaName, caption: string, href?: string): Block => ({ kind: "figure", media, caption, href });

export const anchorOf = (heading: string): string =>
  heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const headingsOf = ({ blocks }: Page): string[] =>
  blocks.flatMap((block) => (block.kind === "h2" ? [block.text] : []));

export const pathOf = ({ slug }: Pick<Page, "slug">): string =>
  slug === "index" ? "/docs" : `/docs/${slug}`;

const row = (cells: string[]) => `| ${cells.join(" | ")} |`;

const blockToMarkdown = (block: Block): string => {
  switch (block.kind) {
    case "h2":
      return `## ${block.text}`;
    case "p":
      return block.text;
    case "ul":
      return block.items.map((item) => `- ${item}`).join("\n");
    case "ol":
      return block.items.map((item, index) => `${index + 1}. ${item}`).join("\n");
    case "note":
      return `> ${block.text}`;
    case "code":
      return `\`\`\`\n${block.text}\n\`\`\``;
    case "table":
      return [row(block.head), row(block.head.map(() => "---")), ...block.rows.map(row)].join("\n");
    case "figure":
      return block.href ? `[${block.caption}](${block.href})` : `*Image: ${block.caption}*`;
  }
};

export const toMarkdown = ({ title, lead, blocks }: Page): string =>
  `${[`# ${title}`, lead, ...blocks.map(blockToMarkdown)].join("\n\n")}\n`;

export const plainText = (text: string): string =>
  text.replace(/\*\*|`/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
