import { Simulator } from "@/presentation/simulator/simulator";

export const Simulation = () => (
  <section id="simulate" className="mx-auto max-w-6xl px-4 pt-28 md:px-6 md:pt-40">
    <div className="px-2 md:px-0">
      <h2 data-motion="words" className="display">
        Try it.
      </h2>
      <p className="mt-3 text-lg text-mist">A simulation. No real money moves.</p>
    </div>
    <div data-motion="panel" className="mt-10">
      <Simulator />
    </div>
  </section>
);
