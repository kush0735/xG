import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = { title: "xG", description: "Soccer model" };
export const viewport: Viewport = { themeColor: "#0b1220" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#0b1220] font-[Inter_Variable,system-ui,sans-serif]">{children}</body>
    </html>
  );
}
