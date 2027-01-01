import type { Metadata } from "next";
import { Rehearsal } from "@/presentation/app-shell/rehearsal";
import { McpScreen } from "@/presentation/mcp/mcp-screen";

export const metadata: Metadata = {
  title: "Connect AI | Japri",
};

export default function McpPage() {
  return (
    <Rehearsal>
      <McpScreen />
    </Rehearsal>
  );
}
