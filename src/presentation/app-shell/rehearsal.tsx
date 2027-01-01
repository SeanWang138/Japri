"use client";

import type { ReactNode } from "react";
import { createMockJapriGateway } from "@/infrastructure/mock-japri-gateway";
import { WorkspaceContext, usePaths } from "@/presentation/app-shell/workspace";

const gateway = createMockJapriGateway({
  claimPath: "/demo/claim",
  storageKey: "japri.demo.vaults.v1",
});

export const Rehearsal = ({ children }: { children: ReactNode }) => {
  const paths = usePaths();
  return (
    <WorkspaceContext value={{ gateway, network: "simulation", paths }}>{children}</WorkspaceContext>
  );
};
