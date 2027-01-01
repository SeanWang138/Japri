import type { Metadata } from "next";
import { RecoverScreen } from "@/presentation/recover/recover-screen";

export const metadata: Metadata = {
  title: "Recover demo | Japri",
};

export default function DemoRecoverPage() {
  return <RecoverScreen />;
}
