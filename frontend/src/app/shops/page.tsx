import type { Metadata } from "next";
import { fetchAllAppsFromLaravel } from "@/lib/laravel-api";
import MiniAppBuilder from "@/components/MiniAppBuilder";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live shops — Velo",
  description: "Browse shops built with Velo AI: bKash checkout, group deals and courier delivery.",
};

export default async function ShopsPage() {
  const apps = await fetchAllAppsFromLaravel();
  return (
    <main className="min-h-screen">
      <MiniAppBuilder initialApps={apps} view="shops" />
    </main>
  );
}
