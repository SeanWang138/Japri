import { createMcpDemoStore } from "@/application/mcp-demo-store";
import { japriGateway } from "@/infrastructure/japri-gateway";

export const useMcpDemo = createMcpDemoStore(japriGateway);
