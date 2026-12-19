import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata: Metadata = {
  title: "ICECREAM — Understand your product before your first commit",
  description:
    "Your team's knowledge, architecture, and codebase. Connected. ICECREAM turns scattered docs, websites, and repositories into interactive onboarding.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icecream-logo.png", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en">
        <head>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link
            rel="preconnect"
            href="https://fonts.gstatic.com"
            crossOrigin="anonymous"
          />
          <link
            href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=Iceberg&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
            rel="stylesheet"
          />
        </head>
        <body className="antialiased selection:bg-[#36D8C4]/30 selection:text-[#07194D]">
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
