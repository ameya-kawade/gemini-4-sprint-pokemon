import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const sansFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const monoFont = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Badge & Bluff — Verdant Town",
  description:
    "Playable GBA-inspired social deduction and Pokémon battle town powered by adaptive NPC intelligence.",
};

export const viewport: Viewport = {
  themeColor: "#0e1513",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${sansFont.variable} ${monoFont.variable}`}
      style={{ colorScheme: "dark" }}
    >
      <body className="min-h-screen bg-[var(--color-canvas)] font-sans text-[var(--color-ink)] antialiased selection:bg-[#d4a94e]/30 selection:text-[#f8f4e8]">
        <a
          href="#main-viewport"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:border-2 focus:border-[var(--color-brass)] focus:bg-[var(--color-surface-elevated)] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--color-ink)] focus:shadow-lg"
        >
          Skip to game viewport
        </a>
        {children}
      </body>
    </html>
  );
}
