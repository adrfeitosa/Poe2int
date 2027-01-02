import type { CampaignActSummary, CampaignSummary, QuestRewardDef, QuestRewardState } from "../types";

export interface ActMeta {
  title: string;
  en: string;
  sub: string;
  ico: string;
}

export const ACT_META: Record<number, ActMeta> = {
  1: { title: "Ato 1", en: "Act 1", sub: "Ogham", ico: "cold" },
  2: { title: "Ato 2", en: "Act 2", sub: "Deserto Vastiri", ico: "cold" },
  3: { title: "Ato 3", en: "Act 3", sub: "Ziggurat & Selva", ico: "cold" },
  4: { title: "Ato 4", en: "Act 4", sub: "Kingsmarch & Ilhas", ico: "cold" },
  5: { title: "Ato 5", en: "Act 5", sub: "Oriath & Criptas", ico: "cold" },
  6: { title: "Ato 6", en: "Act 6", sub: "A Besta", ico: "cold" },
  7: { title: "Pós-Campanha", en: "Endgame", sub: "Kingsmarch · Expedição", ico: "trophy" }
};

export function formatActLabel(act: number, lang: "pt" | "en" = "pt"): string {
  if (act >= 7) return lang === "en" ? "Endgame" : "Pós-Campanha";
  return lang === "en" ? `Act ${act}` : `Ato ${act}`;
}

// Catálogo completo PoE2 1.0 (Conquerors of Wraeclast) — 31 recompensas permanentes
export const CAMPAIGN_CATALOG: QuestRewardDef[] = [
  // Ato 1 (5)
  { id: "a1_cold", act: 1, cat: "res", resKey: "gelo", val: 10, name: "Cabeça do Lobo Invernal", nameEn: "Head of the Winter Wolf", loc: "Clearfell (Nv.2) · Beira of the Rotten Pack", eff: "+10% Resistência a Gelo" },
  { id: "a1_crowbell", act: 1, cat: "points", val: 2, name: "O Sino-Corvo (The Crowbell)", nameEn: "The Crowbell", loc: "Hunting Grounds (Nv.10) · Livro do chefe", eff: "+2 Pontos de Passiva (Conjunto de Arma)" },
  { id: "a1_spirit", act: 1, cat: "spirit", val: 30, name: "Crânio Florescente", nameEn: "Gembloom Skull", loc: "Freythorn (Nv.11) · King in the Mists", eff: "+30 de Espírito" },
  { id: "a1_lute", act: 1, cat: "points", val: 2, name: "O Alaúde Perdido", nameEn: "The Lost Lute", loc: "Ogham Farmlands (Nv.12) · Una", eff: "+2 Pontos de Passiva (Conjunto de Arma)" },
  { id: "a1_life", act: 1, cat: "life", val: 20, name: "Essência de Candlemass", nameEn: "Candlemass' Essence", loc: "Ogham Manor (Nv.15) · Candlemass", eff: "+20 de Vida Máxima" },
  // Ato 2 (4)
  { id: "a2_kabala", act: 2, cat: "points", val: 2, name: "Kabala, Rainha Constritora", nameEn: "Kabala, Constrictor Queen", loc: "Keth (Nv.21) · Livro do chefe", eff: "+2 Pontos de Passiva (Conjunto de Arma)" },
  {
    id: "a2_relics", act: 2, cat: "charm", choice: true, name: "Relíquias do Clã", nameEn: "Clan Relics",
    loc: "Valley of the Titans (Nv.21) · Ancient Vows", eff: "+1 Espaço de Patuá + bônus à escolha",
    options: [
      { id: "kabala", label: "Relíquia de Kabala (+30% cargas de patuá)", en: "Kabala Clan Relic" },
      { id: "sun", label: "Relíquia do Clã do Sol (+30% duração de patuá)", en: "Sun Clan Relic" }
    ]
  },
  { id: "a2_letter", act: 2, cat: "points", val: 2, name: "Tributo da Tradição", nameEn: "Tradition's Toll", loc: "Deshar (Nv.28) · Final Letter / Shambrin", eff: "+2 Pontos de Passiva (Conjunto de Arma)" },
  { id: "a2_light", act: 2, cat: "res", resKey: "raio", val: 10, name: "Irmãs de Garukhan", nameEn: "Sisters of Garukhan", loc: "Spires of Deshar (Nv.30) · Santuário", eff: "+10% Resistência a Raio" },
  // Ato 3 (5)
  { id: "a3_silverfist", act: 3, cat: "points", val: 2, name: "Punho de Prata Poderoso", nameEn: "Mighty Silverfist", loc: "Jungle Ruins (Nv.34) · Livro do chefe", eff: "+2 Pontos de Passiva (Conjunto de Arma)" },
  {
    id: "a3_venom", act: 3, cat: "choice", choice: true, name: "Tônico Venenoso", nameEn: "Venom Draught",
    loc: "The Venom Crypts (Nv.35) · Servi", eff: "Buff permanente à escolha (definitivo)",
    options: [
      { id: "veil", label: "Tônico do Véu (+30% limite de afecções elementais)", en: "Venom Draught of the Veil" },
      { id: "stone", label: "Tônico de Pedra (+25% limite de atordoamento)", en: "Venom Draught of Stone" },
      { id: "clarity", label: "Tônico da Clareza (+25% regeneração de mana)", en: "Venom Draught of Clarity" }
    ]
  },
  { id: "a3_fire", act: 3, cat: "res", resKey: "fogo", val: 10, name: "O Núcleo Flamejante", nameEn: "The Flame Core", loc: "Jiquani's Machinarium (Nv.37) · Blackjaw", eff: "+10% Resistência a Fogo" },
  { id: "a3_spirit", act: 3, cat: "spirit", val: 30, name: "Crânio Apodrecido", nameEn: "Gemrot Skull", loc: "The Azak Bog (Nv.40) · Ignagduk", eff: "+30 de Espírito" },
  { id: "a3_blood", act: 3, cat: "points", val: 2, name: "Sacrifício de Sangue", nameEn: "Blood Sacrifice", loc: "Aggorat (Nv.44) · Altar do Coração", eff: "+2 Pontos de Passiva (Conjunto de Arma)" },
  // Ato 4 (8)
  {
    id: "a4_karui", act: 4, cat: "choice", choice: true, name: "Lição Karui", nameEn: "Karui Lesson",
    loc: "Whakapanu Island (Nv.46) · Tribal Medicine", eff: "Buff defensivo permanente à escolha (definitivo)",
    options: [
      { id: "kaom", label: "Lição de Kaom (+30% Armadura, Evasão e Escudo)", en: "Kaom's Lesson" },
      { id: "rakiata", label: "Lição de Rakiata (+15% Armadura elem. · Deflexão · Recarga EE)", en: "Rakiata's Lesson" }
    ]
  },
  {
    id: "a4_justice", act: 4, cat: "choice", choice: true, name: "Deusa da Justiça", nameEn: "Goddess of Justice",
    loc: "Abandoned Prison (Nv.46) · Estátua", eff: "Recuperação de frascos +30% (pode trocar)",
    options: [
      { id: "life", label: "Vida de frascos (+30%)", en: "Life from flasks" },
      { id: "mana", label: "Mana de frascos (+30%)", en: "Mana from flasks" }
    ]
  },
  { id: "a4_hinekora", act: 4, cat: "mana", val: 5, name: "Olho de Hinekora", nameEn: "Eye of Hinekora", loc: "Eye of Hinekora (Nv.46) · Descanso de Navali", eff: "+5% Mana Máxima" },
  { id: "a4_darkmists", act: 4, cat: "points", val: 2, name: "Névoas Sombrias", nameEn: "Dark Mists", loc: "Journey's End (Nv.47) · Tujen", eff: "+2 Pontos de Passiva (Conjunto de Arma)" },
  {
    id: "a4_tawhoa", act: 4, cat: "res", resKey: "raio", val: 5, choice: true, name: "Tatuagem de Tawhoa", nameEn: "Tattoo of Tawhoa",
    loc: "Halls of the Dead (Nv.47) · Teste de Tawhoa", eff: "Escolha: +5% Raio ou +5 Destreza",
    options: [
      { id: "res", label: "+5% Resistência a Raio", en: "Lightning Resistance" },
      { id: "dex", label: "+5 Destreza", en: "Dexterity" }
    ]
  },
  {
    id: "a4_tasalio", act: 4, cat: "res", resKey: "gelo", val: 5, choice: true, name: "Tatuagem de Tasalio", nameEn: "Tattoo of Tasalio",
    loc: "Halls of the Dead (Nv.47) · Teste de Tasalio", eff: "Escolha: +5% Gelo ou +5 Inteligência",
    options: [
      { id: "res", label: "+5% Resistência a Gelo", en: "Cold Resistance" },
      { id: "int", label: "+5 Inteligência", en: "Intelligence" }
    ]
  },
  {
    id: "a4_ngamahu", act: 4, cat: "res", resKey: "fogo", val: 5, choice: true, name: "Tatuagem de Ngamahu", nameEn: "Tattoo of Ngamahu",
    loc: "Halls of the Dead (Nv.47) · Teste de Ngamahu", eff: "Escolha: +5% Fogo ou +5 Força",
    options: [
      { id: "res", label: "+5% Resistência a Fogo", en: "Fire Resistance" },
      { id: "str", label: "+5 Força", en: "Strength" }
    ]
  },
  { id: "a4_trial", act: 4, cat: "points", val: 2, name: "Provação dos Ancestrais", nameEn: "Trial of the Ancestors", loc: "Trial of the Ancestors (Nv.51) · Navali", eff: "+2 Pontos de Passiva (Conjunto de Arma)" },
  // Ato 5 (4)
  { id: "a5_vial", act: 5, cat: "life", val: 5, name: "Frasco Misterioso", nameEn: "Mysterious Vial", loc: "The Cisterns (Nv.55) · Elwynian", eff: "+5% Vida Máxima" },
  { id: "a5_veronica", act: 5, cat: "points", val: 2, name: "Querida Veronica", nameEn: "Dear Veronica", loc: "The Grand Arena (Nv.56) · Cedrus/Elwynian", eff: "+2 Pontos de Passiva (Conjunto de Arma)" },
  { id: "a5_spirit", act: 5, cat: "spirit", val: 40, name: "Crânio Incrustado", nameEn: "Gemcrust Skull", loc: "Blighted Crypt (Nv.58) · Blighted Revulsion", eff: "+40 de Espírito" },
  { id: "a5_pleasure", act: 5, cat: "points", val: 2, name: "Prazer e Dor", nameEn: "Pleasure and Pain", loc: "Den of Pleasure (Nv.59) · Armando", eff: "+2 Pontos de Passiva (Conjunto de Arma)" },
  // Ato 6 (2)
  { id: "a6_oriana", act: 6, cat: "points", val: 2, name: "Oriana, a Fraturada", nameEn: "Oriana, the Fractured", loc: "Oriana's Dream (Nv.63) · Livro do chefe", eff: "+2 Pontos de Passiva (Conjunto de Arma)" },
  { id: "a6_legacy", act: 6, cat: "points", val: 2, name: "Legado dos Precursores", nameEn: "Legacy of the Precursors", loc: "Nexus of Nightmare (Nv.64) · Doryani", eff: "+2 Pontos de Passiva (Conjunto de Arma)" },
  // Pós-Campanha (3)
  { id: "end_vorana", act: 7, cat: "res", resKey: "all", val: 5, name: "Bênção de Vorana", nameEn: "Vorana's Boon", loc: "Ruínas de Kingsmarch · Expedição", eff: "+5% em todas as Resistências Elementais" },
  { id: "end_uhtred", act: 7, cat: "spirit", val: 10, name: "Bênção de Uhtred", nameEn: "Uhtred's Boon", loc: "Ruínas de Kingsmarch · Expedição", eff: "+10 de Espírito" },
  { id: "end_medved", act: 7, cat: "life", val: 5, name: "Bênção de Medved", nameEn: "Medved's Boon", loc: "Ruínas de Kingsmarch · Expedição", eff: "+5% Vida Máxima e +5% Mana Máxima" }
];

export function buildDefaultQuests(savedMap?: Record<string, { done: boolean; selectedOption?: string | null }>): QuestRewardState[] {
  return CAMPAIGN_CATALOG.map(def => {
    const saved = savedMap?.[def.id];
    return {
      ...def,
      options: def.options ? def.options.map(o => ({ ...o })) : undefined,
      done: Boolean(saved?.done),
      selectedOption: saved?.selectedOption ?? (def.options?.[0]?.id ?? null)
    };
  });
}

export function mergeCampaignDefaults(savedQuests?: Partial<QuestRewardState>[]): QuestRewardState[] {
  const map: Record<string, { done: boolean; selectedOption?: string | null; autoDetected?: boolean }> = {};
  for (const q of Array.isArray(savedQuests) ? savedQuests : []) {
    if (!q?.id) continue;
    if (q.id === "a2_sun_relic") map.a2_relics = { done: Boolean(q.done), selectedOption: "sun", autoDetected: q.autoDetected };
    else if (q.id === "a3_venom") map.a3_venom = { done: Boolean(q.done), selectedOption: q.selectedOption ?? "veil", autoDetected: q.autoDetected };
    else if (q.id === "a4_kaom") map.a4_karui = { done: Boolean(q.done), selectedOption: "kaom", autoDetected: q.autoDetected };
    else if (q.id === "a4_justice") map.a4_justice = { done: Boolean(q.done), selectedOption: q.selectedOption ?? "mana", autoDetected: q.autoDetected };
    else map[q.id] = { done: Boolean(q.done), selectedOption: q.selectedOption ?? null, autoDetected: q.autoDetected };
  }
  return CAMPAIGN_CATALOG.map(def => {
    const saved = map[def.id];
    return {
      ...def,
      options: def.options ? def.options.map(o => ({ ...o })) : undefined,
      done: Boolean(saved?.done),
      selectedOption: saved?.selectedOption ?? (def.options?.[0]?.id ?? null),
      autoDetected: saved?.autoDetected
    };
  });
}

// Penalidade automática de resistências no PoE2 (-10% por ato após o Ato 1; -60% no endgame Nv.65+)
export function calcPoE2ResPenalty(level: number | null | undefined): number {
  const lv = Number(level ?? 0);
  if (!Number.isFinite(lv) || lv < 18) return 0;
  if (lv >= 65) return -60;
  if (lv >= 53) return -50;
  if (lv >= 45) return -40;
  if (lv >= 32) return -30;
  if (lv >= 20) return -20;
  return -10;
}

// Máximo oficial de passivas no PoE2: até 98 por nível (Nv.99) + 24 da campanha = 122 pontos
export const MAX_PASSIVE_POINTS = 122;

export function calcPassivePointBudget(level: number | null | undefined, campaignPoints = 0): number {
  const lv = Math.max(1, Number(level ?? 1));
  const fromLevel = Math.min(98, Math.max(0, lv - 1));
  const fromCamp = Math.min(24, Math.max(0, campaignPoints));
  return Math.min(MAX_PASSIVE_POINTS, fromLevel + fromCamp);
}

// Detecta automaticamente marcos concluídos da campanha ao ler ficha do poe.ninja / API GGG
// Inclui recompensas obrigatórias com escolha (Tatuagens do Ato 4, Lição Karui, Deusa da Justiça, Tônico Venenoso),
// marcadas com autoDetected:true para o jogador confirmar qual opção escolheu.
export function autoDetectCampaignFromStats(
  char: { nivel: number | null; espirito: number | null; passivas: number | null; itens: Record<string, unknown>; hasData: boolean },
  quests: QuestRewardState[]
): { updated: QuestRewardState[]; added: number } {
  if (!char.hasData) return { updated: quests, added: 0 };
  const lvl = char.nivel ?? 0;
  const spirit = char.espirito ?? 0;
  const hasCharm3 = Boolean(char.itens?.["Charm 3"] || char.itens?.["Charm 2"]);
  const clearedActs = new Set<number>();
  if (lvl >= 18) clearedActs.add(1);
  if (lvl >= 32) clearedActs.add(2);
  if (lvl >= 45) clearedActs.add(3);
  if (lvl >= 53) clearedActs.add(4);
  if (lvl >= 61) clearedActs.add(5);
  if (lvl >= 65) clearedActs.add(6);

  let added = 0;
  const updated = quests.map(q => {
    if (q.done) return q;
    let mark = false;
    // Atos 1–6 já ultrapassados pelo nível do personagem (inclui escolhas obrigatórias do Ato 3/4)
    if (q.act >= 1 && q.act <= 6 && clearedActs.has(q.act)) mark = true;
    // Slots de patuá indicam Relíquias do Clã concluídas no Ato 2
    if (q.id === "a2_relics" && hasCharm3) mark = true;
    // Bônus de espírito do DB confirmam Crânios de Espírito
    if (spirit >= 100 && (q.id === "a1_spirit" || q.id === "a3_spirit" || q.id === "a5_spirit")) mark = true;
    else if (spirit >= 60 && (q.id === "a1_spirit" || q.id === "a3_spirit")) mark = true;
    else if (spirit >= 30 && q.id === "a1_spirit") mark = true;
    if (spirit >= 110 && q.id === "end_uhtred") mark = true;
    if (!mark) return q;
    added++;
    return { ...q, done: true, autoDetected: true };
  });
  return { updated, added };
}

export function computeCampaignSummary(quests: QuestRewardState[]): CampaignSummary {
  const byAct: Record<number, CampaignActSummary> = {};
  for (const key of Object.keys(ACT_META)) {
    const num = Number(key);
    byAct[num] = { act: num, done: 0, total: 0, pct: 0, items: [] };
  }

  let totalDone = 0, spirit = 0, points = 0, lifeFlat = 0, lifePct = 0, manaPct = 0;
  let fire = 0, cold = 0, light = 0, charmSlot = 0, str = 0, dex = 0, intel = 0;

  for (const q of quests) {
    const act = byAct[q.act];
    if (!act) continue;
    act.total++;
    act.items.push(q);
    if (!q.done) continue;
    act.done++;
    totalDone++;
    if (q.cat === "spirit") spirit += q.val ?? 0;
    else if (q.cat === "points") points += q.val ?? 0;
    else if (q.id === "a1_life") lifeFlat += 20;
    else if (q.id === "a5_vial") lifePct += 5;
    else if (q.id === "end_medved") { lifePct += 5; manaPct += 5; }
    else if (q.id === "a4_hinekora") manaPct += 5;
    else if (q.id === "a2_relics") charmSlot += 1;
    else if (q.id === "end_vorana") { fire += 5; cold += 5; light += 5; }
    else if (q.id === "a1_cold") cold += 10;
    else if (q.id === "a2_light") light += 10;
    else if (q.id === "a3_fire") fire += 10;
    else if (q.id === "a4_tawhoa") { if (q.selectedOption === "dex") dex += 5; else light += 5; }
    else if (q.id === "a4_tasalio") { if (q.selectedOption === "int") intel += 5; else cold += 5; }
    else if (q.id === "a4_ngamahu") { if (q.selectedOption === "str") str += 5; else fire += 5; }
  }

  for (const act of Object.values(byAct)) {
    act.pct = act.total ? Math.round((act.done / act.total) * 100) : 0;
  }

  const total = quests.length;
  return {
    totalDone,
    total,
    pct: total ? Math.round((totalDone / total) * 100) : 0,
    byAct,
    spirit,
    points,
    lifeFlat,
    lifePct,
    manaPct,
    fire,
    cold,
    light,
    charmSlot,
    str,
    dex,
    intel
  };
}
