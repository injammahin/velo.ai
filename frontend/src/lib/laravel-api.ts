import { MiniAppConfig, OrderRecord, TeamBuySession } from "@/types/miniapp";

const LARAVEL_API_URL =
  process.env.LARAVEL_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8001";

const INTERNAL_SECRET =
  process.env.BANGLAOS_INTERNAL_SECRET || "banglaos_internal_dev_secret_2026";

export interface AuthContext {
  email?: string | null;
  name?: string | null;
}

function buildHeaders(auth?: AuthContext, isJson = true): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (isJson) {
    headers["Content-Type"] = "application/json";
  }
  if (auth?.email) {
    headers["X-BanglaOS-Secret"] = INTERNAL_SECRET;
    headers["X-User-Email"] = auth.email.toLowerCase();
    if (auth.name) {
      headers["X-User-Name"] = auth.name;
    }
  }
  return headers;
}

export async function laravelFetch(
  path: string,
  options: RequestInit & { auth?: AuthContext } = {}
): Promise<Response> {
  const { auth, headers, ...rest } = options;
  const isFormData =
    typeof FormData !== "undefined" && rest.body instanceof FormData;

  return fetch(`${LARAVEL_API_URL}${path}`, {
    ...rest,
    cache: "no-store",
    headers: {
      ...buildHeaders(auth, !isFormData),
      ...(headers as Record<string, string> | undefined),
    },
  });
}

export async function fetchAllAppsFromLaravel(params?: {
  q?: string;
  category?: string;
  owner?: string;
}): Promise<MiniAppConfig[]> {
  try {
    const sp = new URLSearchParams();
    if (params?.q) sp.set("q", params.q);
    if (params?.category) sp.set("category", params.category);
    if (params?.owner) sp.set("owner", params.owner);
    const qs = sp.toString();

    const res = await laravelFetch(`/api/apps${qs ? `?${qs}` : ""}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.apps) ? data.apps : [];
  } catch {
    return [];
  }
}

export async function fetchAppDetailFromLaravel(
  slug: string,
  auth?: AuthContext
): Promise<{
  app: MiniAppConfig | null;
  orders: OrderRecord[];
  teamBuys: TeamBuySession[];
}> {
  try {
    const res = await laravelFetch(
      `/api/apps/${encodeURIComponent(slug)}`,
      { auth }
    );
    if (!res.ok) {
      return { app: null, orders: [], teamBuys: [] };
    }
    const data = await res.json();
    return {
      app: data.app || null,
      orders: Array.isArray(data.orders) ? data.orders : [],
      teamBuys: Array.isArray(data.teamBuys) ? data.teamBuys : [],
    };
  } catch {
    return { app: null, orders: [], teamBuys: [] };
  }
}
