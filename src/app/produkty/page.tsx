import type { Metadata } from "next";
import View from "@/views/Products";

export const metadata: Metadata = { title: "Produkty" };

export default function Page() {
  return <View />;
}
