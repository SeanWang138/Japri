import { createMcpDemoStore } from "@/application/mcp-demo-store";
import { bindStore } from "@/presentation/app-shell/workspace";

export const useMcpDemo = bindStore(createMcpDemoStore);
