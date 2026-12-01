import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { laravelFetch } from "@/lib/laravel-api";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const qs = req.nextUrl.searchParams.toString();

  const res = await laravelFetch(`/api/orders${qs ? `?${qs}` : ""}`, {
    auth: {
      email: session?.user?.email,
      name: session?.user?.name,
    },
  });

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const res = await laravelFetch("/api/orders", {
      method: "POST",
      body: JSON.stringify(body),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("Create order error:", err);
    return NextResponse.json(
      { error: "Failed to place order" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Sign in with Google to update orders." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { orderCode, ...patch } = body;
    if (!orderCode) {
      return NextResponse.json(
        { error: "orderCode is required" },
        { status: 400 }
      );
    }

    const res = await laravelFetch(
      `/api/orders/${encodeURIComponent(orderCode)}`,
      {
        method: "PATCH",
        auth: {
          email: session.user.email,
          name: session.user.name,
        },
        body: JSON.stringify(patch),
      }
    );

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("Order patch error:", err);
    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 500 }
    );
  }
}
