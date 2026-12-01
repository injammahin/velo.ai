"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  Copy,
  MessageCircle,
  ExternalLink,
  ImagePlus,
  Upload,
  Check,
  CheckCircle2,
  Truck,
  Palette,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import SaveQrImageButton from "@/components/SaveQrImageButton";
import {
  CatalogItem,
  LayoutMode,
  MiniAppConfig,
  OrderRecord,
} from "@/types/miniapp";
import { PHOTO_PRESETS, getDefaultProductImage } from "@/lib/product-art";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function SellerDashboard({
  initialApp,
  initialOrders,
}: {
  initialApp: MiniAppConfig;
  initialOrders: OrderRecord[];
}) {
  const [app, setApp] = useState<MiniAppConfig>(initialApp);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [origin, setOrigin] = useState("");
  const [toast, setToast] = useState("");

  // Product Add/Edit Modal State
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [prodName, setProdName] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodGroupPrice, setProdGroupPrice] = useState("");
  const [prodMinGroup, setProdMinGroup] = useState("3");
  const [prodBadge, setProdBadge] = useState("20% OFF");
  const [prodImageUrl, setProdImageUrl] = useState("");
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Shop Profile Form State
  const [shopTitle, setShopTitle] = useState(initialApp.title);
  const [shopTagline, setShopTagline] = useState(initialApp.tagline);
  const [shopLocation, setShopLocation] = useState(initialApp.location);
  const [shopBkash, setShopBkash] = useState(initialApp.bkashNumber);
  const [shopWhatsapp, setShopWhatsapp] = useState(initialApp.whatsappNumber);
  const [shopDelivery, setShopDelivery] = useState(initialApp.deliveryNote);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  const storefrontUrl = origin ? `${origin}/m/${app.slug}` : `/m/${app.slug}`;

  const formatWaNumber = (raw: string) => {
    const digits = (raw || "").replace(/\D/g, "");
    if (!digits) return "";
    if (digits.startsWith("880")) return digits;
    if (digits.startsWith("0")) return `88${digits}`;
    return `88${digits}`;
  };

  const buildBuyerWhatsAppUrl = (order: OrderRecord) => {
    const phone = formatWaNumber(order.buyerPhone);
    const trackingLine = order.courierTrackingId
      ? `\nSteadfast Tracking ID: ${order.courierTrackingId}`
      : "";
    const text = `Hello ${order.buyerName}, update on your ${app.title} order (${order.orderCode}): Status is now "${order.orderStatus}". Total: ৳${order.totalAmount}.${trackingLine}`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  };

  const patchApp = async (patch: Partial<MiniAppConfig>, message?: string) => {
    const res = await fetch(`/api/apps/${app.slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (res.ok && data.app) {
      setApp(data.app);
      if (message) showToast(message);
    }
    return res.ok;
  };

  const openAddProduct = () => {
    setEditingItemId(null);
    setProdName("");
    setProdDesc("");
    setProdPrice("");
    setProdGroupPrice("");
    setProdMinGroup("3");
    setProdBadge("20% OFF");
    setProdImageUrl(PHOTO_PRESETS[0].url);
    setProdImages([PHOTO_PRESETS[0].url]);
    setUploadError("");
    setShowProductModal(true);
  };

  const openEditProduct = (item: CatalogItem) => {
    const initialImg =
      item.imageUrl || getDefaultProductImage(app.category, item.name);
    const gallery = Array.from(
      new Set([
        initialImg,
        ...(Array.isArray(item.images) ? item.images : []),
      ])
    ).filter(Boolean);
    setEditingItemId(item.id);
    setProdName(item.name);
    setProdDesc(item.description || "");
    setProdPrice(String(item.price));
    setProdGroupPrice(String(item.groupPrice));
    setProdMinGroup(String(item.minGroupSize || 3));
    setProdBadge(item.badge || "None");
    setProdImageUrl(gallery[0] || initialImg);
    setProdImages(gallery);
    setUploadError("");
    setShowProductModal(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingImage(true);
    setUploadError("");

    try {
      const uploadedUrls: string[] = [];
      for (const file of files.slice(0, 5)) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok || !data.url) {
          throw new Error(data.error || "Upload failed");
        }
        uploadedUrls.push(data.url);
      }
      setProdImages((prev) => {
        const next = Array.from(new Set([...prev, ...uploadedUrls])).slice(0, 5);
        setProdImageUrl(next[0] || "");
        return next;
      });
      showToast(`${uploadedUrls.length} photo(s) uploaded!`);
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error ? err.message : "Could not upload photo"
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Math.max(1, Math.round(Number(prodPrice) || 0));
    if (!prodName.trim() || !price) return;

    const groupPrice = Math.min(
      price,
      Math.max(
        1,
        Math.round(Number(prodGroupPrice) || Math.round(price * 0.8))
      )
    );
    const minGroupSize = Math.max(2, Math.round(Number(prodMinGroup) || 3));
    const badgeVal =
      prodBadge && prodBadge !== "None" ? prodBadge.trim() : undefined;

    setSavingProduct(true);

    const finalImages = prodImages.length
      ? prodImages
      : prodImageUrl
      ? [prodImageUrl]
      : [];
    const primaryImg = finalImages[0] || prodImageUrl || undefined;

    let updatedItems: CatalogItem[];
    if (editingItemId) {
      updatedItems = app.items.map((item) =>
        item.id === editingItemId
          ? {
              ...item,
              name: prodName.trim(),
              description:
                prodDesc.trim() ||
                "Freshly prepared with premium ingredients.",
              price,
              groupPrice,
              minGroupSize,
              badge: badgeVal,
              imageUrl: primaryImg,
              images: finalImages.length ? finalImages : undefined,
            }
          : item
      );
    } else {
      const newItem: CatalogItem = {
        id: `item-${Date.now()}`,
        name: prodName.trim(),
        description:
          prodDesc.trim() || "Freshly prepared with premium ingredients.",
        price,
        groupPrice,
        minGroupSize,
        badge: badgeVal,
        imageUrl: primaryImg,
        images: finalImages.length ? finalImages : undefined,
        inStock: true,
      };
      updatedItems = [newItem, ...app.items];
    }

    const ok = await patchApp(
      { items: updatedItems },
      editingItemId ? "Product updated live!" : "New product published to shop!"
    );
    setSavingProduct(false);
    if (ok) {
      setShowProductModal(false);
    }
  };

  const handleToggleStock = async (item: CatalogItem, checked: boolean) => {
    const updatedItems = app.items.map((i) =>
      i.id === item.id ? { ...i, inStock: checked } : i
    );
    await patchApp(
      { items: updatedItems },
      checked ? "Marked Available in live shop" : "Marked Out of Stock"
    );
  };

  const handleDeleteProduct = async (itemId: string) => {
    const updatedItems = app.items.filter((i) => i.id !== itemId);
    await patchApp({ items: updatedItems }, "Product removed from shop");
    setConfirmDeleteId(null);
  };

  const handleOrderAction = async (orderCode: string, action: string) => {
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderCode, action }),
    });
    const data = await res.json();
    if (res.ok && data.order) {
      setOrders((prev) =>
        prev.map((o) => (o.orderCode === orderCode ? data.order : o))
      );
      showToast(`Order ${orderCode} updated!`);
    }
  };

  const handleSaveShopInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    await patchApp(
      {
        title: shopTitle.trim() || app.title,
        tagline: shopTagline.trim() || app.tagline,
        location: shopLocation.trim() || app.location,
        bkashNumber: shopBkash.trim() || app.bkashNumber,
        whatsappNumber: shopWhatsapp.trim() || app.whatsappNumber,
        deliveryNote: shopDelivery.trim() || app.deliveryNote,
      },
      "Shop settings saved & live!"
    );
    setSavingSettings(false);
  };

  const totalRevenue = orders.reduce((acc, o) => acc + o.totalAmount, 0);
  const pendingOrdersCount = orders.filter(
    (o) => !o.courierTrackingId && o.orderStatus !== "delivered"
  ).length;

  return (
    <div className="min-h-[100dvh] text-slate-900 pb-16">
      {/* Toast */}
      {toast && (
        <div className="fixed top-[calc(env(safe-area-inset-top)+4.5rem)] left-1/2 -translate-x-1/2 z-[60] animate-rise-in">
          <div className="glass-dark rounded-full pl-3 pr-4 py-2.5 text-white text-[13px] font-medium flex items-center gap-2 whitespace-nowrap">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {toast}
          </div>
        </div>
      )}

      {/* App bar */}
      <header className="sticky top-0 z-30 glass-strong hairline-b pt-safe">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-[60px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <a
              href="/"
              className="w-10 h-10 rounded-2xl brand-hero flex items-center justify-center text-white font-bold shrink-0"
            >
              {app.title.charAt(0)}
            </a>
            <div className="min-w-0">
              <p className="font-semibold text-[15px] tracking-tight text-slate-900 truncate">
                {app.title}
              </p>
              <p className="text-[11px] text-slate-500">Shop manager</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-label="Copy shop link"
              onClick={() => {
                navigator.clipboard.writeText(storefrontUrl);
                showToast("Shop link copied!");
              }}
              className="pressable w-10 h-10 rounded-full bg-slate-900/[0.05] hover:bg-slate-900/10 flex items-center justify-center text-slate-700"
            >
              <Copy className="w-[18px] h-[18px]" />
            </button>
            <a
              href={`/m/${app.slug}?design=1`}
              aria-label="Store design"
              className="pressable inline-flex items-center gap-1.5 h-10 w-10 sm:w-auto sm:px-4 justify-center rounded-full bg-brand-50 border border-brand-100 text-brand-700 text-[13px] font-semibold"
            >
              <Palette className="w-4 h-4" />
              <span className="hidden sm:inline">Store design</span>
            </a>
            <a
              href={`/m/${app.slug}`}
              className="pressable inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-brand-600 text-white text-[13px] font-semibold"
            >
              <span className="hidden min-[400px]:inline">Live shop</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </header>

      {/* Metrics */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-4">
        <div className="brand-hero rounded-[28px] p-5 text-white relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full border border-white/10" />
          <p className="text-[12px] text-cyan-50/70">Total sales</p>
          <p className="text-[34px] font-bold tracking-tight leading-tight tabular-nums">
            ৳{totalRevenue.toLocaleString("en-IN")}
          </p>
          <div className="grid grid-cols-2 gap-2 mt-4">
            <div className="bg-white/10 backdrop-blur rounded-2xl px-3.5 py-3 border border-white/15">
              <p className="text-[11px] text-cyan-50/70">Pending orders</p>
              <p className="font-semibold text-[17px] mt-0.5 tabular-nums">{pendingOrdersCount}</p>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-2xl px-3.5 py-3 border border-white/15">
              <p className="text-[11px] text-cyan-50/70">Products</p>
              <p className="font-semibold text-[17px] mt-0.5 tabular-nums">{app.items.length}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Tabbed Workspace */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 mt-4">
        <Tabs defaultValue="products" className="w-full">
          <div className="sticky top-[calc(env(safe-area-inset-top)+60px)] z-20 -mx-4 px-4 sm:-mx-6 sm:px-6 py-2">
            <TabsList className="grid w-full grid-cols-3 glass-strong">
              <TabsTrigger value="products">
                Products <span className="opacity-50 tabular-nums">{app.items.length}</span>
              </TabsTrigger>
              <TabsTrigger value="orders">
                Orders <span className="opacity-50 tabular-nums">{orders.length}</span>
              </TabsTrigger>
              <TabsTrigger value="settings">Shop & QR</TabsTrigger>
            </TabsList>
          </div>

          {/* TAB 1: PRODUCTS */}
          <TabsContent value="products" className="space-y-4">
            <Button
              variant="royal"
              size="lg"
              onClick={openAddProduct}
              className="w-full"
            >
              <Plus className="w-5 h-5" /> Add New Product or Offer
            </Button>

            {app.items.length === 0 ? (
              <Card className="p-10 text-center">
                <ImagePlus className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="font-bold text-slate-800">No products yet</p>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Tap the button above to upload a photo or pick a quick preset.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {app.items.map((item) => {
                  const isAvailable = item.inStock !== false;
                  const imgSrc =
                    item.imageUrl ||
                    getDefaultProductImage(app.category, item.name);
                  return (
                    <Card
                      key={item.id}
                      className={`p-3.5 space-y-3 ${
                        !isAvailable ? "opacity-80" : ""
                      }`}
                    >
                      <div className="flex gap-3">
                        <img
                          src={imgSrc}
                          alt={item.name}
                          className="w-20 h-20 rounded-2xl object-cover bg-slate-900/[0.05] shrink-0 border border-slate-900/[0.06]"
                        />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-slate-900 text-xs sm:text-sm line-clamp-2">
                            {item.name}
                          </h3>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                            {item.description}
                          </p>
                          <div className="mt-2 flex items-center flex-wrap gap-1.5">
                            <span className="font-bold text-slate-900 text-sm">
                              ৳{item.price}
                            </span>
                            <span className="text-xs text-slate-500">
                              Group: ৳{item.groupPrice}
                            </span>
                            {item.badge && (
                              <Badge variant="destructive" className="text-[10px]">
                                {item.badge}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-slate-900/[0.06] flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <Switch
                            checked={isAvailable}
                            onCheckedChange={(checked) =>
                              handleToggleStock(item, checked)
                            }
                          />
                          <span className="text-xs font-bold text-slate-700">
                            {isAvailable ? "Available" : "Out of Stock"}
                          </span>
                        </label>

                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => openEditProduct(item)}
                          >
                            Edit
                          </Button>
                          {confirmDeleteId === item.id ? (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDeleteProduct(item.id)}
                            >
                              Confirm
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-rose-600 border-rose-200 hover:bg-rose-50"
                              onClick={() => setConfirmDeleteId(item.id)}
                            >
                              Delete
                            </Button>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* TAB 2: ORDERS */}
          <TabsContent value="orders" className="space-y-3">
            {orders.length === 0 ? (
              <Card className="p-10 text-center">
                <p className="font-bold text-slate-800 text-sm">
                  No orders received yet
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Share your shop link to start receiving bKash and Cash on
                  Delivery orders.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {orders.map((ord) => (
                  <Card key={ord.orderCode} className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-brand-700 text-sm">
                          {ord.orderCode}
                        </span>
                        <Badge variant="outline">{ord.orderStatus}</Badge>
                      </div>
                      <span className="font-bold text-slate-900">
                        ৳{ord.totalAmount}
                      </span>
                    </div>

                    <div className="bg-slate-900/[0.035] rounded-2xl p-2.5 border border-slate-900/[0.06] space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs sm:text-sm">
                          {ord.buyerName}
                        </span>
                        <span className="text-xs font-bold text-slate-900">
                          {ord.buyerPhone}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {ord.deliveryAddress}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-700 truncate">
                        {ord.items
                          .map((i) => `${i.qty}x ${i.name}`)
                          .join(", ")}
                      </p>
                      {ord.bkashTrxId ? (
                        <Badge variant="bkash">bKash: {ord.bkashTrxId}</Badge>
                      ) : (
                        <Badge variant="warning">COD</Badge>
                      )}
                    </div>

                    {ord.courierTrackingId && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-3 py-2 text-xs font-bold text-emerald-800">
                        Steadfast Booked • {ord.courierTrackingId}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {ord.paymentStatus === "pending_verification" ? (
                        <Button
                          size="sm"
                          onClick={() =>
                            handleOrderAction(ord.orderCode, "verify_payment")
                          }
                        >
                          Approve Payment
                        </Button>
                      ) : (
                        <Button variant="outline" size="sm" disabled>
                          <Check className="w-3.5 h-3.5 text-brand-600" />
                          Payment Approved
                        </Button>
                      )}

                      {!ord.courierTrackingId ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            handleOrderAction(ord.orderCode, "dispatch_courier")
                          }
                        >
                          <Truck className="w-3.5 h-3.5" /> Book Courier
                        </Button>
                      ) : (
                        <Button variant="secondary" size="sm" asChild>
                          <a
                            href={buildBuyerWhatsAppUrl(ord)}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* TAB 3: SHOP & QR */}
          <TabsContent value="settings">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card className="lg:col-span-7 p-5">
                <form onSubmit={handleSaveShopInfo} className="space-y-3.5">
                  <h3 className="font-bold text-slate-900 text-sm">
                    Shop Details & Design Layout
                  </h3>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Shop Name
                    </label>
                    <Input
                      value={shopTitle}
                      onChange={(e) => setShopTitle(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tagline / Short Bio
                    </label>
                    <Input
                      value={shopTagline}
                      onChange={(e) => setShopTagline(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Location / Area
                      </label>
                      <Input
                        value={shopLocation}
                        onChange={(e) => setShopLocation(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        bKash Number
                      </label>
                      <Input
                        value={shopBkash}
                        onChange={(e) => setShopBkash(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        WhatsApp Number
                      </label>
                      <Input
                        value={shopWhatsapp}
                        onChange={(e) => setShopWhatsapp(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Delivery Note
                      </label>
                      <Input
                        value={shopDelivery}
                        onChange={(e) => setShopDelivery(e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Customer App Catalog Layout
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(["grid", "list"] as LayoutMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() =>
                            patchApp(
                              { layoutMode: mode },
                              `Layout switched to ${mode}!`
                            )
                          }
                          className={`p-3 rounded-2xl border text-left transition-all ${
                            app.layoutMode === mode
                              ? "border-slate-900 bg-brand-50"
                              : "border-slate-900/[0.08] bg-white"
                          }`}
                        >
                          <span className="text-xs font-bold text-brand-800 block capitalize">
                            {mode === "grid"
                              ? "2-Column Photo Grid"
                              : "Clean List View"}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {mode === "grid"
                              ? "Best for cakes, fashion & gifts"
                              : "Best for food menus & groceries"}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button
                    type="submit"
                    variant="royal"
                    disabled={savingSettings}
                    className="w-full"
                  >
                    {savingSettings ? "Saving..." : "Save Shop Settings"}
                  </Button>
                </form>
              </Card>

              <Card
                id="printable-qr-poster"
                className="lg:col-span-5 p-5 border border-brand-100 text-center space-y-3 h-fit"
              >
                <Badge>SCAN TO ORDER ONLINE</Badge>
                <h4 className="font-bold text-slate-900 text-base">
                  {app.title}
                </h4>
                <p className="text-xs text-slate-500">{app.location}</p>
                <div className="inline-block p-2 bg-white border border-slate-900/[0.06] rounded-2xl">
                  <QRCodeSVG
                    value={storefrontUrl}
                    size={160}
                    fgColor="#0F172A"
                  />
                </div>
                <p className="text-[11px] font-semibold text-slate-600">
                  No App Install Needed • Pay with{" "}
                  <span className="text-bkash-600 font-bold">bKash</span>{" "}
                  or Cash
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button size="sm" onClick={() => window.print()}>
                    Print Standee
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(storefrontUrl);
                      showToast("Shop link copied!");
                    }}
                  >
                    Copy Link
                  </Button>
                </div>
                <SaveQrImageButton
                  url={storefrontUrl}
                  title={app.title}
                  subtitle={app.location}
                  label="Save QR as image"
                  className="w-full h-10 text-[13px]"
                />
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Add / Edit Product Dialog (Photo Upload + 6 Presets) */}
      <Dialog open={showProductModal} onOpenChange={setShowProductModal}>
        <DialogContent>
          <form onSubmit={handleSaveProduct} className="space-y-4">
            <DialogHeader>
              <DialogTitle>
                {editingItemId ? "Edit Product & Offer" : "Add New Product"}
              </DialogTitle>
            </DialogHeader>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Product Photo
              </label>
              <div className="flex items-center gap-3">
                <img
                  src={prodImageUrl || PHOTO_PRESETS[0].url}
                  alt="Preview"
                  className="w-20 h-20 rounded-2xl object-cover border border-brand-100 shrink-0"
                />
                <div className="flex-1 space-y-1.5">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-brand-50 hover:bg-cyan-500/15 text-brand-700 border border-brand-100 text-xs font-bold">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingImage
                      ? "Uploading..."
                      : "Upload Photo from Phone"}
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Upload up to 5 photos or tap presets below:
                  </p>
                  {uploadError && (
                    <p className="text-xs font-semibold text-rose-600">
                      {uploadError}
                    </p>
                  )}
                </div>
              </div>

              {prodImages.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2.5">
                  {prodImages.map((url, idx) => (
                    <div
                      key={idx}
                      className="relative w-14 h-14 rounded-2xl overflow-hidden border border-brand-100"
                    >
                      <img
                        src={url}
                        alt={`Gallery ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setProdImages((prev) => {
                            const next = prev.filter((_, i) => i !== idx);
                            setProdImageUrl(next[0] || "");
                            return next;
                          });
                        }}
                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-slate-900/80 text-white text-[10px] font-bold flex items-center justify-center"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-6 gap-1.5 mt-2.5">
                {PHOTO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setProdImageUrl(preset.url);
                      setProdImages((prev) =>
                        Array.from(new Set([preset.url, ...prev])).slice(0, 5)
                      );
                    }}
                    title={preset.name}
                    className={`rounded-2xl overflow-hidden border aspect-square bg-slate-900/[0.05] ${
                      prodImageUrl === preset.url
                        ? "border-brand-600"
                        : "border-transparent hover:border-brand-200"
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Product Title *
              </label>
              <Input
                required
                placeholder="e.g. Chocolate Truffle Cake (1 lb)"
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Simple Description
              </label>
              <Textarea
                rows={2}
                placeholder="Describe taste, size, weight or fabric clearly..."
                value={prodDesc}
                onChange={(e) => setProdDesc(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Regular (৳) *
                </label>
                <Input
                  required
                  type="number"
                  min="1"
                  value={prodPrice}
                  onChange={(e) => {
                    const val = e.target.value;
                    setProdPrice(val);
                    if (!editingItemId && val) {
                      setProdGroupPrice(
                        String(Math.max(1, Math.round(Number(val) * 0.8)))
                      );
                    }
                  }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-brand-700 mb-1">
                  Group Deal (৳)
                </label>
                <Input
                  type="number"
                  min="1"
                  value={prodGroupPrice}
                  onChange={(e) => setProdGroupPrice(e.target.value)}
                  className="border-brand-200 bg-brand-50/60"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Squad Size
                </label>
                <Input
                  type="number"
                  min="2"
                  value={prodMinGroup}
                  onChange={(e) => setProdMinGroup(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Offer Badge Label
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "None",
                  "20% OFF",
                  "Bestseller",
                  "Hot Deal",
                  "Free Delivery",
                ].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setProdBadge(b)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition-colors ${
                      prodBadge === b
                        ? "bg-rose-600 text-white border-rose-600"
                        : "bg-slate-900/[0.035] text-slate-600 border-slate-900/[0.08]"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <Button
              type="submit"
              variant="royal"
              size="lg"
              disabled={savingProduct || uploadingImage}
              className="w-full"
            >
              {savingProduct
                ? "Saving..."
                : editingItemId
                ? "Save Product Changes"
                : "Publish Product to Live Shop"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
