import Image from "next/image";
import type { ReactNode } from "react";
import bloom from "@/presentation/garden/bloom.webp";
import body from "@/presentation/garden/body.webp";
import meadow from "@/presentation/garden/meadow.webp";
import wing from "@/presentation/garden/wing.webp";

const Butterfly = ({ preload }: { preload: boolean }) => (
  <div data-garden="flight" className="butterfly-flight">
    <div className="butterfly">
      <div data-garden="butterfly" className="size-full">
        <div className="butterfly-pose">
          {["left", "right"].map((side) => (
            <div key={side} data-wing={side} className={`butterfly-wing butterfly-wing-${side}`}>
              <Image
                src={wing}
                alt=""
                sizes="640px"
                preload={preload}
                className={`h-full w-auto max-w-none ${side === "right" ? "-scale-x-100" : ""}`}
              />
            </div>
          ))}
          <Image src={body} alt="" sizes="96px" className="butterfly-body" />
        </div>
      </div>
    </div>
  </div>
);

type GardenProps = {
  preload?: boolean;
  still?: boolean;
  children?: ReactNode;
};

export const Garden = ({ preload = false, still = false, children }: GardenProps) => (
  <div
    aria-hidden
    data-intro={still ? undefined : true}
    data-motion={still ? undefined : "garden"}
    className={`garden ${still ? "garden-still" : ""}`}
  >
    {children}
    <div data-garden="meadow" className="garden-meadow">
      <Image src={meadow} alt="" sizes="(min-width: 1400px) 105vw, 1500px" preload={preload} className="size-full" />
    </div>
    <div data-garden="bloom" className="garden-bloom">
      <div data-garden="halo" className="garden-halo" />
      <Image src={bloom} alt="" sizes="560px" preload={preload} className="relative h-full w-auto max-w-none" />
    </div>
    <Butterfly preload={preload} />
  </div>
);
