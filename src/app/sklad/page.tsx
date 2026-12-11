import type { Metadata } from "next";
import View from "@/views/Stock";

export const metadata: Metadata = { title: "Sklad" };

export default function Page() {
  return <View />;
}
