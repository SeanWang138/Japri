import Image from "next/image";
import { CopyText } from "@/presentation/docs/copy-text";
import { Inline } from "@/presentation/docs/inline";
import { media } from "@/presentation/docs/media";
import { anchorOf, type Block } from "@/presentation/docs/model";

const Figure = ({ block, first }: { block: Extract<Block, { kind: "figure" }>; first: boolean }) => {
  const image = media[block.media];
  const animated = image.src.endsWith(".gif");
  const picture = (
    <Image
      src={image}
      alt={block.caption}
      unoptimized={animated}
      loading={first ? "eager" : "lazy"}
      sizes="(min-width: 880px) 816px, 100vw"
      className="block h-auto w-full"
    />
  );

  return (
    <figure className="my-6 overflow-hidden rounded-xl border border-white/10 bg-[#0b0f1c]">
      {block.href ? (
        <a
          href={block.href}
          target="_blank"
          rel="noopener noreferrer"
          className="block transition-opacity hover:opacity-90"
        >
          {picture}
        </a>
      ) : (
        picture
      )}
      <figcaption className="border-t border-white/8 px-4 py-3 text-[13px] leading-5 text-[#8a91a8]">
        {block.caption}
      </figcaption>
    </figure>
  );
};

const body = "text-[15px] leading-[1.65] text-[#c6cbdb]";

const BlockView = ({ block, first }: { block: Block; first: boolean }) => {
  switch (block.kind) {
    case "h2": {
      const id = anchorOf(block.text);
      return (
        <h2
          id={id}
          className="group mt-10 mb-3 scroll-mt-24 text-xl font-semibold tracking-[-0.025em] text-[#f4f6ff]"
        >
          <a href={`#${id}`}>
            {block.text}
            <span
              aria-hidden
              className="ml-2 text-[#8fb0ff] opacity-0 transition-opacity group-hover:opacity-100"
            >
              #
            </span>
          </a>
        </h2>
      );
    }
    case "p":
      return (
        <p className={`${body} my-4`}>
          <Inline text={block.text} />
        </p>
      );
    case "ul":
      return (
        <ul className={`${body} my-4 list-disc space-y-2 pl-5 marker:text-white/35`}>
          {block.items.map((item) => (
            <li key={item} className="pl-1">
              <Inline text={item} />
            </li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol className={`${body} my-4 list-decimal space-y-2 pl-5 marker:text-[#8a91a8]`}>
          {block.items.map((item) => (
            <li key={item} className="pl-1">
              <Inline text={item} />
            </li>
          ))}
        </ol>
      );
    case "note":
      return (
        <aside className="my-6 rounded-xl border border-white/10 bg-white/3 px-4 py-3.5 text-sm leading-6 text-[#dfe4f5]">
          <Inline text={block.text} />
        </aside>
      );
    case "code":
      return (
        <div className="relative my-5 rounded-xl border border-white/10 bg-[#0b0f1c]">
          <pre className="overflow-x-auto p-4 pr-14 font-(family-name:--font-geist-mono) text-[13px] leading-6 text-[#e6eaf8]">
            {block.text}
          </pre>
          <CopyText text={block.text} label="Copy code" className="absolute top-2 right-2" />
        </div>
      );
    case "table":
      return (
        <div className="my-5 overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full [&_code]:whitespace-nowrap text-left text-sm leading-6 text-[#c6cbdb]">
            <thead className="bg-white/4 text-[13px] text-[#f4f6ff]">
              <tr>
                {block.head.map((cell, index) => (
                  <th key={index} scope="col" className="px-4 py-2.5 font-medium">
                    <Inline text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((cells) => (
                <tr key={cells[0]} className="border-t border-white/8 align-top">
                  {cells.map((cell, index) => (
                    <td key={index} className="px-4 py-2.5 first:text-[#f4f6ff]">
                      <Inline text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "figure":
      return <Figure block={block} first={first} />;
  }
};

export const Blocks = ({ blocks }: { blocks: Block[] }) => {
  const firstFigure = blocks.findIndex(({ kind }) => kind === "figure");
  return blocks.map((block, index) => (
    <BlockView key={index} block={block} first={index === firstFigure && index < 3} />
  ));
};
