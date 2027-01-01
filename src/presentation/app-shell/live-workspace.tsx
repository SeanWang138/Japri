"use client";

import { useEffect, type ReactNode } from "react";
import type { JapriGateway } from "@/application/japri-gateway";
import { StatusBar } from "@/presentation/app-shell/status-bar";
import { WorkspaceContext, type Workspace } from "@/presentation/app-shell/workspace";

let loading: Promise<JapriGateway> | null = null;

const load = () =>
  (loading ??= import("@/infrastructure/testnet-japri-gateway")
    .then(({ createTestnetJapriGateway }) => createTestnetJapriGateway())
    .catch((problem) => {
      loading = null;
      throw problem;
    }));

const gateway: JapriGateway = {
  connectWallet: async () => (await load()).connectWallet(),
  disconnectWallet: async () => (await load()).disconnectWallet(),
  quote: async (netCents) => (await load()).quote(netCents),
  prepareVault: async (request) => (await load()).prepareVault(request),
  fundVault: async (address, onStage) => (await load()).fundVault(address, onStage),
  openLink: async (payload) => (await load()).openLink(payload),
  createPocket: async () => (await load()).createPocket(),
  claim: async (payload, recipient, answer) => (await load()).claim(payload, recipient, answer),
  scanVaults: async () => (await load()).scanVaults(),
  importRecovery: async (file) => (await load()).importRecovery(file),
  revoke: async (address) => (await load()).revoke(address),
  shield: async (address) => (await load()).shield(address),
  sweep: async (address, recipient) => (await load()).sweep(address, recipient),
};

const live: Workspace = {
  gateway,
  network: "testnet",
  paths: { send: "/app", recover: "/recover", connect: "/mcp", faucet: "/faucet" },
};

export const LiveWorkspace = ({ children }: { children: ReactNode }) => {
  useEffect(() => {
    const timer = setTimeout(() => void load().catch(() => undefined), 1_500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <WorkspaceContext value={live}>
      {children}
      <StatusBar />
    </WorkspaceContext>
  );
};
