// Atualizador integrado: OTA automático (Live Update via GitHub Pages) + fallback GitHub Releases (APK).
import { Capacitor } from "@capacitor/core";
import { CapacitorUpdater } from "@capgo/capacitor-updater";

export const GITHUB_REPO = "adrfeitosa/Poe2int";
export const OTA_MANIFEST_URL = "https://adrfeitosa.github.io/Poe2int/ota-manifest.json";
export const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
export const RELEASES_PAGE_URL = `https://github.com/${GITHUB_REPO}/releases/latest`;

export interface OtaManifest {
  version: string;
  url: string;
  checksum?: string;
  updatedAt?: string;
  hasUpdate: boolean;
}

export interface OtaApplyResult {
  ok: boolean;
  version: string;
  applied: boolean;
  error?: string;
}

export interface ApkReleaseInfo {
  tag: string;
  version: string;
  name: string;
  notes: string;
  htmlUrl: string;
  apkUrl: string | null;
  apkName: string | null;
  apkSize: number | null;
  hasUpdate: boolean;
}

export function isNativeApk(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
  } catch {
    return false;
  }
}

export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function parseSemver(raw: string): [number, number, number] {
  const clean = String(raw || "").trim().replace(/^v/i, "").split(/[-+]/)[0] ?? "";
  const parts = clean.split(".").map(x => parseInt(x, 10));
  return [
    Number.isFinite(parts[0]) ? parts[0] : 0,
    Number.isFinite(parts[1]) ? parts[1] : 0,
    Number.isFinite(parts[2]) ? parts[2] : 0
  ];
}

// Retorna > 0 se `remote` for mais novo que `current`, 0 se igual, < 0 se mais antigo
export function compareSemver(remote: string, current: string): number {
  const a = parseSemver(remote);
  const b = parseSemver(current);
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

export interface GithubReleasePayload {
  tag_name?: string;
  name?: string;
  body?: string;
  html_url?: string;
  assets?: Array<{ name?: string; browser_download_url?: string; size?: number }>;
}

export function extractReleaseInfo(payload: GithubReleasePayload, currentVersion: string): ApkReleaseInfo {
  const tag = String(payload.tag_name ?? "").trim();
  const version = tag.replace(/^v/i, "") || "0.0.0";
  const assets = Array.isArray(payload.assets) ? payload.assets : [];
  const apk = assets.find(a => /\.apk$/i.test(String(a.name ?? "")) && Boolean(a.browser_download_url));
  return {
    tag: tag || `v${version}`,
    version,
    name: String(payload.name ?? tag ?? "Release"),
    notes: String(payload.body ?? "").trim().slice(0, 600),
    htmlUrl: String(payload.html_url ?? RELEASES_PAGE_URL),
    apkUrl: apk?.browser_download_url ?? null,
    apkName: apk?.name ?? null,
    apkSize: typeof apk?.size === "number" ? apk.size : null,
    hasUpdate: compareSemver(version, currentVersion) > 0
  };
}

export function extractOtaManifest(payload: { version?: string; url?: string; checksum?: string; updatedAt?: string }, currentVersion: string): OtaManifest | null {
  const version = String(payload.version ?? "").trim().replace(/^v/i, "");
  const url = String(payload.url ?? "").trim();
  if (!version || !url) return null;
  return {
    version,
    url,
    checksum: payload.checksum ? String(payload.checksum).trim() : undefined,
    updatedAt: payload.updatedAt ? String(payload.updatedAt) : undefined,
    hasUpdate: compareSemver(version, currentVersion) > 0
  };
}

export async function initOtaUpdater(): Promise<void> {
  if (!isNativeApk()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch {
    // Silencioso em ambientes sem plugin
  }
}

export async function getRunningBundleVersion(fallbackVersion: string): Promise<string> {
  const cleanFallback = fallbackVersion.replace(/^v/i, "");
  if (!isNativeApk()) return cleanFallback;
  try {
    const info = await CapacitorUpdater.current();
    const bVer = info?.bundle?.version?.trim().replace(/^v/i, "");
    if (info?.bundle?.id && info.bundle.id !== "builtin" && bVer) {
      return bVer;
    }
  } catch {
    // Usa versão do código
  }
  return cleanFallback;
}

export async function checkOtaManifest(currentVersion: string): Promise<OtaManifest | null> {
  const url = `${OTA_MANIFEST_URL}?t=${Date.now()}`;
  const res = await fetch(url, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status} ao verificar atualização OTA.`);
  const payload = (await res.json()) as { version?: string; url?: string; checksum?: string; updatedAt?: string };
  return extractOtaManifest(payload, currentVersion);
}

export async function downloadAndApplyOta(manifest: OtaManifest, applyNow: boolean): Promise<OtaApplyResult> {
  if (!isNativeApk()) {
    return { ok: false, version: manifest.version, applied: false, error: "OTA disponível apenas no APK Android." };
  }
  try {
    const bundle = await CapacitorUpdater.download({
      url: manifest.url,
      version: manifest.version,
      checksum: manifest.checksum
    });
    if (applyNow) {
      await CapacitorUpdater.set({ id: bundle.id });
      return { ok: true, version: manifest.version, applied: true };
    }
    await CapacitorUpdater.next({ id: bundle.id });
    return { ok: true, version: manifest.version, applied: false };
  } catch (err) {
    return {
      ok: false,
      version: manifest.version,
      applied: false,
      error: err instanceof Error ? err.message : "Falha ao baixar atualização OTA."
    };
  }
}

export async function checkLatestApkRelease(currentVersion: string): Promise<ApkReleaseInfo | null> {
  const res = await fetch(RELEASES_API_URL, {
    headers: { Accept: "application/vnd.github+json" }
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status} ao consultar Releases.`);
  const payload = (await res.json()) as GithubReleasePayload;
  return extractReleaseInfo(payload, currentVersion);
}

export function formatBytesMb(bytes: number | null): string {
  if (!bytes || !Number.isFinite(bytes)) return "";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
