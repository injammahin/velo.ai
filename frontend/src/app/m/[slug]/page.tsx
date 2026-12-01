import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions, isShopOwner } from "@/lib/auth";
import { fetchAppDetailFromLaravel } from "@/lib/laravel-api";
import MiniAppStorefront from "@/components/MiniAppStorefront";

export const dynamic = "force-dynamic";

export default async function MiniAppPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ created?: string; team?: string; design?: string }>;
}) {
  const { slug } = await params;
  const resolvedSearch = await searchParams;
  const session = await getServerSession(authOptions);
  const { app, teamBuys } = await fetchAppDetailFromLaravel(slug, {
    email: session?.user?.email,
    name: session?.user?.name,
  });

  if (!app) {
    notFound();
  }

  return (
    <MiniAppStorefront
      app={app}
      initialTeamBuys={teamBuys}
      justCreated={resolvedSearch.created === "1"}
      activeTeamId={resolvedSearch.team}
      openDesign={resolvedSearch.design === "1"}
      isOwner={Boolean(session?.user?.email && isShopOwner(app, session.user.email))}
    />
  );
}
