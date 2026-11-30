import type { Metadata, Viewport } from "next";
import { Bungee, Caveat, Karla } from "next/font/google";
import "./globals.css";

const karla = Karla({ subsets: ["latin"], variable: "--font-karla", display: "swap" });
const bungee = Bungee({ subsets: ["latin"], weight: "400", variable: "--font-bungee", display: "swap" });
const caveat = Caveat({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-caveat", display: "swap" });

export const metadata: Metadata = {
  title: "ONETRAVEL: plan together, save together.",
  description:
    "ONETRAVEL helps friend groups plan trips, set a shared funding target, track contributions, and split expenses fairly. All in one calm, friendly app.",
  applicationName: "ONETRAVEL",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ONETRAVEL",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e6ebf0" },
    { media: "(prefers-color-scheme: dark)", color: "#101215" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`h-full antialiased ${karla.variable} ${bungee.variable} ${caveat.variable}`} data-scroll-behavior="smooth">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
