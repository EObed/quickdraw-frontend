import type { Metadata } from "next";
import { Bungee, Chakra_Petch, Geist_Mono } from "next/font/google";
import "./globals.css";

// Headings and buttons: chunky arcade-style display font.
const bungee = Bungee({
  variable: "--font-bungee",
  subsets: ["latin"],
  weight: "400",
});

// Body text: angular, techy, still easy to read on a phone.
const chakraPetch = Chakra_Petch({
  variable: "--font-chakra-petch",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

// Room codes and small labels.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "QuickDraw",
  description: "Fastest-finger multiplayer trivia",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`dark ${bungee.variable} ${chakraPetch.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
