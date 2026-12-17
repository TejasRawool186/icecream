import type { Metadata } from "next";
import { Nunito_Sans, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// ────────────────────────────────────────────────────────────
// Winter typography system
// ────────────────────────────────────────────────────────────
const nunitoSans = Nunito_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-nunito-sans",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ICECREAM — Get the scoop on your new project",
  description:
    "Interactive knowledge extraction and onboarding platform. Transform documents, websites, and repositories into structured learning experiences.",
  keywords: [
    "onboarding",
    "developer onboarding",
    "knowledge extraction",
    "learning platform",
    "quiz",
    "documentation",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${nunitoSans.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
