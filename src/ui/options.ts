import { autoDetectCampaignFromStats, calcPoE2ResPenalty } from "../data/campaign";
import { APP_CHANGELOG, APP_VERSION } from "../data/changelog";
import { tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { googleSync } from "../services/google";
import { AI_PROVIDER_ORDER, AI_PROVIDERS, orio } from "../services/orio";
import {
  analyzePoBXml,
  decompressPoB,
  extractAccountFromNinjaUrl,
  extractLeagueFromUrl,
  extractNameFromNinjaUrl
} from "../services/parser";
import { isRepoeLoaded } from "../services/repoe";
import { store } from "../services/store";
import {
  checkLatestApkRelease,
  checkOtaManifest,
  downloadAndApplyOta,
  formatBytesMb,
  getRunningBundleVersion,
  isNativeApk,
  RELEASES_PAGE_URL,
  type ApkReleaseInfo,
  type OtaManifest
} from "../services/updater";
import type { AiProviderId, GearOverlayDir, GearOverlayPos, OrioPersona, SysTabId } from "../types";
import { backHudBtn, byId, esc, setInlineMsg, toast } from "./dom";

let pendingOta: OtaManifest | null = null;

const UPD_LOG_KEY = "exilio_upd_log";

export interface OptionsContext {
  tab: SysTabId;
  deferredInstall: (() => Promise<void>) | null;
  onGoHome: () => void;
  onAfterImport: () => void;
}

interface GggCharacterEntry {
  name?: string;
  class?: string;
  level?: number;
  league?: string;
}

function getUpdateLogs(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(UPD_LOG_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.map(String) : [];
  } catch {
    return [];
  }
}

function pushUpdateLog(message: string): void {
  const list = [`[${new Date().toLocaleString("pt-BR")}] ${message}`, ...getUpdateLogs()].slice(0, 15);
  try { localStorage.setItem(UPD_LOG_KEY, JSON.stringify(list)); } catch { /* ignore */ }
}

export function renderOptions(ctx: OptionsContext): void {
  const host = byId("p-sys");
  if (!host) return;

  const lang = store.state.lang;
  const s = store.state;
  const prof = store.active().profile;
  const ggg = s.ggg;
  const gu = s.googleUser;
  const oc = s.orio;
  const ov = s.gearOverlay;
  const sa = s.sourceAuth;
  const canDrive = Boolean(googleSync.token);
  const logs = getUpdateLogs();
  const lastLog = logs[0] ? ` · ${logs[0].slice(1, 17)}` : "";
  const nativeApk = isNativeApk();
  const runtimeLabel = nativeApk ? "APK Android · OTA automático" : "PWA Web";

  host.innerHTML = `
    <div class="subpage-head">
      ${backHudBtn(tr(lang, "backHud"))}
      <h2>⚙️ ${esc(tr(lang, "options"))}</h2>
    </div>

    <div class="opt-tabs" role="tablist" aria-label="Categorias de opções">
      <button type="button" role="tab" data-stab="options" aria-pressed="${ctx.tab === "options"}" aria-selected="${ctx.tab === "options"}"><span>⚙️</span><span>${esc(tr(lang, "options"))}</span></button>
      <button type="button" role="tab" data-stab="agent" aria-pressed="${ctx.tab === "agent"}" aria-selected="${ctx.tab === "agent"}"><span>✦</span><span>${esc(tr(lang, "agentTab"))}</span></button>
      <button type="button" role="tab" data-stab="connections" aria-pressed="${ctx.tab === "connections"}" aria-selected="${ctx.tab === "connections"}"><span>🔌</span><span>${esc(tr(lang, "sources"))}</span></button>
      <button type="button" role="tab" data-stab="account" aria-pressed="${ctx.tab === "account"}" aria-selected="${ctx.tab === "account"}"><span>☁️</span><span>${esc(tr(lang, "account"))}</span></button>
    </div>

    <div id="stab-options" class="opt-compact" role="tabpanel" ${ctx.tab !== "options" ? "hidden" : ""}>
      <div class="opt-group-title">Preferências</div>
      <div class="opt-group">
        <div class="opt-item">
          <div><strong>Idioma</strong><small>Interface PT-BR / EN</small></div>
          <div class="opt-lang-seg">
            <button type="button" data-set-lang="pt" aria-pressed="${lang === "pt"}">🇧🇷 PT</button>
            <button type="button" data-set-lang="en" aria-pressed="${lang === "en"}">🇺🇸 EN</button>
          </div>
        </div>
        <div class="opt-item">
          <div><strong>Modo Gráfico (HUD)</strong><small>Gradientes e brilho nos slots</small></div>
          <button type="button" class="sw-toggle" id="sw-gfx" role="switch" aria-checked="${!s.lite}" aria-label="Modo Gráfico"></button>
        </div>
        <div class="opt-item">
          <div><strong>Menu flutuante</strong><small>Botão inferior esquerdo</small></div>
          <button type="button" class="sw-toggle" id="sw-nav" role="switch" aria-checked="${s.showNav}" aria-label="Botão flutuante"></button>
        </div>
        <div class="opt-item">
          <div><strong>Traduzir itens e gemas</strong><small>PT-BR para nomes e reforços</small></div>
          <button type="button" class="sw-toggle" id="sw-pt" role="switch" aria-checked="${s.translateItems}" aria-label="Traduzir itens e gemas"></button>
        </div>
      </div>

      <div class="opt-group-title">Ícones sobre equipamentos</div>
      <div class="opt-group" style="padding:10px">
        <div class="ov-cfg-row">
          <div class="field">
            <label for="ov-pos">Posição na peça</label>
            <select id="ov-pos">
              <option value="right" ${ov.pos === "right" ? "selected" : ""}>Direita</option>
              <option value="left" ${ov.pos === "left" ? "selected" : ""}>Esquerda</option>
              <option value="top" ${ov.pos === "top" ? "selected" : ""}>Topo</option>
              <option value="bottom" ${ov.pos === "bottom" ? "selected" : ""}>Base</option>
            </select>
          </div>
          <div class="field">
            <label for="ov-dir">Organização</label>
            <select id="ov-dir">
              <option value="column" ${ov.dir === "column" ? "selected" : ""}>Lista (cima → baixo)</option>
              <option value="row" ${ov.dir === "row" ? "selected" : ""}>Linha (esq. → dir.)</option>
            </select>
          </div>
        </div>
        <div class="ov-cfg-toggles">
          ${([
            ["sw-ov-res", "Resistências", ov.res],
            ["sw-ov-life", "Vida / ES", ov.life],
            ["sw-ov-attr", "Atributos", ov.attr],
            ["sw-ov-speed", "Velocidade", ov.speed],
            ["sw-ov-dmg", "Dano", ov.dmg]
          ] as const).map(([id, lbl, on]) => `
            <div class="opt-item opt-item-mini">
              <strong>${lbl}</strong>
              <button type="button" class="sw-toggle" id="${id}" role="switch" aria-checked="${on}" aria-label="${lbl}"></button>
            </div>`).join("")}
        </div>
      </div>

      <div class="opt-group-title">App &amp; Atualização</div>
      <div class="opt-group">
        <div class="opt-item">
          <div><strong>Versão atual</strong><small id="upd-status">${esc(runtimeLabel)} · ${APP_VERSION}${esc(lastLog)}</small></div>
          <div class="row" style="gap:5px;flex:none">
            <button type="button" id="btn-check-upd" class="btn-xs">Verificar</button>
            <button type="button" id="btn-force-upd" class="btn-xs">Recarregar</button>
          </div>
        </div>
        <div class="opt-item" id="apk-release-row">
          <div><strong>APK Android</strong><small>GitHub Releases</small></div>
          <a class="btn-xs btn-link" href="${esc(RELEASES_PAGE_URL)}" target="_blank" rel="noopener">Releases</a>
        </div>
        <div class="opt-item" ${ctx.deferredInstall && !nativeApk ? "" : "hidden"}>
          <div><strong>Instalar PWA</strong><small>Adicionar à tela inicial</small></div>
          <button type="button" id="btn-install" class="btn-xs">Instalar</button>
        </div>
      </div>
      <div id="apk-upd-box" hidden></div>
      <p id="inst-msg" class="msg" role="status"></p>

      <details class="opt-acc">
        <summary>📜 Log de atualizações <span class="badge gold">${APP_VERSION}</span></summary>
        <div class="opt-acc-body">
          <div class="changelog-list">
            ${APP_CHANGELOG.map(e => `
              <div class="cl-entry ${e.current ? "current" : ""}">
                <div class="cl-head"><b>${esc(e.ver)}${e.current ? " · Atual" : ""}</b><small>${esc(e.date)}</small></div>
                <ul>${e.items.map(it => `<li>${esc(it)}</li>`).join("")}</ul>
              </div>`).join("")}
          </div>
          <div class="upd-log-head">
            <small class="mut">Registro local</small>
            <button type="button" id="btn-clear-upd-log" class="btn-xs">Limpar log</button>
          </div>
          <div class="upd-event-log">
            ${logs.length ? logs.map(l => `<div>${esc(l)}</div>`).join("") : `<div>Nenhuma verificação registrada ainda.</div>`}
          </div>
        </div>
      </details>

      <div class="opt-group">
        <div class="credits-card credits-compact">
          <div class="credits-icon" aria-hidden="true">✦</div>
          <div class="credits-body">
            <div class="credits-authors">
              <span class="badge gold">DriiFeitosa (adrfeitosa)</span>
              <span class="credits-plus">+</span>
              <span class="badge ok">Antigravity (IA)</span>
            </div>
            <small>Exílio ${APP_VERSION} · poe.ninja, Path of Exile &amp; repoe-fork/poe2 (MIT)</small>
          </div>
        </div>
      </div>
    </div>

    <div id="stab-agent" class="opt-compact" role="tabpanel" ${ctx.tab !== "agent" ? "hidden" : ""}>
      ${(() => {
        const activeP = orio.getActiveProvider();
        const pMeta = AI_PROVIDERS[activeP];
        const pVal = orio.getProviderKey(activeP);
        const pHas = orio.hasProviderKey(activeP);
        const pModel = oc.providerModels?.[activeP] ?? "";
        return `
      <div class="opt-group-title">Agente Orio · Multi-IA</div>
      <div class="gear-ov-bar" aria-label="Provedores de IA">
        ${AI_PROVIDER_ORDER.map(pid => {
          const m = AI_PROVIDERS[pid];
          const ok = orio.hasProviderKey(pid);
          return `<button type="button" class="ov-pill" data-orio-prov="${pid}" aria-pressed="${pid === activeP}"><span class="dot ${ok ? "on" : ""}" style="width:6px;height:6px;display:inline-block;margin-right:4px"></span>${esc(m.short)}</button>`;
        }).join("")}
      </div>
      <div class="opt-group" style="padding:10px">
        <div class="stack" style="gap:8px">
          <div class="ov-cfg-row">
            <div class="field">
              <label for="orio-cfg-mode">Motor</label>
              <select id="orio-cfg-mode">
                <option value="local" ${oc.defaultMode === "local" ? "selected" : ""}>Local (offline)</option>
                <option value="gemini" ${oc.defaultMode === "gemini" ? "selected" : ""}>IA Externa</option>
              </select>
            </div>
            <div class="field">
              <label for="orio-cfg-persona">Estilo</label>
              <select id="orio-cfg-persona">
                <option value="direct" ${oc.persona === "direct" ? "selected" : ""}>Direto</option>
                <option value="economist" ${oc.persona === "economist" ? "selected" : ""}>Econômico</option>
                <option value="detailed" ${oc.persona === "detailed" ? "selected" : ""}>Detalhista</option>
              </select>
            </div>
          </div>

          <div class="opt-item opt-item-mini">
            <div class="row" style="gap:6px;align-items:center">
              <span class="dot ${pHas ? "on" : ""}"></span>
              <strong>${esc(pMeta.label)}</strong>
            </div>
            ${pMeta.keyUrl ? `<a class="btn-xs btn-link" href="${esc(pMeta.keyUrl)}" target="_blank" rel="noopener">Obter chave</a>` : `<span class="badge gold">Sem chave no APK</span>`}
          </div>

          <div class="field">
            <label for="orio-cfg-key">${activeP === "proxy" ? "URL do Cloudflare Worker (Proxy)" : `Chave API (${esc(pMeta.short)})`}</label>
            <input id="orio-cfg-key" type="${activeP === "proxy" ? "url" : "password"}" autocomplete="off" value="${esc(pVal)}" placeholder="${activeP === "proxy" ? "https://exilio-orio.seu-nome.workers.dev" : esc(pMeta.keyPlaceholder)}">
            <small class="mut">${activeP === "proxy"
              ? "Suas chaves (Gemini, Groq, OpenRouter, etc.) ficam escondidas no Worker — seguro para qualquer pessoa usar o APK! Modelo em <code>workers/orio-proxy/</code>."
              : `${esc(pMeta.freeTierHint)} · Salva só neste aparelho (mantida nos updates OTA).`}</small>
          </div>

          <div class="field">
            <label for="orio-cfg-model">Modelo (${esc(pMeta.short)})</label>
            <input id="orio-cfg-model" value="${esc(pModel)}" placeholder="${esc(pMeta.defaultModel)}" autocomplete="off">
          </div>

          <div class="ov-cfg-row">
            <div class="opt-item opt-item-mini">
              <strong>Fixa no aparelho</strong>
              <button type="button" class="sw-toggle" id="sw-orio-persist" role="switch" aria-checked="${oc.persistKey}" aria-label="Manter chaves fixas"></button>
            </div>
            <div class="opt-item opt-item-mini">
              <strong>Fallback auto</strong>
              <button type="button" class="sw-toggle" id="sw-orio-fallback" role="switch" aria-checked="${oc.fallbackEnabled !== false}" aria-label="Fallback automático entre IAs"></button>
            </div>
          </div>

          <div class="row" style="gap:6px;flex-wrap:wrap">
            <button type="button" id="btn-orio-save-key" class="btn-xs btn-primary">Salvar</button>
            <button type="button" id="btn-orio-test-key" class="btn-xs">Testar</button>
            ${pHas ? `<button type="button" id="btn-orio-remove-key" class="btn-xs danger-outline">Remover</button>` : ""}
            <button type="button" id="btn-orio-open-chat" class="btn-xs">✦ Chat</button>
            <button type="button" id="btn-orio-clear-hist" class="btn-xs">Limpar chat</button>
          </div>
          <p id="orio-key-msg" class="msg" role="status"></p>
        </div>
      </div>`;
      })()}
    </div>

    <div id="stab-connections" class="opt-compact" role="tabpanel" ${ctx.tab !== "connections" ? "hidden" : ""}>
      <div class="hub-mini-grid">
        <div class="hub-mini-pill">
          <span class="hub-mini-ico">${uiIc("sync")}</span>
          <span>poe.ninja</span>
          <span class="dot ${store.active().char.source === "ninja" ? "on" : ""}"></span>
        </div>
        <div class="hub-mini-pill">
          <span class="hub-mini-ico">${uiIc("shield")}</span>
          <span>Path of Exile</span>
          <span class="dot ${store.active().char.source === "ggg" ? "on" : ""}"></span>
        </div>
        <div class="hub-mini-pill">
          <span class="hub-mini-ico">${uiIc("jewel")}</span>
          <span>repoe-fork</span>
          <span class="dot ${isRepoeLoaded() ? "on" : ""}"></span>
        </div>
      </div>

      <div class="opt-group-title">poe.ninja</div>
      <div class="opt-group" style="padding:10px">
        <div class="stack" style="gap:8px">
          <div class="field">
            <label for="ninja-url-input">Link do personagem no poe.ninja</label>
            <input id="ninja-url-input" value="${esc(prof.ninjaUrl)}" placeholder="https://poe.ninja/pt-br/poe2/profile/.../character/...">
          </div>
          <div class="row" style="gap:6px">
            <button type="button" id="btn-save-ninja-url" class="btn-xs">Salvar link</button>
            <a class="btn-xs btn-link" href="${esc(prof.ninjaUrl || "https://poe.ninja/pt-br/poe2/")}" target="_blank" rel="noopener">${esc(tr(lang, "openNinja"))}</a>
          </div>
          <div class="field">
            <label for="pob">Código PoB (importar ficha completa)</label>
            <input id="pob" autocomplete="off" placeholder="Cole o código PoB copiado do poe.ninja">
          </div>
          <div class="row" style="gap:6px">
            <button type="button" id="btn-parse-pob" class="btn-xs btn-primary">Ler PoB</button>
            <button type="button" id="btn-clear-pob" class="btn-xs">Limpar</button>
          </div>
          <p id="fst" class="msg" role="status"></p>
        </div>
      </div>

      <div class="opt-group-title">Path of Exile</div>
      <div class="opt-group" style="padding:10px">
        <div class="stack" style="gap:8px">
          <div class="field">
            <label for="ggg-account">Conta GGG</label>
            <input id="ggg-account" value="${esc(ggg.accountName)}" placeholder="NomeDaConta#1234">
          </div>
          <div class="row" style="gap:6px">
            <button type="button" id="btn-ggg-fetch" class="btn-xs btn-primary">Localizar conta</button>
          </div>
          <p id="ggg-msg" class="msg" role="status"></p>
          <div id="ggg-chars-list" class="ggg-chars-list" hidden></div>
        </div>
      </div>
    </div>

    <div id="stab-account" class="opt-compact" role="tabpanel" ${ctx.tab !== "account" ? "hidden" : ""}>
      <div class="opt-group-title">Conta Google</div>
      <div class="opt-group" style="padding:10px">
        <div class="g-account-card">
          <div class="g-avatar" aria-hidden="true">
            ${gu?.picture ? `<img src="${esc(gu.picture)}" alt="" referrerpolicy="no-referrer">` : (gu ? esc(gu.name[0]?.toUpperCase() || "G") : "G")}
          </div>
          <div class="g-meta">
            <strong>${esc(gu ? gu.name : "Não conectado")}</strong>
            <small>${esc(gu ? (gu.email || "Conta conectada") : "Conecte para sincronizar backup e preferências")}</small>
          </div>
          <button type="button" id="btn-google-login" class="btn-xs btn-primary">${gu ? "Reconectar" : "Conectar"}</button>
        </div>
        ${gu ? `<div class="row" style="margin-top:6px"><button type="button" id="btn-google-logout" class="btn-xs danger-outline">Desconectar</button></div>` : ""}
        <div class="field" style="margin-top:8px">
          <label for="g-client-id">Google OAuth2 Client ID</label>
          <input id="g-client-id" value="${esc(googleSync.getClientId())}" placeholder="xxxxx.apps.googleusercontent.com" autocomplete="off">
        </div>
        <div class="row" style="margin-top:6px;gap:6px">
          <button type="button" id="btn-google-save-id" class="btn-xs">Salvar ID</button>
          <button type="button" id="btn-drive-save" class="btn-xs" ${canDrive ? "" : "disabled"}>Salvar nuvem</button>
          <button type="button" id="btn-drive-load" class="btn-xs" ${canDrive ? "" : "disabled"}>Restaurar</button>
        </div>
        <p id="g-msg" class="msg" role="status"></p>
      </div>

      <div class="opt-group-title">Autorizações de dados</div>
      <div class="opt-group">
        <div class="opt-item">
          <div><strong>Path of Exile (GGG)</strong><small>Permitir leitura pública da conta GGG</small></div>
          <button type="button" class="sw-toggle" id="sw-auth-ggg" role="switch" aria-checked="${sa.allowGggSync}" aria-label="Autorizar Path of Exile"></button>
        </div>
        <div class="opt-item">
          <div><strong>poe.ninja</strong><small>Permitir leitura de build e cotações ao vivo</small></div>
          <button type="button" class="sw-toggle" id="sw-auth-ninja" role="switch" aria-checked="${sa.allowNinjaSync}" aria-label="Autorizar poe.ninja"></button>
        </div>
      </div>

      <div class="opt-group">
        <details class="opt-acc" style="margin:0;border:0;background:transparent">
          <summary>📘 Como ativar o login Google</summary>
          <div class="opt-acc-body">
            <ol class="mut" style="margin:4px 0 6px;padding-left:18px;font-size:.78rem;line-height:1.4">
              <li><b>Google Cloud Console</b> → Credenciais → ID OAuth (Web).</li>
              <li>Ative a <b>Google Drive API</b>.</li>
              <li>Adicione a origem: <code class="code-pill">${esc(location.origin)}</code></li>
              <li>Cole o Client ID acima e toque em <b>Conectar</b>.</li>
            </ol>
          </div>
        </details>
      </div>

      <div class="opt-group">
        <div class="opt-item">
          <div><strong>Resetar dados locais</strong><small>Apaga perfis salvos neste aparelho</small></div>
          <button type="button" id="btn-clear-local" class="btn-xs danger-outline">Limpar</button>
        </div>
      </div>
    </div>
  `;

  const pobInput = byId<HTMLInputElement>("pob");
  if (pobInput) {
    pobInput.oninput = () => {
      if (pobInput.value.length > 200) void readPoBCode(pobInput.value, ctx);
    };
  }
}

async function readPoBCode(raw: string, ctx: OptionsContext): Promise<void> {
  if (!raw || raw.trim().length < 20) {
    setInlineMsg("fst", "Cole um código PoB válido.", "warn");
    return;
  }
  setInlineMsg("fst", "Lendo código PoB do poe.ninja…");
  try {
    const xml = await decompressPoB(raw);
    const rec = store.active();
    const parsed = analyzePoBXml(xml, rec.char, rec.profile.resPenalty, rec.profile.ninjaUrl);
    let autoAdded = 0;
    store.change(r => {
      r.char = parsed;
      const fromUrl = extractNameFromNinjaUrl(r.profile.ninjaUrl);
      const accFromUrl = extractAccountFromNinjaUrl(r.profile.ninjaUrl);
      if (accFromUrl && !r.profile.account) r.profile.account = accFromUrl;
      if (!r.profile.name || r.profile.name === "Novo Exilado") {
        r.profile.name = fromUrl || (parsed.classe ? `${parsed.classe} Nv.${parsed.nivel}` : "Exilado");
      }
      r.profile.league = parsed.liga || r.profile.league;
      r.profile.resPenalty = parsed.resIncludesPenalty ? 0 : calcPoE2ResPenalty(parsed.nivel);
      const auto = autoDetectCampaignFromStats(parsed, r.quests);
      r.quests = auto.updated;
      autoAdded = auto.added;
      r.hist = [...r.hist, { nivel: parsed.nivel, vida: parsed.vida, dps: parsed.fullDps, source: "ninja" as const, data: parsed.data }].slice(-20);
    });
    toast(autoAdded ? `Atualizado via poe.ninja (+${autoAdded} marcos)!` : "Personagem atualizado via poe.ninja!", "ok");
    ctx.onAfterImport();
  } catch (err) {
    setInlineMsg("fst", err instanceof Error ? err.message : "Erro ao ler código PoB.", "err");
  }
}

async function locateGggAccount(accountRaw: string): Promise<void> {
  const acc = accountRaw.trim();
  if (!acc) {
    setInlineMsg("ggg-msg", "Informe sua Conta GGG (ex.: Nome#1234).", "warn");
    return;
  }
  store.setState(s => { s.ggg.accountName = acc; });
  const listEl = byId("ggg-chars-list");
  if (listEl) { listEl.hidden = true; listEl.innerHTML = ""; }

  if (!store.state.sourceAuth.allowGggSync) {
    setInlineMsg("ggg-msg", "Autorize Path of Exile em Opções → Conta primeiro.", "warn");
    return;
  }

  setInlineMsg("ggg-msg", `Procurando personagens de ${acc}…`);
  try {
    const url = `https://www.pathofexile.com/character-window/get-characters?accountName=${encodeURIComponent(acc)}&realm=poe2`;
    const res = await fetch(url);
    if (res.status === 401 || res.status === 403) {
      setInlineMsg(
        "ggg-msg",
        `Perfil privado ou protegido por OAuth2 na GGG (HTTP ${res.status}). Para importar equipamentos e gemas agora, cole o código PoB do poe.ninja acima.`,
        "warn"
      );
      return;
    }
    if (!res.ok) {
      setInlineMsg("ggg-msg", `Path of Exile respondeu HTTP ${res.status}. Verifique o nome da conta (#1234).`, "err");
      return;
    }
    const data = await res.json() as unknown;
    const chars = Array.isArray(data) ? (data as GggCharacterEntry[]) : [];
    if (!chars.length) {
      setInlineMsg("ggg-msg", "Nenhum personagem público encontrado nessa conta.", "warn");
      return;
    }
    setInlineMsg("ggg-msg", `${chars.length} personagem(ns) localizado(s) em ${acc}!`, "ok");
    if (listEl) {
      listEl.hidden = false;
      listEl.innerHTML = chars.slice(0, 12).map(ch => `
        <div class="ggg-char-row">
          <div>
            <strong>${esc(ch.name || "Personagem")}</strong>
            <small>${esc(ch.class || "Classe")} · Nv.${ch.level ?? "–"}${ch.league ? ` · ${esc(ch.league)}` : ""}</small>
          </div>
          <span class="badge ok">PoE2</span>
        </div>`).join("");
    }
  } catch {
    setInlineMsg(
      "ggg-msg",
      isNativeApk()
        ? "Falha de rede ao consultar Path of Exile. Tente novamente."
        : "Navegador bloqueou CORS para pathofexile.com. Use o APK Android ou cole o código PoB do poe.ninja acima.",
      "warn"
    );
  }
}

export function bindOptionsEvents(ctx: OptionsContext): void {
  const host = byId("p-sys");
  if (!host) return;

  host.addEventListener("change", e => {
    const target = e.target as HTMLSelectElement;
    if (target.id === "ov-pos") {
      store.setState(s => { s.gearOverlay.pos = target.value as GearOverlayPos; });
      return;
    }
    if (target.id === "ov-dir") {
      store.setState(s => { s.gearOverlay.dir = target.value as GearOverlayDir; });
      return;
    }
    if (target.id === "orio-cfg-mode") {
      store.setState(s => { s.orio.defaultMode = target.value === "gemini" ? "gemini" : "local"; });
      return;
    }
    if (target.id === "orio-cfg-persona") {
      store.setState(s => { s.orio.persona = target.value as OrioPersona; });
    }
  });

  host.addEventListener("click", async e => {
    const target = e.target as HTMLElement;
    const stab = target.closest<HTMLElement>("[data-stab]");
    if (stab?.dataset.stab) { ctx.tab = stab.dataset.stab as SysTabId; renderOptions(ctx); return; }
    const langBtn = target.closest<HTMLElement>("[data-set-lang]");
    if (langBtn?.dataset.setLang) {
      store.setState(s => { s.lang = langBtn.dataset.setLang as "pt" | "en"; });
      return;
    }
    if (target.id === "sw-gfx") { store.setState(s => { s.lite = !s.lite; }); return; }
    if (target.id === "sw-nav") { store.setState(s => { s.showNav = !s.showNav; }); return; }
    if (target.id === "sw-pt") { store.setState(s => { s.translateItems = !s.translateItems; }); return; }

    // Overlay nos equipamentos
    if (target.id === "sw-ov-res") { store.setState(s => { s.gearOverlay.res = !s.gearOverlay.res; }); return; }
    if (target.id === "sw-ov-life") { store.setState(s => { s.gearOverlay.life = !s.gearOverlay.life; }); return; }
    if (target.id === "sw-ov-attr") { store.setState(s => { s.gearOverlay.attr = !s.gearOverlay.attr; }); return; }
    if (target.id === "sw-ov-speed") { store.setState(s => { s.gearOverlay.speed = !s.gearOverlay.speed; }); return; }
    if (target.id === "sw-ov-dmg") { store.setState(s => { s.gearOverlay.dmg = !s.gearOverlay.dmg; }); return; }

    // Autorizações de fontes (Conta)
    if (target.id === "sw-auth-ggg") { store.setState(s => { s.sourceAuth.allowGggSync = !s.sourceAuth.allowGggSync; }); return; }
    if (target.id === "sw-auth-ninja") { store.setState(s => { s.sourceAuth.allowNinjaSync = !s.sourceAuth.allowNinjaSync; }); return; }

    // Agente Orio (Multi-IA)
    const provBtn = target.closest<HTMLElement>("[data-orio-prov]");
    if (provBtn?.dataset.orioProv) {
      const pid = provBtn.dataset.orioProv as AiProviderId;
      store.setState(s => { s.orio.provider = pid; });
      return;
    }
    if (target.id === "sw-orio-fallback") {
      store.setState(s => { s.orio.fallbackEnabled = !(s.orio.fallbackEnabled !== false); });
      return;
    }
    if (target.id === "sw-orio-persist") {
      const snapshot = AI_PROVIDER_ORDER
        .filter(p => p !== "proxy")
        .map(p => [p, orio.getProviderKey(p)] as const)
        .filter(([, v]) => Boolean(v));
      store.setState(s => { s.orio.persistKey = !s.orio.persistKey; });
      for (const [p, v] of snapshot) orio.setProviderKey(p, v);
      return;
    }
    if (target.id === "btn-orio-save-key") {
      const activeP = orio.getActiveProvider();
      const k = (byId<HTMLInputElement>("orio-cfg-key")?.value ?? "").trim();
      const model = (byId<HTMLInputElement>("orio-cfg-model")?.value ?? "").trim();
      orio.setProviderKey(activeP, k);
      store.setState(s => {
        if (!s.orio.providerModels) s.orio.providerModels = {};
        if (model) s.orio.providerModels[activeP] = model;
        else delete s.orio.providerModels[activeP];
      });
      renderOptions(ctx);
      const lbl = activeP === "proxy" ? "URL do Proxy" : `Chave ${AI_PROVIDERS[activeP].short}`;
      setInlineMsg("orio-key-msg", k ? `${lbl} salva!` : `${lbl} removida.`, k ? "ok" : "warn");
      toast(k ? `${lbl} salva!` : `${lbl} limpa.`, k ? "ok" : "warn");
      return;
    }
    if (target.id === "btn-orio-test-key") {
      const activeP = orio.getActiveProvider();
      const k = (byId<HTMLInputElement>("orio-cfg-key")?.value ?? "").trim();
      const model = (byId<HTMLInputElement>("orio-cfg-model")?.value ?? "").trim();
      setInlineMsg("orio-key-msg", `Testando ${AI_PROVIDERS[activeP].short}...`);
      const result = await orio.testProviderKey(activeP, k || undefined, model || undefined);
      if (result.ok && k) {
        orio.setProviderKey(activeP, k);
        if (model) store.setState(s => { s.orio.providerModels = { ...(s.orio.providerModels ?? {}), [activeP]: model }; });
        renderOptions(ctx);
        setInlineMsg("orio-key-msg", result.message, "ok");
        toast(`${AI_PROVIDERS[activeP].short} conectado!`, "ok");
        return;
      }
      setInlineMsg("orio-key-msg", result.message, result.ok ? "ok" : "err");
      return;
    }
    if (target.id === "btn-orio-remove-key") {
      const activeP = orio.getActiveProvider();
      orio.setProviderKey(activeP, "");
      renderOptions(ctx);
      setInlineMsg("orio-key-msg", `${AI_PROVIDERS[activeP].short} removido deste aparelho.`, "warn");
      toast("Removido.", "warn");
      return;
    }
    if (target.id === "btn-orio-open-chat") {
      byId<HTMLButtonElement>("orio-fab")?.click();
      return;
    }
    if (target.id === "btn-orio-clear-hist") {
      orio.history = [];
      const log = byId("orio-log");
      if (log) log.innerHTML = "";
      toast("Conversa do Orio limpa.", "ok");
      return;
    }

    // Atualização SW & GitHub Releases (APK Android)
    if (target.id === "btn-install" && ctx.deferredInstall) { await ctx.deferredInstall(); return; }
    if (target.id === "btn-apply-ota" && pendingOta) {
      setInlineMsg("inst-msg", `Baixando e aplicando v${pendingOta.version}...`);
      const btn = target as HTMLButtonElement;
      btn.disabled = true;
      const res = await downloadAndApplyOta(pendingOta, true);
      if (!res.ok) {
        btn.disabled = false;
        setInlineMsg("inst-msg", res.error || "Falha ao aplicar atualização OTA.", "err");
      } else {
        pushUpdateLog(`Atualizado via OTA para v${res.version}.`);
      }
      return;
    }
    if (target.id === "btn-check-upd") {
      setInlineMsg("inst-msg", "Verificando nova versão...");
      let swUpdated = false;
      try {
        if (isNativeApk()) {
          const running = await getRunningBundleVersion(APP_VERSION);
          const ota = await checkOtaManifest(running).catch(() => null);
          const box = byId("apk-upd-box");
          if (ota?.hasUpdate && box) {
            pendingOta = ota;
            box.hidden = false;
            box.innerHTML = `
              <div class="apk-upd-banner">
                <div>
                  <strong>Atualização rápida: v${esc(ota.version)}</strong>
                  <small>Direto no app — sem baixar APK</small>
                </div>
                <button type="button" id="btn-apply-ota" class="btn-sm btn-primary">Atualizar agora</button>
              </div>`;
            pushUpdateLog(`OTA disponível: v${ota.version}.`);
            setInlineMsg("inst-msg", `Nova versão v${ota.version} pronta para aplicar sem baixar APK!`, "ok");
            return;
          }
        }
        if ("serviceWorker" in navigator && !isNativeApk()) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            await reg.update();
            if (reg.waiting) {
              swUpdated = true;
              pushUpdateLog("Nova versão web encontrada — atualizando...");
              reg.waiting.postMessage({ type: "SKIP_WAITING" });
              toast("Atualizando...", "ok");
              window.setTimeout(() => window.location.reload(), 350);
              return;
            }
          }
        }
        const rel: ApkReleaseInfo | null = await checkLatestApkRelease(APP_VERSION).catch(() => null);
        const box = byId("apk-upd-box");
        if (rel?.hasUpdate && box) {
          const sizeLbl = formatBytesMb(rel.apkSize);
          box.hidden = false;
          box.innerHTML = `
            <div class="apk-upd-banner">
              <div>
                <strong>Nova versão disponível: ${esc(rel.tag)}</strong>
                <small>${esc(rel.apkName || "APK Android")}${sizeLbl ? ` · ${esc(sizeLbl)}` : ""}</small>
              </div>
              <a class="btn-sm btn-primary btn-link" href="${esc(rel.apkUrl || rel.htmlUrl)}" target="_blank" rel="noopener">Baixar APK</a>
            </div>`;
          pushUpdateLog(`Nova release encontrada: ${rel.tag}.`);
          setInlineMsg("inst-msg", `Nova versão ${rel.tag} disponível!`, "ok");
        } else if (!swUpdated) {
          if (box) box.hidden = true;
          pushUpdateLog(`Verificado: já em ${APP_VERSION}.`);
          renderOptions(ctx);
          setInlineMsg("inst-msg", `Você já está na versão mais recente (${APP_VERSION}).`, "ok");
        }
      } catch {
        pushUpdateLog("Falha ao verificar (offline).");
        renderOptions(ctx);
        setInlineMsg("inst-msg", "Não foi possível verificar agora (offline).", "warn");
      }
      return;
    }
    if (target.id === "btn-force-upd") {
      pushUpdateLog("Recarregamento limpo solicitado.");
      try {
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(k => caches.delete(k)));
        }
      } catch { /* ignore */ }
      window.location.reload();
      return;
    }
    if (target.id === "btn-clear-upd-log") { localStorage.removeItem(UPD_LOG_KEY); renderOptions(ctx); return; }

    // poe.ninja
    if (target.id === "btn-save-ninja-url") {
      const url = byId<HTMLInputElement>("ninja-url-input")?.value.trim() ?? "";
      store.change(rec => {
        rec.profile.ninjaUrl = url;
        if (url) {
          rec.profile.league = extractLeagueFromUrl(url);
          const nm = extractNameFromNinjaUrl(url);
          const acc = extractAccountFromNinjaUrl(url);
          if (nm) rec.profile.name = nm;
          if (acc) rec.profile.account = acc;
        }
      });
      toast("Link do poe.ninja salvo!", "ok");
      return;
    }
    if (target.id === "btn-parse-pob") {
      await readPoBCode(byId<HTMLInputElement>("pob")?.value ?? "", ctx);
      return;
    }
    if (target.id === "btn-clear-pob") {
      const inp = byId<HTMLInputElement>("pob");
      if (inp) inp.value = "";
      setInlineMsg("fst", "");
      return;
    }

    // Path of Exile (Conta GGG pública)
    if (target.id === "btn-ggg-fetch") {
      await locateGggAccount(byId<HTMLInputElement>("ggg-account")?.value ?? "");
      return;
    }

    // Conta Google
    if (target.id === "btn-google-save-id") {
      const cid = byId<HTMLInputElement>("g-client-id")?.value ?? "";
      googleSync.saveClientId(cid);
      setInlineMsg("g-msg", cid.trim() ? "Client ID salvo!" : "Client ID limpo.", cid.trim() ? "ok" : "warn");
      return;
    }
    if (target.id === "btn-google-login") {
      setInlineMsg("g-msg", "Abrindo login Google...");
      try {
        const user = await googleSync.connect(byId<HTMLInputElement>("g-client-id")?.value ?? "");
        toast(`Conectado como ${user.name}!`, "ok");
        renderOptions(ctx);
      } catch (err) {
        setInlineMsg("g-msg", err instanceof Error ? err.message : "Erro ao conectar Google.", "err");
      }
      return;
    }
    if (target.id === "btn-google-logout") {
      googleSync.disconnect();
      toast("Conta Google desconectada.", "warn");
      renderOptions(ctx);
      return;
    }
    if (target.id === "btn-drive-save") {
      setInlineMsg("g-msg", "Salvando na nuvem...");
      try { await googleSync.saveBackup(); setInlineMsg("g-msg", "Salvo no Google Drive!", "ok"); }
      catch (err) { setInlineMsg("g-msg", err instanceof Error ? err.message : "Erro no Drive.", "err"); }
      return;
    }
    if (target.id === "btn-drive-load") {
      setInlineMsg("g-msg", "Carregando da nuvem...");
      try { const msg = await googleSync.loadBackup(); toast(msg, "ok"); setInlineMsg("g-msg", msg, "ok"); }
      catch (err) { setInlineMsg("g-msg", err instanceof Error ? err.message : "Erro no Drive.", "err"); }
      return;
    }
    if (target.id === "btn-clear-local") {
      store.clearAllLocal();
      toast("Dados locais limpos.", "warn");
      ctx.onGoHome();
    }
  });
}
