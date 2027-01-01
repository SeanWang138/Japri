import type { Metadata, Viewport } from "next";
import { Azeret_Mono, Onest } from "next/font/google";
import "./globals.css";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin"],
});

const azeretMono = Azeret_Mono({
  variable: "--font-azeret-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Japri | Addressless money for chats and agents",
  description:
    "Fund people and AI agents on BNB Chain from shielded ZEC with one revocable link. No 0x address needed upfront.",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${onest.variable} ${azeretMono.variable} antialiased`}
    >
      <body className="font-sans font-[370]">{children}</body>
    </html>
  );
}
