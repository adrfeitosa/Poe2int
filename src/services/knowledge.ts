// Base de conhecimento estática local (RAG leve) gerada de repoe-fork/poe2 (MIT, PoE2 1.0)
// Busca instantânea PT-BR/EN em únicos, bases de equipamento, keystones e ascendências.

export type KnowledgeUniqueTuple = [en: string, pt: string, itemClass: string];
export type KnowledgeBaseTuple = [en: string, pt: string, itemClass: string, dropLevel: number, armour: number, evasion: number, es: number];
export type KnowledgePassiveTuple = [en: string, pt: string, kind: "k" | "a", desc: string, asc: string];

export interface KnowledgeBundle {
  uniques: KnowledgeUniqueTuple[];
  bases: KnowledgeBaseTuple[];
  passives: KnowledgePassiveTuple[];
}

export interface KnowledgeHit {
  type: "unique" | "base" | "keystone" | "ascendancy";
  en: string;
  pt: string;
  category: string;
  detail: string;
  score: number;
}

let bundle: KnowledgeBundle | null = null;
let loadPromise: Promise<void> | null = null;

export function isKnowledgeLoaded(): boolean {
  return Boolean(bundle);
}

export function getKnowledgeStats(): { uniques: number; bases: number; passives: number } {
  if (!bundle) return { uniques: 0, bases: 0, passives: 0 };
  return {
    uniques: bundle.uniques.length,
    bases: bundle.bases.length,
    passives: bundle.passives.length
  };
}

export function setKnowledgeDataForTest(data: KnowledgeBundle | null): void {
  bundle = data;
}

export function loadKnowledgeIndex(onLoaded?: () => void): Promise<void> {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    try {
      const res = await fetch("./data/repoe/knowledge.json");
      if (res.ok) {
        bundle = (await res.json()) as KnowledgeBundle;
        onLoaded?.();
      }
    } catch {
      // Offline / teste sem knowledge.json
    }
  })();
  return loadPromise;
}

const norm = (s: string): string =>
  (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

function scoreMatch(queryNorm: string, tokens: string[], primary: string, secondary: string, extra: string): number {
  const p = norm(primary);
  const s = norm(secondary);
  const e = norm(extra);
  if (p === queryNorm || (s && s === queryNorm)) return 100;
  if (p.startsWith(queryNorm) || (s && s.startsWith(queryNorm))) return 80;
  if (p.includes(queryNorm) || (s && s.includes(queryNorm))) return 60;
  if (e && e.includes(queryNorm)) return 36;
  let hits = 0;
  for (const t of tokens) {
    if (t.length < 2) continue;
    if (p.includes(t) || s.includes(t)) hits += 2;
    else if (e.includes(t)) hits += 1;
  }
  return hits > 0 ? Math.min(55, hits * 12) : 0;
}

export function searchKnowledge(query: string, limit = 8): KnowledgeHit[] {
  if (!bundle) return [];
  const q = norm(query);
  if (q.length < 2) return [];
  const tokens = q.split(/\s+/).filter(Boolean);
  const hits: KnowledgeHit[] = [];

  for (const [en, pt, cls] of bundle.uniques) {
    const score = scoreMatch(q, tokens, en, pt, cls);
    if (score > 0) {
      hits.push({ type: "unique", en, pt: pt || en, category: cls || "Unique", detail: `Único · ${cls}`, score: score + 6 });
    }
  }

  for (const [en, pt, kind, desc, asc] of bundle.passives) {
    const score = scoreMatch(q, tokens, en, pt, `${desc} ${asc}`);
    if (score > 0) {
      hits.push({
        type: kind === "k" ? "keystone" : "ascendancy",
        en,
        pt: pt || en,
        category: kind === "k" ? "Keystone" : (asc || "Ascendência"),
        detail: desc || (kind === "k" ? "Keystone da Árvore" : `Nó de ${asc || "Ascendência"}`),
        score: score + (kind === "k" ? 5 : 2)
      });
    }
  }

  for (const [en, pt, cls, dropLvl, arm, eva, es] of bundle.bases) {
    const score = scoreMatch(q, tokens, en, pt, cls);
    if (score > 0) {
      const defParts: string[] = [];
      if (dropLvl > 0) defParts.push(`Nv.${dropLvl}`);
      if (arm > 0) defParts.push(`Arm ${arm}`);
      if (eva > 0) defParts.push(`Eva ${eva}`);
      if (es > 0) defParts.push(`ES ${es}`);
      hits.push({
        type: "base",
        en,
        pt: pt || en,
        category: cls,
        detail: defParts.length ? defParts.join(" · ") : cls,
        score
      });
    }
  }

  return hits
    .sort((a, b) => b.score - a.score || a.en.length - b.en.length)
    .slice(0, limit);
}

// Seleciona melhores bases para craft/filtro conforme classe de item, nível e preferência defensiva
export function recommendBasesForSlot(
  itemClass: string,
  level: number | null,
  defensePref: "armour" | "evasion" | "es" | "any" = "any",
  limit = 4
): Array<{ en: string; pt: string; dropLevel: number; armour: number; evasion: number; es: number }> {
  if (!bundle) return [];
  const targetLv = Math.max(1, level ?? 70);
  const clsNorm = norm(itemClass);

  const candidates = bundle.bases
    .filter(([, , cls, dropLvl]) => norm(cls) === clsNorm && dropLvl <= targetLv + 4)
    .map(([en, pt, , dropLevel, armour, evasion, es]) => {
      let prefScore = dropLevel;
      if (defensePref === "armour" && armour > 0) prefScore += 45 + armour / 20;
      else if (defensePref === "evasion" && evasion > 0) prefScore += 45 + evasion / 20;
      else if (defensePref === "es" && es > 0) prefScore += 45 + es / 10;
      return { en, pt: pt || en, dropLevel, armour, evasion, es, prefScore };
    })
    .sort((a, b) => b.prefScore - a.prefScore || b.dropLevel - a.dropLevel);

  return candidates.slice(0, limit).map(({ en, pt, dropLevel, armour, evasion, es }) => ({ en, pt, dropLevel, armour, evasion, es }));
}

export function lookupPassiveDescByName(name: string): { en: string; pt: string; desc: string; asc: string } | null {
  if (!bundle || !name) return null;
  const q = norm(name);
  if (!q) return null;
  for (const [en, pt, , desc, asc] of bundle.passives) {
    if (norm(en) === q || (pt && norm(pt) === q)) {
      return { en, pt: pt || en, desc, asc };
    }
  }
  for (const [en, pt, , desc, asc] of bundle.passives) {
    if (norm(en).includes(q) || (pt && norm(pt).includes(q))) {
      return { en, pt: pt || en, desc, asc };
    }
  }
  return null;
}
