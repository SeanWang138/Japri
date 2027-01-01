import type { ReactNode } from "react";
import { Workspace } from "@/presentation/app-shell/workspace";

export default function DemoLayout({ children }: { children: ReactNode }) {
  return <Workspace id="demo">{children}</Workspace>;
}
