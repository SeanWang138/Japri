"use client";

import { createContext, useContext } from "react";
import type { StoreApi, UseBoundStore } from "zustand";
import type { JapriGateway } from "@/application/japri-gateway";

export type Network = "simulation" | "testnet";

export type Workspace = {
  gateway: JapriGateway;
  network: Network;
  paths: { send: string; recover: string; connect: string; faucet?: string };
};

export const WorkspaceContext = createContext<Workspace | null>(null);

const useWorkspace = () => {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error("This screen needs a workspace around it");
  return workspace;
};

export const useNetwork = () => useWorkspace().network;

export const usePaths = () => useWorkspace().paths;

export const bindStore = <State,>(
  createStore: (gateway: JapriGateway) => UseBoundStore<StoreApi<State>>,
) => {
  const stores = new Map<JapriGateway, UseBoundStore<StoreApi<State>>>();

  const storeFor = (gateway: JapriGateway) => {
    const store = stores.get(gateway) ?? createStore(gateway);
    stores.set(gateway, store);
    return store;
  };

  function useWorkspaceStore(): State;
  function useWorkspaceStore<Slice>(selector: (state: State) => Slice): Slice;
  function useWorkspaceStore<Slice>(selector?: (state: State) => Slice) {
    const useStore = storeFor(useWorkspace().gateway);
    return useStore(selector ?? ((state) => state as unknown as Slice));
  }

  return useWorkspaceStore;
};
