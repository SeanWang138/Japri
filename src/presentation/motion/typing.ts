const HOLD = 2.2;
const GAP = 0.25;
const TYPE = 0.075;
const ERASE = 0.035;

const lengthOf = (phrase: string) => Array.from(phrase).length;

export const takeCharacters = (phrase: string, count: number): string =>
  Array.from(phrase).slice(0, Math.max(0, count)).join("");

export type Beat = {
  index: number;
  text: string;
  seconds: number;
};

const prefixes = (phrase: string) =>
  Array.from({ length: Math.max(0, lengthOf(phrase) - 1) }, (_, index) =>
    takeCharacters(phrase, index + 1),
  );

export const typingBeats = (phrases: string[]): Beat[] =>
  phrases.flatMap((phrase, index) => {
    const following = (index + 1) % phrases.length;
    return [
      { index, text: phrase, seconds: HOLD },
      ...prefixes(phrase)
        .reverse()
        .map((text) => ({ index, text, seconds: ERASE })),
      { index: following, text: "", seconds: ERASE + GAP + TYPE },
      ...prefixes(phrases[following]).map((text) => ({ index: following, text, seconds: TYPE })),
    ];
  });
