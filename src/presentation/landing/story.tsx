import Image from "next/image";
import Link from "next/link";
import chatAgent from "@/presentation/channels/chat-agent.svg";
import { channels, origin } from "@/presentation/channels/channels";
import { Garden } from "@/presentation/garden/garden";
import { TypedLoop } from "@/presentation/motion/typed";
import { darkButton, lightButton } from "@/presentation/ui/button";

const recipients = [
  { text: "chats and agents.", logo: chatAgent },
  ...channels.map(({ name, logo }) => ({ text: `${name}.`, logo })),
];

const chapters = [
  {
    title: "Fund it privately.",
    body: "Approve shielded ZEC once, in NoirWallet.",
    place: "chapter-left",
    logos: { label: "Where the money starts", items: origin },
  },
  {
    title: "Send one link.",
    body: "A person or an AI agent claims USDT, gas included.",
    place: "chapter-right",
    logos: { label: "Where a link can go", items: channels },
  },
  {
    title: "Unclaimed? It flies home.",
    body: "Take it back as ZEC, even if the link is gone.",
    place: "chapter-top",
    logos: { label: "Where unclaimed money returns", items: origin },
  },
];

export const Story = () => (
  <section id="top" data-motion="story" className="story">
    <span id="how" className="story-anchor" />
    <div data-motion="stage" className="stage">
      <div data-motion="frame" className="stage-frame">
        <Garden preload />
        <div data-motion="hero-copy" className="hero-copy">
          <h1 className="text-[clamp(2.25rem,5.4vw,4.75rem)] leading-[1.06] tracking-[-0.03em]">
            <span className="sr-only">Addressless money for chats and agents.</span>
            <span aria-hidden className="-mb-[0.18em] block overflow-y-clip">
              <span
                data-motion="hero-line"
                className="block pb-[0.18em] min-[389px]:whitespace-nowrap"
              >
                Addressless money
              </span>
            </span>
            <span aria-hidden className="-mb-[0.18em] block overflow-clip">
              <span
                data-motion="hero-line"
                style={{ animationDelay: "0.22s" }}
                className="grid pb-[0.18em] text-balance"
              >
                <span className="invisible col-start-1 row-start-1">
                  for <span className="typed-logo" />
                  {recipients[0].text}
                </span>
                <span className="col-start-1 row-start-1">
                  for <TypedLoop phrases={recipients} />
                </span>
              </span>
            </span>
          </h1>
          <div
            data-motion="hero-item"
            className="mt-10 flex flex-wrap justify-center gap-3"
          >
            <Link href="/app" className={lightButton}>
              Create a link
            </Link>
            <Link href="/demo" className={darkButton}>
              Open demo
            </Link>
          </div>
        </div>
        <div className="chapters">
          {chapters.map(({ title, body, place, logos }) => (
            <div key={title} data-motion="chapter" className={`chapter ${place}`}>
              <h2 className="display">{title}</h2>
              <p className="mt-4 text-lg text-[#b9c7ec] md:text-xl">{body}</p>
              <ul
                aria-label={logos.label}
                className="mt-7 grid w-fit grid-cols-2 gap-x-8 gap-y-3 in-[.chapter-top]:mx-auto"
              >
                {logos.items.map(({ name, logo }) => (
                  <li key={name} className="flex items-center gap-2.5">
                    <Image src={logo} alt="" width={22} height={22} />
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div data-motion="stage-shade" className="stage-shade" />
      </div>
    </div>
  </section>
);
