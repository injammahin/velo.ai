# BanglaOS — Phase 1 MVP (AI-Native Mini-App & Social Commerce Engine)

A multi-tenant, Server-Driven UI (SDUI) Mini-App platform built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, and **Google Gemini API**.

## What Is Included in Phase 1
1. **Voice & Text AI Mini-App Compiler (`/`)**: Merchants speak or type one sentence in Bengali, Banglish, or English (e.g., *"I sell cake online in Uttara with bKash payment"*). The compiler generates a structured JSON blueprint and publishes a permanent live Mini-App URL (`/m/[slug]`) in seconds.
2. **Zero-Install PWA Storefront (`/m/[slug]`)**: Dynamic multi-tenant renderer with per-merchant Web App Manifest (`manifest.ts`), printable Counter QR Standee modal, bKash TrxID verification, and Cash on Delivery checkout.
3. **Pinduoduo-Style Social Group Buying (`/api/team-buy`)**: Buyers can start a Team-Buy deal and share the invite link (`?team=xyz`) to unlock 20% group discounts when friends join.
4. **Merchant Control & Instant Design Switcher (`/m/[slug]/admin`)**: Sellers can swap visual themes, brand colors, and catalog layouts (`grid` vs `list`) with zero code changes, add products live, verify bKash TrxIDs, and book 1-tap courier dispatches.
5. **Zero-Config Local Persistence + Supabase SQL Schema**: Works immediately out-of-the-box using local JSON storage (`data/banglaos-db.json`) with a production PostgreSQL schema ready in `supabase/schema.sql`.

## Quick Start (Local Development)

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (optional for local fallback mode)
cp .env.example .env.local
# Add your free GEMINI_API_KEY from https://aistudio.google.com

# 3. Run the development server
npm run dev
```

Open `http://localhost:3001` in your browser.
