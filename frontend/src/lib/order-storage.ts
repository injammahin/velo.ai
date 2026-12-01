export function saveOrderCodeForShop(slug: string, orderCode: string): void {
  if (typeof window === "undefined") return;
  try {
    const key = `banglaos_orders_${slug}`;
    const raw = window.localStorage.getItem(key);
    const list: string[] = raw ? JSON.parse(raw) : [];
    if (!list.includes(orderCode)) {
      list.unshift(orderCode);
      window.localStorage.setItem(key, JSON.stringify(list.slice(0, 50)));
    }
  } catch {
    // Ignore storage errors
  }
}

export function getSavedOrderCodesForShop(slug: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const key = `banglaos_orders_${slug}`;
    const raw = window.localStorage.getItem(key);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
