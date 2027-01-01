import { gsap, ScrollTrigger, SplitText } from "@/presentation/motion/gsap";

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

const token = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const spread = (count: number, total: number) => ({
  duration: total * 0.5,
  stagger: count > 1 ? (total * 0.5) / (count - 1) : 0,
});

export const navbar = () => {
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

export const intro = () => {
  gsap.set("[data-intro]", { visibility: "visible" });

  gsap
    .timeline({ defaults: { ease: "expo.out" } })
    .from(part("hero-line"), { yPercent: 110, duration: 1.2, stagger: 0.12 }, 0.1)
    .from(part("hero-item"), { y: 28, opacity: 0, duration: 1.1 }, 0.4)
    .from(part("header-row"), { y: -24, opacity: 0, duration: 1 }, 0.5);
};

export const story = (wide: boolean) => {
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
      { clipPath: () => `inset(${token("--header")} ${token("--gutter")} ${token("--gutter")} ${token("--gutter")} round 16px)` },
      { clipPath: "inset(0px 0px 0px 0px round 16px)", duration: EXPAND, ease: "power2.inOut" },
      0,
    )
    .to(
      part("frame"),
      { clipPath: "inset(0px 0px 0px 0px round 0px)", duration: 0.06 },
      EXPAND,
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

const hover = (garden: HTMLElement) => {
  const find = (name: string) => garden.querySelector(`[data-garden="${name}"]`);
  const wings = garden.querySelectorAll("[data-wing]");
  const side = (index: number) => (index === 0 ? 1 : -1);
  const scrollTrigger = {
    trigger: garden.closest(part("story")) ?? garden,
    start: "top bottom",
    end: "bottom top",
    toggleActions: "play pause resume pause",
  };

  gsap
    .timeline({ repeat: -1, scrollTrigger, defaults: { ease: "sine.inOut" } })
    .fromTo(
      wings,
      { rotationY: (index) => 58 * side(index) },
      { rotationY: (index) => -8 * side(index), duration: 0.62 },
    )
    .fromTo(find("butterfly"), { y: 9 }, { y: -9, duration: 0.62 }, 0.1)
    .to(wings, { rotationY: (index) => 58 * side(index), duration: 0.58 }, 0.66)
    .to(find("butterfly"), { y: 9, duration: 0.58 }, 0.72);

  const drift = { repeat: -1, yoyo: true, ease: "sine.inOut" };
  gsap.fromTo(
    find("butterfly"),
    { x: -16, rotation: -5 },
    { x: 18, rotation: 6, duration: 3.7, scrollTrigger, ...drift },
  );
  gsap.fromTo(
    find("bloom"),
    { rotation: -1.2 },
    { rotation: 1.4, duration: 4.2, scrollTrigger, ...drift },
  );
  gsap.fromTo(
    find("halo"),
    { opacity: 0.55 },
    { opacity: 1, duration: 2.4, scrollTrigger, ...drift },
  );
};

export const gardens = () => {
  select("garden").forEach((garden) => {
    hover(garden);

    gsap.from(garden.querySelector(".butterfly"), {
      x: "36cqw",
      y: "-12cqh",
      scale: 0.35,
      opacity: 0,
      duration: 2.6,
      ease: "power3.out",
      delay: 0.3,
      scrollTrigger: { trigger: garden, start: "top 60%" },
    });
  });
};

export const hologram = () => {
  const sign = document.querySelector<HTMLElement>(part("hologram"));
  if (!sign) return;

  const layer = (name: string) => sign.querySelector(`[data-layer="${name}"]`);
  const ghosts = [layer("hologram-ghost-cool"), layer("hologram-ghost-warm")];
  const visible = {
    trigger: part("closing"),
    start: "top bottom",
    end: "bottom top",
    toggleActions: "play pause resume pause",
  };

  gsap
    .timeline({
      scrollTrigger: { trigger: part("closing"), start: "top 62%", end: "top 8%", scrub: 1 },
    })
    .fromTo(part("hologram-beam"), { opacity: 0, scaleY: 0.2 }, { opacity: 1, scaleY: 1, transformOrigin: "50% 100%", ease: "power2.out" }, 0)
    .fromTo(
      sign,
      { yPercent: 62, opacity: 0 },
      { yPercent: 0, opacity: 1, ease: "power2.out" },
      0.1,
    );

  gsap.fromTo(
    sign.querySelectorAll(".hologram-layer"),
    { yPercent: 2.5 },
    {
      yPercent: -2.5,
      duration: 3.4,
      ease: "sine.inOut",
      repeat: -1,
      yoyo: true,
      scrollTrigger: visible,
    },
  );

  gsap.fromTo(
    sign,
    { "--sheen": "200%" },
    { "--sheen": "0%", duration: 9, ease: "none", repeat: -1, scrollTrigger: visible },
  );
  gsap.fromTo(
    layer("scan"),
    { yPercent: -120 },
    { yPercent: 720, duration: 3.6, ease: "none", repeat: -1, scrollTrigger: visible },
  );
  gsap
    .timeline({ repeat: -1, repeatDelay: 3.4, scrollTrigger: visible })
    .to(ghosts, { x: (index) => (index === 0 ? -9 : 9), duration: 0.05, ease: "steps(1)" })
    .to(layer("hologram-fill"), { opacity: 0.45, duration: 0.05, ease: "steps(1)" }, "<")
    .to(ghosts, { x: (index) => (index === 0 ? 4 : -4), duration: 0.06, ease: "steps(1)" })
    .to(ghosts, { x: 0, duration: 0.06, ease: "steps(1)" })
    .to(layer("hologram-fill"), { opacity: 0.72, duration: 0.05, ease: "steps(1)" }, "<");
};

export const marquee = () => {
  const strip = document.querySelector<HTMLElement>(part("marquee"));
  if (!strip) return;

  const loop = gsap.to(part("marquee-track"), {
    xPercent: -50,
    duration: MARQUEE_LAP,
    ease: "none",
    repeat: -1,
  });
  loop.totalTime(MARQUEE_LAP * 100);

  let heading = 1;
  const cruise = () =>
    gsap.to(loop, { timeScale: heading, duration: 1.2, ease: "power2.out", overwrite: true });

  ScrollTrigger.create({
    trigger: strip,
    start: "top bottom",
    end: "bottom top",
    onToggle: ({ isActive }) => loop.paused(!isActive),
    onUpdate: ({ direction, getVelocity }) => {
      heading = direction;
      const boost = gsap.utils.clamp(0, MARQUEE_BOOST, Math.abs(getVelocity()) / 400);
      gsap.to(loop, {
        timeScale: heading * (1 + boost),
        duration: 0.2,
        overwrite: true,
        onComplete: cruise,
      });
    },
  });

  const rest = () => gsap.to(loop, { timeScale: 0, duration: 0.5, overwrite: true });
  strip.addEventListener("pointerenter", rest);
  strip.addEventListener("pointerleave", cruise);

  return () => {
    strip.removeEventListener("pointerenter", rest);
    strip.removeEventListener("pointerleave", cruise);
  };
};

export const reveals = () => {
  select("words").forEach((heading) => {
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

  select("panel").forEach((panel) => {
    gsap.from(panel, {
      y: () => window.innerHeight * 0.1,
      scale: 0.94,
      opacity: 0,
      ease: "power2.out",
      scrollTrigger: { trigger: panel, start: "top 100%", end: "top 60%", scrub: 1 },
    });
  });

  select("group").forEach((group) => {
    gsap.from(group.children, {
      xPercent: 4,
      opacity: 0,
      ease: "power2.out",
      ...spread(group.children.length, 1),
      scrollTrigger: { trigger: group, start: "top 92%", end: "top 52%", scrub: 1 },
    });
  });

  gsap.from(part("closing"), {
    clipPath: "inset(6% 12% 0% 12% round 32px)",
    ease: "power2.out",
    scrollTrigger: { trigger: part("closing"), start: "top 100%", end: "top 35%", scrub: 1 },
  });
};
