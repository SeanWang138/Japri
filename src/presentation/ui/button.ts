export const pixelButton =
  "notch pixel-fill inline-flex h-11 items-center justify-center px-5 font-mono text-[13px] font-medium tracking-[-0.04em] uppercase [transition:color_40ms_120ms,scale_200ms] active:scale-[0.97] disabled:bg-[#dde4f3]! disabled:text-mist!";

export const primaryButton = `${pixelButton} bg-ink text-white [--fill:var(--color-beam)]`;

export const quietButton = `${pixelButton} bg-line text-ink [--fill:var(--color-ink)] not-disabled:hover:text-white`;

export const lightButton = `${pixelButton} bg-white text-ink [--fill:var(--color-beam)] hover:text-white`;

export const darkButton = `${pixelButton} bg-[#1b2447] text-white [--fill:white] hover:text-ink`;
