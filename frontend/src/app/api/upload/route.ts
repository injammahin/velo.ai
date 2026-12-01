import { NextRequest, NextResponse } from "next/server";
import { laravelFetch } from "@/lib/laravel-api";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const res = await laravelFetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: "Could not upload image. Please try again." },
      { status: 500 }
    );
  }
}
