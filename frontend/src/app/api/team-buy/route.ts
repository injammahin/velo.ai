import { NextRequest, NextResponse } from "next/server";
import { laravelFetch } from "@/lib/laravel-api";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const res = await laravelFetch("/api/team-buy", {
      method: "POST",
      body: JSON.stringify(body),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("Team buy error:", err);
    return NextResponse.json(
      { error: "Failed to process team buy" },
      { status: 500 }
    );
  }
}
