import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { laravelFetch } from "@/lib/laravel-api";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ orderCode: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email || !session.user.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { orderCode } = await context.params;
  const body = await req.json();

  const res = await laravelFetch(
    `/api/admin/orders/${encodeURIComponent(orderCode)}`,
    {
      method: "PATCH",
      auth: {
        email: session.user.email,
        name: session.user.name,
      },
      body: JSON.stringify(body),
    }
  );

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ orderCode: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email || !session.user.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { orderCode } = await context.params;
  const res = await laravelFetch(
    `/api/admin/orders/${encodeURIComponent(orderCode)}`,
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
