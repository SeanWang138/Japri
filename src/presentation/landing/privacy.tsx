const groups = [
  {
    title: "Private",
    items: [
      "Your ZEC balance and its source",
      "The connection between your sends",
      "The secret in each link",
      "Agent wallet keys",
    ],
  },
  {
    title: "Public",
    items: [
      "Amount, time and recipient on BscScan",
      "Swap timing and size",
      "Your ZEC refund address",
    ],
  },
];

export const Privacy = () => (
  <section id="privacy" className="mx-auto max-w-6xl px-6 py-32 md:py-48">
    <h2 data-motion="words" className="display">
      What&apos;s private, and what isn&apos;t.
    </h2>
    <div className="mt-14 grid gap-12 md:grid-cols-2 md:gap-20">
      {groups.map(({ title, items }) => (
        <div key={title}>
          <h3 className="text-mist">{title}</h3>
          <ul data-motion="group" className="mt-4 space-y-3 text-xl tracking-[-0.01em] md:text-2xl">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
    <p className="mt-14 text-mist">
      Contracts are unaudited, so links are capped at $50. Short lock answers can be guessed.
    </p>
  </section>
);
