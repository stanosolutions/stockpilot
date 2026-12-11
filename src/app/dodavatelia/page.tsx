import type { Metadata } from "next";
import View from "@/views/Suppliers";

export const metadata: Metadata = { title: "Dodávatelia" };

export default function Page() {
  return <View />;
}
