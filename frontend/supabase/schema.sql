-- BanglaOS Multi-Tenant Mini-App & Social Commerce Schema (PostgreSQL / Supabase)
-- Run this in your Supabase SQL Editor when scaling from local JSON storage to cloud Postgres

create extension if not exists "uuid-ossp";

-- 1. Unified Users (Prosumer Identity: Buyer + Seller + Delivery Asset)
create table if not exists public.users (
  id uuid primary key default uuid_generate_v4(),
  phone text unique not null,
  full_name text,
  wallet_balance numeric(12, 2) default 0.00,
  is_verified_commuter boolean default false,
  trust_score int default 100,
  created_at timestamptz default now()
);

-- 2. AI-Compiled Mini-Apps (Server-Driven UI Blueprints)
create table if not exists public.mini_apps (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid references public.users(id) on delete set null,
  slug text unique not null,
  title text not null,
  tagline text,
  category text default 'retail',
  location text default 'Dhaka, Bangladesh',
  bkash_number text,
  whatsapp_number text,
  theme_preset text default 'minimal_warm',
  primary_color text default '#e11d48',
  layout_mode text default 'grid',
  json_config jsonb not null,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. Catalog Items & Group-Buy Rules
create table if not exists public.catalog_items (
  id uuid primary key default uuid_generate_v4(),
  mini_app_id uuid references public.mini_apps(id) on delete cascade,
  name text not null,
  description text,
  price numeric(10, 2) not null,
  group_price numeric(10, 2),
  min_group_size int default 3,
  stock int default 50,
  badge text,
  created_at timestamptz default now()
);

-- 4. Pinduoduo-Style Team-Buy Sessions
create table if not exists public.team_buys (
  id uuid primary key default uuid_generate_v4(),
  mini_app_id uuid references public.mini_apps(id) on delete cascade,
  item_id text not null,
  creator_name text not null,
  creator_phone text not null,
  target_size int default 3,
  members jsonb default '[]'::jsonb,
  status text default 'open', -- open | unlocked | expired
  expires_at timestamptz not null,
  created_at timestamptz default now()
);

-- 5. Orders & One-Time Payment Sessions
create table if not exists public.orders (
  id uuid primary key default uuid_generate_v4(),
  order_code text unique not null,
  mini_app_id uuid references public.mini_apps(id) on delete cascade,
  buyer_name text not null,
  buyer_phone text not null,
  delivery_address text not null,
  items jsonb not null,
  subtotal numeric(10, 2) not null,
  discount numeric(10, 2) default 0,
  total_amount numeric(10, 2) not null,
  payment_method text default 'bkash',
  bkash_trx_id text,
  payment_status text default 'pending_verification', -- pending_verification | paid | cod
  courier_provider text,
  courier_tracking_id text,
  order_status text default 'new', -- new | confirmed | dispatched | delivered | cancelled
  team_buy_id uuid references public.team_buys(id) on delete set null,
  created_at timestamptz default now()
);

create index if not exists idx_mini_apps_slug on public.mini_apps(slug);
create index if not exists idx_orders_mini_app on public.orders(mini_app_id);
create index if not exists idx_team_buys_mini_app on public.team_buys(mini_app_id);
