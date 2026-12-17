import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import { SiteNav } from "@/components/SiteNav";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono-face" });

const THEME_SCRIPT = `try{if(localStorage.getItem("theme")==="light"){var d=document.documentElement;d.classList.replace("dark","light");d.dataset.theme="light"}}catch(e){}`;

export const metadata: Metadata = {
  title: "Graditar",
  description: "Deterministic gradient avatars as plain CSS or SVG. One function, on any element.",
  // Keep editor seeds out of the Referer header, including on same-origin analytics requests.
  referrer: "strict-origin",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${mono.variable}`} data-theme="dark" suppressHydrationWarning>
      <head>
        {/* Applies a saved light-mode choice before the first paint, so the page never flashes dark. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="bg-background text-foreground min-h-screen font-sans antialiased">
        <SiteNav />
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
