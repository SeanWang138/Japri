import type { Metadata } from "next";
import { ClaimScreen } from "@/presentation/claim/claim-screen";

export const metadata: Metadata = {
  title: "Claim | Japri",
};

export default function ClaimPage() {
  return <ClaimScreen />;
}
