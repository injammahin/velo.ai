"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Pencil, Plus, Tags, Trash2, X } from "lucide-react";
import { CatalogItem, MiniAppConfig, ShopCategory } from "@/types/miniapp";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { makeCategoryArt } from "@/lib/shop-art";
import { uploadImage } from "@/lib/upload-image";

/** Current categories: owner-managed list, or the AI-detected names. */
export function getCategories(app: MiniAppConfig): ShopCategory[] {
  if (app.categories?.length) return app.categories;
  return (app.collections || []).map((name) => ({ name, imageUrl: null }));
}

/**
 * Owner-friendly category management: add, rename, change photo, reorder, delete.
 * Renaming/deleting keeps products in sync.
 */
export default function CategoryManager({
  app,
  onSave,
}: {
  app: MiniAppConfig;
  onSave: (patch: { categories: ShopCategory[]; items?: CatalogItem[] }, message: string) => Promise<boolean>;
}) {
  const categories = getCategories(app);
  const [editing, setEditing] = useState<{ index: number | null; name: string; imageUrl: string | null } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const countFor = (name: string) => app.items.filter((i) => i.collection === name).length;
  const uncategorized = app.items.filter((i) => !i.collection || !categories.some((c) => c.name === i.collection)).length;

  const openNew = () => {
    setError("");
    setEditing({ index: null, name: "", imageUrl: null });
  };
  const openEdit = (index: number) => {
    setError("");
    setEditing({ index, name: categories[index].name, imageUrl: categories[index].imageUrl || null });
  };

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !editing) return;
    setUploading(true);
    setError("");
    try {
      const url = await uploadImage(file);
      setEditing((cur) => (cur ? { ...cur, imageUrl: url } : cur));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const saveEditing = async () => {
    if (!editing) return;
    const name = editing.name.trim().slice(0, 40);
    if (!name) {
      setError("Please give the category a name.");
      return;
    }
    const clash = categories.findIndex((c, i) => c.name.toLowerCase() === name.toLowerCase() && i !== editing.index);
    if (clash >= 0) {
      setError("A category with this name already exists.");
      return;
    }
    setSaving(true);
    let next: ShopCategory[];
    let items: CatalogItem[] | undefined;
    if (editing.index === null) {
      next = [...categories, { name, imageUrl: editing.imageUrl }];
    } else {
      const oldName = categories[editing.index].name;
      next = categories.map((c, i) => (i === editing.index ? { name, imageUrl: editing.imageUrl } : c));
      if (oldName !== name) {
        items = app.items.map((it) => (it.collection === oldName ? { ...it, collection: name } : it));
      }
    }
    const ok = await onSave(
      { categories: next, ...(items ? { items } : {}) },
      editing.index === null ? `Category “${name}” added` : "Category updated"
    );
    setSaving(false);
    if (ok) setEditing(null);
  };

  const remove = async (index: number) => {
    const name = categories[index].name;
    const next = categories.filter((_, i) => i !== index);
    const items = app.items.map((it) => (it.collection === name ? { ...it, collection: undefined } : it));
    await onSave({ categories: next, items }, `Category “${name}” deleted`);
    setConfirmDelete(null);
  };

  const move = async (index: number, dir: -1 | 1) => {
    const j = index + dir;
    if (j < 0 || j >= categories.length) return;
    const next = [...categories];
    [next[index], next[j]] = [next[j], next[index]];
    await onSave({ categories: next }, "Category order saved");
  };

  return (
    <div className="space-y-4">
      <div className="soft-card rounded-[24px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
            <Tags className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-[15px] font-semibold text-slate-900">Categories</h3>
            <p className="text-[13px] text-slate-500">
              Group your products (e.g. Boys, Girls). Customers can filter by them in your shop.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="pressable shrink-0 h-11 px-5 rounded-full royal-gradient text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add category
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="soft-card rounded-[24px] p-10 text-center">
          <p className="font-semibold text-slate-900">No categories yet</p>
          <p className="text-[13px] text-slate-500 mt-1">
            Add one to organise your products — your shop will show them as filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {categories.map((c, i) => (
            <div key={c.name} className="soft-card rounded-[22px] p-3 flex items-center gap-3">
              <img
                src={c.imageUrl || makeCategoryArt(c.name, app.template, app.themeColor)}
                alt=""
                className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-slate-900/[0.06]"
              />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-900 text-[15px] truncate">{c.name}</p>
                <p className="text-[12px] text-slate-500">{countFor(c.name)} products</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <div className="flex flex-col">
                  <button
                    type="button"
                    aria-label="Move up"
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                    className="pressable w-7 h-6 rounded-lg text-slate-500 hover:bg-slate-900/[0.05] disabled:opacity-25 flex items-center justify-center"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move down"
                    disabled={i === categories.length - 1}
                    onClick={() => move(i, 1)}
                    className="pressable w-7 h-6 rounded-lg text-slate-500 hover:bg-slate-900/[0.05] disabled:opacity-25 flex items-center justify-center"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  aria-label={`Edit ${c.name}`}
                  onClick={() => openEdit(i)}
                  className="pressable w-9 h-9 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                {confirmDelete === i ? (
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    className="pressable h-9 px-3 rounded-full bg-rose-600 text-white text-[12px] font-semibold"
                  >
                    Delete?
                  </button>
                ) : (
                  <button
                    type="button"
                    aria-label={`Delete ${c.name}`}
                    onClick={() => setConfirmDelete(i)}
                    className="pressable w-9 h-9 rounded-full bg-rose-500/10 text-rose-600 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {uncategorized > 0 && categories.length > 0 && (
        <p className="text-[12px] text-slate-500 px-1">
          {uncategorized} product{uncategorized > 1 ? "s are" : " is"} not in any category — open a product and pick
          a category.
        </p>
      )}

      <Dialog open={Boolean(editing)} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          {editing && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle>{editing.index === null ? "New category" : "Edit category"}</DialogTitle>
              </DialogHeader>

              <div className="flex items-center gap-4">
                <div className="relative w-24 h-24 shrink-0">
                  <img
                    src={editing.imageUrl || makeCategoryArt(editing.name || "?", app.template, app.themeColor)}
                    alt=""
                    className="w-24 h-24 rounded-[22px] object-cover border border-slate-900/[0.06]"
                  />
                  {editing.imageUrl && (
                    <button
                      type="button"
                      aria-label="Remove photo"
                      onClick={() => setEditing((cur) => (cur ? { ...cur, imageUrl: null } : cur))}
                      className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label className="pressable cursor-pointer inline-flex items-center gap-2 h-10 px-4 rounded-full bg-brand-50 border border-brand-100 text-brand-700 text-[13px] font-semibold">
                    <ImagePlus className="w-4 h-4" />
                    {uploading ? "Uploading…" : editing.imageUrl ? "Change photo" : "Add photo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleImage}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[12px] text-slate-500">Optional — we design one for you if empty.</p>
                </div>
              </div>

              <label className="block">
                <span className="text-[12px] font-medium text-slate-600">Category name</span>
                <Input
                  autoFocus
                  maxLength={40}
                  placeholder="e.g. Boys, Party Dress, Cakes"
                  value={editing.name}
                  onChange={(e) => {
                    setEditing((cur) => (cur ? { ...cur, name: e.target.value } : cur));
                    setError("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), saveEditing())}
                  className="mt-1"
                />
              </label>

              {error && <p className="text-[13px] text-rose-600">{error}</p>}

              <button
                type="button"
                disabled={saving || uploading}
                onClick={saveEditing}
                className="pressable w-full h-12 rounded-full royal-gradient text-white font-semibold text-[15px] disabled:opacity-60"
              >
                {saving ? "Saving…" : editing.index === null ? "Add category" : "Save changes"}
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
