import { NextResponse } from "next/server";
import { laravelFetch } from "@/lib/laravel-api";

export async function GET() {
  try {
    const res = await laravelFetch("/api/health");
    const backend = await res.json();
    return NextResponse.json(
      {
        status: "ok",
        app: "Velo",
        backend,
        timestamp: new Date().toISOString(),
      },
      { status: res.ok ? 200 : 502 }
    );
  } catch {
    return NextResponse.json(
      {
        status: "degraded",
        app: "Velo",
        backend: { status: "unreachable" },
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
