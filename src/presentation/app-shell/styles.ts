import { pixelButton, primaryButton, quietButton } from "@/presentation/ui/button";

const roomy = "min-h-12 gap-2 disabled:cursor-not-allowed";

export const primaryAction = `${primaryButton} ${roomy}`;

export const payAction = `${pixelButton} ${roomy} bg-beam text-white [--fill:var(--color-ink)]`;

export const quietAction = `${quietButton} ${roomy} not-disabled:hover:text-white`;

export const dangerAction = `${pixelButton} ${roomy} bg-signal-tint text-signal-text [--fill:var(--color-signal-text)] not-disabled:hover:text-white`;

export const textAction =
  "inline-flex min-h-11 items-center gap-2 text-[15px] font-medium underline decoration-[#9fb0d8] decoration-1 underline-offset-4 hover:decoration-ink";

export const inputField =
  "h-12 w-full rounded-lg border border-[#c5cfe6] bg-paper px-4 text-base text-ink placeholder:text-mist aria-invalid:border-signal disabled:bg-soft disabled:text-mist";

export const darkBlock =
  "rounded-lg bg-ink p-4 font-mono text-sm leading-relaxed text-white";

export const note = "rounded-lg bg-beam-tint p-4 text-[15px] leading-normal text-ink";

export const label = "text-sm text-mist";

export const divider = "border-t border-line";

export const chip =
  "pixel-fill rounded-lg border border-[#c5cfe6] bg-paper px-3 text-ink transition-colors [--fill:var(--color-ink)] not-disabled:hover:text-white aria-pressed:border-ink disabled:text-mist";

export const headline =
  "text-[clamp(1.5rem,2.2vw,1.875rem)] leading-[1.15] tracking-[-0.025em] text-balance";

export const title = "text-2xl leading-[1.2] tracking-tight";

export const numeric = "tabular-nums tracking-[-0.01em]";

export const code = "font-mono text-[0.92em] tracking-[-0.03em]";
