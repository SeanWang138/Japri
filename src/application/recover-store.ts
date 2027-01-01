import { create } from "zustand";
import { explain, type JapriGateway } from "@/application/japri-gateway";
import { onDisconnect, walletStoreFor } from "@/application/wallet-store";
import { formatUsd } from "@/domain/handoff";
import { isAddress, parseRecoveryFile, type Vault } from "@/domain/vault";

export type VaultAction = "revoke" | "shield" | "sweep";

export type VaultJob = {
  action: VaultAction;
  phase: "running" | "failed";
  message?: string;
};

type Lookup = "connecting" | "scanning" | "samples";

type RecoverState = {
  lookup: Lookup | null;
  lookupError: string | null;
  importing: boolean;
  importError: string | null;
  importNotice: string | null;
  vaults: Vault[];
  checkedAt: number;
  jobs: Record<string, VaultJob | undefined>;
};

type RecoverActions = {
  scan: () => Promise<void>;
  loadSamples: () => Promise<void>;
  importBackup: (backup: Pick<Blob, "size" | "text">) => Promise<boolean>;
  revoke: (address: string) => Promise<void>;
  shield: (address: string) => Promise<void>;
  sweep: (address: string, recipient: string) => Promise<void>;
};

const MAX_BACKUP_BYTES = 100 * 1024;

const initialState: RecoverState = {
  lookup: null,
  lookupError: null,
  importing: false,
  importError: null,
  importNotice: null,
  vaults: [],
  checkedAt: 0,
  jobs: {},
};

const upsert = (vaults: Vault[], incoming: Vault[]): Vault[] =>
  [
    ...new Map([...vaults, ...incoming].map((vault) => [vault.address, vault])).values(),
  ].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));

export const createRecoverStore = (gateway: JapriGateway) =>
  create<RecoverState & RecoverActions>()((set, get) => {
    const refresh = async (load: () => Promise<Vault[]>) => {
      const before = get().vaults;
      const incoming = await load();
      set(({ vaults }) => {
        const changedMeanwhile = vaults.filter((vault) => !before.includes(vault));
        return {
          vaults: upsert(upsert(vaults, incoming), changedMeanwhile),
          checkedAt: Date.now(),
        };
      });
    };

    onDisconnect(gateway, () => set(initialState));

    const setJob = (address: string, job?: VaultJob) =>
      set(({ jobs }) => ({ jobs: { ...jobs, [address]: job } }));

    const act = async (
      address: string,
      action: VaultAction,
      run: () => Promise<Vault>,
    ) => {
      if (get().jobs[address]?.phase === "running") return;

      setJob(address, { action, phase: "running" });
      try {
        const vault = await run();
        set(({ vaults }) => ({ vaults: upsert(vaults, [vault]) }));
        setJob(address);
        void walletStoreFor(gateway).getState().refreshBalance(true);
      } catch (problem) {
        await refresh(async () =>
          (await gateway.scanVaults()).filter((vault) => vault.address === address),
        ).catch(() => undefined);
        setJob(address, {
          action,
          phase: "failed",
          message: explain(problem, "That did not go through. Try again."),
        });
      }
    };

    return {
      ...initialState,

      scan: async () => {
        if (get().lookup) return;

        set({ lookup: "connecting", lookupError: null });
        try {
          await walletStoreFor(gateway).getState().connect();
          set({ lookup: "scanning" });
          await refresh(gateway.scanVaults);
          set({ lookup: null });
        } catch (problem) {
          set({
            lookup: null,
            lookupError: explain(problem, "The scan did not finish. Try again."),
          });
        }
      },

      loadSamples: async () => {
        const { loadSamples } = gateway;
        if (get().lookup || !loadSamples) return;

        set({ lookup: "samples", lookupError: null });
        try {
          await refresh(loadSamples);
          set({ lookup: null });
        } catch {
          set({ lookup: null, lookupError: "The sample links did not load. Try again." });
        }
      },

      importBackup: async (backup) => {
        if (get().importing) return false;
        if (backup.size > MAX_BACKUP_BYTES) {
          set({
            importNotice: null,
            importError: "That backup is over 100 KB. Use the one you saved from Japri.",
          });
          return false;
        }

        set({ importing: true, importError: null, importNotice: null });
        try {
          const recovery = parseRecoveryFile(await backup.text());
          if (!recovery) {
            set({
              importing: false,
              importError: "That is not a Japri recovery backup. Check it and try again.",
            });
            return false;
          }
          const count = get().vaults.length;
          await refresh(async () => [await gateway.importRecovery(recovery)]);
          const amount = formatUsd(recovery.netCents);
          set(({ vaults }) => ({
            importing: false,
            importNotice:
              vaults.length > count
                ? `The ${amount} link is in your list.`
                : `The ${amount} link was already listed. Its status is up to date.`,
          }));
          return true;
        } catch (problem) {
          const fallback = "The backup could not be restored. Add it again to retry.";
          set({ importing: false, importError: explain(problem, fallback) });
          return false;
        }
      },

      revoke: (address) => act(address, "revoke", () => gateway.revoke(address)),

      shield: (address) => act(address, "shield", () => gateway.shield(address)),

      sweep: async (address, recipient) => {
        if (!isAddress(recipient)) return;
        await act(address, "sweep", () => gateway.sweep(address, recipient.trim()));
      },
    };
  });
