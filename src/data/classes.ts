import type { Lang } from "../types";

export type ExclusiveGearKind = "prospero" | "monk_runes" | null;

export interface ClassMeta {
  baseEn: string;
  basePt: string;
  ascEn: string;
  ascPt: string;
  iconKey: string;
  exclusive: ExclusiveGearKind;
  hasAscendancy: boolean;
}

interface ClassDef {
  baseEn: string;
  basePt: string;
  iconKey: string;
  exclusive: ExclusiveGearKind;
  aliases: string[];
  ascendancies: Array<{
    en: string;
    pt: string;
    aliases: string[];
    exclusive?: ExclusiveGearKind;
  }>;
}

const CLASS_DEFS: ClassDef[] = [
  {
    baseEn: "Shadow",
    basePt: "Sombra",
    iconKey: "class_shadow",
    exclusive: null,
    aliases: ["shadow", "sombra"],
    ascendancies: [
      { en: "Assassin", pt: "Assassino", aliases: ["assassin", "assassino", "assassina"], exclusive: "prospero" },
      { en: "Saboteur", pt: "Sabotador", aliases: ["saboteur", "sabotador"] },
      { en: "Trickster", pt: "Trapaceiro", aliases: ["trickster", "trapaceiro"] }
    ]
  },
  {
    baseEn: "Monk",
    basePt: "Monge",
    iconKey: "class_monk",
    exclusive: "monk_runes",
    aliases: ["monk", "monge"],
    ascendancies: [
      { en: "Invoker", pt: "Invocador", aliases: ["invoker", "invocador"], exclusive: "monk_runes" },
      { en: "Acolyte of Chayula", pt: "Acólito de Chayula", aliases: ["acolyte of chayula", "acolyte", "chayula", "acolito", "acólito"], exclusive: "monk_runes" }
    ]
  },
  {
    baseEn: "Ranger",
    basePt: "Patrulheira",
    iconKey: "class_ranger",
    exclusive: null,
    aliases: ["ranger", "patrulheira", "patrulheiro"],
    ascendancies: [
      { en: "Deadeye", pt: "Olho-Morto", aliases: ["deadeye", "olho-morto", "olho morto"] },
      { en: "Pathfinder", pt: "Desbravadora", aliases: ["pathfinder", "desbravadora", "desbravador"] }
    ]
  },
  {
    baseEn: "Witch",
    basePt: "Bruxa",
    iconKey: "class_witch",
    exclusive: null,
    aliases: ["witch", "bruxa"],
    ascendancies: [
      { en: "Infernalist", pt: "Infernalista", aliases: ["infernalist", "infernalista"] },
      { en: "Blood Mage", pt: "Maga de Sangue", aliases: ["blood mage", "maga de sangue", "mago de sangue"] },
      { en: "Lich", pt: "Lich", aliases: ["lich"] }
    ]
  },
  {
    baseEn: "Sorceress",
    basePt: "Feiticeira",
    iconKey: "class_sorceress",
    exclusive: null,
    aliases: ["sorceress", "feiticeira"],
    ascendancies: [
      { en: "Stormweaver", pt: "Tecelã da Tempestade", aliases: ["stormweaver", "tecela", "tecelã"] },
      { en: "Chronomancer", pt: "Cronomante", aliases: ["chronomancer", "cronomante"] }
    ]
  },
  {
    baseEn: "Warrior",
    basePt: "Guerreiro",
    iconKey: "class_warrior",
    exclusive: null,
    aliases: ["warrior", "guerreiro"],
    ascendancies: [
      { en: "Titan", pt: "Titã", aliases: ["titan", "tita", "titã"] },
      { en: "Warbringer", pt: "Portador da Guerra", aliases: ["warbringer", "portador da guerra"] },
      { en: "Smith of Kitava", pt: "Ferreiro de Kitava", aliases: ["smith of kitava", "kitava"] }
    ]
  },
  {
    baseEn: "Mercenary",
    basePt: "Mercenário",
    iconKey: "class_mercenary",
    exclusive: null,
    aliases: ["mercenary", "mercenario", "mercenário"],
    ascendancies: [
      { en: "Witchhunter", pt: "Caçador de Bruxas", aliases: ["witchhunter", "witch hunter", "cacador", "caçador"] },
      { en: "Gemling Legionnaire", pt: "Legionário de Gemas", aliases: ["gemling", "legionnaire", "legionario", "legionário"] },
      { en: "Tactician", pt: "Tático", aliases: ["tactician", "tatico", "tático"] }
    ]
  },
  {
    baseEn: "Huntress",
    basePt: "Caçadora",
    iconKey: "class_huntress",
    exclusive: null,
    aliases: ["huntress", "cacadora", "caçadora"],
    ascendancies: [
      { en: "Amazon", pt: "Amazona", aliases: ["amazon", "amazona"] },
      { en: "Ritualist", pt: "Ritualista", aliases: ["ritualist", "ritualista"] }
    ]
  },
  {
    baseEn: "Druid",
    basePt: "Druida",
    iconKey: "class_druid",
    exclusive: null,
    aliases: ["druid", "druida"],
    ascendancies: [
      { en: "Shaman", pt: "Xamã", aliases: ["shaman", "xama", "xamã"] },
      { en: "Oracle", pt: "Oráculo", aliases: ["oracle", "oraculo", "oráculo"] }
    ]
  }
];

function norm(s: string | undefined): string {
  return (s ?? "").trim().toLowerCase();
}

function matchesAny(value: string, aliases: string[]): boolean {
  if (!value) return false;
  return aliases.some(a => value === a || value.includes(a));
}

export function resolveClassMeta(classe?: string, baseClasse?: string): ClassMeta {
  const rawMain = norm(classe);
  const rawBase = norm(baseClasse);

  // 1. Procura ascendência primeiro em classe (e depois em baseClasse)
  for (const def of CLASS_DEFS) {
    for (const asc of def.ascendancies) {
      if (matchesAny(rawMain, asc.aliases) || matchesAny(rawBase, asc.aliases)) {
        return {
          baseEn: def.baseEn,
          basePt: def.basePt,
          ascEn: asc.en,
          ascPt: asc.pt,
          iconKey: asc.en === "Assassin" ? "class_assassin" : def.iconKey,
          exclusive: asc.exclusive ?? def.exclusive,
          hasAscendancy: true
        };
      }
    }
  }

  // 2. Procura classe base
  for (const def of CLASS_DEFS) {
    if (matchesAny(rawBase, def.aliases) || matchesAny(rawMain, def.aliases)) {
      return {
        baseEn: def.baseEn,
        basePt: def.basePt,
        ascEn: "",
        ascPt: "",
        iconKey: def.iconKey,
        exclusive: def.exclusive,
        hasAscendancy: false
      };
    }
  }

  // 3. Fallback preservando os nomes crus vindos do poe.ninja / GGG
  const cleanMain = (classe ?? "").trim();
  const cleanBase = (baseClasse ?? "").trim();
  const hasDistinct = Boolean(cleanBase && cleanMain && norm(cleanBase) !== norm(cleanMain));
  return {
    baseEn: hasDistinct ? cleanBase : cleanMain,
    basePt: hasDistinct ? cleanBase : cleanMain,
    ascEn: hasDistinct ? cleanMain : "",
    ascPt: hasDistinct ? cleanMain : "",
    iconKey: cleanMain || cleanBase ? "user" : "user",
    exclusive: null,
    hasAscendancy: hasDistinct
  };
}

export function formatClassLabel(meta: ClassMeta, lang: Lang): string {
  const base = lang === "en" ? meta.baseEn : meta.basePt;
  const asc = lang === "en" ? meta.ascEn : meta.ascPt;
  if (base && asc) return `${base} · ${asc}`;
  return asc || base || "";
}
