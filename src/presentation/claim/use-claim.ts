import { createClaimStore } from "@/application/claim-store";
import { bindStore } from "@/presentation/app-shell/workspace";

export const useClaim = bindStore(createClaimStore);
