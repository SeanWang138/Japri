import type { Metadata } from "next";
import { CreateScreen } from "@/presentation/create/create-screen";

export const metadata: Metadata = {
  title: "Send demo | Japri",
};

export default function DemoCreatePage() {
  return <CreateScreen />;
}
