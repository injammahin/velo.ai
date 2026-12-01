"use client";

import React from "react";
import { signIn, signOut } from "next-auth/react";
import { ShieldAlert, Lock, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { GoogleIcon } from "@/components/ui/google-icon";

export default function AdminAuthGate({
  mode,
  shopTitle,
  slug,
  userEmail,
}: {
  mode: "signin" | "forbidden";
  shopTitle: string;
  slug: string;
  userEmail?: string;
}) {
  return (
    <div className="min-h-[100dvh] flex items-end sm:items-center justify-center p-3 sm:p-4 pb-safe">
      <Card className="w-full max-w-md p-6 sm:p-8 text-center space-y-4 rounded-[32px] bg-white/75 animate-rise-in">
        <div className="w-14 h-14 rounded-[20px] brand-hero text-white flex items-center justify-center mx-auto">
          {mode === "signin" ? (
            <Lock className="w-6 h-6" />
          ) : (
            <ShieldAlert className="w-6 h-6" />
          )}
        </div>

        <h1 className="text-[22px] font-bold tracking-tight text-slate-900">
          {mode === "signin"
            ? "Sign in to Manage Shop"
            : "Shop Owner Access Only"}
        </h1>

        <p className="text-[14px] text-slate-500 leading-relaxed">
          {mode === "signin" ? (
            <>
              Sign in with the Google account that created{" "}
              <strong className="text-slate-900">{shopTitle}</strong> to manage
              products, prices, and customer orders.
            </>
          ) : (
            <>
              You are signed in as{" "}
              <strong className="text-slate-900">{userEmail}</strong>, which is
              not the owner of{" "}
              <strong className="text-slate-900">{shopTitle}</strong>.
            </>
          )}
        </p>

        <div className="space-y-2.5 pt-2">
          {mode === "signin" ? (
            <Button
              variant="outline"
              size="lg"
              className="w-full bg-white"
              onClick={() => signIn("google")}
            >
              <GoogleIcon className="w-5 h-5" />
              Continue with Google
            </Button>
          ) : (
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => signOut({ callbackUrl: `/m/${slug}/admin` })}
            >
              Switch Google Account
            </Button>
          )}

          <Button variant="ghost" size="sm" className="w-full" asChild>
            <a href={`/m/${slug}`}>
              <ArrowLeft className="w-4 h-4" /> Back to Customer Storefront
            </a>
          </Button>
        </div>
      </Card>
    </div>
  );
}
