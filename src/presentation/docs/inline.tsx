import Link from "next/link";
import type { ReactNode } from "react";

const TOKEN = /\[([^\]]+)\]\(([^)]+)\)|\*\*(.+?)\*\*|`([^`]+)`/g;

const linkStyle =
  "font-medium text-[#f4f6ff] underline decoration-white/25 underline-offset-4 transition-colors hover:decoration-white/80";

const Anchor = ({ href, children }: { href: string; children: ReactNode }) =>
  href.startsWith("/") ? (
    <Link href={href} className={linkStyle}>
      {children}
    </Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={linkStyle}>
      {children}
    </a>
  );

export const Inline = ({ text }: { text: string }): ReactNode => {
  const parts: ReactNode[] = [];
  let from = 0;

  for (const match of text.matchAll(TOKEN)) {
    const [whole, label, href, strong, snippet] = match;
    parts.push(text.slice(from, match.index));
    parts.push(
      href ? (
        <Anchor key={match.index} href={href}>
          <Inline text={label} />
        </Anchor>
      ) : strong ? (
        <strong key={match.index} className="font-semibold text-[#f4f6ff]">
          {strong}
        </strong>
      ) : (
        <code
          key={match.index}
          className="rounded border border-white/8 bg-white/6 px-1.5 py-0.5 font-(family-name:--font-geist-mono) text-[13px] wrap-anywhere text-[#e6eaf8]"
        >
          {snippet}
        </code>
      ),
    );
    from = match.index + whole.length;
  }

  parts.push(text.slice(from));
  return parts;
};
