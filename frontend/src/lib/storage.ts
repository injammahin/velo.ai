import fs from "fs";
import os from "os";
import path from "path";
import { MiniAppConfig, OrderRecord, TeamBuySession } from "@/types/miniapp";

interface LocalDatabase {
  apps: MiniAppConfig[];
  orders: OrderRecord[];
  teamBuys: TeamBuySession[];
}

function resolveDataDir(): string {
  if (process.env.VERCEL === "1" || process.env.VERCEL_ENV) {
    return path.join(os.tmpdir(), "banglaos-data");
  }
  const cwd = process.cwd();
  const rootDir =
    path.basename(cwd) === "standalone" &&
    path.basename(path.dirname(cwd)) === ".next"
      ? path.resolve(cwd, "..", "..")
      : cwd;
  const localDataDir = path.join(rootDir, "data");
  try {
    if (!fs.existsSync(localDataDir)) {
      fs.mkdirSync(localDataDir, { recursive: true });
    }
    fs.accessSync(localDataDir, fs.constants.W_OK);
    return localDataDir;
  } catch {
    return path.join(os.tmpdir(), "banglaos-data");
  }
}

const DATA_DIR = resolveDataDir();
const DB_FILE = path.join(DATA_DIR, "banglaos-db.json");

let memoryFallbackDb: LocalDatabase | null = null;

const SEED_APPS: MiniAppConfig[] = [
  {
    id: "seed-uttara-cakes",
    slug: "uttara-cakes",
    title: "Uttara Velvet & Fudge Bakery",
    tagline: "Freshly baked custom cakes delivered across Uttara & Dhaka in 90 mins",
    category: "Bakery & Food",
    location: "Sector 7, Uttara, Dhaka",
    bkashNumber: "01711000000",
    whatsappNumber: "8801711000000",
    themePreset: "minimal_warm",
    primaryColor: "#e11d48",
    layoutMode: "grid",
    deliveryNote: "Same-day delivery in Uttara (৳60) & Dhaka Metro (৳100)",
    createdAt: new Date().toISOString(),
    items: [
      {
        id: "cake-1",
        name: "Belgian Chocolate Fudge Cake (1 lb)",
        description: "Rich dark ganache layers with roasted hazelnuts and custom message",
        price: 950,
        groupPrice: 760,
        minGroupSize: 3,
        badge: "Bestseller",
      },
      {
        id: "cake-2",
        name: "Classic Red Velvet Cream Cheese (1 lb)",
        description: "Soft crimson sponge with Madagascar vanilla cream cheese frosting",
        price: 1050,
        groupPrice: 840,
        minGroupSize: 3,
        badge: "20% Team Off",
      },
      {
        id: "cake-3",
        name: "Assorted Cupcake Gift Box (6 pcs)",
        description: "2 Chocolate, 2 Red Velvet, 2 Salted Caramel cupcakes",
        price: 550,
        groupPrice: 440,
        minGroupSize: 2,
        badge: "Instant Dispatch",
      },
    ],
  },
  {
    id: "seed-mirpur-biryani",
    slug: "mirpur-kacchi-express",
    title: "Mirpur Royal Kacchi & Tehari",
    tagline: "Authentic Basmati Kacchi cooked in small batches — hot & fresh",
    category: "Restaurant",
    location: "Mirpur 10, Dhaka",
    bkashNumber: "01811000000",
    whatsappNumber: "8801811000000",
    themePreset: "street_food",
    primaryColor: "#d97706",
    layoutMode: "list",
    deliveryNote: "45-minute hot delivery around Mirpur, Pallabi & Kazipara",
    createdAt: new Date().toISOString(),
    items: [
      {
        id: "biryani-1",
        name: "Full Mutton Kacchi Platter (1:1)",
        description: "Basmati rice, tender mutton piece, aloo, borhani & jorda",
        price: 380,
        groupPrice: 310,
        minGroupSize: 3,
        badge: "Hot Now",
      },
      {
        id: "biryani-2",
        name: "Beef Tehari Box + Borhani",
        description: "Mustard-oil spiced chinigura rice with tender beef chunks",
        price: 240,
        groupPrice: 195,
        minGroupSize: 4,
      },
    ],
  },
];

function ensureDb(): LocalDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const initial: LocalDatabase = {
        apps: SEED_APPS,
        orders: [],
        teamBuys: [],
      };
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf-8");
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(raw) as LocalDatabase;
  } catch {
    if (!memoryFallbackDb) {
      memoryFallbackDb = {
        apps: [...SEED_APPS],
        orders: [],
        teamBuys: [],
      };
    }
    return memoryFallbackDb;
  }
}

function writeDb(db: LocalDatabase) {
  memoryFallbackDb = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // Read-only filesystem fallback: keep in-memory copy
  }
}

export function getAllApps(): MiniAppConfig[] {
  return ensureDb().apps;
}

export function getAppBySlug(slug: string): MiniAppConfig | undefined {
  return ensureDb().apps.find((a) => a.slug === slug);
}

export function saveMiniApp(app: MiniAppConfig): MiniAppConfig {
  const db = ensureDb();
  const idx = db.apps.findIndex((a) => a.slug === app.slug);
  if (idx >= 0) {
    db.apps[idx] = app;
  } else {
    db.apps.unshift(app);
  }
  writeDb(db);
  return app;
}

export function getOrdersBySlug(slug: string): OrderRecord[] {
  return ensureDb().orders.filter((o) => o.slug === slug);
}

export function getOrderByCode(orderCode: string): OrderRecord | undefined {
  return ensureDb().orders.find((o) => o.orderCode === orderCode);
}

export function createOrder(order: OrderRecord): OrderRecord {
  const db = ensureDb();
  db.orders.unshift(order);
  writeDb(db);
  return order;
}

export function updateOrder(
  orderCode: string,
  patch: Partial<OrderRecord>
): OrderRecord | undefined {
  const db = ensureDb();
  const idx = db.orders.findIndex((o) => o.orderCode === orderCode);
  if (idx < 0) return undefined;
  db.orders[idx] = { ...db.orders[idx], ...patch };
  writeDb(db);
  return db.orders[idx];
}

export function getTeamBuysBySlug(slug: string): TeamBuySession[] {
  return ensureDb().teamBuys.filter((t) => t.slug === slug);
}

export function getTeamBuyById(id: string): TeamBuySession | undefined {
  return ensureDb().teamBuys.find((t) => t.id === id);
}

export function upsertTeamBuy(session: TeamBuySession): TeamBuySession {
  const db = ensureDb();
  const idx = db.teamBuys.findIndex((t) => t.id === session.id);
  if (idx >= 0) {
    db.teamBuys[idx] = session;
  } else {
    db.teamBuys.unshift(session);
  }
  writeDb(db);
  return session;
}
