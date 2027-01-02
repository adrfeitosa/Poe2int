import type { Rarity } from "../types";

export const DEFAULT_LEAGUE = "Conquerors of Wraeclast";

export interface SlotLayout {
  labelPt: string;
  labelEn: string;
  icon: string;
  col: string;
  row: number;
  span: number;
}

// Arranjo clássico do boneco PoE2 (preservado exatamente)
export const SLOTS: Record<string, SlotLayout> = {
  "Weapon 1":    { labelPt: "Arma 1",          labelEn: "Weapon 1",    icon: "wp",    col: "1/3", row: 1,  span: 5 },
  "Helmet":      { labelPt: "Capacete",        labelEn: "Helmet",      icon: "helm",  col: "4/6", row: 1,  span: 3 },
  "Weapon 2":    { labelPt: "Arma 2",          labelEn: "Weapon 2",    icon: "wp",    col: "7/9", row: 1,  span: 5 },
  "Body Armour": { labelPt: "Peitoral",        labelEn: "Body Armour", icon: "body",  col: "4/6", row: 4,  span: 5 },
  "Ring 1":      { labelPt: "Anel 1",          labelEn: "Ring 1",      icon: "ring",  col: "3/4", row: 5,  span: 1 },
  "Amulet":      { labelPt: "Amuleto",         labelEn: "Amulet",      icon: "amu",   col: "6/7", row: 4,  span: 1 },
  "Ring 2":      { labelPt: "Anel 2",          labelEn: "Ring 2",      icon: "ring",  col: "6/7", row: 5,  span: 1 },
  "Gloves":      { labelPt: "Luvas",           labelEn: "Gloves",      icon: "glove", col: "2/4", row: 6,  span: 3 },
  "Belt":        { labelPt: "Cinto",           labelEn: "Belt",        icon: "belt",  col: "4/6", row: 9,  span: 1 },
  "Boots":       { labelPt: "Botas",           labelEn: "Boots",       icon: "boot",  col: "6/8", row: 6,  span: 3 },
  "Flask 1":     { labelPt: "Frasco de vida",  labelEn: "Life Flask",  icon: "flask", col: "2/3", row: 10, span: 2 },
  "Charm 1":     { labelPt: "Patuá 1",         labelEn: "Charm 1",     icon: "charm", col: "3/4", row: 10, span: 1 },
  "Charm 2":     { labelPt: "Patuá 2",         labelEn: "Charm 2",     icon: "charm", col: "4/6", row: 10, span: 1 },
  "Charm 3":     { labelPt: "Patuá 3",         labelEn: "Charm 3",     icon: "charm", col: "6/7", row: 10, span: 1 },
  "Flask 2":     { labelPt: "Frasco de mana",  labelEn: "Mana Flask",  icon: "flask", col: "7/8", row: 10, span: 2 }
};

export const RARITY_COLOR: Record<Rarity, string> = {
  UNIQUE: "#e0712c",
  RARE: "#d8c24a",
  MAGIC: "#5a7cff",
  NORMAL: "#9ea4b0"
};
