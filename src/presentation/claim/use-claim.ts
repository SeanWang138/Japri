import { createClaimStore } from "@/application/claim-store";
import { japriGateway } from "@/infrastructure/japri-gateway";

export const useClaim = createClaimStore(japriGateway);
