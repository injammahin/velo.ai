"use client";

import React, { useEffect, useMemo, useState } from "react";
import { productPath } from "@/lib/share-links";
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
  ArrowUpRight,
  Palette,
  Printer,
  ArrowRight,
  LayoutGrid,
  SlidersHorizontal,
  ShoppingCart,
  User,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import ShopSetupSheet from "@/components/ShopSetupSheet";
import { DEFAULT_TEMPLATE_ID, getTemplate } from "@/lib/store-templates";
import { useStoreTheme } from "@/lib/use-store-theme";
import SaveQrImageButton from "@/components/SaveQrImageButton";
import {
  CatalogItem,
  MiniAppConfig,
  OrderRecord,
  TeamBuySession,
} from "@/types/miniapp";
import { getDefaultProductImage } from "@/lib/product-art";
import { makeCategoryArt, makeShopCover, makeShopLogo } from "@/lib/shop-art";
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
  openDesign = false,
}: {
  app: MiniAppConfig;
  initialTeamBuys: TeamBuySession[];
  justCreated?: boolean;
  activeTeamId?: string;
  isOwner?: boolean;
  openDesign?: boolean;
}) {
  const [needsSetup, setNeedsSetup] = useState(isOwner && app.setupCompleted === false);
  const [customerTab, setCustomerTab] = useState<CustomerTab>("shop");
  const [teamBuys, setTeamBuys] = useState<TeamBuySession[]>(initialTeamBuys);
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  // Store design (owner can change it live from the Design sheet)
  const [design, setDesign] = useState({
    template: app.template || DEFAULT_TEMPLATE_ID,
    themeColor: app.themeColor || null,
  });
  const tpl = getTemplate(design.template);
  // Owner's own images, or generated art in the store's colours.
  const shopCover = app.coverUrl || makeShopCover(app.title, design.template, design.themeColor);
  const shopLogo = app.logoUrl || makeShopLogo(app.title, design.template, design.themeColor);
  // Categories: prefer owner-managed list, fall back to AI-detected names.
  const collectionNames = (app.categories?.length ? app.categories.map((c) => c.name) : app.collections) || [];
  useStoreTheme(design.template, design.themeColor);
  const [designOpen, setDesignOpen] = useState(isOwner && openDesign);
  const collections = collectionNames;
  const [activeCollection, setActiveCollection] = useState<string | null>(null);
  const [listView, setListView] = useState(app.layoutMode === "list" || tpl.layout.card === "list");
  useEffect(() => {
    setListView(tpl.layout.card === "list");
  }, [tpl.layout.card]);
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

  const shareUrl = origin ? `${origin}/${app.slug}` : `/${app.slug}`;

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return app.items.filter(
      (i) =>
        (!activeCollection || i.collection === activeCollection) &&
        (!q ||
          i.name.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q))
    );
  }, [app.items, searchQuery, activeCollection]);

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

  // ---- Template-driven categories, nav ----
  const categoryEntries: {
    key: string;
    label: string;
    image?: string;
    active?: boolean;
    onClick: () => void;
  }[] = collections.length
    ? [
        { key: "__all", label: "All", active: !activeCollection, onClick: () => setActiveCollection(null) },
        ...collections.map((c) => {
          const meta = app.categories?.find((x) => x.name === c);
          const first = app.items.find((i) => i.collection === c && i.imageUrl);
          return {
            key: c,
            label: c,
            image: meta?.imageUrl || first?.imageUrl || makeCategoryArt(c, design.template, design.themeColor),
            active: activeCollection === c,
            onClick: () => setActiveCollection((cur) => (cur === c ? null : c)),
          };
        }),
      ]
    : app.items.slice(0, 7).map((item) => ({
        key: item.id,
        label: item.name.split(" ").slice(0, 2).join(" "),
        image: item.imageUrl || getDefaultProductImage(app.category, item.name),
        onClick: () => {
          setQty(1);
          setDetailItem(item);
        },
      }));

  const navSlots: { id: CustomerTab | "owner"; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "shop", label: "Home", icon: Home },
    { id: "group", label: "Squads", icon: Users },
    { id: "orders", label: "Orders", icon: ShoppingCart },
    { id: "qr", label: "Share", icon: QrCode },
    { id: "owner", label: "Owner", icon: User },
  ];

  const NavButton = ({
    slot,
    dot = false,
  }: {
    slot: (typeof navSlots)[number];
    dot?: boolean;
  }) => {
    const Icon = slot.icon;
    const active = slot.id !== "owner" && customerTab === slot.id;
    const body = (
      <>
        <span className="relative">
          <Icon className="w-[22px] h-[22px]" />
          {slot.id === "orders" && myOrders.length > 0 && (
            <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-semibold flex items-center justify-center">
              {myOrders.length}
            </span>
          )}
        </span>
        <span className="text-[11px] font-medium">{slot.label}</span>
        {dot && active && <span className="absolute bottom-1.5 w-1 h-1 rounded-full bg-brand-600" />}
      </>
    );
    const cls = `pressable relative flex flex-col items-center justify-center gap-1 h-full ${
      active ? "text-brand-600" : "text-slate-400 hover:text-slate-700"
    }`;
    return slot.id === "owner" ? (
      <a href={`/m/${app.slug}/admin`} className={cls}>
        {body}
      </a>
    ) : (
      <button type="button" onClick={() => setCustomerTab(slot.id as CustomerTab)} className={cls}>
        {body}
      </button>
    );
  };

  const renderCard = (item: CatalogItem, extra = "") => {
    const isAvailable = item.inStock !== false;
    const hasGroup = item.groupPrice < item.price;
    const href = productPath(app.slug, app.items, item);
    const img = item.imageUrl || getDefaultProductImage(app.category, item.name);
    const badge = item.badge && (
      <span className="absolute top-2 left-2 bg-white/90 text-brand-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
        {item.badge}
      </span>
    );
    const soldOut = !isAvailable && (
      <span className="absolute inset-x-2 bottom-2 text-center bg-white/90 text-slate-700 text-[10px] font-semibold py-1 rounded-full">
        Sold out
      </span>
    );
    const addBtn = (size = "w-8 h-8", cls = "") => (
      <button
        type="button"
        aria-label={`Buy ${item.name}`}
        disabled={!isAvailable}
        onClick={() => openBuy(item)}
        className={`pressable ${size} rounded-full royal-gradient text-white flex items-center justify-center disabled:opacity-40 shrink-0 ${cls}`}
      >
        <Plus className="w-4 h-4" />
      </button>
    );
    const squadLine = hasGroup ? (
      <button
        type="button"
        disabled={!isAvailable}
        onClick={() => startOrJoinTeamBuy(item)}
        className="text-left text-[11px] text-brand-700 font-medium truncate hover:underline"
      >
        Squad ৳{item.groupPrice}
      </button>
    ) : null;

    if (tpl.layout.card === "overlay") {
      return (
        <div key={item.id} className={`relative ${extra} ${!isAvailable ? "opacity-60" : ""}`}>
          <a
            href={href}
            className="pressable relative block aspect-[4/5] w-full overflow-hidden soft-card"
            style={{ borderRadius: "var(--t-radius)" }}
          >
            <img src={img} alt={item.name} className="absolute inset-0 w-full h-full object-cover" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
            {badge}
            <span className="absolute inset-x-3 bottom-3 text-left">
              <span className="t-heading block text-white text-[14px] font-semibold leading-snug line-clamp-2">
                {item.name}
              </span>
              <span className="block text-white/90 text-[15px] font-bold mt-0.5">৳{item.price}</span>
            </span>
          </a>
          {addBtn("w-9 h-9", "absolute top-2 right-2")}
        </div>
      );
    }

    if (tpl.layout.card === "minimal" || tpl.layout.card === "tall") {
      const tall = tpl.layout.card === "tall";
      return (
        <div key={item.id} className={`flex flex-col ${extra} ${!isAvailable ? "opacity-60" : ""}`}>
          <a
            href={href}
            className={`pressable relative block w-full overflow-hidden soft-card ${tall ? "aspect-[3/4]" : "aspect-square"}`}
            style={{ borderRadius: "var(--t-radius)" }}
          >
            <img src={img} alt={item.name} className="w-full h-full object-cover" />
            {badge}
            {soldOut}
            {!tall && addBtn("w-8 h-8", "absolute bottom-2 right-2")}
          </a>
          <a href={href} className="block mt-2 px-0.5">
            <h3 className={`text-slate-900 leading-snug truncate ${tall ? "text-[15px] font-semibold" : "text-[13px] font-medium"}`}>
              {item.name}
            </h3>
          </a>
          <div className="px-0.5 flex items-center justify-between gap-2 mt-0.5">
            <span className="font-semibold text-slate-900 text-[14px]">৳{item.price}</span>
            {tall ? (
              <button
                type="button"
                disabled={!isAvailable}
                onClick={() => openBuy(item)}
                className="pressable text-[12px] font-semibold text-brand-700 border border-brand-600 rounded-full px-3 h-7 disabled:opacity-40"
              >
                Add
              </button>
            ) : (
              squadLine
            )}
          </div>
        </div>
      );
    }

    // "soft" (default) card — premium showcase style
    const photoCount = Array.isArray(item.images) ? item.images.length : 0;
    const subtitle = item.collection || (hasGroup ? `Squad price ৳${item.groupPrice}` : app.category);
    return (
      <div
        key={item.id}
        className={`soft-card !rounded-[24px] md:!rounded-[30px] p-2 md:p-2.5 flex flex-col ${extra} ${
          !isAvailable ? "opacity-60" : ""
        }`}
      >
        <a
          href={href}
          className="pressable relative block aspect-[4/5] w-full overflow-hidden bg-brand-50 rounded-[18px] md:rounded-[24px]"
        >
          <img src={img} alt={item.name} className="w-full h-full object-cover" />
          {item.badge && (
            <span className="absolute top-2.5 left-2.5 md:top-3.5 md:left-3.5 bg-black/35 backdrop-blur-md text-white text-[10px] md:text-[13px] font-medium px-2.5 md:px-3.5 py-1 md:py-1.5 rounded-full border border-white/15">
              {item.badge}
            </span>
          )}
          <span className="hidden min-[420px]:flex absolute top-2.5 right-2.5 md:top-3.5 md:right-3.5 w-8 h-8 md:w-11 md:h-11 rounded-full bg-white items-center justify-center overflow-hidden">
            <img src={shopLogo} alt="" className="w-full h-full object-cover" />
          </span>
          {photoCount > 1 && (
            <span className="absolute bottom-2.5 inset-x-0 flex justify-center gap-1">
              {Array.from({ length: Math.min(photoCount, 5) }).map((_, i) => (
                <span key={i} className={`h-1.5 rounded-full ${i === 0 ? "w-1.5 bg-white" : "w-1.5 bg-white/55"}`} />
              ))}
            </span>
          )}
          {soldOut}
        </a>

        <div className="px-1.5 md:px-3 pt-2.5 md:pt-4 flex-1 flex flex-col">
          <a href={href} className="block">
            <h3 className="font-semibold text-slate-900 text-[14px] md:text-[20px] leading-tight tracking-tight line-clamp-2">
              {item.name}
            </h3>
          </a>
          {hasGroup && !item.collection ? (
            <button
              type="button"
              disabled={!isAvailable}
              onClick={() => startOrJoinTeamBuy(item)}
              className="text-left text-[12px] md:text-[16px] text-slate-400 hover:text-brand-700 mt-0.5 truncate"
            >
              {subtitle}
            </button>
          ) : (
            <p className="text-[12px] md:text-[16px] text-slate-400 mt-0.5 truncate">{subtitle}</p>
          )}
          <p className="hidden md:block text-[14px] text-slate-400 leading-snug mt-1.5 line-clamp-2">
            {item.description}
          </p>

          <div className="mt-auto pt-3 md:pt-5 pb-1 md:pb-2 flex items-center justify-between gap-2">
            <span className="h-9 md:h-12 px-3 md:px-5 rounded-full bg-slate-900/[0.06] text-slate-900 text-[14px] md:text-[18px] font-semibold inline-flex items-center tabular-nums">
              ৳{item.price}
            </span>
            <button
              type="button"
              aria-label={`Buy ${item.name}`}
              disabled={!isAvailable}
              onClick={() => openBuy(item)}
              className="pressable h-9 md:h-12 pl-1.5 pr-1.5 md:pl-5 md:pr-1.5 rounded-full royal-gradient text-white text-[15px] font-semibold inline-flex items-center gap-2.5 disabled:opacity-40"
            >
              <span className="hidden md:inline">Buy Now</span>
              <span className="w-6 h-6 md:w-9 md:h-9 rounded-full bg-white text-slate-900 flex items-center justify-center">
                <ArrowUpRight className="w-3.5 h-3.5 md:w-4 md:h-4" />
              </span>
            </button>
          </div>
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

      <div className="relative w-full max-w-[480px] md:max-w-none min-h-[100dvh] flex flex-col">
        {/* App bar (template header style) */}
        <header className="sticky top-0 z-40 pt-safe store-header backdrop-blur-xl">
          <div className="h-[64px] md:h-[76px] px-5 md:px-8 lg:px-10 w-full max-w-[1350px] mx-auto flex items-center justify-between gap-3">
            {tpl.layout.header === "brand" ? (
              <>
                <button
                  type="button"
                  aria-label="Share shop"
                  onClick={() => copyText(shareUrl, "Shop link copied!")}
                  className="pressable w-10 h-10 rounded-full bg-white/90 border border-white flex items-center justify-center text-slate-700 shrink-0"
                >
                  <Share2 className="w-[18px] h-[18px]" />
                </button>
                <div className="min-w-0 text-center leading-tight">
                  <h1 className="text-[18px] font-semibold text-slate-900 truncate tracking-tight">
                    {app.title}
                  </h1>
                  <p className="text-[11px] text-slate-500 truncate">{app.location}</p>
                </div>
              </>
            ) : tpl.layout.header === "greeting" ? (
              <div className="min-w-0 leading-tight">
                <p className="text-[12px] text-slate-500">Hello 👋 welcome to</p>
                <h1 className="text-[17px] font-bold text-slate-900 truncate tracking-tight">{app.title}</h1>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={shopLogo}
                  alt=""
                  className="w-10 h-10 rounded-full object-cover shrink-0 border-2 border-white"
                />
                <div className="min-w-0 leading-tight">
                  <p className="text-[11px] text-slate-500 truncate">{app.location}</p>
                  <div className="flex items-center gap-1">
                    <h1 className="font-semibold text-[14px] text-slate-900 truncate">{app.title}</h1>
                    <BadgeCheck className="w-4 h-4 text-brand-600 shrink-0" />
                  </div>
                </div>
              </div>
            )}
            <nav className="hidden md:flex items-center gap-1 mx-auto">
              {navSlots
                .filter((n) => n.id !== "owner")
                .map((n) => {
                  const active = customerTab === n.id;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setCustomerTab(n.id as CustomerTab)}
                      className={`pressable h-10 px-4 rounded-full text-[14px] font-medium inline-flex items-center gap-2 ${
                        active ? "royal-gradient text-white" : "text-slate-600 hover:bg-white/60"
                      }`}
                    >
                      {n.label}
                      {n.id === "orders" && myOrders.length > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold flex items-center justify-center">
                          {myOrders.length}
                        </span>
                      )}
                    </button>
                  );
                })}
            </nav>
            <div className="flex items-center gap-2 shrink-0">
              {isOwner && (
                <button
                  type="button"
                  aria-label="Change store design"
                  onClick={() => setDesignOpen(true)}
                  className="pressable h-10 px-3 rounded-full royal-gradient text-white flex items-center gap-1.5 text-[12px] font-semibold"
                >
                  <Palette className="w-4 h-4" /> Design
                </button>
              )}
              {tpl.layout.header !== "brand" && (
                <button
                  type="button"
                  aria-label="Share shop"
                  onClick={() => copyText(shareUrl, "Shop link copied!")}
                  className="pressable w-10 h-10 rounded-full bg-white/90 border border-white flex items-center justify-center text-slate-700"
                >
                  <Share2 className="w-[18px] h-[18px]" />
                </button>
              )}
              <a
                href={`/m/${app.slug}/admin`}
                aria-label="Owner panel"
                className="hidden md:flex pressable w-10 h-10 rounded-full bg-white/90 border border-white items-center justify-center text-slate-700"
              >
                <User className="w-[18px] h-[18px]" />
              </a>
              {!isOwner && (
                <button
                  type="button"
                  aria-label="My orders"
                  onClick={() => setCustomerTab("orders")}
                  className="md:hidden pressable relative w-10 h-10 rounded-full bg-white/90 border border-white flex items-center justify-center text-slate-700"
                >
                  <ShoppingBag className="w-[18px] h-[18px]" />
                  {myOrders.length > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold flex items-center justify-center">
                      {myOrders.length}
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 pb-36 md:pb-20">
          {/* TAB 1: SHOP */}
          {customerTab === "shop" && (
            <div className="animate-rise-in px-5 md:px-8 lg:px-10 w-full max-w-[1350px] mx-auto">
              {/* Editorial hero sits above the search */}
              {!searchQuery && tpl.layout.hero === "editorial" && (
                <div className="pt-4 pb-2">
                  <p className="text-[12px] font-medium uppercase tracking-[0.18em] text-brand-700">
                    {app.category}
                  </p>
                  <p className="t-heading mt-2 text-[30px] md:text-[52px] md:max-w-3xl leading-[1.1] font-semibold text-slate-900">
                    {app.tagline}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById("store-products")?.scrollIntoView({ behavior: "smooth" })
                    }
                    className="pressable mt-4 inline-flex items-center gap-2 text-[13px] font-semibold text-brand-700"
                  >
                    Explore the collection <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Search + layout toggle */}
              <div className="flex items-center gap-2.5 mt-3">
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
                  className="pressable w-12 h-12 rounded-full royal-gradient text-white flex items-center justify-center shrink-0"
                >
                  {listView ? <LayoutGrid className="w-5 h-5" /> : <SlidersHorizontal className="w-5 h-5" />}
                </button>
              </div>

              {!searchQuery && (
                <>
                  {/* Hero */}
                  {tpl.layout.hero === "promo" && (
                    <div className="promo-card mt-5 rounded-[24px] p-5 pr-3 md:p-10 md:pr-10 flex items-center gap-3 md:gap-8 relative overflow-hidden">
                      <div className="flex-1 min-w-0">
                        <p className="t-heading text-[17px] md:text-[34px] md:max-w-2xl leading-snug font-semibold text-slate-900 line-clamp-2">
                          {app.tagline}
                        </p>
                        <p className="text-[12px] text-slate-500 mt-1">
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
                      <img
                        src={shopCover}
                        alt=""
                        className="w-[120px] h-[110px] md:w-[220px] md:h-[200px] object-cover rounded-[20px] shrink-0 border border-white"
                      />
                    </div>
                  )}

                  {tpl.layout.hero === "banner" && (
                    <div
                      className="royal-gradient mt-5 p-5 md:p-12 relative overflow-hidden min-h-[170px] md:min-h-[320px] flex items-center"
                      style={{ borderRadius: "calc(var(--t-radius) + 4px)" }}
                    >
                      <div className="relative z-[1] max-w-[62%]">
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/15">
                          {maxSavePct > 0 ? `Up to ${maxSavePct}% off in squads` : "Now open"}
                        </span>
                        <p className="t-heading mt-2.5 text-[24px] md:text-[48px] leading-[1.05] font-extrabold uppercase line-clamp-3">
                          {app.tagline}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            document.getElementById("store-products")?.scrollIntoView({ behavior: "smooth" })
                          }
                          className="pressable mt-3.5 h-9 pl-4 pr-1 rounded-full bg-white text-slate-900 text-[12px] font-semibold inline-flex items-center gap-2"
                        >
                          Order now
                          <span className="w-7 h-7 rounded-full royal-gradient text-white flex items-center justify-center">
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      </div>
                      <img
                        src={app.coverUrl || app.items.find((i) => i.imageUrl)?.imageUrl || shopCover}
                        alt=""
                        className="absolute right-3 md:right-12 top-1/2 -translate-y-1/2 w-[38%] md:w-[30%] max-w-[280px] aspect-square object-cover rounded-full border-4 border-white/25"
                      />
                    </div>
                  )}

                  {/* Categories */}
                  {tpl.layout.categories !== "none" && categoryEntries.length > 0 && (
                    <>
                      {tpl.layout.categories === "tiles" && (
                        <div className="grid grid-cols-4 md:grid-cols-8 gap-x-3 gap-y-4 mt-6">
                          {categoryEntries.slice(0, 8).map((c) => (
                            <button
                              key={c.key}
                              type="button"
                              onClick={c.onClick}
                              className="pressable flex flex-col items-center gap-2"
                            >
                              <span
                                className={`w-full aspect-square soft-card p-2.5 flex items-center justify-center overflow-hidden ${
                                  c.active ? "ring-2 ring-[color:var(--t-accent)]" : ""
                                }`}
                              >
                                {c.image ? (
                                  <img src={c.image} alt="" className="w-full h-full object-cover rounded-[12px]" />
                                ) : (
                                  <LayoutGrid className="w-6 h-6 text-brand-600" />
                                )}
                              </span>
                              <span className="text-[12px] text-slate-700 font-medium w-full truncate text-center">
                                {c.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {tpl.layout.categories === "circles" && (
                        <div className="flex gap-4 md:gap-6 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 mt-6 pb-1">
                          {categoryEntries.map((c) => (
                            <button
                              key={c.key}
                              type="button"
                              onClick={c.onClick}
                              className="pressable flex flex-col items-center gap-2 shrink-0 w-[64px]"
                            >
                              <span
                                className={`w-[64px] h-[64px] rounded-full soft-card flex items-center justify-center overflow-hidden ${
                                  c.active ? "royal-gradient text-white" : ""
                                }`}
                              >
                                {c.image ? (
                                  <img src={c.image} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <LayoutGrid className={`w-6 h-6 ${c.active ? "" : "text-brand-600"}`} />
                                )}
                              </span>
                              <span className={`text-[12px] w-full truncate text-center ${c.active ? "font-semibold text-slate-900" : "text-slate-600"}`}>
                                {c.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {tpl.layout.categories === "pills" && (
                        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 md:flex-wrap mt-5 pb-1">
                          {categoryEntries.map((c) => (
                            <button
                              key={c.key}
                              type="button"
                              onClick={c.onClick}
                              className={`pressable shrink-0 h-10 px-4 rounded-full text-[13px] font-medium inline-flex items-center gap-2 ${
                                c.active ? "royal-gradient text-white" : "soft-card text-slate-700"
                              }`}
                            >
                              {c.image && (
                                <img src={c.image} alt="" className="w-6 h-6 rounded-full object-cover -ml-1.5" />
                              )}
                              {c.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  {/* Flash deals */}
                  {tpl.layout.deals && dealItems.length > 0 && !activeCollection && (
                    <>
                      <div className="mt-7 mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <h2 className="text-[16px] font-semibold text-slate-900">Flash Deals</h2>
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand-700 tabular-nums">
                            {countdown.map((part, i) => (
                              <React.Fragment key={i}>
                                {i > 0 && <span className="opacity-60">:</span>}
                                <span className="bg-white/90 border border-white rounded-md px-1.5 py-0.5">{part}</span>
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
                      <div className="flex gap-3 md:gap-4 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 pb-1">
                        {dealItems.map((item) => renderCard(item, "w-[165px] md:w-[300px] xl:w-[320px] shrink-0"))}
                      </div>
                    </>
                  )}
                </>
              )}

              {/* All products */}
              <div id="store-products" className="mt-7 mb-3 flex items-center justify-between scroll-mt-24">
                <h2 className="text-[16px] font-semibold text-slate-900">
                  {searchQuery ? "Results" : activeCollection || "Best Selling"}
                </h2>
                <span className="text-[13px] font-medium text-brand-600">{filteredItems.length} items</span>
              </div>

              {filteredItems.length === 0 && (
                <div className="text-center py-12 text-[13px] text-slate-500">
                  {searchQuery ? <>Nothing matches &ldquo;{searchQuery}&rdquo;</> : "No products here yet"}
                </div>
              )}

              {listView ? (
                <div className="space-y-3 md:space-y-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-3">
                  {filteredItems.map((item) => {
                    const isAvailable = item.inStock !== false;
                    return (
                      <div
                        key={item.id}
                        className={`soft-card rounded-[22px] p-2.5 flex items-center gap-3 ${!isAvailable ? "opacity-60" : ""}`}
                      >
                        <a
                          href={productPath(app.slug, app.items, item)}
                          className="w-[76px] h-[76px] overflow-hidden bg-brand-50 shrink-0"
                          style={{ borderRadius: "calc(var(--t-radius) - 6px)" }}
                        >
                          <img
                            src={item.imageUrl || getDefaultProductImage(app.category, item.name)}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </a>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-slate-900 text-[14px] truncate">{item.name}</h3>
                          <p className="text-[12px] text-slate-500 truncate">
                            {item.groupPrice < item.price ? `Squad ৳${item.groupPrice}` : item.description}
                          </p>
                          <p className="font-semibold text-slate-900 text-[15px] mt-1">৳{item.price}</p>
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
                <div
                  className={`grid gap-3 ${
                    tpl.layout.card === "soft"
                      ? "grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6"
                      : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-y-5 md:gap-x-6 md:gap-y-10"
                  }`}
                >
                  {filteredItems.map((item) => renderCard(item))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: MY ORDERS */}
          {customerTab === "orders" && (
            <div className="animate-rise-in w-full max-w-3xl lg:max-w-4xl mx-auto md:pt-6">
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
            <div className="animate-rise-in w-full max-w-3xl lg:max-w-4xl mx-auto md:pt-6">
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
            <div className="animate-rise-in w-full max-w-3xl lg:max-w-4xl mx-auto md:pt-6">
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
                  <SaveQrImageButton
                    url={shareUrl}
                    title={app.title}
                    subtitle={app.location}
                    label="Save QR as image"
                    className="w-full"
                  />
                </Card>
              </div>
            </div>
          )}
        </main>

        {/* Bottom navigation (template nav style) */}
        <nav className="md:hidden fixed bottom-0 left-1/2 -translate-x-1/2 z-40 w-full max-w-[480px] px-4 pb-safe">
          {tpl.layout.nav === "fab" ? (
            <div className="soft-card !rounded-[30px] h-[68px] px-2 grid grid-cols-5 items-center">
              {navSlots.map((slot) =>
                slot.id === "orders" ? (
                  <div key="cart" className="flex justify-center">
                    <button
                      type="button"
                      aria-label="My orders"
                      onClick={() => setCustomerTab("orders")}
                      className="pressable relative -mt-9 w-[60px] h-[60px] rounded-full royal-gradient text-white flex items-center justify-center outline outline-[6px] outline-[color:var(--t-surface)]"
                    >
                      <ShoppingCart className="w-6 h-6" />
                      {myOrders.length > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold flex items-center justify-center">
                          {myOrders.length}
                        </span>
                      )}
                    </button>
                  </div>
                ) : (
                  <NavButton key={slot.id} slot={slot} />
                )
              )}
            </div>
          ) : tpl.layout.nav === "pill" ? (
            <div className="mx-auto w-fit soft-card !rounded-full h-[62px] px-2 flex items-center gap-1">
              {navSlots.map((slot) => {
                const Icon = slot.icon;
                const active = slot.id !== "owner" && customerTab === slot.id;
                const inner = (
                  <span
                    className={`relative w-12 h-12 rounded-full flex items-center justify-center ${
                      active ? "royal-gradient text-white" : "text-slate-500"
                    }`}
                  >
                    <Icon className="w-[21px] h-[21px]" />
                    {slot.id === "orders" && myOrders.length > 0 && (
                      <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500" />
                    )}
                  </span>
                );
                return slot.id === "owner" ? (
                  <a key={slot.id} href={`/m/${app.slug}/admin`} aria-label={slot.label} className="pressable">
                    {inner}
                  </a>
                ) : (
                  <button
                    key={slot.id}
                    type="button"
                    aria-label={slot.label}
                    onClick={() => setCustomerTab(slot.id as CustomerTab)}
                    className="pressable"
                  >
                    {inner}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="soft-card !rounded-[24px] h-[64px] px-1 grid grid-cols-5 items-center">
              {navSlots.map((slot) => (
                <NavButton key={slot.id} slot={slot} dot />
              ))}
            </div>
          )}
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
      {(needsSetup || designOpen) && (
        <ShopSetupSheet
          app={{ ...app, template: design.template, themeColor: design.themeColor || app.themeColor }}
          mode={needsSetup ? "setup" : "edit"}
          onPreview={(next) => setDesign((d) => ({ ...d, ...next }))}
          onCancel={() => {
            setDesign({ template: app.template || DEFAULT_TEMPLATE_ID, themeColor: app.themeColor || null });
            setDesignOpen(false);
          }}
          onDone={(saved) => {
            if (saved.template) app.template = saved.template;
            if (saved.themeColor) app.themeColor = saved.themeColor;
            setDesign({ template: saved.template || design.template, themeColor: saved.themeColor || design.themeColor });
            setNeedsSetup(false);
            setDesignOpen(false);
            showCopyToast("Store design saved!");
          }}
        />
      )}

      <Dialog open={showQrModal && !needsSetup} onOpenChange={setShowQrModal}>
        <DialogContent centered className="max-w-sm sm:max-w-sm text-center space-y-3">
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
          <div className="grid grid-cols-2 gap-2">
            <SaveQrImageButton
              url={shareUrl}
              title={app.title}
              subtitle={app.location}
              label="Save image"
              className="w-full h-11 px-3"
            />
            <Button
              variant="royal"
              className="w-full h-11"
              onClick={() => window.print()}
            >
              <Printer className="w-4 h-4" /> Print
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
