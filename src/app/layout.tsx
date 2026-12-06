import type { Metadata } from "next";
import { Chakra_Petch, Figtree, JetBrains_Mono, VT323 } from "next/font/google";
import "./globals.css";

const display = Chakra_Petch({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display" });
const body = Figtree({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body" });
const screen = VT323({ subsets: ["latin"], weight: "400", variable: "--font-screen" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "ouissadane · Graphic designer & Web developer",
  description: "Mohammed Ouissadane: branding, YouTube thumbnails, print and websites. PIXO the robot shows you around the studio.",
  icons: { icon: "/brand/ouissadane-favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${screen.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
