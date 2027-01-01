"use client";

import type { ReactNode } from "react";
import { createMockJapriGateway } from "@/infrastructure/mock-japri-gateway";
import { StatusBar } from "@/presentation/app-shell/status-bar";
import { WorkspaceContext, type Workspace } from "@/presentation/app-shell/workspace";

const demo: Workspace = {
  gateway: createMockJapriGateway({
    claimPath: "/demo/claim",
    storageKey: "japri.demo.vaults.v1",
  }),
  network: "simulation",
  paths: { send: "/demo", recover: "/demo/recover", connect: "/demo/mcp" },
};

export const DemoWorkspace = ({ children }: { children: ReactNode }) => (
  <WorkspaceContext value={demo}>
    {children}
    <StatusBar />
  </WorkspaceContext>
);
