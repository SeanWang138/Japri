import Image from "next/image";
import type { ReactNode } from "react";
import bloom from "@/presentation/garden/bloom.webp";
import body from "@/presentation/garden/body.webp";
import meadow from "@/presentation/garden/meadow.webp";
import wing from "@/presentation/garden/wing.webp";

const Butterfly = ({ still }: { still: boolean }) => (
  <div data-intro={still ? undefined : true} data-garden="flight" className="butterfly-flight">
    <div className="butterfly">
      <div data-garden="butterfly" className="size-full">
        <div className="butterfly-pose">
          {["left", "right"].map((side) => (
            <div key={side} data-wing={side} className={`butterfly-wing butterfly-wing-${side}`}>
              <Image
                src={wing}
                alt=""
                sizes="(max-width: 640px) 190px, 40vh"
                className={`h-full w-auto max-w-none ${side === "right" ? "-scale-x-100" : ""}`}
              />
            </div>
          ))}
          <Image src={body} alt="" sizes="(max-width: 640px) 60px, 96px" className="butterfly-body" />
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
    data-intro={still || preload ? undefined : true}
    data-motion={still ? undefined : "garden"}
    className={`garden ${still ? "garden-still" : ""}`}
  >
    {children}
    <div data-garden="meadow" className="garden-meadow">
      <Image
        src={meadow}
        alt=""
        sizes="(max-width: 640px) 600px, (min-width: 1400px) 105vw, 1500px"
        preload={preload}
        className="size-full"
      />
    </div>
    <div data-intro={still ? undefined : true} data-garden="bloom" className="garden-bloom">
      <div data-garden="halo" className="garden-halo" />
      <Image src={bloom} alt="" sizes="(max-width: 640px) 48vh, 53vh" className="relative h-full w-auto max-w-none" />
    </div>
    <Butterfly still={still} />
  </div>
);
