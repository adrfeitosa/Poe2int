import type { CurrencyId, EconomyRates, ItemData } from "../types";
import { scoreItem } from "./orio";

export const DEFAULT_ECONOMY_RATES: EconomyRates = {
  divineToEx: 150,
  chaosToEx: 4,
  regalToEx: 0.25,
  alchemyToEx: 0.5,
  vaalToEx: 1.5,
  source: "default",
  updatedAt: 0
};

export const DEFAULT_FARM_EX_PER_HOUR = 35;

export function formatFarmTime(exAmount: number, exPerHour = DEFAULT_FARM_EX_PER_HOUR): string {
  const rate = Number.isFinite(exPerHour) && exPerHour > 0 ? exPerHour : DEFAULT_FARM_EX_PER_HOUR;
  const ex = Math.max(0, exAmount);
  if (ex === 0) return "0 min";
  const hours = ex / rate;
  if (hours < 1) {
    const mins = Math.max(1, Math.round(hours * 60));
    return `~${mins} min`;
  }
  if (hours < 10) return `~${hours.toFixed(1)}h`;
  return `~${Math.round(hours)}h`;
}

export const CURRENCY_META: Record<CurrencyId, { label: string; short: string; rateKey: keyof Pick<EconomyRates, "divineToEx" | "chaosToEx" | "regalToEx" | "alchemyToEx" | "vaalToEx"> | null }> = {
  exalted: { label: "Exalted Orb", short: "Ex", rateKey: null },
  divine: { label: "Divine Orb", short: "Div", rateKey: "divineToEx" },
  chaos: { label: "Chaos Orb", short: "c", rateKey: "chaosToEx" },
  vaal: { label: "Vaal Orb", short: "Vaal", rateKey: "vaalToEx" },
  alchemy: { label: "Orb of Alchemy", short: "Alch", rateKey: "alchemyToEx" },
  regal: { label: "Regal Orb", short: "Regal", rateKey: "regalToEx" }
};

export function currencyToEx(id: CurrencyId, rates: EconomyRates): number {
  if (id === "exalted") return 1;
  const key = CURRENCY_META[id].rateKey;
  if (!key) return 1;
  const val = Number(rates[key]);
  return Number.isFinite(val) && val > 0 ? val : DEFAULT_ECONOMY_RATES[key];
}

export function convertCurrency(amount: number, from: CurrencyId, to: CurrencyId, rates: EconomyRates): number {
  if (!Number.isFinite(amount)) return 0;
  const inEx = amount * currencyToEx(from, rates);
  return inEx / currencyToEx(to, rates);
}

export function formatCurrencyAmount(amount: number, currency: CurrencyId): string {
  const short = CURRENCY_META[currency].short;
  if (!Number.isFinite(amount) || amount === 0) return `0 ${short}`;
  if (Math.abs(amount) >= 100) return `${Math.round(amount).toLocaleString("pt-BR")} ${short}`;
  if (Math.abs(amount) >= 10) return `${amount.toFixed(1)} ${short}`;
  return `${amount.toFixed(2)} ${short}`;
}

export function formatExWithDiv(exAmount: number, rates: EconomyRates): string {
  const ex = Math.max(0, Math.round(exAmount));
  const div = convertCurrency(ex, "exalted", "divine", rates);
  if (div >= 0.5) return `${ex} Ex (≈ ${div.toFixed(2)} Div)`;
  return `${ex} Ex (${(div).toFixed(2)} Div)`;
}

export interface EstimatedPriceBand {
  minEx: number;
  maxEx: number;
  label: string;
}

// Estimativa heurística de faixa de valor em Exalted/Divine baseada no score de mods e raridade
export function estimateItemValue(item: ItemData | null | undefined, slotKey: string, rates: EconomyRates): EstimatedPriceBand {
  if (!item) return { minEx: 0, maxEx: 0, label: "–" };
  const s = scoreItem(item, slotKey);
  let minEx = 1;
  let maxEx = 3;
  if (item.r === "UNIQUE") {
    if (s >= 180) { minEx = Math.round(rates.divineToEx * 1); maxEx = Math.round(rates.divineToEx * 4); }
    else if (s >= 120) { minEx = 25; maxEx = Math.round(rates.divineToEx * 0.8); }
    else { minEx = 1; maxEx = 12; }
  } else if (s >= 220) { minEx = Math.round(rates.divineToEx * 1.2); maxEx = Math.round(rates.divineToEx * 3.5); }
  else if (s >= 170) { minEx = 40; maxEx = Math.round(rates.divineToEx * 0.9); }
  else if (s >= 130) { minEx = 15; maxEx = 45; }
  else if (s >= 90) { minEx = 5; maxEx = 18; }
  else if (s >= 50) { minEx = 2; maxEx = 6; }

  const minDiv = convertCurrency(minEx, "exalted", "divine", rates);
  const maxDiv = convertCurrency(maxEx, "exalted", "divine", rates);
  const label = maxEx >= rates.divineToEx * 0.6
    ? `${minDiv.toFixed(1)}–${maxDiv.toFixed(1)} Div (${minEx}–${maxEx} Ex)`
    : `${minEx}–${maxEx} Ex`;
  return { minEx, maxEx, label };
}

export function parseCurrencyQuery(text: string): { amount: number; from: CurrencyId; to: CurrencyId } | null {
  const low = text.toLowerCase();
  if (!/(quanto|vale|conver|em\s+(?:ex|div|chaos|caos|regal|alch|vaal)|=)/i.test(low)) return null;
  const numMatch = low.match(/(\d+(?:[.,]\d+)?)/);
  if (!numMatch) return null;
  const amount = parseFloat(numMatch[1].replace(",", "."));
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const detect = (frag: string): CurrencyId | null => {
    if (/\b(div|divine|divina|divino)\b/.test(frag)) return "divine";
    if (/\b(ex|exalt|exalted|exaltado|exaltada)\b/.test(frag)) return "exalted";
    if (/\b(chaos|caos)\b/.test(frag)) return "chaos";
    if (/\b(regal|régio)\b/.test(frag)) return "regal";
    if (/\b(alch|alchemy|alquimia)\b/.test(frag)) return "alchemy";
    if (/\b(vaal)\b/.test(frag)) return "vaal";
    return null;
  };

  const parts = low.split(/\s+(?:em|para|to|in|->|=)\s+/);
  if (parts.length >= 2) {
    const from = detect(parts[0]);
    const to = detect(parts[1]);
    if (from && to && from !== to) return { amount, from, to };
  }
  const single = detect(low);
  if (single === "divine") return { amount, from: "divine", to: "exalted" };
  if (single === "exalted") return { amount, from: "exalted", to: "divine" };
  if (single === "chaos") return { amount, from: "chaos", to: "exalted" };
  return null;
}

// Consulta taxas ao vivo na API pública de economia do poe.ninja (com fallback gracioso se bloqueado por CORS)
export async function fetchNinjaEconomyRates(league: string, current: EconomyRates): Promise<{ rates: EconomyRates; live: boolean }> {
  const candidates = [
    `https://poe.ninja/poe2/api/economy/exchange/current/overview?league=${encodeURIComponent(league)}&type=Currency`,
    `https://poe.ninja/api/data/currencyoverview?league=${encodeURIComponent(league)}&type=Currency`
  ];
  for (const url of candidates) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json() as {
        lines?: Array<{ id?: string; currencyTypeName?: string; primaryValue?: number; chaosEquivalent?: number }>;
        items?: Array<{ id?: string; name?: string }>;
        core?: { primary?: string; rates?: Record<string, number> };
      };
      const next: EconomyRates = { ...current };
      let hit = false;
      if (Array.isArray(data.lines)) {
        for (const l of data.lines) {
          const nm = String(l.currencyTypeName ?? l.id ?? "").toLowerCase();
          const val = Number(l.primaryValue ?? l.chaosEquivalent ?? 0);
          if (!Number.isFinite(val) || val <= 0) continue;
          if (nm.includes("divine")) { next.divineToEx = Math.round(val * 100) / 100; hit = true; }
          else if (nm.includes("chaos")) { next.chaosToEx = Math.round(val * 100) / 100; hit = true; }
          else if (nm.includes("regal")) { next.regalToEx = Math.round(val * 100) / 100; hit = true; }
          else if (nm.includes("alchemy")) { next.alchemyToEx = Math.round(val * 100) / 100; hit = true; }
          else if (nm.includes("vaal")) { next.vaalToEx = Math.round(val * 100) / 100; hit = true; }
        }
      }
      if (hit) {
        next.source = "poe.ninja";
        next.updatedAt = Date.now();
        return { rates: next, live: true };
      }
    } catch {
      // Tenta próximo endpoint ou cai no fallback
    }
  }
  return { rates: current, live: false };
}
