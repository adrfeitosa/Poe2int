// Índice compacto estático gerado de repoe-fork/poe2 (MIT, arquivos oficiais PoE2 1.0)
// Ícones .webp são carregados sob demanda direto de https://repoe-fork.github.io/poe2/

export const REPOE_ART_BASE = "https://repoe-fork.github.io/poe2/";

type ItemTuple = [pt: string, icon: string];
type GemTuple = [pt: string, icon: string, isSupport: 0 | 1];
type GemLinkTuple = [tags: string[], recommended: string[], desc?: string];
type TreeTuple = [en: string, pt: string, kind: "k" | "n" | "j" | "a" | "s", icon?: string, asc?: string];

export interface RepoeMeta {
  source: string;
  license: string;
  version: string;
  artBase: string;
  updatedAt: string;
  counts: { items: number; gems: number; gemLinks?: number; treeNodes: number };
}

export interface RepoeGemInfo {
  pt: string;
  icon: string;
  isSupport: boolean;
}

export interface RepoeGemLinkInfo {
  tags: string[];
  recommended: string[];
  desc: string;
}

export interface CompatibleSupportItem {
  name: string;
  pt: string;
  icon: string;
  desc: string;
}

export interface CompatibleSupportsResult {
  tags: string[];
  equipped: CompatibleSupportItem[];
  suggested: CompatibleSupportItem[];
}

export interface RepoeTreeNode {
  id: string;
  en: string;
  pt: string;
  kind: "k" | "n" | "j" | "a" | "s";
  icon: string;
  asc: string;
}

export interface ResolvedTreeBreakdown {
  keystones: RepoeTreeNode[];
  notables: RepoeTreeNode[];
  ascNodes: RepoeTreeNode[];
  jewelSockets: number;
  minorCount: number;
}

let itemsMap: Record<string, ItemTuple> | null = null;
let gemsMap: Record<string, GemTuple> | null = null;
let gemLinksMap: Record<string, GemLinkTuple> | null = null;
let treeMap: Record<string, TreeTuple> | null = null;
let ptItemsMap: Map<string, ItemTuple> = new Map();
let ptGemsMap: Map<string, GemTuple> = new Map();
let ptGemToEnMap: Map<string, string> = new Map();
let metaInfo: RepoeMeta | null = null;
let loadPromise: Promise<void> | null = null;

const GENERIC_SINGLE_WORDS = new Set([
  "of", "the", "a", "an", "de", "do", "da", "dos", "das", "to", "in", "on", "for",
  "greater", "lesser", "grand", "medium", "ultimate", "superior", "corrupted",
  "life", "mana", "fire", "cold", "lightning", "chaos", "iron", "gold", "silver",
  "ring", "amulet", "belt", "helm", "helmet", "boots", "gloves", "shield", "sword",
  "axe", "mace", "bow", "staff", "wand", "spear", "flask", "charm", "jewel", "rune"
]);

const keyOf = (s: string | undefined): string =>
  (s ?? "")
    .replace(/\{[^}]*\}/g, " ")
    .replace(/^(superior|synthesised|fractured|corrupted|mirrored|sanctified)\s+/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const stripGemSuffix = (s: string): string =>
  s.trim()
    .replace(/\s*\(Reforço\)$/i, "")
    .replace(/\s+Support$/i, "")
    .replace(/\s+(I|II|III|IV|V)$/i, "")
    .trim();

const toArtUrl = (rel: string | undefined): string => (rel ? `${REPOE_ART_BASE}${rel}` : "");

function rebuildReverseMaps(): void {
  ptItemsMap = new Map();
  if (itemsMap) {
    for (const tuple of Object.values(itemsMap)) {
      const ptKey = keyOf(tuple[0]);
      if (ptKey && (!ptItemsMap.has(ptKey) || (!ptItemsMap.get(ptKey)![1] && tuple[1]))) {
        ptItemsMap.set(ptKey, tuple);
      }
    }
  }
  ptGemsMap = new Map();
  ptGemToEnMap = new Map();
  if (gemsMap) {
    for (const [enKey, tuple] of Object.entries(gemsMap)) {
      const ptKey = keyOf(tuple[0]);
      if (ptKey && (!ptGemsMap.has(ptKey) || (!ptGemsMap.get(ptKey)![1] && tuple[1]))) {
        ptGemsMap.set(ptKey, tuple);
        ptGemToEnMap.set(ptKey, enKey);
      }
    }
  }
}

function lookupItemExact(k: string): ItemTuple | null {
  if (!k) return null;
  return itemsMap?.[k] ?? ptItemsMap.get(k) ?? null;
}

// Busca exata e, em seguida, por n-gramas (resolve frascos/patuás/joias mágicos com prefixo/sufixo)
function lookupItemSmart(raw: string | undefined): ItemTuple | null {
  const clean = keyOf(raw);
  if (!clean) return null;
  const exact = lookupItemExact(clean);
  if (exact) return exact;

  // Sem sufixo " of ..." / " de ..."
  const withoutOf = clean.replace(/\s+(of|de|do|da)\s+.+$/i, "").trim();
  if (withoutOf && withoutOf !== clean) {
    const hit = lookupItemExact(withoutOf);
    if (hit) return hit;
  }

  // N-gramas contíguos do maior para o menor (ex.: "bubbling ultimate life flask of staunching" -> "ultimate life flask")
  const words = clean.split(" ").filter(Boolean);
  const maxLen = Math.min(5, words.length);
  for (let len = maxLen; len >= 1; len--) {
    for (let i = 0; i <= words.length - len; i++) {
      const phrase = words.slice(i, i + len).join(" ");
      if (len === 1 && (phrase.length < 4 || GENERIC_SINGLE_WORDS.has(phrase))) continue;
      const hit = lookupItemExact(phrase);
      if (hit && hit[1]) return hit;
    }
  }
  return null;
}

export function isRepoeLoaded(): boolean {
  return Boolean(itemsMap && gemsMap && treeMap);
}

export function getRepoeMeta(): RepoeMeta | null {
  return metaInfo;
}

// Permite injeção direta em testes unitários
export function setRepoeDataForTest(data: {
  items?: Record<string, ItemTuple> | null;
  gems?: Record<string, GemTuple> | null;
  gemLinks?: Record<string, GemLinkTuple> | null;
  tree?: Record<string, TreeTuple> | null;
  meta?: RepoeMeta | null;
}): void {
  if (data.items !== undefined) itemsMap = data.items;
  if (data.gems !== undefined) gemsMap = data.gems;
  if (data.gemLinks !== undefined) gemLinksMap = data.gemLinks;
  if (data.tree !== undefined) treeMap = data.tree;
  if (data.meta !== undefined) metaInfo = data.meta;
  rebuildReverseMaps();
}

export function loadRepoeIndex(onLoaded?: () => void): Promise<void> {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    try {
      const [metaRes, itemsRes, gemsRes, linksRes, treeRes] = await Promise.all([
        fetch("./data/repoe/meta.json"),
        fetch("./data/repoe/items.json"),
        fetch("./data/repoe/gems.json"),
        fetch("./data/repoe/gem-links.json"),
        fetch("./data/repoe/tree.json")
      ]);
      if (metaRes.ok) metaInfo = (await metaRes.json()) as RepoeMeta;
      if (itemsRes.ok) itemsMap = (await itemsRes.json()) as Record<string, ItemTuple>;
      if (gemsRes.ok) gemsMap = (await gemsRes.json()) as Record<string, GemTuple>;
      if (linksRes.ok) gemLinksMap = (await linksRes.json()) as Record<string, GemLinkTuple>;
      if (treeRes.ok) treeMap = (await treeRes.json()) as Record<string, TreeTuple>;
      rebuildReverseMaps();
      onLoaded?.();
    } catch {
      // Offline ou ambiente de teste sem ./data/repoe/ — segue usando fallbacks SVG/dicionário local
    }
  })();
  return loadPromise;
}

export function repoeItemEntry(name?: string, base?: string, slotKey?: string): { pt: string; icon: string } | null {
  if (!itemsMap) return null;
  // Prioridade: nome exato (único) -> base exata -> nome smart (frascos/patuás/joias mágicos) -> base smart -> slotKey exato
  const exact = lookupItemExact(keyOf(name)) ?? lookupItemExact(keyOf(base));
  if (exact) return { pt: exact[0], icon: toArtUrl(exact[1]) };

  const smart = lookupItemSmart(name) ?? lookupItemSmart(base) ?? lookupItemExact(keyOf(slotKey));
  if (smart) return { pt: smart[0], icon: toArtUrl(smart[1]) };

  return null;
}

export function repoeItemIcon(name?: string, base?: string, slotKey?: string): string {
  return repoeItemEntry(name, base, slotKey)?.icon ?? "";
}

export function repoeItemPtName(name: string): string | null {
  if (!itemsMap || !name) return null;
  const hit = itemsMap[keyOf(name)];
  return hit?.[0] || null;
}

export function repoeGemMeta(name: string): RepoeGemInfo | null {
  if (!gemsMap || !name) return null;
  const clean = name.trim();
  const candidates = [
    keyOf(clean),
    keyOf(stripGemSuffix(clean)),
    keyOf(clean.replace(/\s+Support$/i, "")),
    keyOf(clean.replace(/\s+(I|II|III|IV|V)$/i, "")),
    keyOf(clean.replace(/\s*\(Reforço\)$/i, ""))
  ];
  for (const k of candidates) {
    const hit = gemsMap[k] ?? ptGemsMap.get(k);
    if (hit) return { pt: hit[0], icon: toArtUrl(hit[1]), isSupport: hit[2] === 1 };
  }
  return null;
}

export function repoeGemLink(name: string): RepoeGemLinkInfo | null {
  if (!gemLinksMap || !name) return null;
  const clean = keyOf(name);
  const stripped = keyOf(stripGemSuffix(name));
  const revEn = ptGemToEnMap.get(clean) ?? ptGemToEnMap.get(stripped) ?? "";
  for (const k of [clean, stripped, revEn]) {
    if (!k) continue;
    const hit = gemLinksMap[k];
    if (hit) {
      return {
        tags: Array.isArray(hit[0]) ? hit[0] : [],
        recommended: Array.isArray(hit[1]) ? hit[1] : [],
        desc: hit[2] ?? ""
      };
    }
  }
  return null;
}

export function repoeSupportDesc(name: string): string {
  const direct = repoeGemLink(name)?.desc;
  if (direct) return direct;
  if (!gemLinksMap || !name) return "";
  const clean = keyOf(stripGemSuffix(name));
  const revEn = ptGemToEnMap.get(clean) ?? "";
  for (const target of [revEn, clean]) {
    if (!target || target.length < 4) continue;
    for (const [k, tuple] of Object.entries(gemLinksMap)) {
      if (tuple[2] && (k === target || k.startsWith(target) || target.startsWith(k))) {
        return tuple[2];
      }
    }
  }
  return "";
}

export function repoeFindTreeNodeByName(name: string): RepoeTreeNode | null {
  if (!treeMap || !name) return null;
  const q = keyOf(name);
  if (!q) return null;
  for (const [id, hit] of Object.entries(treeMap)) {
    if (keyOf(hit[0]) === q || (hit[1] && keyOf(hit[1]) === q)) {
      return { id, en: hit[0], pt: hit[1] || hit[0], kind: hit[2], icon: toArtUrl(hit[3]), asc: hit[4] || "" };
    }
  }
  return null;
}

export function repoeCompatibleSupports(activeName: string, equippedNames: string[] = []): CompatibleSupportsResult {
  const link = repoeGemLink(activeName);
  const tags = link?.tags ?? [];
  const recNames = link?.recommended ?? [];
  const eqKeys = new Set(equippedNames.map(n => keyOf(stripGemSuffix(n))));

  const toItem = (enName: string): CompatibleSupportItem => {
    const meta = repoeGemMeta(enName);
    return {
      name: enName,
      pt: meta?.pt || enName,
      icon: meta?.icon || "",
      desc: repoeSupportDesc(enName)
    };
  };

  const equipped: CompatibleSupportItem[] = [];
  const suggested: CompatibleSupportItem[] = [];
  const seen = new Set<string>();

  for (const rn of recNames) {
    const rk = keyOf(stripGemSuffix(rn));
    if (!rk || seen.has(rk)) continue;
    seen.add(rk);
    const item = toItem(rn);
    if (eqKeys.has(rk)) equipped.push(item);
    else suggested.push(item);
  }

  return { tags, equipped, suggested };
}

export function repoeTreeNode(id: string): RepoeTreeNode | null {
  if (!treeMap || !id) return null;
  const hit = treeMap[String(id).trim()];
  if (!hit) return null;
  return {
    id: String(id).trim(),
    en: hit[0],
    pt: hit[1] || hit[0],
    kind: hit[2],
    icon: toArtUrl(hit[3]),
    asc: hit[4] || ""
  };
}

export function resolveRepoeTreeIds(ids: string[]): ResolvedTreeBreakdown {
  const keystones: RepoeTreeNode[] = [];
  const notables: RepoeTreeNode[] = [];
  const ascNodes: RepoeTreeNode[] = [];
  const seen = new Set<string>();
  let jewelSockets = 0;
  let minorCount = 0;

  for (const rawId of ids) {
    const id = String(rawId).trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const node = repoeTreeNode(id);
    if (!node) continue;
    if (node.kind === "j") jewelSockets++;
    else if (node.asc) ascNodes.push(node);
    else if (node.kind === "k") keystones.push(node);
    else if (node.kind === "n") notables.push(node);
    else minorCount++;
  }
  return { keystones, notables, ascNodes, jewelSockets, minorCount };
}
