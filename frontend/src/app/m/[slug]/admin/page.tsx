import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions, isShopOwner } from "@/lib/auth";
import { fetchAppDetailFromLaravel } from "@/lib/laravel-api";
import SellerDashboard from "@/components/SellerDashboard";
import AdminAuthGate from "@/components/AdminAuthGate";

export const dynamic = "force-dynamic";

export default async function MiniAppAdminPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getServerSession(authOptions);

  const { app, orders } = await fetchAppDetailFromLaravel(slug, {
    email: session?.user?.email,
    name: session?.user?.name,
  });

  if (!app) {
    notFound();
  }

  if (!session?.user?.email) {
    return (
      <AdminAuthGate
        mode="signin"
        shopTitle={app.title}
        slug={app.slug}
      />
    );
  }

  if (!isShopOwner(app, session.user.email)) {
    return (
      <AdminAuthGate
        mode="forbidden"
        shopTitle={app.title}
        slug={app.slug}
        userEmail={session.user.email}
      />
    );
  }

  return <SellerDashboard initialApp={app} initialOrders={orders} />;
}
