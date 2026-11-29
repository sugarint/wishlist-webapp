import type { Metadata } from "next";
import { Caveat, Inter } from "next/font/google";
import "./globals.css";

// Body/UI/prices — clean and readable.
const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
});

// Headings/hero text — the hand-drawn, bullet-journal feel. Easy to swap
// for another Google Font (or a real hand-lettered one later) by changing
// just this one import.
const caveat = Caveat({
  variable: "--font-handwritten",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "Wishlist",
  description: "Paste a product link. We'll track its price and let you know when it drops.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
