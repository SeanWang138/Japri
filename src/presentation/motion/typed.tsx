import Image, { type StaticImageData } from "next/image";

export type TypedPhrase = {
  text: string;
  logo: StaticImageData;
};

export const TypedLoop = ({ phrases }: { phrases: TypedPhrase[] }) => (
  <span data-motion="typed-loop">
    {phrases.map(({ text, logo }, index) => (
      <span key={text} data-phrase={text} hidden={index !== 0} className="typed-logo">
        <Image src={logo} alt="" className="size-[62%]" />
      </span>
    ))}
    <span data-typed>{phrases[0].text}</span>
    <span className="typed-caret" />
  </span>
);

export const TypedOnce = ({ text }: { text: string }) => (
  <span className="grid">
    <span className="invisible col-start-1 row-start-1">{text}</span>
    <span data-motion="typed-once" aria-hidden className="col-start-1 row-start-1">
      {text}
    </span>
  </span>
);
