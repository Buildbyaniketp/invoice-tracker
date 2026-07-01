import type { Metadata } from "next";
import { Roboto, Roboto_Mono, Fraunces } from "next/font/google";
import "./globals.css";

// Roboto is the primary UI typeface in the Chitrarupa Figma design system.
const geistSans = Roboto({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
});

const geistMono = Roboto_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Fraunces — a warm, editorial display serif for the studio brand voice
// (wordmark + page/section headings). Pairs with Roboto for body/UI text.
const fraunces = Fraunces({
  variable: "--font-display-fr",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Invoice Tracker",
  description: "Upload, extract, and track vendor invoices and payments.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
