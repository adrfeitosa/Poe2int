import type { ItemData } from "../types";
import { store } from "./store";

const SLOT_DIRS: Record<string, string[]> = {
  Helmet: ["Armours/Helmets", "Armours/Helm"],
  "Body Armour": ["Armours/BodyArmours"],
  Gloves: ["Armours/Gloves"],
  Boots: ["Armours/Boots"],
  Belt: ["Belts"],
  Amulet: ["Amulets"],
  "Ring 1": ["Rings"],
  "Ring 2": ["Rings"],
  "Flask 1": ["Flasks"],
  "Flask 2": ["Flasks"],
  "Charm 1": ["Charms", "Flasks"],
  "Charm 2": ["Charms", "Flasks"],
  "Charm 3": ["Charms", "Flasks"],
  "Weapon 1": ["Weapons/OneHandWeapons", "Weapons/TwoHandWeapons", "Weapons/Bows", "Weapons/Crossbows", "Weapons/Staves", "Weapons/Wands"],
  "Weapon 2": ["Armours/Shields", "Weapons/OneHandWeapons", "Quivers", "Weapons/Focus"],
  Jewel: ["Jewels"]
};

export function cleanItemName(name: string): string {
  return String(name || "").replace(/\s*\(.*?\)\s*/g, "").trim();
}

export function slugifyItem(name: string): string {
  return cleanItemName(name)
    .replace(/['’]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function poe2dbPageUrl(item: ItemData | null): string {
  const lang = store.state.lang === "en" ? "us" : "br";
  if (!item) return `https://poe2db.tw/${lang}/`;
  const target = item.r === "UNIQUE" ? item.n : (item.b || item.n);
  const slug = slugifyItem(target);
  return slug ? `https://poe2db.tw/${lang}/${encodeURIComponent(slug)}` : `https://poe2db.tw/${lang}/`;
}

export function itemCacheKey(item: ItemData, slotKey: string): string {
  const target = item.r === "UNIQUE" ? item.n : (item.b || item.n);
  return `${item.r}|${cleanItemName(target)}|${slotKey.replace(" Swap", "")}`;
}

export function candidateImageUrls(item: ItemData, slotKey: string): string[] {
  const urls: string[] = [];
  if (item.iconUrl) urls.push(item.iconUrl);
  const cached = store.state.poe2db.imgCache[itemCacheKey(item, slotKey)];
  if (cached && cached !== "__none__") urls.push(cached);
  const target = item.r === "UNIQUE" ? item.n : (item.b || item.n);
  const slug = slugifyItem(target);
  const compact = cleanItemName(target).replace(/[^a-zA-Z0-9]/g, "");
  const dirs = SLOT_DIRS[slotKey.replace(" Swap", "")] ?? ["Items"];
  if (slug) {
    for (const dir of dirs) {
      if (item.r === "UNIQUE") {
        urls.push(`https://cdn.poe2db.tw/image/Art/2DItems/${dir}/Uniques/${compact}.webp`);
        urls.push(`https://cdn.poe2db.tw/image/Art/2DItems/${dir}/Uniques/${slug}.webp`);
      }
      urls.push(`https://cdn.poe2db.tw/image/Art/2DItems/${dir}/${compact}.webp`);
      urls.push(`https://cdn.poe2db.tw/image/Art/2DItems/${dir}/${slug}.webp`);
    }
  }
  return [...new Set(urls)];
}

function probeImage(url: string, timeoutMs = 4000): Promise<boolean> {
  return new Promise(resolve => {
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      resolve(ok);
    };
    const timer = window.setTimeout(() => finish(false), timeoutMs);
    img.onload = () => finish(img.naturalWidth > 0);
    img.onerror = () => finish(false);
    img.src = url;
  });
}

async function fetchOgImageViaProxy(item: ItemData): Promise<string | null> {
  const proxy = store.state.poe2db.proxy.trim();
  if (!proxy) return null;
  const target = item.r === "UNIQUE" ? item.n : (item.b || item.n);
  const slug = slugifyItem(target);
  if (!slug) return null;
  try {
    const page = `https://poe2db.tw/us/${encodeURIComponent(slug)}`;
    const res = await fetch(proxy + encodeURIComponent(page));
    if (!res.ok) return null;
    const html = await res.text();
    const match = html.match(/property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
      ?? html.match(/(https:\/\/cdn\.poe2db\.tw\/image\/Art\/2DItems\/[^"'\s)]+\.(?:webp|png))/i);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export async function resolveItemImage(item: ItemData, slotKey: string, force = false): Promise<string | null> {
  const key = itemCacheKey(item, slotKey);
  if (!force && store.state.poe2db.imgCache[key] && store.state.poe2db.imgCache[key] !== "__none__") {
    return store.state.poe2db.imgCache[key];
  }
  if (!force && item.iconUrl) {
    store.state.poe2db.imgCache[key] = item.iconUrl;
    return item.iconUrl;
  }
  if (store.state.poe2db.proxy) {
    const og = await fetchOgImageViaProxy(item);
    if (og && await probeImage(og, 4500)) {
      store.state.poe2db.imgCache[key] = og;
      item.iconUrl = og;
      return og;
    }
  }
  for (const url of candidateImageUrls(item, slotKey)) {
    if (await probeImage(url, 3200)) {
      store.state.poe2db.imgCache[key] = url;
      item.iconUrl = url;
      return url;
    }
  }
  return null;
}

export async function fetchAllEquippedImages(force = false): Promise<{ found: number; total: number }> {
  const c = store.active().char;
  const entries = Object.entries(c.itens);
  const jewels = c.joias.map(j => ["Jewel", j] as const);
  const all = [...entries, ...jewels];
  if (!all.length) return { found: 0, total: 0 };
  let found = 0;
  await Promise.all(all.map(async ([slot, item]) => {
    const url = await resolveItemImage(item, slot, force);
    if (url) found++;
  }));
  store.save(true);
  return { found, total: all.length };
}

export function getPoe2dbStats(): { withImg: number; total: number } {
  const c = store.active().char;
  const items = [...Object.values(c.itens), ...c.joias];
  return { withImg: items.filter(it => Boolean(it.iconUrl)).length, total: items.length };
}

export function clearPoe2dbCache(): void {
  store.state.poe2db.imgCache = {};
  const c = store.active().char;
  for (const it of Object.values(c.itens)) delete it.iconUrl;
  for (const it of c.joias) delete it.iconUrl;
  store.save(true);
}
