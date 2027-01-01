import type { Metadata } from "next";
import { CreateScreen } from "@/presentation/create/create-screen";

export const metadata: Metadata = {
  title: "Send | Japri",
};

export default function AppPage() {
  return <CreateScreen />;
}
