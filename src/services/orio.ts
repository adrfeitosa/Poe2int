import { computeCampaignSummary, formatActLabel } from "../data/campaign";
import { formatCompactNumber, translateGemName } from "../data/i18n";
import { DEFAULT_LEAGUE } from "../data/slots";
import type { ActionLink, BudgetTier, CharacterStats, GoalPreset, ItemData, OrioMessage, OrioReply } from "../types";
import { convertCurrency, CURRENCY_META, DEFAULT_FARM_EX_PER_HOUR, estimateItemValue, formatCurrencyAmount, formatExWithDiv, formatFarmTime, parseCurrencyQuery } from "./economy";
import { generateBuildFilter } from "./filter-gen";
import { searchKnowledge } from "./knowledge";
import { parseItemText } from "./parser";
import { repoeCompatibleSupports, repoeGemLink } from "./repoe";
import { store } from "./store";

export interface GoalPresetMeta {
  label: string;
  short: string;
  chaosGoal: number;
  hint: string;
}

export const GOAL_PRESETS: Record<GoalPreset, GoalPresetMeta> = {
  balanced: { label: "Balanceado", short: "Balanceado", chaosGoal: 30, hint: "Equilíbrio entre cap elemental, vida/ES, velocidade e DPS." },
  league_start: { label: "League Start", short: "Start", chaosGoal: 15, hint: "Foco máximo em barato, cap 75% rápido e buffs grátis da campanha." },
  zoom_mapper: { label: "Zoom Mapper", short: "Mapper", chaosGoal: 30, hint: "Prioriza Move Speed, clear em área, velocidade de ataque/conjuração e filtro rígido." },
  boss_killer: { label: "Boss Killer", short: "Boss", chaosGoal: 50, hint: "Prioriza dano single-target, crítico, Caos 50%+ e sobrevivência a hits pesados." },
  hc_tank: { label: "HC Tank", short: "HC", chaosGoal: 60, hint: "Prioriza Vida/ES, mitigação física, overcap elemental e Caos 60%+." }
};

export interface EhpEstimate {
  pool: number;
  physEhp: number;
  elemEhp: number;
  chaosEhp: number;
}

export function estimateEhp(c: CharacterStats, rawPenalty = 0): EhpEstimate {
  const pen = c.resIncludesPenalty ? 0 : Number(rawPenalty || 0);
  const pool = Math.max(1, (c.vida ?? 0) + (c.escudo ?? 0));
  const arm = Math.max(0, c.armadura ?? 0);
  const lv = Math.max(1, c.nivel ?? 70);
  const physMit = c.physMit !== null && c.physMit !== undefined
    ? Math.max(0, Math.min(0.8, c.physMit / 100))
    : (arm > 0 ? Math.min(0.75, arm / (arm + 5 * Math.max(150, lv * 18))) : 0);
  const effRes = (v: number | null) => Math.max(-60, Math.min(75, (v ?? 0) + pen));
  const avgElem = (effRes(c.fogo) + effRes(c.gelo) + effRes(c.raio)) / 3;
  const chaos = effRes(c.caos);
  return {
    pool: Math.round(pool),
    physEhp: Math.round(pool / Math.max(0.2, 1 - physMit)),
    elemEhp: Math.round(pool / Math.max(0.15, 1 - avgElem / 100)),
    chaosEhp: Math.round(pool / Math.max(0.15, 1 - chaos / 100))
  };
}

export interface ParsedModStats {
  life: number;
  es: number;
  fire: number;
  cold: number;
  light: number;
  chaos: number;
  allRes: number;
  ms: number;
  str: number;
  dex: number;
  int: number;
  spirit: number;
  crit: number;
  speed: number;
}

export interface SlotAudit {
  slot: string;
  item: ItemData | null;
  score: number;
  issues: string[];
}

export const ORIO_BUDGETS: Record<BudgetTier, { label: string; maxEx: number | null; lifeMin: number; resMin: number; msMin: number }> = {
  budget: { label: "Econômico (1–15 Exalted)", maxEx: 15, lifeMin: 55, resMin: 30, msMin: 20 },
  mid: { label: "Custo-benefício (15–60 Exalted)", maxEx: 60, lifeMin: 75, resMin: 50, msMin: 25 },
  endgame: { label: "Endgame (60+ Exalted)", maxEx: null, lifeMin: 95, resMin: 70, msMin: 30 }
};

export const TRADE_CATEGORIES: Record<string, string> = {
  Boots: "armour.boots",
  Helmet: "armour.helmet",
  "Body Armour": "armour.chest",
  Gloves: "armour.gloves",
  Belt: "accessory.belt",
  Amulet: "accessory.amulet",
  Ring: "accessory.ring",
  "Ring 1": "accessory.ring",
  "Ring 2": "accessory.ring",
  Weapon: "weapon",
  "Weapon 1": "weapon",
  "Weapon 2": "armour.shield",
  Jewel: "jewel"
};

const ORIO_KEY_STORAGE = "exilio_orio_gemini_key";

function sumMatches(text: string, re: RegExp): number {
  const globalRe = new RegExp(re.source, "gi");
  let total = 0;
  let m: RegExpExecArray | null;
  while ((m = globalRe.exec(text)) !== null) {
    const val = m[1] ?? m[2] ?? m[3] ?? "0";
    total += parseFloat(val) || 0;
  }
  return Math.round(total);
}

export function parseItemModStats(mods: string[] = []): ParsedModStats {
  const text = mods.join("\n");
  const allRes = sumMatches(text, /\+(\d+)%\s*to all Elemental Resistances|Resist[êe]ncias elementais\s*\+(\d+)%|\+(\d+)%\s*a todas as resist[êe]ncias elementais/i);
  const fireCold = sumMatches(text, /\+(\d+)%\s*to Fire and Cold Resistances|\+(\d+)%\s*a Resist[êe]ncias? a Fogo e Gelo/i);
  const fireLight = sumMatches(text, /\+(\d+)%\s*to Fire and Lightning Resistances|\+(\d+)%\s*a Resist[êe]ncias? a Fogo e Raio/i);
  const coldLight = sumMatches(text, /\+(\d+)%\s*to Cold and Lightning Resistances|\+(\d+)%\s*a Resist[êe]ncias? a Gelo e Raio/i);
  return {
    life: sumMatches(text, /\+(\d+)\s*(?:to maximum Life|de Vida M[áa]xima|a Vida M[áa]xima)/i),
    es: sumMatches(text, /\+(\d+)\s*(?:to maximum Energy Shield|de Escudo de Energia M[áa]ximo)/i),
    fire: sumMatches(text, /\+(\d+)%\s*(?:to Fire Resistance|a Resist[êe]ncia a Fogo|Resist[êe]ncia a Fogo)/i) + allRes + fireCold + fireLight,
    cold: sumMatches(text, /\+(\d+)%\s*(?:to Cold Resistance|a Resist[êe]ncia a Gelo|Resist[êe]ncia a Gelo)/i) + allRes + fireCold + coldLight,
    light: sumMatches(text, /\+(\d+)%\s*(?:to Lightning Resistance|a Resist[êe]ncia a Raio|Resist[êe]ncia a Raio)/i) + allRes + fireLight + coldLight,
    chaos: sumMatches(text, /\+(\d+)%\s*(?:to Chaos Resistance|a Resist[êe]ncia a Caos|Resist[êe]ncia a Caos)/i),
    allRes,
    ms: sumMatches(text, /(\d+)%\s*(?:increased Movement Speed|de Velocidade de Movimento)/i),
    str: sumMatches(text, /\+(\d+)\s*(?:to Strength|a For[çc]a|de For[çc]a)/i),
    dex: sumMatches(text, /\+(\d+)\s*(?:to Dexterity|a Destreza|de Destreza)/i),
    int: sumMatches(text, /\+(\d+)\s*(?:to Intelligence|a Intelig[êe]ncia|de Intelig[êe]ncia)/i),
    spirit: sumMatches(text, /\+(\d+)\s*(?:to Spirit|de Esp[íi]rito|a Esp[íi]rito)/i),
    crit: sumMatches(text, /(\d+)%\s*increased Critical/i),
    speed: sumMatches(text, /(\d+)%\s*increased (?:Attack|Cast) Speed/i)
  };
}

export function scoreItem(item: ItemData | null | undefined, slotKey: string): number {
  if (!item) return 0;
  const s = parseItemModStats(item.m);
  let score =
    s.life * 1.15 +
    s.es * 0.65 +
    (s.fire + s.cold + s.light) * 1.4 +
    s.chaos * 1.7 +
    s.spirit * 2.4 +
    (s.str + s.dex + s.int) * 0.55 +
    (s.crit + s.speed) * 0.9;
  if (slotKey === "Boots") score += s.ms * 3.2;
  if (item.r === "UNIQUE") score += 22;
  else if (item.r === "RARE") score += 10;
  else if (item.r === "MAGIC") score += 4;
  return Math.round(score);
}

export function analyzeWeakSlots(c: CharacterStats): SlotAudit[] {
  const slots = ["Boots", "Belt", "Ring 1", "Ring 2", "Amulet", "Helmet", "Gloves", "Body Armour"];
  return slots.map(slot => {
    const item = c.itens[slot] ?? null;
    const issues: string[] = [];
    if (!item) {
      issues.push("Slot vazio");
    } else {
      const s = parseItemModStats(item.m);
      const eleTotal = s.fire + s.cold + s.light;
      if (slot === "Boots" && s.ms < 20) issues.push(`Move Speed baixo (${s.ms}%)`);
      if (s.life < 50 && s.es < 80 && item.r !== "UNIQUE" && slot !== "Amulet") issues.push("Pouca vida/escudo");
      if (eleTotal < 25 && item.r !== "UNIQUE") issues.push(`Pouca resistência (${eleTotal}%)`);
      if (item.r === "NORMAL" || item.r === "MAGIC") issues.push(`Raridade baixa (${item.r})`);
    }
    return { slot, item, score: scoreItem(item, slot), issues };
  }).sort((a, b) => a.score - b.score);
}

export function buildTradeUrl(slot = "Ring", league?: string, budget: BudgetTier = "budget"): string {
  const lg = (league || store.active().profile.league || DEFAULT_LEAGUE).trim();
  const cat = TRADE_CATEGORIES[slot] ?? "accessory.ring";
  const bud = ORIO_BUDGETS[budget];
  const price: Record<string, unknown> = { option: "exalted" };
  if (bud.maxEx !== null) price.max = bud.maxEx;
  const query = {
    query: {
      status: { option: "online" },
      filters: {
        type_filters: { filters: { category: { option: cat } } },
        trade_filters: { filters: { price } }
      }
    },
    sort: { price: "asc" }
  };
  return `https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(lg)}?q=${encodeURIComponent(JSON.stringify(query))}`;
}

export function detectSlotFromItemText(raw: string): string {
  const low = raw.toLowerCase();
  if (/boot|greaves|sandal|slippers|bota/.test(low)) return "Boots";
  if (/helmet|cap\b|hood|helm\b|mask|crown|capacete/.test(low)) return "Helmet";
  if (/gloves|gauntlet|mitts|luva/.test(low)) return "Gloves";
  if (/body armour|vest\b|coat\b|plate\b|robe\b|peitoral|armadura/.test(low)) return "Body Armour";
  if (/belt|sash|cinto/.test(low)) return "Belt";
  if (/amulet|amuleto/.test(low)) return "Amulet";
  if (/ring|anel/.test(low)) return "Ring 1";
  if (/bow|sword|mace|staff|wand|crossbow|spear|dagger|claw|sceptre|arma/.test(low)) return "Weapon 1";
  return "Ring 1";
}

export function looksLikePastedItem(text: string): boolean {
  if (/Rarity:|Raridade:|Item Class:|Implicits:/i.test(text)) return true;
  const lines = text.split("\n").filter(l => l.trim());
  return lines.length >= 4 && /\+\d+.*(Life|Vida|Resistance|Resist[êe]ncia|Spirit|Esp[íi]rito|Movement Speed)/i.test(text);
}

export function comparePastedItem(raw: string, budget: BudgetTier = "budget"): OrioReply {
  const parsed = parseItemText(raw);
  const slot = detectSlotFromItemText(raw);
  const equipped = store.active().char.itens[slot] ?? null;
  const sNew = parseItemModStats(parsed.m);
  const sOld = parseItemModStats(equipped?.m ?? []);
  const scoreNew = scoreItem(parsed, slot);
  const scoreOld = scoreItem(equipped, slot);
  const delta = scoreNew - scoreOld;
  const fmt = (a: number, b: number) => (a - b >= 0 ? `+${a - b}` : `${a - b}`);

  const verdict: "up" | "even" | "down" = delta > 15 ? "up" : delta >= -6 ? "even" : "down";
  const badge = verdict === "up"
    ? "✅ UPGRADE FORTE"
    : verdict === "even"
      ? "⚖️ TROCA LATERAL (só vale se barato)"
      : "❌ PIOR QUE O EQUIPADO";

  const char = store.active().char;
  const rawPen = Number(store.active().profile.resPenalty || 0);
  const ehpNow = char.hasData ? estimateEhp(char, rawPen) : null;
  const simulated: CharacterStats = {
    ...char,
    vida: (char.vida ?? 0) + (sNew.life - sOld.life) + (sNew.str - sOld.str) * 2,
    escudo: (char.escudo ?? 0) + (sNew.es - sOld.es),
    fogo: char.fogo !== null ? char.fogo + (sNew.fire - sOld.fire) : null,
    gelo: char.gelo !== null ? char.gelo + (sNew.cold - sOld.cold) : null,
    raio: char.raio !== null ? char.raio + (sNew.light - sOld.light) : null,
    caos: char.caos !== null ? char.caos + (sNew.chaos - sOld.chaos) : null
  };
  const ehpNext = char.hasData ? estimateEhp(simulated, rawPen) : null;

  const lines = [
    `${badge} · Slot: ${slot}`,
    `Novo: ${parsed.n} (score ${scoreNew}) vs Atual: ${equipped?.n ?? "Vazio"} (score ${scoreOld}) · Δ ${delta >= 0 ? "+" : ""}${delta}`,
    `• Vida: ${fmt(sNew.life, sOld.life)} | Escudo: ${fmt(sNew.es, sOld.es)}`,
    `• Fogo: ${fmt(sNew.fire, sOld.fire)}% | Gelo: ${fmt(sNew.cold, sOld.cold)}% | Raio: ${fmt(sNew.light, sOld.light)}% | Caos: ${fmt(sNew.chaos, sOld.chaos)}%`
  ];
  if (ehpNow && ehpNext) {
    const dElem = ehpNext.elemEhp - ehpNow.elemEhp;
    const dPhys = ehpNext.physEhp - ehpNow.physEhp;
    lines.push(`• **Simulação What-If (EHP):** Elem ${dElem >= 0 ? "+" : ""}${formatCompactNumber(dElem)} (${formatCompactNumber(ehpNext.elemEhp)}) · Fís ${dPhys >= 0 ? "+" : ""}${formatCompactNumber(dPhys)}`);
  }
  if (slot === "Boots") lines.push(`• Move Speed: ${fmt(sNew.ms, sOld.ms)}%`);
  if (sNew.spirit || sOld.spirit) lines.push(`• Espírito: ${fmt(sNew.spirit, sOld.spirit)}`);
  if (sNew.str || sNew.dex || sNew.int || sOld.str || sOld.dex || sOld.int) {
    lines.push(`• Atributos: Str ${fmt(sNew.str, sOld.str)} | Dex ${fmt(sNew.dex, sOld.dex)} | Int ${fmt(sNew.int, sOld.int)}`);
  }
  if (store.state.orio.showConversions) {
    const est = estimateItemValue(parsed, slot, store.state.economy);
    const farmRate = store.state.orio.farmRateExPerHour || DEFAULT_FARM_EX_PER_HOUR;
    const midEx = Math.round((est.minEx + est.maxEx) / 2);
    lines.push(`• Valor estimado (ref.): **${est.label}** · Farm: **${formatFarmTime(midEx, farmRate)}**`);
  }

  return {
    tag: "compare",
    verdict,
    text: lines.join("\n"),
    links: [{ label: `🛒 Comparar ${slot} no Trade`, url: buildTradeUrl(slot, undefined, budget) }]
  };
}

interface CommunityCombo {
  combo: string[];
  note: string;
}

export const COMMUNITY_GEM_COMBOS: Record<string, CommunityCombo> = {
  spark: {
    combo: ["Spark", "Pierce", "Projectile Acceleration", "Considered Casting", "Arcane Tempo", "Lightning Penetration"],
    note: "Mais popular na comunidade: projéteis rápidos + perfuração + Archmage/Cast on Shock p/ limpar mapas e derreter chefes."
  },
  arc: {
    combo: ["Arc", "Considered Casting", "Elemental Focus", "Lightning Penetration", "Rapid Casting"],
    note: "Foca dano por golpe e velocidade de conjuração para encadear choque rápido em grupos."
  },
  comet: {
    combo: ["Comet", "Spell Echo", "Considered Casting", "Elemental Focus", "Concentrated Effect"],
    note: "Combo padrão de chefe (manual ou via Cast on Freeze/Shock) para máximo dano explosivo."
  },
  fireball: {
    combo: ["Fireball", "Scattershot", "Fire Penetration", "Elemental Focus", "Flame Wall (sinergia)"],
    note: "Passar as bolas de fogo através da Flame Wall multiplica o dano adicionado de fogo."
  },
  "lightning arrow": {
    combo: ["Lightning Arrow", "Martial Tempo", "Primal Armament", "Lightning Infusion", "Elemental Focus"],
    note: "Excelente combinação de mapa com Lightning Rod para explodir chefes."
  },
  "lightning rod": {
    combo: ["Lightning Rod", "Scattershot", "Magnified Effect", "Lightning Penetration", "Concentrated Effect"],
    note: "Planta várias hastes e ativa tudo em cadeia com Lightning Arrow."
  },
  "gas arrow": {
    combo: ["Gas Arrow", "Scattershot", "Martial Tempo", "Concentrated Effect", "Flame Wall (detonar)"],
    note: "Nuvem de veneno detonada por ignição/Flame Wall gera burst altíssimo em early/midgame."
  },
  "ice strike": {
    combo: ["Ice Strike", "Close Combat", "Martial Tempo", "Primal Armament", "Crescendo"],
    note: "Combinação clássica de Monge (Invoker): altíssima velocidade de ataque + congelamento constante para Herald of Ice."
  },
  "tempest flurry": {
    combo: ["Tempest Flurry", "Martial Tempo", "Close Combat", "Lightning Infusion", "Primal Armament"],
    note: "Atinge muito rápido para acionar Bell, choque e gatilhos de Tempest/Cast on Shock."
  },
  "shattering palm": {
    combo: ["Shattering Palm", "Magnified Effect", "Close Combat", "Cold Exposure", "Freeze"],
    note: "Excelente iniciador de Monge para aplicar gelo/congelamento e limpar pacotes inteiros."
  },
  "ice shot": {
    combo: ["Ice Shot", "Scattershot", "Martial Tempo", "Cold Exposure", "Elemental Armament"],
    note: "Combina bem com Herald of Ice para explosões em cadeia."
  },
  "rolling slam": {
    combo: ["Rolling Slam", "Fist of War", "Heavy Swing", "Brutality", "Close Combat"],
    note: "Dano físico pesado + atordoamento fácil para finalizar com Boneshatter."
  },
  boneshatter: {
    combo: ["Boneshatter", "Magnified Effect", "Brutality", "Heavy Swing", "Martial Tempo"],
    note: "Finalizador padrão de Guerreiro contra inimigos prontos para atordoar (Primed for Stun)."
  },
  "hammer of the gods": {
    combo: ["Hammer of the Gods", "Fist of War", "Concentrated Effect", "Brutality", "Hourglass"],
    note: "Cooldown longo, mas maior dano único do Guerreiro contra chefes."
  },
  contagion: {
    combo: ["Contagion", "Magnified Effect", "Prolonged Duration", "Chaos Mastery"],
    note: "Sempre combine com Essence Drain para espalhar o dano contínuo de caos na tela."
  },
  "essence drain": {
    combo: ["Essence Drain", "Chaos Infusion", "Prolonged Duration", "Pierce", "Swift Affliction"],
    note: "Principal fonte de DoT de caos; mantenha o debuff junto com Contagion e Despair."
  },
  "cast on shock": {
    combo: ["Cast on Shock", "Comet / Arc", "Elemental Focus", "Lightning Penetration", "Considered Casting"],
    note: "Use com alta chance de choque e Espírito suficiente (+100 na campanha)."
  },
  "cast on freeze": {
    combo: ["Cast on Freeze", "Comet", "Elemental Focus", "Concentrated Effect", "Cold Penetration"],
    note: "Gatilho meta de frio: congela mobs e dispara Cometa automaticamente."
  },
  "herald of ice": {
    combo: ["Herald of Ice", "Magnified Effect", "Cold Penetration", "Elemental Focus"],
    note: "Ótimo para explosões de mapa junto com Ice Strike ou Ice Shot."
  },
  "herald of thunder": {
    combo: ["Herald of Thunder", "Lightning Penetration", "Magnified Effect", "Elemental Focus"],
    note: "Complementa clears de raio e ativa efeitos em cadeia com Herald of Ice."
  }
};

export function recommendSupportsForSkill(skillName: string, equippedSupports: string[] = []): OrioReply {
  const clean = skillName.trim();
  const key = clean.toLowerCase().replace(/\s+(i|ii|iii|iv|v)$/i, "").trim();
  const ptName = translateGemName(clean);
  const title = ptName.toLowerCase() !== clean.toLowerCase() ? `${ptName} (${clean})` : clean;

  const rec = store.active();
  const group = rec.char.skills.find(s => s.active.name.toLowerCase() === clean.toLowerCase());
  const usedSupports = equippedSupports.length ? equippedSupports : (group?.supports.map(s => s.name) ?? []);
  const compat = repoeCompatibleSupports(clean, usedSupports);
  const combo = COMMUNITY_GEM_COMBOS[key];
  const tags = compat.tags;

  const lines: string[] = [`💎 Análise de reforços — ${title}`];
  if (group?.dps || group?.avgDmg) {
    const stats = [
      group.dps ? `DPS: ${formatCompactNumber(group.dps)}` : "",
      group.avgDmg ? `Dano médio: ${formatCompactNumber(group.avgDmg)}` : "",
      group.castSpeed ? `Veloc.: ${group.castSpeed.toFixed(2)}/s` : "",
      group.critChance ? `Crítico: ${group.critChance.toFixed(1)}%` : ""
    ].filter(Boolean);
    lines.push(`• Atual: ${stats.join(" · ")}`);
  }
  if (tags.length) lines.push(`• Tags: ${tags.map(t => t.replace(/_/g, " ")).join(", ")}`);

  if (usedSupports.length) {
    lines.push(`• Equipados (${usedSupports.length}): ${usedSupports.map(s => translateGemName(s)).join(", ")}`);
  }

  if (compat.suggested.length) {
    lines.push("\nReforços compatíveis recomendados (repoe-fork/poe2):");
    for (const s of compat.suggested.slice(0, 5)) {
      const lbl = s.pt.toLowerCase() !== s.name.toLowerCase() ? `${s.pt} (${s.name})` : s.name;
      lines.push(`• ${lbl}${s.desc ? ` — ${s.desc.slice(0, 115)}${s.desc.length > 115 ? "…" : ""}` : ""}`);
    }
  } else if (usedSupports.length) {
    lines.push("\n• Você já usa vários reforços recomendados oficiais para esta habilidade!");
  } else {
    lines.push("\n• Não há lista automática de reforços oficiais para esta gema no índice atual.");
  }

  if (combo) {
    lines.push(`\nCombinação mais usada pela comunidade:\n• ${combo.combo.join(" + ")}\n• ${combo.note}`);
  } else if (tags.length) {
    const hints: string[] = [];
    if (tags.includes("spell")) hints.push("Considered Casting, Rapid Casting e Elemental Focus para escalar DPS de magia");
    if (tags.includes("attack")) hints.push("Martial Tempo, Primal Armament e Close Combat para DPS de ataque");
    if (tags.includes("projectile")) hints.push("Pierce/Chain/Scattershot para limpeza de mapa");
    if (tags.includes("lightning") || tags.includes("cold") || tags.includes("fire")) {
      hints.push("Penetração elemental do seu elemento principal contra chefes");
    }
    if (hints.length) {
      lines.push(`\nDicas de dano para as tags desta skill:\n• ${hints.join("\n• ")}`);
    }
  }

  return {
    tag: "gems",
    text: lines.join("\n")
  };
}

export function recommendJewels(budget: BudgetTier = "budget"): OrioReply {
  const rec = store.active();
  const c = rec.char;
  const rates = store.state.economy;
  const pen = c.resIncludesPenalty ? 0 : Number(rec.profile.resPenalty || 0);
  const jewels = c.joias ?? [];
  const lowClass = `${c.classe} ${c.baseClasse ?? ""}`.toLowerCase();

  let hasLife = 0, hasRes = 0, hasCrit = 0, hasSpeed = 0, hasDmg = 0;
  for (const j of jewels) {
    const txt = j.m.join(" ").toLowerCase();
    if (/life|vida|energy shield|escudo/.test(txt)) hasLife++;
    if (/resistance|resist/.test(txt)) hasRes++;
    if (/crit|crític/.test(txt)) hasCrit++;
    if (/speed|veloc/.test(txt)) hasSpeed++;
    if (/damage|dano/.test(txt)) hasDmg++;
  }

  const jewelType = /monk|invoker|assassin|shadow|ranger|deadeye|huntress/.test(lowClass)
    ? "Emerald (Evasão / Crítico / Velocidade de Ataque)"
    : /witch|sorceress|stormweaver|chronomancer|lich/.test(lowClass)
      ? "Sapphire (Escudo de Energia / Dano Elemental / Crítico de Magia)"
      : "Ruby (Vida / Armadura / Dano Físico ou Fogo)";

  const missing: string[] = [];
  if ((c.fogo !== null && c.fogo + pen < 75) || (c.gelo !== null && c.gelo + pen < 75) || (c.raio !== null && c.raio + pen < 75)) {
    missing.push("Resistência Elemental / All Elemental Resistances (+10–15%)");
  }
  if (hasCrit < 2) missing.push("Chance & Dano de Crítico (principal multiplicador de DPS)");
  if (hasSpeed < 2) missing.push("Velocidade de Ataque / Conjuração");
  if (hasLife < 2) missing.push("% Máximo de Escudo de Energia ou Vida / Recarga");
  if (hasDmg < 2) missing.push("% Dano Elemental / Dano do seu tipo principal");

  const bud = ORIO_BUDGETS[budget];
  const priceLine = bud.maxEx
    ? `Orçamento alvo: **${formatExWithDiv(bud.maxEx, rates)}**`
    : "Orçamento alvo: **Endgame (Time-Lost / Joias 4 mods)**";

  const lines = [
    `**💎 Análise de Joias — ${rec.profile.name}**`,
    `• Joias equipadas: **${jewels.length}** (${c.tree.jewelSockets ?? jewels.length} engastes)`,
    `• Base ideal p/ sua classe: **${jewelType}**`,
    `• ${priceLine}`,
    "",
    "**Prioridades recomendadas para suas joias:**",
    ...missing.slice(0, 4).map(m => `• ${m}`),
    "",
    "**Combinação meta da comunidade:**",
    "• **Econômico:** 2 mods de dano/velocidade + 1 mod defensivo (ES/Vida ou Res).",
    "• **Endgame:** Crítico + Dano Elemental + Velocidade + Time-Lost Jewel com raio em notáveis."
  ];

  return {
    tag: "jewels",
    text: lines.join("\n"),
    links: [{ label: `💎 Buscar Joias (${bud.maxEx ? `≤${bud.maxEx} Ex` : "Endgame"})`, url: buildTradeUrl("Jewel", rec.profile.league, budget) }]
  };
}

export class OrioEngine {
  history: OrioMessage[] = [];

  getSessionKey(): string {
    const ls = localStorage.getItem(ORIO_KEY_STORAGE) ?? "";
    const ss = sessionStorage.getItem(ORIO_KEY_STORAGE) ?? "";
    return (ls || ss).trim();
  }

  setSessionKey(key: string): void {
    const clean = key.trim();
    if (!clean) {
      sessionStorage.removeItem(ORIO_KEY_STORAGE);
      localStorage.removeItem(ORIO_KEY_STORAGE);
      return;
    }
    if (store.state.orio.persistKey) {
      localStorage.setItem(ORIO_KEY_STORAGE, clean);
      sessionStorage.removeItem(ORIO_KEY_STORAGE);
    } else {
      sessionStorage.setItem(ORIO_KEY_STORAGE, clean);
      localStorage.removeItem(ORIO_KEY_STORAGE);
    }
  }

  formatEconomyReply(query?: string): OrioReply {
    const rates = store.state.economy;
    const parsed = query ? parseCurrencyQuery(query) : null;
    if (parsed) {
      const result = convertCurrency(parsed.amount, parsed.from, parsed.to, rates);
      return {
        tag: "economy",
        text: `**💱 Conversão rápida (${rates.source === "poe.ninja" ? "poe.ninja" : rates.source === "manual" ? "Manual" : "Ref."}):**\n• **${parsed.amount} ${CURRENCY_META[parsed.from].label}** = **${formatCurrencyAmount(result, parsed.to)}**\n\n• 1 Divine = **${rates.divineToEx} Ex** | 1 Chaos = **${rates.chaosToEx} Ex** | 1 Vaal = **${rates.vaalToEx} Ex**`
      };
    }
    const rec = store.active();
    const weak = analyzeWeakSlots(rec.char).slice(0, 2);
    const estLines = weak
      .filter(w => w.item)
      .map(w => `• ${w.slot} (${w.item!.n}): **${estimateItemValue(w.item, w.slot, rates).label}**`);
    return {
      tag: "economy",
      text: [
        `**💱 Cotações atuais (${rates.source === "poe.ninja" ? "poe.ninja" : rates.source === "manual" ? "Manual" : "Referência"}):**`,
        `• 1 Divine Orb = **${rates.divineToEx} Exalted**`,
        `• 1 Chaos Orb = **${rates.chaosToEx} Exalted**`,
        `• 1 Vaal Orb = **${rates.vaalToEx} Exalted** · 1 Alch = **${rates.alchemyToEx} Ex**`,
        ...(estLines.length ? ["", "**Estimativa dos seus itens em análise:**", ...estLines] : []),
        "",
        "• Pergunte ex.: *quanto vale 2 div em ex* ou ajuste as taxas na aba **Trade**."
      ].join("\n")
    };
  }

  formatFilterReply(): OrioReply {
    const rec = store.active();
    const c = rec.char;
    const preset = store.state.orio.goalPreset || "balanced";
    const pen = c.resIncludesPenalty ? 0 : Number(rec.profile.resPenalty || 0);
    const miss: string[] = [];
    if (c.fogo !== null && c.fogo + pen < 75) miss.push("Fogo");
    if (c.gelo !== null && c.gelo + pen < 75) miss.push("Gelo");
    if (c.raio !== null && c.raio + pen < 75) miss.push("Raio");
    const chaosGoal = GOAL_PRESETS[preset].chaosGoal;
    if (c.caos !== null && c.caos + pen < chaosGoal) miss.push("Caos");
    const weakSlots = analyzeWeakSlots(c).slice(0, 4).map(w => w.slot);
    const result = generateBuildFilter(rec.profile.name, rec.profile.league, c, weakSlots, miss, preset);
    return {
      tag: "filter",
      text: [
        `**🧹 Filtro PoE2 1.0 gerado — ${result.filename}**`,
        ...result.summary.map(s => `• ${s}`),
        "",
        "Toque em **Baixar .filter** abaixo e coloque em `Documentos/My Games/Path of Exile 2/`."
      ].join("\n"),
      downloadFile: {
        filename: result.filename,
        content: result.content,
        label: `⬇️ Baixar ${result.filename}`
      }
    };
  }

  formatKnowledgeReply(rawPrompt: string): OrioReply {
    const cleaned = rawPrompt
      .replace(/^(o que [ée]|explique|busca|buscar|procura|procurar|me fale sobre|sobre|info|dados de|unico|único|base|keystone)\s+/i, "")
      .replace(/[?!.,]+$/g, "")
      .trim();
    const hits = searchKnowledge(cleaned || rawPrompt, 6);
    if (!hits.length) {
      return {
        tag: "knowledge",
        text: `Não encontrei **"${cleaned || rawPrompt}"** no índice local (\`repoe-fork/poe2\`).\n• Tente o nome exato em inglês ou PT-BR (ex.: *Bramblejack*, *Chaos Inoculation*, *Sapphire*, *Waxed Jacket*).`
      };
    }
    const kindIcon: Record<string, string> = {
      unique: "🟠",
      base: "⚪",
      keystone: "🟡",
      ascendancy: "🟣"
    };
    return {
      tag: "knowledge",
      text: [
        `**📚 Conhecimento local PoE2 (\`repoe-fork/poe2\`):**`,
        ...hits.map(h => `• ${kindIcon[h.type] ?? "•"} **${h.pt !== h.en ? `${h.pt} (${h.en})` : h.en}** — *${h.category}*\n  ${h.detail}`)
      ].join("\n")
    };
  }

  recommendTrade(slotReq = "auto", budget: BudgetTier = "budget"): OrioReply {
    const rec = store.active();
    const c = rec.char;
    const rates = store.state.economy;
    const preset = store.state.orio.goalPreset || "balanced";
    const presetMeta = GOAL_PRESETS[preset];
    const farmRate = store.state.orio.farmRateExPerHour || DEFAULT_FARM_EX_PER_HOUR;
    const pen = c.resIncludesPenalty ? 0 : Number(rec.profile.resPenalty || 0);
    const bud = ORIO_BUDGETS[budget];
    const miss: string[] = [];
    if (c.fogo !== null && c.fogo + pen < 75) miss.push(`Fogo +${75 - (c.fogo + pen)}%`);
    if (c.gelo !== null && c.gelo + pen < 75) miss.push(`Gelo +${75 - (c.gelo + pen)}%`);
    if (c.raio !== null && c.raio + pen < 75) miss.push(`Raio +${75 - (c.raio + pen)}%`);
    if (c.caos !== null && c.caos + pen < presetMeta.chaosGoal) miss.push(`Caos +${presetMeta.chaosGoal - (c.caos + pen)}%`);

    const chosen = slotReq === "auto" ? (analyzeWeakSlots(c)[0]?.slot ?? "Ring") : slotReq;
    const normalized = chosen.startsWith("Ring") ? "Ring" : chosen.startsWith("Weapon") ? "Weapon" : chosen;

    const budgetText = bud.maxEx && store.state.orio.showConversions
      ? `${formatExWithDiv(bud.maxEx, rates)} · Farm: **${formatFarmTime(bud.maxEx, farmRate)}**`
      : bud.label;

    const bullets = [
      `Categoria: **${normalized}** · Objetivo: **${presetMeta.label}**`,
      `Orçamento: **${budgetText}** (menor preço primeiro)`
    ];
    if (normalized === "Boots") bullets.push(`Movement Speed ≥ ${preset === "zoom_mapper" ? Math.max(25, bud.msMin) : bud.msMin}%`);
    if (normalized !== "Weapon") bullets.push(`Vida Máxima ≥ +${preset === "hc_tank" ? bud.lifeMin + 15 : bud.lifeMin}`);
    if (miss.length && normalized !== "Weapon") bullets.push(`Priorizar: ${miss.slice(0, 3).join(", ")}`);
    else if (normalized !== "Weapon") bullets.push(`Resistência elemental total ≥ ${bud.resMin}%`);

    const links: ActionLink[] = [
      { label: `🛒 Buscar ${normalized} (${bud.maxEx ? `≤${bud.maxEx} Ex` : "Endgame"})`, url: buildTradeUrl(normalized, rec.profile.league, budget) }
    ];
    if (normalized !== "Ring" && miss.length) {
      links.push({ label: "💍 Anel econômico p/ res.", url: buildTradeUrl("Ring", rec.profile.league, budget) });
    }
    if (normalized !== "Boots") {
      links.push({ label: "🥾 Botas (+Move Speed)", url: buildTradeUrl("Boots", rec.profile.league, budget) });
    }

    return {
      tag: "trade",
      text: `**🛒 Plano de compra do Orio — ${normalized} (${rec.profile.league}):**\n• ${bullets.join("\n• ")}\n\nDica de economia: use **Weighted Sum** (Fogo/Gelo/Raio peso 1 + All Res peso 3) para achar itens mistos até 50% mais baratos.`,
      links
    };
  }

  localReply(intent: string, budget: BudgetTier = "budget", slotReq = "auto", rawPrompt = ""): OrioReply {
    const rec = store.active();
    const c = rec.char;
    const camp = computeCampaignSummary(rec.quests);
    const preset = store.state.orio.goalPreset || "balanced";
    const presetMeta = GOAL_PRESETS[preset];
    const farmRate = store.state.orio.farmRateExPerHour || DEFAULT_FARM_EX_PER_HOUR;
    const pen = c.resIncludesPenalty ? 0 : Number(rec.profile.resPenalty || 0);
    const eff = (v: number | null) => (v !== null ? v + pen : null);
    const f = eff(c.fogo), g = eff(c.gelo), r = eff(c.raio), k = eff(c.caos);

    if (intent === "economy") return this.formatEconomyReply(rawPrompt);
    if (intent === "knowledge") return this.formatKnowledgeReply(rawPrompt);
    if (!c.hasData && intent !== "buffs") {
      return {
        tag: "audit",
        text: "Olá! Eu sou o **Orio**. Ainda não há ficha carregada neste perfil.\nImporte seu código PoB ou arquivo JSON em **Opções → Fontes** para eu auditar seus itens, resistências, EHP, gemas, joias e gerar seu `.filter`."
      };
    }

    if (intent === "filter") return this.formatFilterReply();
    if (intent === "trade") return this.recommendTrade(slotReq, budget);
    if (intent === "jewels") return recommendJewels(budget);

    if (intent === "buffs") {
      const pending = rec.quests.filter(q => !q.done);
      if (!pending.length) {
        return { tag: "buffs", text: `Campanha **100% concluída** (${camp.totalDone}/${camp.total})! Todos os buffs permanentes já foram adquiridos.` };
      }
      const resPending = pending.filter(q => q.cat === "res").slice(0, 4);
      const spPending = pending.filter(q => q.cat === "spirit");
      const ptsPending = pending.filter(q => q.cat === "points");
      const parts = [`**Campanha em ${camp.pct}% (${camp.totalDone}/${camp.total}):**`];
      if (resPending.length) parts.push(`• **Resistências grátis:**\n  ${resPending.map(q => `${formatActLabel(q.act)} — ${q.name} (${q.eff})`).join("\n  ")}`);
      if (spPending.length) parts.push(`• **Espírito grátis:**\n  ${spPending.map(q => `${formatActLabel(q.act)} — ${q.name} (+${q.val})`).join("\n  ")}`);
      if (ptsPending.length) parts.push(`• Faltam **${ptsPending.length * 2} pontos** de passiva de conjunto de arma.`);
      return { tag: "buffs", text: parts.join("\n\n") };
    }

    if (intent === "res") {
      const missing: string[] = [];
      if (f !== null && f < 75) missing.push(`Fogo ${f}% (faltam ${75 - f}%)`);
      if (g !== null && g < 75) missing.push(`Gelo ${g}% (faltam ${75 - g}%)`);
      if (r !== null && r < 75) missing.push(`Raio ${r}% (faltam ${75 - r}%)`);
      if (k !== null && k < presetMeta.chaosGoal) missing.push(`Caos ${k}% (meta ${presetMeta.label}: ${presetMeta.chaosGoal}%+)`);
      if (!missing.length) {
        return { tag: "res", text: `Resistências fechadas para **${presetMeta.label}** (Elementais **75%+**, Caos **${presetMeta.chaosGoal}%+**)! Agora o melhor retorno é Vida/ES, Move Speed e DPS.` };
      }
      const free = rec.quests.filter(q => !q.done && q.cat === "res").slice(0, 3);
      const freeText = free.length ? `\n\n**Antes de gastar currency, pegue grátis:**\n• ${free.map(q => `${formatActLabel(q.act)} — ${q.name} (${q.eff})`).join("\n• ")}` : "";
      const tr = this.recommendTrade("Ring", budget);
      return {
        tag: "res",
        text: `**Auditoria de resistências (${rec.profile.name} · ${presetMeta.label}):**\n• ${missing.join("\n• ")}${freeText}\n\n${tr.text}`,
        links: tr.links
      };
    }

    if (intent.startsWith("skill:")) {
      const targetSkill = intent.slice(6).trim();
      if (targetSkill) return recommendSupportsForSkill(targetSkill);
    }

    if (intent === "gems") {
      const skillGroups = c.skills.length ? c.skills : [];
      if (!skillGroups.length && !c.gemas.length) {
        return { tag: "gems", text: "Nenhuma gema encontrada ainda. Importe o código PoB do poe.ninja ou JSON da API GGG para o Orio analisar suas skills, reforços e dano." };
      }
      const summary = skillGroups.length
        ? skillGroups.slice(0, 6).map(g => {
            const name = translateGemName(g.active.name);
            const metrics = [
              g.dps ? `DPS ${formatCompactNumber(g.dps)}` : "",
              g.avgDmg ? `Dano ${formatCompactNumber(g.avgDmg)}` : "",
              `${g.supports.length} ref.`
            ].filter(Boolean).join(" · ");
            return `• ${name} (${metrics})`;
          })
        : c.gemas.slice(0, 6).map(group => `• ${translateGemName(group[0])} (${Math.max(0, group.length - 1)} ref.)`);

      const mainSkill = skillGroups.length
        ? [...skillGroups].sort((a, b) => (b.dps ?? b.avgDmg ?? 0) - (a.dps ?? a.avgDmg ?? 0))[0]
        : null;
      const deep = mainSkill
        ? `\n\n${recommendSupportsForSkill(mainSkill.active.name, mainSkill.supports.map(s => s.name)).text}`
        : (c.gemas[0]?.[0] ? `\n\n${recommendSupportsForSkill(c.gemas[0][0], c.gemas[0].slice(1)).text}` : "");

      return {
        tag: "gems",
        text: `**Gemas carregadas (${summary.length} principais · Espírito campanha +${camp.spirit}/110):**\n${summary.join("\n")}${deep}`
      };
    }

    // Auditoria completa (default) com EHP + Objetivo + Horas de Farm
    const weak = analyzeWeakSlots(c);
    const top2 = weak.slice(0, 2);
    const ehp = estimateEhp(c, rec.profile.resPenalty);
    const alerts: string[] = [];
    if (f !== null && f < 75) alerts.push(`Fogo ${f}%`);
    if (g !== null && g < 75) alerts.push(`Gelo ${g}%`);
    if (r !== null && r < 75) alerts.push(`Raio ${r}%`);
    if (k !== null && k < presetMeta.chaosGoal) alerts.push(`Caos ${k}% (meta ${presetMeta.chaosGoal}%)`);
    if (c.vida !== null && c.vida < 1500 && (c.escudo ?? 0) < 800 && (c.nivel ?? 0) >= 65) {
      alerts.push(`Pool defensivo baixo (Vida ${c.vida} / ES ${c.escudo ?? 0})`);
    }

    const lines = [
      `**🩺 Auditoria do Orio — ${rec.profile.name}** (${c.classe || "Classe ?"} · Nv.${c.nivel ?? "–"} · Campanha ${camp.pct}%)`,
      `• **Objetivo ativo:** ${presetMeta.label} — *${presetMeta.hint}*`,
      `• **EHP estimado:** Elemental **${formatCompactNumber(ehp.elemEhp)}** · Físico **${formatCompactNumber(ehp.physEhp)}** · Caos **${formatCompactNumber(ehp.chaosEhp)}**`,
      alerts.length && store.state.orio.autoAlertRes ? `• **Atenção:** ${alerts.join(" · ")}` : "• Defesas e resistências elementais equilibradas!",
      `• **Slots mais fracos p/ upgrade:**\n  ${top2.map(w => {
        const est = w.item ? estimateItemValue(w.item, w.slot, store.state.economy) : null;
        const hrs = est && store.state.orio.showConversions ? ` · ${formatFarmTime(Math.round((est.minEx + est.maxEx) / 2), farmRate)}` : "";
        return `${w.slot}: ${w.item?.n ?? "Vazio"} (score ${w.score})${w.issues.length ? ` — ${w.issues.join(", ")}` : ""}${hrs}`;
      }).join("\n  ")}`
    ];
    if (store.state.orio.showConversions) {
      lines.push(`• **Economia:** 1 Div = **${store.state.economy.divineToEx} Ex** · Ritmo: **${farmRate} Ex/h**`);
    }
    if (store.state.orio.autoSuggestGems && c.skills.length) {
      lines.push("• Dica: toque em **Gemas**, **Joias** ou **Filtro** acima — ou cole um item do Trade para simular What-If.");
    }

    return {
      tag: "audit",
      text: lines.join("\n"),
      links: [{ label: `🛒 Buscar ${top2[0]?.slot ?? "Ring"} barato`, url: buildTradeUrl(top2[0]?.slot ?? "Ring", rec.profile.league, budget) }]
    };
  }

  private findMentionedSkill(text: string): string | null {
    const low = text.toLowerCase();
    const rec = store.active();
    for (const g of rec.char.skills) {
      const en = g.active.name.toLowerCase();
      const pt = translateGemName(g.active.name).toLowerCase();
      if ((en.length >= 3 && low.includes(en)) || (pt.length >= 3 && low.includes(pt))) {
        return g.active.name;
      }
    }
    for (const k of Object.keys(COMMUNITY_GEM_COMBOS)) {
      if (low.includes(k) || low.includes(translateGemName(k).toLowerCase())) {
        return k;
      }
    }
    return null;
  }

  private inferIntent(text: string): string {
    const low = text.toLowerCase();
    if (/\.filter|loot\s*filter|gerar\s+filtro|criar\s+filtro|\bfiltro\b/.test(low)) return "filter";
    if (parseCurrencyQuery(text) || /cota[çc][ãa]o|divine|exalted|convers|pre[çc]o\s+d|farm/.test(low)) return "economy";
    if (/joia|jewel|time-lost|engaste/.test(low)) return "jewels";
    const mentionedSkill = this.findMentionedSkill(text);
    if (mentionedSkill && /refor|suport|combo|combina|melhor|dano|dps|gema|link|usar|funciona/.test(low)) {
      return `skill:${mentionedSkill}`;
    }
    if (/trade|compr|barat|upgrade|mercado/.test(low)) return "trade";
    if (/res\b|resist|fogo|gelo|raio|caos|fire|cold|light|chaos/.test(low)) return "res";
    if (/buff|ato|campanha|p[óo]s-campanha|endgame|miss[ãa]o|quest|espirito|esp[íi]rito/.test(low)) return "buffs";
    if (/gema|skill|suporte|refor|combo|combina|dano|dps|gem/.test(low)) return "gems";
    if (/o que [ée]|explique|busca|unico|único|keystone|base\s+de|procur/.test(low) || searchKnowledge(text, 1).some(h => h.score >= 80)) {
      return "knowledge";
    }
    return "audit";
  }

  private buildContextJson() {
    const rec = store.active();
    const c = rec.char;
    const camp = computeCampaignSummary(rec.quests);
    const preset = store.state.orio.goalPreset || "balanced";
    const presetMeta = GOAL_PRESETS[preset];
    const pen = c.resIncludesPenalty ? 0 : Number(rec.profile.resPenalty || 0);
    const ehp = estimateEhp(c, rec.profile.resPenalty);
    return {
      personagem: rec.profile.name,
      liga: rec.profile.league,
      objetivo: presetMeta.label,
      meta_caos: presetMeta.chaosGoal,
      ritmo_farm_ex_hora: store.state.orio.farmRateExPerHour || DEFAULT_FARM_EX_PER_HOUR,
      classe: c.classe,
      nivel: c.nivel,
      vida: c.vida,
      escudo: c.escudo,
      evasao: c.evasao,
      armadura: c.armadura,
      ehp_estimado: ehp,
      dps_total: c.fullDps,
      dano_medio: c.avgDmg ?? null,
      taxas_moeda: {
        divine_em_exalted: store.state.economy.divineToEx,
        chaos_em_exalted: store.state.economy.chaosToEx,
        fonte: store.state.economy.source
      },
      resistencias: {
        fogo: c.fogo !== null ? c.fogo + pen : null,
        gelo: c.gelo !== null ? c.gelo + pen : null,
        raio: c.raio !== null ? c.raio + pen : null,
        caos: c.caos !== null ? c.caos + pen : null
      },
      campanha_pct: camp.pct,
      buffs_pendentes: rec.quests.filter(q => !q.done).slice(0, 8).map(q => `${formatActLabel(q.act)}: ${q.name} (${q.eff})`),
      slots_fracos: analyzeWeakSlots(c).slice(0, 3).map(w => ({ slot: w.slot, item: w.item?.n ?? "Vazio", score: w.score, issues: w.issues })),
      joias: c.joias.map(j => ({ nome: j.n, base: j.b, mods: j.m.slice(0, 5) })),
      skills_detalhadas: c.skills.slice(0, 8).map(g => ({
        ativa: g.active.name,
        dps: g.dps,
        dano_medio: g.avgDmg,
        veloc: g.castSpeed,
        crit: g.critChance,
        reforcos: g.supports.map(s => s.name),
        tags: repoeGemLink(g.active.name)?.tags ?? [],
        recomendados_repoe: repoeGemLink(g.active.name)?.recommended.slice(0, 8) ?? []
      }))
    };
  }

  private executeLocalTool(name: string, args: Record<string, unknown>, budget: BudgetTier): Record<string, unknown> {
    if (name === "buscar_conhecimento") {
      const q = String(args.consulta ?? "");
      return { resultados: searchKnowledge(q, 6) };
    }
    if (name === "diagnosticar_build") {
      return this.buildContextJson();
    }
    if (name === "buscar_gema_e_reforcos") {
      const sk = String(args.habilidade ?? "");
      const rec = store.active();
      const hit = rec.char.skills.find(g => g.active.name.toLowerCase() === sk.toLowerCase());
      const compat = repoeCompatibleSupports(sk, hit?.supports.map(s => s.name) ?? []);
      const combo = COMMUNITY_GEM_COMBOS[sk.toLowerCase()] ?? null;
      return { habilidade: sk, tags: compat.tags, equipados: compat.equipped, sugeridos: compat.suggested, combo_comunidade: combo };
    }
    if (name === "calcular_economia") {
      const val = Number(args.quantidade ?? 1);
      const from = (String(args.de ?? "divine") as keyof typeof CURRENCY_META);
      const to = (String(args.para ?? "exalted") as keyof typeof CURRENCY_META);
      const rates = store.state.economy;
      const converted = convertCurrency(val, CURRENCY_META[from] ? from : "divine", CURRENCY_META[to] ? to : "exalted", rates);
      const exEq = convertCurrency(val, CURRENCY_META[from] ? from : "divine", "exalted", rates);
      return {
        resultado: converted,
        equivalente_exalted: Math.round(exEq),
        tempo_farm: formatFarmTime(exEq, store.state.orio.farmRateExPerHour || DEFAULT_FARM_EX_PER_HOUR),
        taxas: rates
      };
    }
    if (name === "gerar_link_trade2") {
      const slot = String(args.slot ?? "Ring");
      const tier = (String(args.orcamento ?? budget) as BudgetTier);
      return { slot, url: buildTradeUrl(slot, store.active().profile.league, ORIO_BUDGETS[tier] ? tier : budget) };
    }
    if (name === "sugerir_joias") {
      return { recomendacao: recommendJewels(budget).text };
    }
    return { erro: `Ferramenta desconhecida: ${name}` };
  }

  private getToolDeclarations() {
    return [
      {
        type: "function",
        name: "buscar_conhecimento",
        description: "Busca únicos, bases de equipamento, keystones e nós de ascendência no índice local repoe-fork/poe2 (PT-BR e EN).",
        parameters: {
          type: "object",
          properties: { consulta: { type: "string", description: "Nome do item, base, keystone ou ascendência." } },
          required: ["consulta"]
        }
      },
      {
        type: "function",
        name: "diagnosticar_build",
        description: "Retorna todos os dados reais do personagem: vida, ES, EHP estimado, resistências, DPS, campanha, objetivo e slots fracos.",
        parameters: { type: "object", properties: {} }
      },
      {
        type: "function",
        name: "buscar_gema_e_reforcos",
        description: "Consulta reforços compatíveis e combinações populares da comunidade para uma habilidade do PoE2.",
        parameters: {
          type: "object",
          properties: { habilidade: { type: "string", description: "Nome da gema ativa em inglês (ex: Spark, Ice Strike)." } },
          required: ["habilidade"]
        }
      },
      {
        type: "function",
        name: "calcular_economia",
        description: "Converte moedas PoE2 (exalted, divine, chaos, vaal, alchemy, regal) e calcula o tempo estimado de farm.",
        parameters: {
          type: "object",
          properties: {
            quantidade: { type: "number" },
            de: { type: "string" },
            para: { type: "string" }
          },
          required: ["quantidade", "de", "para"]
        }
      },
      {
        type: "function",
        name: "gerar_link_trade2",
        description: "Gera link direto de busca no Trade2 oficial do PoE2.",
        parameters: {
          type: "object",
          properties: {
            slot: { type: "string", description: "Ex: Ring, Boots, Helmet, Body Armour, Belt, Amulet, Weapon, Jewel." },
            orcamento: { type: "string", enum: ["budget", "mid", "endgame"] }
          },
          required: ["slot"]
        }
      },
      {
        type: "function",
        name: "sugerir_joias",
        description: "Analisa as joias equipadas e recomenda mods/bases ideais para a classe.",
        parameters: { type: "object", properties: {} }
      }
    ];
  }

  async ask(prompt: string, preset: string | null, budget: BudgetTier, slotReq: string, useGemini: boolean): Promise<OrioReply> {
    this.history.push({ role: "user", text: prompt, at: Date.now() });

    if (!preset && looksLikePastedItem(prompt)) {
      const cmp = comparePastedItem(prompt, budget);
      this.history.push({ role: "orio", text: cmp.text, links: cmp.links, verdict: cmp.verdict, at: Date.now() });
      return cmp;
    }

    const intent = preset ?? this.inferIntent(prompt);
    const key = this.getSessionKey();

    if (intent === "filter" || !useGemini || !key) {
      const reply = this.localReply(intent, budget, slotReq, prompt);
      if (useGemini && !key && intent !== "filter") {
        reply.text += "\n\n(Configure sua chave Gemini em **Opções → Agente** ou acima para ativar IA + ferramentas.)";
      }
      this.history.push({ role: "orio", text: reply.text, links: reply.links, downloadFile: reply.downloadFile, at: Date.now() });
      return reply;
    }

    const ctx = this.buildContextJson();
    const tradeRef = this.recommendTrade(slotReq, budget);
    const recent = this.history.slice(-6).map(m => `${m.role === "user" ? "Jogador" : "Orio"}: ${m.text}`).join("\n");
    const personaInstr: Record<string, string> = {
      direct: "Estilo DIRETO: seja curto, objetivo e em bullet points táticos.",
      detailed: "Estilo DETALHISTA: explique o porquê de cada escolha, sinergias e escalonamento.",
      economist: "Estilo ECONOMISTA: foque em custo-benefício, conversões Exalted/Divine, tempo de farm e alternativas baratas."
    };
    const presetMeta = GOAL_PRESETS[store.state.orio.goalPreset || "balanced"];
    const systemInstruction = [
      "Você é o Orio, agente especialista em Path of Exile 2 (1.0 Conquerors of Wraeclast) dentro do PWA Exílio.",
      personaInstr[store.state.orio.persona] ?? personaInstr.economist,
      `Objetivo da build: ${presetMeta.label} (${presetMeta.hint}).`,
      "Use as ferramentas locais disponíveis sempre que precisar verificar itens únicos, bases, passivas, gemas compatíveis, EHP, conversões de moeda ou links de Trade2 antes de responder. Nunca invente 'Ato 7' (o jogo acaba no Ato 6, depois é Pós-Campanha/Endgame).",
      "Responda em PT-BR usando **negrito** e listas com •. Cite preços em Exalted/Divine e tempo aproximado de farm conforme o ritmo do jogador."
    ].join(" ");

    const userInput = [
      `Contexto resumido do personagem: ${JSON.stringify(ctx)}`,
      `Orçamento desejado: ${ORIO_BUDGETS[budget].label}.`,
      `Histórico recente:\n${recent}`
    ].join("\n\n");

    const tools = [...this.getToolDeclarations(), { type: "google_search" }];

    try {
      const endpoint = "https://generativelanguage.googleapis.com/v1beta/interactions";
      const callGemini = async (payload: Record<string, unknown>) => {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify(payload)
        });
        const json = await res.json() as {
          id?: string;
          status?: string;
          error?: { message?: string };
          output_text?: string;
          steps?: Array<{
            type?: string;
            id?: string;
            name?: string;
            arguments?: Record<string, unknown>;
            content?: Array<{ type?: string; text?: string }>;
          }>;
        };
        if (!res.ok) throw new Error(json.error?.message || "Erro na API Gemini.");
        return json;
      };

      let data = await callGemini({
        model: "gemini-helium",
        system_instruction: systemInstruction,
        tools,
        input: userInput
      });

      // Loop de Function Calling (até 3 rodadas)
      for (let round = 0; round < 3; round++) {
        const fcSteps = (data.steps ?? []).filter(s => s.type === "function_call" && s.id && s.name);
        if (!fcSteps.length || !data.id) break;
        const toolResults = fcSteps.map(fc => ({
          type: "function_result",
          call_id: fc.id,
          name: fc.name,
          result: this.executeLocalTool(fc.name!, fc.arguments ?? {}, budget)
        }));
        data = await callGemini({
          model: "gemini-helium",
          previous_interaction_id: data.id,
          system_instruction: systemInstruction,
          tools,
          input: toolResults
        });
      }

      let outText = "";
      for (let i = (data.steps?.length ?? 0) - 1; i >= 0; i--) {
        const step = data.steps?.[i];
        if (step?.type === "model_output") {
          outText = (step.content ?? []).filter(p => p.type === "text" && p.text).map(p => p.text!).join("\n");
          break;
        }
      }
      if (!outText) outText = data.output_text ?? "";

      const reply: OrioReply = {
        tag: "gemini",
        text: outText || tradeRef.text,
        links: (intent === "trade" || intent === "res") ? tradeRef.links : undefined
      };
      this.history.push({ role: "orio", text: reply.text, links: reply.links, at: Date.now() });
      return reply;
    } catch (err) {
      const fallback = this.localReply(intent, budget, slotReq, prompt);
      fallback.text += `\n\n[Modo local ativado: ${err instanceof Error ? err.message : "falha de rede"}]`;
      this.history.push({ role: "orio", text: fallback.text, links: fallback.links, downloadFile: fallback.downloadFile, at: Date.now() });
      return fallback;
    }
  }
}

export const orio = new OrioEngine();
