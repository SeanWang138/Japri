"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { StoreApi, UseBoundStore } from "zustand";
import type { JapriGateway } from "@/application/japri-gateway";
import { appGateway, demoGateway } from "@/infrastructure/japri-gateway";

type WorkspaceId = "app" | "demo";

const gateways: Record<WorkspaceId, JapriGateway> = { app: appGateway, demo: demoGateway };

const paths = {
  app: { send: "/app", recover: "/recover", connect: "/mcp" },
  demo: { send: "/demo", recover: "/demo/recover", connect: "/demo/mcp" },
};

const WorkspaceContext = createContext<WorkspaceId>("app");

export const Workspace = ({ id, children }: { id: WorkspaceId; children: ReactNode }) => (
  <WorkspaceContext value={id}>{children}</WorkspaceContext>
);

export const usePaths = () => paths[useContext(WorkspaceContext)];

export const bindStore = <State,>(
  createStore: (gateway: JapriGateway) => UseBoundStore<StoreApi<State>>,
) => {
  const stores = { app: createStore(gateways.app), demo: createStore(gateways.demo) };

  function useWorkspaceStore(): State;
  function useWorkspaceStore<Slice>(selector: (state: State) => Slice): Slice;
  function useWorkspaceStore<Slice>(selector?: (state: State) => Slice) {
    const useStore = stores[useContext(WorkspaceContext)];
    return useStore(selector ?? ((state) => state as unknown as Slice));
  }

  return useWorkspaceStore;
};
