import { DEFAULT_LEAGUE } from "../data/slots";
import type {
  AscNode,
  CharacterStats,
  GemDetail,
  ItemData,
  PurchaseHint,
  QuestRewardState,
  Rarity,
  SkillGroup,
  TreeInfo
} from "../types";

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

export function extractNameFromNinjaUrl(url: string): string {
  const m = url.match(/\/character\/([^/?#]+)/i);
  return m ? decodeURIComponent(m[1]) : "";
}

export function extractAccountFromNinjaUrl(url: string): string {
  const m = url.match(/\/profile\/([^/?#]+)/i);
  return m ? decodeURIComponent(m[1]) : "";
}

export function emptyTree(): TreeInfo {
  return {
    totalNodes: null,
    weaponSet1Pts: null,
    weaponSet2Pts: null,
    ascPoints: null,
    keystones: [],
    notables: [],
    masteries: null,
    jewelSockets: null,
    url: "",
    source: ""
  };
}

export function emptySkillGem(name: string, isSupport = false): GemDetail {
  return {
    name,
    level: null,
    quality: null,
    enabled: true,
    isSupport,
    dps: null,
    avgDmg: null,
    castSpeed: null,
    critChance: null,
    spirit: null
  };
}

export function normalizeLegacyGems(gemas: string[][]): SkillGroup[] {
  return gemas
    .filter(g => Array.isArray(g) && g.length > 0 && Boolean(g[0]))
    .map((g, i) => ({
      id: `sk_${i}_${g[0]}`,
      slot: "",
      enabled: true,
      active: emptySkillGem(g[0], false),
      supports: g.slice(1).map(nm => emptySkillGem(nm, true)),
      dps: null,
      avgDmg: null,
      castSpeed: null,
      critChance: null
    }));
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
      // tenta próximo formato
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

export function effectiveResPenalty(c: Pick<CharacterStats, "resIncludesPenalty">, penalty = 0): number {
  if (c.resIncludesPenalty) return 0;
  return Number.isFinite(Number(penalty)) ? Number(penalty) : 0;
}

export function buildPurchases(c: CharacterStats, penalty = 0): PurchaseHint[] {
  const out: PurchaseHint[] = [];
  const pen = effectiveResPenalty(c, penalty);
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
      const eff = raw + pen;
      if (eff < 75) out.push({ icon: "shield", text: `Resistência a ${label}: faltam ${75 - eff}%`, priority: "high", slot });
    }
  }
  if (c.caos !== null && Number.isFinite(c.caos) && c.caos + pen < 30) {
    out.push({ icon: "ring", text: `Resistência a caos: ${c.caos + pen}% (meta 30%+)`, priority: "normal", slot: "Ring" });
  }
  return out.slice(0, 5);
}

function numAttr(el: Element | null, attr: string): number | null {
  if (!el) return null;
  const v = el.getAttribute(attr);
  if (v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function analyzePoBXml(xml: string, oldChar?: CharacterStats, penalty = 0, ninjaUrl = ""): CharacterStats {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  if (doc.querySelector("parsererror")) throw new Error("XML inválido dentro do código PoB.");
  const buildEl = doc.querySelector("Build");
  if (!buildEl) throw new Error("Bloco <Build> não encontrado.");

  const statMap = new Map<string, number>();
  doc.querySelectorAll("Build > PlayerStat").forEach(el => {
    const k = el.getAttribute("stat");
    const v = parseFloat(el.getAttribute("value") ?? "");
    if (k && Number.isFinite(v)) statMap.set(k, v);
  });
  const stInt = (k: string): number | null => (statMap.has(k) ? Math.round(statMap.get(k)!) : null);
  const stNum = (k: string): number | null => (statMap.has(k) ? statMap.get(k)! : null);

  const level = parseInt(buildEl.getAttribute("level") ?? "", 10);
  if (!Number.isFinite(level) || stInt("Life") === null) throw new Error("Faltam nível ou vida no código PoB.");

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
  const splitIds = (raw: string | null | undefined) => (raw ? raw.split(",").map(s => s.trim()).filter(Boolean) : []);
  const nodesRaw = splitIds(specEl?.getAttribute("nodes"));
  const set1Ids = splitIds(specEl?.getAttribute("weaponSet1") ?? specEl?.getAttribute("nodeSet1"));
  const set2Ids = splitIds(specEl?.getAttribute("weaponSet2") ?? specEl?.getAttribute("nodeSet2"));
  const ascIds = splitIds(specEl?.getAttribute("ascendancyNodes"));
  const ascIdSet = new Set(ascIds);
  const allIdSet = new Set<string>([...nodesRaw, ...set1Ids, ...set2Ids, ...ascIds]);
  const passiveIdSet = new Set<string>([...nodesRaw, ...set1Ids, ...set2Ids].filter(id => !ascIdSet.has(id)));
  const nodeList = Array.from(allIdSet);
  const passiveCount = passiveIdSet.size || nodesRaw.length || null;
  const masteryAttr = specEl?.getAttribute("masteryEffects") ?? "";
  const masteries = masteryAttr ? masteryAttr.split("},{").filter(Boolean).length : null;
  const keystonesAttr = specEl?.getAttribute("keystones") ?? "";
  const notablesAttr = specEl?.getAttribute("notables") ?? "";
  const ascPtsRaw = parseInt(buildEl.getAttribute("ascendancyPoints") ?? "", 10);
  const ascPoints = Number.isFinite(ascPtsRaw) ? ascPtsRaw : (ascIds.length ? Math.min(8, ascIds.length) : null);

  const mainGroupIdx = parseInt(buildEl.getAttribute("mainSocketGroup") ?? "1", 10);
  const fullDps = stNum("CombinedDPS") ?? stNum("TotalDPS") ?? stNum("FullDPS") ?? stNum("WithBleedDPS") ?? stNum("WithIgniteDPS") ?? stNum("WithPoisonDPS") ?? stNum("TotalDotDPS") ?? null;
  const mainAvgDmg = stNum("AverageDamage") ?? stNum("AverageHit") ?? stNum("CombinedAvg") ?? stNum("AverageBurstDamage") ?? null;
  const mainSpeed = stNum("Speed") ?? null;
  const mainCrit = stNum("CritChance") ?? null;

  const skills: SkillGroup[] = [];
  const gemas: string[][] = [];
  const skillEls = Array.from(doc.querySelectorAll("Skills > SkillSet > Skill, Skills > Skill"));
  skillEls.forEach((sk, idx) => {
    const gemEls = Array.from(sk.querySelectorAll("Gem"));
    if (!gemEls.length) return;
    const isMain = idx + 1 === mainGroupIdx;
    const slot = sk.getAttribute("slot") ?? "";
    const enabled = sk.getAttribute("enabled") !== "false";

    const parsedGems: GemDetail[] = gemEls.map((g, gi) => {
      const name = g.getAttribute("nameSpec") || g.getAttribute("skillId") || "";
      const skillId = (g.getAttribute("skillId") || "").toLowerCase();
      const isSupport = g.getAttribute("isSupport") === "true"
        || /support/i.test(skillId)
        || (gi > 0 && /support|infusion|tempo|focus|effect|pierce|chain|fork|inspiration|destruction|concentration|brutality|swing|combat/i.test(name));
      return {
        name,
        level: numAttr(g, "level"),
        quality: numAttr(g, "quality"),
        enabled: g.getAttribute("enabled") !== "false",
        isSupport,
        dps: isMain && gi === 0 ? fullDps : numAttr(g, "dps"),
        avgDmg: isMain && gi === 0 ? mainAvgDmg : numAttr(g, "avgDmg"),
        castSpeed: isMain && gi === 0 ? mainSpeed : null,
        critChance: isMain && gi === 0 ? mainCrit : null,
        spirit: numAttr(g, "spirit")
      };
    }).filter(g => Boolean(g.name));

    if (!parsedGems.length) return;
    const active = parsedGems.find(g => !g.isSupport) ?? parsedGems[0];
    const supports = parsedGems.filter(g => g !== active);
    gemas.push([active.name, ...supports.map(s => s.name)]);
    skills.push({
      id: `pob_${idx}_${active.name}`,
      slot,
      enabled,
      active,
      supports,
      dps: isMain ? fullDps : active.dps,
      avgDmg: isMain ? mainAvgDmg : active.avgDmg,
      castSpeed: isMain ? mainSpeed : active.castSpeed,
      critChance: isMain ? mainCrit : active.critChance
    });
  });

  const treeUrl = specEl?.querySelector("URL")?.textContent?.trim() || ninjaUrl || "";
  const tree: TreeInfo = {
    totalNodes: passiveCount,
    nodeIds: nodeList.length ? nodeList : undefined,
    weaponSet1Pts: set1Ids.length || null,
    weaponSet2Pts: set2Ids.length || null,
    ascPoints,
    keystones: keystonesAttr ? keystonesAttr.split(",").map(s => s.trim()).filter(Boolean) : [],
    notables: notablesAttr ? notablesAttr.split(",").map(s => s.trim()).filter(Boolean) : [],
    masteries,
    jewelSockets: joias.length || null,
    url: treeUrl,
    source: "ninja"
  };

  const lifeRegenRaw = stNum("LifeRegenRecovery") ?? stNum("LifeRegen");
  const manaRegenRaw = stNum("ManaRegenRecovery") ?? stNum("ManaRegen");
  const esRegenRaw = stNum("EnergyShieldRegenRecovery") ?? stNum("EnergyShieldRegen");
  const esRechRaw = stNum("EnergyShieldRecharge");

  const c: CharacterStats = {
    nivel: level,
    classe: buildEl.getAttribute("ascendClassName") || buildEl.getAttribute("className") || "",
    baseClasse: buildEl.getAttribute("className") || "",
    ascPoints,
    liga: buildEl.getAttribute("league") || oldChar?.liga || DEFAULT_LEAGUE,
    source: "ninja",
    fullDps: fullDps !== null ? Math.round(fullDps) : null,
    avgDmg: mainAvgDmg !== null ? Math.round(mainAvgDmg) : null,
    vida: stInt("Life"),
    mana: stInt("Mana"),
    escudo: stInt("EnergyShield"),
    evasao: stInt("Evasion"),
    armadura: stInt("Armour"),
    vidaRegen: lifeRegenRaw !== null ? Math.round(lifeRegenRaw * 10) / 10 : null,
    manaRegen: manaRegenRaw !== null ? Math.round(manaRegenRaw * 10) / 10 : null,
    esRegen: esRegenRaw !== null ? Math.round(esRegenRaw * 10) / 10 : null,
    esRecharge: esRechRaw !== null ? Math.round(esRechRaw * 10) / 10 : null,
    evadeChance: stInt("EvadeChance") ?? stInt("MeleeEvadeChance") ?? stInt("ProjectileEvadeChance"),
    physMit: stInt("PhysicalDamageReduction"),
    accuracy: stInt("Accuracy"),
    forca: stInt("Str"),
    destreza: stInt("Dex"),
    intel: stInt("Int"),
    espirito: stInt("Spirit"),
    fogo: stInt("FireResist"),
    gelo: stInt("ColdResist"),
    raio: stInt("LightningResist"),
    caos: stInt("ChaosResist"),
    fogoOverCap: stInt("FireResistOverCap"),
    geloOverCap: stInt("ColdResistOverCap"),
    raioOverCap: stInt("LightningResistOverCap"),
    caosOverCap: stInt("ChaosResistOverCap"),
    // PoB XML já exporta Fire/Cold/Lightning/ChaosResist líquidos com penalidade PoE2 aplicada
    resIncludesPenalty: true,
    passivas: passiveCount,
    itens,
    joias,
    gemas,
    skills,
    tree,
    compras: [],
    data: new Date().toLocaleString("pt-BR"),
    quando: Date.now(),
    notas: "",
    hasData: true
  };
  c.compras = buildPurchases(c, penalty);
  return c;
}

const GGG_RARITY: Record<number, Rarity> = {
  0: "NORMAL", 1: "MAGIC", 2: "RARE", 3: "UNIQUE"
};

function mapGggItem(raw: Record<string, unknown>): ItemData {
  const frameType = Number(raw.frameType ?? 0);
  const name = String(raw.name ?? "").trim();
  const base = String(raw.typeLine ?? raw.baseType ?? "").trim();
  const mods: string[] = [];
  for (const key of ["enchantMods", "implicitMods", "explicitMods", "craftedMods", "runeMods"] as const) {
    if (Array.isArray(raw[key])) {
      for (const m of raw[key] as unknown[]) mods.push(String(m));
    }
  }
  return {
    r: GGG_RARITY[frameType] ?? "RARE",
    n: name || base || "Item",
    b: name ? base : "",
    m: mods.slice(0, 16),
    iconUrl: typeof raw.icon === "string" ? raw.icon : undefined
  };
}

function mapGggSlot(invId: string): string {
  const map: Record<string, string> = {
    Weapon: "Weapon 1", Offhand: "Weapon 2",
    Weapon2: "Weapon 1 Swap", Offhand2: "Weapon 2 Swap",
    Helm: "Helmet", BodyArmour: "Body Armour",
    Gloves: "Gloves", Boots: "Boots",
    Belt: "Belt", Amulet: "Amulet",
    Ring: "Ring 1", Ring2: "Ring 2",
    Flask: "Flask 1", Flask2: "Flask 2",
    Charm: "Charm 1", Charm2: "Charm 2", Charm3: "Charm 3"
  };
  return map[invId] ?? invId;
}

export interface ParsedSourceResult {
  char: CharacterStats;
  name: string;
  account?: string;
  league: string;
  asc: AscNode[];
}

// Lê JSON oficial da API da GGG (ex.: /api/character/{name} ou character-window)
export function parseGggCharacterJson(payload: Record<string, unknown>, penalty = 0): ParsedSourceResult {
  const src = (payload.character && typeof payload.character === "object"
    ? payload.character
    : payload) as Record<string, unknown>;
  const name = String(src.name ?? "Exilado");
  const account = String(src.account ?? src.accountName ?? payload.account ?? "").trim();
  const league = String(src.league ?? DEFAULT_LEAGUE);
  const classe = String(src.ascendancyClass ?? src.class ?? "");
  const baseClasse = String(src.baseClass ?? src.class ?? "");
  const level = Number(src.level ?? 1);
  const stats = (src.stats && typeof src.stats === "object" ? src.stats : {}) as Record<string, unknown>;

  const itens: Record<string, ItemData> = {};
  const joias: ItemData[] = [];
  const skills: SkillGroup[] = [];
  const gemas: string[][] = [];

  const eqArr = Array.isArray(src.equipment) ? (src.equipment as Record<string, unknown>[]) : [];
  for (const eq of eqArr) {
    const invId = String(eq.inventoryId ?? eq.slot ?? "");
    const mapped = mapGggItem(eq);
    if (invId) itens[mapGggSlot(invId)] = mapped;
    // Gemas soquetadas no equipamento
    if (Array.isArray(eq.socketedItems) && eq.socketedItems.length) {
      const parsedGems: GemDetail[] = (eq.socketedItems as Record<string, unknown>[]).map(g => {
        const gName = String(g.typeLine ?? g.baseType ?? g.name ?? "");
        const props = Array.isArray(g.properties) ? (g.properties as { name?: string; values?: [string, number][] }[]) : [];
        const lvlProp = props.find(p => p.name === "Level")?.values?.[0]?.[0];
        const qProp = props.find(p => p.name === "Quality")?.values?.[0]?.[0];
        return {
          name: gName,
          level: lvlProp ? parseInt(lvlProp, 10) || null : null,
          quality: qProp ? parseInt(qProp.replace(/[^\d]/g, ""), 10) || null : null,
          enabled: true,
          isSupport: Boolean(g.support),
          dps: null,
          avgDmg: null,
          castSpeed: null,
          critChance: null,
          spirit: null,
          iconUrl: typeof g.icon === "string" ? g.icon : undefined
        };
      }).filter(g => Boolean(g.name));
      if (parsedGems.length) {
        const active = parsedGems.find(g => !g.isSupport) ?? parsedGems[0];
        const supports = parsedGems.filter(g => g !== active);
        gemas.push([active.name, ...supports.map(s => s.name)]);
        skills.push({
          id: `ggg_${invId}_${active.name}`,
          slot: mapGggSlot(invId),
          enabled: true,
          active,
          supports,
          dps: null,
          avgDmg: null,
          castSpeed: null,
          critChance: null
        });
      }
    }
  }

  const passivesObj = (src.passives && typeof src.passives === "object" ? src.passives : {}) as Record<string, unknown>;
  const hashes = Array.isArray(passivesObj.hashes) ? passivesObj.hashes : [];
  const jewelData = Array.isArray(src.jewels) ? (src.jewels as Record<string, unknown>[]) : [];
  for (const j of jewelData) joias.push(mapGggItem(j));

  const keystones = Array.isArray(passivesObj.keystones) ? passivesObj.keystones.map(String) : [];
  const notables = Array.isArray(passivesObj.notables) ? passivesObj.notables.map(String) : [];
  const asc: AscNode[] = Array.isArray(src.ascendancyNodes)
    ? (src.ascendancyNodes as { name?: string; stats?: string[] }[]).map((n, i) => ({
        id: `asc_${i}`, icon: "star", name: String(n.name ?? "Ascendência"),
        effects: Array.isArray(n.stats) ? n.stats.map(String) : []
      }))
    : [];

  const numOrNull = (v: unknown): number | null => (v !== undefined && v !== null && Number.isFinite(Number(v)) ? Math.round(Number(v)) : null);

  const char: CharacterStats = {
    nivel: Number.isFinite(level) ? level : null,
    classe,
    baseClasse,
    ascPoints: numOrNull(passivesObj.ascendancyPoints) ?? (asc.length ? asc.length * 2 : null),
    liga: league,
    source: "ggg",
    fullDps: numOrNull(stats.dps ?? stats.fullDps),
    avgDmg: numOrNull(stats.avgDmg ?? stats.averageDamage),
    vida: numOrNull(stats.life),
    mana: numOrNull(stats.mana),
    escudo: numOrNull(stats.energyShield),
    evasao: numOrNull(stats.evasion),
    armadura: numOrNull(stats.armour),
    forca: numOrNull(stats.str ?? stats.strength),
    destreza: numOrNull(stats.dex ?? stats.dexterity),
    intel: numOrNull(stats.int ?? stats.intelligence),
    espirito: numOrNull(stats.spirit),
    fogo: numOrNull(stats.fireRes ?? stats.fireResistance),
    gelo: numOrNull(stats.coldRes ?? stats.coldResistance),
    raio: numOrNull(stats.lightningRes ?? stats.lightningResistance),
    caos: numOrNull(stats.chaosRes ?? stats.chaosResistance),
    resIncludesPenalty: false,
    passivas: hashes.length || numOrNull(passivesObj.total) || null,
    itens,
    joias,
    gemas,
    skills,
    tree: {
      totalNodes: hashes.length || numOrNull(passivesObj.total) || null,
      nodeIds: hashes.length ? hashes.map(String) : undefined,
      weaponSet1Pts: numOrNull(passivesObj.weaponSet1),
      weaponSet2Pts: numOrNull(passivesObj.weaponSet2),
      ascPoints: numOrNull(passivesObj.ascendancyPoints) ?? (asc.length ? asc.length * 2 : null),
      keystones,
      notables,
      masteries: null,
      jewelSockets: joias.length || null,
      url: `https://www.pathofexile.com/account/view-profile/${encodeURIComponent(account)}/characters`,
      source: "ggg"
    },
    compras: [],
    data: new Date().toLocaleString("pt-BR"),
    quando: Date.now(),
    notas: "",
    hasData: true
  };
  char.compras = buildPurchases(char, penalty);
  return { char, name, account: account || undefined, league, asc };
}

// Lê JSON exportado do poe.ninja (com suporte a skillDetails/DPS, reforços, keystones e ícones)
export function parseNinjaCharacterJson(parsed: Record<string, unknown>, penalty = 0): ParsedSourceResult {
  const src = (parsed.character && typeof parsed.character === "object"
    ? parsed.character
    : parsed) as Record<string, unknown>;
  const stats = (src.stats && typeof src.stats === "object" ? src.stats : {}) as Record<string, unknown>;
  const num = (...vals: unknown[]): number | null => {
    for (const v of vals) {
      if (v !== undefined && v !== null && v !== "" && Number.isFinite(Number(v))) return Math.round(Number(v));
    }
    return null;
  };

  const name = String(src.name ?? src.nome ?? "Exilado");
  const ninjaUrl = String(src.ninjaUrl ?? parsed.ninjaUrl ?? "");
  const account = String(src.account ?? src.accountName ?? parsed.account ?? extractAccountFromNinjaUrl(ninjaUrl)).trim();
  const league = String(src.liga ?? src.league ?? DEFAULT_LEAGUE);
  const rawSkills = parsed.skills ?? parsed.skillDetails ?? src.skills;
  let skills: SkillGroup[] = [];
  const gemas: string[][] = [];

  if (Array.isArray(rawSkills)) {
    skills = rawSkills.map((entry, idx): SkillGroup | null => {
      if (!entry || typeof entry !== "object") return null;
      const o = entry as Record<string, unknown>;
      const activeName = String(o.name ?? o.active ?? o.gem ?? "");
      if (!activeName) return null;
      const dps = num(o.dps, o.combinedDps, o.totalDps);
      const avgDmg = num(o.avgDmg, o.averageDamage, o.damage);
      const supRaw = Array.isArray(o.supports ?? o.supportGems) ? (o.supports ?? o.supportGems) as unknown[] : [];
      const supports: GemDetail[] = supRaw.map(su => {
        if (typeof su === "string") return emptySkillGem(su, true);
        const so = su as Record<string, unknown>;
        return {
          name: String(so.name ?? ""),
          level: num(so.level),
          quality: num(so.quality),
          enabled: so.enabled !== false,
          isSupport: true,
          dps: num(so.dps),
          avgDmg: null,
          castSpeed: null,
          critChance: null,
          spirit: num(so.spirit)
        };
      }).filter(s => Boolean(s.name));
      gemas.push([activeName, ...supports.map(s => s.name)]);
      return {
        id: `ninja_${idx}_${activeName}`,
        slot: String(o.slot ?? ""),
        enabled: o.enabled !== false,
        active: {
          name: activeName,
          level: num(o.level),
          quality: num(o.quality),
          enabled: o.enabled !== false,
          isSupport: false,
          dps,
          avgDmg,
          castSpeed: Number.isFinite(Number(o.castSpeed)) ? Number(o.castSpeed) : null,
          critChance: Number.isFinite(Number(o.critChance)) ? Number(o.critChance) : null,
          spirit: num(o.spirit)
        },
        supports,
        dps,
        avgDmg,
        castSpeed: Number.isFinite(Number(o.castSpeed)) ? Number(o.castSpeed) : null,
        critChance: Number.isFinite(Number(o.critChance)) ? Number(o.critChance) : null
      };
    }).filter((x): x is SkillGroup => x !== null);
  } else if (Array.isArray(parsed.gemas ?? parsed.gems)) {
    const legacy = (parsed.gemas ?? parsed.gems) as string[][];
    gemas.push(...legacy);
    skills = normalizeLegacyGems(legacy);
  }

  const maxDps = skills.reduce((acc, s) => Math.max(acc, s.dps ?? 0), 0) || null;
  const maxAvgDmg = skills.reduce((acc, s) => Math.max(acc, s.avgDmg ?? 0), 0) || null;
  const rawTree = (parsed.tree && typeof parsed.tree === "object" ? parsed.tree : {}) as Record<string, unknown>;
  const rawNodeIds = Array.isArray(rawTree.nodeIds)
    ? rawTree.nodeIds.map(String).filter(Boolean)
    : Array.isArray(rawTree.nodes)
      ? rawTree.nodes.map(String).filter(Boolean)
      : [];
  const asc: AscNode[] = Array.isArray(parsed.asc ?? src.asc)
    ? ((parsed.asc ?? src.asc) as AscNode[])
    : [];

  const rawJewels = Array.isArray(parsed.joias ?? parsed.jewels) ? ((parsed.joias ?? parsed.jewels) as ItemData[]) : [];
  const resIncludesPenalty = typeof stats.resIncludesPenalty === "boolean"
    ? stats.resIncludesPenalty
    : typeof src.resIncludesPenalty === "boolean"
      ? src.resIncludesPenalty
      : true;
  const char: CharacterStats = {
    nivel: num(src.nivel, src.level),
    classe: String(src.classe ?? src.ascendancy ?? src.class ?? ""),
    baseClasse: String(src.baseClass ?? src.baseClasse ?? src.class ?? ""),
    ascPoints: num(rawTree.ascPoints, src.ascPoints),
    liga: league,
    source: "ninja",
    fullDps: num(src.fullDps, stats.dps, maxDps),
    avgDmg: num(src.avgDmg, stats.avgDmg, stats.averageDamage, maxAvgDmg),
    vida: num(src.vida, src.life, stats.life),
    mana: num(src.mana, stats.mana),
    escudo: num(src.escudo, src.energyShield, stats.energyShield),
    evasao: num(src.evasao, src.evasion, stats.evasion),
    armadura: num(src.armadura, src.armour, stats.armour),
    forca: num(src.forca, src.str, stats.str),
    destreza: num(src.destreza, src.dex, stats.dex),
    intel: num(src.intel, src.int, stats.int),
    espirito: num(src.espirito, src.spirit, stats.spirit),
    fogo: num(src.fogo, src.fireRes, stats.fireRes),
    gelo: num(src.gelo, src.coldRes, stats.coldRes),
    raio: num(src.raio, src.lightningRes, stats.lightningRes),
    caos: num(src.caos, src.chaosRes, stats.chaosRes),
    fogoOverCap: num(src.fogoOverCap, stats.fireResOverCap),
    geloOverCap: num(src.geloOverCap, stats.coldResOverCap),
    raioOverCap: num(src.raioOverCap, stats.lightningResOverCap),
    caosOverCap: num(src.caosOverCap, stats.chaosResOverCap),
    resIncludesPenalty,
    passivas: num(src.passivas, rawTree.totalNodes, rawNodeIds.length || null),
    itens: ((parsed.itens ?? parsed.items ?? {}) as Record<string, ItemData>),
    joias: rawJewels,
    gemas,
    skills,
    tree: {
      totalNodes: num(rawTree.totalNodes, src.passivas, rawNodeIds.length || null),
      nodeIds: rawNodeIds.length ? rawNodeIds : undefined,
      weaponSet1Pts: num(rawTree.weaponSet1Pts),
      weaponSet2Pts: num(rawTree.weaponSet2Pts),
      ascPoints: num(rawTree.ascPoints, src.ascPoints),
      keystones: Array.isArray(rawTree.keystones) ? rawTree.keystones.map(String) : [],
      notables: Array.isArray(rawTree.notables) ? rawTree.notables.map(String) : [],
      masteries: num(rawTree.masteries),
      jewelSockets: rawJewels.length || null,
      url: String(rawTree.url ?? ninjaUrl ?? ""),
      source: "ninja"
    },
    compras: [],
    data: new Date().toLocaleString("pt-BR"),
    quando: Date.now(),
    notas: "",
    hasData: true
  };
  char.compras = buildPurchases(char, penalty);
  return { char, name, account: account || undefined, league, asc };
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
