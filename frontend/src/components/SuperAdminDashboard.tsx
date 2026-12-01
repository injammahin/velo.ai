"use client";

import React, { useEffect, useMemo, useState } from "react";
import { signOut } from "next-auth/react";
import {
  Activity,
  CheckCircle2,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Package,
  Pencil,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  Users,
  X,
} from "lucide-react";
import VeloLogo from "@/components/VeloLogo";
import { MiniAppConfig, OrderRecord, TeamBuySession } from "@/types/miniapp";

export interface AdminAppRecord extends MiniAppConfig {
  titleBn?: string;
  groupBuyEnabled?: boolean;
  isActive?: boolean;
  ordersCount?: number;
  totalRevenue?: number;
}

export interface AdminOrderRecord extends OrderRecord {
  courierProvider?: string | null;
}

export interface AdminStats {
  totalShops: number;
  activeShops: number;
  inactiveShops: number;
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  paidOrders: number;
  pendingOrders: number;
  activeTeamBuys: number;
}

type AdminTab = "overview" | "shops" | "orders" | "teambuys";

export default function SuperAdminDashboard({
  adminEmail,
  initialStats,
  initialApps,
  initialOrders,
  initialTeamBuys,
}: {
  adminEmail: string;
  initialStats: AdminStats;
  initialApps: AdminAppRecord[];
  initialOrders: AdminOrderRecord[];
  initialTeamBuys: TeamBuySession[];
}) {
  const [tab, setTab] = useState<AdminTab>("overview");
  const [dark, setDark] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("bos-admin-theme-v2");
    if (savedTheme) setDark(savedTheme === "dark");
    setCollapsed(localStorage.getItem("bos-admin-collapsed") === "1");
  }, []);

  useEffect(() => {
    localStorage.setItem("bos-admin-theme-v2", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    localStorage.setItem("bos-admin-collapsed", collapsed ? "1" : "0");
  }, [collapsed]);
  const [stats, setStats] = useState<AdminStats>(initialStats);
  const [apps, setApps] = useState<AdminAppRecord[]>(initialApps);
  const [orders, setOrders] = useState<AdminOrderRecord[]>(initialOrders);
  const [teamBuys, setTeamBuys] = useState<TeamBuySession[]>(initialTeamBuys);

  const [search, setSearch] = useState("");
  const [shopFilter, setShopFilter] = useState<"all" | "active" | "inactive">("all");
  const [orderFilter, setOrderFilter] = useState<string>("all");
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState("");

  const [editingShop, setEditingShop] = useState<AdminAppRecord | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editTitleBn, setEditTitleBn] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editBkash, setEditBkash] = useState("");
  const [editGroupBuy, setEditGroupBuy] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const refreshAll = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setApps(data.apps);
        setOrders(data.orders);
        setTeamBuys(data.teamBuys);
        showToast("Synced live with MySQL");
      }
    } finally {
      setRefreshing(false);
    }
  };

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((a) => {
      const active = a.isActive !== false;
      if (shopFilter === "active" && !active) return false;
      if (shopFilter === "inactive" && active) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q) ||
        (a.ownerEmail || "").toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [apps, search, shopFilter]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== "all" && o.orderStatus !== orderFilter) return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q) ||
        o.buyerPhone.toLowerCase().includes(q) ||
        o.slug.toLowerCase().includes(q)
      );
    });
  }, [orders, search, orderFilter]);

  const toggleShopActive = async (app: AdminAppRecord) => {
    const nextActive = app.isActive === false;
    setBusyId(app.slug);
    const res = await fetch(`/api/admin/apps/${encodeURIComponent(app.slug)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: nextActive }),
    });
    setBusyId(null);
    if (res.ok) {
      setApps((prev) =>
        prev.map((x) => (x.slug === app.slug ? { ...x, isActive: nextActive } : x))
      );
      setStats((s) => ({
        ...s,
        activeShops: s.activeShops + (nextActive ? 1 : -1),
        inactiveShops: s.inactiveShops + (nextActive ? -1 : 1),
      }));
      showToast(
        nextActive
          ? `${app.title} activated!`
          : `${app.title} deactivated.`
      );
    }
  };

  const openEditModal = (app: AdminAppRecord) => {
    setEditingShop(app);
    setEditTitle(app.title);
    setEditTitleBn(app.titleBn || "");
    setEditCategory(app.category);
    setEditBkash(app.bkashNumber);
    setEditGroupBuy(Boolean(app.groupBuyEnabled));
  };

  const saveShopEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingShop) return;
    setSavingEdit(true);
    const res = await fetch(
      `/api/admin/apps/${encodeURIComponent(editingShop.slug)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          titleBn: editTitleBn,
          category: editCategory,
          bkashNumber: editBkash,
          groupBuyEnabled: editGroupBuy,
        }),
      }
    );
    setSavingEdit(false);
    if (res.ok) {
      const data = await res.json();
      setApps((prev) =>
        prev.map((x) =>
          x.slug === editingShop.slug ? { ...x, ...data.app } : x
        )
      );
      setEditingShop(null);
      showToast("Shop updated successfully.");
    }
  };

  const deleteShop = async (slug: string) => {
    setBusyId(slug);
    const res = await fetch(`/api/admin/apps/${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
    setBusyId(null);
    setConfirmDeleteSlug(null);
    if (res.ok) {
      setApps((prev) => prev.filter((x) => x.slug !== slug));
      setOrders((prev) => prev.filter((o) => o.slug !== slug));
      setTeamBuys((prev) => prev.filter((t) => t.slug !== slug));
      showToast("Shop permanently deleted.");
      refreshAll();
    }
  };

  const updateOrder = async (
    orderCode: string,
    patch: Partial<AdminOrderRecord>
  ) => {
    setBusyId(orderCode);
    const res = await fetch(
      `/api/admin/orders/${encodeURIComponent(orderCode)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      }
    );
    setBusyId(null);
    if (res.ok) {
      const data = await res.json();
      setOrders((prev) =>
        prev.map((o) => (o.orderCode === orderCode ? data.order : o))
      );
      showToast(`Order ${orderCode} updated.`);
    }
  };

  const deleteOrder = async (orderCode: string) => {
    setBusyId(orderCode);
    const res = await fetch(
      `/api/admin/orders/${encodeURIComponent(orderCode)}`,
      { method: "DELETE" }
    );
    setBusyId(null);
    if (res.ok) {
      setOrders((prev) => prev.filter((o) => o.orderCode !== orderCode));
      showToast(`Order ${orderCode} deleted.`);
    }
  };

  const deleteTeamBuy = async (id: string) => {
    setBusyId(id);
    const res = await fetch(`/api/admin/team-buys/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setBusyId(null);
    if (res.ok) {
      setTeamBuys((prev) => prev.filter((t) => t.id !== id));
      showToast("Team-Buy deal removed.");
    }
  };

  const navItems = [
    { id: "overview", label: "Overview", count: undefined, icon: LayoutDashboard },
    { id: "shops", label: "Shops", count: apps.length, icon: Store },
    { id: "orders", label: "Orders", count: orders.length, icon: ShoppingBag },
    { id: "teambuys", label: "Team-Buys", count: teamBuys.length, icon: Users },
  ] as const;

  const iconBtn =
    "pressable inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/90 border border-white hover:bg-brand-50 text-slate-600 dark:border-transparent dark:bg-white/[0.06] dark:hover:bg-white/10 dark:text-slate-300 transition";

  return (
    <div className={dark ? "dark" : ""}>
    <div className="admin-bg min-h-[100dvh] text-slate-900 dark:text-slate-100 flex">
      {toast && (
        <div className="fixed top-[calc(env(safe-area-inset-top)+1rem)] left-1/2 -translate-x-1/2 lg:left-auto lg:right-6 lg:translate-x-0 z-[60] animate-rise-in">
          <div className="glass-dark rounded-full pl-3 pr-4 py-2.5 text-white text-[13px] font-medium flex items-center gap-2 whitespace-nowrap">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {toast}
          </div>
        </div>
      )}

      {/* Sidebar (desktop) */}
      <aside
        className={`hidden lg:flex sticky top-0 h-[100dvh] shrink-0 flex-col justify-between p-3 border-r border-slate-900/[0.06] dark:border-white/[0.06] bg-white/60 dark:bg-white/[0.02] backdrop-blur-2xl transition-[width] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] ${
          collapsed ? "w-[76px]" : "w-64"
        }`}
      >
        <div>
          <div className={`flex items-center gap-3 h-14 mb-4 ${collapsed ? "justify-center" : "px-2"}`}>
            <VeloLogo size={40} showText={false} />
            {!collapsed && (
              <div className="min-w-0 animate-fade-in">
                <h1 className="font-bold text-[18px] tracking-tight leading-none text-slate-900 dark:text-white">
                  Vel<span className="text-brand-600 dark:text-brand-200">o</span>
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Super Admin</p>
              </div>
            )}
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as AdminTab)}
                  title={collapsed ? item.label : undefined}
                  className={`pressable w-full flex items-center gap-3 h-11 rounded-2xl text-[13px] font-medium cursor-pointer ${
                    collapsed ? "justify-center px-0" : "px-3.5"
                  } ${
                    active
                      ? "bg-brand-600 text-white"
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-900/[0.05] dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/[0.06]"
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  {!collapsed && (
                    <>
                      <span className="flex-1 text-left">{item.label}</span>
                      {item.count !== undefined && (
                        <span
                          className={`text-[11px] tabular-nums ${
                            active ? "opacity-70" : "text-slate-400 dark:text-slate-500"
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2">
          {!collapsed && (
            <div className="px-3.5 py-3 rounded-2xl bg-slate-900/[0.04] dark:bg-white/[0.04] animate-fade-in">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Signed in as</p>
              <p className="text-[13px] font-medium text-slate-900 dark:text-white truncate mt-0.5">
                {adminEmail}
              </p>
            </div>
          )}
          <div className={`flex gap-1.5 ${collapsed ? "flex-col items-center" : ""}`}>
            <button
              onClick={() => setDark((d) => !d)}
              title={dark ? "Light mode" : "Dark mode"}
              aria-label="Toggle theme"
              className={iconBtn}
            >
              {dark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>
            <a href="/" title="Open site" aria-label="Open site" className={iconBtn}>
              <ExternalLink className="w-[18px] h-[18px]" />
            </a>
            <button
              onClick={() => signOut({ callbackUrl: "/admin" })}
              title="Logout"
              aria-label="Logout"
              className={`${iconBtn} !text-rose-500 ${collapsed ? "" : "ml-auto"}`}
            >
              <LogOut className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-32 lg:pb-10">
        {/* Mobile app bar */}
        <div className="lg:hidden sticky top-0 z-40 glass-strong dark:bg-slate-950/70 hairline-b dark:border-white/[0.06] pt-safe">
          <div className="h-[60px] px-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <VeloLogo size={36} dark={dark} textClassName="text-[19px]" />
              <span className="text-[12px] text-slate-500 dark:text-slate-400 truncate">Admin</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={refreshAll} disabled={refreshing} aria-label="Sync" className={iconBtn}>
                <RefreshCw className={`w-[18px] h-[18px] ${refreshing ? "animate-spin text-brand-600" : ""}`} />
              </button>
              <button onClick={() => setDark((d) => !d)} aria-label="Toggle theme" className={iconBtn}>
                {dark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
              </button>
              <button
                onClick={() => signOut({ callbackUrl: "/admin" })}
                aria-label="Logout"
                className={`${iconBtn} !text-rose-500`}
              >
                <LogOut className="w-[18px] h-[18px]" />
              </button>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setCollapsed((c) => !c)}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label="Toggle sidebar"
              className={`hidden lg:inline-flex ${iconBtn}`}
            >
              {collapsed ? (
                <PanelLeftOpen className="w-[18px] h-[18px]" />
              ) : (
                <PanelLeftClose className="w-[18px] h-[18px]" />
              )}
            </button>
            <div className="min-w-0">
              <h2 className="text-[26px] sm:text-[28px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
                {tab === "overview" && "Command center"}
                {tab === "shops" && "All shops"}
                {tab === "orders" && "Orders"}
                {tab === "teambuys" && "Squad deals"}
              </h2>
              <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
                Live MySQL management · instant cache sync
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search shops, orders, phones…"
                className="w-full h-11 rounded-full pl-10 pr-4 text-[16px] sm:text-sm outline-none transition bg-white border border-brand-100 text-slate-900 placeholder:text-slate-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10 dark:bg-white/[0.04] dark:border-white/[0.08] dark:text-white dark:placeholder:text-slate-500 backdrop-blur-xl"
              />
            </div>
            <button
              onClick={refreshAll}
              disabled={refreshing}
              className="hidden lg:inline-flex pressable items-center gap-2 h-11 px-5 rounded-full bg-brand-600 text-white text-[13px] font-semibold cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              Sync
            </button>
          </div>
        </div>

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                {
                  label: "Total GMV",
                  value: `৳${stats.totalRevenue.toLocaleString()}`,
                  sub: `${stats.paidOrders} paid orders`,
                  icon: Activity,
                  accent: "text-brand-700 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-500/15 border-emerald-500/20 dark:border-emerald-500/30",
                },
                {
                  label: "Total Shops",
                  value: stats.totalShops,
                  sub: `${stats.activeShops} active • ${stats.inactiveShops} off`,
                  icon: Store,
                  accent: "text-blue-600 dark:text-blue-400 bg-blue-500/10 dark:bg-blue-500/15 border-blue-500/20 dark:border-blue-500/30",
                },
                {
                  label: "Total Orders",
                  value: stats.totalOrders,
                  sub: `${stats.pendingOrders} awaiting action`,
                  icon: ShoppingBag,
                  accent: "text-amber-600 dark:text-amber-400 bg-amber-500/10 dark:bg-amber-500/15 border-amber-500/20 dark:border-amber-500/30",
                },
                {
                  label: "Catalog Items",
                  value: stats.totalProducts,
                  sub: "Across all stores",
                  icon: Package,
                  accent: "text-purple-600 dark:text-purple-400 bg-purple-500/10 dark:bg-purple-500/15 border-purple-500/20 dark:border-purple-500/30",
                },
                {
                  label: "Open Team-Buys",
                  value: stats.activeTeamBuys,
                  sub: "Live squad deals",
                  icon: Users,
                  accent: "text-pink-600 dark:text-pink-400 bg-pink-500/10 dark:bg-pink-500/15 border-pink-500/20 dark:border-pink-500/30",
                },
              ].map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <div
                    key={kpi.label}
                    className="bg-white/85 dark:bg-white/[0.04] backdrop-blur-xl border border-white dark:border-white/[0.07] rounded-[24px] p-4 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {kpi.label}
                      </span>
                      <div className={`p-2 rounded-xl border ${kpi.accent}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="text-[26px] font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                      {kpi.value}
                    </div>
                    <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                      {kpi.sub}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Quick Shop Controls */}
              <div className="bg-white/85 dark:bg-white/[0.04] backdrop-blur-xl border border-white dark:border-white/[0.07] rounded-[24px] p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Recent Shops
                  </h3>
                  <button
                    onClick={() => setTab("shops")}
                    className="text-xs font-semibold text-brand-700 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer"
                  >
                    Manage all &rarr;
                  </button>
                </div>
                <div className="space-y-2.5">
                  {apps.slice(0, 6).map((app) => {
                    const active = app.isActive !== false;
                    return (
                      <div
                        key={app.slug}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.03] border border-slate-900/[0.07] dark:border-white/[0.07]"
                      >
                        <div className="min-w-0 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                              {app.title}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                active
                                  ? "bg-emerald-500/10 dark:bg-emerald-500/15 text-brand-700 dark:text-emerald-400"
                                  : "bg-rose-500/10 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400"
                              }`}
                            >
                              {active ? "Active" : "Deactivated"}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                            /{app.slug} &bull; {app.items.length} items &bull;{" "}
                            {app.ordersCount ?? 0} orders
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => toggleShopActive(app)}
                            disabled={busyId === app.slug}
                            title={active ? "Deactivate shop" : "Activate shop"}
                            className={`p-2 rounded-lg border text-xs transition cursor-pointer ${
                              active
                                ? "bg-amber-500/10 border-amber-500/20 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
                                : "bg-emerald-500/10 border-emerald-500/20 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteSlug(app.slug)}
                            title="Delete shop"
                            className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Orders */}
              <div className="bg-white/85 dark:bg-white/[0.04] backdrop-blur-xl border border-white dark:border-white/[0.07] rounded-[24px] p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Latest Platform Orders
                  </h3>
                  <button
                    onClick={() => setTab("orders")}
                    className="text-xs font-semibold text-brand-700 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer"
                  >
                    View all &rarr;
                  </button>
                </div>
                <div className="space-y-2.5">
                  {orders.slice(0, 6).map((ord) => (
                    <div
                      key={ord.orderCode}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.03] border border-slate-900/[0.07] dark:border-white/[0.07]"
                    >
                      <div className="min-w-0 pr-3">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-brand-700 dark:text-emerald-400">
                            {ord.orderCode}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {ord.buyerName} ({ord.buyerPhone})
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                          Shop: {ord.slug} &bull; ৳{ord.totalAmount} &bull;{" "}
                          {ord.orderStatus}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                          ord.paymentStatus === "paid"
                            ? "bg-emerald-500/10 dark:bg-emerald-500/15 text-brand-700 dark:text-emerald-400"
                            : ord.paymentStatus === "cod"
                            ? "bg-blue-500/10 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400"
                            : "bg-amber-500/10 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {ord.paymentStatus}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SHOPS TAB */}
        {tab === "shops" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {(["all", "active", "inactive"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setShopFilter(f)}
                  className={`px-4 h-9 rounded-full text-xs font-semibold capitalize transition cursor-pointer ${
                    shopFilter === f
                      ? "bg-brand-600 text-white"
                      : "bg-white/85 dark:bg-white/[0.04] backdrop-blur-xl text-slate-500 dark:text-slate-400 border border-white dark:border-white/[0.07] hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredApps.map((app) => {
                const active = app.isActive !== false;
                return (
                  <div
                    key={app.slug}
                    className={`bg-white/85 dark:bg-white/[0.04] backdrop-blur-xl border rounded-[24px] p-5 flex flex-col justify-between transition ${
                      active
                        ? "border-slate-900/[0.07] dark:border-white/[0.07]"
                        : "border-rose-500/20 dark:border-rose-500/30 opacity-80"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="min-w-0">
                          <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                            {app.title}
                          </h3>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            /m/{app.slug}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                            active
                              ? "bg-emerald-500/10 dark:bg-emerald-500/15 text-brand-700 dark:text-emerald-400 border border-emerald-500/20 dark:border-emerald-500/30"
                              : "bg-rose-500/10 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/20 dark:border-rose-500/30"
                          }`}
                        >
                          {active ? "Active" : "Deactivated"}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">
                        {app.tagline}
                      </p>

                      <div className="grid grid-cols-3 gap-2 text-center bg-slate-900/[0.03] dark:bg-white/[0.03] border border-slate-900/[0.07] dark:border-white/[0.07] rounded-xl p-2.5 mb-3">
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {app.items.length}
                          </div>
                          <div className="text-[10px] text-slate-400 dark:text-slate-500">Items</div>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {app.ordersCount ?? 0}
                          </div>
                          <div className="text-[10px] text-slate-400 dark:text-slate-500">Orders</div>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-brand-700 dark:text-emerald-400">
                            ৳{(app.totalRevenue ?? 0).toLocaleString()}
                          </div>
                          <div className="text-[10px] text-slate-400 dark:text-slate-500">Sales</div>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-400 dark:text-slate-500 space-y-0.5 mb-4">
                        <div className="truncate">
                          Owner:{" "}
                          <span className="text-slate-600 dark:text-slate-300">
                            {app.ownerEmail || "Seed / Unclaimed"}
                          </span>
                        </div>
                        <div>
                          bKash:{" "}
                          <span className="text-slate-600 dark:text-slate-300">{app.bkashNumber}</span>{" "}
                          &bull; {app.category}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-900/[0.07] dark:border-white/[0.07]">
                      <button
                        onClick={() => toggleShopActive(app)}
                        disabled={busyId === app.slug}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                          active
                            ? "bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 border border-amber-500/20 dark:border-amber-500/30"
                            : "bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 border border-emerald-500/20 dark:border-emerald-500/30"
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        {active ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        onClick={() => openEditModal(app)}
                        title="Edit shop"
                        className="p-2 rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.06] hover:bg-slate-900/10 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <a
                        href={`/m/${app.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Open storefront"
                        className="p-2 rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.06] hover:bg-slate-900/10 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        onClick={() => setConfirmDeleteSlug(app.slug)}
                        title="Delete shop"
                        className="p-2 rounded-xl bg-rose-500/10 dark:bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/20 dark:border-rose-500/30 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === "orders" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {["all", "new", "confirmed", "dispatched", "delivered"].map(
                (st) => (
                  <button
                    key={st}
                    onClick={() => setOrderFilter(st)}
                    className={`px-4 h-9 rounded-full text-xs font-semibold capitalize transition cursor-pointer ${
                      orderFilter === st
                        ? "bg-brand-600 text-white"
                        : "bg-white/85 dark:bg-white/[0.04] backdrop-blur-xl text-slate-500 dark:text-slate-400 border border-white dark:border-white/[0.07] hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {st.replace("_", " ")}
                  </button>
                )
              )}
            </div>

            <div className="space-y-3">
              {filteredOrders.map((ord) => (
                <div
                  key={ord.orderCode}
                  className="bg-white/85 dark:bg-white/[0.04] backdrop-blur-xl border border-white dark:border-white/[0.07] rounded-[24px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-brand-700 dark:text-emerald-400">
                        {ord.orderCode}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {ord.buyerName}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {ord.buyerPhone}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-900/[0.05] dark:bg-white/[0.06] text-slate-600 dark:text-slate-300">
                        {ord.slug}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {ord.deliveryAddress} &bull;{" "}
                      {ord.items.map((i) => `${i.name} ×${i.qty}`).join(", ")}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 dark:text-slate-500">
                      <span className="text-brand-700 dark:text-emerald-400 font-bold">
                        ৳{ord.totalAmount}
                      </span>
                      <span>&bull; {ord.paymentMethod.toUpperCase()}</span>
                      {ord.bkashTrxId && (
                        <span>&bull; TrxID: {ord.bkashTrxId}</span>
                      )}
                      {ord.courierTrackingId && (
                        <span className="text-blue-600 dark:text-blue-400 font-semibold">
                          &bull; {ord.courierProvider}: {ord.courierTrackingId}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {ord.paymentStatus !== "paid" && (
                      <button
                        onClick={() =>
                          updateOrder(ord.orderCode, {
                            paymentStatus: "paid",
                            orderStatus: "confirmed",
                          })
                        }
                        disabled={busyId === ord.orderCode}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 dark:border-emerald-500/30 text-xs font-bold cursor-pointer"
                      >
                        Approve Payment
                      </button>
                    )}
                    {!ord.courierTrackingId && (
                      <button
                        onClick={() =>
                          updateOrder(ord.orderCode, {
                            orderStatus: "dispatched",
                            courierProvider: "Steadfast",
                            courierTrackingId: `SF-${Math.floor(
                              100000 + Math.random() * 899999
                            )}`,
                          })
                        }
                        disabled={busyId === ord.orderCode}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-500/10 dark:bg-blue-500/15 hover:bg-blue-500/25 text-blue-700 dark:text-blue-300 border border-blue-500/20 dark:border-blue-500/30 text-xs font-bold cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        Book Steadfast
                      </button>
                    )}
                    {ord.orderStatus !== "delivered" && (
                      <button
                        onClick={() =>
                          updateOrder(ord.orderCode, {
                            orderStatus: "delivered",
                          })
                        }
                        disabled={busyId === ord.orderCode}
                        className="px-3 py-1.5 rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.06] hover:bg-slate-900/10 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        Mark Delivered
                      </button>
                    )}
                    <button
                      onClick={() => deleteOrder(ord.orderCode)}
                      disabled={busyId === ord.orderCode}
                      title="Delete order"
                      className="p-2 rounded-xl bg-rose-500/10 dark:bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/20 dark:border-rose-500/30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TEAM-BUYS TAB */}
        {tab === "teambuys" && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teamBuys.map((tb) => (
              <div
                key={tb.id}
                className="bg-white/85 dark:bg-white/[0.04] backdrop-blur-xl border border-white dark:border-white/[0.07] rounded-[24px] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      {tb.itemName}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Shop: {tb.slug} &bull; {tb.id}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      tb.status === "unlocked"
                        ? "bg-emerald-500/10 dark:bg-emerald-500/15 text-brand-700 dark:text-emerald-400"
                        : "bg-amber-500/10 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {tb.status}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span>
                    Squad: {tb.members.length} / {tb.targetSize}
                  </span>
                  <span className="font-bold text-brand-700 dark:text-emerald-400">
                    ৳{tb.groupPrice}{" "}
                    <span className="line-through text-slate-400 dark:text-slate-500 font-normal">
                      ৳{tb.regularPrice}
                    </span>
                  </span>
                </div>

                <button
                  onClick={() => deleteTeamBuy(tb.id)}
                  disabled={busyId === tb.id}
                  className="w-full py-2 rounded-xl bg-rose-500/10 dark:bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/20 dark:border-rose-500/30 text-xs font-bold transition cursor-pointer"
                >
                  Remove Deal
                </button>
              </div>
            ))}
          </div>
        )}
        </div>
      </main>

      {/* Mobile bottom tab bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-safe">
        <div className="glass-strong dark:bg-slate-900/70 border border-white/80 dark:border-white/[0.08] ring-1 ring-slate-900/[0.06] dark:ring-0 rounded-[26px] p-1.5 grid grid-cols-4 gap-1 max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id as AdminTab)}
                className={`pressable flex flex-col items-center justify-center gap-0.5 h-[54px] rounded-[20px] ${
                  active
                    ? "bg-brand-600 text-white"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Edit Shop Modal */}
      {editingShop && (
        <div className="fixed inset-0 z-50 bg-slate-950/30 dark:bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4 sheet-overlay" data-state="open">
          <div className="bg-white/85 dark:bg-white/[0.04] backdrop-blur-xl border border-white dark:border-white/[0.07] rounded-t-[32px] sm:rounded-[28px] max-w-md w-full p-6 pb-safe space-y-4 sheet-content bg-white/90 dark:bg-slate-900/90 backdrop-blur-2xl" data-state="open">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Edit Shop: {editingShop.slug}
              </h3>
              <button
                onClick={() => setEditingShop(null)}
                className="p-1.5 rounded-lg bg-slate-900/[0.05] dark:bg-white/[0.06] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveShopEdit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Shop Title
                </label>
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                  className="w-full bg-white dark:bg-white/[0.04] border border-slate-900/[0.07] dark:border-white/[0.07] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Bengali Title
                </label>
                <input
                  value={editTitleBn}
                  onChange={(e) => setEditTitleBn(e.target.value)}
                  className="w-full bg-white dark:bg-white/[0.04] border border-slate-900/[0.07] dark:border-white/[0.07] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <input
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    required
                    className="w-full bg-white dark:bg-white/[0.04] border border-slate-900/[0.07] dark:border-white/[0.07] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    bKash Number
                  </label>
                  <input
                    value={editBkash}
                    onChange={(e) => setEditBkash(e.target.value)}
                    required
                    className="w-full bg-white dark:bg-white/[0.04] border border-slate-900/[0.07] dark:border-white/[0.07] rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editGroupBuy}
                  onChange={(e) => setEditGroupBuy(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700"
                />
                Enable Squad Group-Buy Deals
              </label>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingShop(null)}
                  className="flex-1 py-2 rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.06] text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="flex-1 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-xs font-bold text-white cursor-pointer"
                >
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Shop Modal */}
      {confirmDeleteSlug && (
        <div className="fixed inset-0 z-50 bg-slate-950/30 dark:bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4 sheet-overlay" data-state="open">
          <div className="bg-white/70 dark:bg-white/[0.04] backdrop-blur-xl border border-rose-500/20 dark:border-rose-500/30 rounded-t-[32px] sm:rounded-[28px] max-w-sm w-full p-6 pb-safe space-y-4 sheet-content bg-white/90 dark:bg-slate-900/90 backdrop-blur-2xl" data-state="open">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              Delete Shop Permanently?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              This will permanently delete{" "}
              <span className="font-bold text-slate-900 dark:text-white">{confirmDeleteSlug}</span>{" "}
              along with all its products, orders, and team-buy deals from MySQL.
              If you only want to hide it temporarily, use{" "}
              <span className="text-amber-700 dark:text-amber-300 font-semibold">Deactivate</span>{" "}
              instead.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmDeleteSlug(null)}
                className="flex-1 py-2 rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.06] text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteShop(confirmDeleteSlug)}
                disabled={busyId === confirmDeleteSlug}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white cursor-pointer"
              >
                {busyId === confirmDeleteSlug ? "Deleting..." : "Delete Shop"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </div>
  );
}
