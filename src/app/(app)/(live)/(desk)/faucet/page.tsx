import type { Metadata } from "next";
import { FaucetScreen } from "@/presentation/faucet/faucet-screen";

export const metadata: Metadata = {
  title: "Faucet | Japri",
};

export default function FaucetPage() {
  return <FaucetScreen />;
}
