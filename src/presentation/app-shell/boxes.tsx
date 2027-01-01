import type { ReactNode } from "react";

type SurfaceProps = {
  children: ReactNode;
  className?: string;
};

export const Panel = ({ children, className = "" }: SurfaceProps) => (
  <section className={`min-w-0 rounded-2xl bg-soft p-6 md:p-10 ${className}`}>{children}</section>
);
