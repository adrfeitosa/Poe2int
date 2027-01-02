import type { GoogleUser } from "../types";
import { store } from "./store";

const CLIENT_ID_KEY = "exilio_g_client_id";
const DRIVE_FILE_NAME = "exilio-backup.json";

interface GisTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GisClient {
  requestAccessToken: (opts?: { prompt?: string }) => void;
}

interface GoogleGlobal {
  accounts?: {
    oauth2?: {
      initTokenClient: (cfg: {
        client_id: string;
        scope: string;
        callback: (resp: GisTokenResponse) => void;
      }) => GisClient;
      revoke: (token: string) => void;
    };
  };
}

class GoogleSyncService {
  token: string | null = null;
  private loaded = false;

  getClientId(): string {
    return (localStorage.getItem(CLIENT_ID_KEY) ?? "").trim();
  }

  saveClientId(id: string): void {
    const clean = id.trim();
    if (clean) localStorage.setItem(CLIENT_ID_KEY, clean);
    else localStorage.removeItem(CLIENT_ID_KEY);
  }

  private loadGis(): Promise<void> {
    const g = (window as unknown as { google?: GoogleGlobal }).google;
    if (this.loaded || g?.accounts?.oauth2) {
      this.loaded = true;
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = () => { this.loaded = true; resolve(); };
      script.onerror = () => reject(new Error("Não foi possível carregar o Google Identity Services."));
      document.head.appendChild(script);
    });
  }

  async connect(overrideClientId?: string): Promise<GoogleUser> {
    if (overrideClientId !== undefined) this.saveClientId(overrideClientId);
    const cid = this.getClientId();
    if (!cid) throw new Error("Informe um Google OAuth2 Client ID antes de conectar.");
    await this.loadGis();
    const g = (window as unknown as { google?: GoogleGlobal }).google;
    if (!g?.accounts?.oauth2) throw new Error("Google OAuth2 indisponível.");

    return new Promise((resolve, reject) => {
      const client = g.accounts!.oauth2!.initTokenClient({
        client_id: cid,
        scope: "openid profile email https://www.googleapis.com/auth/drive.appdata",
        callback: async resp => {
          if (resp.error || !resp.access_token) {
            reject(new Error(resp.error_description || resp.error || "Login cancelado."));
            return;
          }
          this.token = resp.access_token;
          try {
            const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
              headers: { Authorization: `Bearer ${this.token}` }
            });
            const u = res.ok ? (await res.json() as Partial<GoogleUser>) : {};
            const user: GoogleUser = {
              name: u.name || "Conta Google",
              email: u.email || "",
              picture: u.picture || ""
            };
            store.setState(s => { s.googleUser = user; });
            resolve(user);
          } catch (err) {
            reject(err);
          }
        }
      });
      client.requestAccessToken({ prompt: "consent" });
    });
  }

  disconnect(): void {
    const g = (window as unknown as { google?: GoogleGlobal }).google;
    if (this.token && g?.accounts?.oauth2) {
      try { g.accounts.oauth2.revoke(this.token); } catch { /* ignore */ }
    }
    this.token = null;
    store.setState(s => { s.googleUser = null; });
  }

  private async findBackupId(): Promise<string | null> {
    const q = encodeURIComponent(`name='${DRIVE_FILE_NAME}' and 'appDataFolder' in parents`);
    const res = await fetch(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name)`, {
      headers: { Authorization: `Bearer ${this.token}` }
    });
    if (!res.ok) throw new Error("Erro ao consultar Google Drive.");
    const data = await res.json() as { files?: { id: string }[] };
    return data.files?.[0]?.id ?? null;
  }

  async saveBackup(): Promise<void> {
    if (!this.token) throw new Error("Conecte sua conta Google na aba Conta.");
    const payload = JSON.stringify({ app: "Exílio", version: "4.0.0", data: store.state });
    const existing = await this.findBackupId();
    const meta: Record<string, unknown> = { name: DRIVE_FILE_NAME, mimeType: "application/json" };
    if (!existing) meta.parents = ["appDataFolder"];
    const form = new FormData();
    form.append("metadata", new Blob([JSON.stringify(meta)], { type: "application/json" }));
    form.append("file", new Blob([payload], { type: "application/json" }));
    const url = existing
      ? `https://www.googleapis.com/upload/drive/v3/files/${existing}?uploadType=multipart`
      : "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart";
    const res = await fetch(url, {
      method: existing ? "PATCH" : "POST",
      headers: { Authorization: `Bearer ${this.token}` },
      body: form
    });
    if (!res.ok) throw new Error("Falha ao salvar backup no Google Drive.");
  }

  async loadBackup(): Promise<string> {
    if (!this.token) throw new Error("Conecte sua conta Google na aba Conta.");
    const id = await this.findBackupId();
    if (!id) throw new Error("Nenhum backup do Exílio encontrado neste Drive.");
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`, {
      headers: { Authorization: `Bearer ${this.token}` }
    });
    if (!res.ok) throw new Error("Falha ao baixar backup do Google Drive.");
    return store.importJson(await res.text());
  }
}

export const googleSync = new GoogleSyncService();
