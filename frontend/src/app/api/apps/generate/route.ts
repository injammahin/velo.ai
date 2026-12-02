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

    const t0 = Date.now();
    const compiled = await compilePromptToMiniApp(prompt, bkashNumber);
    const aiMs = Date.now() - t0;

    let res: Response;
    try {
      res = await laravelFetch("/api/apps", {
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
    } catch (err) {
      console.error("[generate] Cannot reach Laravel API:", err);
      return NextResponse.json(
        {
          error: "Shop service is not reachable. Please try again in a moment.",
          stage: "backend-unreachable",
        },
        { status: 502 }
      );
    }

    const raw = await res.text();
    let data: Record<string, unknown> | null = null;
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }

    if (!res.ok || !data) {
      // Log the real backend reason on the server; show a clean message to users.
      console.error(
        `[generate] Laravel /api/apps returned ${res.status}:`,
        raw.slice(0, 1500)
      );
      const backendMsg =
        (data && (String(data.error || data.message || "") || null)) || null;
      return NextResponse.json(
        {
          error:
            res.status === 422 && backendMsg
              ? backendMsg
              : "We couldn't save your shop. Please try again.",
          stage: "backend-save",
          backendStatus: res.status,
          // Only expose backend details outside production
          ...(process.env.NODE_ENV !== "production" && { detail: backendMsg || raw.slice(0, 300) }),
        },
        { status: res.status >= 400 ? res.status : 500 }
      );
    }

    console.info(`[generate] shop "${compiled.title}" built (AI ${aiMs}ms, total ${Date.now() - t0}ms)`);
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    console.error("[generate] Unexpected error:", error);
    return NextResponse.json(
      { error: "Failed to compile Mini-App" },
      { status: 500 }
    );
  }
}
