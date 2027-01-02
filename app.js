"use strict";

/* =========================================================================
   UTILITÁRIOS & ÍCONES VETORIAIS (100% OFFLINE / NUNCA QUEBRAM)
   ========================================================================= */
const $ = id => document.getElementById(id);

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

const esc = s => String(s ?? "–").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const copy = o => JSON.parse(JSON.stringify(o));
const clamp = (n, min, max) => Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));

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
  gear:"M30 20a10 10 0 1 0 .1 0M30 4V12M30 48V56M4 30H12M48 30H56M12 12 18 18M42 42 48 48M48 12 42 18M18 42 12 48"
};
const ART_SVGS = {
  wp: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="blade" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff4d6"/><stop offset="45%" stop-color="#c9cfd8"/><stop offset="100%" stop-color="#4e5666"/></linearGradient>
      <linearGradient id="hilt" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f0c86e"/><stop offset="100%" stop-color="#7c5318"/></linearGradient>
    </defs>
    <path d="M51 7c3 1 5 4 4 8L30 40l-7-7L47 8c1.5-1 3-1.4 4-1Z" fill="url(#blade)" stroke="#e6ecf5" stroke-width="1"/>
    <path d="M49 11 28 35" stroke="#fff9e6" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
    <path d="M16 33 31 48l-3 3-15-15Z" fill="url(#hilt)" stroke="#f6d88a" stroke-width="1"/>
    <path d="M21 43 11 53l-3-3 10-10Z" fill="#3b2616" stroke="#c89a45" stroke-width="1"/>
    <circle cx="9" cy="55" r="3.5" fill="url(#hilt)" stroke="#f6d88a" stroke-width="1"/>
  </svg>`,
  helm: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="hood" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#444c63"/><stop offset="55%" stop-color="#222736"/><stop offset="100%" stop-color="#11141d"/></linearGradient>
      <linearGradient id="trim" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f3cd75"/><stop offset="100%" stop-color="#8b6220"/></linearGradient>
    </defs>
    <path d="M32 6C17 6 12 20 12 36v18l11-6 9-20 9 20 11 6V36C52 20 47 6 32 6Z" fill="url(#hood)" stroke="url(#trim)" stroke-width="2" stroke-linejoin="round"/>
    <path d="M21 30c0-8 5-13 11-13s11 5 11 13v13l-11-6-11 6Z" fill="#090b10" stroke="url(#trim)" stroke-width="1.2"/>
    <path d="M32 10v7M25 14l3 4M39 14l-3 4" stroke="#f3cd75" stroke-width="1.2" stroke-linecap="round"/>
    <ellipse cx="27" cy="30" rx="2.2" ry="1.2" fill="#e2b65c" opacity=".85"/>
    <ellipse cx="37" cy="30" rx="2.2" ry="1.2" fill="#e2b65c" opacity=".85"/>
  </svg>`,
  body: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="arm" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#5a6073"/><stop offset="50%" stop-color="#2c303d"/><stop offset="100%" stop-color="#161821"/></linearGradient>
      <linearGradient id="leather" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8f5932"/><stop offset="100%" stop-color="#3c2211"/></linearGradient>
      <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f7d584"/><stop offset="100%" stop-color="#8a5f1b"/></linearGradient>
    </defs>
    <path d="M20 9 27 15h10l7-6 13 11-8 11v24H15V31L7 20Z" fill="url(#arm)" stroke="url(#gold)" stroke-width="2" stroke-linejoin="round"/>
    <path d="M21 15 14 27l7 5 5-11Z" fill="url(#leather)" stroke="url(#gold)" stroke-width="1"/>
    <path d="M43 15 50 27l-7 5-5-11Z" fill="url(#leather)" stroke="url(#gold)" stroke-width="1"/>
    <path d="M18 39h28v7H18Z" fill="url(#leather)" stroke="url(#gold)" stroke-width="1"/>
    <rect x="28" y="38" width="8" height="9" rx="1.5" fill="url(#gold)"/>
    <path d="M32 15v23M23 23h18M22 30h20" stroke="#9aa3b8" stroke-width="1.2" opacity=".6"/>
  </svg>`,
  glove: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="glv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6e472b"/><stop offset="60%" stop-color="#3c2414"/><stop offset="100%" stop-color="#1e120a"/></linearGradient>
      <linearGradient id="cuff" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f3cd75"/><stop offset="100%" stop-color="#8b6220"/></linearGradient>
    </defs>
    <path d="M20 55V37L10 25l6-5 6 7V11h6v15V8h7v18V10h6v17l6-7 6 5-9 15v15Z" fill="url(#glv)" stroke="url(#cuff)" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M20 43h24v6H20Z" fill="#29180d" stroke="url(#cuff)" stroke-width="1.2"/>
    <path d="M26 30h12" stroke="#f3cd75" stroke-width="1.2" opacity=".6"/>
  </svg>`,
  boot: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="bt" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7a4c2a"/><stop offset="65%" stop-color="#402615"/><stop offset="100%" stop-color="#1f1209"/></linearGradient>
      <linearGradient id="btg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f3cd75"/><stop offset="100%" stop-color="#8b6220"/></linearGradient>
    </defs>
    <path d="M18 10h19v27l15 8v9H18Z" fill="url(#bt)" stroke="url(#btg)" stroke-width="2" stroke-linejoin="round"/>
    <path d="M18 18h19v6H18Z" fill="#2a190d" stroke="url(#btg)" stroke-width="1.2"/>
    <path d="M18 47h34v7H18Z" fill="#17100b" stroke="url(#btg)" stroke-width="1"/>
    <path d="M22 29h12M22 35h12" stroke="#f3cd75" stroke-width="1.2" opacity=".55"/>
  </svg>`,
  belt: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="blt" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8a542f"/><stop offset="100%" stop-color="#331c0e"/></linearGradient>
      <linearGradient id="bkl" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe194"/><stop offset="100%" stop-color="#8a5e18"/></linearGradient>
    </defs>
    <rect x="4" y="25" width="56" height="14" rx="4" fill="url(#blt)" stroke="url(#bkl)" stroke-width="1.6"/>
    <rect x="23" y="20" width="18" height="24" rx="3" fill="#1b150e" stroke="url(#bkl)" stroke-width="2.5"/>
    <circle cx="32" cy="32" r="4" fill="url(#bkl)"/>
    <circle cx="13" cy="32" r="1.8" fill="#f3cd75" opacity=".7"/>
    <circle cx="51" cy="32" r="1.8" fill="#f3cd75" opacity=".7"/>
  </svg>`,
  amu: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="ch" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe296"/><stop offset="100%" stop-color="#8a5e18"/></linearGradient>
      <radialGradient id="gem" cx="40%" cy="35%" r="65%"><stop offset="0%" stop-color="#fff6c2"/><stop offset="50%" stop-color="#e2a832"/><stop offset="100%" stop-color="#6b3b09"/></radialGradient>
    </defs>
    <path d="M13 8Q32 42 51 8" fill="none" stroke="url(#ch)" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M32 27 44 41 32 55 20 41Z" fill="url(#gem)" stroke="#ffe5a3" stroke-width="2"/>
    <path d="M32 31 38 41 32 51 26 41Z" fill="#fff3c4" opacity=".3"/>
  </svg>`,
  ring: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe49e"/><stop offset="100%" stop-color="#875b17"/></linearGradient>
      <radialGradient id="rgem" cx="40%" cy="30%" r="70%"><stop offset="0%" stop-color="#b8f1ff"/><stop offset="55%" stop-color="#3c8ed6"/><stop offset="100%" stop-color="#13345e"/></radialGradient>
    </defs>
    <circle cx="32" cy="37" r="16" fill="none" stroke="url(#rg)" stroke-width="6.5"/>
    <circle cx="32" cy="37" r="16" fill="none" stroke="#fff0c4" stroke-width="1" opacity=".6"/>
    <path d="M24 19 32 9 40 19 32 26Z" fill="url(#rgem)" stroke="#ffe49e" stroke-width="1.8"/>
  </svg>`,
  flask: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="liq" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f5c95c"/><stop offset="100%" stop-color="#a84919"/></linearGradient>
      <linearGradient id="gls" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#d9e8ff" stop-opacity=".45"/><stop offset="100%" stop-color="#7c96bd" stop-opacity=".2"/></linearGradient>
    </defs>
    <path d="M25 8h14v12c11 8 11 22 7 31-3 5-8 7-14 7s-11-2-14-7c-4-9-4-23 7-31Z" fill="url(#gls)" stroke="#e2b65c" stroke-width="2"/>
    <path d="M16 36h32c1 6 0 11-3 15-3 4-7 6-13 6s-10-2-13-6c-3-4-4-9-3-15Z" fill="url(#liq)"/>
    <rect x="23" y="5" width="18" height="6" rx="2" fill="#8b5c28" stroke="#f0cd76" stroke-width="1.2"/>
    <path d="M21 30c-1 6-1 11 1 16" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".4"/>
  </svg>`,
  charm: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M32 6v10M20 16h24l-6 15 10 13-16 14-16-14 10-13Z" fill="#3a2c4f" stroke="#e2b65c" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="32" cy="40" r="6" fill="#c084fc" stroke="#f3e8ff" stroke-width="1.2"/>
  </svg>`,
  jewel: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M18 12h28l10 16-24 28L8 28Z" fill="#2d7a9c" stroke="#9be7ff" stroke-width="2" stroke-linejoin="round"/>
    <path d="M8 28h48M22 28l10 28 10-28" fill="none" stroke="#e0f7ff" stroke-width="1.3" opacity=".65"/>
  </svg>`,
  skillgem: `<svg viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="34" r="19" fill="#241c3c" stroke="#b99aff" stroke-width="2.5"/>
    <path d="m32 19 11 7v14l-11 7-11-7V26Z" fill="#815bd3" stroke="#e3d4ff" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M32 19v28M21 26l22 14M43 26 21 40" fill="none" stroke="#d7c2ff" stroke-width="1.2" opacity=".8"/>
    <path d="M49 8v8m-4-4h8M12 47v6m-3-3h6" fill="none" stroke="#ffe49e" stroke-width="2" stroke-linecap="round"/>
  </svg>`
};

const ic = n => ART_SVGS[n] || `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="${ICONS[n] || ICONS.star}"/></svg>`;

/* Manifest PWA dinâmico (100% embutido em Data URL) */
(function attachManifest(){
  try {
    const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#0a0c12"/><path d="M64 16 104 40 90 104 64 114 38 104 24 40Z" fill="#1b202d" stroke="#e2b65c" stroke-width="6"/><path d="M64 34 74 56 96 58 79 74 84 96 64 84 44 96 49 74 32 58 54 56Z" fill="#e2b65c"/></svg>`;
    const iconUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgIcon);
    const manifest = {
      name: "Exílio Companion",
      short_name: "Exílio",
      start_url: ".",
      display: "standalone",
      background_color: "#0a0c12",
      theme_color: "#0a0c12",
      icons: [{ src: iconUrl, sizes: "128x128", type: "image/svg+xml", purpose: "any maskable" }]
    };
    const link = document.createElement("link");
    link.rel = "manifest";
    link.href = "data:application/manifest+json;charset=utf-8," + encodeURIComponent(JSON.stringify(manifest));
    document.head.appendChild(link);
    const apple = document.createElement("link");
    apple.rel = "apple-touch-icon";
    apple.href = iconUrl;
    document.head.appendChild(apple);
  } catch {}
})();

/* =========================================================================
   IDIOMAS (PT-BR / EN)
   ========================================================================= */
const I18N = {
  pt: {
    flag:"🇧🇷", syncOk:"Sincronizado", syncNeed:"Atualizar",
    mSync:"Sincronizar", mProg:"Progresso", mInfo:"Informações", mSys:"Sistema",
    gear:"Equipamentos", jewels:"Joias", buy:"Trade", gems:"Gemas", tree:"Árvore",
    life:"Vida", evasion:"Evasão", readAt:"Lido em",
    emptyHint:"Toque em um espaço para ver o item.",
    noItem:"Nada equipado nesta leitura.",
    capOk:"Resistências elementais no cap (75%+).",
    capMiss:"Faltam elementais:",
    noBuy:"Nenhuma prioridade urgente.",
    openTrade:"Abrir trade oficial",
    openNinja:"Abrir o poe.ninja",
    filterGems:"Filtrar gema ou suporte...",
    noGems:"Aparecem após ler o código PoB ou JSON.",
    ascTitle:"Ascendência e passivas fundamentais",
    ascTag:"Ascendência",
    questTitle:"Recompensas de missão",
    tabChoices:"Escolhas", tabAll:"Tudo",
    progSummary:"Resumo",
    histTitle:"Histórico de leituras",
    level:"Nível", passives:"Passivas", skills:"Habilidades", items:"Itens", uniques:"Únicos",
    infoTitle:"Informações gerais",
    localSave:"Salvando offline neste aparelho"
  },
  en: {
    flag:"🇺🇸", syncOk:"Synced", syncNeed:"Update",
    mSync:"Sync", mProg:"Progress", mInfo:"Info", mSys:"System",
    gear:"Equipment", jewels:"Jewels", buy:"Trade", gems:"Gems", tree:"Tree",
    life:"Life", evasion:"Evasion", readAt:"Read at",
    emptyHint:"Tap a slot to inspect the item.",
    noItem:"Nothing equipped in this snapshot.",
    capOk:"Elemental resistances capped (75%+).",
    capMiss:"Missing elementals:",
    noBuy:"No urgent upgrade detected.",
    openTrade:"Open official trade",
    openNinja:"Open poe.ninja",
    filterGems:"Filter skill or support...",
    noGems:"Appears after importing a PoB code or JSON.",
    ascTitle:"Ascendancy and keystones",
    ascTag:"Ascendancy",
    questTitle:"Quest rewards",
    tabChoices:"Choices", tabAll:"All",
    progSummary:"Summary",
    histTitle:"Snapshot history",
    level:"Level", passives:"Passives", skills:"Skills", items:"Items", uniques:"Uniques",
    infoTitle:"General info",
    localSave:"Saved offline on this device"
  }
};
const t = k => (I18N[Store.state.lang || "pt"] || I18N.pt)[k] || k;

/* =========================================================================
   DADOS PADRÃO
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

const DEFAULT_PROFILE = {
  name: "DriiFeitosa",
  ninjaUrl: "https://poe.ninja/pt-br/poe2/profile/Fyer%20Feitosa-8820/conquerorsofwraeclast/character/DriiFeitosa",
  resPenalty: 0
};

const INI_CHAR = {
  nivel:74, classe:"Assassino", vida:1280, evasao:4375,
  fogo:76, gelo:75, raio:75, caos:9,
  data:"01/01/2027", notas:"", compras:[]
};

const DEFAULT_ASCENDANCY = [
  {
    id:"blade_prospero", icon:"star", name:"Lâmina de Prospero",
    effects:[
      "Desbloqueia: Contratos de Alma",
      "Chefes únicos largam Moedas de Prospero ao morrer",
      "Você pode equipar até duas Moedas de Prospero"
    ]
  },
  {
    id:"first_wound", icon:"wp", name:"Primeiro Ferimento",
    effects:["Concede habilidade: Espreitador de Sangue"]
  },
  {
    id:"dark_fortune", icon:"shield", name:"Sorte Sombria",
    effects:[
      "Regenera 3 de Trevas por segundo",
      "Vestígios de Trevas criados por você também concedem 5 de Manto das Sombras"
    ]
  }
];

const DEFAULT_QUEST_REWARDS = [
  { id:"a2_sun_relic", act:2, choice:true, done:true, loc:"Vale dos Titãs - Relíquias do Clã", name:"Relíquia do Clã do Sol", eff:"Duração do efeito de patuá +30% · +1 espaço de patuá" },
  { id:"a3_venom", act:3, choice:true, done:true, loc:"As Criptas Venenosas - Tônico Venenoso", name:"Tônico Venenoso do Véu", eff:"Resistência-limite a afecções elementais +30%" },
  { id:"a4_kaom", act:4, choice:true, done:true, loc:"Ilha Whakapanu - Lição Karui", name:"Lição de Kaom", eff:"Armadura, evasão e escudo de energia +30%" },
  { id:"a4_tawhoa", act:4, choice:false, done:true, loc:"Provação dos Ancestrais - Tatuagem de Tawhoa", name:"Tatuagem de Tawhoa da Eletricidade", eff:"+5% à resistência a dano elétrico" },
  { id:"a4_tasalio", act:4, choice:false, done:true, loc:"Provação dos Ancestrais - Tatuagem de Tasalio", name:"Tatuagem de Tasalio do Frio", eff:"+5% à resistência a dano de frio" },
  { id:"a4_ngamahu", act:4, choice:false, done:true, loc:"Provação dos Ancestrais - Tatuagem de Ngamahu", name:"Tatuagem de Ngamahu do Fogo", eff:"+5% à resistência a dano de fogo" },
  { id:"a4_justice", act:4, choice:true, done:true, loc:"Prisão Abandonada - Deusa da Justiça", name:"Deusa da Justiça", eff:"Mana recuperado de frascos +30%" }
];

/* =========================================================================
   PARSER PoB & RECONHECIMENTO DE TEXTO / JSON
   ========================================================================= */
const Parser = {
  decodeHtml(s) {
    return String(s || "")
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
      .replace(/&apos;/g, "'").replace(/&quot;/g, '"')
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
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
    const r = (lines[0] || "").replace(/^Rarity:\s*/i, "").toUpperCase();
    const k = lines.findIndex(s => /^Implicits:/i.test(s));
    return {
      r: RARITY_COLOR[r] ? r : "NORMAL",
      n: lines[1] || "Item",
      b: /^(Unique ID|Base Type)/i.test(lines[2] || "") ? "" : (lines[2] || ""),
      m: (k < 0 ? [] : lines.slice(k + 1)).filter(s => !s.startsWith("<")).map(s => s.replace(/\{[^}]*\}/g, "")).slice(0, 14)
    };
  },

  buildPurchases(c) {
    const out = [];
    const hasMod = (slot, re) => c.itens && c.itens[slot] && (c.itens[slot].m || []).some(s => re.test(s));
    if (c.itens && c.itens.Boots && !hasMod("Boots", /Movement Speed/i)) {
      out.push(["boot", "Botas com velocidade de movimento e vida", "high"]);
    }
    for (const [k, label] of [["fogo","fogo"],["gelo","gelo"],["raio","raio"]]) {
      if (Number.isFinite(c[k]) && c[k] < 75) out.push(["shield", `Resistência a ${label}: faltam ${75 - c[k]}%`, "high"]);
    }
    if (Number.isFinite(c.caos) && c.caos < 30) out.push(["ring", `Resistência a caos: ${c.caos}% (meta 30%+)`, "normal"]);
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

    const c = {
      nivel: level,
      classe: buildEl.getAttribute("ascendClassName") || buildEl.getAttribute("className") || "",
      vida: st("Life"), mana: st("Mana"), escudo: st("EnergyShield"),
      evasao: st("Evasion"), armadura: st("Armour"),
      forca: st("Str"), destreza: st("Dex"), intel: st("Int"), espirito: st("Spirit"),
      fogo: st("FireResist"), gelo: st("ColdResist"), raio: st("LightningResist"), caos: st("ChaosResist"),
      itens, joias, passivas, gemas,
      data: new Date().toLocaleString("pt-BR"), quando: Date.now(), notas: ""
    };
    c.compras = this.buildPurchases(c);
    if (oldChar && Number.isFinite(oldChar.nivel) && Number.isFinite(oldChar.vida)) {
      const dn = c.nivel - oldChar.nivel, dv = c.vida - oldChar.vida;
      c.notas = `Desde a última leitura: nível ${dn >= 0 ? "+" : ""}${dn}, vida ${dv >= 0 ? "+" : ""}${dv}.`;
    }
    return c;
  },

  matchNinjaRewards(text, rewards) {
    const low = String(text || "").toLowerCase();
    let matched = 0;
    const updated = rewards.map(q => {
      const hit = low.includes(q.name.toLowerCase());
      if (hit) matched++;
      return hit ? Object.assign({}, q, { done: true }) : q;
    });
    return { updated, matched };
  }
};

/* =========================================================================
   STORE (Estado, Undo/Redo, Persistência Local & Backup JSON flexível)
   ========================================================================= */
const Store = {
  KEY: "exilio_v34",
  state: {
    d: {
      profile: copy(DEFAULT_PROFILE),
      asc: copy(DEFAULT_ASCENDANCY),
      quests: copy(DEFAULT_QUEST_REWARDS),
      hist: []
    },
    u: [], r: [], p: [],
    lite: false, lang: "pt", questTab: "choices", showNav: true, railMode: "icons", translateItems: true,
    connections: [
      { id: "ninja", name: "poe.ninja", kind: "Perfil & Build", url: "", enabled: true, status: "Ativo" },
      { id: "pob", name: "PoB Code", kind: "Importador XML", url: "", enabled: true, status: "Pronto" },
      { id: "poe2db", name: "poe2db.net", kind: "Futura DB (Itens)", url: "https://poe2db.tw", enabled: false, status: "Desativado" },
      { id: "json", name: "Backup JSON", kind: "Local Offline", url: "", enabled: true, status: "Local" }
    ],
    t: 0
  },
  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.KEY) || localStorage.getItem("exilio_v33") || localStorage.getItem("exilio") || "null");
      if (raw && raw.d) {
        this.state = Object.assign(this.state, raw);
        if (!this.state.d.profile) this.state.d.profile = copy(DEFAULT_PROFILE);
        if (!Array.isArray(this.state.d.asc)) this.state.d.asc = copy(DEFAULT_ASCENDANCY);
        if (!Array.isArray(this.state.d.quests)) this.state.d.quests = copy(DEFAULT_QUEST_REWARDS);
      }
    } catch {}
  },
  saveLocal() {
    try { localStorage.setItem(this.KEY, JSON.stringify(this.state)); } catch {}
  },
  getChar() { return this.state.d.char || INI_CHAR; },
  getProfile() { return Object.assign({}, DEFAULT_PROFILE, this.state.d.profile || {}); },
  change(fn) {
    this.state.u = [...this.state.u, copy(this.state.d)].slice(-10);
    this.state.r = [];
    fn(this.state.d);
    this.state.t = Date.now();
    this.saveLocal();
    UI.render();
  },
  exportJson() {
    const blob = new Blob([JSON.stringify({ app:"Exílio Companion", version:"3.4.0", data:this.state }, null, 2)], { type:"application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `exilio-backup-${(this.getProfile().name || "exilio").toLowerCase().replace(/[^a-z0-9_-]/g,"_")}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  },
  importJson(text) {
    const parsed = JSON.parse(text);
    // 1) Formato nativo do Exílio Companion
    const inc = parsed && parsed.data && parsed.data.d ? parsed.data : (parsed && parsed.d ? parsed : null);
    if (inc && inc.d) {
      this.change(d => {
        Object.keys(d).forEach(k => delete d[k]);
        Object.assign(d, copy(inc.d));
        if (!d.profile) d.profile = copy(DEFAULT_PROFILE);
        if (!Array.isArray(d.asc)) d.asc = copy(DEFAULT_ASCENDANCY);
        if (!Array.isArray(d.quests)) d.quests = copy(DEFAULT_QUEST_REWARDS);
      });
      return "Backup do Exílio Companion carregado!";
    }
    // 2) Formato genérico de personagem (ex.: exportado do poe.ninja / script)
    if (parsed && (parsed.level || parsed.nivel || parsed.character || parsed.items || parsed.itens)) {
      const src = parsed.character || parsed;
      const old = this.getChar();
      const mapped = Object.assign({}, old, {
        nivel: Number(src.nivel ?? src.level ?? old.nivel),
        classe: src.classe ?? src.ascendancy ?? src.class ?? old.classe,
        vida: Number(src.vida ?? src.life ?? src.stats?.life ?? old.vida),
        evasao: Number(src.evasao ?? src.evasion ?? src.stats?.evasion ?? old.evasao),
        fogo: Number(src.fogo ?? src.fireRes ?? src.stats?.fireRes ?? old.fogo),
        gelo: Number(src.gelo ?? src.coldRes ?? src.stats?.coldRes ?? old.gelo),
        raio: Number(src.raio ?? src.lightningRes ?? src.stats?.lightningRes ?? old.raio),
        caos: Number(src.caos ?? src.chaosRes ?? src.stats?.chaosRes ?? old.caos),
        data: new Date().toLocaleString("pt-BR"),
        quando: Date.now()
      });
      if (parsed.itens || parsed.items) mapped.itens = copy(parsed.itens || parsed.items);
      if (Array.isArray(parsed.gemas || parsed.gems)) mapped.gemas = copy(parsed.gemas || parsed.gems);
      mapped.compras = Parser.buildPurchases(mapped);
      this.change(d => {
        if (src.name || src.nome) d.profile = Object.assign({}, this.getProfile(), { name: src.name || src.nome });
        d.char = mapped;
        d.hist = [...(d.hist || []), { nivel: mapped.nivel, vida: mapped.vida, data: mapped.data }].slice(-20);
      });
      return "JSON de personagem importado com sucesso!";
    }
    throw new Error("Formato de JSON não reconhecido.");
  }
};

/* =========================================================================
   UI
   ========================================================================= */
const UI = {
  view: "", set: 1, sel: null, list: [], gemFilter: "", deferredPrompt: null,

  tile(icon, val, label) {
    return `<div class="tile">${ic(icon)}<b>${esc(val)}</b><span>${esc(label)}</span></div>`;
  },

  slotBtn(item, icon, label, style = "") {
    const k = this.list.push([label, item]) - 1;
    const color = item && RARITY_COLOR[item.r] ? RARITY_COLOR[item.r] : "#888";
    const isPt = (Store.state.lang || "pt") === "pt" && Store.state.translateItems !== false;
    const itemName = item ? (isPt ? translatePtText(item.n) : item.n) : "";
    const imgHtml = item && item.iconUrl
      ? `<img src="${esc(item.iconUrl)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{innerHTML:ic('${icon}')}))">`
      : ic(icon);
    const badge = item ? `<span class="slot-lbl">${esc(itemName)}</span>` : "";
    return `<button type="button" class="slot ${item ? "on" : ""}" data-k="${k}" style="${style}${item ? `;--r:${color}` : ""}" aria-label="${esc(label + (item ? ": " + itemName : ""))}" aria-pressed="${this.sel === k}">${imgHtml}${badge}</button>`;
  },

  setMsg(id, txt, cls = "") {
    const el = $(id);
    if (!el) return;
    el.textContent = txt;
    el.className = "msg " + cls;
  },

  showSysTab(tab) {
    ["options","connections","data","profile"].forEach(k => {
      $("stab-" + k).hidden = k !== tab;
      const btn = $("sys-tabs").querySelector(`[data-stab="${k}"]`);
      if (btn) {
        btn.setAttribute("aria-pressed", String(k === tab));
        btn.setAttribute("aria-selected", String(k === tab));
      }
    });
    if (tab === "profile") {
      if ($("g-client-id")) $("g-client-id").value = localStorage.getItem("exilio_g_client_id") || "";
      const p = Store.getProfile();
      $("prof-name").value = p.name;
      $("prof-url").value = p.ninjaUrl;
      $("prof-pen").value = p.resPenalty;
    }
    if (tab === "connections") this.renderConnections();
  },

  show(v) {
    this.view = v;
    const isOpt = ["prog","info","sys"].includes(v);
    const navFab = $("nav-fab");
    const navEl = $("nav");
    const showNavBtn = Store.state.showNav !== false;
    if (navFab) {
      navFab.classList.toggle("collapsed", !showNavBtn);
      navFab.setAttribute("aria-expanded", "false");
    }
    navEl.hidden = true;
    document.body.classList.remove("with-rail", "with-rail-wide");
    $("cfg").setAttribute("aria-expanded", "false");
    $("menu-pop").hidden = true;

    const botMenu = [
      ["","wp",t("gear")],
      ["gems","jewel",t("gems")],
      ["tree","star",t("tree")],
      ["buy","shield",t("buy")]
    ];
    navEl.innerHTML = botMenu.map(([k, i, n]) =>
      `<button type="button" data-v="${k}" aria-pressed="${v === k}">${ic(i)}<span>${esc(n)}</span></button>`
    ).join("");

    $("home").hidden = isOpt || v === "tree";
    $("hero").hidden = v !== "";
    $("gear").hidden = v !== "";
    $("gems").hidden = v !== "gems";
    $("buy").hidden = v !== "buy";
    $("p-tree").hidden = v !== "tree";
    ["prog","info","sys"].forEach(k => $("p-" + k).hidden = v !== k);

    if (v === "sys") this.showSysTab(this.sysTab || "options");
    window.scrollTo(0, 0);
  },

  renderConnections() {
    const conns = Array.isArray(Store.state.connections) ? Store.state.connections : [];
    const hub = $("conn-hub");
    const list = $("conn-list");
    if (!hub || !list) return;
    hub.innerHTML = conns.map(c =>
      `<div class="hub-tile ${c.enabled ? "on" : ""}">` +
      `<div class="hub-top"><span class="hub-ico">${ic(c.id === "ninja" ? "sync" : c.id === "pob" ? "wp" : c.id === "json" ? "gear" : "star")}</span><span class="dot ${c.enabled ? "on" : ""}"></span></div>` +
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
        ? filtered.map(g => `<div class="gem"><div class="gem-ico">${ic("jewel")}</div><span><strong>${esc(g[0])}</strong><br><small class="mut">${g.slice(1).map(esc).join(" · ")}</small></span></div>`).join("")
        : `<p class="mut">${esc(t("noGems"))}</p>`);
    const nextEl = $("gem-search");
    if (nextEl) {
      nextEl.oninput = e => { this.gemFilter = e.target.value; this.renderGems(Store.getChar()); };
      if (focused) { nextEl.focus(); if (caret !== null) nextEl.setSelectionRange(caret, caret); }
    }
  },

  renderProgress(c, it) {
    const qArr = Object.values(it);
    const hist = Store.state.d.hist || [];
    const ascList = Store.state.d.asc || DEFAULT_ASCENDANCY;
    const quests = Store.state.d.quests || DEFAULT_QUEST_REWARDS;
    const tab = Store.state.questTab || "choices";
    const visible = tab === "choices" ? quests.filter(q => q.choice) : quests;
    const acts = [...new Set(visible.map(q => q.act))].sort((a, b) => a - b);
    const doneCount = quests.filter(q => q.done).length;

    const ascHtml = ascList.map(a =>
      `<div class="asc-card">` +
      `<div class="asc-ico">${ic(a.icon || "star")}</div>` +
      `<div class="asc-body"><div class="asc-head"><strong>${esc(a.name)}</strong><span class="badge">${esc(t("ascTag"))}</span></div>` +
      a.effects.map(ef => `<p class="asc-eff">${esc(ef)}</p>`).join("") +
      `</div></div>`
    ).join("");

    const actsHtml = acts.map(act => {
      const items = visible.filter(q => q.act === act);
      return `<div class="act-group"><h3>Ato ${act}</h3>` +
        items.map(q =>
          `<label class="q-row ${q.done ? "done" : ""}">` +
          `<input type="checkbox" data-qid="${esc(q.id)}" ${q.done ? "checked" : ""}>` +
          `<div class="q-info"><div class="q-sub">${esc(q.loc)}</div><div class="q-name">${esc(q.name)}</div><div class="q-eff">${esc(q.eff)}</div></div>` +
          `</label>`
        ).join("") + `</div>`;
    }).join("");

    $("p-prog").innerHTML =
      `<div class="subpage-head"><button type="button" class="btn-back" data-go-home aria-label="Voltar ao HUD">← HUD</button><h2>🏆 Progresso</h2></div>` +
      `<section><h2>${esc(t("progSummary"))}</h2>` +
      `<div class="tiles">${this.tile("flag", c.nivel, t("level"))}${this.tile("star", c.passivas, t("passives"))}${this.tile("jewel", c.gemas && c.gemas.length, t("skills"))}${this.tile("body", c.itens && qArr.length, t("items"))}${this.tile("amu", c.itens && qArr.filter(x => x.r === "UNIQUE").length, t("uniques"))}</div>` +
      `</section>` +
      `<section><h2>${esc(t("ascTitle"))}</h2>${ascHtml}</section>` +
      `<section><h2>${esc(t("questTitle"))} <span class="badge ${doneCount === quests.length ? "ok" : "warn"}">${doneCount}/${quests.length}</span>` +
      `<span class="seg"><button type="button" data-qtab="choices" aria-pressed="${tab === "choices"}">${esc(t("tabChoices"))}</button><button type="button" data-qtab="all" aria-pressed="${tab === "all"}">${esc(t("tabAll"))}</button></span></h2>` +
      actsHtml + `</section>` +
      `<section><h2>${esc(t("histTitle"))}</h2>` +
      (hist.slice().reverse().map(x => `<div class="gem">${esc(t("level"))} ${esc(x.nivel)} · ${esc(t("life").toLowerCase())} ${esc(x.vida)} · ${esc(x.data)}</div>`).join("") || `<p class="mut">—</p>`) +
      `</section>`;
    const prof = Store.getProfile();
    $("p-tree").innerHTML =
      `<section><h2>${esc(t("tree"))} & ${esc(t("ascTitle"))}</h2>` +
      `<div class="tiles">${this.tile("star", c.passivas ?? "–", t("passives"))}${this.tile("flag", c.nivel, t("level"))}</div>` +
      `<p class="mut" style="margin:10px 0 6px">Os nós detalhados da árvore vêm do código PoB ou do link do poe.ninja.</p>` +
      `<a href="${esc(prof.ninjaUrl || "#")}" target="_blank" rel="noopener">🌳 ${esc(t("openNinja"))}</a>` +
      `</section>` +
      `<section><h2>${esc(t("ascTitle"))}</h2>${ascHtml}</section>`;
  },

  render() {
    const c = Store.getChar();
    const prof = Store.getProfile();
    const it = c.itens || {};
    const pen = Number.isFinite(Number(prof.resPenalty)) ? Number(prof.resPenalty) : 0;
    this.list = [];

    document.body.className = Store.state.lite ? "lite" : "";
    $("flag-btn").textContent = t("flag");
    $("lang-pt").setAttribute("aria-pressed", String((Store.state.lang || "pt") === "pt"));
    $("lang-en").setAttribute("aria-pressed", String(Store.state.lang === "en"));
    if ($("sw-gfx")) $("sw-gfx").setAttribute("aria-checked", String(!Store.state.lite));
    if ($("sw-nav")) $("sw-nav").setAttribute("aria-checked", String(Store.state.showNav !== false));
    if ($("sw-pt")) $("sw-pt").setAttribute("aria-checked", String(Store.state.translateItems !== false));
    $("h-gear").textContent = t("gear");
    $("ninja-link").href = prof.ninjaUrl || "#";
    $("ninja-link").textContent = t("openNinja");
    $("sync").textContent = t("localSave");

    const h = c.quando ? Math.floor((Date.now() - c.quando) / 36e5) : null;
    const ok = h !== null && h < 24;
    $("led").className = ok ? "ok" : "";
    $("led").lastChild.textContent = ok ? t("syncOk") : t("syncNeed");
    $("led").title = `${t("readAt")}: ${c.data}`;

    const eff = v => (Number.isFinite(v) ? v + pen : null);
    const rings = [
      ["Fogo", eff(c.fogo), "#e2664a", 75],
      ["Gelo", eff(c.gelo), "#5aa9e6", 75],
      ["Raio", eff(c.raio), "#e8c14a", 75],
      ["Caos", eff(c.caos), "#b56ad8", 30]
    ];
    const lifePct = clamp((Number(c.vida || 0) / 2500) * 100, 15, 100);
    const evaPct = clamp((Number(c.evasao || 0) / 8000) * 100, 15, 100);
    $("hero").innerHTML =
      `<div class="hud-top"><b>${esc(prof.name)}</b><span class="hud-meta">${esc(c.classe || (Store.state.lang === "en" ? "Assassin" : "Assassino"))} · ${esc(t("level"))} ${esc(c.nivel)}</span></div>` +
      `<div class="hud-bars">` +
        `<div class="hbar life"><div class="hbar-lbl"><span>${esc(t("life"))}</span><b>${esc(c.vida)}</b></div><div class="hbar-track"><div class="hbar-fill" style="width:${lifePct}%"></div></div></div>` +
        `<div class="hbar eva"><div class="hbar-lbl"><span>${esc(t("evasion"))}</span><b>${esc(c.evasao)}</b></div><div class="hbar-track"><div class="hbar-fill" style="width:${evaPct}%"></div></div></div>` +
      `</div>` +
      `<div class="rings">${rings.map(([n, v, col, cap]) => {
        const pct = clamp(v !== null ? (v / cap) * 100 : 0, 0, 100);
        return `<div class="ring ${v !== null && v < cap ? "bad" : ""}" style="--c:${col};--v:${pct}">${v !== null ? esc(v) + "%" : "–"}<small>${n}</small></div>`;
      }).join("")}</div>` +
      (c.notas ? `<p class="mut" style="margin:8px 0 0;font-size:.82rem">${esc(c.notas)}</p>` : "");

    $("sw").innerHTML = [1, 2].map(n =>
      `<button type="button" data-set="${n}" aria-pressed="${this.set === n}">${n === 1 ? "I" : "II"}</button>`
    ).join("");
    $("eq").innerHTML =
      `<div class="doll">${Object.entries(SLOTS).map(([k, [n, i, col, row, span]]) => {
        const key = this.set === 2 && k.startsWith("Weapon") ? k + " Swap" : k;
        return this.slotBtn(it[key], i, n, `grid-column:${col};grid-row:${row}/span ${span}`);
      }).join("")}</div>` +
      `<h3>${esc(t("jewels"))}</h3><div class="jw">${(c.joias && c.joias.length ? c.joias : [null,null,null,null]).map(j => this.slotBtn(j, "jewel", t("jewels"))).join("")}</div>`;

    const s = this.list[this.sel];
    const isPt = (Store.state.lang || "pt") === "pt" && Store.state.translateItems !== false;
    $("det").innerHTML = s
      ? `<strong>${esc(s[0])}</strong><br>${s[1] ? `${esc(isPt ? translatePtText(s[1].n) : s[1].n)} ${s[1].b ? "· " + esc(isPt ? translatePtText(s[1].b) : s[1].b) : ""}<br><small class="mut">${(s[1].m || []).map(m => esc(isPt ? translatePtText(m) : m)).join("<br>")}</small>` : `<span class="mut">${esc(t("noItem"))}</span>`}`
      : `<small class="mut">${esc(t("emptyHint"))}</small>`;

    const miss = rings.filter(([n, v, , cap]) => n !== "Caos" && v !== null && v < cap);
    const buys = Array.isArray(c.compras) ? c.compras : [];
    $("buy").innerHTML =
      `<h2>${esc(t("buy"))}</h2>` +
      (miss.length
        ? `<div class="cap-box"><strong>${esc(t("capMiss"))}</strong> ${miss.map(([n, v, , cap]) => `${n} (${cap - v}%)`).join(" · ")}</div>`
        : `<div class="cap-box ok">${esc(t("capOk"))}</div>`) +
      (buys.length
        ? buys.map(x => { const [i, txt, p] = Array.isArray(x) ? x : ["ring", x, "normal"]; return `<div class="buy ${p === "high" ? "high" : ""}">${ic(i)}<span>${esc(txt)}</span></div>`; }).join("")
        : `<div class="buy ok">${ic("shield")}<span>${esc(t("noBuy"))}</span></div>`) +
      `<a href="https://www.pathofexile.com/trade2" target="_blank" rel="noopener">🛒 ${esc(t("openTrade"))}</a>`;

    this.renderGems(c);
    this.renderProgress(c, it);

    const resRows = [
      ["Fogo", c.fogo, eff(c.fogo), "#e2664a", 75],
      ["Gelo", c.gelo, eff(c.gelo), "#5aa9e6", 75],
      ["Raio", c.raio, eff(c.raio), "#e8c14a", 75],
      ["Caos", c.caos, eff(c.caos), "#b56ad8", 30]
    ];
    $("p-info").innerHTML =
      `<div class="subpage-head"><button type="button" class="btn-back" data-go-home aria-label="Voltar ao HUD">← HUD</button><h2>📊 Atributos</h2></div>` +
      `<section><h2>${esc(t("infoTitle"))}</h2><div class="tiles">` +
      [["user",c.classe||"Assassin","Classe"],["flag",c.nivel,t("level")],["heart",c.vida,t("life")],
       ["drop",c.mana,"Mana"],["shield",c.escudo,"Escudo"],["boot",c.evasao,t("evasion")],
       ["body",c.armadura,"Armadura"],["glove",c.forca,"Força"],["wp",c.destreza,"Destreza"],
       ["star",c.intel,"Inteligência"],["charm",c.espirito,"Espírito"]].map(a => this.tile(...a)).join("") +
      `</div></section>` +
      `<section><h2>Resistências <span class="badge">Penalidade: ${esc(pen)}%</span></h2>` +
      `<div class="res-grid">${resRows.map(([n, raw, finalVal, col, cap]) =>
        `<div class="res-card ${finalVal !== null && finalVal < cap ? "bad" : ""}" style="--c:${col}">` +
        `<b>${finalVal !== null ? esc(finalVal) + "%" : "–"}</b>` +
        `<small>${esc(n)} · Base ${raw !== null && raw !== undefined ? esc(raw) + "%" : "–"} · Meta ${cap}%</small>` +
        `</div>`
      ).join("")}</div>` +
      `<p class="opt-hint">Ajuste a penalidade na aba <button type="button" class="inline-link" data-open-view="sys" data-open-tab="profile">👤 Conta</button>.</p>` +
      `</section>`;

    $("undo").disabled = !Store.state.u.length;
    $("redo").disabled = !Store.state.r.length;
    $("points").innerHTML = (Store.state.p || []).map((p, i) =>
      `<div class="row" style="margin-top:6px"><span class="mut" style="flex:1">${esc(p.n)}</span><button type="button" data-p="${i}">Restaurar</button></div>`
    ).join("");
  },

  async readPoB(text) {
    if (!text || text.trim().length < 20) return this.setMsg("fst", "Cole um código PoB válido.", "warn");
    this.setMsg("fst", "Lendo código PoB…");
    try {
      const xml = await Parser.decompressPoB(text);
      const c = Parser.analyzeXml(xml, Store.state.d.char);
      this.sel = null;
      Store.change(d => {
        d.char = c;
        d.hist = [...(d.hist || []), { nivel: c.nivel, vida: c.vida, data: c.data }].slice(-20);
      });
      $("pob").value = "";
      this.setMsg("fst", "Ficha atualizada!", "ok");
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

  buildCharSummary() {
    const c = Store.getChar();
    const prof = Store.getProfile();
    const pen = Number(prof.resPenalty || 0);
    const f = (c.fogo ?? 0) + pen, g = (c.gelo ?? 0) + pen, r = (c.raio ?? 0) + pen, k = (c.caos ?? 0) + pen;
    const gems = (c.gemas || []).map(g => g[0]).slice(0, 8).join(", ");
    return { name: prof.name, classe: c.classe, nivel: c.nivel, vida: c.vida, evasao: c.evasao, f, g, r, k, gems };
  },

  localAiAdvice(preset = "char") {
    const s = this.buildCharSummary();
    const tips = [];
    if (s.f < 75) tips.push(`Fogo em ${s.f}% (faltam ${75 - s.f}% para o cap).`);
    if (s.g < 75) tips.push(`Gelo em ${s.g}% (faltam ${75 - s.g}% para o cap).`);
    if (s.r < 75) tips.push(`Raio em ${s.r}% (faltam ${75 - s.r}% para o cap).`);
    if (s.k < 30) tips.push(`Caos em ${s.k}% — priorize anel/cinto com Caos para sobreviver em mapas.`);
    if (!tips.length) tips.push("Resistências elementais fechadas! Foque em DPS, vida/escudo e velocidade de movimento.");
    if (preset === "gems") {
      return `Gemas detectadas: ${s.gems || "nenhuma importada ainda"}. Revise suportes de dano escalável e utilidade (mobilidade/exposição).`;
    }
    return `Diagnóstico de ${s.name} (Nv.${s.nivel} · Vida ${s.vida} · Evasão ${s.evasao}):\n• ` + tips.join("\n• ");
  },

  appendAiMsg(role, text) {
    const log = $("ai-log");
    if (!log) return;
    const div = document.createElement("div");
    div.className = "ai-msg " + role;
    div.textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  },

  async askAi(prompt, preset = "char") {
    this.appendAiMsg("usr", prompt);
    const enhanced = !$("ai-key-wrap").hidden;
    const key = (sessionStorage.getItem("exilio_gemini_key") || $("ai-key").value || "").trim();
    if (!enhanced || !key) {
      const reply = this.localAiAdvice(preset);
      this.appendAiMsg("bot", reply + (enhanced ? "\n\n(Dica: cole sua chave Gemini acima para respostas geradas na nuvem.)" : ""));
      return;
    }
    this.appendAiMsg("bot", "Gema está pensando...");
    const waiting = $("ai-log").lastElementChild;
    const s = this.buildCharSummary();
    const fullPrompt = `Você é a Gema, assistente especialista em Path of Exile 2 (extensão do Gemini) dentro do PWA Exílio Companion. Contexto do char: ${JSON.stringify(s)}. Pergunta: ${prompt}. Responda curto, direto e em PT-BR.`;
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(key)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: fullPrompt }] }] })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || "Erro na API Gemini");
      waiting.textContent = data?.candidates?.[0]?.content?.parts?.[0]?.text || this.localAiAdvice(preset);
    } catch (err) {
      waiting.textContent = this.localAiAdvice(preset) + `\n\n[Fallback local: ${err.message}]`;
    }
  },

  bindEvents() {
    window.addEventListener("beforeinstallprompt", e => {
      e.preventDefault();
      this.deferredPrompt = e;
      $("btn-install").hidden = false;
    });
    $("btn-install").onclick = async () => {
      if (!this.deferredPrompt) return;
      this.deferredPrompt.prompt();
      const res = await this.deferredPrompt.userChoice;
      this.deferredPrompt = null;
      $("btn-install").hidden = true;
      this.setMsg("inst-msg", res && res.outcome === "accepted" ? "App instalado!" : "Instalação cancelada.", "ok");
    };

    $("ai-fab").onclick = () => {
      const modal = $("ai-modal");
      const opening = modal.hidden;
      modal.hidden = !opening;
      if (opening) { $("nav").hidden = true; if ($("nav-fab")) $("nav-fab").setAttribute("aria-expanded", "false"); }
      if (opening && !$("ai-log").childElementCount) {
        this.appendAiMsg("bot", this.localAiAdvice("char"));
      }
    };
    $("ai-close-btn").onclick = () => { $("ai-modal").hidden = true; };
    $("ai-mode-btn").onclick = () => {
      const wrap = $("ai-key-wrap");
      const open = wrap.hidden;
      wrap.hidden = !open;
      $("ai-mode-btn").textContent = open ? "Modo local" : "Modo aprimorado";
      if (open) $("ai-key").value = sessionStorage.getItem("exilio_gemini_key") || "";
    };
    $("ai-key-save").onclick = () => {
      const k = $("ai-key").value.trim();
      if (k) sessionStorage.setItem("exilio_gemini_key", k);
      this.appendAiMsg("bot", k ? "Chave salva apenas nesta sessão do navegador." : "Chave limpa; usando análise local.");
    };
    document.querySelectorAll("[data-ai-preset]").forEach(btn => {
      btn.onclick = () => {
        const p = btn.dataset.aiPreset;
        const labels = { char: "Sugira melhorias para o meu char", res: "Como fechar minhas resistências?", gems: "Analise a sinergia das minhas gemas" };
        this.askAi(labels[p] || "Analisar build", p);
      };
    });
    const sendAi = () => {
      const inp = $("ai-input");
      const txt = inp.value.trim();
      if (!txt) return;
      inp.value = "";
      this.askAi(txt, "char");
    };
    $("ai-send").onclick = sendAi;
    $("ai-input").onkeydown = e => { if (e.key === "Enter") sendAi(); };

    $("flag-btn").onclick = () => {
      Store.state.lang = (Store.state.lang || "pt") === "pt" ? "en" : "pt";
      Store.saveLocal();
      this.render();
      if (this.view) this.show(this.view);
    };
    $("lang-pt").onclick = () => { Store.state.lang = "pt"; Store.saveLocal(); this.render(); this.show(this.view); };
    $("lang-en").onclick = () => { Store.state.lang = "en"; Store.saveLocal(); this.render(); this.show(this.view); };
    $("cfg").onclick = e => {
      e.stopPropagation();
      const pop = $("menu-pop");
      const open = pop.hidden;
      pop.hidden = !open;
      $("cfg").setAttribute("aria-expanded", String(open));
    };
    document.addEventListener("click", e => {
      if (!e.target.closest(".menu-wrap")) {
        $("menu-pop").hidden = true;
        $("cfg").setAttribute("aria-expanded", "false");
      }
      if (!e.target.closest("#nav") && !e.target.closest("#nav-fab")) {
        $("nav").hidden = true;
        if ($("nav-fab")) $("nav-fab").setAttribute("aria-expanded", "false");
      }
      const goHome = e.target.closest("[data-go-home]");
      if (goHome) { this.show(""); return; }
      const openView = e.target.closest("[data-open-view]");
      if (openView) {
        if (openView.dataset.openTab) this.sysTab = openView.dataset.openTab;
        this.show(openView.dataset.openView);
        return;
      }
      const jumpTab = e.target.closest("[data-jump-tab]");
      if (jumpTab) {
        this.sysTab = jumpTab.dataset.jumpTab;
        this.showSysTab(this.sysTab);
      }
    });
    $("menu-pop").onclick = e => {
      const b = e.target.closest("[data-m]");
      if (!b) return;
      const m = b.dataset.m;
      if (m === "profile") { this.sysTab = "profile"; this.show("sys"); }
      else if (m === "connections") { this.sysTab = "connections"; this.show("sys"); }
      else if (m === "options") { this.sysTab = "options"; this.show("sys"); }
      else if (m === "info") { this.show("info"); }
      else if (m === "prog") { this.show("prog"); }
      else if (m === "exit") {
        $("menu-pop").hidden = true;
        this.show("");
      }
    };
    $("sys-tabs").onclick = e => {
      const b = e.target.closest("[data-stab]");
      if (!b) return;
      this.sysTab = b.dataset.stab;
      this.showSysTab(this.sysTab);
    };
    $("sw-gfx").onclick = () => { Store.state.lite = !Store.state.lite; Store.saveLocal(); this.render(); };
    $("sw-nav").onclick = () => {
      Store.state.showNav = Store.state.showNav === false ? true : false;
      Store.saveLocal();
      this.show(this.view);
    };
    $("sw-pt").onclick = () => { Store.state.translateItems = Store.state.translateItems === false ? true : false; Store.saveLocal(); this.render(); };
    $("conn-list").onclick = e => {
      const sw = e.target.closest("[data-cid]");
      if (!sw) return;
      const id = sw.dataset.cid;
      Store.state.connections = (Store.state.connections || []).map(c => c.id === id ? Object.assign({}, c, { enabled: !c.enabled }) : c);
      Store.saveLocal();
      this.renderConnections();
    };
    $("btn-add-db").onclick = () => {
      const name = prompt("Nome da nova DB (ex.: Maxroll, poe2db):");
      if (!name || !name.trim()) return;
      const url = (prompt("URL base (opcional):") || "").trim();
      Store.state.connections = [
        ...(Store.state.connections || []),
        { id: "db_" + Date.now(), name: name.trim(), kind: "DB Personalizada", url, enabled: true, status: "Adicionada" }
      ];
      Store.saveLocal();
      this.renderConnections();
      this.setMsg("cst", `Fonte "${name.trim()}" adicionada.`, "ok");
    };
    $("btn-sync-all").onclick = () => {
      const active = (Store.state.connections || []).filter(c => c.enabled).map(c => c.name);
      this.setMsg("cst", active.length ? `Fontes ativas prontas: ${active.join(", ")}.` : "Nenhuma fonte ativada.", active.length ? "ok" : "warn");
    };
    $("led").onclick = () => { this.sysTab = "connections"; this.show("sys"); };
    $("nav-fab").onclick = e => {
      e.stopPropagation();
      const navEl = $("nav");
      const opening = navEl.hidden;
      navEl.hidden = !opening;
      $("nav-fab").setAttribute("aria-expanded", String(opening));
      if (opening && $("ai-modal")) $("ai-modal").hidden = true;
    };
    $("nav").onclick = e => {
      const b = e.target.closest("[data-v]");
      if (b) {
        $("nav").hidden = true;
        $("nav-fab").setAttribute("aria-expanded", "false");
        this.show(b.dataset.v);
      }
    };
    $("sw").onclick = e => { const b = e.target.closest("[data-set]"); if (b) { this.set = +b.dataset.set; this.sel = null; this.render(); } };
    $("eq").onclick = e => {
      const b = e.target.closest("[data-k]");
      if (!b) return;
      this.sel = +b.dataset.k;
      this.render();
      const target = $("eq").querySelector(`[data-k="${this.sel}"]`);
      if (target) target.focus();
    };
    $("p-prog").onclick = e => {
      const tb = e.target.closest("[data-qtab]");
      if (tb) {
        Store.state.questTab = tb.dataset.qtab;
        Store.saveLocal();
        this.renderProgress(Store.getChar(), Store.getChar().itens || {});
      }
    };
    $("p-prog").onchange = e => {
      const id = e.target && e.target.dataset && e.target.dataset.qid;
      if (!id) return;
      Store.change(d => {
        d.quests = (d.quests || DEFAULT_QUEST_REWARDS).map(q => q.id === id ? Object.assign({}, q, { done: e.target.checked }) : q);
      });
    };

    // Upload JSON centralizado na aba Dados / drag & drop
    const dz = $("json-drop");
    dz.onclick = () => $("quick-json-file").click();
    dz.ondragover = e => { e.preventDefault(); dz.style.borderColor = "var(--gold)"; };
    dz.ondragleave = () => { dz.style.borderColor = ""; };
    dz.ondrop = e => {
      e.preventDefault(); dz.style.borderColor = "";
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) this.handleJsonFile(f, "bkp-msg");
    };
    $("quick-json-file").onchange = e => {
      const f = e.target.files && e.target.files[0];
      this.handleJsonFile(f, "bkp-msg").then(() => { e.target.value = ""; });
    };

    $("pob").oninput = e => { if (e.target.value.length > 200) this.readPoB(e.target.value); };
    $("btn-parse-pob").onclick = () => this.readPoB($("pob").value);
    $("btn-clear-pob").onclick = () => { $("pob").value = ""; this.setMsg("fst", ""); };
    $("btn-parse-ninja").onclick = () => {
      const txt = $("ninja-text").value;
      if (!txt.trim()) return this.setMsg("nst", "Cole o texto do poe.ninja primeiro.", "warn");
      const { updated, matched } = Parser.matchNinjaRewards(txt, Store.state.d.quests || DEFAULT_QUEST_REWARDS);
      Store.change(d => { d.quests = updated; });
      this.setMsg("nst", matched ? `${matched} recompensa(s) reconhecida(s) e marcada(s)!` : "Nenhuma recompensa reconhecida no texto.", matched ? "ok" : "warn");
    };
    $("btn-check-upd").onclick = async () => {
      this.setMsg("inst-msg", "Verificando nova versão...", "");
      if (!("serviceWorker" in navigator)) {
        this.setMsg("inst-msg", "Service Worker indisponível neste navegador.", "warn");
        return;
      }
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
          if (reg.waiting) {
            reg.waiting.postMessage({ type: "SKIP_WAITING" });
            this.setMsg("inst-msg", "Nova versão encontrada! Atualizando...", "ok");
            setTimeout(() => window.location.reload(), 400);
            return;
          }
        }
        this.setMsg("inst-msg", "Você já está na versão mais recente (v3.17.0).", "ok");
      } catch {
        this.setMsg("inst-msg", "Não foi possível verificar agora (modo offline).", "warn");
      }
    };
    $("btn-google-login").onclick = () => {
      const cid = ($("g-client-id").value || "").trim();
      if (!cid) {
        this.setMsg("g-msg", "Informe um Client ID do Google Cloud para ativar o OAuth2.", "warn");
        this.setMsg("drive-msg", "Informe um Client ID do Google Cloud na aba Conta.", "warn");
        return;
      }
      localStorage.setItem("exilio_g_client_id", cid);
      this.setMsg("g-msg", "Client ID salvo localmente. Integração OAuth2 pronta para o próximo passo.", "ok");
      this.setMsg("drive-msg", "Client ID salvo localmente. Integração OAuth2 pronta para o próximo passo.", "ok");
    };
    $("save-profile").onclick = () => {
      const name = $("prof-name").value.trim() || DEFAULT_PROFILE.name;
      const ninjaUrl = $("prof-url").value.trim() || DEFAULT_PROFILE.ninjaUrl;
      const pen = parseInt($("prof-pen").value, 10);
      Store.change(d => { d.profile = { name, ninjaUrl, resPenalty: Number.isFinite(pen) ? clamp(pen, -100, 0) : 0 }; });
      this.setMsg("pst", "Perfil salvo!", "ok");
    };
    $("undo").onclick = () => { if (!Store.state.u.length) return; Store.state.r.push(copy(Store.state.d)); Store.state.d = Store.state.u.pop(); Store.saveLocal(); this.render(); };
    $("redo").onclick = () => { if (!Store.state.r.length) return; Store.state.u.push(copy(Store.state.d)); Store.state.d = Store.state.r.pop(); Store.saveLocal(); this.render(); };
    $("save").onclick = () => { Store.state.p = [{ n: new Date().toLocaleString("pt-BR"), d: copy(Store.state.d) }, ...(Store.state.p || [])].slice(0, 5); Store.saveLocal(); this.render(); };
    $("points").onclick = e => { const i = e.target.dataset.p; if (i != null && Store.state.p[i]) Store.change(d => Object.assign(d, copy(Store.state.p[i].d))); };
    $("btn-export").onclick = () => { Store.exportJson(); this.setMsg("bkp-msg", "Backup JSON exportado.", "ok"); };
    $("btn-import").onclick = () => $("import-file").click();
    $("import-file").onchange = e => {
      const f = e.target.files && e.target.files[0];
      this.handleJsonFile(f, "bkp-msg").then(() => { e.target.value = ""; });
    };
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
