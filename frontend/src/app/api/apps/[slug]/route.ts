import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { laravelFetch } from "@/lib/laravel-api";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const session = await getServerSession(authOptions);

  const res = await laravelFetch(`/api/apps/${encodeURIComponent(slug)}`, {
    auth: {
      email: session?.user?.email,
      name: session?.user?.name,
    },
  });

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json(
      { error: "Sign in with Google to update this shop." },
      { status: 401 }
    );
  }

  const patch = await req.json();
  const res = await laravelFetch(`/api/apps/${encodeURIComponent(slug)}`, {
    method: "PATCH",
    auth: {
      email: session.user.email,
      name: session.user.name,
    },
    body: JSON.stringify(patch),
  });

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json(
      { error: "Sign in with Google to delete this shop." },
      { status: 401 }
    );
  }

  const res = await laravelFetch(`/api/apps/${encodeURIComponent(slug)}`, {
    method: "DELETE",
    auth: {
      email: session.user.email,
      name: session.user.name,
    },
  });

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
