import type { Metadata } from "next";
import { RecoverScreen } from "@/presentation/recover/recover-screen";

export const metadata: Metadata = {
  title: "Recover | Japri",
};

export default function RecoverPage() {
  return <RecoverScreen />;
}
