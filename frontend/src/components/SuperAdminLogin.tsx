"use client";

import React, { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Lock, Mail, ShieldCheck, ArrowLeft, Sparkles } from "lucide-react";
import VeloLogo from "@/components/VeloLogo";

export default function SuperAdminLogin({
  forbiddenEmail,
}: {
  forbiddenEmail?: string | null;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await signIn("admin-credentials", {
      email: email.trim(),
      password,
      redirect: false,
    });

    setLoading(false);

    if (res?.error || !res?.ok) {
      setError("Invalid admin credentials. Please check your email and password.");
      return;
    }

    router.refresh();
  };

  return (
    <div className="min-h-[100dvh] text-slate-900 flex flex-col items-center justify-center p-4 relative overflow-hidden">

      <div className="w-full max-w-md relative z-10">
        <a
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-900 mb-6 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Velo
        </a>

        <div className="soft-card rounded-[32px] p-6 sm:p-8 animate-rise-in">
          <div className="flex items-center gap-3 mb-6">
            <VeloLogo size={44} showText={false} />
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                  Velo Control
                </h1>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-100">
                  <Sparkles className="w-2.5 h-2.5" />
                  Admin
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Super Admin Console &bull; MySQL Live
              </p>
            </div>
          </div>

          {forbiddenEmail && (
            <div className="mb-4 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700">
              Signed in as <span className="font-semibold">{forbiddenEmail}</span>, which does not have Super Admin access. Sign in with your admin account below.
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="w-full bg-white border border-brand-100 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10 rounded-full pl-11 pr-5 h-12 text-[16px] sm:text-sm text-slate-900 placeholder:text-slate-500 outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white border border-brand-100 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10 rounded-full pl-11 pr-5 h-12 text-[16px] sm:text-sm text-slate-900 placeholder:text-slate-500 outline-none transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="pressable w-full h-12 px-4 rounded-full royal-gradient text-white hover:brightness-110 font-semibold text-sm disabled:opacity-60 transition-all cursor-pointer"
            >
              {loading ? "Authenticating..." : "Sign In to Admin Panel"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
