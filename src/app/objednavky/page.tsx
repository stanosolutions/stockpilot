import type { Metadata } from "next";
import View from "@/views/Orders";

export const metadata: Metadata = { title: "Objednávky" };

export default function Page() {
  return <View />;
}
