import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Badge & Bluff — Town Overworld",
  description: "Phase 1 static playable town overworld for Badge & Bluff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
