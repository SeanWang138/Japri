const HOLD = 2.2;
const GAP = 0.25;
const TYPE = 0.075;
const ERASE = 0.035;

const lengthOf = (phrase: string) => Array.from(phrase).length;

export const takeCharacters = (phrase: string, count: number): string =>
  Array.from(phrase).slice(0, Math.max(0, count)).join("");

const spanOf = (phrase: string, next: string) =>
  HOLD + lengthOf(phrase) * ERASE + GAP + lengthOf(next) * TYPE;

export const loopSeconds = (phrases: string[]): number =>
  phrases.reduce(
    (total, phrase, index) => total + spanOf(phrase, phrases[(index + 1) % phrases.length]),
    0,
  );

export type Typed = {
  index: number;
  text: string;
};

export const typedAt = (phrases: string[], seconds: number): Typed => {
  let clock = seconds;
  for (const [index, phrase] of phrases.entries()) {
    const following = (index + 1) % phrases.length;
    const next = phrases[following];
    const span = spanOf(phrase, next);
    if (clock >= span) {
      clock -= span;
      continue;
    }
    if (clock < HOLD) return { index, text: phrase };
    const erased = Math.ceil((clock - HOLD) / ERASE);
    if (erased < lengthOf(phrase)) {
      return { index, text: takeCharacters(phrase, lengthOf(phrase) - erased) };
    }
    const typing = clock - HOLD - lengthOf(phrase) * ERASE - GAP;
    return {
      index: following,
      text: takeCharacters(next, Math.floor(typing / TYPE + 1e-6)),
    };
  }
  return { index: 0, text: phrases[0] };
};
