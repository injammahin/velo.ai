import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions, isShopOwner } from "@/lib/auth";
import { fetchAppDetailFromLaravel } from "@/lib/laravel-api";
import MiniAppStorefront from "@/components/MiniAppStorefront";
import type { Metadata } from "next";
import { shopMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { app } = await fetchAppDetailFromLaravel(slug);
  return app ? shopMetadata(app) : { title: "Shop not found — Velo" };
}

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
