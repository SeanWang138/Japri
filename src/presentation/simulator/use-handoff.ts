import { createHandoffStore } from "@/application/handoff-store";
import { mockHandoffGateway } from "@/infrastructure/mock-handoff-gateway";

export const useHandoff = createHandoffStore(mockHandoffGateway);
