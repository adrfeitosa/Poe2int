import { autoDetectCampaignFromStats, calcPoE2ResPenalty, mergeCampaignDefaults } from "../data/campaign";
import { DEFAULT_LEAGUE } from "../data/slots";
import type {
  AppState,
  CharacterProfile,
  CharacterStats,
  GearOverlayConfig,
  OrioConfig,
  ProfileRecord,
  PurchaseHint,
  SourceAuthConfig
} from "../types";
import { DEFAULT_ECONOMY_RATES } from "./economy";
import { emptyTree, normalizeLegacyGems, parseGggCharacterJson, parseNinjaCharacterJson } from "./parser";

const STORAGE_KEY = "exilio_v41";
const LEGACY_KEYS = ["exilio_v4", "exilio_v38", "exilio_v34", "exilio_v33", "exilio"];

export const DEFAULT_ORIO_PROXY_URL = (
  (typeof import.meta !== "undefined" && (import.meta as { env?: Record<string, string> }).env?.VITE_ORIO_PROXY_URL) ||
  "https://exilio-orio-proxy.adrfeitosa93.workers.dev"
).trim();

export function defaultOrioConfig(): OrioConfig {
  return {
    defaultMode: "local",
    provider: "gemini",
    providerModels: {},
    proxyUrl: DEFAULT_ORIO_PROXY_URL,
    fallbackEnabled: true,
    persistKey: true,
    persona: "economist",
    goalPreset: "balanced",
    farmRateExPerHour: 35,
    defaultBudget: "budget",
    autoAlertRes: true,
    autoSuggestGems: true,
    autoSuggestJewels: true,
    showConversions: true
  };
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));
}

export function createEmptyChar(): CharacterStats {
  return {
    nivel: null, classe: "", liga: DEFAULT_LEAGUE, ascPoints: null, source: "", fullDps: null,
    vida: null, mana: null, escudo: null, evasao: null, armadura: null,
    forca: null, destreza: null, intel: null, espirito: null,
    fogo: null, gelo: null, raio: null, caos: null,
    passivas: null, itens: {}, joias: [], gemas: [], skills: [], tree: emptyTree(), compras: [],
    data: "", quando: 0, notas: "", hasData: false
  };
}

export function createEmptyProfile(name = "Exilado"): CharacterProfile {
  return { name, account: "", ninjaUrl: "", gggUrl: "", league: DEFAULT_LEAGUE, resPenalty: 0 };
}

export function createProfileRecord(name = "Exilado", partial: Partial<ProfileRecord> = {}): ProfileRecord {
  const baseChar = { ...createEmptyChar(), ...(partial.char ?? {}) };
  if (!baseChar.skills?.length && baseChar.gemas?.length) {
    baseChar.skills = normalizeLegacyGems(baseChar.gemas);
  }
  if (!baseChar.tree) baseChar.tree = emptyTree();
  return {
    id: `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    profile: { ...createEmptyProfile(name), ...(partial.profile ?? {}) },
    char: baseChar,
    asc: Array.isArray(partial.asc) ? partial.asc : [],
    quests: mergeCampaignDefaults(partial.quests),
    hist: Array.isArray(partial.hist) ? partial.hist : []
  };
}

export function defaultGearOverlay(): GearOverlayConfig {
  return { pos: "right", dir: "column", res: true, life: true, attr: false, speed: true, dmg: false };
}

export function defaultSourceAuth(): SourceAuthConfig {
  return { allowGggSync: true, allowNinjaSync: true };
}

function defaultState(): AppState {
  const starter = createProfileRecord("Novo Exilado");
  return {
    version: 47,
    profiles: [starter],
    activeProfileId: starter.id,
    lite: false,
    lang: "pt",
    questFilter: "all",
    showNav: true,
    translateItems: true,
    heroModules: { defenses: true, resists: true, attrs: true, campaign: true },
    gearOverlay: defaultGearOverlay(),
    sourceAuth: defaultSourceAuth(),
    orio: defaultOrioConfig(),
    economy: { ...DEFAULT_ECONOMY_RATES },
    ggg: {
      realm: "poe2",
      clientId: "",
      accountName: "",
      characterName: "",
      league: DEFAULT_LEAGUE,
      proxyUrl: ""
    },
    googleUser: null,
    updatedAt: 0
  };
}

type Listener = () => void;

class AppStore {
  state: AppState = defaultState();
  private listeners = new Set<Listener>();

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    for (const fn of this.listeners) fn();
  }

  private normalizePurchases(raw: unknown): PurchaseHint[] {
    if (!Array.isArray(raw)) return [];
    return raw.map(entry => {
      if (Array.isArray(entry)) {
        return {
          icon: String(entry[0] ?? "ring"),
          text: String(entry[1] ?? ""),
          priority: entry[2] === "high" ? "high" : "normal",
          slot: String(entry[3] ?? "Ring")
        };
      }
      if (entry && typeof entry === "object") {
        const obj = entry as Partial<PurchaseHint>;
        return {
          icon: obj.icon ?? "ring",
          text: obj.text ?? "",
          priority: obj.priority === "high" ? "high" : "normal",
          slot: obj.slot ?? "Ring"
        };
      }
      return { icon: "ring", text: String(entry), priority: "normal", slot: "Ring" };
    });
  }

  private normalizeProfiles(list: Partial<ProfileRecord>[]): ProfileRecord[] {
    if (!list.length) return [createProfileRecord("Novo Exilado")];
    return list.map(rec => {
      const char: CharacterStats = {
        ...createEmptyChar(),
        ...(rec.char ?? {}),
        itens: rec.char?.itens ?? {},
        joias: Array.isArray(rec.char?.joias) ? rec.char.joias : [],
        gemas: Array.isArray(rec.char?.gemas) ? rec.char.gemas : [],
        skills: Array.isArray(rec.char?.skills) && rec.char.skills.length
          ? rec.char.skills
          : normalizeLegacyGems(Array.isArray(rec.char?.gemas) ? rec.char.gemas : []),
        tree: { ...emptyTree(), ...(rec.char?.tree ?? {}) },
        compras: this.normalizePurchases(rec.char?.compras)
      };
      return {
        id: rec.id || `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        profile: { ...createEmptyProfile(rec.profile?.name || "Exilado"), ...(rec.profile ?? {}) },
        char,
        asc: Array.isArray(rec.asc) ? rec.asc : [],
        quests: mergeCampaignDefaults(rec.quests),
        hist: Array.isArray(rec.hist) ? rec.hist : []
      };
    });
  }

  load(): void {
    try {
      let rawStr: string | null = localStorage.getItem(STORAGE_KEY);
      if (!rawStr) {
        for (const k of LEGACY_KEYS) {
          const hit = localStorage.getItem(k);
          if (hit) { rawStr = hit; break; }
        }
      }
      if (!rawStr) return;
      const raw = JSON.parse(rawStr) as Record<string, unknown>;
      const base = defaultState();
      if (Array.isArray(raw.profiles) && raw.profiles.length) {
        this.state = {
          ...base,
          profiles: this.normalizeProfiles(raw.profiles as Partial<ProfileRecord>[]),
          activeProfileId: typeof raw.activeProfileId === "string" ? raw.activeProfileId : base.activeProfileId,
          lite: Boolean(raw.lite),
          lang: raw.lang === "en" ? "en" : "pt",
          questFilter: raw.questFilter === "pending" || raw.questFilter === "choices" ? raw.questFilter : "all",
          showNav: raw.showNav !== false,
          translateItems: raw.translateItems !== false,
          heroModules: { ...base.heroModules, ...((raw.heroModules as Partial<AppState["heroModules"]>) ?? {}) },
          gearOverlay: { ...base.gearOverlay, ...((raw.gearOverlay as Partial<AppState["gearOverlay"]>) ?? {}) },
          sourceAuth: { ...base.sourceAuth, ...((raw.sourceAuth as Partial<AppState["sourceAuth"]>) ?? {}) },
          orio: {
            ...base.orio,
            ...((raw.orio as Partial<AppState["orio"]>) ?? {}),
            providerModels: {
              ...((raw.orio as Partial<AppState["orio"]>)?.providerModels ?? {})
            },
            proxyUrl: ((raw.orio as Partial<AppState["orio"]>)?.proxyUrl ?? "").trim() || base.orio.proxyUrl
          },
          economy: { ...base.economy, ...((raw.economy as Partial<AppState["economy"]>) ?? {}) },
          ggg: { ...base.ggg, ...((raw.ggg as Partial<AppState["ggg"]>) ?? {}) },
          googleUser: (raw.googleUser as AppState["googleUser"]) ?? null,
          updatedAt: Number(raw.updatedAt ?? 0)
        };
      }
      if (!this.state.profiles.some(p => p.id === this.state.activeProfileId)) {
        this.state.activeProfileId = this.state.profiles[0].id;
      }
    } catch {
      this.state = defaultState();
    }
  }

  save(notify = false): void {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state)); } catch { /* ignore */ }
    if (notify) this.emit();
  }

  active(): ProfileRecord {
    const found = this.state.profiles.find(p => p.id === this.state.activeProfileId);
    if (found) return found;
    if (!this.state.profiles.length) this.state.profiles = [createProfileRecord("Novo Exilado")];
    this.state.activeProfileId = this.state.profiles[0].id;
    return this.state.profiles[0];
  }

  change(mutator: (rec: ProfileRecord) => void): void {
    mutator(this.active());
    this.state.updatedAt = Date.now();
    this.save(true);
  }

  setState(mutator: (s: AppState) => void): void {
    mutator(this.state);
    this.save(true);
  }

  addProfile(name: string): ProfileRecord {
    const rec = createProfileRecord(name.trim() || `Personagem ${this.state.profiles.length + 1}`);
    this.state.profiles.push(rec);
    this.state.activeProfileId = rec.id;
    this.save(true);
    return rec;
  }

  switchProfile(id: string): void {
    if (!this.state.profiles.some(p => p.id === id)) return;
    this.state.activeProfileId = id;
    this.save(true);
  }

  deleteProfile(id: string): boolean {
    if (this.state.profiles.length <= 1) return false;
    this.state.profiles = this.state.profiles.filter(p => p.id !== id);
    if (this.state.activeProfileId === id) this.state.activeProfileId = this.state.profiles[0].id;
    this.save(true);
    return true;
  }

  // Importação somente de payload poe.ninja ou API oficial da GGG
  applySourceJson(text: string, sourceHint: "ninja" | "ggg"): string {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    const pen = this.active().profile.resPenalty;
    const result = sourceHint === "ggg" || Array.isArray((parsed.character as Record<string, unknown> | undefined)?.equipment) || Array.isArray(parsed.equipment)
      ? parseGggCharacterJson(parsed, pen)
      : parseNinjaCharacterJson(parsed, pen);

    let autoAdded = 0;
    this.change(rec => {
      rec.profile.name = result.name;
      if (result.account) rec.profile.account = result.account;
      rec.profile.league = result.league;
      rec.profile.resPenalty = result.char.resIncludesPenalty ? 0 : calcPoE2ResPenalty(result.char.nivel);
      rec.char = result.char;
      if (result.asc.length) rec.asc = result.asc;
      const auto = autoDetectCampaignFromStats(result.char, rec.quests);
      rec.quests = auto.updated;
      autoAdded = auto.added;
      rec.hist = [...rec.hist, { nivel: result.char.nivel, vida: result.char.vida, dps: result.char.fullDps, source: result.char.source, data: result.char.data }].slice(-20);
    });
    const label = result.char.source === "ggg" ? "Path of Exile" : "poe.ninja";
    return autoAdded
      ? `"${result.name}" atualizado via ${label} (+${autoAdded} marcos de campanha detectados)!`
      : `"${result.name}" atualizado via ${label}!`;
  }

  // Serialização usada pelo Google Drive sync (opcional)
  serializeForCloud(): string {
    return JSON.stringify({ app: "Exílio", version: "4.7.0", data: this.state });
  }

  restoreFromCloud(text: string): string {
    const parsed = JSON.parse(text) as { data?: Partial<AppState> };
    if (!parsed.data || !Array.isArray(parsed.data.profiles) || !parsed.data.profiles.length) {
      throw new Error("Backup na nuvem inválido.");
    }
    const base = defaultState();
    this.state = {
      ...base,
      ...parsed.data,
      profiles: this.normalizeProfiles(parsed.data.profiles),
      orio: { ...base.orio, ...(parsed.data.orio ?? {}) },
      economy: { ...base.economy, ...(parsed.data.economy ?? {}) },
      ggg: { ...base.ggg, ...(parsed.data.ggg ?? {}) },
      heroModules: { ...base.heroModules, ...(parsed.data.heroModules ?? {}) },
      gearOverlay: { ...base.gearOverlay, ...(parsed.data.gearOverlay ?? {}) },
      sourceAuth: { ...base.sourceAuth, ...(parsed.data.sourceAuth ?? {}) }
    };
    if (!this.state.profiles.some(p => p.id === this.state.activeProfileId)) {
      this.state.activeProfileId = this.state.profiles[0].id;
    }
    this.save(true);
    return `Sincronizado (${this.state.profiles.length} perfil/perfis)!`;
  }

  clearAllLocal(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.state = defaultState();
    this.save(true);
  }
}

export const store = new AppStore();
