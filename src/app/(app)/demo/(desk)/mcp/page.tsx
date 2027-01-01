import type { Metadata } from "next";
import { McpScreen } from "@/presentation/mcp/mcp-screen";

export const metadata: Metadata = {
  title: "Connect AI demo | Japri",
};

export default function DemoMcpPage() {
  return <McpScreen />;
}
