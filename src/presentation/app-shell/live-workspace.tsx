"use client";

import type { ReactNode } from "react";
import { createMockJapriGateway } from "@/infrastructure/mock-japri-gateway";
import { WorkspaceContext, type Workspace } from "@/presentation/app-shell/workspace";

const live: Workspace = {
  gateway: createMockJapriGateway({ claimPath: "/claim", storageKey: "japri.mock.vaults.v1" }),
  paths: { send: "/app", recover: "/recover", connect: "/mcp" },
};

export const LiveWorkspace = ({ children }: { children: ReactNode }) => (
  <WorkspaceContext value={live}>{children}</WorkspaceContext>
);
