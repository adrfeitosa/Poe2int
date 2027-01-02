import { computeCampaignSummary } from "../data/campaign";
import { DEFAULT_LEAGUE } from "../data/slots";
import type { ActionLink, BudgetTier, CharacterStats, ItemData, OrioMessage, OrioReply } from "../types";
import { parseItemText } from "./parser";
import { store } from "./store";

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
  "Weapon 2": "armour.shield"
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
  return {
    life: sumMatches(text, /\+(\d+)\s*(?:to maximum Life|de Vida M[áa]xima|a Vida M[áa]xima)/i),
    es: sumMatches(text, /\+(\d+)\s*(?:to maximum Energy Shield|de Escudo de Energia M[áa]ximo)/i),
    fire: sumMatches(text, /\+(\d+)%\s*(?:to Fire Resistance|a Resist[êe]ncia a Fogo|Resist[êe]ncia a Fogo)/i) + allRes,
    cold: sumMatches(text, /\+(\d+)%\s*(?:to Cold Resistance|a Resist[êe]ncia a Gelo|Resist[êe]ncia a Gelo)/i) + allRes,
    light: sumMatches(text, /\+(\d+)%\s*(?:to Lightning Resistance|a Resist[êe]ncia a Raio|Resist[êe]ncia a Raio)/i) + allRes,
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

  const lines = [
    `${badge} · Slot: ${slot}`,
    `Novo: ${parsed.n} (score ${scoreNew}) vs Atual: ${equipped?.n ?? "Vazio"} (score ${scoreOld}) · Δ ${delta >= 0 ? "+" : ""}${delta}`,
    `• Vida: ${fmt(sNew.life, sOld.life)} | Escudo: ${fmt(sNew.es, sOld.es)}`,
    `• Fogo: ${fmt(sNew.fire, sOld.fire)}% | Gelo: ${fmt(sNew.cold, sOld.cold)}% | Raio: ${fmt(sNew.light, sOld.light)}% | Caos: ${fmt(sNew.chaos, sOld.chaos)}%`
  ];
  if (slot === "Boots") lines.push(`• Move Speed: ${fmt(sNew.ms, sOld.ms)}%`);
  if (sNew.spirit || sOld.spirit) lines.push(`• Espírito: ${fmt(sNew.spirit, sOld.spirit)}`);
  if (sNew.str || sNew.dex || sNew.int || sOld.str || sOld.dex || sOld.int) {
    lines.push(`• Atributos: Str ${fmt(sNew.str, sOld.str)} | Dex ${fmt(sNew.dex, sOld.dex)} | Int ${fmt(sNew.int, sOld.int)}`);
  }

  return {
    tag: "compare",
    verdict,
    text: lines.join("\n"),
    links: [{ label: `🛒 Comparar ${slot} no Trade`, url: buildTradeUrl(slot, undefined, budget) }]
  };
}

export class OrioEngine {
  history: OrioMessage[] = [];

  getSessionKey(): string {
    return (sessionStorage.getItem(ORIO_KEY_STORAGE) ?? "").trim();
  }

  setSessionKey(key: string): void {
    const clean = key.trim();
    if (clean) sessionStorage.setItem(ORIO_KEY_STORAGE, clean);
    else sessionStorage.removeItem(ORIO_KEY_STORAGE);
  }

  recommendTrade(slotReq = "auto", budget: BudgetTier = "budget"): OrioReply {
    const rec = store.active();
    const c = rec.char;
    const pen = Number(rec.profile.resPenalty || 0);
    const bud = ORIO_BUDGETS[budget];
    const miss: string[] = [];
    if (c.fogo !== null && c.fogo + pen < 75) miss.push(`Fogo +${75 - (c.fogo + pen)}%`);
    if (c.gelo !== null && c.gelo + pen < 75) miss.push(`Gelo +${75 - (c.gelo + pen)}%`);
    if (c.raio !== null && c.raio + pen < 75) miss.push(`Raio +${75 - (c.raio + pen)}%`);
    if (c.caos !== null && c.caos + pen < 30) miss.push(`Caos +${30 - (c.caos + pen)}%`);

    const chosen = slotReq === "auto" ? (analyzeWeakSlots(c)[0]?.slot ?? "Ring") : slotReq;
    const normalized = chosen.startsWith("Ring") ? "Ring" : chosen.startsWith("Weapon") ? "Weapon" : chosen;

    const bullets = [
      `Categoria: ${normalized}`,
      `Orçamento: ${bud.label} (online · menor preço primeiro)`
    ];
    if (normalized === "Boots") bullets.push(`Movement Speed ≥ ${bud.msMin}%`);
    if (normalized !== "Weapon") bullets.push(`Vida Máxima ≥ +${bud.lifeMin}`);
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
      text: `Plano de compra inteligente do Orio para ${normalized} (${rec.profile.league}):\n• ${bullets.join("\n• ")}\n\nDica de economia: use Weighted Sum (Fogo/Gelo/Raio peso 1 + All Res peso 3) para achar itens mistos até 50% mais baratos.`,
      links
    };
  }

  localReply(intent: string, budget: BudgetTier = "budget", slotReq = "auto"): OrioReply {
    const rec = store.active();
    const c = rec.char;
    const camp = computeCampaignSummary(rec.quests);
    const pen = Number(rec.profile.resPenalty || 0);
    const eff = (v: number | null) => (v !== null ? v + pen : null);
    const f = eff(c.fogo), g = eff(c.gelo), r = eff(c.raio), k = eff(c.caos);

    if (!c.hasData && intent !== "buffs") {
      return {
        tag: "audit",
        text: "Olá! Eu sou o Orio. Ainda não há ficha carregada neste perfil.\nImporte seu código PoB ou arquivo JSON em Opções → Conexões/Dados para eu auditar seus itens, resistências, campanha e montar buscas baratas no Trade."
      };
    }

    if (intent === "trade") return this.recommendTrade(slotReq, budget);

    if (intent === "buffs") {
      const pending = rec.quests.filter(q => !q.done);
      if (!pending.length) {
        return { tag: "buffs", text: `Campanha 100% concluída (${camp.totalDone}/${camp.total})! Todos os buffs permanentes já foram adquiridos.` };
      }
      const resPending = pending.filter(q => q.cat === "res").slice(0, 4);
      const spPending = pending.filter(q => q.cat === "spirit");
      const ptsPending = pending.filter(q => q.cat === "points");
      const parts = [`Campanha em ${camp.pct}% (${camp.totalDone}/${camp.total}):`];
      if (resPending.length) parts.push(`• Resistências grátis:\n  ${resPending.map(q => `Ato ${q.act} — ${q.name} (${q.eff})`).join("\n  ")}`);
      if (spPending.length) parts.push(`• Espírito grátis:\n  ${spPending.map(q => `Ato ${q.act} — ${q.name} (+${q.val})`).join("\n  ")}`);
      if (ptsPending.length) parts.push(`• Faltam ${ptsPending.length * 2} pontos de passiva de conjunto de arma.`);
      return { tag: "buffs", text: parts.join("\n\n") };
    }

    if (intent === "res") {
      const missing: string[] = [];
      if (f !== null && f < 75) missing.push(`Fogo ${f}% (faltam ${75 - f}%)`);
      if (g !== null && g < 75) missing.push(`Gelo ${g}% (faltam ${75 - g}%)`);
      if (r !== null && r < 75) missing.push(`Raio ${r}% (faltam ${75 - r}%)`);
      if (k !== null && k < 30) missing.push(`Caos ${k}% (meta 30%+)`);
      if (!missing.length) {
        return { tag: "res", text: "Resistências elementais fechadas (75%+) e Caos saudável! Agora o melhor retorno é Vida/ES, Move Speed e DPS." };
      }
      const free = rec.quests.filter(q => !q.done && q.cat === "res").slice(0, 3);
      const freeText = free.length ? `\n\nAntes de gastar currency, pegue grátis na campanha:\n• ${free.map(q => `Ato ${q.act} — ${q.name} (${q.eff})`).join("\n• ")}` : "";
      const tr = this.recommendTrade("Ring", budget);
      return {
        tag: "res",
        text: `Auditoria de resistências (${rec.profile.name}):\n• ${missing.join("\n• ")}${freeText}\n\n${tr.text}`,
        links: tr.links
      };
    }

    if (intent === "gems") {
      const skills = c.gemas.map(group => `${group[0]} (${Math.max(0, group.length - 1)} sup.)`);
      if (!skills.length) {
        return { tag: "gems", text: "Nenhuma gema encontrada ainda. Importe o código PoB para o Orio analisar suas skills e suportes." };
      }
      return {
        tag: "gems",
        text: `Gemas carregadas (${skills.length} grupos):\n• ${skills.slice(0, 8).join("\n• ")}\n\nDica: priorize suportes multiplicativos na skill principal e garanta +100 de Espírito pela campanha (você marcou +${camp.spirit}/110).`
      };
    }

    // Auditoria completa (default)
    const weak = analyzeWeakSlots(c);
    const top2 = weak.slice(0, 2);
    const alerts: string[] = [];
    if (f !== null && f < 75) alerts.push(`Fogo ${f}%`);
    if (g !== null && g < 75) alerts.push(`Gelo ${g}%`);
    if (r !== null && r < 75) alerts.push(`Raio ${r}%`);
    if (k !== null && k < 30) alerts.push(`Caos ${k}%`);
    if (c.vida !== null && c.vida < 1500 && (c.escudo ?? 0) < 800 && (c.nivel ?? 0) >= 65) {
      alerts.push(`Pool defensivo baixo (Vida ${c.vida} / ES ${c.escudo ?? 0})`);
    }

    const lines = [
      `Auditoria do Orio — ${rec.profile.name} (${c.classe || "Classe ?"} · Nv.${c.nivel ?? "–"} · Campanha ${camp.pct}%):`,
      alerts.length ? `• Pontos de atenção: ${alerts.join(" · ")}` : "• Defesas e resistências elementais equilibradas!",
      `• Slots mais fracos p/ upgrade barato:\n  ${top2.map(w => `${w.slot}: ${w.item?.n ?? "Vazio"} (score ${w.score})${w.issues.length ? ` — ${w.issues.join(", ")}` : ""}`).join("\n  ")}`,
      "• Dica: cole qualquer item copiado do jogo/trade aqui para eu comparar com o seu equipado!"
    ];

    return {
      tag: "audit",
      text: lines.join("\n"),
      links: [{ label: `🛒 Buscar ${top2[0]?.slot ?? "Ring"} barato`, url: buildTradeUrl(top2[0]?.slot ?? "Ring", rec.profile.league, budget) }]
    };
  }

  private inferIntent(text: string): string {
    const low = text.toLowerCase();
    if (/trade|compr|barat|exalted|upgrade|mercado|pre[çc]o/.test(low)) return "trade";
    if (/res\b|resist|fogo|gelo|raio|caos|fire|cold|light|chaos/.test(low)) return "res";
    if (/buff|ato|campanha|miss[ãa]o|quest|espirito|esp[íi]rito/.test(low)) return "buffs";
    if (/gema|skill|suporte|gem/.test(low)) return "gems";
    return "audit";
  }

  private buildContextJson() {
    const rec = store.active();
    const c = rec.char;
    const camp = computeCampaignSummary(rec.quests);
    const pen = Number(rec.profile.resPenalty || 0);
    return {
      personagem: rec.profile.name,
      liga: rec.profile.league,
      classe: c.classe,
      nivel: c.nivel,
      vida: c.vida,
      escudo: c.escudo,
      evasao: c.evasao,
      armadura: c.armadura,
      resistencias: {
        fogo: c.fogo !== null ? c.fogo + pen : null,
        gelo: c.gelo !== null ? c.gelo + pen : null,
        raio: c.raio !== null ? c.raio + pen : null,
        caos: c.caos !== null ? c.caos + pen : null
      },
      campanha_pct: camp.pct,
      buffs_pendentes: rec.quests.filter(q => !q.done).slice(0, 8).map(q => `Ato ${q.act}: ${q.name} (${q.eff})`),
      slots_fracos: analyzeWeakSlots(c).slice(0, 3).map(w => ({ slot: w.slot, item: w.item?.n ?? "Vazio", score: w.score, issues: w.issues })),
      gemas: c.gemas.map(g => g[0]).slice(0, 10)
    };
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

    if (!useGemini || !key) {
      const reply = this.localReply(intent, budget, slotReq);
      if (useGemini && !key) {
        reply.text += "\n\n(Cole sua chave Gemini acima para ativar respostas avançadas com busca na web.)";
      }
      this.history.push({ role: "orio", text: reply.text, links: reply.links, at: Date.now() });
      return reply;
    }

    const ctx = this.buildContextJson();
    const tradeRef = this.recommendTrade(slotReq, budget);
    const recent = this.history.slice(-6).map(m => `${m.role === "user" ? "Jogador" : "Orio"}: ${m.text}`).join("\n");
    const fullPrompt = [
      "Você é o Orio, inteligência especialista em Path of Exile 2 (1.0 Conquerors of Wraeclast) dentro do PWA Exílio.",
      `Contexto atual do personagem: ${JSON.stringify(ctx)}`,
      `Orçamento desejado: ${ORIO_BUDGETS[budget].label}.`,
      `Histórico recente:\n${recent}`,
      `Responda de forma objetiva, prática e em PT-BR. Quando envolver trade/upgrade, sugira mods exatos, únicos custo-benefício (nome em inglês) e dicas para pagar pouco Exalted Orbs.`
    ].join("\n\n");

    try {
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          model: "gemini-helium",
          tools: [{ type: "google_search" }],
          input: fullPrompt
        })
      });
      const data = await res.json() as {
        error?: { message?: string };
        output_text?: string;
        steps?: { type?: string; content?: { type?: string; text?: string }[] }[];
      };
      if (!res.ok) throw new Error(data.error?.message || "Erro na API Gemini.");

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
      const fallback = this.localReply(intent, budget, slotReq);
      fallback.text += `\n\n[Modo local ativado: ${err instanceof Error ? err.message : "falha de rede"}]`;
      this.history.push({ role: "orio", text: fallback.text, links: fallback.links, at: Date.now() });
      return fallback;
    }
  }
}

export const orio = new OrioEngine();
