import type { Metadata, Viewport } from "next";
import { Inter, Hind_Siliguri, Playfair_Display, Sora } from "next/font/google";
import AuthProvider from "@/components/AuthProvider";
import ChunkErrorReload from "@/components/ChunkErrorReload";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const hind = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bangla",
  display: "swap",
});

const serif = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-serif",
  display: "swap",
});

const display = Sora({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Velo — AI Instant Mini-App & Social Commerce Engine",
  description:
    "Speak one sentence in Bengali or English to launch a live Mini-App with bKash checkout, Pinduoduo-style Group Buying, and Steadfast Courier dispatch.",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#daf1de",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${hind.variable} ${serif.variable} ${display.variable}`}>
      <body className="app-bg font-sans antialiased text-slate-900 selection:bg-cyan-100 selection:text-cyan-900">
        <ChunkErrorReload />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
