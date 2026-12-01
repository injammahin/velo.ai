import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { laravelFetch } from "@/lib/laravel-api";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ teamUid: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email || !session.user.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { teamUid } = await context.params;
  const res = await laravelFetch(
    `/api/admin/team-buys/${encodeURIComponent(teamUid)}`,
    {
      method: "DELETE",
      auth: {
        email: session.user.email,
        name: session.user.name,
      },
    }
  );

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
