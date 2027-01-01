import { Garden } from "@/presentation/garden/garden";
import { darkButton, lightButton } from "@/presentation/ui/button";

const chapters = [
  {
    title: "Fund it privately.",
    body: "Approve shielded ZEC once, in NoirWallet.",
    place: "chapter-left",
  },
  {
    title: "Send one link.",
    body: "A person or an AI agent claims USDT, gas included.",
    place: "chapter-right",
  },
  {
    title: "Unclaimed? It flies home.",
    body: "Take it back as ZEC, even if the link is gone.",
    place: "chapter-top",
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
            {["Addressless money", "for chats and agents."].map((line) => (
              <span key={line} className="-mb-[0.18em] block overflow-clip">
                <span data-intro data-motion="hero-line" className="block pb-[0.18em] text-balance">
                  {line}
                </span>
              </span>
            ))}
          </h1>
          <div
            data-intro
            data-motion="hero-item"
            className="mt-10 flex flex-wrap justify-center gap-3"
          >
            <a href="#simulate" className={lightButton}>
              Create a link
            </a>
            <a href="#mcp" className={darkButton}>
              Connect AI
            </a>
          </div>
        </div>
        <div className="chapters">
          {chapters.map(({ title, body, place }) => (
            <div key={title} data-motion="chapter" className={`chapter ${place}`}>
              <h2 className="display">{title}</h2>
              <p className="mt-4 text-lg text-[#b9c7ec] md:text-xl">{body}</p>
            </div>
          ))}
        </div>
        <div data-motion="stage-shade" className="stage-shade" />
      </div>
    </div>
  </section>
);
