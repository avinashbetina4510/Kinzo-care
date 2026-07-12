import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Lora } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/contexts/LanguageContext";
import Providers from "@/components/shared/Providers";

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "KinZo Care | Connecting Care. Simplifying Healthcare.",
  description:
    "KinZo Care sends a background-verified Health Connector to accompany patients from their doorstep to the hospital and safely back home, with live family updates every step of the way.",
  keywords: [
    "health connector",
    "hospital accompaniment",
    "elder care",
    "patient escort",
    "KinZo Care",
    "healthcare support",
  ],
  openGraph: {
    title: "KinZo Care | Connecting Care. Simplifying Healthcare.",
    description:
      "A trusted companion for every hospital visit. From your doorstep to the doctor, and safely home.",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "KinZo Care",
    description: "Medicine treats the body. Presence heals the person.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} ${lora.variable}`}>
      <body className="font-sans">
        <Providers>
          <LanguageProvider>
            {children}
          </LanguageProvider>
        </Providers>
      </body>
    </html>
  );
}
