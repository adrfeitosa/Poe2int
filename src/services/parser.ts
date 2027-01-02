import { DEFAULT_LEAGUE } from "../data/slots";
import type { CharacterStats, ItemData, PurchaseHint, QuestRewardState, Rarity } from "../types";

export function decodeHtml(s: string): string {
  return String(s || "")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

export function extractLeagueFromUrl(url: string): string {
  const s = url.toLowerCase();
  if (s.includes("conquerorsofwraeclast") || s.includes("conquerors")) return "Conquerors of Wraeclast";
  if (s.includes("standard")) return "Standard";
  if (s.includes("hardcore")) return "Hardcore";
  if (s.includes("dawn")) return "Dawn of the Hunt";
  return DEFAULT_LEAGUE;
}

export async function decompressPoB(rawText: string): Promise<string> {
  const cleaned = rawText.replace(/\s/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (cleaned.length < 20) throw new Error("Código PoB muito curto ou vazio.");
  const binary = atob(cleaned);
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  for (const fmt of ["deflate", "deflate-raw"] as const) {
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(fmt));
      const text = await new Response(stream).text();
      if (text && text.includes("<PathOfBuilding")) return text;
    } catch {
      // Tenta próximo formato
    }
  }
  throw new Error("Não foi possível descomprimir o código PoB.");
}

const RARITY_MAP: Record<string, Rarity> = {
  UNIQUE: "UNIQUE", "ÚNICO": "UNIQUE",
  RARE: "RARE", RARO: "RARE",
  MAGIC: "MAGIC", "MÁGICO": "MAGIC",
  NORMAL: "NORMAL"
};

export function parseItemText(raw: string): ItemData {
  const lines = decodeHtml(raw).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const rRaw = (lines[0] ?? "").replace(/^(Rarity|Raridade):\s*/i, "").toUpperCase();
  const r: Rarity = RARITY_MAP[rRaw] ?? "NORMAL";
  const sepIdx = lines.findIndex(s => /^Implicits:/i.test(s) || /^-{4,}$/.test(s));
  const modStart = sepIdx >= 0 ? sepIdx + 1 : 2;
  const baseLine = lines[2] ?? "";
  return {
    r,
    n: lines[1] || "Item",
    b: /^(Unique ID|Base Type|Item Class|---)/i.test(baseLine) ? "" : baseLine,
    m: lines.slice(modStart)
      .filter(s => s && !s.startsWith("<") && !/^-{3,}$/.test(s) && !/^(Level|Item Level|Str|Dex|Int|Quality|Sockets|Armour|Evasion|Energy Shield|Requires):/i.test(s))
      .map(s => s.replace(/\{[^}]*\}/g, "").trim())
      .filter(Boolean)
      .slice(0, 16)
  };
}

export function buildPurchases(c: CharacterStats, penalty = 0): PurchaseHint[] {
  const out: PurchaseHint[] = [];
  const hasMod = (slot: string, re: RegExp) =>
    Boolean(c.itens?.[slot]?.m?.some(s => re.test(s)));

  if (c.itens?.Boots && !hasMod("Boots", /Movement Speed|Velocidade de Movimento/i)) {
    out.push({ icon: "boot", text: "Botas com velocidade de movimento e vida", priority: "high", slot: "Boots" });
  }
  const checks: [number | null, string, string][] = [
    [c.fogo, "fogo", "Ring"],
    [c.gelo, "gelo", "Ring"],
    [c.raio, "raio", "Belt"]
  ];
  for (const [raw, label, slot] of checks) {
    if (raw !== null && Number.isFinite(raw)) {
      const eff = raw + penalty;
      if (eff < 75) out.push({ icon: "shield", text: `Resistência a ${label}: faltam ${75 - eff}%`, priority: "high", slot });
    }
  }
  if (c.caos !== null && Number.isFinite(c.caos) && c.caos + penalty < 30) {
    out.push({ icon: "ring", text: `Resistência a caos: ${c.caos + penalty}% (meta 30%+)`, priority: "normal", slot: "Ring" });
  }
  return out.slice(0, 5);
}

export function analyzePoBXml(xml: string, oldChar?: CharacterStats, penalty = 0): CharacterStats {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  if (doc.querySelector("parsererror")) throw new Error("XML inválido dentro do código PoB.");
  const buildEl = doc.querySelector("Build");
  if (!buildEl) throw new Error("Bloco <Build> não encontrado.");

  const statMap = new Map<string, number>();
  doc.querySelectorAll("Build > PlayerStat").forEach(el => {
    const k = el.getAttribute("stat");
    const v = parseFloat(el.getAttribute("value") ?? "");
    if (k && Number.isFinite(v)) statMap.set(k, Math.round(v));
  });
  const st = (k: string): number | null => (statMap.has(k) ? (statMap.get(k) ?? null) : null);
  const level = parseInt(buildEl.getAttribute("level") ?? "", 10);
  if (!Number.isFinite(level) || st("Life") === null) throw new Error("Faltam nível ou vida no código PoB.");

  const rawItems: Record<string, string> = {};
  doc.querySelectorAll("Items > Item").forEach(el => {
    const id = el.getAttribute("id");
    if (id) rawItems[id] = el.textContent ?? "";
  });

  const itens: Record<string, ItemData> = {};
  doc.querySelectorAll("Items > ItemSet > Slot, Items > Slot").forEach(el => {
    const name = el.getAttribute("name");
    const id = el.getAttribute("itemId");
    if (name && id && id !== "0" && rawItems[id] && !itens[name]) {
      itens[name] = parseItemText(rawItems[id]);
    }
  });

  const joias: ItemData[] = [];
  doc.querySelectorAll("Tree > Spec > Sockets > Socket").forEach(el => {
    const id = el.getAttribute("itemId");
    if (id && id !== "0" && rawItems[id]) joias.push(parseItemText(rawItems[id]));
  });

  const specEl = doc.querySelector("Tree > Spec");
  const nodesAttr = specEl?.getAttribute("nodes") ?? "";
  const passivas = nodesAttr ? nodesAttr.split(",").filter(Boolean).length : null;

  const gemas: string[][] = [];
  doc.querySelectorAll("Skills > SkillSet > Skill, Skills > Skill").forEach(sk => {
    const list: string[] = [];
    sk.querySelectorAll("Gem").forEach(g => {
      const nm = g.getAttribute("nameSpec") || g.getAttribute("skillId") || "";
      if (nm) list.push(nm);
    });
    if (list.length) gemas.push(list);
  });

  const ascPtsRaw = parseInt(buildEl.getAttribute("ascendancyPoints") ?? "", 10);
  const c: CharacterStats = {
    nivel: level,
    classe: buildEl.getAttribute("ascendClassName") || buildEl.getAttribute("className") || "",
    baseClasse: buildEl.getAttribute("className") || "",
    ascPoints: Number.isFinite(ascPtsRaw) ? ascPtsRaw : null,
    liga: buildEl.getAttribute("league") || oldChar?.liga || DEFAULT_LEAGUE,
    vida: st("Life"),
    mana: st("Mana"),
    escudo: st("EnergyShield"),
    evasao: st("Evasion"),
    armadura: st("Armour"),
    forca: st("Str"),
    destreza: st("Dex"),
    intel: st("Int"),
    espirito: st("Spirit"),
    fogo: st("FireResist"),
    gelo: st("ColdResist"),
    raio: st("LightningResist"),
    caos: st("ChaosResist"),
    passivas,
    itens,
    joias,
    gemas,
    compras: [],
    data: new Date().toLocaleString("pt-BR"),
    quando: Date.now(),
    notas: "",
    hasData: true
  };
  c.compras = buildPurchases(c, penalty);

  if (oldChar?.hasData && oldChar.nivel !== null && oldChar.vida !== null && c.vida !== null) {
    const dn = level - oldChar.nivel;
    const dv = c.vida - oldChar.vida;
    c.notas = `Desde a última leitura: nível ${dn >= 0 ? "+" : ""}${dn}, vida ${dv >= 0 ? "+" : ""}${dv}.`;
  }
  return c;
}

export function matchNinjaRewards(text: string, rewards: QuestRewardState[]): { updated: QuestRewardState[]; matched: number } {
  const low = text.toLowerCase();
  let matched = 0;
  const updated = rewards.map(q => {
    let hit = low.includes(q.name.toLowerCase()) || low.includes(q.nameEn.toLowerCase());
    let opt = q.selectedOption;
    if (q.options) {
      for (const o of q.options) {
        const ptShort = o.label.toLowerCase().split(" (")[0] ?? "";
        if (low.includes(o.en.toLowerCase()) || (ptShort && low.includes(ptShort))) {
          hit = true;
          opt = o.id;
          break;
        }
      }
    }
    if (hit) matched++;
    return hit ? { ...q, done: true, selectedOption: opt } : q;
  });
  return { updated, matched };
}
