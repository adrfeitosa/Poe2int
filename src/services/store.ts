import { mergeCampaignDefaults } from "../data/campaign";
import { DEFAULT_LEAGUE } from "../data/slots";
import type {
  AppState,
  CharacterProfile,
  CharacterStats,
  ItemData,
  ProfileRecord,
  PurchaseHint
} from "../types";
import { buildPurchases } from "./parser";

const STORAGE_KEY = "exilio_v4";
const LEGACY_KEYS = ["exilio_v38", "exilio_v34", "exilio_v33", "exilio"];

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));
}

export function createEmptyChar(): CharacterStats {
  return {
    nivel: null, classe: "", liga: DEFAULT_LEAGUE, ascPoints: null,
    vida: null, mana: null, escudo: null, evasao: null, armadura: null,
    forca: null, destreza: null, intel: null, espirito: null,
    fogo: null, gelo: null, raio: null, caos: null,
    passivas: null, itens: {}, joias: [], gemas: [], compras: [],
    data: "", quando: 0, notas: "", hasData: false
  };
}

export function createEmptyProfile(name = "Exilado"): CharacterProfile {
  return { name, ninjaUrl: "", league: DEFAULT_LEAGUE, resPenalty: 0 };
}

export function createProfileRecord(name = "Exilado", partial: Partial<ProfileRecord> = {}): ProfileRecord {
  return {
    id: `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    profile: { ...createEmptyProfile(name), ...(partial.profile ?? {}) },
    char: { ...createEmptyChar(), ...(partial.char ?? {}) },
    asc: Array.isArray(partial.asc) ? partial.asc : [],
    quests: mergeCampaignDefaults(partial.quests),
    hist: Array.isArray(partial.hist) ? partial.hist : []
  };
}

function defaultState(): AppState {
  const starter = createProfileRecord("Novo Exilado");
  return {
    version: 4,
    profiles: [starter],
    activeProfileId: starter.id,
    undo: [],
    redo: [],
    points: [],
    lite: false,
    lang: "pt",
    questFilter: "all",
    showNav: true,
    translateItems: true,
    heroModules: { defenses: true, resists: true, attrs: true, campaign: true },
    poe2db: { autoImages: true, proxy: "", imgCache: {} },
    googleUser: null,
    connections: [
      { id: "ninja", name: "poe.ninja", kind: "Perfil & Build", url: "https://poe.ninja/pt-br/poe2/", enabled: true, status: "Ativo" },
      { id: "pob", name: "PoB Code", kind: "Importador XML", url: "", enabled: true, status: "Pronto" },
      { id: "poe2db", name: "poe2db.net", kind: "Imagens & DB de Itens", url: "https://poe2db.tw/br/", enabled: true, status: "Ativo" },
      { id: "json", name: "Backup JSON", kind: "Local Offline", url: "", enabled: true, status: "Local" }
    ],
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

  private normalizeProfiles(list: Partial<ProfileRecord>[]): ProfileRecord[] {
    if (!list.length) return [createProfileRecord("Novo Exilado")];
    return list.map(rec => ({
      id: rec.id || `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      profile: { ...createEmptyProfile(rec.profile?.name || "Exilado"), ...(rec.profile ?? {}) },
      char: {
        ...createEmptyChar(),
        ...(rec.char ?? {}),
        itens: rec.char?.itens ?? {},
        joias: Array.isArray(rec.char?.joias) ? rec.char.joias : [],
        gemas: Array.isArray(rec.char?.gemas) ? rec.char.gemas : [],
        compras: this.normalizePurchases(rec.char?.compras)
      },
      asc: Array.isArray(rec.asc) ? rec.asc : [],
      quests: mergeCampaignDefaults(rec.quests),
      hist: Array.isArray(rec.hist) ? rec.hist : []
    }));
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
      if (Array.isArray(raw.profiles) && raw.profiles.length) {
        this.state = {
          ...defaultState(),
          ...(raw as Partial<AppState>),
          profiles: this.normalizeProfiles(raw.profiles as Partial<ProfileRecord>[]),
          undo: Array.isArray(raw.u) ? (raw.u as ProfileRecord[][]) : (Array.isArray(raw.undo) ? (raw.undo as ProfileRecord[][]) : []),
          redo: Array.isArray(raw.r) ? (raw.r as ProfileRecord[][]) : (Array.isArray(raw.redo) ? (raw.redo as ProfileRecord[][]) : []),
          points: Array.isArray(raw.p) ? (raw.p as AppState["points"]) : (Array.isArray(raw.points) ? (raw.points as AppState["points"]) : [])
        };
      } else if (raw.d && typeof raw.d === "object") {
        const d = raw.d as Record<string, unknown>;
        const oldChar = d.char && typeof d.char === "object"
          ? { ...createEmptyChar(), ...(d.char as Partial<CharacterStats>), hasData: true }
          : createEmptyChar();
        const legacyProfile = (d.profile as Partial<CharacterProfile>) ?? {};
        const rec = createProfileRecord(
          legacyProfile.name || "Exilado",
          {
            profile: { ...createEmptyProfile(legacyProfile.name || "Exilado"), ...legacyProfile },
            char: oldChar,
            asc: (d.asc as ProfileRecord["asc"]) ?? [],
            quests: (d.quests as ProfileRecord["quests"]) ?? [],
            hist: (d.hist as ProfileRecord["hist"]) ?? []
          }
        );
        this.state = {
          ...defaultState(),
          profiles: [rec],
          activeProfileId: rec.id,
          lite: Boolean(raw.lite),
          lang: raw.lang === "en" ? "en" : "pt",
          showNav: raw.showNav !== false,
          translateItems: raw.translateItems !== false
        };
      }
      if (!this.state.profiles.some(p => p.id === this.state.activeProfileId)) {
        this.state.activeProfileId = this.state.profiles[0].id;
      }
      if (!this.state.poe2db) this.state.poe2db = { autoImages: true, proxy: "", imgCache: {} };
      if (!this.state.poe2db.imgCache) this.state.poe2db.imgCache = {};
      if (!this.state.heroModules) this.state.heroModules = { defenses: true, resists: true, attrs: true, campaign: true };
    } catch {
      this.state = defaultState();
    }
  }

  save(notify = false): void {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state)); } catch { /* cota cheia */ }
    if (notify) this.emit();
  }

  active(): ProfileRecord {
    const found = this.state.profiles.find(p => p.id === this.state.activeProfileId);
    if (found) return found;
    if (!this.state.profiles.length) {
      this.state.profiles = [createProfileRecord("Novo Exilado")];
    }
    this.state.activeProfileId = this.state.profiles[0].id;
    return this.state.profiles[0];
  }

  change(mutator: (rec: ProfileRecord) => void): void {
    this.state.undo = [...this.state.undo, clone(this.state.profiles)].slice(-10);
    this.state.redo = [];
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
    if (this.state.activeProfileId === id) {
      this.state.activeProfileId = this.state.profiles[0].id;
    }
    this.save(true);
    return true;
  }

  undo(): boolean {
    if (!this.state.undo.length) return false;
    this.state.redo.push(clone(this.state.profiles));
    const prev = this.state.undo.pop();
    if (prev) this.state.profiles = prev;
    this.save(true);
    return true;
  }

  redo(): boolean {
    if (!this.state.redo.length) return false;
    this.state.undo.push(clone(this.state.profiles));
    const next = this.state.redo.pop();
    if (next) this.state.profiles = next;
    this.save(true);
    return true;
  }

  createPoint(): void {
    const point = { n: `${this.active().profile.name} · ${new Date().toLocaleString("pt-BR")}`, profiles: clone(this.state.profiles) };
    this.state.points = [point, ...this.state.points].slice(0, 6);
    this.save(true);
  }

  restorePoint(index: number): void {
    const pt = this.state.points[index];
    if (!pt?.profiles) return;
    this.state.undo = [...this.state.undo, clone(this.state.profiles)].slice(-10);
    this.state.profiles = this.normalizeProfiles(clone(pt.profiles));
    this.save(true);
  }

  exportJson(): void {
    const payload = JSON.stringify({ app: "Exílio", version: "4.0.0", data: this.state }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const nm = (this.active().profile.name || "exilio").toLowerCase().replace(/[^a-z0-9_-]/g, "_");
    a.download = `exilio-backup-${nm}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  importJson(text: string): string {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    const data = parsed.data as Record<string, unknown> | undefined;

    // 1) Backup nativo v4 / v3.18 multi-perfil
    if (data && Array.isArray(data.profiles) && data.profiles.length) {
      this.state.profiles = this.normalizeProfiles(clone(data.profiles as Partial<ProfileRecord>[]));
      this.state.activeProfileId = typeof data.activeProfileId === "string" ? data.activeProfileId : this.state.profiles[0].id;
      this.save(true);
      return `Backup carregado (${this.state.profiles.length} perfil/perfis)!`;
    }

    // 2) Backup legado v3.4
    const legacy = (data?.d ? data : parsed) as { d?: Record<string, unknown> };
    if (legacy.d) {
      const d = legacy.d;
      const oldChar = d.char ? { ...createEmptyChar(), ...(d.char as Partial<CharacterStats>), hasData: true } : createEmptyChar();
      const legacyProf = (d.profile as Partial<CharacterProfile>) ?? {};
      const rec = createProfileRecord(
        legacyProf.name || "Exilado",
        {
          profile: { ...createEmptyProfile(legacyProf.name || "Exilado"), ...legacyProf },
          char: oldChar,
          asc: (d.asc as ProfileRecord["asc"]) ?? [],
          quests: (d.quests as ProfileRecord["quests"]) ?? [],
          hist: (d.hist as ProfileRecord["hist"]) ?? []
        }
      );
      this.state.profiles.push(rec);
      this.state.activeProfileId = rec.id;
      this.save(true);
      return `Backup legado importado como "${rec.profile.name}"!`;
    }

    // 3) JSON genérico de personagem (poe.ninja / export externo)
    if (parsed.level || parsed.nivel || parsed.character || parsed.items || parsed.itens) {
      const src = (parsed.character && typeof parsed.character === "object"
        ? parsed.character
        : parsed) as Record<string, unknown>;
      const stats = (src.stats && typeof src.stats === "object" ? src.stats : {}) as Record<string, unknown>;
      const num = (...vals: unknown[]): number | null => {
        for (const v of vals) {
          if (v !== undefined && v !== null && v !== "" && Number.isFinite(Number(v))) return Number(v);
        }
        return null;
      };
      const nm = String(src.name ?? src.nome ?? this.active().profile.name ?? "Exilado");
      const liga = String(src.liga ?? src.league ?? DEFAULT_LEAGUE);
      const mapped: CharacterStats = {
        ...createEmptyChar(),
        nivel: num(src.nivel, src.level),
        classe: String(src.classe ?? src.ascendancy ?? src.class ?? ""),
        liga,
        vida: num(src.vida, src.life, stats.life),
        mana: num(src.mana, stats.mana),
        escudo: num(src.escudo, src.energyShield, stats.energyShield),
        evasao: num(src.evasao, src.evasion, stats.evasion),
        armadura: num(src.armadura, src.armour, stats.armour),
        forca: num(src.forca, src.str, stats.str),
        destreza: num(src.destreza, src.dex, stats.dex),
        intel: num(src.intel, src.int, stats.int),
        espirito: num(src.espirito, src.spirit, stats.spirit),
        fogo: num(src.fogo, src.fireRes, stats.fireRes),
        gelo: num(src.gelo, src.coldRes, stats.coldRes),
        raio: num(src.raio, src.lightningRes, stats.lightningRes),
        caos: num(src.caos, src.chaosRes, stats.chaosRes),
        itens: (parsed.itens ?? parsed.items ?? {}) as Record<string, ItemData>,
        joias: Array.isArray(parsed.joias ?? parsed.jewels) ? ((parsed.joias ?? parsed.jewels) as ItemData[]) : [],
        gemas: Array.isArray(parsed.gemas ?? parsed.gems) ? ((parsed.gemas ?? parsed.gems) as string[][]) : [],
        data: new Date().toLocaleString("pt-BR"),
        quando: Date.now(),
        hasData: true
      };
      mapped.compras = buildPurchases(mapped, this.active().profile.resPenalty);
      this.change(rec => {
        rec.profile.name = nm;
        rec.profile.league = liga;
        rec.char = mapped;
        rec.hist = [...rec.hist, { nivel: mapped.nivel, vida: mapped.vida, data: mapped.data }].slice(-20);
      });
      return `Personagem "${nm}" importado com sucesso!`;
    }

    throw new Error("Formato de JSON não reconhecido.");
  }
}

export const store = new AppStore();
