/** Uploads one image through our /api/upload proxy and returns its public URL. */
export async function uploadImage(file: File): Promise<string> {
  if (!/^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.type)) {
    throw new Error("Please choose a JPG, PNG, WebP or GIF image.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image is too large. Maximum size is 5 MB.");
  }
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) throw new Error(data.error || "Upload failed. Please try again.");
  return data.url as string;
}
