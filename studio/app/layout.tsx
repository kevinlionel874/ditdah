import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SkipLink from "@/components/SkipLink";
import { LIVE_REGION_ID } from "@/lib/accessibility";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DitDah Studio",
  description: "Type with one button: Morse code with word suggestions and speech.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SkipLink />
        {children}
        {/* The one polite live region: completed words, accepted suggestions and status messages. */}
        <div id={LIVE_REGION_ID} aria-live="polite" aria-atomic="true" className="sr-only" />
      </body>
    </html>
  );
}
