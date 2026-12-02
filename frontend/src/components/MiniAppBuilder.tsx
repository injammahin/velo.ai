"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn, signOut, useSession } from "next-auth/react";
import {
  Mic,
  MicOff,
  ArrowRight,
  Search,
  MapPin,
  Store,
  Sparkles,
  Settings,
  LogOut,
  Lock,
  X,
  ArrowUp,
} from "lucide-react";
import VeloLogo from "@/components/VeloLogo";
import TypingHeadline from "@/components/TypingHeadline";
import { useVoiceInput } from "@/lib/use-voice-input";
import VoiceOrb from "@/components/VoiceOrb";
import { MiniAppConfig } from "@/types/miniapp";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GoogleIcon } from "@/components/ui/google-icon";

const BUILD_STEPS = [
  "Understanding your shop…",
  "Creating your products…",
  "Setting prices & squad deals…",
  "Publishing your store…",
];

const TEMPLATES = [
  {
    label: "🎂 Uttara Bakery",
    prompt:
      "I sell fresh homemade chocolate & red velvet cakes in Uttara, Dhaka with bKash payment and group discounts.",
  },
  {
    label: "👗 Jamdani Boutique",
    prompt:
      "Ami Dhanmondi theke handloom Jamdani sharee ar Eid Panjabi bikri kori. bKash payment ar home delivery ache.",
  },
  {
    label: "⌚ Mirpur Gadget Shop",
    prompt:
      "Mirpur Gadget Hub — Original AMOLED smartwatches, wireless earbuds & fast chargers with cash on delivery.",
  },
];

export default function MiniAppBuilder({
  initialApps,
  view = "home",
}: {
  initialApps: MiniAppConfig[];
  /** "home" = AI shop builder only, "shops" = live shop directory only */
  view?: "home" | "shops";
}) {
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();
  const userEmail = session?.user?.email?.toLowerCase();
  const [prompt, setPrompt] = useState("");
    const [loading, setLoading] = useState(false);
  const [buildStep, setBuildStep] = useState(0);

  // Walk through friendly progress steps while the AI builds the shop.
  useEffect(() => {
    if (!loading) {
      setBuildStep(0);
      return;
    }
    const t = setInterval(() => setBuildStep((n) => n + 1), 1600);
    return () => clearInterval(t);
  }, [loading]);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = useMemo(() => {
    const unique = Array.from(new Set(initialApps.map((a) => a.category)));
    return ["All", ...unique];
  }, [initialApps]);

  const filteredApps = useMemo(() => {
    return initialApps.filter((app) => {
      const matchesCategory =
        selectedCategory === "All" || app.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        app.title.toLowerCase().includes(q) ||
        app.location.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [initialApps, searchQuery, selectedCategory]);

  // Voice → text (built-in recognition on Chrome, recorder + AI transcription on iPhone/Safari)
  const voice = useVoiceInput((text) => {
    setPrompt((prev) => (prev ? `${prev} ${text}` : text));
    setError("");
  });
  // Keep the slim composer sized to its text (typing, templates, voice, clear).
  useEffect(() => {
    const el = document.getElementById("ai-shop-prompt") as HTMLTextAreaElement | null;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [prompt]);
  const listening = voice.status === "listening";
  const transcribing = voice.status === "transcribing";
  const handleVoiceInput = voice.toggle;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userEmail) {
      signIn("google");
      return;
    }
    if (!prompt.trim()) {
      setError("Please write or speak what you sell first!");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/apps/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to build Mini-App");

      router.push(`/m/${data.app.slug}?created=1`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to build Mini-App";
      setError(msg);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-40 glass-strong hairline-b pt-safe">
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <a href="/" className="flex items-center gap-2.5 min-w-0">
            <VeloLogo size={40} listening={listening} textClassName="text-[22px]" />
          </a>

          <nav className="hidden sm:flex items-center gap-8 absolute left-1/2 -translate-x-1/2 h-full">
            {[
              { href: "/", label: "Home", active: view === "home" },
              { href: "/shops", label: "Shops", active: view === "shops" },
            ].map((l) => (
              <a
                key={l.href}
                href={l.href}
                aria-current={l.active ? "page" : undefined}
                className={`relative h-full inline-flex items-center text-[15px] transition-colors focus-visible:outline-none focus-visible:text-slate-900 ${
                  l.active ? "text-slate-900 font-semibold" : "text-slate-500 font-medium hover:text-slate-900"
                }`}
              >
                {l.label}
                {l.active && <span className="absolute left-0 right-0 bottom-3 h-[2px] rounded-full bg-brand-600" />}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href="/api/health"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden lg:inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-500/10 border border-emerald-600/15 px-3 h-9 rounded-full"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              All systems online
            </a>
            <a
              href={view === "shops" ? "/" : "/shops"}
              aria-label={view === "shops" ? "Home" : "Live shops"}
              className="sm:hidden pressable inline-flex items-center justify-center gap-1.5 h-10 w-10 rounded-full bg-slate-900/[0.05] hover:bg-slate-900/10 text-slate-700 text-[13px] font-medium"
            >
              <Store className="w-[18px] h-[18px]" />
              <span className="hidden sm:inline">Shops</span>
              <span className="hidden sm:inline text-slate-400">{initialApps.length}</span>
            </a>
            {userEmail ? (
              <button
                type="button"
                onClick={() => signOut()}
                title={`Sign out (${session?.user?.name || userEmail})`}
                aria-label="Sign out"
                className="pressable inline-flex items-center justify-center gap-2 h-10 pl-1 pr-1 sm:pr-3.5 rounded-full bg-slate-900/[0.05] hover:bg-slate-900/10 text-slate-700 text-[13px] font-medium"
              >
                <span className="w-8 h-8 rounded-full bg-brand-600 text-white text-xs font-semibold flex items-center justify-center">
                  {(session?.user?.name || userEmail).charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline">Sign out</span>
                <LogOut className="hidden sm:block w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={authStatus === "loading"}
                onClick={() => signIn("google")}
                aria-label="Continue with Google"
                className="pressable inline-flex items-center justify-center gap-2 h-10 w-10 sm:w-auto sm:px-4 rounded-full bg-white border border-slate-900/10 hover:bg-slate-50 text-slate-800 text-[13px] font-semibold disabled:opacity-50"
              >
                <GoogleIcon className="w-[18px] h-[18px]" />
                <span className="hidden sm:inline">Continue with Google</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* AI hero: title → orb (tap to speak) */}
      {view === "home" && (
      <section id="studio" className="px-5 sm:px-6 pt-10 sm:pt-14 text-center">
        <div className="max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 border border-white px-3 py-1 text-[12px] font-medium text-brand-700">
            <Sparkles className="w-3.5 h-3.5" /> Velo AI · Shop builder
          </span>
          <TypingHeadline className="mt-5 text-[38px] sm:text-6xl font-bold leading-[1.05] tracking-[-0.03em] text-slate-900" />
          <p className="mt-4 text-[15px] sm:text-lg text-slate-500 leading-relaxed max-w-md mx-auto">
            Tell Velo what you sell — in Bangla, Banglish or English. Your shop,
            bKash checkout and QR go live in seconds.
          </p>
        </div>

        {/* Orb */}
        <div className="mt-9 sm:mt-12 flex flex-col items-center">
          <VoiceOrb
            listening={listening}
            busy={transcribing}
            levelRef={voice.levelRef}
            onClick={handleVoiceInput}
          />
          <p className="mt-7 sm:mt-10 text-[13px] font-medium text-slate-600">
            {transcribing
              ? "Understanding your voice…"
              : listening
              ? "Listening… tap again to stop"
              : "Tap to speak in Bangla"}
          </p>
          {voice.error ? (
            <p role="alert" className="mt-2 max-w-xs text-[12px] text-rose-600 leading-snug">
              {voice.error}
            </p>
          ) : (
            <p className="text-[12px] text-slate-400 mt-1">or type below</p>
          )}
        </div>
      </section>
      )}

      {/* Main Content: prompt box + Live Shops Directory */}
      <div className={`max-w-6xl w-full mx-auto px-4 sm:px-6 pb-16 space-y-12 relative ${view === "home" ? "mt-8" : "mt-6 space-y-10"}`}>
        {view === "home" && (
        <div className="max-w-2xl mx-auto">
          <form onSubmit={handleGenerate} className="space-y-3">
            {/* Prompt composer — slim, auto-growing, AI-chat style */}
            <div className="soft-card !rounded-[30px] flex items-end gap-1.5 p-1.5 pl-4 focus-within:ring-4 focus-within:ring-brand-500/10 transition">
              <Sparkles className="w-[18px] h-[18px] text-brand-600 shrink-0 mb-[15px]" aria-hidden />
              <label htmlFor="ai-shop-prompt" className="sr-only">
                What do you sell?
              </label>
              <textarea
                id="ai-shop-prompt"
                rows={1}
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  if (error) setError("");
                  const el = e.currentTarget;
                  el.style.height = "auto";
                  el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
                }}
                onKeyDown={(e) => {
                  // Enter submits, Shift+Enter makes a new line (desktop)
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder="Describe your shop… e.g. Uttara-te homemade cake bikri kori"
                className="flex-1 min-w-0 resize-none bg-transparent py-[13px] text-[16px] sm:text-[15px] leading-[22px] max-h-[132px] text-slate-900 placeholder:text-slate-400 outline-none no-scrollbar"
              />
              {prompt && (
                <button
                  type="button"
                  aria-label="Clear text"
                  onClick={() => {
                    setPrompt("");
                    setError("");
                    const el = document.getElementById("ai-shop-prompt") as HTMLTextAreaElement | null;
                    if (el) {
                      el.style.height = "auto";
                      el.focus();
                    }
                  }}
                  className="pressable shrink-0 w-9 h-9 mb-[5px] rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-900/[0.05] flex items-center justify-center animate-fade-in"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                aria-label={listening ? "Stop listening" : "Speak instead"}
                onClick={handleVoiceInput}
                className={`pressable shrink-0 w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                  listening
                    ? "bg-brand-600 text-white"
                    : "bg-slate-900/[0.05] text-slate-600 hover:bg-slate-900/10"
                }`}
              >
                {listening ? <MicOff className="w-[18px] h-[18px]" /> : <Mic className="w-[18px] h-[18px]" />}
              </button>
              <button
                type="submit"
                aria-label="Generate my shop"
                disabled={loading || !prompt.trim()}
                className="pressable shrink-0 w-11 h-11 rounded-full royal-gradient text-white flex items-center justify-center disabled:opacity-35"
              >
                {loading ? (
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : (
                  <ArrowUp className="w-[18px] h-[18px]" />
                )}
              </button>
            </div>

            {/* Quick templates */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap sm:justify-center">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => {
                    setPrompt(tpl.prompt);
                    setError("");
                  }}
                  className={`pressable shrink-0 text-[12px] font-medium px-3.5 h-8 rounded-full border ${
                    prompt === tpl.prompt
                      ? "bg-brand-600 text-white border-brand-600"
                      : "bg-white/70 text-slate-700 border-white hover:bg-white"
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            {/* Status line: progress while building, errors, sign-in hint */}
            {loading ? (
              <p className="flex items-center justify-center gap-2 text-[13px] font-medium text-brand-700 animate-fade-in" aria-live="polite">
                <span className="w-3.5 h-3.5 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                {BUILD_STEPS[Math.min(buildStep, BUILD_STEPS.length - 1)]}
              </p>
            ) : error ? (
              <p role="alert" className="text-center text-[13px] font-medium text-rose-600">
                {error}
              </p>
            ) : !userEmail ? (
              <p className="flex items-center justify-center gap-1.5 text-[12px] text-slate-500">
                <GoogleIcon className="w-3.5 h-3.5" />
                You&apos;ll sign in with Google when you tap <ArrowUp className="w-3.5 h-3.5 inline" /> — only you can manage your shop
              </p>
            ) : null}
          </form>
        </div>
        )}

        {view === "shops" && (
        <>
        <div className="pt-2">
          <h1 className="text-[30px] sm:text-[40px] font-bold tracking-tight text-slate-900">Live shops</h1>
          <p className="text-[14px] text-slate-500 mt-1">
            Every shop here was built with Velo AI in seconds — open one to browse and order.
          </p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Featured Live Shops Quick Access */}
          <div className="lg:col-span-12 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-[17px] font-semibold tracking-tight text-slate-900">
                Featured shops
              </h2>
              <span className="text-xs font-medium text-slate-500">
                {initialApps.length} Active
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {initialApps.slice(0, 3).map((app) => (
              <Card
                key={app.slug}
                className="p-4 hover:bg-white/85 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 font-bold text-base flex items-center justify-center shrink-0">
                    {app.title.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-bold text-slate-900 text-sm truncate">
                        {app.title}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-brand-600">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Live
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {app.location}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 mt-1">
                      {app.items.length} Products • bKash Ready
                    </p>
                  </div>
                </div>

                <div
                  className={`grid gap-2 mt-3 pt-3 hairline-t ${
                    userEmail && app.ownerEmail?.toLowerCase() === userEmail
                      ? "grid-cols-2"
                      : "grid-cols-1"
                  }`}
                >
                  <Button size="sm" asChild>
                    <a href={`/m/${app.slug}`}>Open Customer App</a>
                  </Button>
                  {userEmail && app.ownerEmail?.toLowerCase() === userEmail && (
                    <Button variant="secondary" size="sm" asChild>
                      <a href={`/m/${app.slug}/admin`}>Manage Shop</a>
                    </Button>
                  )}
                </div>
              </Card>
            ))}
            </div>
          </div>
        </div>

        {/* Full Directory */}
        <section id="directory" className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-[24px] sm:text-[28px] font-bold tracking-tight text-slate-900">
                All live shops
              </h2>
              <p className="text-[13px] text-slate-500 mt-1">
                Browse instant storefronts running with bKash, Group Deals & Steadfast Courier.
              </p>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search shops, areas, categories..."
                className="pl-10 h-12"
              />
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`pressable shrink-0 px-4 h-9 rounded-full text-[13px] font-medium capitalize border ${
                  selectedCategory === cat
                    ? "bg-brand-600 text-white border-brand-600"
                    : "bg-white/70 border-slate-900/10 text-slate-600 hover:bg-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredApps.map((app) => {
              const lowestGroupPrice = app.items.length
                ? Math.min(...app.items.map((i) => i.groupPrice))
                : 0;
              return (
                <Card
                  key={app.slug}
                  className="overflow-hidden flex flex-col justify-between hover:bg-white/85 transition-colors"
                >
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <Badge variant="secondary">{app.category}</Badge>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 truncate">
                        <MapPin className="w-3 h-3 shrink-0" />
                        {app.location}
                      </span>
                    </div>
                    <h3 className="font-semibold text-[17px] tracking-tight text-slate-900 mb-1 line-clamp-1">
                      {app.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 mb-4">
                      {app.tagline}
                    </p>
                    <div className="flex items-center justify-between text-xs bg-slate-900/[0.035] rounded-2xl px-3.5 py-2.5">
                      <span className="text-slate-600 font-semibold">
                        {app.items.length} products
                      </span>
                      {lowestGroupPrice > 0 && (
                        <span className="font-semibold text-slate-900">
                          From ৳{lowestGroupPrice}
                        </span>
                      )}
                    </div>
                  </CardContent>

                  <div
                    className={`px-5 pb-5 grid gap-2 ${
                      userEmail && app.ownerEmail?.toLowerCase() === userEmail
                        ? "grid-cols-2"
                        : "grid-cols-1"
                    }`}
                  >
                    <Button size="sm" asChild>
                      <a href={`/m/${app.slug}`}>Customer App</a>
                    </Button>
                    {userEmail && app.ownerEmail?.toLowerCase() === userEmail && (
                      <Button variant="outline" size="sm" asChild>
                        <a href={`/m/${app.slug}/admin`}>
                          <Settings className="w-3.5 h-3.5" /> Manage
                        </a>
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
        </>
        )}
      </div>
    </div>
  );
}
