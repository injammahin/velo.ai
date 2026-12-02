"use client";

import React, { useEffect, useState } from "react";
import { productPath } from "@/lib/share-links";
import { saveOrderCodeForShop } from "@/lib/order-storage";
import {
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Users,
  Heart,
  ArrowRight,
  Share2,
} from "lucide-react";
import {
  CatalogItem,
  MiniAppConfig,
  OrderRecord,
  TeamBuySession,
} from "@/types/miniapp";
import { getDefaultProductImage, getProductGallery } from "@/lib/product-art";
import { useStoreTheme } from "@/lib/use-store-theme";
import ShareSheet from "@/components/ShareSheet";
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

export default function ProductDetailView({
  app,
  item,
  relatedItems,
  autoCheckout = false,
}: {
  app: MiniAppConfig;
  item: CatalogItem;
  relatedItems: CatalogItem[];
  /** open checkout straight away (shareable "buy" links) */
  autoCheckout?: boolean;
}) {
  const gallery = getProductGallery(item, app.category);
  const [activeImage, setActiveImage] = useState(gallery[0]);
  const [qty, setQty] = useState(1);
  const [checkoutOpen, setCheckoutOpen] = useState(autoCheckout && item.inStock !== false);
  const [isGroupOrder, setIsGroupOrder] = useState(false);
  const [joinedTeam, setJoinedTeam] = useState<TeamBuySession | null>(null);

  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"bkash" | "cod">("bkash");
  const [bkashTrxId, setBkashTrxId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(
    null
  );
  const [origin, setOrigin] = useState("");
  const [toast, setToast] = useState("");
  const [liked, setLiked] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  useStoreTheme(app.template, app.themeColor);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const shareUrl = origin ? `${origin}/${app.slug}` : `/${app.slug}`;
  const isAvailable = item.inStock !== false;
  const savings = Math.max(0, item.price - item.groupPrice);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2400);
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

  const startGroupOrder = async () => {
    const res = await fetch("/api/team-buy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: app.slug,
        itemId: item.id,
        userName: buyerName || "Squad Buyer",
        userPhone:
          buyerPhone || `017${Math.floor(10000000 + Math.random() * 89999999)}`,
      }),
    });
    const data = await res.json();
    if (res.ok && data.teamBuy) {
      setJoinedTeam(data.teamBuy);
      setIsGroupOrder(true);
      setCheckoutOpen(true);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const unitPrice = isGroupOrder ? item.groupPrice : item.price;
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
            itemId: item.id,
            name: item.name,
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
      setConfirmedOrder(data.order);
      setCheckoutOpen(false);
      showToast(`Order ${data.order.orderCode} confirmed!`);
    }
  };

  return (
    <div className="min-h-[100dvh] text-slate-900 pb-16">
      {toast && (
        <div className="fixed top-[calc(env(safe-area-inset-top)+4.5rem)] left-1/2 -translate-x-1/2 z-[60] animate-rise-in">
          <div className="glass-dark rounded-full pl-3 pr-4 py-2.5 text-white text-[13px] font-medium flex items-center gap-2 whitespace-nowrap">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {toast}
          </div>
        </div>
      )}

      {/* Top Navigation: back · centred title · heart */}
      <header className="sticky top-0 z-30 pt-safe store-header backdrop-blur-xl">
        <div className="max-w-[480px] md:max-w-5xl mx-auto px-5 h-[64px] grid grid-cols-[88px_1fr_88px] items-center">
          <a
            href={`/${app.slug}`}
            aria-label={`Back to ${app.title}`}
            className="pressable justify-self-start w-10 h-10 rounded-full bg-white/90 border border-white flex items-center justify-center text-slate-700"
          >
            <ArrowLeft className="w-[18px] h-[18px]" />
          </a>
          <h1 className="text-center text-[17px] font-semibold text-slate-900">
            Product Details
          </h1>
          <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            aria-label="Share this product"
            onClick={() => setShareOpen(true)}
            className="pressable w-10 h-10 rounded-full bg-white/90 border border-white flex items-center justify-center text-slate-700"
          >
            <Share2 className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            aria-label={liked ? "Remove from favourites" : "Add to favourites"}
            onClick={() => setLiked((v) => !v)}
            className="pressable w-10 h-10 rounded-full bg-white/90 border border-white flex items-center justify-center"
          >
            <Heart
              className={`w-[18px] h-[18px] ${liked ? "fill-rose-500 text-rose-500" : "text-slate-700"}`}
            />
          </button>
          </div>
        </div>
      </header>

      <main className="max-w-[480px] md:max-w-5xl mx-auto px-5 pt-2 space-y-7 animate-rise-in">
        {/* Order Confirmation Banner */}
        {confirmedOrder && (
          <div className="royal-gradient text-white rounded-[24px] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              <h2 className="font-semibold text-[15px]">
                Order confirmed · {confirmedOrder.orderCode}
              </h2>
            </div>
            <p className="text-[13px] text-white/85">
              Total ৳{confirmedOrder.totalAmount} ({confirmedOrder.paymentMethod.toUpperCase()})
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={buildOrderWhatsAppUrl(confirmedOrder)}
                target="_blank"
                rel="noopener noreferrer"
                className="pressable inline-flex items-center gap-1.5 bg-white text-brand-800 font-semibold text-[13px] px-4 h-10 rounded-full"
              >
                <MessageCircle className="w-4 h-4" /> Send receipt
              </a>
              {joinedTeam && (
                <a
                  href={buildSquadWhatsAppUrl(joinedTeam)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pressable inline-flex items-center gap-1.5 bg-white/20 text-white font-semibold text-[13px] px-4 h-10 rounded-full"
                >
                  <Users className="w-4 h-4" /> Share squad
                </a>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10 items-start">
          {/* Gallery */}
          <div className="space-y-3">
            <div className="relative aspect-square rounded-[28px] overflow-hidden soft-card">
              <img src={activeImage} alt={item.name} className="w-full h-full object-cover" />
              {item.badge && (
                <span className="absolute top-4 left-4 bg-white/90 text-brand-700 text-[12px] font-semibold px-3 py-1 rounded-full">
                  {item.badge}
                </span>
              )}
            </div>
            {gallery.length > 1 && (
              <div className="flex justify-center gap-2">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImage(imgUrl)}
                    className={`pressable w-14 h-14 shrink-0 rounded-[16px] overflow-hidden border-2 ${
                      activeImage === imgUrl ? "border-brand-600" : "border-white opacity-70"
                    }`}
                  >
                    <img src={imgUrl} alt={`${item.name} view ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[22px] font-semibold text-slate-900 leading-tight">
                  {item.name}
                </h2>
                <p className="text-[13px] text-slate-500 mt-0.5 capitalize">{app.category}</p>
              </div>
              <span
                className={`shrink-0 inline-flex items-center gap-1 text-[12px] font-medium rounded-full px-2.5 py-1 ${
                  isAvailable ? "bg-brand-50 text-brand-700" : "bg-rose-50 text-rose-600"
                }`}
              >
                {isAvailable ? "In stock" : "Sold out"}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="text-[30px] font-bold text-slate-900 tracking-tight">
                ৳{item.price}
              </span>
              {savings > 0 && (
                <>
                  <span className="text-[12px] font-semibold text-brand-700 bg-brand-50 border border-brand-100 rounded-full px-2.5 py-0.5">
                    {Math.round((savings / item.price) * 100)}% OFF in squad
                  </span>
                </>
              )}
            </div>

            <p className="text-[14px] text-slate-500 leading-relaxed">{item.description}</p>

            {savings > 0 && (
              <button
                type="button"
                disabled={!isAvailable}
                onClick={startGroupOrder}
                className="pressable w-full soft-card rounded-[20px] px-4 py-3 flex items-center gap-3 text-left disabled:opacity-50"
              >
                <span className="w-10 h-10 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[14px] font-semibold text-slate-900">
                    Squad price ৳{item.groupPrice}
                  </span>
                  <span className="block text-[12px] text-slate-500">
                    Team up with {item.minGroupSize} friends · save ৳{savings} each
                  </span>
                </span>
                <ArrowRight className="w-5 h-5 text-brand-600" />
              </button>
            )}

            {/* Stepper + Add to cart */}
            <div className="flex items-center gap-3">
              <div className="soft-card rounded-full h-[52px] px-1.5 flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="pressable w-10 h-10 rounded-full flex items-center justify-center text-slate-600 hover:bg-brand-50"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-[15px] font-semibold w-6 text-center tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="pressable w-10 h-10 rounded-full flex items-center justify-center text-slate-600 hover:bg-brand-50"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                disabled={!isAvailable}
                onClick={() => {
                  setIsGroupOrder(false);
                  setJoinedTeam(null);
                  setCheckoutOpen(true);
                }}
                className="pressable flex-1 h-[52px] rounded-full royal-gradient text-white text-[15px] font-semibold disabled:opacity-50"
              >
                Buy now · ৳{item.price * qty}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[12px] text-slate-600">
              <div className="soft-card flex items-center gap-2 rounded-[18px] px-3 py-2.5">
                <ShieldCheck className="w-4 h-4 text-brand-600 shrink-0" />
                <span className="truncate">bKash & COD</span>
              </div>
              <div className="soft-card flex items-center gap-2 rounded-[18px] px-3 py-2.5 min-w-0">
                <Truck className="w-4 h-4 text-brand-600 shrink-0" />
                <span className="truncate">{app.deliveryNote}</span>
              </div>
            </div>
          </div>
        </div>

        {/* You may also like */}
        {relatedItems.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[16px] font-semibold text-slate-900">You May Also Like</h2>
              <a href={`/${app.slug}`} className="text-[13px] font-medium text-brand-600">
                See All
              </a>
            </div>
            <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
              {relatedItems.map((rel) => (
                <a
                  key={rel.id}
                  href={productPath(app.slug, app.items, rel)}
                  className="pressable soft-card rounded-[20px] p-2 block"
                >
                  <div className="aspect-square rounded-[14px] overflow-hidden bg-brand-50">
                    <img
                      src={rel.imageUrl || getDefaultProductImage(app.category, rel.name)}
                      alt={rel.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <h3 className="mt-1.5 text-[12px] font-medium text-slate-900 truncate px-0.5">
                    {rel.name}
                  </h3>
                  <div className="flex items-center justify-between px-0.5 mt-0.5">
                    <span className="text-[13px] font-semibold text-slate-900">৳{rel.price}</span>
                    <span className="w-6 h-6 rounded-full royal-gradient text-white flex items-center justify-center">
                      <Plus className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}
      </main>

      <ShareSheet app={app} item={item} open={shareOpen} onOpenChange={setShareOpen} />

      {/* Checkout Dialog */}
      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent>
          <form onSubmit={handleCheckout} className="space-y-4">
            <DialogHeader>
              <Badge variant="secondary" className="w-fit mb-1">
                {isGroupOrder ? "Group Squad Deal" : "Express Checkout"}
              </Badge>
              <DialogTitle>
                {item.name} × {qty}
              </DialogTitle>
            </DialogHeader>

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
                      {(isGroupOrder ? item.groupPrice : item.price) * qty} to
                      Shop bKash:
                    </p>
                    <p className="text-sm font-extrabold text-bkash-700">
                      {app.bkashNumber}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    className="bg-bkash-600 hover:bg-bkash-700 text-white"
                    onClick={() => {
                      navigator.clipboard.writeText(app.bkashNumber);
                      showToast("bKash number copied!");
                    }}
                  >
                    Copy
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
                ৳{(isGroupOrder ? item.groupPrice : item.price) * qty}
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
        </DialogContent>
      </Dialog>
    </div>
  );
}
