export type Lang = "pt" | "en";
export type Rarity = "UNIQUE" | "RARE" | "MAGIC" | "NORMAL";
export type ViewId = "" | "char" | "gems" | "tree" | "buy" | "sys";
export type CharTabId = "attrs" | "campaign";
export type SysTabId = "options" | "agent" | "connections" | "account";
export type QuestFilter = "all" | "pending" | "choices";
export type BudgetTier = "budget" | "mid" | "endgame";
export type OrioPersona = "direct" | "detailed" | "economist";
export type GoalPreset = "balanced" | "league_start" | "zoom_mapper" | "boss_killer" | "hc_tank";
export type DataSourceId = "ninja" | "ggg";
export type CurrencyId = "exalted" | "divine" | "chaos" | "regal" | "alchemy" | "vaal";

export interface EconomyRates {
  divineToEx: number;
  chaosToEx: number;
  regalToEx: number;
  alchemyToEx: number;
  vaalToEx: number;
  source: "default" | "poe.ninja" | "manual";
  updatedAt: number;
}

export type GearOverlayPos = "right" | "left" | "top" | "bottom";
export type GearOverlayDir = "column" | "row";

export interface GearOverlayConfig {
  pos: GearOverlayPos;
  dir: GearOverlayDir;
  res: boolean;
  life: boolean;
  attr: boolean;
  speed: boolean;
  dmg: boolean;
}

export interface SourceAuthConfig {
  allowGggSync: boolean;
  allowNinjaSync: boolean;
}

export type AiProviderId = "gemini" | "openai" | "groq" | "openrouter" | "deepseek" | "anthropic" | "proxy";

export interface OrioConfig {
  defaultMode: "local" | "gemini";
  provider: AiProviderId;
  providerModels: Partial<Record<AiProviderId, string>>;
  proxyUrl: string;
  fallbackEnabled: boolean;
  persistKey: boolean;
  persona: OrioPersona;
  goalPreset: GoalPreset;
  farmRateExPerHour: number;
  defaultBudget: BudgetTier;
  autoAlertRes: boolean;
  autoSuggestGems: boolean;
  autoSuggestJewels: boolean;
  showConversions: boolean;
}

export interface ItemData {
  r: Rarity;
  n: string;
  b: string;
  m: string[];
  iconUrl?: string;
}

export interface GemDetail {
  name: string;
  level: number | null;
  quality: number | null;
  enabled: boolean;
  isSupport: boolean;
  dps: number | null;
  avgDmg: number | null;
  castSpeed: number | null;
  critChance: number | null;
  spirit: number | null;
  iconUrl?: string;
}

export interface SkillGroup {
  id: string;
  slot: string;
  enabled: boolean;
  active: GemDetail;
  supports: GemDetail[];
  dps: number | null;
  avgDmg: number | null;
  castSpeed: number | null;
  critChance: number | null;
}

export interface TreeInfo {
  totalNodes: number | null;
  nodeIds?: string[];
  weaponSet1Pts: number | null;
  weaponSet2Pts: number | null;
  ascPoints: number | null;
  keystones: string[];
  notables: string[];
  masteries: number | null;
  jewelSockets: number | null;
  url: string;
  source: DataSourceId | "";
}

export interface PurchaseHint {
  icon: string;
  text: string;
  priority: "high" | "normal";
  slot: string;
}

export interface AscNode {
  id: string;
  icon: string;
  name: string;
  effects: string[];
}

export interface HistoryEntry {
  nivel: number | null;
  vida: number | null;
  dps?: number | null;
  source?: DataSourceId | "";
  data: string;
}

export interface QuestOption {
  id: string;
  label: string;
  en: string;
}

export type QuestCategory = "res" | "spirit" | "points" | "life" | "mana" | "charm" | "choice" | "attr";

export interface QuestRewardDef {
  id: string;
  act: number;
  cat: QuestCategory;
  resKey?: "fogo" | "gelo" | "raio" | "all";
  val?: number;
  choice?: boolean;
  name: string;
  nameEn: string;
  loc: string;
  eff: string;
  options?: QuestOption[];
}

export interface QuestRewardState extends QuestRewardDef {
  done: boolean;
  selectedOption: string | null;
  autoDetected?: boolean;
}

export interface CharacterStats {
  nivel: number | null;
  classe: string;
  baseClasse?: string;
  ascPoints: number | null;
  liga: string;
  source: DataSourceId | "";
  fullDps: number | null;
  avgDmg?: number | null;
  vida: number | null;
  mana: number | null;
  escudo: number | null;
  evasao: number | null;
  armadura: number | null;
  vidaRegen?: number | null;
  manaRegen?: number | null;
  esRegen?: number | null;
  esRecharge?: number | null;
  evadeChance?: number | null;
  physMit?: number | null;
  accuracy?: number | null;
  forca: number | null;
  destreza: number | null;
  intel: number | null;
  espirito: number | null;
  fogo: number | null;
  gelo: number | null;
  raio: number | null;
  caos: number | null;
  fogoOverCap?: number | null;
  geloOverCap?: number | null;
  raioOverCap?: number | null;
  caosOverCap?: number | null;
  resIncludesPenalty?: boolean;
  passivas: number | null;
  itens: Record<string, ItemData>;
  joias: ItemData[];
  gemas: string[][];
  skills: SkillGroup[];
  tree: TreeInfo;
  compras: PurchaseHint[];
  data: string;
  quando: number;
  notas: string;
  hasData: boolean;
}

export interface CharacterProfile {
  name: string;
  account: string;
  ninjaUrl: string;
  gggUrl: string;
  league: string;
  resPenalty: number;
}

export interface ProfileRecord {
  id: string;
  profile: CharacterProfile;
  char: CharacterStats;
  asc: AscNode[];
  quests: QuestRewardState[];
  hist: HistoryEntry[];
}

export interface GggApiConfig {
  realm: "poe2";
  clientId: string;
  accountName: string;
  characterName: string;
  league: string;
  proxyUrl: string;
}

export interface HeroModules {
  defenses: boolean;
  resists: boolean;
  attrs: boolean;
  campaign: boolean;
}

export interface GoogleUser {
  name: string;
  email: string;
  picture: string;
}

export interface AppState {
  version: number;
  profiles: ProfileRecord[];
  activeProfileId: string;
  lite: boolean;
  lang: Lang;
  questFilter: QuestFilter;
  showNav: boolean;
  translateItems: boolean;
  heroModules: HeroModules;
  gearOverlay: GearOverlayConfig;
  sourceAuth: SourceAuthConfig;
  orio: OrioConfig;
  economy: EconomyRates;
  ggg: GggApiConfig;
  googleUser: GoogleUser | null;
  updatedAt: number;
}

export interface ActionLink {
  label: string;
  url: string;
}

export interface OrioDownload {
  filename: string;
  content: string;
  label: string;
}

export interface OrioReply {
  text: string;
  links?: ActionLink[];
  downloadFile?: OrioDownload;
  tag?: "audit" | "trade" | "upgrades" | "chat" | "res" | "buffs" | "gems" | "jewels" | "economy" | "compare" | "filter" | "knowledge" | "gemini";
  verdict?: "up" | "even" | "down";
}

export interface OrioMessage {
  role: "user" | "orio";
  text: string;
  links?: ActionLink[];
  downloadFile?: OrioDownload;
  verdict?: "up" | "even" | "down";
  at: number;
}

export interface CampaignActSummary {
  act: number;
  done: number;
  total: number;
  pct: number;
  items: QuestRewardState[];
}

export interface CampaignSummary {
  totalDone: number;
  total: number;
  pct: number;
  byAct: Record<number, CampaignActSummary>;
  spirit: number;
  points: number;
  lifeFlat: number;
  lifePct: number;
  manaPct: number;
  fire: number;
  cold: number;
  light: number;
  charmSlot: number;
  str: number;
  dex: number;
  intel: number;
}
