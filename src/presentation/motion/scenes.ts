import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { takeCharacters, typingBeats } from "@/presentation/motion/typing";

const MOTION_OK = "(prefers-reduced-motion: no-preference)";
const NEVER = 2 ** 31 - 1;

const registerWithoutFrameLoop = () => {
  const schedule = window.requestAnimationFrame;
  window.requestAnimationFrame = () => 0;
  try {
    gsap.registerPlugin(ScrollTrigger, SplitText);
  } finally {
    window.requestAnimationFrame = schedule;
  }
  ScrollTrigger.config({ syncInterval: NEVER });
};

registerWithoutFrameLoop();

const part = (name: string) => `[data-motion="${name}"]`;

const select = (name: string) => gsap.utils.toArray<HTMLElement>(part(name));

const EXPAND = 0.45;
const FIRST_CHAPTER = 0.45;
const CHAPTER = 1.2;
const WORDS_IN = 0.4;
const BODY_DELAY = 0.18;
const HOLD_UNTIL = 1;
const WORDS_OUT = 0.2;
const PARALLAX = 0.25;
const TRAVEL = 0.6;
const STORY = 3.9;
const WORD_SHIFT = 25;
const MARQUEE_LAP = 45;
const MARQUEE_BOOST = 5;
const SWEEP_FROM = 90;
const TINT = "#7f9fff";

type Waypoint = { x: number; y: number; scale: number; rotation: number };

const wideRoute: Waypoint[] = [
  { x: 23, y: -16, scale: 2, rotation: 10 },
  { x: -23, y: -14, scale: 2.1, rotation: -14 },
  { x: 0, y: 0, scale: 1.1, rotation: 0 },
];

const narrowRoute: Waypoint[] = [
  { x: 4, y: -34, scale: 1.45, rotation: 10 },
  { x: -4, y: -32, scale: 1.45, rotation: -12 },
  { x: 0, y: 0, scale: 1, rotation: 0 },
];

const below = (element: Element) => element.getBoundingClientRect().top >= window.innerHeight;

const token = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const browserBar = () => parseFloat(token("--browser-bar")) || 0;

const spread = (count: number, total: number) => ({
  duration: total * 0.5,
  stagger: count > 1 ? (total * 0.5) / (count - 1) : 0,
});

const navbar = () => {
  const header = document.querySelector<HTMLElement>(part("header"));
  if (!header) return;

  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: ({ direction, scroll }) => {
      header.classList.toggle("is-hidden", direction === 1 && scroll() > header.offsetHeight / 2);
    },
  });
};

const story = (wide: boolean) => {
  const root = document.querySelector<HTMLElement>(part("story"));
  const stage = document.querySelector<HTMLElement>(part("stage"));
  const header = document.querySelector<HTMLElement>(part("header"));
  const sheet = document.querySelector<HTMLElement>(part("sheet"));
  if (!root || !stage || !header || !sheet) return;

  const find = (name: string) => root.querySelector(`[data-garden="${name}"]`);
  const flight = find("flight");
  const route = wide ? wideRoute : narrowRoute;
  const height = () => stage.offsetHeight;

  const paintHeader = () => {
    const covered = sheet.getBoundingClientRect().top <= header.offsetHeight;
    header.classList.toggle("is-clear", !covered);
    header.classList.toggle("is-dark", !covered && score.time() > EXPAND / 2);
  };

  const score = gsap.timeline({
    defaults: { ease: "none" },
    onUpdate: paintHeader,
    scrollTrigger: {
      trigger: root,
      start: "top top",
      end: () => `+=${STORY * height()}`,
      scrub: 1,
      invalidateOnRefresh: true,
    },
  });

  score
    .fromTo(
      part("frame"),
      {
        clipPath: () => {
          const gutter = parseFloat(token("--gutter"));
          const bottom = gutter + browserBar();
          return `inset(${token("--header")} ${gutter}px ${bottom}px ${gutter}px round 16px)`;
        },
      },
      { clipPath: "inset(0px 0px 0px 0px round 16px)", duration: EXPAND, ease: "power2.inOut" },
      0,
    )
    .to(
      part("frame"),
      { clipPath: "inset(0px 0px 0px 0px round 0px)", duration: 0.06 },
      EXPAND,
    )
    .fromTo(
      root.querySelector(part("garden")),
      { y: () => -browserBar() },
      { y: 0, duration: EXPAND, ease: "power2.inOut" },
      0,
    )
    .to(part("hero-copy"), { y: () => -PARALLAX * EXPAND * height(), duration: EXPAND }, 0)
    .to(part("hero-copy"), { autoAlpha: 0, duration: EXPAND * 0.6 }, 0.05);

  const departure = FIRST_CHAPTER - TRAVEL / 2;
  const homecoming = FIRST_CHAPTER + 2 * CHAPTER - TRAVEL / 2;
  const camera = { duration: TRAVEL, ease: "sine.inOut" };

  score
    .to(find("meadow"), { yPercent: 34, opacity: 0.3, scale: 1.12, ...camera }, departure)
    .to(find("bloom"), { yPercent: 78, scale: 1.3, ...camera }, departure)
    .to(find("meadow"), { yPercent: 0, opacity: 1, scale: 1, ...camera }, homecoming)
    .to(find("bloom"), { yPercent: 0, scale: 1, ...camera }, homecoming);

  route.forEach((point, index) => {
    const at = FIRST_CHAPTER + index * CHAPTER - TRAVEL / 2;
    const heading = index === 0 ? 16 : index === 1 ? -22 : 14;

    score
      .to(
        flight,
        {
          x: () => (point.x / 100) * stage.offsetWidth,
          scale: point.scale,
          duration: TRAVEL,
          ease: "sine.inOut",
        },
        at,
      )
      .to(
        flight,
        {
          keyframes: {
            "0%": {},
            "50%": { y: () => ((point.y - 9) / 100) * height(), rotation: heading, ease: "sine.out" },
            "100%": {
              y: () => (point.y / 100) * height(),
              rotation: point.rotation,
              ease: "sine.in",
            },
          },
          duration: TRAVEL,
        },
        at,
      );
  });

  select("chapter").forEach((chapter, index) => {
    const at = FIRST_CHAPTER + index * CHAPTER;
    const title = SplitText.create(chapter.querySelector("h2"), { type: "words" }).words;
    const body = [
      ...SplitText.create(chapter.querySelector("p"), { type: "words" }).words,
      ...chapter.querySelectorAll("li"),
    ];
    const last = index === route.length - 1;

    gsap.set(title, { opacity: 0, xPercent: WORD_SHIFT, color: TINT });
    gsap.set(body, { opacity: 0 });

    score
      .set(chapter, { autoAlpha: 1 }, at)
      .to(
        title,
        {
          opacity: 1,
          xPercent: 0,
          color: "#ffffff",
          ease: "power2.out",
          ...spread(title.length, WORDS_IN),
        },
        at,
      )
      .to(body, { opacity: 1, ...spread(body.length, WORDS_IN) }, at + BODY_DELAY);

    if (last) return;
    score
      .to(
        chapter,
        { y: () => -PARALLAX * WORDS_OUT * 2 * height(), duration: WORDS_OUT, ease: "power1.in" },
        at + HOLD_UNTIL,
      )
      .to([...title, ...body], { opacity: 0, duration: WORDS_OUT * 0.8 }, at + HOLD_UNTIL)
      .set(chapter, { autoAlpha: 0 }, at + HOLD_UNTIL + WORDS_OUT);
  });

  score.set({}, {}, STORY);

  gsap
    .timeline({
      defaults: { ease: "sine.inOut" },
      scrollTrigger: {
        trigger: part("sheet"),
        start: "top bottom",
        end: "top top",
        scrub: true,
        invalidateOnRefresh: true,
      },
    })
    .to(part("frame"), { y: () => -0.1 * height() }, 0)
    .to(part("stage-shade"), { opacity: 0.6 }, 0);

  ScrollTrigger.create({
    trigger: sheet,
    start: "top bottom",
    end: "top top",
    onUpdate: paintHeader,
    onToggle: paintHeader,
  });

  paintHeader();

  return () => header.classList.remove("is-clear", "is-dark");
};

const gardens = () => {
  const flights = select("garden").map((garden) => {
    const scene = garden.closest(part("story"));
    const rest = (resting: boolean) => garden.classList.toggle("is-resting", resting);

    rest(below(garden));
    ScrollTrigger.create({
      trigger: scene ?? garden,
      start: "top bottom",
      end: scene ? "bottom bottom" : "bottom top",
      onToggle: ({ isActive }) => rest(!isActive),
    });

    const butterfly = garden.querySelector(".butterfly");
    if (!butterfly) return;

    const landed = getComputedStyle(butterfly).visibility === "visible" && !below(garden);
    gsap.set([garden, ...garden.querySelectorAll("[data-intro]")], { visibility: "visible" });
    if (landed) return;

    const flight = butterfly.animate(
      [{ transform: "translate(36cqw, -12cqh) scale(0.35)", opacity: 0 }, {}],
      {
        duration: 2600,
        delay: 300,
        easing: "cubic-bezier(0.165, 0.84, 0.44, 1)",
        fill: "backwards",
      },
    );
    flight.pause();
    ScrollTrigger.create({
      trigger: garden,
      start: "top 60%",
      once: true,
      onEnter: () => flight.play(),
    });
    return flight;
  });

  return () => flights.forEach((flight) => flight?.cancel());
};

const typedLoop = () => {
  const root = document.querySelector<HTMLElement>(part("typed-loop"));
  const output = root?.querySelector("[data-typed]");
  if (!root || !output) return;

  const logos = [...root.querySelectorAll<HTMLElement>("[data-phrase]")];
  const beats = typingBeats(logos.map(({ dataset }) => dataset.phrase ?? ""));
  let beat = 0;
  let timer = 0;

  const show = ({ index, text }: { index: number; text: string }) => {
    output.textContent = text;
    logos.forEach((logo, at) => {
      logo.hidden = text === "" || at !== index;
    });
  };
  const step = () => {
    const current = beats[beat];
    beat = (beat + 1) % beats.length;
    show(current);
    timer = window.setTimeout(step, current.seconds * 1000);
  };

  ScrollTrigger.create({
    trigger: output,
    start: "top bottom",
    end: "bottom top",
    onToggle: ({ isActive }) => {
      window.clearTimeout(timer);
      if (isActive) timer = window.setTimeout(step, 1000);
    },
  });

  return () => {
    window.clearTimeout(timer);
    show(beats[0]);
  };
};

const typedOnce = () => {
  const node = document.querySelector<HTMLElement>(part("typed-once"));
  if (!node?.parentElement || !below(node)) return;

  const text = node.textContent;
  const cursor = { count: 0 };
  node.textContent = "";
  gsap.to(cursor, {
    count: Array.from(text).length,
    duration: 1.8,
    ease: "none",
    onUpdate: () => {
      node.textContent = takeCharacters(text, Math.round(cursor.count));
    },
    scrollTrigger: { trigger: node.parentElement, start: "top 72%", once: true },
  });

  return () => {
    node.textContent = text;
  };
};

const sweep = () => {
  const slider = document.querySelector<HTMLInputElement>(part("sweep"));
  if (!slider || !below(slider)) return;

  const rest = slider.valueAsNumber;
  const position = { value: SWEEP_FROM };
  const follow = () => {
    slider.value = `${position.value}`;
    slider.dispatchEvent(new Event("input", { bubbles: true }));
  };

  follow();
  const tween = gsap.to(position, {
    value: rest,
    duration: 1.8,
    ease: "power3.inOut",
    onUpdate: follow,
    scrollTrigger: { trigger: slider, start: "top 55%", once: true },
  });

  const release = () => tween.kill();
  slider.addEventListener("pointerdown", release);
  slider.addEventListener("keydown", release);

  return () => {
    slider.removeEventListener("pointerdown", release);
    slider.removeEventListener("keydown", release);
    position.value = rest;
    follow();
  };
};

const hologram = () => {
  const sign = document.querySelector<HTMLElement>(part("hologram"));
  if (!sign) return;

  ScrollTrigger.create({
    trigger: part("closing"),
    start: "top bottom",
    end: "bottom top",
    toggleClass: { targets: sign, className: "is-live" },
  });

  gsap
    .timeline({
      defaults: { ease: "power2.out" },
      scrollTrigger: { trigger: part("closing"), start: "top 62%", end: "top 8%", scrub: 1 },
    })
    .fromTo(part("hologram-beam"), { opacity: 0 }, { opacity: 1 }, 0)
    .fromTo(sign, { yPercent: 62, opacity: 0 }, { yPercent: 0, opacity: 1 }, 0.1);
};

const marquee = () => {
  const strip = document.querySelector<HTMLElement>(part("marquee"));
  const track = document.querySelector<HTMLElement>(part("marquee-track"));
  if (!strip || !track) return;

  const loop = track.animate([{ transform: "none" }, { transform: "translateX(-50%)" }], {
    duration: MARQUEE_LAP * 1000,
    iterations: Infinity,
  });
  loop.currentTime = MARQUEE_LAP * 100_000;
  loop.pause();

  let heading = 1;
  const cruise = () =>
    gsap.to(loop, { playbackRate: heading, duration: 1.2, ease: "power2.out", overwrite: true });

  ScrollTrigger.create({
    trigger: strip,
    start: "top bottom",
    end: "bottom top",
    onToggle: ({ isActive }) => (isActive ? loop.play() : loop.pause()),
    onUpdate: ({ direction, getVelocity }) => {
      heading = direction;
      const boost = gsap.utils.clamp(0, MARQUEE_BOOST, Math.abs(getVelocity()) / 400);
      gsap.to(loop, {
        playbackRate: heading * (1 + boost),
        duration: 0.2,
        overwrite: true,
        onComplete: cruise,
      });
    },
  });

  const rest = () => gsap.to(loop, { playbackRate: 0, duration: 0.5, overwrite: true });
  strip.addEventListener("pointerenter", rest);
  strip.addEventListener("pointerleave", cruise);

  return () => {
    loop.cancel();
    strip.removeEventListener("pointerenter", rest);
    strip.removeEventListener("pointerleave", cruise);
  };
};

const reveals = () => {
  select("words").filter(below).forEach((heading) => {
    const { words } = SplitText.create(heading, { type: "words" });
    gsap.from(words, {
      opacity: 0,
      xPercent: WORD_SHIFT,
      color: TINT,
      ease: "power2.out",
      ...spread(words.length, 1),
      scrollTrigger: { trigger: heading, start: "top 92%", end: "top 58%", scrub: 1 },
    });
  });

  select("panel").filter(below).forEach((panel) => {
    gsap.from(panel, {
      y: () => window.innerHeight * 0.1,
      scale: 0.94,
      opacity: 0,
      ease: "power2.out",
      scrollTrigger: { trigger: panel, start: "top 100%", end: "top 60%", scrub: 1 },
    });
  });

  select("group").filter(below).forEach((group) => {
    gsap.from(group.children, {
      xPercent: 4,
      opacity: 0,
      ease: "power2.out",
      ...spread(group.children.length, 1),
      scrollTrigger: { trigger: group, start: "top 92%", end: "top 52%", scrub: 1 },
    });
  });

  gsap.from(part("closing"), {
    y: () => window.innerHeight * 0.14,
    ease: "power2.out",
    scrollTrigger: { trigger: part("closing"), start: "top 100%", end: "top 35%", scrub: 1 },
  });
};

export const play = (scope: HTMLElement) => {
  const context = gsap.context(() => {
    navbar();

    const media = gsap.matchMedia();
    media.add(MOTION_OK, () => {
      reveals();
      hologram();
    });
    [gardens, typedLoop, typedOnce, sweep, marquee].forEach((scene) => media.add(MOTION_OK, scene));
    media.add(`${MOTION_OK} and (width >= 64rem)`, () => story(true));
    media.add(`${MOTION_OK} and (width < 64rem)`, () => story(false));
  }, scope);

  return () => context.revert();
};
