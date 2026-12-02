import type { Metadata, Viewport } from "next";
// Fonts are bundled with the app (npm @fontsource packages) instead of being
// downloaded from Google Fonts at build time — some hosting servers block that.
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import "@fontsource/hind-siliguri/400.css";
import "@fontsource/hind-siliguri/500.css";
import "@fontsource/hind-siliguri/600.css";
import "@fontsource/hind-siliguri/700.css";
import "@fontsource/playfair-display/500.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/sora/500.css";
import "@fontsource/sora/600.css";
import "@fontsource/sora/700.css";
import "@fontsource/sora/800.css";
import AuthProvider from "@/components/AuthProvider";
import ChunkErrorReload from "@/components/ChunkErrorReload";
import "./globals.css";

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
    <html lang="en">
      <body className="app-bg font-sans antialiased text-slate-900 selection:bg-cyan-100 selection:text-cyan-900">
        <ChunkErrorReload />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
