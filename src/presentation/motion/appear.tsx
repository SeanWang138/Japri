import type { ReactNode } from "react";

type AppearProps = {
  children: ReactNode;
  className?: string;
};

export const Appear = ({ children, className = "" }: AppearProps) => (
  <div className={`appear ${className}`}>{children}</div>
);
