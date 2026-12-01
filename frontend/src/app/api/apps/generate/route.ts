import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { compilePromptToMiniApp } from "@/lib/ai-compiler";
import { fetchAllAppsFromLaravel, laravelFetch } from "@/lib/laravel-api";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") || undefined;
  const category = req.nextUrl.searchParams.get("category") || undefined;
  const owner = req.nextUrl.searchParams.get("owner") || undefined;
  const apps = await fetchAllAppsFromLaravel({ q, category, owner });
  return NextResponse.json({ apps });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Please sign in with Google to create your shop." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const prompt = String(body.prompt || "").trim();
    const bkashNumber = String(body.bkashNumber || "").trim();

    if (!prompt) {
      return NextResponse.json(
        { error: "Please describe your business in Bengali, Banglish, or English." },
        { status: 400 }
      );
    }

    const compiled = await compilePromptToMiniApp(prompt, bkashNumber);
    const res = await laravelFetch("/api/apps", {
      method: "POST",
      auth: {
        email: session.user.email,
        name: session.user.name,
      },
      body: JSON.stringify({
        ...compiled,
        themeColor: compiled.primaryColor,
        promptSource: prompt,
        ownerName: session.user.name || undefined,
      }),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("Error generating Mini-App:", error);
    return NextResponse.json(
      { error: "Failed to compile Mini-App" },
      { status: 500 }
    );
  }
}
