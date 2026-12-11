import type { Metadata } from "next";
import { JetBrains_Mono, Manrope } from "next/font/google";
import { Shell } from "@/components/Shell";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin", "latin-ext"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "StockPilot – správa skladu (DEMO)", template: "%s · StockPilot" },
  description: "Ukážková SaaS aplikácia na správu skladu, produktov, dodávateľov a objednávok pre menšie e-shopy.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sk" className={`${manrope.variable} ${jetbrains.variable} antialiased`}>
      <body className="min-h-dvh font-sans">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
