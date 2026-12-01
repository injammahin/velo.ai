"use client";

import React, { useEffect, useMemo, useState } from "react";
import { getSavedOrderCodesForShop, saveOrderCodeForShop } from "@/lib/order-storage";
import {
  Search,
  Home,
  ClipboardList,
  Users,
  QrCode,
  CheckCircle2,
  Copy,
  MessageCircle,
  Plus,
  Minus,
  Sparkles,
  Share2,
  Store,
  MapPin,
  BadgeCheck,
  ChevronRight,
  ShoppingBag,
  Truck,
  ArrowLeft,
  ArrowRight,
  LayoutGrid,
  SlidersHorizontal,
  ShoppingCart,
  User,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import ShopSetupSheet from "@/components/ShopSetupSheet";
import {
  CatalogItem,
  MiniAppConfig,
  OrderRecord,
  TeamBuySession,
} from "@/types/miniapp";
import { getDefaultProductImage } from "@/lib/product-art";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type CustomerTab = "shop" | "orders" | "group" | "qr";

export default function MiniAppStorefront({
  app,
  initialTeamBuys,
  justCreated,
  activeTeamId,
  isOwner = false,
}: {
  app: MiniAppConfig;
  initialTeamBuys: TeamBuySession[];
  justCreated?: boolean;
  activeTeamId?: string;
  isOwner?: boolean;
}) {
  const [needsSetup, setNeedsSetup] = useState(isOwner && app.setupCompleted === false);
  const [customerTab, setCustomerTab] = useState<CustomerTab>("shop");
  const [teamBuys, setTeamBuys] = useState<TeamBuySession[]>(initialTeamBuys);
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [listView, setListView] = useState(app.layoutMode === "list");
  const [detailItem, setDetailItem] = useState<CatalogItem | null>(null);
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);
  const [qty, setQty] = useState(1);
  const [isGroupOrder, setIsGroupOrder] = useState(false);
  const [joinedTeam, setJoinedTeam] = useState<TeamBuySession | null>(
    initialTeamBuys.find((t) => t.id === activeTeamId) || null
  );
  const [showQrModal, setShowQrModal] = useState(Boolean(justCreated));
  const [copiedMsg, setCopiedMsg] = useState("");

  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"bkash" | "cod">("bkash");
  const [bkashTrxId, setBkashTrxId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
    const savedCodes = getSavedOrderCodesForShop(app.slug);
    const qs = new URLSearchParams({ slug: app.slug });
    if (savedCodes.length > 0) {
      qs.set("orderCodes", savedCodes.join(","));
    }
    fetch(`/api/orders?${qs.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.orders)) {
          setMyOrders(data.orders);
        }
      })
      .catch(() => {});
  }, [app.slug]);

  const shareUrl = origin ? `${origin}/m/${app.slug}` : `/m/${app.slug}`;

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return app.items;
    return app.items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q)
    );
  }, [app.items, searchQuery]);

  const showCopyToast = (msg: string) => {
    setCopiedMsg(msg);
    setTimeout(() => setCopiedMsg(""), 2400);
  };

  const copyText = (text: string, label = "Copied to clipboard!") => {
    navigator.clipboard.writeText(text);
    showCopyToast(label);
  };

  const formatWaNumber = (raw: string) => {
    const digits = (raw || "").replace(/\D/g, "");
    if (!digits) return "";
    if (digits.startsWith("880")) return digits;
    if (digits.startsWith("0")) return `88${digits}`;
    return `88${digits}`;
  };

  const buildOrderWhatsAppUrl = (order: OrderRecord) => {
    const merchantWa = formatWaNumber(app.whatsappNumber || app.bkashNumber);
    const itemNames = order.items
      .map((i) => `${i.name} x${i.qty}`)
      .join(", ");
    const paymentLine =
      order.paymentMethod === "bkash"
        ? `bKash TrxID: ${order.bkashTrxId || "Pending"}`
        : "Cash on Delivery";
    const text = `Assalamu Alaikum ${app.title}, I placed order ${order.orderCode} (${itemNames}) for ৳${order.totalAmount}. ${paymentLine}. Address: ${order.deliveryAddress}`;
    return `https://wa.me/${merchantWa}?text=${encodeURIComponent(text)}`;
  };

  const buildSquadWhatsAppUrl = (team: TeamBuySession) => {
    const teamLink = `${shareUrl}?team=${team.id}`;
    const spotsLeft = Math.max(0, team.targetSize - team.members.length);
    const text = `Join my ${app.title} Squad Deal for "${team.itemName}" at ৳${team.groupPrice} (regular ৳${team.regularPrice})! ${
      spotsLeft > 0 ? `${spotsLeft} spot(s) left.` : "Group price unlocked!"
    } Tap to join: ${teamLink}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  const startOrJoinTeamBuy = async (
    item: CatalogItem,
    existingTeamId?: string,
    orderQty = 1
  ) => {
    const res = await fetch("/api/team-buy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: app.slug,
        itemId: item.id,
        teamId: existingTeamId,
        userName: buyerName || "Squad Buyer",
        userPhone:
          buyerPhone || `017${Math.floor(10000000 + Math.random() * 89999999)}`,
      }),
    });
    const data = await res.json();
    if (res.ok && data.teamBuy) {
      setJoinedTeam(data.teamBuy);
      setTeamBuys((prev) => {
        const filtered = prev.filter((t) => t.id !== data.teamBuy.id);
        return [data.teamBuy, ...filtered];
      });
      setDetailItem(null);
      setQty(orderQty);
      setSelectedItem(item);
      setIsGroupOrder(true);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setSubmitting(true);

    const unitPrice = isGroupOrder
      ? selectedItem.groupPrice
      : selectedItem.price;
    const totalAmount = unitPrice * qty;

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: app.slug,
        buyerName,
        buyerPhone,
        deliveryAddress,
        items: [
          {
            itemId: selectedItem.id,
            name: selectedItem.name,
            qty,
            unitPrice,
          },
        ],
        totalAmount,
        paymentMethod,
        bkashTrxId,
        teamBuyId: joinedTeam?.id,
      }),
    });

    const data = await res.json();
    setSubmitting(false);

    if (res.ok && data.order) {
      saveOrderCodeForShop(app.slug, data.order.orderCode);
      setMyOrders((prev) => [data.order, ...prev]);
      setSelectedItem(null);
      setQty(1);
      setCustomerTab("orders");
      showCopyToast(`Order ${data.order.orderCode} confirmed!`);
    }
  };

  const navItems: {
    id: CustomerTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { id: "shop", label: "Shop", icon: Home },
    { id: "orders", label: "Orders", icon: ClipboardList, count: myOrders.length },
    { id: "group", label: "Squads", icon: Users },
    { id: "qr", label: "Share", icon: QrCode },
  ];

  const openBuy = (item: CatalogItem) => {
    setQty(1);
    setSelectedItem(item);
    setIsGroupOrder(false);
    setJoinedTeam(null);
  };

  const heroItem = app.items.find((i) => i.inStock !== false) || app.items[0];
  const maxSavePct = app.items.reduce(
    (m, i) => (i.price > 0 ? Math.max(m, Math.round(((i.price - i.groupPrice) / i.price) * 100)) : m),
    0
  );
  const dealItems = app.items.filter((i) => i.badge || i.groupPrice < i.price).slice(0, 8);

  // Flash-deal countdown to midnight
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const countdown = (() => {
    if (now === null) return ["--", "--", "--"];
    const d = new Date(now);
    const end = new Date(d);
    end.setHours(24, 0, 0, 0);
    const secs = Math.max(0, Math.floor((end.getTime() - now) / 1000));
    return [Math.floor(secs / 3600), Math.floor((secs % 3600) / 60), secs % 60].map((n) =>
      String(n).padStart(2, "0")
    );
  })();

  const renderCard = (item: CatalogItem, extra = "") => {
    const isAvailable = item.inStock !== false;
    const hasGroup = item.groupPrice < item.price;
    return (
      <div
        key={item.id}
        className={`soft-card rounded-[22px] p-2.5 flex flex-col ${extra} ${
          !isAvailable ? "opacity-60" : ""
        }`}
      >
        <a
          href={`/m/${app.slug}/product/${item.id}`}
          className="pressable relative block aspect-square w-full rounded-[16px] overflow-hidden bg-brand-50"
        >
          <img
            src={item.imageUrl || getDefaultProductImage(app.category, item.name)}
            alt={item.name}
            className="w-full h-full object-cover"
          />
          {item.badge && (
            <span className="absolute top-2 left-2 bg-white/90 text-brand-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
              {item.badge}
            </span>
          )}
          {!isAvailable && (
            <span className="absolute inset-x-2 bottom-2 text-center bg-white/90 text-slate-700 text-[10px] font-semibold py-1 rounded-full">
              Sold out
            </span>
          )}
        </a>
        <a href={`/m/${app.slug}/product/${item.id}`} className="block mt-2 px-0.5">
          <h3 className="font-semibold text-slate-900 text-[13px] leading-snug truncate">
            {item.name}
          </h3>
        </a>
        {hasGroup ? (
          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => startOrJoinTeamBuy(item)}
            className="text-left px-0.5 text-[11px] text-brand-700 font-medium truncate hover:underline"
          >
            Squad ৳{item.groupPrice}
          </button>
        ) : (
          <p className="px-0.5 text-[11px] text-slate-400 truncate">{item.description}</p>
        )}
        <div className="mt-auto pt-2 flex items-center justify-between px-0.5">
          <span className="font-semibold text-slate-900 text-[15px]">৳{item.price}</span>
          <button
            type="button"
            aria-label={`Buy ${item.name}`}
            disabled={!isAvailable}
            onClick={() => openBuy(item)}
            className="pressable w-8 h-8 rounded-full royal-gradient text-white flex items-center justify-center disabled:opacity-40"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  const PageTitle = ({ title, subtitle }: { title: string; subtitle: string }) => (
    <div className="px-5 pt-1 pb-5 grid grid-cols-[40px_1fr_40px] items-center">
      <button
        type="button"
        aria-label="Back to shop"
        onClick={() => setCustomerTab("shop")}
        className="pressable w-10 h-10 rounded-full bg-white/90 border border-white flex items-center justify-center text-slate-700"
      >
        <ArrowLeft className="w-[18px] h-[18px]" />
      </button>
      <div className="text-center min-w-0">
        <h2 className="text-[17px] font-semibold text-slate-900">{title}</h2>
        <p className="text-[12px] text-slate-500 truncate">{subtitle}</p>
      </div>
      <span />
    </div>
  );

  const EmptyState = ({
    icon: Icon,
    title,
    body,
    cta,
  }: {
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    body: string;
    cta: string;
  }) => (
    <Card className="p-8 text-center">
      <div className="mx-auto w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <p className="font-semibold text-slate-900">{title}</p>
      <p className="text-[13px] text-slate-500 mt-1 mb-5">{body}</p>
      <Button onClick={() => setCustomerTab("shop")}>{cta}</Button>
    </Card>
  );

  return (
    <div className="min-h-[100dvh] flex justify-center">
      {/* Toast */}
      {copiedMsg && (
        <div className="fixed top-[calc(env(safe-area-inset-top)+4.5rem)] left-1/2 -translate-x-1/2 z-[60] animate-rise-in">
          <div className="glass-dark rounded-full pl-3 pr-4 py-2.5 text-white text-[13px] font-medium flex items-center gap-2 whitespace-nowrap">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {copiedMsg}
          </div>
        </div>
      )}

      <div className="relative w-full max-w-[480px] min-h-[100dvh] flex flex-col">
        {/* App bar */}
        <header className="sticky top-0 z-40 pt-safe bg-[#daf1de]/80 backdrop-blur-xl">
          <div className="h-[64px] px-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-full bg-white/90 text-brand-600 flex items-center justify-center shrink-0 border border-white">
                <MapPin className="w-[18px] h-[18px]" />
              </span>
              <div className="min-w-0 leading-tight">
                <p className="text-[11px] text-slate-500">Shop from</p>
                <div className="flex items-center gap-1">
                  <h1 className="font-semibold text-[14px] text-slate-900 truncate">
                    {app.title}
                  </h1>
                  <BadgeCheck className="w-4 h-4 text-brand-600 shrink-0" />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label="Share shop"
                onClick={() => copyText(shareUrl, "Shop link copied!")}
                className="pressable w-10 h-10 rounded-full bg-white/90 border border-white flex items-center justify-center text-slate-700"
              >
                <Share2 className="w-[18px] h-[18px]" />
              </button>
              <a
                href={`/m/${app.slug}/admin`}
                aria-label="Owner panel"
                className="pressable w-10 h-10 rounded-full bg-white/90 border border-white flex items-center justify-center text-slate-700"
              >
                <Store className="w-[18px] h-[18px]" />
              </a>
            </div>
          </div>
        </header>

        <main className="flex-1 pb-36">
          {/* TAB 1: SHOP */}
          {customerTab === "shop" && (
            <div className="animate-rise-in px-5">
              {/* Search + filter */}
              <div className="flex items-center gap-2.5 mt-1">
                <div className="relative flex-1">
                  <Search className="w-[18px] h-[18px] text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search for products..."
                    className="w-full h-12 pl-11 pr-4 rounded-full soft-card text-slate-900 placeholder:text-slate-400 text-[16px] sm:text-sm outline-none focus:ring-4 focus:ring-brand-500/15 transition"
                  />
                </div>
                <button
                  type="button"
                  aria-label={listView ? "Grid view" : "List view"}
                  onClick={() => setListView((v) => !v)}
                  className="pressable w-12 h-12 rounded-2xl royal-gradient text-white flex items-center justify-center shrink-0"
                >
                  {listView ? (
                    <LayoutGrid className="w-5 h-5" />
                  ) : (
                    <SlidersHorizontal className="w-5 h-5" />
                  )}
                </button>
              </div>

              {!searchQuery && (
                <>
                  {/* Promo banner */}
                  <div className="promo-card mt-5 rounded-[24px] p-5 pr-3 flex items-center gap-3 relative overflow-hidden">
                    <div className="flex-1 min-w-0">
                      <p className="text-[17px] leading-snug font-semibold text-brand-800 line-clamp-2">
                        {app.tagline}
                      </p>
                      <p className="text-[12px] text-brand-700/80 mt-1">
                        Squad price up to {maxSavePct}% off
                      </p>
                      <button
                        type="button"
                        onClick={() => setCustomerTab("group")}
                        className="pressable mt-3.5 h-9 px-4 rounded-full royal-gradient text-white text-[12px] font-semibold"
                      >
                        Shop Now
                      </button>
                    </div>
                    {heroItem && (
                      <img
                        src={heroItem.imageUrl || getDefaultProductImage(app.category, heroItem.name)}
                        alt=""
                        className="w-[120px] h-[110px] object-cover rounded-[20px] shrink-0"
                      />
                    )}
                  </div>

                  {/* Category-style tiles */}
                  <div className="grid grid-cols-4 gap-x-3 gap-y-4 mt-6">
                    {app.items.slice(0, 7).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setQty(1);
                          setDetailItem(item);
                        }}
                        className="pressable flex flex-col items-center gap-2"
                      >
                        <span className="w-full aspect-square rounded-[20px] soft-card p-2.5 flex items-center justify-center overflow-hidden">
                          <img
                            src={item.imageUrl || getDefaultProductImage(app.category, item.name)}
                            alt=""
                            className="w-full h-full object-cover rounded-[14px]"
                          />
                        </span>
                        <span className="text-[12px] text-slate-700 font-medium w-full truncate text-center">
                          {item.name.split(" ").slice(0, 2).join(" ")}
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setCustomerTab("group")}
                      className="pressable flex flex-col items-center gap-2"
                    >
                      <span className="w-full aspect-square rounded-[20px] soft-card flex items-center justify-center text-brand-600">
                        <LayoutGrid className="w-6 h-6" />
                      </span>
                      <span className="text-[12px] text-slate-700 font-medium">More</span>
                    </button>
                  </div>

                  {/* Flash deals */}
                  {dealItems.length > 0 && (
                    <>
                      <div className="mt-7 mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <h2 className="text-[16px] font-semibold text-slate-900">Flash Deals</h2>
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand-700 tabular-nums">
                            {countdown.map((part, i) => (
                              <React.Fragment key={i}>
                                {i > 0 && <span className="text-brand-700/60">:</span>}
                                <span className="bg-white/90 border border-white rounded-md px-1.5 py-0.5">
                                  {part}
                                </span>
                              </React.Fragment>
                            ))}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCustomerTab("group")}
                          className="text-[13px] font-medium text-brand-600"
                        >
                          See All
                        </button>
                      </div>
                      <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
                        {dealItems.map((item) => renderCard(item, "w-[132px] shrink-0"))}
                      </div>
                    </>
                  )}
                </>
              )}

              {/* All products */}
              <div className="mt-7 mb-3 flex items-center justify-between">
                <h2 className="text-[16px] font-semibold text-slate-900">
                  {searchQuery ? "Results" : "Best Selling"}
                </h2>
                <span className="text-[13px] font-medium text-brand-600">
                  {filteredItems.length} items
                </span>
              </div>

              {filteredItems.length === 0 && (
                <div className="text-center py-12 text-[13px] text-slate-500">
                  Nothing matches &ldquo;{searchQuery}&rdquo;
                </div>
              )}

              {listView ? (
                <div className="space-y-3">
                  {filteredItems.map((item) => {
                    const isAvailable = item.inStock !== false;
                    return (
                      <div
                        key={item.id}
                        className={`soft-card rounded-[22px] p-2.5 flex items-center gap-3 ${
                          !isAvailable ? "opacity-60" : ""
                        }`}
                      >
                        <a
                          href={`/m/${app.slug}/product/${item.id}`}
                          className="w-[76px] h-[76px] rounded-[16px] overflow-hidden bg-brand-50 shrink-0"
                        >
                          <img
                            src={item.imageUrl || getDefaultProductImage(app.category, item.name)}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </a>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-slate-900 text-[14px] truncate">
                            {item.name}
                          </h3>
                          <p className="text-[12px] text-slate-500 truncate">
                            {item.groupPrice < item.price
                              ? `Squad ৳${item.groupPrice}`
                              : item.description}
                          </p>
                          <p className="font-semibold text-slate-900 text-[15px] mt-1">
                            ৳{item.price}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Buy ${item.name}`}
                          disabled={!isAvailable}
                          onClick={() => openBuy(item)}
                          className="pressable w-9 h-9 mr-1 rounded-full royal-gradient text-white flex items-center justify-center disabled:opacity-40 shrink-0"
                        >
                          <Plus className="w-[18px] h-[18px]" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2 min-[420px]:grid-cols-3 gap-3">
                  {filteredItems.map((item) => renderCard(item))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: MY ORDERS */}
          {customerTab === "orders" && (
            <div className="animate-rise-in">
              <PageTitle
                title="My orders"
                subtitle={`Live order & courier tracking from ${app.title}`}
              />
              <div className="px-4 space-y-3">
                {myOrders.length === 0 ? (
                  <EmptyState
                    icon={ShoppingBag}
                    title="No orders yet"
                    body="Tap any product in the shop to place your first order."
                    cta="Browse products"
                  />
                ) : (
                  myOrders.map((ord) => {
                    const stage = ord.courierTrackingId
                      ? 3
                      : ord.paymentStatus === "paid"
                      ? 2
                      : 1;
                    return (
                      <Card key={ord.orderCode} className="p-4 space-y-3.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[13px] font-semibold text-slate-900">
                            {ord.orderCode}
                          </span>
                          <Badge
                            variant={
                              stage === 3 ? "success" : stage === 2 ? "secondary" : "warning"
                            }
                          >
                            {stage === 3
                              ? "Dispatched"
                              : stage === 2
                              ? "Payment approved"
                              : "Received"}
                          </Badge>
                        </div>

                        {/* progress */}
                        <div className="grid grid-cols-3 gap-1.5">
                          {[1, 2, 3].map((s) => (
                            <div
                              key={s}
                              className={`h-1.5 rounded-full ${
                                s <= stage ? "bg-brand-600" : "bg-slate-900/10"
                              }`}
                            />
                          ))}
                        </div>

                        <div>
                          <p className="text-[14px] font-medium text-slate-900">
                            {ord.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}
                          </p>
                          <p className="text-[12px] text-slate-500 mt-0.5">
                            {ord.deliveryAddress}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-3 hairline-t text-[12px]">
                          <span className="text-slate-500">
                            {ord.paymentMethod.toUpperCase()}{" "}
                            {ord.bkashTrxId ? `· ${ord.bkashTrxId}` : ""}
                          </span>
                          <span className="font-bold text-slate-900 text-[15px]">
                            ৳{ord.totalAmount}
                          </span>
                        </div>

                        {ord.courierTrackingId && (
                          <div className="bg-emerald-500/10 border border-emerald-600/15 rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-[12px]">
                            <span className="text-emerald-800 flex items-center gap-1.5">
                              <Truck className="w-4 h-4" />
                              Steadfast · <b>{ord.courierTrackingId}</b>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                copyText(ord.courierTrackingId!, "Tracking ID copied!")
                              }
                              className="pressable font-semibold text-emerald-700"
                            >
                              Copy
                            </button>
                          </div>
                        )}

                        <a
                          href={buildOrderWhatsAppUrl(ord)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="pressable w-full h-11 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-[13px] font-semibold flex items-center justify-center gap-2"
                        >
                          <MessageCircle className="w-4 h-4" />
                          Send receipt on WhatsApp
                        </a>
                      </Card>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 3: GROUP DEALS */}
          {customerTab === "group" && (
            <div className="animate-rise-in">
              <PageTitle
                title="Squad deals"
                subtitle="Invite friends to your squad and unlock the lowest price"
              />
              <div className="px-4 space-y-3">
                {teamBuys.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="No active squads yet"
                    body="Tap “Squad” on any product to start one and invite friends."
                    cta="Start a squad"
                  />
                ) : (
                  teamBuys.map((deal) => {
                    const remaining = Math.max(0, deal.targetSize - deal.members.length);
                    const pct = Math.min(
                      100,
                      Math.round((deal.members.length / Math.max(1, deal.targetSize)) * 100)
                    );
                    const item = app.items.find((i) => i.id === deal.itemId);
                    return (
                      <Card key={deal.id} className="p-4 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="font-semibold text-slate-900 text-[15px] truncate">
                              {deal.itemName}
                            </h3>
                            <div className="flex items-baseline gap-2 mt-0.5">
                              <span className="text-[18px] font-bold text-slate-900">
                                ৳{deal.groupPrice}
                              </span>
                              <span className="text-[12px] text-slate-400 line-through">
                                ৳{deal.regularPrice}
                              </span>
                            </div>
                          </div>
                          <Badge variant={remaining === 0 ? "success" : "warning"}>
                            {remaining === 0 ? "Unlocked" : `${remaining} more needed`}
                          </Badge>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[12px] text-slate-500 mb-1.5">
                            <span>
                              {deal.members.length}/{deal.targetSize} joined
                            </span>
                            <span className="font-mono text-[11px]">{deal.id}</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-900/[0.07] overflow-hidden">
                            <div
                              className="h-full rounded-full royal-gradient transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex -space-x-2 mt-3">
                            {deal.members.map((m, idx) => (
                              <div
                                key={idx}
                                title={m.name}
                                className="w-8 h-8 rounded-full bg-brand-50 border-2 border-white text-brand-700 text-[11px] font-semibold flex items-center justify-center"
                              >
                                {m.name.charAt(0).toUpperCase()}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-10"
                            onClick={() =>
                              copyText(`${shareUrl}?team=${deal.id}`, "Squad invite link copied!")
                            }
                          >
                            <Copy className="w-4 h-4" /> Copy link
                          </Button>
                          <Button
                            size="sm"
                            className="h-10 bg-brand-600 hover:bg-brand-700"
                            asChild
                          >
                            <a
                              href={buildSquadWhatsAppUrl(deal)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <MessageCircle className="w-4 h-4" /> WhatsApp
                            </a>
                          </Button>
                        </div>
                        {item && remaining > 0 && (
                          <Button
                            variant="royal"
                            className="w-full"
                            onClick={() => startOrJoinTeamBuy(item, deal.id)}
                          >
                            Join this squad · ৳{deal.groupPrice}
                          </Button>
                        )}
                      </Card>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 4: SHARE QR */}
          {customerTab === "qr" && (
            <div className="animate-rise-in">
              <PageTitle
                title="Share shop"
                subtitle="Scan with any phone camera — opens instantly, no install"
              />
              <div className="px-4">
                <Card className="p-6 text-center space-y-4">
                  <div>
                    <h3 className="font-semibold text-slate-900 text-[17px]">{app.title}</h3>
                    <p className="text-[12px] text-slate-500">{app.location}</p>
                  </div>
                  <div className="inline-block p-4 bg-white rounded-[24px] border border-slate-900/[0.06]">
                    <QRCodeSVG value={shareUrl} size={188} fgColor="#0f172a" />
                  </div>
                  <div className="bg-slate-900/[0.04] rounded-2xl px-3.5 py-2.5 text-[12px] font-mono text-slate-600 truncate">
                    {shareUrl}
                  </div>
                  <Button
                    variant="royal"
                    size="lg"
                    className="w-full"
                    onClick={() =>
                      copyText(shareUrl, "Link copied! Share on Facebook or WhatsApp.")
                    }
                  >
                    <Copy className="w-4 h-4" /> Copy shop link
                  </Button>
                </Card>
              </div>
            </div>
          )}
        </main>

        {/* Bottom tab bar with centre cart button */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 z-40 w-full max-w-[480px] px-4 pb-safe">
          <div className="soft-card rounded-[30px] h-[68px] px-2 grid grid-cols-5 items-center">
            {(
              [
                { id: "shop", label: "Home", icon: Home },
                { id: "group", label: "Squads", icon: Users },
                null,
                { id: "qr", label: "Share", icon: QrCode },
              ] as ({ id: CustomerTab; label: string; icon: React.ComponentType<{ className?: string }> } | null)[]
            ).map((nav, idx) => {
              if (!nav) {
                const active = customerTab === "orders";
                return (
                  <div key="cart" className="flex justify-center">
                    <button
                      type="button"
                      aria-label="My orders"
                      onClick={() => setCustomerTab("orders")}
                      className={`pressable relative -mt-9 w-[60px] h-[60px] rounded-full royal-gradient text-white flex items-center justify-center outline outline-[6px] ${
                        active ? "outline-brand-100" : "outline-white/90"
                      }`}
                    >
                      <ShoppingCart className="w-6 h-6" />
                      {myOrders.length > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold flex items-center justify-center border-2 border-white">
                          {myOrders.length}
                        </span>
                      )}
                    </button>
                  </div>
                );
              }
              const { id, label, icon: Icon } = nav;
              const active = customerTab === id;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCustomerTab(id)}
                  className={`pressable flex flex-col items-center justify-center gap-1 h-full ${
                    active ? "text-brand-600" : "text-slate-400 hover:text-slate-700"
                  }`}
                >
                  <Icon className="w-[22px] h-[22px]" />
                  <span className="text-[11px] font-medium">{label}</span>
                </button>
              );
            })}
            <a
              href={`/m/${app.slug}/admin`}
              className="pressable flex flex-col items-center justify-center gap-1 h-full text-slate-400 hover:text-slate-700"
            >
              <User className="w-[22px] h-[22px]" />
              <span className="text-[11px] font-medium">Owner</span>
            </a>
          </div>
        </nav>
      </div>

      {/* Product Detail Dialog */}
      <Dialog
        open={Boolean(detailItem)}
        onOpenChange={(open) => !open && setDetailItem(null)}
      >
        <DialogContent className="p-0 pt-0 sm:p-0 overflow-hidden">
          {detailItem && (
            <div>
              <div className="relative h-64 bg-slate-100">
                <img
                  src={
                    detailItem.imageUrl ||
                    getDefaultProductImage(app.category, detailItem.name)
                  }
                  alt={detailItem.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  {detailItem.badge && (
                    <Badge variant="destructive" className="mb-2">
                      {detailItem.badge}
                    </Badge>
                  )}
                  <h3 className="text-[20px] font-bold tracking-tight text-slate-900">
                    {detailItem.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    {detailItem.description}
                  </p>
                </div>

                <div className="bg-emerald-500/10 border border-emerald-600/15 rounded-[20px] p-4 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-600">
                      Squad Group Price ({detailItem.minGroupSize}+ friends)
                    </p>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-xl font-bold text-emerald-700">
                        ৳{detailItem.groupPrice}
                      </span>
                      <span className="text-xs line-through text-slate-400">
                        ৳{detailItem.price}
                      </span>
                    </div>
                  </div>
                  {detailItem.price > detailItem.groupPrice && (
                    <Badge variant="success">
                      Save ৳{detailItem.price - detailItem.groupPrice}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center justify-between bg-slate-900/[0.04] rounded-[20px] px-4 py-2.5">
                  <span className="text-xs font-bold text-slate-700">
                    Quantity
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="pressable w-9 h-9 rounded-full bg-white border border-slate-900/[0.08] flex items-center justify-center"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-sm font-bold w-5 text-center">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => q + 1)}
                      className="pressable w-9 h-9 rounded-full bg-brand-600 text-white flex items-center justify-center"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    variant="outline"
                    disabled={detailItem.inStock === false}
                    onClick={() => {
                      setSelectedItem(detailItem);
                      setIsGroupOrder(false);
                      setJoinedTeam(null);
                      setDetailItem(null);
                    }}
                  >
                    Buy Solo (৳{detailItem.price * qty})
                  </Button>
                  <Button
                    variant="royal"
                    disabled={detailItem.inStock === false}
                    onClick={() =>
                      startOrJoinTeamBuy(detailItem, undefined, qty)
                    }
                  >
                    Group Offer (৳{detailItem.groupPrice * qty})
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 3-Step Checkout Dialog */}
      <Dialog
        open={Boolean(selectedItem)}
        onOpenChange={(open) => !open && setSelectedItem(null)}
      >
        <DialogContent>
          {selectedItem && (
            <form onSubmit={handleCheckout} className="space-y-4">
              <DialogHeader>
                <Badge variant="secondary" className="w-fit mb-1">
                  {isGroupOrder ? "Group Squad Deal" : "Express Checkout"}
                </Badge>
                <DialogTitle>Complete Your Order</DialogTitle>
              </DialogHeader>

              <div className="bg-slate-900/[0.04] rounded-[20px] p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={
                      selectedItem.imageUrl ||
                      getDefaultProductImage(app.category, selectedItem.name)
                    }
                    alt={selectedItem.name}
                    className="w-14 h-14 rounded-2xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                      {selectedItem.name}
                    </p>
                    <p className="text-xs font-semibold text-slate-500">
                      ৳
                      {isGroupOrder
                        ? selectedItem.groupPrice
                        : selectedItem.price}{" "}
                      each
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-white border border-slate-900/[0.08] rounded-full p-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="pressable w-8 h-8 rounded-full bg-slate-900/[0.05] font-semibold text-slate-700"
                  >
                    -
                  </button>
                  <span className="text-xs font-extrabold w-4 text-center">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => q + 1)}
                    className="pressable w-8 h-8 rounded-full bg-brand-600 text-white font-semibold"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-2.5">
                  <Input
                    required
                    placeholder="Your Full Name"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                  />
                  <Input
                    required
                    type="tel"
                    placeholder="Mobile (017...)"
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                  />
                </div>
                <Input
                  required
                  placeholder="Full Delivery Address (House, Road, Area)"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("bkash")}
                  className={`p-3.5 rounded-[20px] border text-left transition-all ${
                    paymentMethod === "bkash"
                      ? "border-bkash-600/60 bg-pink-500/[0.06] ring-4 ring-pink-500/10"
                      : "border-slate-900/10 bg-white/60"
                  }`}
                >
                  <span className="text-xs font-extrabold text-bkash-600 block">
                    bKash Payment
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Send & enter TrxID
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cod")}
                  className={`p-3.5 rounded-[20px] border text-left transition-all ${
                    paymentMethod === "cod"
                      ? "border-brand-500 bg-brand-50 ring-4 ring-brand-500/10"
                      : "border-slate-900/10 bg-white/60"
                  }`}
                >
                  <span className="text-xs font-extrabold text-brand-700 block">
                    Cash on Delivery
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Pay on parcel arrival
                  </span>
                </button>
              </div>

              {paymentMethod === "bkash" && (
                <div className="bg-pink-500/[0.06] border border-pink-600/15 rounded-[20px] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-slate-600">
                        Send ৳
                        {(isGroupOrder
                          ? selectedItem.groupPrice
                          : selectedItem.price) * qty}{" "}
                        to Shop bKash:
                      </p>
                      <p className="text-sm font-extrabold text-bkash-700">
                        {app.bkashNumber}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      className="bg-bkash-600 hover:bg-bkash-700 text-white"
                      onClick={() =>
                        copyText(app.bkashNumber, "bKash number copied!")
                      }
                    >
                      Copy Number
                    </Button>
                  </div>
                  <Input
                    required
                    placeholder="Enter bKash TrxID (e.g. BHK8A29LP)"
                    value={bkashTrxId}
                    onChange={(e) => setBkashTrxId(e.target.value)}
                    className="border-pink-600/20 font-semibold uppercase tracking-wide"
                  />
                </div>
              )}

              <div className="flex items-end justify-between px-1 pt-1">
                <span className="text-[13px] text-slate-500">Total Amount</span>
                <span className="text-[24px] font-bold text-slate-900 tracking-tight">
                  ৳{(isGroupOrder ? selectedItem.groupPrice : selectedItem.price) * qty}
                </span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="pressable w-full h-[56px] rounded-full royal-gradient text-white font-semibold text-[15px] flex items-center justify-center relative disabled:opacity-60"
              >
                {submitting ? "Placing order..." : "Place Order"}
                <span className="absolute right-1.5 w-[44px] h-[44px] rounded-full bg-white/20 flex items-center justify-center">
                  <ArrowRight className="w-5 h-5" />
                </span>
              </button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Live QR Modal */}
      {needsSetup && (
        <ShopSetupSheet
          app={app}
          onDone={() => {
            setNeedsSetup(false);
            showCopyToast("Shop setup saved!");
          }}
        />
      )}

      <Dialog open={showQrModal && !needsSetup} onOpenChange={setShowQrModal}>
        <DialogContent className="max-w-sm text-center">
          <DialogHeader className="items-center text-center pr-0">
            <Badge variant="success" className="mb-1">
              <Sparkles className="w-3 h-3 mr-1" /> Mini-App Live!
            </Badge>
            <DialogTitle>{app.title}</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-slate-500">
            Scan to order instantly or join a Group-Buy deal
          </p>
          <div className="inline-block p-4 bg-white border border-slate-900/[0.06] rounded-[24px] mx-auto">
            <QRCodeSVG value={shareUrl} size={180} fgColor="#0f172a" />
          </div>
          <div className="flex items-center gap-2 bg-slate-900/[0.04] rounded-2xl p-1.5 pl-3.5">
            <input
              readOnly
              value={shareUrl}
              className="w-full bg-transparent text-xs font-mono text-slate-700 outline-none"
            />
            <Button
              size="sm"
              onClick={() => copyText(shareUrl, "Shop link copied!")}
            >
              Copy
            </Button>
          </div>
          <Button
            variant="royal"
            className="w-full"
            onClick={() => window.print()}
          >
            Print Counter QR Poster
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
