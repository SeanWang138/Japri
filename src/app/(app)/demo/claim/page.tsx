import type { Metadata } from "next";
import { ClaimScreen } from "@/presentation/claim/claim-screen";

export const metadata: Metadata = {
  title: "Claim demo | Japri",
};

export default function DemoClaimPage() {
  return <ClaimScreen />;
}
