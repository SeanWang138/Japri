import type { Metadata } from "next";
import { McpScreen } from "@/presentation/mcp/mcp-screen";

export const metadata: Metadata = {
  title: "Connect AI | Japri",
};

export default function McpPage() {
  return <McpScreen />;
}
