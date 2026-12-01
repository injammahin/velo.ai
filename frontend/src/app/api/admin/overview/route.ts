import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { laravelFetch } from "@/lib/laravel-api";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email || !session.user.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const res = await laravelFetch("/api/admin/overview", {
    auth: {
      email: session.user.email,
      name: session.user.name,
    },
  });

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
