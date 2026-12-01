import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { laravelFetch } from "@/lib/laravel-api";
import SuperAdminDashboard from "@/components/SuperAdminDashboard";
import SuperAdminLogin from "@/components/SuperAdminLogin";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email || !session.user.isAdmin) {
    return <SuperAdminLogin forbiddenEmail={session?.user?.email} />;
  }

  let overview = {
    stats: {
      totalShops: 0,
      activeShops: 0,
      inactiveShops: 0,
      totalProducts: 0,
      totalOrders: 0,
      totalRevenue: 0,
      paidOrders: 0,
      pendingOrders: 0,
      activeTeamBuys: 0,
    },
    apps: [],
    orders: [],
    teamBuys: [],
  };

  try {
    const res = await laravelFetch("/api/admin/overview", {
      auth: {
        email: session.user.email,
        name: session.user.name,
      },
    });
    if (res.ok) {
      overview = await res.json();
    }
  } catch {
    // Fallback to empty state if backend is unreachable
  }

  return (
    <SuperAdminDashboard
      adminEmail={session.user.email}
      initialStats={overview.stats}
      initialApps={overview.apps}
      initialOrders={overview.orders}
      initialTeamBuys={overview.teamBuys}
    />
  );
}
