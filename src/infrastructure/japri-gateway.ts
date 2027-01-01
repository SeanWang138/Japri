import type { JapriGateway } from "@/application/japri-gateway";
import { createMockJapriGateway } from "@/infrastructure/mock-japri-gateway";

export const demoGateway: JapriGateway = createMockJapriGateway({
  claimPath: "/demo/claim",
  storageKey: "japri.demo.vaults.v1",
});

export const appGateway: JapriGateway = createMockJapriGateway({
  claimPath: "/claim",
  storageKey: "japri.mock.vaults.v1",
});
