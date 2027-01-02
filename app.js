"use strict";

/* =========================================================================
   UTILITÁRIOS & ÍCONES VETORIAIS (100% OFFLINE / NUNCA QUEBRAM)
   ========================================================================= */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "–").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const copy = o => JSON.parse(JSON.stringify(o));
const clamp = (n, min, max) => Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));

const PT_WORDS = {
  "Rarity": "Raridade", "Unique": "Único", "Rare": "Raro", "Magic": "Mágico", "Normal": "Normal",
  "Movement Speed": "Velocidade de Movimento", "Increased": "Aumentado", "Maximum Life": "Vida Máxima",
  "Life": "Vida", "Mana": "Mana", "Energy Shield": "Escudo de Energia", "Evasion": "Evasão",
  "Armour": "Armadura", "Fire Resistance": "Resistência a Fogo", "Cold Resistance": "Resistência a Gelo",
  "Lightning Resistance": "Resistência a Raio", "Chaos Resistance": "Resistência a Caos",
  "Resistances": "Resistências", "Critical Strike Chance": "Chance de Crítico",
  "Critical Strike Multiplier": "Multiplicador de Crítico", "Attack Speed": "Velocidade de Ataque",
  "Cast Speed": "Velocidade de Conjuração", "Spirit": "Espírito", "Strength": "Força",
  "Dexterity": "Destreza", "Intelligence": "Inteligência", "Physical Damage": "Dano Físico",
  "Fire Damage": "Dano de Fogo", "Cold Damage": "Dano de Gelo", "Lightning Damage": "Dano de Raio",
  "Chaos Damage": "Dano de Caos", "Accuracy": "Precisão", "Block Chance": "Chance de Bloqueio",
  "to": "a", "of": "de", "the": "", "and": "e", "with": "com", "on": "em", "by": "por"
};
const ITEM_NAMES_PT = {
  "Body Armour": "Armadura Corporal", "Helmet": "Capacete", "Gloves": "Luvas",
  "Boots": "Botas", "Belt": "Cinto", "Amulet": "Amuleto", "Ring": "Anel",
  "Weapon 1": "Arma 1", "Weapon 2": "Arma 2", "Shield": "Escudo", "Quiver": "Aljava",
  "Flask": "Frasco", "Charm": "Patuá", "Jewel": "Joia"
};
function translatePtText(txt) {
  if (!txt) return "";
  let out = String(txt);
  if (ITEM_NAMES_PT[out]) return ITEM_NAMES_PT[out];
  for (const [en, pt] of Object.entries(PT_WORDS)) {
    const re = new RegExp("\\b" + en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "gi");
    out = out.replace(re, pt);
  }
  return out.replace(/\s{2,}/g, " ").trim();
}

const ICONS = {
  wp:"M44 6 52 4 50 12 24 42 16 34ZM10 34 24 48M15 43 6 56",
  helm:"M12 34C12 2 48 2 48 34V52L38 46V32H22V46L12 52Z",
  amu:"M14 6Q30 38 46 6M30 28 40 40 30 54 20 40Z",
  ring:"M30 20a17 17 0 1 0 .1 0M30 26a11 11 0 1 0 .1 0M24 14 30 6 36 14 30 20Z",
  body:"M18 8 24 14H36L42 8 54 18 46 28V52H14V28L6 18ZM30 14V52M14 40H46",
  glove:"M18 54V38L8 24 14 20 20 28V8H27V26V5H34V26V8H41V28L46 18 52 22 44 42V54Z",
  belt:"M4 24H56V38H4ZM22 20H38V42H22Z",
  boot:"M18 6H36V36L52 44V54H18ZM18 18H36M18 46H52",
  flask:"M24 6H36V18Q48 28 46 42Q42 56 30 56Q18 56 14 42Q12 28 24 18ZM16 38H44",
  charm:"M30 4V14M18 14H42L36 30 46 44 30 56 14 44 24 30Z",
  jewel:"M16 10H44L54 26 30 54 6 26ZM6 26H54M22 26 30 52 38 26",
  user:"M30 6a11 11 0 1 0 .1 0M10 54c2-26 38-26 40 0Z",
  heart:"M30 52C-8 28 12-2 30 18C48-2 68 28 30 52Z",
  drop:"M30 5C55 35 48 55 30 55S5 35 30 5Z",
  shield:"M10 8Q30 18 50 8Q52 40 30 56Q8 40 10 8Z",
  star:"M30 4 37 22 56 23 41 36 46 55 30 44 14 55 19 36 4 23 23 22Z",
  sync:"M50 24A22 22 0 0 0 12 18M12 6V18H24M10 36A22 22 0 0 0 48 42M48 54V42H36",
  flag:"M12 56V6M12 8H50L40 20 50 32H12",
  gear:"M30 20a10 10 0 1 0 .1 0M30 4V12M30 48V56M4 30H12M48 30H56M12 12 18 18M42 42 48 48M48 12 42 18M18 42 12 48",
  fire:"M32 6C30 18 18 22 18 36a14 14 0 0 0 28 0c0-10-6-18-10-22-1 6-4 9-8 10 4-6 4-12 4-18Z",
  cold:"M30 6V54M6 30H54M13 13 47 47M47 13 13 47M24 12 30 18 36 12M24 48 30 42 36 48",
  light:"M34 4 12 34H28L24 56 48 24H32Z",
  chaos:"M30 6a24 24 0 1 0 .1 0M22 24a2 2 0 1 0 .1 0M38 24a2 2 0 1 0 .1 0M20 40q10-8 20 0",
  spirit:"M30 6 38 22 54 30 38 38 30 54 22 38 6 30 22 22Z",
  armour:"M30 6 50 14V30C50 44 40 52 30 56 20 52 10 44 10 30V14ZM30 6V56",
  evasion:"M10 30Q24 10 50 16M14 42Q28 24 52 28M8 52Q22 40 42 44",
  es:"M30 6 50 18V42L30 54 10 42V18ZM30 18V42M18 30H42",
  str:"M16 42V22L28 12 44 20V38L30 48ZM22 28H38",
  dex:"M14 46 46 14M32 14H46V28M12 28 22 18",
  int:"M30 8a14 14 0 0 1 8 26v8H22v-8a14 14 0 0 1 8-26ZM23 48H37M26 54H34",
  trophy:"M16 10H44V22A14 14 0 0 1 16 22ZM16 14H8v8a8 8 0 0 0 8 8M44 14h8v8a8 8 0 0 1-8 8M30 36V48M20 52H40",
  book:"M12 10h30a6 6 0 0 1 6 6v32H18a6 6 0 0 0-6 6ZM12 48h36"
};

const ART_SVGS = {
  wp: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="blade" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff4d6"/><stop offset="45%" stop-color="#c9cfd8"/><stop offset="100%" stop-color="#4e5666"/></linearGradient><linearGradient id="hilt" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f0c86e"/><stop offset="100%" stop-color="#7c5318"/></linearGradient></defs><path d="M51 7c3 1 5 4 4 8L30 40l-7-7L47 8c1.5-1 3-1.4 4-1Z" fill="url(#blade)" stroke="#e6ecf5" stroke-width="1"/><path d="M49 11 28 35" stroke="#fff9e6" stroke-width="1.4" stroke-linecap="round" opacity=".7"/><path d="M16 33 31 48l-3 3-15-15Z" fill="url(#hilt)" stroke="#f6d88a" stroke-width="1"/><path d="M21 43 11 53l-3-3 10-10Z" fill="#3b2616" stroke="#c89a45" stroke-width="1"/><circle cx="9" cy="55" r="3.5" fill="url(#hilt)" stroke="#f6d88a" stroke-width="1"/></svg>`,
  helm: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="hood" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#444c63"/><stop offset="55%" stop-color="#222736"/><stop offset="100%" stop-color="#11141d"/></linearGradient><linearGradient id="trim" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f3cd75"/><stop offset="100%" stop-color="#8b6220"/></linearGradient></defs><path d="M32 6C17 6 12 20 12 36v18l11-6 9-20 9 20 11 6V36C52 20 47 6 32 6Z" fill="url(#hood)" stroke="url(#trim)" stroke-width="2" stroke-linejoin="round"/><path d="M21 30c0-8 5-13 11-13s11 5 11 13v13l-11-6-11 6Z" fill="#090b10" stroke="url(#trim)" stroke-width="1.2"/><ellipse cx="27" cy="30" rx="2.2" ry="1.2" fill="#e2b65c" opacity=".85"/><ellipse cx="37" cy="30" rx="2.2" ry="1.2" fill="#e2b65c" opacity=".85"/></svg>`,
  body: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="arm" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#5a6073"/><stop offset="50%" stop-color="#2c303d"/><stop offset="100%" stop-color="#161821"/></linearGradient><linearGradient id="leather" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8f5932"/><stop offset="100%" stop-color="#3c2211"/></linearGradient><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f7d584"/><stop offset="100%" stop-color="#8a5f1b"/></linearGradient></defs><path d="M20 9 27 15h10l7-6 13 11-8 11v24H15V31L7 20Z" fill="url(#arm)" stroke="url(#gold)" stroke-width="2" stroke-linejoin="round"/><path d="M21 15 14 27l7 5 5-11Z" fill="url(#leather)" stroke="url(#gold)" stroke-width="1"/><path d="M43 15 50 27l-7 5-5-11Z" fill="url(#leather)" stroke="url(#gold)" stroke-width="1"/><path d="M18 39h28v7H18Z" fill="url(#leather)" stroke="url(#gold)" stroke-width="1"/><rect x="28" y="38" width="8" height="9" rx="1.5" fill="url(#gold)"/></svg>`,
  glove: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="glv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6e472b"/><stop offset="60%" stop-color="#3c2414"/><stop offset="100%" stop-color="#1e120a"/></linearGradient><linearGradient id="cuff" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f3cd75"/><stop offset="100%" stop-color="#8b6220"/></linearGradient></defs><path d="M20 55V37L10 25l6-5 6 7V11h6v15V8h7v18V10h6v17l6-7 6 5-9 15v15Z" fill="url(#glv)" stroke="url(#cuff)" stroke-width="1.8" stroke-linejoin="round"/><path d="M20 43h24v6H20Z" fill="#29180d" stroke="url(#cuff)" stroke-width="1.2"/></svg>`,
  boot: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="bt" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7a4c2a"/><stop offset="65%" stop-color="#402615"/><stop offset="100%" stop-color="#1f1209"/></linearGradient><linearGradient id="btg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f3cd75"/><stop offset="100%" stop-color="#8b6220"/></linearGradient></defs><path d="M18 10h19v27l15 8v9H18Z" fill="url(#bt)" stroke="url(#btg)" stroke-width="2" stroke-linejoin="round"/><path d="M18 18h19v6H18Z" fill="#2a190d" stroke="url(#btg)" stroke-width="1.2"/><path d="M18 47h34v7H18Z" fill="#17100b" stroke="url(#btg)" stroke-width="1"/></svg>`,
  belt: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="blt" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8a542f"/><stop offset="100%" stop-color="#331c0e"/></linearGradient><linearGradient id="bkl" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe194"/><stop offset="100%" stop-color="#8a5e18"/></linearGradient></defs><rect x="4" y="25" width="56" height="14" rx="4" fill="url(#blt)" stroke="url(#bkl)" stroke-width="1.6"/><rect x="23" y="20" width="18" height="24" rx="3" fill="#1b150e" stroke="url(#bkl)" stroke-width="2.5"/><circle cx="32" cy="32" r="4" fill="url(#bkl)"/></svg>`,
  amu: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="ch" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe296"/><stop offset="100%" stop-color="#8a5e18"/></linearGradient><radialGradient id="gem" cx="40%" cy="35%" r="65%"><stop offset="0%" stop-color="#fff6c2"/><stop offset="50%" stop-color="#e2a832"/><stop offset="100%" stop-color="#6b3b09"/></radialGradient></defs><path d="M13 8Q32 42 51 8" fill="none" stroke="url(#ch)" stroke-width="2.6" stroke-linecap="round"/><path d="M32 27 44 41 32 55 20 41Z" fill="url(#gem)" stroke="#ffe5a3" stroke-width="2"/></svg>`,
  ring: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe49e"/><stop offset="100%" stop-color="#875b17"/></linearGradient><radialGradient id="rgem" cx="40%" cy="30%" r="70%"><stop offset="0%" stop-color="#b8f1ff"/><stop offset="55%" stop-color="#3c8ed6"/><stop offset="100%" stop-color="#13345e"/></radialGradient></defs><circle cx="32" cy="37" r="16" fill="none" stroke="url(#rg)" stroke-width="6.5"/><path d="M24 19 32 9 40 19 32 26Z" fill="url(#rgem)" stroke="#ffe49e" stroke-width="1.8"/></svg>`,
  flask: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="liq" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f5c95c"/><stop offset="100%" stop-color="#a84919"/></linearGradient><linearGradient id="gls" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#d9e8ff" stop-opacity=".45"/><stop offset="100%" stop-color="#7c96bd" stop-opacity=".2"/></linearGradient></defs><path d="M25 8h14v12c11 8 11 22 7 31-3 5-8 7-14 7s-11-2-14-7c-4-9-4-23 7-31Z" fill="url(#gls)" stroke="#e2b65c" stroke-width="2"/><path d="M16 36h32c1 6 0 11-3 15-3 4-7 6-13 6s-10-2-13-6c-3-4-4-9-3-15Z" fill="url(#liq)"/><rect x="23" y="5" width="18" height="6" rx="2" fill="#8b5c28" stroke="#f0cd76" stroke-width="1.2"/></svg>`,
  charm: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6v10M20 16h24l-6 15 10 13-16 14-16-14 10-13Z" fill="#3a2c4f" stroke="#e2b65c" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="40" r="6" fill="#c084fc" stroke="#f3e8ff" stroke-width="1.2"/></svg>`,
  jewel: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 12h28l10 16-24 28L8 28Z" fill="#2d7a9c" stroke="#9be7ff" stroke-width="2" stroke-linejoin="round"/><path d="M8 28h48M22 28l10 28 10-28" fill="none" stroke="#e0f7ff" stroke-width="1.3" opacity=".65"/></svg>`
};

// ic(): arte colorida para slots de equipamento; uiIc(): ícone monocromático dourado uniforme para HUD/cards/abas
const ic = n => ART_SVGS[n] || `<span class="ui-ico"><svg viewBox="0 0 60 60" aria-hidden="true"><path d="${ICONS[n] || ICONS.star}"/></svg></span>`;
const uiIc = n => `<span class="ui-ico" aria-hidden="true"><svg viewBox="0 0 60 60"><path d="${ICONS[n] || ICONS.star}"/></svg></span>`;

/* Manifest PWA dinâmico */
(function attachManifest() {
  try {
    const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#0a0c12"/><path d="M64 16 104 40 90 104 64 114 38 104 24 40Z" fill="#1b202d" stroke="#e2b65c" stroke-width="6"/><path d="M64 34 74 56 96 58 79 74 84 96 64 84 44 96 49 74 32 58 54 56Z" fill="#e2b65c"/></svg>`;
    const iconUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgIcon);
    const link = document.createElement("link");
    link.rel = "manifest";
    link.href = "data:application/manifest+json;charset=utf-8," + encodeURIComponent(JSON.stringify({
      name: "Exílio Companion", short_name: "Exílio", start_url: ".", display: "standalone",
      background_color: "#0a0c12", theme_color: "#0a0c12",
      icons: [{ src: iconUrl, sizes: "128x128", type: "image/svg+xml", purpose: "any maskable" }]
    }));
    document.head.appendChild(link);
    const apple = document.createElement("link");
    apple.rel = "apple-touch-icon"; apple.href = iconUrl;
    document.head.appendChild(apple);
  } catch {}
})();

/* =========================================================================
   IDIOMAS (PT-BR / EN)
   ========================================================================= */
const I18N = {
  pt: {
    flag:"🇧🇷", syncOk:"Sincronizado", syncNeed:"Atualizar", noData:"Sem ficha",
    gear:"Equipamentos", char:"Personagem", jewels:"Joias", buy:"Trade", gems:"Gemas", tree:"Árvore",
    life:"Vida", evasion:"Evasão", es:"Escudo", armour:"Armadura", mana:"Mana", spirit:"Espírito",
    readAt:"Lido em", emptyHint:"Toque em um espaço para ver o item, foto e links.",
    noItem:"Nada equipado nesta leitura.", capOk:"Resistências elementais no cap (75%+).",
    capMiss:"Faltam elementais:", noBuy:"Nenhuma prioridade urgente.",
    openTrade:"Abrir trade oficial", openNinja:"Abrir o poe.ninja",
    filterGems:"Filtrar gema ou suporte...", noGems:"Aparecem após ler o código PoB ou JSON.",
    ascTitle:"Ascendência & Passivas", ascTag:"Ascendência",
    questTitle:"Buffs da Campanha", progSummary:"Resumo",
    histTitle:"Histórico de leituras",
    level:"Nível", passives:"Passivas", skills:"Habilidades", items:"Itens", uniques:"Únicos",
    attrsTab:"Atributos", campTab:"Campanha",
    localSave:"Salvando offline neste aparelho"
  },
  en: {
    flag:"🇺🇸", syncOk:"Synced", syncNeed:"Update", noData:"No build",
    gear:"Equipment", char:"Character", jewels:"Jewels", buy:"Trade", gems:"Gems", tree:"Tree",
    life:"Life", evasion:"Evasion", es:"Energy Shield", armour:"Armour", mana:"Mana", spirit:"Spirit",
    readAt:"Read at", emptyHint:"Tap a slot to inspect the item, art and links.",
    noItem:"Nothing equipped in this snapshot.", capOk:"Elemental resistances capped (75%+).",
    capMiss:"Missing elementals:", noBuy:"No urgent upgrade detected.",
    openTrade:"Open official trade", openNinja:"Open poe.ninja",
    filterGems:"Filter skill or support...", noGems:"Appears after importing a PoB code or JSON.",
    ascTitle:"Ascendancy & Keystones", ascTag:"Ascendancy",
    questTitle:"Campaign Buffs", progSummary:"Summary",
    histTitle:"Snapshot history",
    level:"Level", passives:"Passives", skills:"Skills", items:"Items", uniques:"Uniques",
    attrsTab:"Attributes", campTab:"Campaign",
    localSave:"Saved offline on this device"
  }
};
const t = k => (I18N[Store.state.lang || "pt"] || I18N.pt)[k] || k;

/* =========================================================================
   DADOS PADRÃO & CATÁLOGO COMPLETO DE CAMPANHA PoE2 1.0 (31 BUFFS)
   ========================================================================= */
const SLOTS = {
  "Weapon 1":["Arma 1","wp","1/3",1,5],
  "Helmet":["Capacete","helm","4/6",1,3],
  "Weapon 2":["Arma 2","wp","7/9",1,5],
  "Body Armour":["Peitoral","body","4/6",4,5],
  "Ring 1":["Anel 1","ring","3/4",5,1],
  "Amulet":["Amuleto","amu","6/7",4,1],
  "Ring 2":["Anel 2","ring","6/7",5,1],
  "Gloves":["Luvas","glove","2/4",6,3],
  "Belt":["Cinto","belt","4/6",9,1],
  "Boots":["Botas","boot","6/8",6,3],
  "Flask 1":["Frasco de vida","flask","2/3",10,2],
  "Charm 1":["Patuá 1","charm","3/4",10,1],
  "Charm 2":["Patuá 2","charm","4/6",10,1],
  "Charm 3":["Patuá 3","charm","6/7",10,1],
  "Flask 2":["Frasco de mana","flask","7/8",10,2]
};
const RARITY_COLOR = { UNIQUE:"#e0712c", RARE:"#d8c24a", MAGIC:"#5a7cff", NORMAL:"#aaa" };

const DEFAULT_LEAGUE = "Conquerors of Wraeclast";
const APP_VERSION = "v3.18.0";
const APP_CHANGELOG = [
  {
    ver: "v3.18.0", date: "02/01/2027", current: true,
    items: [
      "Hero Card 100% dinâmico (multi-perfil, sem dados fixos), modular (⚙) e com anéis de resistência interativos.",
      "Nova aba Personagem com sub-abas Atributos (penalidade ajustável e ícones uniformes) e Campanha PoE2 1.0 (31 buffs e % por Ato).",
      "Conexões poe2db.net: busca de fotos reais dos itens com cache local, fallback SVG e links diretos.",
      "Aba Conta limpa e exclusiva para Conta Google (OAuth2 + Drive appDataFolder).",
      "Assistente IA evoluído para Oráculo (links de Trade baratos, comparador de item colado e Gemini Helium com busca web).",
      "Log de atualizações dedicado e botão de recarregar cache dentro de Opções."
    ]
  },
  {
    ver: "v3.17.0", date: "01/01/2027",
    items: [
      "Menu de Opções reorganizado em 4 abas fixas no topo (Opções, Conexões, Dados e Conta).",
      "Removidas telas e IDs duplicados; JSON centralizado na aba Dados.",
      "Correção do estilo do menu ⋮ e das mensagens de perfil/Google."
    ]
  },
  {
    ver: "v3.16.0", date: "01/01/2027",
    items: [
      "Botão flutuante de navegação inferior esquerdo e estrutura inicial de abas.",
      "Primeira versão do assistente IA (Gema) e base do Google Drive."
    ]
  }
];

const ACT_META = {
  1:{ title:"Ato 1", en:"Act 1", sub:"Ogham", ico:"cold" },
  2:{ title:"Ato 2", en:"Act 2", sub:"Deserto Vastiri", ico:"light" },
  3:{ title:"Ato 3", en:"Act 3", sub:"Ziggurat & Selva", ico:"fire" },
  4:{ title:"Ato 4", en:"Act 4", sub:"Kingsmarch & Ilhas", ico:"shield" },
  5:{ title:"Ato 5", en:"Act 5", sub:"Oriath & Criptas", ico:"spirit" },
  6:{ title:"Ato 6", en:"Act 6", sub:"A Besta", ico:"star" },
  7:{ title:"Pós-Campanha", en:"Endgame", sub:"Kingsmarch / Expedição", ico:"trophy" }
};

// Catálogo completo PoE2 1.0 (Conquerors of Wraeclast) — 31 recompensas permanentes
const CAMPAIGN_CATALOG = [
  // ATO 1 (5)
  { id:"a1_cold", act:1, cat:"res", resKey:"gelo", val:10, name:"Cabeça do Lobo Invernal", nameEn:"Head of the Winter Wolf", loc:"Clearfell (Nv.2) · Beira of the Rotten Pack", eff:"+10% Resistência a Gelo" },
  { id:"a1_crowbell", act:1, cat:"points", val:2, name:"O Sino-Corvo (The Crowbell)", nameEn:"The Crowbell", loc:"Hunting Grounds (Nv.10) · Livro do chefe", eff:"+2 Pontos de Passiva (Conjunto de Arma)" },
  { id:"a1_spirit", act:1, cat:"spirit", val:30, name:"Crânio Florescente", nameEn:"Gembloom Skull", loc:"Freythorn (Nv.11) · King in the Mists", eff:"+30 de Espírito" },
  { id:"a1_lute", act:1, cat:"points", val:2, name:"O Alaúde Perdido", nameEn:"The Lost Lute", loc:"Ogham Farmlands (Nv.12) · Una", eff:"+2 Pontos de Passiva (Conjunto de Arma)" },
  { id:"a1_life", act:1, cat:"life", val:20, name:"Essência de Candlemass", nameEn:"Candlemass' Essence", loc:"Ogham Manor (Nv.15) · Candlemass", eff:"+20 de Vida Máxima" },
  // ATO 2 (4)
  { id:"a2_kabala", act:2, cat:"points", val:2, name:"Kabala, Rainha Constritora", nameEn:"Kabala, Constrictor Queen", loc:"Keth (Nv.21) · Livro do chefe", eff:"+2 Pontos de Passiva (Conjunto de Arma)" },
  { id:"a2_relics", act:2, cat:"charm", choice:true, name:"Relíquias do Clã", nameEn:"Clan Relics", loc:"Valley of the Titans (Nv.21) · Ancient Vows", eff:"+1 Espaço de Patuá + bônus à escolha",
    options:[
      { id:"kabala", label:"Relíquia de Kabala (+30% cargas de patuá)", en:"Kabala Clan Relic" },
      { id:"sun", label:"Relíquia do Clã do Sol (+30% duração de patuá)", en:"Sun Clan Relic" }
    ] },
  { id:"a2_letter", act:2, cat:"points", val:2, name:"Tributo da Tradição", nameEn:"Tradition's Toll", loc:"Deshar (Nv.28) · Final Letter / Shambrin", eff:"+2 Pontos de Passiva (Conjunto de Arma)" },
  { id:"a2_light", act:2, cat:"res", resKey:"raio", val:10, name:"Irmãs de Garukhan", nameEn:"Sisters of Garukhan", loc:"Spires of Deshar (Nv.30) · Santuário", eff:"+10% Resistência a Raio" },
  // ATO 3 (5)
  { id:"a3_silverfist", act:3, cat:"points", val:2, name:"Punho de Prata Poderoso", nameEn:"Mighty Silverfist", loc:"Jungle Ruins (Nv.34) · Livro do chefe", eff:"+2 Pontos de Passiva (Conjunto de Arma)" },
  { id:"a3_venom", act:3, cat:"choice", choice:true, name:"Tônico Venenoso", nameEn:"Venom Draught", loc:"The Venom Crypts (Nv.35) · Servi", eff:"Buff permanente à escolha (definitivo)",
    options:[
      { id:"veil", label:"Tônico do Véu (+30% limite de afecções elementais)", en:"Venom Draught of the Veil" },
      { id:"stone", label:"Tônico de Pedra (+25% limite de atordoamento)", en:"Venom Draught of Stone" },
      { id:"clarity", label:"Tônico da Clareza (+25% regeneração de mana)", en:"Venom Draught of Clarity" }
    ] },
  { id:"a3_fire", act:3, cat:"res", resKey:"fogo", val:10, name:"O Núcleo Flamejante", nameEn:"The Flame Core", loc:"Jiquani's Machinarium (Nv.37) · Blackjaw", eff:"+10% Resistência a Fogo" },
  { id:"a3_spirit", act:3, cat:"spirit", val:30, name:"Crânio Apodrecido", nameEn:"Gemrot Skull", loc:"The Azak Bog (Nv.40) · Ignagduk", eff:"+30 de Espírito" },
  { id:"a3_blood", act:3, cat:"points", val:2, name:"Sacrifício de Sangue", nameEn:"Blood Sacrifice", loc:"Aggorat (Nv.44) · Altar do Coração", eff:"+2 Pontos de Passiva (Conjunto de Arma)" },
  // ATO 4 (8)
  { id:"a4_karui", act:4, cat:"choice", choice:true, name:"Lição Karui", nameEn:"Karui Lesson", loc:"Whakapanu Island (Nv.46) · Tribal Medicine", eff:"Buff defensivo permanente à escolha (definitivo)",
    options:[
      { id:"kaom", label:"Lição de Kaom (+30% Armadura, Evasão e Escudo)", en:"Kaom's Lesson" },
      { id:"rakiata", label:"Lição de Rakiata (+15% Armadura elem. · Deflexão · Recarga EE)", en:"Rakiata's Lesson" }
    ] },
  { id:"a4_justice", act:4, cat:"choice", choice:true, name:"Deusa da Justiça", nameEn:"Goddess of Justice", loc:"Abandoned Prison (Nv.46) · Estátua", eff:"Recuperação de frascos +30% (pode trocar)",
    options:[
      { id:"life", label:"Vida de frascos (+30%)", en:"Life from flasks" },
      { id:"mana", label:"Mana de frascos (+30%)", en:"Mana from flasks" }
    ] },
  { id:"a4_hinekora", act:4, cat:"mana", val:5, name:"Olho de Hinekora", nameEn:"Eye of Hinekora", loc:"Eye of Hinekora (Nv.46) · Descanso de Navali", eff:"+5% Mana Máxima" },
  { id:"a4_darkmists", act:4, cat:"points", val:2, name:"Névoas Sombrias", nameEn:"Dark Mists", loc:"Journey's End (Nv.47) · Tujen", eff:"+2 Pontos de Passiva (Conjunto de Arma)" },
  { id:"a4_tawhoa", act:4, cat:"res", resKey:"raio", val:5, choice:true, name:"Tatuagem de Tawhoa", nameEn:"Tattoo of Tawhoa", loc:"Halls of the Dead (Nv.47) · Teste de Tawhoa", eff:"Escolha: +5% Raio ou +5 Destreza",
    options:[
      { id:"res", label:"+5% Resistência a Raio", en:"Lightning Resistance" },
      { id:"dex", label:"+5 Destreza", en:"Dexterity" }
    ] },
  { id:"a4_tasalio", act:4, cat:"res", resKey:"gelo", val:5, choice:true, name:"Tatuagem de Tasalio", nameEn:"Tattoo of Tasalio", loc:"Halls of the Dead (Nv.47) · Teste de Tasalio", eff:"Escolha: +5% Gelo ou +5 Inteligência",
    options:[
      { id:"res", label:"+5% Resistência a Gelo", en:"Cold Resistance" },
      { id:"int", label:"+5 Inteligência", en:"Intelligence" }
    ] },
  { id:"a4_ngamahu", act:4, cat:"res", resKey:"fogo", val:5, choice:true, name:"Tatuagem de Ngamahu", nameEn:"Tattoo of Ngamahu", loc:"Halls of the Dead (Nv.47) · Teste de Ngamahu", eff:"Escolha: +5% Fogo ou +5 Força",
    options:[
      { id:"res", label:"+5% Resistência a Fogo", en:"Fire Resistance" },
      { id:"str", label:"+5 Força", en:"Strength" }
    ] },
  { id:"a4_trial", act:4, cat:"points", val:2, name:"Provação dos Ancestrais", nameEn:"Trial of the Ancestors", loc:"Trial of the Ancestors (Nv.51) · Navali", eff:"+2 Pontos de Passiva (Conjunto de Arma)" },
  // ATO 5 (4)
  { id:"a5_vial", act:5, cat:"life", val:5, name:"Frasco Misterioso", nameEn:"Mysterious Vial", loc:"The Cisterns (Nv.55) · Elwynian", eff:"+5% Vida Máxima" },
  { id:"a5_veronica", act:5, cat:"points", val:2, name:"Querida Veronica", nameEn:"Dear Veronica", loc:"The Grand Arena (Nv.56) · Cedrus/Elwynian", eff:"+2 Pontos de Passiva (Conjunto de Arma)" },
  { id:"a5_spirit", act:5, cat:"spirit", val:40, name:"Crânio Incrustado", nameEn:"Gemcrust Skull", loc:"Blighted Crypt (Nv.58) · Blighted Revulsion", eff:"+40 de Espírito" },
  { id:"a5_pleasure", act:5, cat:"points", val:2, name:"Prazer e Dor", nameEn:"Pleasure and Pain", loc:"Den of Pleasure (Nv.59) · Armando", eff:"+2 Pontos de Passiva (Conjunto de Arma)" },
  // ATO 6 (2)
  { id:"a6_oriana", act:6, cat:"points", val:2, name:"Oriana, a Fraturada", nameEn:"Oriana, the Fractured", loc:"Oriana's Dream (Nv.63) · Livro do chefe", eff:"+2 Pontos de Passiva (Conjunto de Arma)" },
  { id:"a6_legacy", act:6, cat:"points", val:2, name:"Legado dos Precursores", nameEn:"Legacy of the Precursors", loc:"Nexus of Nightmare (Nv.64) · Doryani", eff:"+2 Pontos de Passiva (Conjunto de Arma)" },
  // PÓS-CAMPANHA (3)
  { id:"end_vorana", act:7, cat:"res", resKey:"all", val:5, name:"Bênção de Vorana", nameEn:"Vorana's Boon", loc:"Ruínas de Kingsmarch · Expedição", eff:"+5% em todas as Resistências Elementais" },
  { id:"end_uhtred", act:7, cat:"spirit", val:10, name:"Bênção de Uhtred", nameEn:"Uhtred's Boon", loc:"Ruínas de Kingsmarch · Expedição", eff:"+10 de Espírito" },
  { id:"end_medved", act:7, cat:"life", val:5, name:"Bênção de Medved", nameEn:"Medved's Boon", loc:"Ruínas de Kingsmarch · Expedição", eff:"+5% Vida Máxima e +5% Mana Máxima" }
];

function buildDefaultQuests(preDoneMap = null) {
  return CAMPAIGN_CATALOG.map(item => {
    const saved = preDoneMap && preDoneMap[item.id];
    return Object.assign({}, copy(item), {
      done: saved ? !!saved.done : false,
      selectedOption: saved && saved.selectedOption ? saved.selectedOption : (item.options ? item.options[0].id : null)
    });
  });
}

function mergeCampaignDefaults(savedQuests) {
  const map = {};
  (Array.isArray(savedQuests) ? savedQuests : []).forEach(q => {
    if (!q || !q.id) return;
    // Compatibilidade com IDs antigos da v3.16
    if (q.id === "a2_sun_relic") map.a2_relics = { done: !!q.done, selectedOption: "sun" };
    else if (q.id === "a3_venom") map.a3_venom = { done: !!q.done, selectedOption: "veil" };
    else if (q.id === "a4_kaom") map.a4_karui = { done: !!q.done, selectedOption: "kaom" };
    else if (q.id === "a4_justice") map.a4_justice = { done: !!q.done, selectedOption: "mana" };
    else map[q.id] = { done: !!q.done, selectedOption: q.selectedOption };
  });
  return buildDefaultQuests(map);
}

function computeCampaignStats(quests) {
  const list = Array.isArray(quests) && quests.length ? quests : buildDefaultQuests();
  const byAct = {};
  let totalDone = 0, spirit = 0, points = 0, lifeFlat = 0, lifePct = 0, manaPct = 0;
  let fire = 0, cold = 0, light = 0, charmSlot = 0, str = 0, dex = 0, intel = 0;
  for (const act of Object.keys(ACT_META).map(Number)) {
    byAct[act] = { act, done: 0, total: 0, pct: 0, items: [] };
  }
  for (const q of list) {
    const a = byAct[q.act];
    if (!a) continue;
    a.total++;
    a.items.push(q);
    if (!q.done) continue;
    a.done++;
    totalDone++;
    if (q.cat === "spirit") spirit += q.val || 0;
    else if (q.cat === "points") points += q.val || 0;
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
  Object.values(byAct).forEach(a => { a.pct = a.total ? Math.round((a.done / a.total) * 100) : 0; });
  const total = list.length;
  const pct = total ? Math.round((totalDone / total) * 100) : 0;
  return { totalDone, total, pct, byAct, spirit, points, lifeFlat, lifePct, manaPct, fire, cold, light, charmSlot, str, dex, intel };
}

function emptyChar() {
  return {
    nivel: null, classe: "", liga: DEFAULT_LEAGUE,
    vida: null, mana: null, escudo: null, evasao: null, armadura: null,
    forca: null, destreza: null, intel: null, espirito: null,
    fogo: null, gelo: null, raio: null, caos: null,
    passivas: null, itens: {}, joias: [], gemas: [], compras: [],
    data: "", quando: 0, notas: "", hasData: false
  };
}

function emptyProfile(name = "Exilado") {
  return { name, ninjaUrl: "", league: DEFAULT_LEAGUE, resPenalty: 0 };
}

function createProfileRecord(name = "Exilado", overrides = {}) {
  return {
    id: "p_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    profile: Object.assign(emptyProfile(name), overrides.profile || {}),
    char: Object.assign(emptyChar(), overrides.char || {}),
    asc: Array.isArray(overrides.asc) ? overrides.asc : [],
    quests: mergeCampaignDefaults(overrides.quests || []),
    hist: Array.isArray(overrides.hist) ? overrides.hist : []
  };
}

/* =========================================================================
   POE2DB.NET / POE2DB.TW — RESOLUÇÃO DE IMAGENS & LINKS DE ITENS
   ========================================================================= */
const Poe2DB = {
  SLUG_SLOT_DIRS: {
    "Helmet": ["Armours/Helmets", "Armours/Helm"],
    "Body Armour": ["Armours/BodyArmours"],
    "Gloves": ["Armours/Gloves"],
    "Boots": ["Armours/Boots"],
    "Belt": ["Belts"],
    "Amulet": ["Amulets"],
    "Ring 1": ["Rings"],
    "Ring 2": ["Rings"],
    "Flask 1": ["Flasks"],
    "Flask 2": ["Flasks"],
    "Charm 1": ["Charms", "Flasks"],
    "Charm 2": ["Charms", "Flasks"],
    "Charm 3": ["Charms", "Flasks"],
    "Weapon 1": ["Weapons/OneHandWeapons", "Weapons/TwoHandWeapons", "Weapons/Bows", "Weapons/Crossbows", "Weapons/Staves", "Weapons/Wands"],
    "Weapon 2": ["Armours/Shields", "Weapons/OneHandWeapons", "Quivers", "Weapons/Focus"],
    "Jewel": ["Jewels"]
  },

  cleanName(name) {
    return String(name || "").replace(/\s*\(.*?\)\s*/g, "").trim();
  },

  slugify(name) {
    return this.cleanName(name)
      .replace(/['’]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
  },

  pageUrl(item) {
    if (!item) return "https://poe2db.tw/br/";
    const lang = (Store.state.lang || "pt") === "pt" ? "br" : "us";
    const target = item.r === "UNIQUE" ? item.n : (item.b || item.n);
    const slug = this.slugify(target);
    return slug ? `https://poe2db.tw/${lang}/${encodeURIComponent(slug)}` : `https://poe2db.tw/${lang}/`;
  },

  cacheKey(item, slotKey) {
    return `${item.r || "N"}|${this.cleanName(item.r === "UNIQUE" ? item.n : (item.b || item.n))}|${slotKey}`;
  },

  candidateUrls(item, slotKey) {
    if (!item) return [];
    const urls = [];
    if (item.iconUrl) urls.push(item.iconUrl);
    const cached = Store.state.poe2db?.imgCache?.[this.cacheKey(item, slotKey)];
    if (cached && cached !== "__none__") urls.push(cached);
    const targetName = item.r === "UNIQUE" ? item.n : (item.b || item.n);
    const slug = this.slugify(targetName);
    const compact = this.cleanName(targetName).replace(/[^a-zA-Z0-9]/g, "");
    const baseKey = slotKey.replace(" Swap", "");
    const dirs = this.SLUG_SLOT_DIRS[baseKey] || ["Items"];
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
  },

  probeImage(url, timeoutMs = 4500) {
    return new Promise(resolve => {
      const img = new Image();
      img.referrerPolicy = "no-referrer";
      let done = false;
      const finish = ok => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(ok ? url : null);
      };
      const timer = setTimeout(() => finish(false), timeoutMs);
      img.onload = () => finish(img.naturalWidth > 0);
      img.onerror = () => finish(false);
      img.src = url;
    });
  },

  async fetchViaProxy(item) {
    const proxy = (Store.state.poe2db?.proxy || "").trim();
    if (!proxy) return null;
    const target = item.r === "UNIQUE" ? item.n : (item.b || item.n);
    const slug = this.slugify(target);
    if (!slug) return null;
    try {
      const page = `https://poe2db.tw/us/${encodeURIComponent(slug)}`;
      const res = await fetch(proxy + encodeURIComponent(page));
      if (!res.ok) return null;
      const html = await res.text();
      const og = html.match(/property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
        || html.match(/(https:\/\/cdn\.poe2db\.tw\/image\/Art\/2DItems\/[^"'\s)]+\.(?:webp|png))/i);
      return og ? og[1] : null;
    } catch {
      return null;
    }
  },

  async resolveItem(item, slotKey, force = false) {
    if (!item) return null;
    const cfg = Store.ensurePoe2dbConfig();
    const key = this.cacheKey(item, slotKey);
    if (!force && cfg.imgCache[key] && cfg.imgCache[key] !== "__none__") return cfg.imgCache[key];
    if (item.iconUrl && !force) { cfg.imgCache[key] = item.iconUrl; return item.iconUrl; }
    // Se houver proxy CORS configurado, tenta pegar og:image exato da página do item
    if (cfg.proxy) {
      const proxied = await this.fetchViaProxy(item);
      if (proxied && await this.probeImage(proxied, 5000)) {
        cfg.imgCache[key] = proxied;
        item.iconUrl = proxied;
        return proxied;
      }
    }
    for (const url of this.candidateUrls(item, slotKey)) {
      if (await this.probeImage(url, 3200)) {
        cfg.imgCache[key] = url;
        item.iconUrl = url;
        return url;
      }
    }
    return null;
  },

  async fetchAllEquipped(force = false) {
    const c = Store.getChar();
    const entries = Object.entries(c.itens || {});
    const jewels = (c.joias || []).map((j, i) => [`Jewel`, j, i]);
    const total = entries.length + jewels.filter(x => x[1]).length;
    if (!total) return { found: 0, total: 0 };
    let found = 0;
    const tasks = [
      ...entries.map(([slot, item]) => this.resolveItem(item, slot, force).then(u => { if (u) found++; })),
      ...jewels.filter(x => x[1]).map(([slot, item]) => this.resolveItem(item, slot, force).then(u => { if (u) found++; }))
    ];
    await Promise.all(tasks);
    Store.saveLocal();
    return { found, total };
  },

  stats() {
    const c = Store.getChar();
    const items = Object.values(c.itens || {}).concat(c.joias || []).filter(Boolean);
    const withImg = items.filter(it => !!it.iconUrl).length;
    return { withImg, total: items.length };
  }
};

/* =========================================================================
   PARSER PoB, RECONHECIMENTO DE RECOMPENSAS PT/EN & LEITOR DE LIGA
   ========================================================================= */
const Parser = {
  decodeHtml(s) {
    return String(s || "")
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
      .replace(/&apos;/g, "'").replace(/&quot;/g, '"')
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  },

  extractLeagueFromUrl(url) {
    const s = String(url || "").toLowerCase();
    if (s.includes("conquerorsofwraeclast") || s.includes("conquerors")) return "Conquerors of Wraeclast";
    if (s.includes("standard")) return "Standard";
    if (s.includes("hardcore")) return "Hardcore";
    if (s.includes("dawn")) return "Dawn of the Hunt";
    return DEFAULT_LEAGUE;
  },

  extractNameFromNinjaUrl(url) {
    const m = String(url || "").match(/\/character\/([^/?#]+)/i);
    return m ? decodeURIComponent(m[1]) : "";
  },

  async decompressPoB(rawText) {
    const cleaned = String(rawText || "").replace(/\s/g, "").replace(/-/g, "+").replace(/_/g, "/");
    if (cleaned.length < 20) throw new Error("Código muito curto ou vazio.");
    const bytes = Uint8Array.from(atob(cleaned), c => c.charCodeAt(0));
    for (const fmt of ["deflate", "deflate-raw"]) {
      try {
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(fmt));
        const text = await new Response(stream).text();
        if (text && text.includes("<PathOfBuilding")) return text;
      } catch {}
    }
    throw new Error("Não foi possível descomprimir o código PoB.");
  },

  parseItemText(raw) {
    const lines = this.decodeHtml(raw).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const rLine = lines[0] || "";
    const r = rLine.replace(/^(Rarity|Raridade):\s*/i, "").toUpperCase();
    const rarityMap = { "UNIQUE":"UNIQUE","ÚNICO":"UNIQUE","RARE":"RARE","RARO":"RARE","MAGIC":"MAGIC","MÁGICO":"MAGIC","NORMAL":"NORMAL" };
    const k = lines.findIndex(s => /^Implicits:/i.test(s) || /^-{4,}$/.test(s));
    const modStart = k >= 0 ? k + 1 : 2;
    return {
      r: rarityMap[r] || "NORMAL",
      n: lines[1] || "Item",
      b: /^(Unique ID|Base Type|Item Class)/i.test(lines[2] || "") ? "" : (lines[2] || ""),
      m: lines.slice(modStart)
        .filter(s => s && !s.startsWith("<") && !/^-{3,}$/.test(s) && !/^(Level|Item Level|Str|Dex|Int|Quality|Sockets|Armour|Evasion|Energy Shield):/i.test(s))
        .map(s => s.replace(/\{[^}]*\}/g, "").trim())
        .filter(Boolean)
        .slice(0, 16)
    };
  },

  buildPurchases(c) {
    const out = [];
    const hasMod = (slot, re) => c.itens && c.itens[slot] && (c.itens[slot].m || []).some(s => re.test(s));
    if (c.itens && c.itens.Boots && !hasMod("Boots", /Movement Speed|Velocidade de Movimento/i)) {
      out.push(["boot", "Botas com velocidade de movimento e vida", "high", "Boots"]);
    }
    for (const [k, label, slot] of [["fogo","fogo","Ring"],["gelo","gelo","Ring"],["raio","raio","Belt"]]) {
      if (Number.isFinite(c[k]) && c[k] < 75) out.push(["shield", `Resistência a ${label}: faltam ${75 - c[k]}%`, "high", slot]);
    }
    if (Number.isFinite(c.caos) && c.caos < 30) out.push(["ring", `Resistência a caos: ${c.caos}% (meta 30%+)`, "normal", "Ring"]);
    return out.slice(0, 5);
  },

  analyzeXml(xml, oldChar) {
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    if (doc.querySelector("parsererror")) throw new Error("XML inválido dentro do código PoB.");
    const buildEl = doc.querySelector("Build");
    if (!buildEl) throw new Error("Bloco <Build> não encontrado.");
    const statMap = {};
    doc.querySelectorAll("Build > PlayerStat").forEach(el => {
      const k = el.getAttribute("stat");
      const v = parseFloat(el.getAttribute("value"));
      if (k && Number.isFinite(v)) statMap[k] = Math.round(v);
    });
    const st = k => (k in statMap ? statMap[k] : null);
    const level = parseInt(buildEl.getAttribute("level") || "", 10);
    if (!Number.isFinite(level) || st("Life") === null) throw new Error("Faltam nível ou vida no código PoB.");

    const rawItems = {};
    doc.querySelectorAll("Items > Item").forEach(el => {
      const id = el.getAttribute("id");
      if (id) rawItems[id] = el.textContent || "";
    });
    const itens = {};
    doc.querySelectorAll("Items > ItemSet > Slot, Items > Slot").forEach(el => {
      const n = el.getAttribute("name"), id = el.getAttribute("itemId");
      if (n && id && id !== "0" && rawItems[id] && !itens[n]) itens[n] = this.parseItemText(rawItems[id]);
    });
    const joias = [];
    doc.querySelectorAll("Tree > Spec > Sockets > Socket").forEach(el => {
      const id = el.getAttribute("itemId");
      if (id && id !== "0" && rawItems[id]) joias.push(this.parseItemText(rawItems[id]));
    });
    const specEl = doc.querySelector("Tree > Spec");
    const passivas = specEl && specEl.getAttribute("nodes") ? specEl.getAttribute("nodes").split(",").filter(Boolean).length : null;
    const gemas = [];
    doc.querySelectorAll("Skills > SkillSet > Skill, Skills > Skill").forEach(sk => {
      const list = [];
      sk.querySelectorAll("Gem").forEach(g => {
        const nm = g.getAttribute("nameSpec") || g.getAttribute("skillId") || "";
        if (nm) list.push(nm);
      });
      if (list.length) gemas.push(list);
    });

    const ascPoints = parseInt(buildEl.getAttribute("ascendancyPoints") || "", 10);
    const c = {
      nivel: level,
      classe: buildEl.getAttribute("ascendClassName") || buildEl.getAttribute("className") || "",
      baseClasse: buildEl.getAttribute("className") || "",
      ascPoints: Number.isFinite(ascPoints) ? ascPoints : null,
      liga: buildEl.getAttribute("league") || oldChar?.liga || DEFAULT_LEAGUE,
      vida: st("Life"), mana: st("Mana"), escudo: st("EnergyShield"),
      evasao: st("Evasion"), armadura: st("Armour"),
      forca: st("Str"), destreza: st("Dex"), intel: st("Int"), espirito: st("Spirit"),
      fogo: st("FireResist"), gelo: st("ColdResist"), raio: st("LightningResist"), caos: st("ChaosResist"),
      itens, joias, passivas, gemas,
      data: new Date().toLocaleString("pt-BR"), quando: Date.now(), notas: "", hasData: true
    };
    c.compras = this.buildPurchases(c);
    if (oldChar && oldChar.hasData && Number.isFinite(oldChar.nivel) && Number.isFinite(oldChar.vida)) {
      const dn = c.nivel - oldChar.nivel, dv = c.vida - oldChar.vida;
      c.notas = `Desde a última leitura: nível ${dn >= 0 ? "+" : ""}${dn}, vida ${dv >= 0 ? "+" : ""}${dv}.`;
    }
    return c;
  },

  matchNinjaRewards(text, rewards) {
    const low = String(text || "").toLowerCase();
    let matched = 0;
    const updated = rewards.map(q => {
      let hit = low.includes(q.name.toLowerCase()) || (q.nameEn && low.includes(q.nameEn.toLowerCase()));
      let opt = q.selectedOption;
      if (q.options) {
        for (const o of q.options) {
          if ((o.en && low.includes(o.en.toLowerCase())) || low.includes(o.label.toLowerCase().split(" (")[0])) {
            hit = true;
            opt = o.id;
            break;
          }
        }
      }
      if (hit) matched++;
      return hit ? Object.assign({}, q, { done: true, selectedOption: opt }) : q;
    });
    return { updated, matched };
  }
};

/* =========================================================================
   ORÁCULO — MOTOR INTELIGENTE DE BUILD, TRADE & COMPARAÇÃO DE ITENS
   ========================================================================= */
const Oracle = {
  SLOT_CATS: {
    "Boots":"armour.boots", "Helmet":"armour.helmet", "Body Armour":"armour.chest",
    "Gloves":"armour.gloves", "Belt":"accessory.belt", "Amulet":"accessory.amulet",
    "Ring":"accessory.ring", "Ring 1":"accessory.ring", "Ring 2":"accessory.ring",
    "Weapon":"weapon", "Weapon 1":"weapon", "Weapon 2":"armour.shield"
  },
  BUDGETS: {
    budget: { label:"Econômico (1–15 Exalted)", maxEx: 15, lifeMin: 55, resMin: 25, msMin: 20 },
    mid:    { label:"Custo-benefício (15–60 Exalted)", maxEx: 60, lifeMin: 75, resMin: 45, msMin: 25 },
    endgame:{ label:"Endgame (60+ Exalted)", maxEx: null, lifeMin: 95, resMin: 65, msMin: 30 }
  },

  parseItemStats(mods = []) {
    const text = Array.isArray(mods) ? mods.join("\n") : String(mods || "");
    const grab = re => {
      let sum = 0, m;
      const g = new RegExp(re.source, "gi");
      while ((m = g.exec(text))) sum += parseFloat(m[1] || m[2]) || 0;
      return Math.round(sum);
    };
    const allRes = grab(/\+(\d+)%\s*to all Elemental Resistances|Resistências elementais \+(\d+)%/i);
    return {
      life: grab(/\+(\d+)\s*to maximum Life|\+(\d+)\s*de Vida Máxima/i),
      fire: grab(/\+(\d+)%\s*to Fire Resistance/i) + allRes,
      cold: grab(/\+(\d+)%\s*to Cold Resistance/i) + allRes,
      light: grab(/\+(\d+)%\s*to Lightning Resistance/i) + allRes,
      chaos: grab(/\+(\d+)%\s*to Chaos Resistance/i),
      ms: grab(/(\d+)%\s*increased Movement Speed/i),
      str: grab(/\+(\d+)\s*to Strength/i),
      dex: grab(/\+(\d+)\s*to Dexterity/i),
      int: grab(/\+(\d+)\s*to Intelligence/i),
      spirit: grab(/\+(\d+)\s*to Spirit/i),
      es: grab(/\+(\d+)\s*to maximum Energy Shield/i),
      allRes
    };
  },

  itemScore(item, slotKey) {
    if (!item) return 0;
    const st = this.parseItemStats(item.m);
    let score = st.life * 1.1 + (st.fire + st.cold + st.light) * 1.35 + st.chaos * 1.6 + st.spirit * 2.2 + st.es * 0.6;
    score += (st.str + st.dex + st.int) * 0.5;
    if (slotKey === "Boots") score += st.ms * 3.0;
    if (item.r === "UNIQUE") score += 20;
    if (item.r === "RARE") score += 10;
    return Math.round(score);
  },

  analyzeWeakSlots(c) {
    const slots = ["Boots", "Belt", "Ring 1", "Ring 2", "Amulet", "Helmet", "Gloves", "Body Armour"];
    return slots.map(slot => {
      const item = c.itens ? c.itens[slot] : null;
      const st = item ? this.parseItemStats(item.m) : null;
      const issues = [];
      if (!item) issues.push("Slot vazio!");
      else {
        if (slot === "Boots" && st.ms < 20) issues.push(`Move Speed baixo (${st.ms}%)`);
        if (st.life < 50 && slot !== "Amulet" && item.r !== "UNIQUE") issues.push(`Vida baixa (${st.life})`);
        const totalEle = st.fire + st.cold + st.light;
        if (totalEle < 25 && !["Weapon 1", "Weapon 2"].includes(slot) && item.r !== "UNIQUE") issues.push(`Pouca resistência (${totalEle}%)`);
      }
      return { slot, item, score: this.itemScore(item, slot), issues };
    }).sort((a, b) => a.score - b.score);
  },

  buildTradeUrl({ slot = "Ring", league, budgetKey = "budget", missingEle = [] }) {
    const lg = league || Store.getProfile().league || DEFAULT_LEAGUE;
    const catKey = this.SLOT_CATS[slot] || "accessory.ring";
    const bud = this.BUDGETS[budgetKey] || this.BUDGETS.budget;
    const filters = {
      type_filters: { filters: { category: { option: catKey } } },
      trade_filters: { filters: { price: { option: "exalted" } } }
    };
    if (bud.maxEx) filters.trade_filters.filters.price.max = bud.maxEx;
    const query = {
      query: { status: { option: "online" }, filters },
      sort: { price: "asc" }
    };
    const q = encodeURIComponent(JSON.stringify(query));
    return `https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(lg)}?q=${q}`;
  },

  recommendTrade(slotReq = "auto", budgetKey = "budget") {
    const c = Store.getChar();
    const prof = Store.getProfile();
    const pen = Number(prof.resPenalty || 0);
    const bud = this.BUDGETS[budgetKey] || this.BUDGETS.budget;
    const f = Number.isFinite(c.fogo) ? c.fogo + pen : null;
    const g = Number.isFinite(c.gelo) ? c.gelo + pen : null;
    const r = Number.isFinite(c.raio) ? c.raio + pen : null;
    const k = Number.isFinite(c.caos) ? c.caos + pen : null;
    const miss = [];
    if (f !== null && f < 75) miss.push(`Fogo +${75 - f}%`);
    if (g !== null && g < 75) miss.push(`Gelo +${75 - g}%`);
    if (r !== null && r < 75) miss.push(`Raio +${75 - r}%`);
    if (k !== null && k < 30) miss.push(`Caos +${30 - k}%`);

    let targetSlot = slotReq;
    if (targetSlot === "auto") {
      const ranked = this.analyzeWeakSlots(c);
      targetSlot = ranked[0]?.slot || "Ring";
    }
    const baseSlot = targetSlot.startsWith("Ring") ? "Ring" : targetSlot.startsWith("Weapon") ? "Weapon" : targetSlot;
    const url = this.buildTradeUrl({ slot: baseSlot, league: prof.league, budgetKey, missingEle: miss });

    const filtersList = [`Categoria: ${baseSlot}`, `Orçamento: ${bud.label}`, `Ordenação: menor preço (online)`];
    if (baseSlot === "Boots") filtersList.push(`Movement Speed ≥ ${bud.msMin}%`);
    if (baseSlot !== "Weapon") filtersList.push(`Vida Máxima ≥ +${bud.lifeMin}`);
    if (miss.length && baseSlot !== "Weapon") filtersList.push(`Priorizar: ${miss.slice(0, 3).join(", ")}`);
    else if (baseSlot !== "Weapon") filtersList.push(`Resistência elemental total ≥ ${bud.resMin}%`);

    const links = [
      { label: `🛒 Buscar ${baseSlot} (${bud.maxEx ? "≤" + bud.maxEx + " Ex" : "Endgame"})`, url }
    ];
    if (baseSlot !== "Ring" && miss.length) {
      links.push({ label: "💍 Alternativa barata: Anel", url: this.buildTradeUrl({ slot: "Ring", league: prof.league, budgetKey }) });
    }
    if (baseSlot !== "Boots") {
      links.push({ label: "🥾 Checar Botas (+MS)", url: this.buildTradeUrl({ slot: "Boots", league: prof.league, budgetKey }) });
    }

    return {
      text: `Pesquisa inteligente montada para **${baseSlot}** na liga ${prof.league || DEFAULT_LEAGUE}:\n\n• ${filtersList.join("\n• ")}\n\nDica de economia: use o filtro "Weighted Sum" somando Fogo/Gelo/Raio (peso 1) e All Res (peso 3) — itens com resistências mistas costumam custar até 50% menos.`,
      links
    };
  },

  detectItemPaste(text) {
    return /Rarity:|Raridade:|Item Class:|Implicits:/i.test(text) || (text.split("\n").length >= 4 && /\+\d+.*(Life|Resistance|Spirit|Strength|Dexterity|Intelligence)/i.test(text));
  },

  comparePastedItem(raw) {
    const parsed = Parser.parseItemText(raw);
    const low = raw.toLowerCase();
    let slot = "Ring 1";
    if (/boot|greaves|sandal|slippers|botas/.test(low)) slot = "Boots";
    else if (/helmet|cap|hood|helm|mask|crown|capacete/.test(low)) slot = "Helmet";
    else if (/gloves|gauntlet|mitts|luvas/.test(low)) slot = "Gloves";
    else if (/body armour|vest|coat|plate|robe|peitoral|armadura/.test(low)) slot = "Body Armour";
    else if (/belt|sash|cinto/.test(low)) slot = "Belt";
    else if (/amulet|amuleto/.test(low)) slot = "Amulet";
    else if (/ring|anel/.test(low)) slot = "Ring 1";
    else if (/bow|sword|mace|staff|wand|crossbow|spear|dagger|claw|sceptre|arma/.test(low)) slot = "Weapon 1";

    const eq = Store.getChar().itens?.[slot];
    const stNew = this.parseItemStats(parsed.m);
    const stOld = eq ? this.parseItemStats(eq.m) : this.parseItemStats([]);
    const diff = (a, b) => (a - b >= 0 ? `+${a - b}` : `${a - b}`);
    const sNew = this.itemScore(parsed, slot);
    const sOld = this.itemScore(eq, slot);
    const verdict = sNew > sOld + 15 ? "✅ UPGRADE FORTE" : sNew >= sOld - 5 ? "⚖️ TROCA LATERAL (compare preço)" : "❌ PIOR QUE O EQUIPADO";
    const lines = [
      `${verdict} — Slot: ${slot}`,
      `Novo: ${parsed.n} (Score ${sNew}) vs Atual: ${eq ? eq.n : "Vazio"} (Score ${sOld})`,
      `• Vida: ${diff(stNew.life, stOld.life)} | E.S.: ${diff(stNew.es, stOld.es)}`,
      `• Fogo: ${diff(stNew.fire, stOld.fire)}% | Gelo: ${diff(stNew.cold, stOld.cold)}% | Raio: ${diff(stNew.light, stOld.light)}% | Caos: ${diff(stNew.chaos, stOld.chaos)}%`
    ];
    if (slot === "Boots") lines.push(`• Move Speed: ${diff(stNew.ms, stOld.ms)}%`);
    if (stNew.spirit || stOld.spirit) lines.push(`• Espírito: ${diff(stNew.spirit, stOld.spirit)}`);
    return {
      text: lines.join("\n"),
      links: [{ label: `Ver ${slot} similares no Trade`, url: this.buildTradeUrl({ slot, budgetKey: $("ai-budget")?.value || "budget" }) }]
    };
  },

  advise(preset = "char", budgetKey = "budget", slotReq = "auto") {
    const c = Store.getChar();
    const prof = Store.getProfile();
    const camp = computeCampaignStats(Store.getQuests());
    const pen = Number(prof.resPenalty || 0);
    const f = Number.isFinite(c.fogo) ? c.fogo + pen : null;
    const g = Number.isFinite(c.gelo) ? c.gelo + pen : null;
    const r = Number.isFinite(c.raio) ? c.raio + pen : null;
    const k = Number.isFinite(c.caos) ? c.caos + pen : null;

    if (!c.hasData && preset !== "buffs") {
      return {
        text: "Ainda não há uma ficha carregada neste perfil. Importe seu código PoB ou arquivo JSON em Conexões/Dados para o Oráculo analisar seus itens, resistências e montar buscas no Trade!",
        links: []
      };
    }
    if (preset === "trade") return this.recommendTrade(slotReq, budgetKey);
    if (preset === "buffs") {
      const pending = Store.getQuests().filter(q => !q.done);
      const topRes = pending.filter(q => q.cat === "res");
      const topSpirit = pending.filter(q => q.cat === "spirit");
      const topPts = pending.filter(q => q.cat === "points");
      const lines = [`Progresso da campanha: ${camp.pct}% (${camp.totalDone}/${camp.total}).`];
      if (!pending.length) lines.push("Parabéns! Todos os buffs permanentes estão concluídos.");
      else {
        if (topRes.length) lines.push("• Resistências grátis pendentes:\n  " + topRes.slice(0, 4).map(q => `Ato ${q.act}: ${q.name} (${q.eff})`).join("\n  "));
        if (topSpirit.length) lines.push("• Espírito grátis pendente:\n  " + topSpirit.map(q => `Ato ${q.act}: ${q.name} (+${q.val})`).join("\n  "));
        if (topPts.length) lines.push(`• Ainda faltam ${topPts.length * 2} pontos de passiva de conjunto de arma.`);
      }
      return { text: lines.join("\n\n"), links: [] };
    }
    if (preset === "res") {
      const tips = [];
      const pendingRes = Store.getQuests().filter(q => !q.done && q.cat === "res");
      if (f !== null && f < 75) tips.push(`Fogo em ${f}% (faltam ${75 - f}%)`);
      if (g !== null && g < 75) tips.push(`Gelo em ${g}% (faltam ${75 - g}%)`);
      if (r !== null && r < 75) tips.push(`Raio em ${r}% (faltam ${75 - r}%)`);
      if (k !== null && k < 30) tips.push(`Caos em ${k}% (meta 30%+)`);
      if (!tips.length) return { text: "Todas as resistências elementais estão fechadas (75%+) e Caos está saudável! Foque em Vida/E.S., DPS e velocidade de movimento.", links: [] };
      const freeHint = pendingRes.length ? `\n\nGrátis na campanha antes de comprar:\n• ${pendingRes.slice(0, 3).map(q => `Ato ${q.act} — ${q.name}: ${q.eff}`).join("\n• ")}` : "";
      const tr = this.recommendTrade("Ring", budgetKey);
      return { text: `Diagnóstico de resistências (${prof.name}):\n• ${tips.join("\n• ")}${freeHint}\n\n${tr.text}`, links: tr.links };
    }
    if (preset === "gems") {
      const gems = (c.gemas || []).map(g => g[0]).slice(0, 10);
      return {
        text: gems.length
          ? `Gemas detectadas (${gems.length} grupos): ${gems.join(", ")}.\n• Verifique se a skill principal está com o máximo de suportes de dano multiplicativo ("More Damage").\n• Garanta mobilidade/defesa e reserve Espírito (você tem ${camp.spirit}/110 da campanha).`
          : "Nenhuma gema importada ainda. Cole seu código PoB em Conexões para analisar a sinergia.",
        links: []
      };
    }

    // Diagnóstico geral inteligente
    const weak = this.analyzeWeakSlots(c);
    const tips = [];
    if (f !== null && f < 75) tips.push(`Fogo ${f}% (-${75 - f}%)`);
    if (g !== null && g < 75) tips.push(`Gelo ${g}% (-${75 - g}%)`);
    if (r !== null && r < 75) tips.push(`Raio ${r}% (-${75 - r}%)`);
    if (k !== null && k < 30) tips.push(`Caos ${k}%`);
    const worst = weak.slice(0, 2);
    const out = [
      `Diagnóstico de ${prof.name} (${c.classe || "Classe ?"} · Nv.${c.nivel ?? "–"} · Campanha ${camp.pct}%):`,
      tips.length ? `• Alertas de resistência: ${tips.join(" | ")}` : "• Resistências elementais fechadas (75%+).",
      `• Slots com maior potencial de upgrade custo-benefício:\n  ${worst.map(w => `${w.slot}: ${w.item ? w.item.n : "Vazio"}${w.issues.length ? " (" + w.issues.join(", ") + ")" : ""}`).join("\n  ")}`,
      "• Cole qualquer item copiado do jogo/trade aqui para eu comparar com o seu equipado!"
    ];
    return {
      text: out.join("\n"),
      links: [{ label: `🛒 Buscar upgrade barato (${worst[0]?.slot || "Ring"})`, url: this.buildTradeUrl({ slot: worst[0]?.slot || "Ring", league: prof.league, budgetKey }) }]
    };
  }
};

/* =========================================================================
   GOOGLE OAUTH2 & DRIVE APPDATA SYNC
   ========================================================================= */
const GoogleSync = {
  token: null,
  scriptLoaded: false,

  loadGis() {
    if (this.scriptLoaded || window.google?.accounts?.oauth2) { this.scriptLoaded = true; return Promise.resolve(); }
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true; s.defer = true;
      s.onload = () => { this.scriptLoaded = true; resolve(); };
      s.onerror = () => reject(new Error("Não foi possível carregar o Google Identity Services (verifique internet)."));
      document.head.appendChild(s);
    });
  },

  async connect() {
    const cid = (localStorage.getItem("exilio_g_client_id") || $("g-client-id")?.value || "").trim();
    if (!cid) throw new Error("Informe um Google OAuth2 Client ID antes de conectar.");
    localStorage.setItem("exilio_g_client_id", cid);
    await this.loadGis();
    return new Promise((resolve, reject) => {
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: cid,
        scope: "openid profile email https://www.googleapis.com/auth/drive.appdata",
        callback: async resp => {
          if (resp.error) return reject(new Error(resp.error_description || resp.error));
          this.token = resp.access_token;
          try {
            const r = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
              headers: { Authorization: `Bearer ${this.token}` }
            });
            const u = r.ok ? await r.json() : {};
            Store.state.googleUser = { name: u.name || "Conta Google", email: u.email || "", picture: u.picture || "" };
            Store.saveLocal();
            resolve(Store.state.googleUser);
          } catch (e) { reject(e); }
        }
      });
      client.requestAccessToken({ prompt: "consent" });
    });
  },

  disconnect() {
    if (this.token && window.google?.accounts?.oauth2) {
      try { window.google.accounts.oauth2.revoke(this.token); } catch {}
    }
    this.token = null;
    Store.state.googleUser = null;
    Store.saveLocal();
  },

  async findBackupFileId() {
    const q = encodeURIComponent("name='exilio-companion-backup.json' and 'appDataFolder' in parents");
    const r = await fetch(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name,modifiedTime)`, {
      headers: { Authorization: `Bearer ${this.token}` }
    });
    if (!r.ok) throw new Error("Erro ao listar arquivos no Google Drive.");
    const data = await r.json();
    return data.files?.[0]?.id || null;
  },

  async saveBackup() {
    if (!this.token) throw new Error("Reconecte sua conta Google na aba Conta.");
    const payload = JSON.stringify({ app: "Exílio Companion", version: "3.18.0", data: Store.state });
    const existingId = await this.findBackupFileId();
    const meta = { name: "exilio-companion-backup.json", mimeType: "application/json" };
    if (!existingId) meta.parents = ["appDataFolder"];
    const form = new FormData();
    form.append("metadata", new Blob([JSON.stringify(meta)], { type: "application/json" }));
    form.append("file", new Blob([payload], { type: "application/json" }));
    const url = existingId
      ? `https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=multipart`
      : "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart";
    const r = await fetch(url, {
      method: existingId ? "PATCH" : "POST",
      headers: { Authorization: `Bearer ${this.token}` },
      body: form
    });
    if (!r.ok) throw new Error("Falha ao enviar backup para o Google Drive.");
    return true;
  },

  async loadBackup() {
    if (!this.token) throw new Error("Reconecte sua conta Google na aba Conta.");
    const id = await this.findBackupFileId();
    if (!id) throw new Error("Nenhum backup encontrado neste Google Drive ainda.");
    const r = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`, {
      headers: { Authorization: `Bearer ${this.token}` }
    });
    if (!r.ok) throw new Error("Falha ao baixar backup do Google Drive.");
    return Store.importJson(await r.text());
  }
};

/* =========================================================================
   STORE — MULTI-PERFIL, PERSISTÊNCIA LOCAL & BACKUP JSON
   ========================================================================= */
const Store = {
  KEY: "exilio_v38",
  state: {
    profiles: [],
    activeProfileId: null,
    u: [], r: [], p: [],
    lite: false, lang: "pt", questFilter: "all", showNav: true, translateItems: true,
    heroModules: { defenses: true, resists: true, attrs: true, campaign: true },
    poe2db: { autoImages: true, proxy: "", imgCache: {} },
    googleUser: null,
    connections: [
      { id: "ninja", name: "poe.ninja", kind: "Perfil & Build", url: "https://poe.ninja/pt-br/poe2/", enabled: true, status: "Ativo" },
      { id: "pob", name: "PoB Code", kind: "Importador XML", url: "", enabled: true, status: "Pronto" },
      { id: "poe2db", name: "poe2db.net", kind: "Imagens & DB de Itens", url: "https://poe2db.tw/br/", enabled: true, status: "Ativo" },
      { id: "json", name: "Backup JSON", kind: "Local Offline", url: "", enabled: true, status: "Local" }
    ],
    t: 0
  },

  ensurePoe2dbConfig() {
    if (!this.state.poe2db) this.state.poe2db = { autoImages: true, proxy: "", imgCache: {} };
    if (!this.state.poe2db.imgCache) this.state.poe2db.imgCache = {};
    return this.state.poe2db;
  },

  ensureHeroModules() {
    if (!this.state.heroModules) this.state.heroModules = { defenses: true, resists: true, attrs: true, campaign: true };
    return this.state.heroModules;
  },

  ensureProfiles() {
    if (!Array.isArray(this.state.profiles) || !this.state.profiles.length) {
      this.state.profiles = [createProfileRecord("Novo Exilado")];
      this.state.activeProfileId = this.state.profiles[0].id;
    }
    if (!this.state.profiles.some(p => p.id === this.state.activeProfileId)) {
      this.state.activeProfileId = this.state.profiles[0].id;
    }
  },

  active() {
    this.ensureProfiles();
    return this.state.profiles.find(p => p.id === this.state.activeProfileId) || this.state.profiles[0];
  },

  getChar() { return this.active().char; },
  getProfile() { return this.active().profile; },
  getQuests() { return this.active().quests; },
  getAsc() { return this.active().asc; },

  load() {
    try {
      const raw = JSON.parse(
        localStorage.getItem(this.KEY)
        || localStorage.getItem("exilio_v34")
        || localStorage.getItem("exilio_v33")
        || localStorage.getItem("exilio")
        || "null"
      );
      if (raw) {
        if (Array.isArray(raw.profiles) && raw.profiles.length) {
          this.state = Object.assign(this.state, raw);
          this.state.profiles = this.state.profiles.map(rec => Object.assign(rec, {
            profile: Object.assign(emptyProfile(rec.profile?.name || "Exilado"), rec.profile || {}),
            char: Object.assign(emptyChar(), rec.char || {}),
            asc: Array.isArray(rec.asc) ? rec.asc : [],
            quests: mergeCampaignDefaults(rec.quests),
            hist: Array.isArray(rec.hist) ? rec.hist : []
          }));
        } else if (raw.d) {
          // Migração automática do formato antigo exilio_v34 (objeto único `d`)
          const oldChar = raw.d.char ? Object.assign(emptyChar(), raw.d.char, { hasData: true }) : emptyChar();
          const rec = createProfileRecord(raw.d.profile?.name || "Exilado", {
            profile: raw.d.profile || {},
            char: oldChar,
            asc: Array.isArray(raw.d.asc) ? raw.d.asc : [],
            quests: raw.d.quests || [],
            hist: Array.isArray(raw.d.hist) ? raw.d.hist : []
          });
          this.state.profiles = [rec];
          this.state.activeProfileId = rec.id;
          ["lite","lang","showNav","translateItems","connections","p","u","r"].forEach(k => {
            if (raw[k] !== undefined && k !== "u" && k !== "r" && k !== "p") this.state[k] = raw[k];
          });
        }
      }
    } catch {}
    this.ensureProfiles();
    this.ensurePoe2dbConfig();
    this.ensureHeroModules();
  },

  saveLocal() {
    try { localStorage.setItem(this.KEY, JSON.stringify(this.state)); } catch {}
  },

  change(fn) {
    this.state.u = [...(this.state.u || []), copy(this.state.profiles)].slice(-10);
    this.state.r = [];
    fn(this.active());
    this.state.t = Date.now();
    this.saveLocal();
    UI.render();
  },

  addProfile(name) {
    const rec = createProfileRecord(name || `Personagem ${this.state.profiles.length + 1}`);
    this.state.profiles.push(rec);
    this.state.activeProfileId = rec.id;
    this.saveLocal();
    UI.sel = null;
    UI.render();
    return rec;
  },

  switchProfile(id) {
    if (!this.state.profiles.some(p => p.id === id)) return;
    this.state.activeProfileId = id;
    this.saveLocal();
    UI.sel = null;
    UI.selectedRes = null;
    UI.render();
  },

  exportJson() {
    const blob = new Blob([JSON.stringify({ app: "Exílio Companion", version: "3.18.0", data: this.state }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const nm = (this.getProfile().name || "exilio").toLowerCase().replace(/[^a-z0-9_-]/g, "_");
    a.download = `exilio-backup-${nm}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  },

  importJson(text) {
    const parsed = JSON.parse(text);
    // 1) Backup nativo v3.18 (multi-perfil)
    if (parsed && parsed.data && Array.isArray(parsed.data.profiles) && parsed.data.profiles.length) {
      this.state.profiles = copy(parsed.data.profiles).map(rec => Object.assign(rec, {
        profile: Object.assign(emptyProfile(rec.profile?.name || "Exilado"), rec.profile || {}),
        char: Object.assign(emptyChar(), rec.char || {}),
        quests: mergeCampaignDefaults(rec.quests)
      }));
      this.state.activeProfileId = parsed.data.activeProfileId || this.state.profiles[0].id;
      this.saveLocal();
      UI.render();
      return `Backup carregado (${this.state.profiles.length} perfil/perfis)!`;
    }
    // 2) Backup nativo legado (v3.4 - único d)
    const inc = parsed && parsed.data && parsed.data.d ? parsed.data : (parsed && parsed.d ? parsed : null);
    if (inc && inc.d) {
      const oldChar = inc.d.char ? Object.assign(emptyChar(), inc.d.char, { hasData: true }) : emptyChar();
      const rec = createProfileRecord(inc.d.profile?.name || "Exilado", {
        profile: inc.d.profile || {},
        char: oldChar,
        asc: inc.d.asc || [],
        quests: inc.d.quests || [],
        hist: inc.d.hist || []
      });
      this.state.profiles.push(rec);
      this.state.activeProfileId = rec.id;
      this.saveLocal();
      UI.render();
      return `Backup importado como perfil "${rec.profile.name}"!`;
    }
    // 3) JSON genérico de personagem (poe.ninja / export externo)
    if (parsed && (parsed.level || parsed.nivel || parsed.character || parsed.items || parsed.itens)) {
      const src = parsed.character || parsed;
      const nm = src.name || src.nome || this.getProfile().name || "Exilado";
      const mapped = Object.assign(emptyChar(), {
        nivel: Number(src.nivel ?? src.level ?? 1),
        classe: src.classe ?? src.ascendancy ?? src.class ?? "",
        liga: src.liga ?? src.league ?? DEFAULT_LEAGUE,
        vida: Number(src.vida ?? src.life ?? src.stats?.life ?? 0),
        mana: Number(src.mana ?? src.stats?.mana ?? 0),
        escudo: Number(src.escudo ?? src.energyShield ?? src.stats?.energyShield ?? 0),
        evasao: Number(src.evasao ?? src.evasion ?? src.stats?.evasion ?? 0),
        armadura: Number(src.armadura ?? src.armour ?? src.stats?.armour ?? 0),
        forca: Number(src.forca ?? src.str ?? src.stats?.str ?? 0),
        destreza: Number(src.destreza ?? src.dex ?? src.stats?.dex ?? 0),
        intel: Number(src.intel ?? src.int ?? src.stats?.int ?? 0),
        espirito: Number(src.espirito ?? src.spirit ?? src.stats?.spirit ?? 0),
        fogo: Number(src.fogo ?? src.fireRes ?? src.stats?.fireRes ?? 0),
        gelo: Number(src.gelo ?? src.coldRes ?? src.stats?.coldRes ?? 0),
        raio: Number(src.raio ?? src.lightningRes ?? src.stats?.lightningRes ?? 0),
        caos: Number(src.caos ?? src.chaosRes ?? src.stats?.chaosRes ?? 0),
        data: new Date().toLocaleString("pt-BR"),
        quando: Date.now(),
        hasData: true
      });
      if (parsed.itens || parsed.items) mapped.itens = copy(parsed.itens || parsed.items);
      if (Array.isArray(parsed.gemas || parsed.gems)) mapped.gemas = copy(parsed.gemas || parsed.gems);
      if (Array.isArray(parsed.joias || parsed.jewels)) mapped.joias = copy(parsed.joias || parsed.jewels);
      mapped.compras = Parser.buildPurchases(mapped);
      this.change(rec => {
        rec.profile.name = nm;
        rec.profile.league = mapped.liga || DEFAULT_LEAGUE;
        rec.char = mapped;
        rec.hist = [...(rec.hist || []), { nivel: mapped.nivel, vida: mapped.vida, data: mapped.data }].slice(-20);
      });
      if (this.ensurePoe2dbConfig().autoImages) Poe2DB.fetchAllEquipped(false).then(() => UI.render());
      return `Personagem "${nm}" importado com sucesso!`;
    }
    throw new Error("Formato de JSON não reconhecido.");
  }
};

/* =========================================================================
   UI — HERO MODULAR, PERSONAGEM, CAMPANHA, POE2DB, CONTA & ORÁCULO
   ========================================================================= */
const UI = {
  view: "", charTab: "attrs", selectedAct: null, selectedRes: null, showHeroCfg: false,
  set: 1, sel: null, list: [], gemFilter: "", deferredPrompt: null, sysTab: "options",

  tile(icon, val, label) {
    return `<div class="tile">${uiIc(icon)}<b>${esc(val ?? "–")}</b><span>${esc(label)}</span></div>`;
  },

  slotBtn(item, icon, label, style = "") {
    const k = this.list.push([label, item, icon]) - 1;
    const color = item && RARITY_COLOR[item.r] ? RARITY_COLOR[item.r] : "#888";
    const isPt = (Store.state.lang || "pt") === "pt" && Store.state.translateItems !== false;
    const itemName = item ? (isPt ? translatePtText(item.n) : item.n) : "";
    const cachedUrl = item && (item.iconUrl || Store.state.poe2db?.imgCache?.[Poe2DB.cacheKey(item, label)]);
    const fallbackSvg = ART_SVGS[icon] ? `data-fb="${icon}"` : "";
    const imgHtml = cachedUrl
      ? `<img src="${esc(cachedUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" ${fallbackSvg} onerror="const p=this.parentElement;if(p){this.outerHTML=ART_SVGS['${icon}']||'';}">`
      : ic(icon);
    return `<button type="button" class="slot ${item ? "on" : ""}" data-k="${k}" style="${style}${item ? `;--r:${color}` : ""}" aria-label="${esc(label + (item ? ": " + itemName : ""))}" aria-pressed="${this.sel === k}">${imgHtml}</button>`;
  },

  setMsg(id, txt, cls = "") {
    const el = $(id);
    if (!el) return;
    el.textContent = txt;
    el.className = "msg " + cls;
  },

  logUpdateEvent(msg) {
    try {
      const list = JSON.parse(localStorage.getItem("exilio_upd_log") || "[]");
      list.unshift(`[${new Date().toLocaleString("pt-BR")}] ${msg}`);
      localStorage.setItem("exilio_upd_log", JSON.stringify(list.slice(0, 15)));
    } catch {}
    this.renderUpdateLog();
  },

  renderUpdateLog() {
    if ($("upd-ver-badge")) $("upd-ver-badge").textContent = APP_VERSION;
    if ($("changelog-list")) {
      $("changelog-list").innerHTML = APP_CHANGELOG.map(e =>
        `<div class="cl-entry ${e.current ? "current" : ""}">` +
        `<div class="cl-head"><b>${esc(e.ver)}${e.current ? " · Atual" : ""}</b><small>${esc(e.date)}</small></div>` +
        `<ul>${e.items.map(it => `<li>${esc(it)}</li>`).join("")}</ul>` +
        `</div>`
      ).join("");
    }
    if ($("upd-event-log")) {
      let logs = [];
      try { logs = JSON.parse(localStorage.getItem("exilio_upd_log") || "[]"); } catch {}
      $("upd-event-log").innerHTML = logs.length
        ? logs.map(l => `<div>${esc(l)}</div>`).join("")
        : `<div>Nenhuma verificação registrada ainda.</div>`;
    }
    if ($("upd-status")) {
      const last = (() => {
        try { return JSON.parse(localStorage.getItem("exilio_upd_log") || "[]")[0] || ""; } catch { return ""; }
      })();
      $("upd-status").textContent = last ? `Ativo · ${APP_VERSION} · ${last.slice(1, 17)}` : `Cache ativo · ${APP_VERSION}`;
    }
  },

  showSysTab(tab) {
    this.sysTab = tab;
    ["options","connections","data","profile"].forEach(k => {
      const panel = $("stab-" + k);
      if (panel) panel.hidden = k !== tab;
      const btn = $("sys-tabs")?.querySelector(`[data-stab="${k}"]`);
      if (btn) {
        btn.setAttribute("aria-pressed", String(k === tab));
        btn.setAttribute("aria-selected", String(k === tab));
      }
    });
    if (tab === "options") this.renderUpdateLog();
    if (tab === "connections") this.renderConnections();
    if (tab === "profile") this.renderGoogleCard();
  },

  show(v) {
    this.view = v;
    const isSub = ["char","sys"].includes(v);
    const navFab = $("nav-fab");
    const navEl = $("nav");
    if (navFab) {
      navFab.classList.toggle("collapsed", Store.state.showNav === false);
      navFab.setAttribute("aria-expanded", "false");
    }
    navEl.hidden = true;
    $("cfg").setAttribute("aria-expanded", "false");
    $("menu-pop").hidden = true;

    const botMenu = [
      ["", "wp", t("gear")],
      ["char", "user", t("char")],
      ["gems", "jewel", t("gems")],
      ["tree", "star", t("tree")],
      ["buy", "shield", t("buy")]
    ];
    navEl.innerHTML = botMenu.map(([k, i, n]) =>
      `<button type="button" data-v="${k}" aria-pressed="${v === k}">${uiIc(i)}<span>${esc(n)}</span></button>`
    ).join("");

    $("home").hidden = isSub || v === "tree";
    $("hero").hidden = v !== "";
    $("gear").hidden = v !== "";
    $("gems").hidden = v !== "gems";
    $("buy").hidden = v !== "buy";
    $("p-tree").hidden = v !== "tree";
    $("p-char").hidden = v !== "char";
    $("p-sys").hidden = v !== "sys";

    if (v === "sys") this.showSysTab(this.sysTab || "options");
    if (v === "char") this.renderCharPage();
    window.scrollTo(0, 0);
  },

  renderGoogleCard() {
    const gu = Store.state.googleUser;
    const cid = localStorage.getItem("exilio_g_client_id") || "";
    if ($("g-client-id")) $("g-client-id").value = cid;
    if ($("g-origin-hint")) $("g-origin-hint").textContent = location.origin;
    const connected = !!gu;
    if ($("g-user-lbl")) $("g-user-lbl").textContent = connected ? gu.name : "Não conectado";
    if ($("g-user-sub")) $("g-user-sub").textContent = connected ? (gu.email || "Conta conectada") : "Conecte para sincronizar seus dados no Google Drive";
    if ($("g-avatar")) {
      $("g-avatar").innerHTML = connected && gu.picture
        ? `<img src="${esc(gu.picture)}" alt="" referrerpolicy="no-referrer">`
        : (connected ? esc((gu.name || "G")[0].toUpperCase()) : "G");
    }
    if ($("btn-google-login")) $("btn-google-login").textContent = connected ? "Reconectar" : "Conectar";
    if ($("btn-google-logout")) $("btn-google-logout").hidden = !connected;
    const canDrive = !!GoogleSync.token;
    if ($("btn-drive-save")) $("btn-drive-save").disabled = !canDrive;
    if ($("btn-drive-load")) $("btn-drive-load").disabled = !canDrive;
    if ($("drive-msg") && canDrive) $("drive-msg").textContent = "Google Drive conectado e pronto para sincronizar!";
  },

  renderConnections() {
    const conns = Array.isArray(Store.state.connections) ? Store.state.connections : [];
    const hub = $("conn-hub");
    const list = $("conn-list");
    if (!hub || !list) return;
    hub.innerHTML = conns.map(c =>
      `<div class="hub-tile ${c.enabled ? "on" : ""}">` +
      `<div class="hub-top"><span class="hub-ico">${uiIc(c.id === "ninja" ? "sync" : c.id === "pob" ? "wp" : c.id === "json" ? "gear" : "jewel")}</span><span class="dot ${c.enabled ? "on" : ""}"></span></div>` +
      `<div class="hub-name">${esc(c.name)}</div>` +
      `<div class="hub-sub">${esc(c.kind)} · ${esc(c.enabled ? "Ativo" : "Off")}</div>` +
      `</div>`
    ).join("");
    list.innerHTML = conns.map(c =>
      `<div class="conn-row">` +
      `<div class="conn-meta"><strong>${esc(c.name)}</strong><small>${esc(c.kind)}${c.url ? " · " + c.url : ""}</small></div>` +
      `<button type="button" class="sw-toggle" data-cid="${esc(c.id)}" role="switch" aria-checked="${!!c.enabled}" aria-label="${esc(c.name)}"></button>` +
      `</div>`
    ).join("");

    const dbCfg = Store.ensurePoe2dbConfig();
    const st = Poe2DB.stats();
    if ($("sw-poe2db-img")) $("sw-poe2db-img").setAttribute("aria-checked", String(dbCfg.autoImages !== false));
    if ($("poe2db-proxy")) $("poe2db-proxy").value = dbCfg.proxy || "";
    if ($("poe2db-status")) $("poe2db-status").textContent = st.total ? `${st.withImg}/${st.total} itens com imagem carregada` : "Importe uma build para buscar as imagens dos itens";
    if ($("poe2db-open-link")) $("poe2db-open-link").href = (Store.state.lang === "en") ? "https://poe2db.tw/us/" : "https://poe2db.tw/br/";
  },

  renderHero(c, prof, camp) {
    const mods = Store.ensureHeroModules();
    const pen = Number.isFinite(Number(prof.resPenalty)) ? Number(prof.resPenalty) : 0;
    const eff = v => (Number.isFinite(v) ? v + pen : null);
    const profiles = Store.state.profiles || [];

    const rings = [
      { key:"fogo", label:"Fogo", ico:"fire", raw:c.fogo, val:eff(c.fogo), col:"var(--fire)", cap:75 },
      { key:"gelo", label:"Gelo", ico:"cold", raw:c.gelo, val:eff(c.gelo), col:"var(--cold)", cap:75 },
      { key:"raio", label:"Raio", ico:"light", raw:c.raio, val:eff(c.raio), col:"var(--light)", cap:75 },
      { key:"caos", label:"Caos", ico:"chaos", raw:c.caos, val:eff(c.caos), col:"var(--chaos)", cap:30 }
    ];

    const profBar = profiles.length > 1
      ? `<div class="hero-profile-bar">${uiIc("user")}<select id="hero-prof-sel" aria-label="Selecionar personagem">${profiles.map(p => `<option value="${esc(p.id)}" ${p.id === Store.state.activeProfileId ? "selected" : ""}>${esc(p.profile.name)} (Nv.${esc(p.char.nivel ?? "–")})</option>`).join("")}</select><button type="button" class="btn-xs" data-new-prof title="Novo personagem">+</button></div>`
      : "";

    const modCfgPanel = this.showHeroCfg
      ? `<div class="hero-mod-panel" aria-label="Configurar módulos do card">` +
        [["defenses","Defesas"],["resists","Resistências"],["attrs","Atributos"],["campaign","Campanha & Buffs"]].map(([k, lbl]) =>
          `<button type="button" data-hmod="${k}" aria-pressed="${!!mods[k]}">${mods[k] ? "✓ " : ""}${lbl}</button>`
        ).join("") + `</div>`
      : "";

    const header =
      `<div class="hero-head">` +
      `<div class="hero-crest">${uiIc(c.classe ? "shield" : "user")}</div>` +
      `<div class="hero-title">` +
      `<div class="hero-name-row"><b>${esc(prof.name)}</b>${c.hasData ? `<span class="badge gold">Nv.${esc(c.nivel)}</span>` : `<span class="badge warn">${esc(t("noData"))}</span>`}</div>` +
      `<div class="hero-meta"><span>${esc(c.classe || "Sem classe importada")}</span><span>·</span><span>${esc(prof.league || c.liga || DEFAULT_LEAGUE)}</span></div>` +
      `</div>` +
      `<div class="hero-actions">` +
      `<button type="button" id="btn-hero-cfg" aria-pressed="${this.showHeroCfg}" title="Personalizar módulos">⚙</button>` +
      `<button type="button" data-open-view="char" data-open-ctab="attrs" title="Abrir Personagem">Ficha ›</button>` +
      `</div></div>` + profBar + modCfgPanel;

    if (!c.hasData) {
      $("hero").innerHTML = header +
        `<div class="hero-empty">` +
        `<strong>Nenhum personagem importado neste perfil</strong>` +
        `<p>Importe seu código PoB, arquivo JSON ou conecte sua conta Google para carregar os dados da sua conta automaticamente.</p>` +
        `<div class="row" style="justify-content:center">` +
        `<button type="button" class="btn-sm" data-open-view="sys" data-open-tab="connections">🔌 Sincronizar PoB</button>` +
        `<button type="button" class="btn-sm" data-open-view="sys" data-open-tab="data">📂 Importar JSON</button>` +
        `</div></div>`;
      return;
    }

    let body = "";
    if (mods.defenses) {
      const lifePct = clamp((Number(c.vida || 0) / 3000) * 100, 10, 100);
      const evaPct = clamp((Number(c.evasao || 0) / 10000) * 100, 6, 100);
      const esPct = clamp((Number(c.escudo || 0) / 2500) * 100, 6, 100);
      const armPct = clamp((Number(c.armadura || 0) / 10000) * 100, 6, 100);
      body += `<div class="hud-module"><div class="hud-mod-lbl"><span>Defesas</span><span>Toque para detalhar</span></div><div class="hud-bars">` +
        `<button type="button" class="hbar life" data-open-view="char" data-open-ctab="attrs"><div class="hbar-lbl"><span>${uiIc("heart")}${esc(t("life"))}</span><b>${esc(c.vida ?? "–")}</b></div><div class="hbar-track"><div class="hbar-fill" style="width:${lifePct}%"></div></div></button>` +
        `<button type="button" class="hbar es" data-open-view="char" data-open-ctab="attrs"><div class="hbar-lbl"><span>${uiIc("es")}${esc(t("es"))}</span><b>${esc(c.escudo ?? 0)}</b></div><div class="hbar-track"><div class="hbar-fill" style="width:${esPct}%"></div></div></button>` +
        `<button type="button" class="hbar eva" data-open-view="char" data-open-ctab="attrs"><div class="hbar-lbl"><span>${uiIc("evasion")}${esc(t("evasion"))}</span><b>${esc(c.evasao ?? 0)}</b></div><div class="hbar-track"><div class="hbar-fill" style="width:${evaPct}%"></div></div></button>` +
        `<button type="button" class="hbar arm" data-open-view="char" data-open-ctab="attrs"><div class="hbar-lbl"><span>${uiIc("armour")}${esc(t("armour"))}</span><b>${esc(c.armadura ?? 0)}</b></div><div class="hbar-track"><div class="hbar-fill" style="width:${armPct}%"></div></div></button>` +
        `</div></div>`;
    }

    if (mods.resists) {
      const selR = rings.find(x => x.key === this.selectedRes);
      let detailHtml = "";
      if (selR) {
        const miss = selR.val !== null ? Math.max(0, selR.cap - selR.val) : null;
        const pendingBuffs = Store.getQuests().filter(q => !q.done && q.cat === "res" && (q.resKey === selR.key || q.resKey === "all"));
        const tradeUrl = Oracle.buildTradeUrl({ slot: "Ring", league: prof.league, budgetKey: "budget" });
        detailHtml = `<div class="res-detail-box">` +
          `<div class="res-detail-top"><strong style="color:${selR.col}">${esc(selR.label)} · ${selR.val !== null ? esc(selR.val) + "%" : "–"}</strong><button type="button" class="btn-xs" data-close-res>✕</button></div>` +
          `<div class="res-detail-stats"><span>Base: <b>${selR.raw !== null ? esc(selR.raw) + "%" : "–"}</b></span><span>Penalidade: <b>${esc(pen)}%</b></span><span>Meta: <b>${selR.cap}%</b></span><span>${miss === 0 ? `<b style="color:var(--ok)">Cap atingido!</b>` : `Faltam: <b style="color:var(--err)">${esc(miss)}%</b>`}</span></div>` +
          (pendingBuffs.length ? `<div class="mut" style="font-size:.78rem;margin-bottom:7px">Grátis na campanha: ${pendingBuffs.map(q => `Ato ${q.act} (${q.name})`).join(", ")}</div>` : "") +
          `<div class="row" style="gap:6px"><a class="ai-trade-btn" href="${esc(tradeUrl)}" target="_blank" rel="noopener">🛒 Buscar ${esc(selR.label)} no Trade</a><button type="button" class="btn-xs" data-ask-oracle="res">✦ Oráculo</button></div>` +
          `</div>`;
      }
      body += `<div class="hud-module"><div class="hud-mod-lbl"><span>Resistências</span><span>Penalidade: ${esc(pen)}%</span></div>` +
        `<div class="rings">${rings.map(r => {
          const pct = clamp(r.val !== null ? (r.val / r.cap) * 100 : 0, 0, 100);
          const isBad = r.val !== null && r.val < r.cap;
          return `<button type="button" class="ring ${isBad ? "bad" : ""}" data-res="${r.key}" aria-expanded="${this.selectedRes === r.key}" style="--c:${r.col};--v:${pct}"><span class="ring-ico">${uiIc(r.ico)}</span>${r.val !== null ? esc(r.val) + "%" : "–"}<small>${r.label}</small></button>`;
        }).join("")}</div>${detailHtml}</div>`;
    }

    if (mods.attrs) {
      body += `<div class="hud-module"><div class="hud-mod-lbl"><span>Atributos rápidos</span></div>` +
        `<div class="hud-mini-strip">` +
        `<button type="button" class="mini-pill" data-open-view="char" data-open-ctab="attrs">${uiIc("str")}<b>${esc(c.forca ?? "–")}</b><span>Força</span></button>` +
        `<button type="button" class="mini-pill" data-open-view="char" data-open-ctab="attrs">${uiIc("dex")}<b>${esc(c.destreza ?? "–")}</b><span>Destreza</span></button>` +
        `<button type="button" class="mini-pill" data-open-view="char" data-open-ctab="attrs">${uiIc("int")}<b>${esc(c.intel ?? "–")}</b><span>Intelig.</span></button>` +
        `<button type="button" class="mini-pill" data-open-view="char" data-open-ctab="attrs">${uiIc("spirit")}<b>${esc(c.espirito ?? camp.spirit)}</b><span>Espírito</span></button>` +
        `</div></div>`;
    }

    if (mods.campaign) {
      body += `<div class="hud-module"><button type="button" class="hero-camp-btn" data-open-view="char" data-open-ctab="campaign">` +
        `<div class="hero-camp-top"><span>Campanha PoE2 (${camp.totalDone}/${camp.total})</span><b>${camp.pct}% ›</b></div>` +
        `<div class="prog-track"><div class="prog-fill" style="width:${camp.pct}%"></div></div>` +
        `<div class="buff-chips">` +
        `<span class="buff-chip ${camp.spirit >= 100 ? "ok" : ""}">✨ +${camp.spirit} Esp.</span>` +
        `<span class="buff-chip ${camp.points >= 24 ? "ok" : ""}">⚔ +${camp.points} pts</span>` +
        `<span class="buff-chip ${camp.fire >= 10 && camp.cold >= 10 && camp.light >= 10 ? "ok" : ""}">🔥${camp.fire}% ❄${camp.cold}% ⚡${camp.light}%</span>` +
        (camp.charmSlot ? `<span class="buff-chip ok">🧿 +${camp.charmSlot} patuá</span>` : "") +
        `</div></button></div>`;
    }

    $("hero").innerHTML = header + body + (c.notas ? `<p class="mut" style="margin:9px 0 0;font-size:.8rem">${esc(c.notas)}</p>` : "");
  },

  renderCharPage() {
    const c = Store.getChar();
    const prof = Store.getProfile();
    const quests = Store.getQuests();
    const camp = computeCampaignStats(quests);
    const ascList = Store.getAsc();
    const pen = Number.isFinite(Number(prof.resPenalty)) ? Number(prof.resPenalty) : 0;
    const eff = v => (Number.isFinite(v) ? v + pen : null);
    const itArr = Object.values(c.itens || {});
    const profiles = Store.state.profiles || [];

    const head =
      `<div class="subpage-head"><button type="button" class="btn-back" data-go-home>← HUD</button><h2>⚔️ ${esc(t("char"))}</h2></div>` +
      `<div class="sub-tabs" role="tablist">` +
      `<button type="button" role="tab" data-ctab="attrs" aria-pressed="${this.charTab === "attrs"}">📊 ${esc(t("attrsTab"))}</button>` +
      `<button type="button" role="tab" data-ctab="campaign" aria-pressed="${this.charTab === "campaign"}">🏆 ${esc(t("campTab"))} (${camp.pct}%)</button>` +
      `</div>`;

    if (this.charTab === "attrs") {
      const resRows = [
        ["Fogo", "fire", c.fogo, eff(c.fogo), "var(--fire)", 75],
        ["Gelo", "cold", c.gelo, eff(c.gelo), "var(--cold)", 75],
        ["Raio", "light", c.raio, eff(c.raio), "var(--light)", 75],
        ["Caos", "chaos", c.caos, eff(c.caos), "var(--chaos)", 30]
      ];
      $("p-char").innerHTML = head +
        `<section>` +
          `<div class="char-banner">` +
            `<div class="hero-crest">${uiIc(c.hasData ? "shield" : "user")}</div>` +
            `<div class="char-banner-info"><b>${esc(prof.name)}</b><small>${esc(c.classe || "Sem classe")} · Nv.${esc(c.nivel ?? "–")} · ${esc(prof.league || DEFAULT_LEAGUE)}</small></div>` +
            `<button type="button" class="btn-xs" data-new-prof>+ Novo</button>` +
          `</div>` +
          (profiles.length > 1
            ? `<div class="hero-profile-bar">${uiIc("user")}<select id="char-prof-sel">${profiles.map(p => `<option value="${esc(p.id)}" ${p.id === Store.state.activeProfileId ? "selected" : ""}>${esc(p.profile.name)} (Nv.${esc(p.char.nivel ?? "–")})</option>`).join("")}</select></div>`
            : "") +
          `<details class="opt-sub-acc"><summary>✏️ Editar dados do personagem / link poe.ninja</summary>` +
            `<div class="stack" style="margin-top:8px">` +
              `<div class="field"><label for="cp-name">Nome do personagem</label><input id="cp-name" value="${esc(prof.name)}"></div>` +
              `<div class="field"><label for="cp-league">Liga (usada no Trade)</label><input id="cp-league" value="${esc(prof.league || DEFAULT_LEAGUE)}"></div>` +
              `<div class="field"><label for="cp-url">Link do poe.ninja</label><input id="cp-url" value="${esc(prof.ninjaUrl || "")}" placeholder="https://poe.ninja/pt-br/poe2/..."></div>` +
              `<div class="row"><button type="button" id="cp-save" class="btn-sm">Salvar dados</button></div>` +
              `<p id="cp-msg" class="msg" role="status"></p>` +
            `</div>` +
          `</details>` +
        `</section>` +
        `<section><h2>Defesas &amp; Recursos</h2><div class="tiles">` +
          this.tile("heart", c.vida, t("life")) +
          this.tile("es", c.escudo, t("es")) +
          this.tile("drop", c.mana, t("mana")) +
          this.tile("evasion", c.evasao, t("evasion")) +
          this.tile("armour", c.armadura, t("armour")) +
          this.tile("spirit", c.espirito, t("spirit")) +
        `</div></section>` +
        `<section><h2>Atributos &amp; Build</h2><div class="tiles">` +
          this.tile("str", c.forca, "Força") +
          this.tile("dex", c.destreza, "Destreza") +
          this.tile("int", c.intel, "Inteligência") +
          this.tile("star", c.passivas, t("passives")) +
          this.tile("body", itArr.length, t("items")) +
          this.tile("amu", itArr.filter(x => x.r === "UNIQUE").length, t("uniques")) +
        `</div></section>` +
        `<section><h2>Resistências <span class="badge ${resRows.slice(0,3).every(r => r[3] !== null && r[3] >= 75) ? "ok" : "warn"}">Penalidade: ${esc(pen)}%</span></h2>` +
          `<div class="res-grid">${resRows.map(([n, ico, raw, fin, col, cap]) =>
            `<div class="res-card ${fin !== null && fin < cap ? "bad" : ""}" style="--c:${col}">` +
            uiIc(ico) +
            `<div><b>${fin !== null ? esc(fin) + "%" : "–"}</b><small>${esc(n)} · Base ${raw !== null ? esc(raw) + "%" : "–"} · Meta ${cap}%</small></div>` +
            `</div>`
          ).join("")}</div>` +
          `<div class="pen-control"><span>Ajuste de penalidade (atos):</span><div class="pen-stepper">` +
            `<button type="button" data-pen-delta="-10">−10%</button>` +
            `<span class="pen-val">${esc(pen)}%</span>` +
            `<button type="button" data-pen-delta="10">+10%</button>` +
            `<button type="button" data-pen-set="0">0%</button>` +
          `</div></div>` +
        `</section>` +
        `<section><h2>${esc(t("ascTitle"))}</h2>` +
          (ascList.length
            ? ascList.map(a => `<div class="asc-card"><div class="asc-ico">${uiIc(a.icon || "star")}</div><div class="asc-body"><div class="asc-head"><strong>${esc(a.name)}</strong><span class="badge">${esc(t("ascTag"))}</span></div>${(a.effects || []).map(ef => `<p class="asc-eff">${esc(ef)}</p>`).join("")}</div></div>`).join("")
            : `<p class="mut" style="margin:4px 0">As passivas de ascendência aparecem após importar seu código PoB ou JSON. <a href="${esc(prof.ninjaUrl || "https://poe.ninja/pt-br/poe2/")}" target="_blank" rel="noopener">${esc(t("openNinja"))}</a></p>`) +
        `</section>`;
      return;
    }

    // Sub-aba CAMPANHA & BUFFS (%)
    const ascPct = c.ascPoints !== null ? clamp(Math.round((c.ascPoints / 8) * 100), 0, 100) : (ascList.length ? clamp(ascList.length * 25, 0, 100) : 0);
    const ascPtsLbl = c.ascPoints !== null ? `${c.ascPoints}/8 pts` : `${ascList.length}/4 nós`;
    const activeAct = this.selectedAct || 1;
    const actData = camp.byAct[activeAct] || camp.byAct[1];
    const meta = ACT_META[activeAct];
    const qFilter = Store.state.questFilter || "all";
    const visibleQs = actData.items.filter(q => qFilter === "pending" ? !q.done : qFilter === "choices" ? !!q.choice : true);
    const hist = Store.active().hist || [];

    $("p-char").innerHTML = head +
      `<section>` +
        `<div class="camp-summary-grid">` +
          `<div class="camp-kpi"><div class="camp-kpi-top"><span>Campanha Total</span><span>${camp.totalDone}/${camp.total}</span></div><b>${camp.pct}%</b><div class="prog-track" style="margin-top:6px"><div class="prog-fill" style="width:${camp.pct}%"></div></div></div>` +
          `<div class="camp-kpi"><div class="camp-kpi-top"><span>Ascendência</span><span>${esc(ascPtsLbl)}</span></div><b>${ascPct}%</b><div class="prog-track" style="margin-top:6px"><div class="prog-fill" style="width:${ascPct}%"></div></div></div>` +
        `</div>` +
        `<h3>Buffs permanentes adquiridos</h3>` +
        `<div class="buff-chips" style="margin-top:4px">` +
          `<span class="buff-chip ${camp.spirit >= 100 ? "ok" : ""}">✨ +${camp.spirit}/110 Espírito</span>` +
          `<span class="buff-chip ${camp.points >= 24 ? "ok" : ""}">⚔ +${camp.points}/24 Pontos</span>` +
          `<span class="buff-chip ${camp.fire >= 10 ? "ok" : ""}">🔥 +${camp.fire}% Fogo</span>` +
          `<span class="buff-chip ${camp.cold >= 10 ? "ok" : ""}">❄️ +${camp.cold}% Gelo</span>` +
          `<span class="buff-chip ${camp.light >= 10 ? "ok" : ""}">⚡ +${camp.light}% Raio</span>` +
          `<span class="buff-chip ${camp.lifeFlat || camp.lifePct ? "ok" : ""}">❤️ +${camp.lifeFlat} / +${camp.lifePct}% Vida</span>` +
          `<span class="buff-chip ${camp.manaPct ? "ok" : ""}">💧 +${camp.manaPct}% Mana</span>` +
          (camp.charmSlot ? `<span class="buff-chip ok">🧿 +${camp.charmSlot} Patuá</span>` : "") +
          (camp.str || camp.dex || camp.intel ? `<span class="buff-chip ok">📈 +${camp.str} Str · +${camp.dex} Dex · +${camp.intel} Int</span>` : "") +
        `</div>` +
      `</section>` +
      `<section>` +
        `<h2>Progresso por Ato <span class="badge">Toque em um ato</span></h2>` +
        `<div class="act-grid">${Object.keys(ACT_META).map(Number).map(num => {
          const m = ACT_META[num], a = camp.byAct[num];
          return `<button type="button" class="act-card ${a.pct === 100 ? "done" : ""} ${activeAct === num ? "active" : ""}" data-select-act="${num}">` +
            `<div class="act-card-top">${uiIc(m.ico)}<span class="act-pct">${a.pct}%</span></div>` +
            `<div class="act-card-title">${esc(Store.state.lang === "en" ? m.en : m.title)}</div>` +
            `<small>${esc(m.sub)} · ${a.done}/${a.total}</small>` +
            `<div class="prog-track"><div class="prog-fill" style="width:${a.pct}%"></div></div>` +
            `</button>`;
        }).join("")}</div>` +
        `<div class="act-detail-panel">` +
          `<div class="act-detail-head">` +
            `<div><strong style="color:var(--gold);font-size:1.05rem">${esc(meta.title)} · ${esc(meta.sub)}</strong><br><small class="mut">${actData.done}/${actData.total} concluídos (${actData.pct}%)</small></div>` +
            `<div class="row" style="gap:4px">` +
              `<button type="button" class="btn-xs" data-act-all="${activeAct}" data-val="1">Marcar ato</button>` +
              `<button type="button" class="btn-xs" data-act-all="${activeAct}" data-val="0">Limpar</button>` +
            `</div>` +
          `</div>` +
          `<div class="row" style="gap:4px;margin-bottom:8px">` +
            [["all","Todos"],["pending","Pendentes"],["choices","Escolhas"]].map(([k, lbl]) =>
              `<button type="button" class="btn-xs" data-qfilter="${k}" aria-pressed="${qFilter === k}">${lbl}</button>`
            ).join("") +
          `</div>` +
          (visibleQs.length ? visibleQs.map(q =>
            `<div class="q-row ${q.done ? "done" : ""}">` +
              `<input type="checkbox" data-qid="${esc(q.id)}" ${q.done ? "checked" : ""} aria-label="${esc(q.name)}">` +
              `<div class="q-info">` +
                `<div class="q-sub">${esc(q.loc)}</div>` +
                `<div class="q-name">${esc(q.name)} ${q.done ? `<span class="badge ok">✓</span>` : ""}</div>` +
                `<div class="q-eff">${esc(q.eff)}</div>` +
                (q.options ? `<select class="q-choice-sel" data-qopt="${esc(q.id)}" aria-label="Escolha de ${esc(q.name)}">${q.options.map(o => `<option value="${esc(o.id)}" ${q.selectedOption === o.id ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>` : "") +
              `</div>` +
            `</div>`
          ).join("") : `<p class="mut" style="margin:6px 0">Nenhum item neste filtro.</p>`) +
          `<p class="opt-hint" style="text-align:left;margin-top:8px">Quer importar automaticamente do poe.ninja? Vá em <button type="button" class="inline-link" data-open-view="sys" data-open-tab="connections">🔌 Conexões → Recompensas</button>.</p>` +
        `</div>` +
      `</section>` +
      `<section><h2>${esc(t("histTitle"))}</h2>` +
        (hist.slice().reverse().map(x => `<div class="gem">${esc(t("level"))} ${esc(x.nivel)} · ${esc(t("life").toLowerCase())} ${esc(x.vida)} · ${esc(x.data)}</div>`).join("") || `<p class="mut">—</p>`) +
      `</section>`;
  },

  renderGems(c) {
    const q = this.gemFilter.trim().toLowerCase();
    const gems = Array.isArray(c.gemas) ? c.gemas : [];
    const filtered = q ? gems.filter(g => g.some(n => String(n).toLowerCase().includes(q))) : gems;
    const el = $("gem-search");
    const focused = document.activeElement === el;
    const caret = focused ? el.selectionStart : null;
    $("gems").innerHTML =
      `<h2>${esc(t("gems"))} <span class="badge">${filtered.length}/${gems.length}</span></h2>` +
      (gems.length ? `<input id="gem-search" class="search-bar" type="search" placeholder="${esc(t("filterGems"))}" value="${esc(this.gemFilter)}">` : "") +
      (filtered.length
        ? filtered.map(g => `<div class="gem"><div class="gem-ico">${uiIc("jewel")}</div><span><strong>${esc(g[0])}</strong><br><small class="mut">${g.slice(1).map(esc).join(" · ")}</small></span></div>`).join("")
        : `<p class="mut">${esc(t("noGems"))}</p>`);
    const nextEl = $("gem-search");
    if (nextEl) {
      nextEl.oninput = e => { this.gemFilter = e.target.value; this.renderGems(Store.getChar()); };
      if (focused) { nextEl.focus(); if (caret !== null) nextEl.setSelectionRange(caret, caret); }
    }
  },

  renderItemDetail() {
    const s = this.list[this.sel];
    const isPt = (Store.state.lang || "pt") === "pt" && Store.state.translateItems !== false;
    if (!s) {
      $("det").innerHTML = `<small class="mut">${esc(t("emptyHint"))}</small>`;
      return;
    }
    const [label, item, icon] = s;
    if (!item) {
      $("det").innerHTML = `<strong style="color:var(--gold)">${esc(label)}</strong><br><span class="mut">${esc(t("noItem"))}</span>`;
      return;
    }
    const color = RARITY_COLOR[item.r] || "var(--gold)";
    const nm = isPt ? translatePtText(item.n) : item.n;
    const base = item.b ? (isPt ? translatePtText(item.b) : item.b) : "";
    const cachedUrl = item.iconUrl || Store.state.poe2db?.imgCache?.[Poe2DB.cacheKey(item, label)];
    const thumb = cachedUrl
      ? `<img src="${esc(cachedUrl)}" alt="" referrerpolicy="no-referrer" onerror="this.outerHTML=ART_SVGS['${icon}']||'';">`
      : ic(icon);
    const dbUrl = Poe2DB.pageUrl(item);
    const trSlot = label.includes("Anel") ? "Ring" : label.includes("Arma") ? "Weapon" : (Object.keys(Oracle.SLOT_CATS).find(k => label.toLowerCase().includes(k.toLowerCase().split(" ")[0])) || "Ring");
    const trUrl = Oracle.buildTradeUrl({ slot: trSlot, league: Store.getProfile().league, budgetKey: "budget" });
    $("det").innerHTML =
      `<div class="det-head">` +
        `<div class="det-thumb" style="--r:${color}">${thumb}</div>` +
        `<div class="det-title">` +
          `<strong style="--r:${color}">${esc(nm)}</strong>` +
          `<div class="det-base">${esc(label)}${base ? " · " + esc(base) : ""} · ${esc(item.r || "NORMAL")}</div>` +
        `</div>` +
      `</div>` +
      `<ul class="det-mods">${(item.m || []).map(m => `<li>${esc(isPt ? translatePtText(m) : m)}</li>`).join("")}</ul>` +
      `<div class="det-actions">` +
        `<a class="btn-xs btn-link" href="${esc(dbUrl)}" target="_blank" rel="noopener">📖 Ver no poe2db</a>` +
        `<a class="btn-xs btn-link" href="${esc(trUrl)}" target="_blank" rel="noopener">🛒 Upgrades no Trade</a>` +
        `<button type="button" class="btn-xs" data-ask-oracle="trade">✦ Oráculo</button>` +
      `</div>`;
  },

  render() {
    const c = Store.getChar();
    const prof = Store.getProfile();
    const it = c.itens || {};
    const camp = computeCampaignStats(Store.getQuests());
    const pen = Number.isFinite(Number(prof.resPenalty)) ? Number(prof.resPenalty) : 0;
    this.list = [];

    document.body.className = Store.state.lite ? "lite" : "";
    $("flag-btn").textContent = t("flag");
    if ($("lang-pt")) $("lang-pt").setAttribute("aria-pressed", String((Store.state.lang || "pt") === "pt"));
    if ($("lang-en")) $("lang-en").setAttribute("aria-pressed", String(Store.state.lang === "en"));
    if ($("sw-gfx")) $("sw-gfx").setAttribute("aria-checked", String(!Store.state.lite));
    if ($("sw-nav")) $("sw-nav").setAttribute("aria-checked", String(Store.state.showNav !== false));
    if ($("sw-pt")) $("sw-pt").setAttribute("aria-checked", String(Store.state.translateItems !== false));
    $("h-gear").textContent = t("gear");
    if ($("ninja-link")) {
      $("ninja-link").href = prof.ninjaUrl || "https://poe.ninja/pt-br/poe2/";
      $("ninja-link").textContent = t("openNinja");
    }
    if ($("sync")) $("sync").textContent = t("localSave");

    const h = c.quando ? Math.floor((Date.now() - c.quando) / 36e5) : null;
    const ok = c.hasData && h !== null && h < 24;
    $("led").className = ok ? "ok" : "";
    $("led").lastChild.textContent = !c.hasData ? t("noData") : (ok ? t("syncOk") : t("syncNeed"));
    $("led").title = c.data ? `${t("readAt")}: ${c.data}` : t("noData");

    this.renderHero(c, prof, camp);

    $("sw").innerHTML = [1, 2].map(n =>
      `<button type="button" data-set="${n}" aria-pressed="${this.set === n}">${n === 1 ? "I" : "II"}</button>`
    ).join("");
    $("eq").innerHTML =
      `<div class="doll">${Object.entries(SLOTS).map(([k, [n, i, col, row, span]]) => {
        const key = this.set === 2 && k.startsWith("Weapon") ? k + " Swap" : k;
        return this.slotBtn(it[key], i, n, `grid-column:${col};grid-row:${row}/span ${span}`);
      }).join("")}</div>` +
      `<h3>${esc(t("jewels"))}</h3><div class="jw">${(c.joias && c.joias.length ? c.joias : [null,null,null,null]).map(j => this.slotBtn(j, "jewel", t("jewels"))).join("")}</div>`;

    this.renderItemDetail();

    const eff = v => (Number.isFinite(v) ? v + pen : null);
    const miss = [["Fogo", eff(c.fogo)], ["Gelo", eff(c.gelo)], ["Raio", eff(c.raio)]].filter(([, v]) => v !== null && v < 75);
    const buys = Array.isArray(c.compras) ? c.compras : [];
    const mainTrade = Oracle.buildTradeUrl({ slot: miss.length ? "Ring" : "Boots", league: prof.league, budgetKey: "budget" });
    $("buy").innerHTML =
      `<h2>${esc(t("buy"))}</h2>` +
      (c.hasData
        ? (miss.length
          ? `<div class="cap-box"><strong>${esc(t("capMiss"))}</strong> ${miss.map(([n, v]) => `${n} (${75 - v}%)`).join(" · ")}</div>`
          : `<div class="cap-box ok">${esc(t("capOk"))}</div>`) +
          (buys.length
            ? buys.map(x => { const [i, txt, p] = Array.isArray(x) ? x : ["ring", x, "normal"]; return `<div class="buy ${p === "high" ? "high" : ""}">${uiIc(i)}<span>${esc(txt)}</span></div>`; }).join("")
            : `<div class="buy ok">${uiIc("shield")}<span>${esc(t("noBuy"))}</span></div>`)
        : `<p class="mut">Importe uma build para ver recomendações personalizadas de trade.</p>`) +
      `<div class="row" style="margin-top:8px"><a class="btn-sm btn-link" href="${esc(mainTrade)}" target="_blank" rel="noopener">🛒 ${esc(t("openTrade"))}</a><button type="button" class="btn-sm" data-ask-oracle="trade">✦ Upgrades baratos</button></div>`;

    this.renderGems(c);

    const ascList = Store.getAsc();
    $("p-tree").innerHTML =
      `<section><h2>${esc(t("tree"))} &amp; ${esc(t("ascTitle"))}</h2>` +
      `<div class="tiles">${this.tile("star", c.passivas, t("passives"))}${this.tile("flag", c.nivel, t("level"))}${this.tile("trophy", `${camp.points}/24`, "Pts Arma")}</div>` +
      `<p class="mut" style="margin:10px 0 6px">Os nós detalhados da árvore vêm do código PoB ou do link do poe.ninja.</p>` +
      `<a href="${esc(prof.ninjaUrl || "https://poe.ninja/pt-br/poe2/")}" target="_blank" rel="noopener">🌳 ${esc(t("openNinja"))}</a>` +
      `</section>` +
      (ascList.length ? `<section><h2>${esc(t("ascTitle"))}</h2>${ascList.map(a => `<div class="asc-card"><div class="asc-ico">${uiIc(a.icon || "star")}</div><div class="asc-body"><strong>${esc(a.name)}</strong>${(a.effects || []).map(ef => `<p class="asc-eff">${esc(ef)}</p>`).join("")}</div></div>`).join("")}</section>` : "");

    if (this.view === "char") this.renderCharPage();
    if (this.view === "sys" && this.sysTab === "connections") this.renderConnections();
    if (this.view === "sys" && this.sysTab === "profile") this.renderGoogleCard();

    if ($("undo")) $("undo").disabled = !(Store.state.u || []).length;
    if ($("redo")) $("redo").disabled = !(Store.state.r || []).length;
    if ($("points")) {
      $("points").innerHTML = (Store.state.p || []).map((p, i) =>
        `<div class="row" style="margin-top:6px"><span class="mut" style="flex:1">${esc(p.n)}</span><button type="button" class="btn-xs" data-p="${i}">Restaurar</button></div>`
      ).join("");
    }
  },

  async readPoB(text) {
    if (!text || text.trim().length < 20) return this.setMsg("fst", "Cole um código PoB válido.", "warn");
    this.setMsg("fst", "Lendo código PoB…");
    try {
      const xml = await Parser.decompressPoB(text);
      const old = Store.getChar();
      const c = Parser.analyzeXml(xml, old);
      this.sel = null;
      Store.change(rec => {
        rec.char = c;
        if (rec.profile.name === "Novo Exilado" || !rec.profile.name) {
          rec.profile.name = c.classe ? `${c.classe} Nv.${c.nivel}` : "Exilado";
        }
        rec.profile.league = c.liga || rec.profile.league || DEFAULT_LEAGUE;
        rec.hist = [...(rec.hist || []), { nivel: c.nivel, vida: c.vida, data: c.data }].slice(-20);
      });
      $("pob").value = "";
      this.setMsg("fst", "Ficha atualizada! Buscando imagens dos itens...", "ok");
      if (Store.ensurePoe2dbConfig().autoImages) {
        const res = await Poe2DB.fetchAllEquipped(false);
        this.render();
        this.setMsg("fst", `Ficha atualizada! Fotos carregadas: ${res.found}/${res.total}.`, "ok");
      }
      this.show("");
    } catch (e) {
      this.setMsg("fst", e.message || "Erro ao ler código PoB.", "err");
    }
  },

  async handleJsonFile(file, msgId) {
    if (!file) return;
    try {
      const msg = Store.importJson(await file.text());
      this.setMsg(msgId, msg, "ok");
      this.show("");
    } catch (err) {
      this.setMsg(msgId, err.message || "Arquivo JSON inválido.", "err");
    }
  },

  appendAiMsg(role, text, links = []) {
    const log = $("ai-log");
    if (!log) return;
    const div = document.createElement("div");
    div.className = "ai-msg " + role;
    div.textContent = text;
    if (Array.isArray(links) && links.length) {
      const box = document.createElement("div");
      box.className = "ai-card-links";
      links.forEach(l => {
        const a = document.createElement("a");
        a.className = "ai-trade-btn";
        a.href = l.url; a.target = "_blank"; a.rel = "noopener";
        a.textContent = l.label;
        box.appendChild(a);
      });
      div.appendChild(box);
    }
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  },

  buildAiContext() {
    const c = Store.getChar();
    const prof = Store.getProfile();
    const camp = computeCampaignStats(Store.getQuests());
    const weak = Oracle.analyzeWeakSlots(c).slice(0, 3).map(w => ({ slot: w.slot, item: w.item?.n || "Vazio", issues: w.issues }));
    return {
      personagem: prof.name, liga: prof.league, classe: c.classe, nivel: c.nivel,
      vida: c.vida, escudo: c.escudo, evasao: c.evasao, armadura: c.armadura,
      resistencias_efetivas: {
        fogo: c.fogo !== null ? c.fogo + Number(prof.resPenalty || 0) : null,
        gelo: c.gelo !== null ? c.gelo + Number(prof.resPenalty || 0) : null,
        raio: c.raio !== null ? c.raio + Number(prof.resPenalty || 0) : null,
        caos: c.caos !== null ? c.caos + Number(prof.resPenalty || 0) : null
      },
      campanha_pct: camp.pct,
      buffs_pendentes: Store.getQuests().filter(q => !q.done).slice(0, 8).map(q => `Ato ${q.act}: ${q.name} (${q.eff})`),
      slots_fracos: weak,
      gemas: (c.gemas || []).map(g => g[0]).slice(0, 10)
    };
  },

  async askAi(prompt, preset = "char") {
    this.appendAiMsg("usr", prompt);
    const budgetKey = $("ai-budget")?.value || "budget";
    const slotReq = $("ai-slot")?.value || "auto";

    // Se o usuário colar um item do jogo/trade, compara na hora!
    if (preset === "auto" && Oracle.detectItemPaste(prompt)) {
      const cmp = Oracle.comparePastedItem(prompt);
      this.appendAiMsg("bot", cmp.text, cmp.links);
      return;
    }

    const enhanced = !$("ai-key-wrap").hidden;
    const key = (sessionStorage.getItem("exilio_gemini_key") || $("ai-key")?.value || "").trim();
    if (!enhanced || !key) {
      const reply = Oracle.advise(preset === "auto" ? (/trade|compr|barat|item|upgrade/.test(prompt.toLowerCase()) ? "trade" : /res|fogo|gelo|raio|caos/.test(prompt.toLowerCase()) ? "res" : /buff|ato|campanha|miss/.test(prompt.toLowerCase()) ? "buffs" : /gema|skill|suporte/.test(prompt.toLowerCase()) ? "gems" : "char") : preset, budgetKey, slotReq);
      this.appendAiMsg("bot", reply.text + (enhanced ? "\n\n(Dica: cole sua chave Gemini acima para ativar respostas avançadas com busca na web.)" : ""), reply.links);
      return;
    }

    this.appendAiMsg("bot", "Oráculo está consultando os arquivos e o mercado...");
    const waiting = $("ai-log").lastElementChild;
    const ctx = this.buildAiContext();
    const tradeRec = Oracle.recommendTrade(slotReq, budgetKey);
    const fullPrompt = `Você é o Oráculo, assistente especialista em Path of Exile 2 (1.0 Conquerors of Wraeclast) dentro do PWA Exílio Companion. Contexto do personagem: ${JSON.stringify(ctx)}. Orçamento selecionado: ${Oracle.BUDGETS[budgetKey]?.label}. Pedido do jogador: ${prompt}. Se envolver upgrade/trade, recomende exatamente quais mods buscar, itens únicos baratos (nomes em inglês + função) e como gastar pouco Exalted Orbs. Responda objetivo, estruturado e em PT-BR.`;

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
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || "Erro na API Gemini");
      let outText = "";
      const steps = data?.steps || [];
      for (let i = steps.length - 1; i >= 0; i--) {
        if (steps[i].type === "model_output") {
          outText = (steps[i].content || []).filter(p => p.type === "text").map(p => p.text).join("\n");
          break;
        }
      }
      if (!outText) outText = data?.output_text || "";
      waiting.textContent = outText || tradeRec.text;
      if (/trade|compr|upgrade|barat|item|res/i.test(prompt) || preset === "trade") {
        const box = document.createElement("div");
        box.className = "ai-card-links";
        tradeRec.links.forEach(l => {
          const a = document.createElement("a");
          a.className = "ai-trade-btn"; a.href = l.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = l.label;
          box.appendChild(a);
        });
        waiting.appendChild(box);
      }
    } catch (err) {
      const fb = Oracle.advise(preset === "auto" ? "char" : preset, budgetKey, slotReq);
      waiting.textContent = fb.text + `\n\n[Fallback local: ${err.message}]`;
    }
  },

  openOracleWith(preset = "char") {
    const modal = $("ai-modal");
    modal.hidden = false;
    $("nav").hidden = true;
    if ($("nav-fab")) $("nav-fab").setAttribute("aria-expanded", "false");
    const labels = { char:"Faça um diagnóstico completo do char", trade:"Busque upgrades bons e baratos no trade", res:"Como fechar minhas resistências?", buffs:"Quais buffs de campanha ainda faltam?", gems:"Analise minhas gemas" };
    this.askAi(labels[preset] || "Analisar build", preset);
  },

  bindEvents() {
    window.addEventListener("beforeinstallprompt", e => {
      e.preventDefault(); this.deferredPrompt = e; $("btn-install").hidden = false;
    });
    $("btn-install").onclick = async () => {
      if (!this.deferredPrompt) return;
      this.deferredPrompt.prompt();
      const res = await this.deferredPrompt.userChoice;
      this.deferredPrompt = null; $("btn-install").hidden = true;
      this.setMsg("inst-msg", res && res.outcome === "accepted" ? "App instalado!" : "Instalação cancelada.", "ok");
    };

    // Oráculo
    $("ai-fab").onclick = () => {
      const modal = $("ai-modal");
      const opening = modal.hidden;
      modal.hidden = !opening;
      if (opening) { $("nav").hidden = true; if ($("nav-fab")) $("nav-fab").setAttribute("aria-expanded", "false"); }
      if (opening && !$("ai-log").childElementCount) {
        const init = Oracle.advise("char", $("ai-budget")?.value || "budget", "auto");
        this.appendAiMsg("bot", init.text, init.links);
      }
    };
    $("ai-close-btn").onclick = () => { $("ai-modal").hidden = true; };
    $("ai-mode-btn").onclick = () => {
      const wrap = $("ai-key-wrap");
      const open = wrap.hidden;
      wrap.hidden = !open;
      $("ai-mode-btn").textContent = open ? "Modo local" : "Gemini IA";
      $("ai-mode-lbl").textContent = open ? "Gemini Helium + Busca Web" : "Motor especialista local";
      if (open) $("ai-key").value = sessionStorage.getItem("exilio_gemini_key") || "";
    };
    $("ai-key-save").onclick = () => {
      const k = $("ai-key").value.trim();
      if (k) sessionStorage.setItem("exilio_gemini_key", k);
      else sessionStorage.removeItem("exilio_gemini_key");
      this.appendAiMsg("bot", k ? "Chave Gemini salva apenas nesta sessão. Busca web ativada!" : "Chave limpa; voltando ao motor local.");
    };
    document.querySelectorAll("[data-ai-preset]").forEach(btn => {
      btn.onclick = () => {
        const p = btn.dataset.aiPreset;
        const labels = { char:"Diagnóstico completo da build", trade:"Encontre upgrades bons e baratos no trade", res:"Como fechar minhas resistências?", buffs:"Quais buffs de campanha faltam?", gems:"Analise a sinergia das minhas gemas" };
        this.askAi(labels[p] || "Analisar", p);
      };
    });
    const sendAi = () => {
      const inp = $("ai-input");
      const txt = inp.value.trim();
      if (!txt) return;
      inp.value = "";
      this.askAi(txt, "auto");
    };
    $("ai-send").onclick = sendAi;
    $("ai-input").onkeydown = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendAi(); } };

    // Idioma e menus globais
    $("flag-btn").onclick = () => { Store.state.lang = (Store.state.lang || "pt") === "pt" ? "en" : "pt"; Store.saveLocal(); this.render(); if (this.view) this.show(this.view); };
    $("lang-pt").onclick = () => { Store.state.lang = "pt"; Store.saveLocal(); this.render(); this.show(this.view); };
    $("lang-en").onclick = () => { Store.state.lang = "en"; Store.saveLocal(); this.render(); this.show(this.view); };
    $("cfg").onclick = e => { e.stopPropagation(); const pop = $("menu-pop"); const open = pop.hidden; pop.hidden = !open; $("cfg").setAttribute("aria-expanded", String(open)); };

    document.addEventListener("click", e => {
      if (!e.target.closest(".menu-wrap")) { $("menu-pop").hidden = true; $("cfg").setAttribute("aria-expanded", "false"); }
      if (!e.target.closest("#nav") && !e.target.closest("#nav-fab")) { $("nav").hidden = true; if ($("nav-fab")) $("nav-fab").setAttribute("aria-expanded", "false"); }

      const goHome = e.target.closest("[data-go-home]");
      if (goHome) { this.show(""); return; }
      const openView = e.target.closest("[data-open-view]");
      if (openView) {
        if (openView.dataset.openTab) this.sysTab = openView.dataset.openTab;
        if (openView.dataset.openCtab) this.charTab = openView.dataset.openCtab;
        this.show(openView.dataset.openView); return;
      }
      const jumpTab = e.target.closest("[data-jump-tab]");
      if (jumpTab) { this.showSysTab(jumpTab.dataset.jumpTab); return; }
      const askOr = e.target.closest("[data-ask-oracle]");
      if (askOr) { this.openOracleWith(askOr.dataset.askOracle); return; }
      const newProf = e.target.closest("[data-new-prof]");
      if (newProf) {
        const nm = prompt("Nome do novo personagem:");
        if (nm && nm.trim()) Store.addProfile(nm.trim());
        return;
      }
    });

    $("menu-pop").onclick = e => {
      const b = e.target.closest("[data-m]");
      if (!b) return;
      const m = b.dataset.m;
      if (m === "char") { this.charTab = "attrs"; this.show("char"); }
      else if (m === "campaign") { this.charTab = "campaign"; this.show("char"); }
      else if (m === "connections") { this.sysTab = "connections"; this.show("sys"); }
      else if (m === "account") { this.sysTab = "profile"; this.show("sys"); }
      else if (m === "options") { this.sysTab = "options"; this.show("sys"); }
      else if (m === "exit") { $("menu-pop").hidden = true; this.show(""); }
    };

    // Hero interativo (módulos, anéis de resistência, troca de perfil)
    $("hero").onclick = e => {
      if (e.target.closest("#btn-hero-cfg")) { this.showHeroCfg = !this.showHeroCfg; this.render(); return; }
      const hm = e.target.closest("[data-hmod]");
      if (hm) {
        const m = Store.ensureHeroModules();
        m[hm.dataset.hmod] = !m[hm.dataset.hmod];
        Store.saveLocal(); this.render(); return;
      }
      const rBtn = e.target.closest("[data-res]");
      if (rBtn) { this.selectedRes = this.selectedRes === rBtn.dataset.res ? null : rBtn.dataset.res; this.render(); return; }
      if (e.target.closest("[data-close-res]")) { this.selectedRes = null; this.render(); }
    };
    $("hero").onchange = e => {
      if (e.target.id === "hero-prof-sel") Store.switchProfile(e.target.value);
    };

    // Página Personagem (sub-abas, atos, buffs, penalidade e edição)
    $("p-char").onclick = e => {
      const ct = e.target.closest("[data-ctab]");
      if (ct) { this.charTab = ct.dataset.ctab; this.renderCharPage(); return; }
      const actBtn = e.target.closest("[data-select-act]");
      if (actBtn) { this.selectedAct = Number(actBtn.dataset.selectAct); this.renderCharPage(); return; }
      const qf = e.target.closest("[data-qfilter]");
      if (qf) { Store.state.questFilter = qf.dataset.qfilter; Store.saveLocal(); this.renderCharPage(); return; }
      const actAll = e.target.closest("[data-act-all]");
      if (actAll) {
        const aNum = Number(actAll.dataset.actAll), val = actAll.dataset.val === "1";
        Store.change(rec => { rec.quests = rec.quests.map(q => q.act === aNum ? Object.assign({}, q, { done: val }) : q); });
        return;
      }
      const pDelta = e.target.closest("[data-pen-delta]");
      if (pDelta) {
        const d = Number(pDelta.dataset.penDelta);
        Store.change(rec => { rec.profile.resPenalty = clamp((Number(rec.profile.resPenalty) || 0) + d, -100, 0); });
        return;
      }
      const pSet = e.target.closest("[data-pen-set]");
      if (pSet) {
        Store.change(rec => { rec.profile.resPenalty = clamp(Number(pSet.dataset.penSet), -100, 0); });
        return;
      }
      if (e.target.id === "cp-save") {
        const nm = $("cp-name").value.trim() || "Exilado";
        const lg = $("cp-league").value.trim() || DEFAULT_LEAGUE;
        const url = $("cp-url").value.trim();
        Store.change(rec => {
          rec.profile.name = nm;
          rec.profile.league = lg;
          rec.profile.ninjaUrl = url;
          rec.char.liga = lg;
        });
        this.setMsg("cp-msg", "Dados do personagem salvos!", "ok");
      }
    };
    $("p-char").onchange = e => {
      if (e.target.id === "char-prof-sel") { Store.switchProfile(e.target.value); return; }
      const qid = e.target.dataset?.qid;
      if (qid) {
        Store.change(rec => { rec.quests = rec.quests.map(q => q.id === qid ? Object.assign({}, q, { done: e.target.checked }) : q); });
        return;
      }
      const qopt = e.target.dataset?.qopt;
      if (qopt) {
        Store.change(rec => { rec.quests = rec.quests.map(q => q.id === qopt ? Object.assign({}, q, { selectedOption: e.target.value, done: true }) : q); });
      }
    };

    // Tabs de Opções & Preferências
    $("sys-tabs").onclick = e => { const b = e.target.closest("[data-stab]"); if (b) this.showSysTab(b.dataset.stab); };
    $("sw-gfx").onclick = () => { Store.state.lite = !Store.state.lite; Store.saveLocal(); this.render(); };
    $("sw-nav").onclick = () => { Store.state.showNav = Store.state.showNav === false; Store.saveLocal(); this.show(this.view); };
    $("sw-pt").onclick = () => { Store.state.translateItems = Store.state.translateItems === false; Store.saveLocal(); this.render(); };

    // Conexões & poe2db.net
    $("conn-list").onclick = e => {
      const sw = e.target.closest("[data-cid]");
      if (!sw) return;
      Store.state.connections = (Store.state.connections || []).map(c => c.id === sw.dataset.cid ? Object.assign({}, c, { enabled: !c.enabled }) : c);
      Store.saveLocal(); this.renderConnections();
    };
    $("sw-poe2db-img").onclick = () => {
      const cfg = Store.ensurePoe2dbConfig();
      cfg.autoImages = !cfg.autoImages;
      Store.saveLocal(); this.renderConnections();
    };
    const triggerFetchImgs = async () => {
      this.setMsg("poe2db-msg", "Buscando imagens no poe2db.tw / CDN...");
      const res = await Poe2DB.fetchAllEquipped(true);
      this.render();
      this.setMsg("poe2db-msg", res.total ? `Concluído: ${res.found}/${res.total} imagens carregadas (fallback SVG para as demais).` : "Importe uma build primeiro.", res.found ? "ok" : "warn");
    };
    $("btn-poe2db-fetch").onclick = triggerFetchImgs;
    $("btn-fetch-gear-imgs").onclick = async () => {
      const btn = $("btn-fetch-gear-imgs");
      btn.textContent = "⏳ Buscando..."; btn.disabled = true;
      await Poe2DB.fetchAllEquipped(true);
      this.render();
      btn.textContent = "🖼️ Fotos"; btn.disabled = false;
    };
    $("btn-poe2db-clear").onclick = () => {
      Store.ensurePoe2dbConfig().imgCache = {};
      Object.values(Store.getChar().itens || {}).forEach(it => { if (it) delete it.iconUrl; });
      (Store.getChar().joias || []).forEach(it => { if (it) delete it.iconUrl; });
      Store.saveLocal(); this.render();
      this.setMsg("poe2db-msg", "Cache de imagens limpo.", "ok");
    };
    $("btn-save-proxy").onclick = () => {
      Store.ensurePoe2dbConfig().proxy = ($("poe2db-proxy").value || "").trim();
      Store.saveLocal();
      this.setMsg("poe2db-msg", "Proxy CORS salvo.", "ok");
    };
    $("btn-add-db").onclick = () => {
      const name = prompt("Nome da nova DB (ex.: Maxroll, poe2db):");
      if (!name || !name.trim()) return;
      const url = (prompt("URL base (opcional):") || "").trim();
      Store.state.connections = [...(Store.state.connections || []), { id: "db_" + Date.now(), name: name.trim(), kind: "DB Personalizada", url, enabled: true, status: "Adicionada" }];
      Store.saveLocal(); this.renderConnections();
      this.setMsg("cst", `Fonte "${name.trim()}" adicionada.`, "ok");
    };
    $("btn-sync-all").onclick = async () => {
      const active = (Store.state.connections || []).filter(c => c.enabled).map(c => c.name);
      this.setMsg("cst", active.length ? `Sincronizando: ${active.join(", ")}...` : "Nenhuma fonte ativada.", active.length ? "" : "warn");
      if (Store.ensurePoe2dbConfig().autoImages && Store.getChar().hasData) {
        const res = await Poe2DB.fetchAllEquipped(false);
        this.render();
        this.setMsg("cst", `Fontes prontas (${active.join(", ")}) · Fotos: ${res.found}/${res.total}.`, "ok");
      } else if (active.length) {
        this.setMsg("cst", `Fontes ativas prontas: ${active.join(", ")}.`, "ok");
      }
    };

    $("led").onclick = () => { this.sysTab = "connections"; this.show("sys"); };
    $("nav-fab").onclick = e => {
      e.stopPropagation();
      const navEl = $("nav"), opening = navEl.hidden;
      navEl.hidden = !opening;
      $("nav-fab").setAttribute("aria-expanded", String(opening));
      if (opening) $("ai-modal").hidden = true;
    };
    $("nav").onclick = e => {
      const b = e.target.closest("[data-v]");
      if (b) { $("nav").hidden = true; $("nav-fab").setAttribute("aria-expanded", "false"); this.show(b.dataset.v); }
    };

    // Boneco & Slots
    $("sw").onclick = e => { const b = e.target.closest("[data-set]"); if (b) { this.set = +b.dataset.set; this.sel = null; this.render(); } };
    $("eq").onclick = e => {
      const b = e.target.closest("[data-k]");
      if (!b) return;
      this.sel = +b.dataset.k; this.render();
      $("eq").querySelector(`[data-k="${this.sel}"]`)?.focus();
    };

    // Upload JSON centralizado na aba Dados
    const dz = $("json-drop");
    dz.onclick = () => $("quick-json-file").click();
    dz.ondragover = e => { e.preventDefault(); dz.style.borderColor = "var(--gold)"; };
    dz.ondragleave = () => { dz.style.borderColor = ""; };
    dz.ondrop = e => { e.preventDefault(); dz.style.borderColor = ""; const f = e.dataTransfer?.files?.[0]; if (f) this.handleJsonFile(f, "bkp-msg"); };
    $("quick-json-file").onchange = e => { this.handleJsonFile(e.target.files?.[0], "bkp-msg").then(() => { e.target.value = ""; }); };

    // PoB & Recompensas ninja
    $("pob").oninput = e => { if (e.target.value.length > 200) this.readPoB(e.target.value); };
    $("btn-parse-pob").onclick = () => this.readPoB($("pob").value);
    $("btn-clear-pob").onclick = () => { $("pob").value = ""; this.setMsg("fst", ""); };
    $("btn-parse-ninja").onclick = () => {
      const txt = $("ninja-text").value;
      if (!txt.trim()) return this.setMsg("nst", "Cole o texto do poe.ninja primeiro.", "warn");
      const { updated, matched } = Parser.matchNinjaRewards(txt, Store.getQuests());
      Store.change(rec => { rec.quests = updated; });
      this.setMsg("nst", matched ? `${matched} recompensa(s) reconhecida(s) e marcada(s)!` : "Nenhuma recompensa reconhecida. Tente copiar o texto completo em PT ou EN.", matched ? "ok" : "warn");
    };

    // Atualização SW & Log de Atualizações
    $("btn-check-upd").onclick = async () => {
      this.setMsg("inst-msg", "Verificando nova versão...");
      if (!("serviceWorker" in navigator)) {
        this.logUpdateEvent("Service Worker indisponível.");
        return this.setMsg("inst-msg", "Service Worker indisponível.", "warn");
      }
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
          if (reg.waiting) {
            this.logUpdateEvent("Nova versão encontrada — atualizando...");
            reg.waiting.postMessage({ type: "SKIP_WAITING" });
            this.setMsg("inst-msg", "Nova versão encontrada! Atualizando...", "ok");
            setTimeout(() => window.location.reload(), 400);
            return;
          }
        }
        this.logUpdateEvent(`Verificado: já em ${APP_VERSION}.`);
        this.setMsg("inst-msg", `Você já está na versão mais recente (${APP_VERSION}).`, "ok");
      } catch {
        this.logUpdateEvent("Falha ao verificar (offline).");
        this.setMsg("inst-msg", "Não foi possível verificar (offline).", "warn");
      }
    };
    $("btn-force-upd").onclick = async () => {
      this.setMsg("inst-msg", "Limpando cache do app...");
      this.logUpdateEvent("Recarregamento limpo de cache solicitado.");
      try {
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(k => caches.delete(k)));
        }
        if ("serviceWorker" in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map(r => r.update()));
        }
      } catch {}
      setTimeout(() => window.location.reload(), 250);
    };
    $("btn-clear-upd-log").onclick = () => {
      localStorage.removeItem("exilio_upd_log");
      this.renderUpdateLog();
    };

    // Google Account & Drive
    $("btn-google-save-id").onclick = () => {
      const cid = ($("g-client-id").value || "").trim();
      localStorage.setItem("exilio_g_client_id", cid);
      this.setMsg("g-msg", cid ? "Client ID salvo localmente!" : "Client ID limpo.", cid ? "ok" : "warn");
    };
    $("btn-google-login").onclick = async () => {
      this.setMsg("g-msg", "Abrindo login Google...");
      try {
        const u = await GoogleSync.connect();
        this.renderGoogleCard();
        this.setMsg("g-msg", `Conectado como ${u.name}! Google Drive habilitado na aba Dados.`, "ok");
      } catch (err) {
        this.setMsg("g-msg", err.message || "Falha ao conectar com Google.", "err");
      }
    };
    $("btn-google-logout").onclick = () => {
      GoogleSync.disconnect();
      this.renderGoogleCard();
      this.setMsg("g-msg", "Conta Google desconectada.", "warn");
    };
    $("btn-drive-save").onclick = async () => {
      this.setMsg("drive-msg", "Enviando backup para o Google Drive...");
      try { await GoogleSync.saveBackup(); this.setMsg("drive-msg", "Backup salvo no Google Drive!", "ok"); }
      catch (err) { this.setMsg("drive-msg", err.message, "err"); }
    };
    $("btn-drive-load").onclick = async () => {
      this.setMsg("drive-msg", "Baixando backup do Google Drive...");
      try { const msg = await GoogleSync.loadBackup(); this.setMsg("drive-msg", msg, "ok"); }
      catch (err) { this.setMsg("drive-msg", err.message, "err"); }
    };

    // Histórico & Backup Local
    $("undo").onclick = () => { if (!Store.state.u.length) return; Store.state.r.push(copy(Store.state.profiles)); Store.state.profiles = Store.state.u.pop(); Store.saveLocal(); this.render(); };
    $("redo").onclick = () => { if (!Store.state.r.length) return; Store.state.u.push(copy(Store.state.profiles)); Store.state.profiles = Store.state.r.pop(); Store.saveLocal(); this.render(); };
    $("save").onclick = () => { Store.state.p = [{ n: new Date().toLocaleString("pt-BR"), profiles: copy(Store.state.profiles) }, ...(Store.state.p || [])].slice(0, 5); Store.saveLocal(); this.render(); };
    $("points").onclick = e => { const i = e.target.dataset.p; if (i != null && Store.state.p[i]?.profiles) { Store.state.profiles = copy(Store.state.p[i].profiles); Store.saveLocal(); this.render(); } };
    $("btn-export").onclick = () => { Store.exportJson(); this.setMsg("bkp-msg", "Backup JSON exportado.", "ok"); };
    $("btn-import").onclick = () => $("import-file").click();
    $("import-file").onchange = e => { this.handleJsonFile(e.target.files?.[0], "bkp-msg").then(() => { e.target.value = ""; }); };
  }
};

Store.load();
UI.bindEvents();
UI.render();
UI.show("");

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
