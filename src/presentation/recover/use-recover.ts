import { createRecoverStore } from "@/application/recover-store";
import { japriGateway } from "@/infrastructure/japri-gateway";

export const useRecover = createRecoverStore(japriGateway);
