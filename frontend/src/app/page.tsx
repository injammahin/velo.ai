import { fetchAllAppsFromLaravel } from "@/lib/laravel-api";
import MiniAppBuilder from "@/components/MiniAppBuilder";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const apps = await fetchAllAppsFromLaravel();
  return (
    <main className="min-h-screen">
      <MiniAppBuilder initialApps={apps} />
    </main>
  );
}
