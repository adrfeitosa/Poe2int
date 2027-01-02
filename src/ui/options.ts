import { APP_CHANGELOG, APP_VERSION } from "../data/changelog";
import { tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { googleSync } from "../services/google";
import { analyzePoBXml, decompressPoB, matchNinjaRewards } from "../services/parser";
import { clearPoe2dbCache, fetchAllEquippedImages, getPoe2dbStats } from "../services/poe2db";
import { store } from "../services/store";
import type { SysTabId } from "../types";
import { byId, esc, openFormModal, setInlineMsg, toast } from "./dom";

const UPD_LOG_KEY = "exilio_upd_log";

export interface OptionsContext {
  tab: SysTabId;
  deferredInstall: (() => Promise<void>) | null;
  onGoHome: () => void;
  onAfterImport: () => void;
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
  const dbStats = getPoe2dbStats();
  const gu = s.googleUser;
  const canDrive = Boolean(googleSync.token);
  const logs = getUpdateLogs();
  const lastLog = logs[0] ? ` · ${logs[0].slice(1, 17)}` : "";

  host.innerHTML = `
    <div class="subpage-head">
      <button type="button" class="btn-back" data-go-home>${esc(tr(lang, "backHud"))}</button>
      <h2>⚙️ ${esc(tr(lang, "options"))}</h2>
    </div>

    <div class="opt-tabs" role="tablist" aria-label="Categorias de opções">
      <button type="button" role="tab" data-stab="options" aria-pressed="${ctx.tab === "options"}" aria-selected="${ctx.tab === "options"}"><span>⚙️</span><span>${esc(tr(lang, "options"))}</span></button>
      <button type="button" role="tab" data-stab="connections" aria-pressed="${ctx.tab === "connections"}" aria-selected="${ctx.tab === "connections"}"><span>🔌</span><span>${esc(tr(lang, "connections"))}</span></button>
      <button type="button" role="tab" data-stab="data" aria-pressed="${ctx.tab === "data"}" aria-selected="${ctx.tab === "data"}"><span>💾</span><span>${esc(tr(lang, "data"))}</span></button>
      <button type="button" role="tab" data-stab="account" aria-pressed="${ctx.tab === "account"}" aria-selected="${ctx.tab === "account"}"><span>☁️</span><span>${esc(tr(lang, "account"))}</span></button>
    </div>

    <div id="stab-options" role="tabpanel" ${ctx.tab !== "options" ? "hidden" : ""}>
      <div class="opt-group-title">Preferências</div>
      <div class="opt-group">
        <div class="opt-item">
          <div><strong>Idioma</strong><small>Interface PT-BR ou EN</small></div>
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
          <div><strong>Botão flutuante de navegação</strong><small>Mostrar/ocultar menu inferior esquerdo</small></div>
          <button type="button" class="sw-toggle" id="sw-nav" role="switch" aria-checked="${s.showNav}" aria-label="Botão flutuante"></button>
        </div>
        <div class="opt-item">
          <div><strong>Traduzir itens (PT-BR)</strong><small>Converte termos básicos de PoE2</small></div>
          <button type="button" class="sw-toggle" id="sw-pt" role="switch" aria-checked="${s.translateItems}" aria-label="Traduzir itens"></button>
        </div>
      </div>

      <div class="opt-group-title">App &amp; Atualização</div>
      <div class="opt-group">
        <div class="opt-item">
          <div><strong>Atualizações do app</strong><small id="upd-status">Cache ativo · ${APP_VERSION}${esc(lastLog)}</small></div>
          <div class="row" style="gap:6px;flex:none">
            <button type="button" id="btn-check-upd" class="btn-sm">Verificar</button>
            <button type="button" id="btn-force-upd" class="btn-sm" title="Limpar cache e recarregar">Recarregar</button>
          </div>
        </div>
        <div class="opt-item">
          <div><strong>Instalar como App (PWA)</strong><small>Android: ⋮ → Tela inicial · iOS: Compartilhar</small></div>
          <button type="button" id="btn-install" class="btn-sm" ${ctx.deferredInstall ? "" : "hidden"}>Instalar</button>
        </div>
      </div>
      <p id="inst-msg" class="msg" role="status"></p>

      <details class="opt-acc" open>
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
            <small class="mut">Registro local de verificações</small>
            <button type="button" id="btn-clear-upd-log" class="btn-xs">Limpar log</button>
          </div>
          <div class="upd-event-log">
            ${logs.length ? logs.map(l => `<div>${esc(l)}</div>`).join("") : `<div>Nenhuma verificação registrada ainda.</div>`}
          </div>
        </div>
      </details>

      <div class="opt-group-title">Atalhos do Personagem</div>
      <div class="opt-group">
        <button type="button" class="opt-link-row" data-open-view="char" data-open-ctab="attrs">
          <span><strong>⚔️ ${esc(tr(lang, "char"))} &amp; ${esc(tr(lang, "attrsTab"))}</strong><small>Defesas, resistências, atributos e ascendência</small></span>
          <span class="chev" aria-hidden="true">›</span>
        </button>
        <button type="button" class="opt-link-row" data-open-view="char" data-open-ctab="campaign">
          <span><strong>🏆 ${esc(tr(lang, "campTab"))} &amp; Buffs (%)</strong><small>Atos 1–6, pós-campanha e escolhas</small></span>
          <span class="chev" aria-hidden="true">›</span>
        </button>
      </div>

      <footer class="sys-footer">
        <b>Exílio ${APP_VERSION}</b> · TypeScript + Vite · IA: Orio · PWA offline
      </footer>
    </div>

    <div id="stab-connections" role="tabpanel" ${ctx.tab !== "connections" ? "hidden" : ""}>
      <div class="opt-group-title">Fontes Conectadas &amp; DBs</div>
      <div class="hub-grid">
        ${s.connections.map(c => `
          <div class="hub-tile ${c.enabled ? "on" : ""}">
            <div class="hub-top">
              <span class="hub-ico">${uiIc(c.id === "ninja" ? "sync" : c.id === "pob" ? "wp" : c.id === "json" ? "gear" : "jewel")}</span>
              <span class="dot ${c.enabled ? "on" : ""}"></span>
            </div>
            <div class="hub-name">${esc(c.name)}</div>
            <div class="hub-sub">${esc(c.kind)} · ${c.enabled ? "Ativo" : "Off"}</div>
          </div>`).join("")}
      </div>
      <div class="row" style="margin-bottom:8px">
        <button type="button" id="btn-sync-all" class="btn-sm">Sincronizar ativas</button>
        <button type="button" id="btn-add-db" class="btn-sm">+ Adicionar DB</button>
      </div>
      <p id="cst" class="msg" role="status"></p>

      <div class="opt-group-title">poe2db.net / Imagens dos Itens</div>
      <div class="opt-group" style="padding:12px">
        <div class="opt-item" style="padding-top:0">
          <div>
            <strong>Buscar fotos automaticamente</strong>
            <small>${dbStats.total ? `${dbStats.withImg}/${dbStats.total} itens com imagem carregada` : "Importe uma build para buscar imagens"}</small>
          </div>
          <button type="button" class="sw-toggle" id="sw-poe2db-img" role="switch" aria-checked="${s.poe2db.autoImages}" aria-label="Buscar fotos"></button>
        </div>
        <div class="row" style="margin-top:6px">
          <button type="button" id="btn-poe2db-fetch" class="btn-sm">🔄 Buscar imagens</button>
          <button type="button" id="btn-poe2db-clear" class="btn-sm">Limpar cache</button>
          <a class="btn-sm btn-link" href="${lang === "en" ? "https://poe2db.tw/us/" : "https://poe2db.tw/br/"}" target="_blank" rel="noopener">Abrir poe2db</a>
        </div>
        <details class="opt-sub-acc">
          <summary>⚙️ Proxy CORS opcional (avançado)</summary>
          <div class="field" style="margin-top:6px">
            <label for="poe2db-proxy">URL de proxy CORS para consulta HTML/JSON</label>
            <input id="poe2db-proxy" value="${esc(s.poe2db.proxy)}" placeholder="https://seu-worker.workers.dev/?url=">
          </div>
          <div class="row" style="margin-top:6px">
            <button type="button" id="btn-save-proxy" class="btn-sm">Salvar proxy</button>
          </div>
        </details>
        <p id="poe2db-msg" class="msg" role="status"></p>
      </div>

      <details class="opt-acc">
        <summary>🔧 Gerenciar seletores das fontes</summary>
        <div class="opt-acc-body" style="padding-top:8px">
          ${s.connections.map(c => `
            <div class="conn-row">
              <div class="conn-meta"><strong>${esc(c.name)}</strong><small>${esc(c.kind)}${c.url ? ` · ${esc(c.url)}` : ""}</small></div>
              <button type="button" class="sw-toggle" data-cid="${esc(c.id)}" role="switch" aria-checked="${c.enabled}" aria-label="${esc(c.name)}"></button>
            </div>`).join("")}
        </div>
      </details>

      <div class="opt-group-title">Importação Externa (poe.ninja / PoB)</div>
      <details class="opt-acc" open>
        <summary>📋 Sincronizar código PoB</summary>
        <div class="opt-acc-body">
          <p class="mut" style="margin:8px 0 4px;font-size:.86rem">Cole o código PoB do poe.ninja para atualizar atributos, itens, gemas e árvore.</p>
          <p style="margin:4px 0 8px"><a href="${esc(prof.ninjaUrl || "https://poe.ninja/pt-br/poe2/")}" target="_blank" rel="noopener">${esc(tr(lang, "openNinja"))}</a></p>
          <input id="pob" autocomplete="off" placeholder="Cole o código do PoB aqui" style="width:100%">
          <div class="row" style="margin-top:8px">
            <button type="button" id="btn-parse-pob" class="btn-sm btn-primary">Ler código PoB</button>
            <button type="button" id="btn-clear-pob" class="btn-sm">Limpar</button>
          </div>
          <p id="fst" class="msg" role="status"></p>
        </div>
      </details>

      <details class="opt-acc">
        <summary>🏆 Importar recompensas do poe.ninja (PT/EN)</summary>
        <div class="opt-acc-body">
          <p class="mut" style="margin:8px 0 4px;font-size:.86rem">Cole o texto da seção "Recompensas de missão / Quest rewards" para marcar automaticamente.</p>
          <textarea id="ninja-text" rows="3" style="width:100%;margin-top:4px" placeholder="Ex.: Relíquia do Clã do Sol, Head of the Winter Wolf..."></textarea>
          <div class="row" style="margin-top:8px">
            <button type="button" id="btn-parse-ninja" class="btn-sm btn-primary">Reconhecer bônus</button>
          </div>
          <p id="nst" class="msg" role="status"></p>
        </div>
      </details>

      <p class="opt-hint">Arquivos <b>.JSON</b> ficam centralizados na aba <button type="button" class="inline-link" data-jump-tab="data">💾 ${esc(tr(lang, "data"))}</button>.</p>
    </div>

    <div id="stab-data" role="tabpanel" ${ctx.tab !== "data" ? "hidden" : ""}>
      <div class="opt-group-title">Backup &amp; Arquivo .JSON</div>
      <div class="opt-group">
        <div class="opt-item">
          <div><strong>Backup local (.JSON)</strong><small>${esc(tr(lang, "localSave"))}</small></div>
          <div class="row" style="gap:6px">
            <button type="button" id="btn-export" class="btn-sm">Exportar</button>
            <button type="button" id="btn-import" class="btn-sm">Importar</button>
            <input id="import-file" type="file" accept=".json,application/json" hidden>
          </div>
        </div>
      </div>
      <div class="dropzone" id="json-drop">
        <strong>Toque para escolher arquivo .JSON</strong><br>
        <small class="mut">Backup do Exílio ou export de personagem</small>
      </div>
      <input id="quick-json-file" type="file" accept=".json,application/json" hidden>
      <p id="bkp-msg" class="msg" role="status"></p>

      <div class="opt-group-title">Histórico &amp; Pontos Salvos</div>
      <div class="opt-group" style="padding:12px">
        <div class="row">
          <button type="button" id="undo" class="btn-sm" ${s.undo.length ? "" : "disabled"}>Voltar</button>
          <button type="button" id="redo" class="btn-sm" ${s.redo.length ? "" : "disabled"}>Avançar</button>
          <button type="button" id="save-point" class="btn-sm">Criar ponto</button>
        </div>
        <div style="margin-top:8px">
          ${s.points.map((p, i) => `<div class="row" style="margin-top:6px"><span class="mut" style="flex:1;font-size:.82rem">${esc(p.n)}</span><button type="button" class="btn-xs" data-restore-point="${i}">Restaurar</button></div>`).join("")}
        </div>
      </div>

      <div class="opt-group-title">Google Drive (Sync na nuvem)</div>
      <div class="opt-group" style="padding:12px">
        <p class="mut" style="margin:0 0 8px;font-size:.85rem">Sincroniza seus perfis na pasta privada do app no Drive (<code>appDataFolder</code>).</p>
        <div class="row">
          <button type="button" id="btn-drive-save" class="btn-sm" ${canDrive ? "" : "disabled"}>Salvar no Drive</button>
          <button type="button" id="btn-drive-load" class="btn-sm" ${canDrive ? "" : "disabled"}>Carregar do Drive</button>
        </div>
        <p id="drive-msg" class="msg" role="status">${canDrive ? "Google Drive conectado e pronto!" : "Conecte sua conta Google na aba Conta para habilitar."}</p>
      </div>
    </div>

    <div id="stab-account" role="tabpanel" ${ctx.tab !== "account" ? "hidden" : ""}>
      <div class="opt-group-title">Conta Google</div>
      <div class="opt-group" style="padding:12px">
        <div class="g-account-card">
          <div class="g-avatar" aria-hidden="true">
            ${gu?.picture ? `<img src="${esc(gu.picture)}" alt="" referrerpolicy="no-referrer">` : (gu ? esc(gu.name[0]?.toUpperCase() || "G") : "G")}
          </div>
          <div class="g-meta">
            <strong>${esc(gu ? gu.name : "Não conectado")}</strong>
            <small>${esc(gu ? (gu.email || "Conta conectada") : "Conecte para sincronizar no Google Drive")}</small>
          </div>
          <button type="button" id="btn-google-login" class="btn-sm btn-primary">${gu ? "Reconectar" : "Conectar"}</button>
        </div>
        ${gu ? `<div class="row" style="margin-top:8px"><button type="button" id="btn-google-logout" class="btn-sm danger-outline">Desconectar</button></div>` : ""}
        <div class="field" style="margin-top:10px">
          <label for="g-client-id">Google OAuth2 Client ID</label>
          <input id="g-client-id" value="${esc(googleSync.getClientId())}" placeholder="xxxxx.apps.googleusercontent.com" autocomplete="off">
        </div>
        <div class="row" style="margin-top:8px">
          <button type="button" id="btn-google-save-id" class="btn-sm">Salvar Client ID</button>
        </div>
        <p id="g-msg" class="msg" role="status"></p>
      </div>

      <div class="opt-group-title">Configuração &amp; Privacidade</div>
      <div class="opt-group">
        <details class="opt-acc" style="margin:0;border:0;background:transparent">
          <summary>📘 Como conectar o Google OAuth2 (1 min)</summary>
          <div class="opt-acc-body">
            <ol class="mut" style="margin:6px 0 8px;padding-left:18px;font-size:.84rem;line-height:1.45">
              <li>Acesse o <b>Google Cloud Console</b> → APIs e Serviços → Credenciais.</li>
              <li>Ative a <b>Google Drive API</b>.</li>
              <li>Crie um <b>ID do cliente OAuth</b> (Aplicativo da Web).</li>
              <li>Em <i>Origens JavaScript autorizadas</i>, adicione:<br><code class="code-pill">${esc(location.origin)}</code></li>
              <li>Cole o Client ID acima e toque em <b>Conectar</b>.</li>
            </ol>
            <p class="mut" style="margin:0;font-size:.8rem">Escopos: <code>openid profile email</code> + <code>drive.appdata</code>.</p>
          </div>
        </details>
      </div>
      <p class="opt-hint">Dados do personagem e resistências ficam em <button type="button" class="inline-link" data-open-view="char" data-open-ctab="attrs">⚔️ ${esc(tr(lang, "char"))}</button>.</p>
    </div>
  `;

  // Drag & drop JSON
  const dz = byId("json-drop");
  const quickFile = byId<HTMLInputElement>("quick-json-file");
  if (dz && quickFile) {
    dz.onclick = () => quickFile.click();
    dz.ondragover = e => { e.preventDefault(); dz.style.borderColor = "var(--gold)"; };
    dz.ondragleave = () => { dz.style.borderColor = ""; };
    dz.ondrop = e => {
      e.preventDefault();
      dz.style.borderColor = "";
      const f = e.dataTransfer?.files?.[0];
      if (f) void importFile(f, ctx);
    };
    quickFile.onchange = () => {
      const f = quickFile.files?.[0];
      if (f) void importFile(f, ctx);
      quickFile.value = "";
    };
  }
  const impFile = byId<HTMLInputElement>("import-file");
  if (impFile) {
    impFile.onchange = () => {
      const f = impFile.files?.[0];
      if (f) void importFile(f, ctx);
      impFile.value = "";
    };
  }
  const pobInput = byId<HTMLInputElement>("pob");
  if (pobInput) {
    pobInput.oninput = () => {
      if (pobInput.value.length > 200) void readPoBCode(pobInput.value, ctx);
    };
  }
}

async function importFile(file: File, ctx: OptionsContext): Promise<void> {
  try {
    const msg = store.importJson(await file.text());
    toast(msg, "ok");
    if (store.state.poe2db.autoImages) void fetchAllEquippedImages(false);
    ctx.onAfterImport();
  } catch (err) {
    setInlineMsg("bkp-msg", err instanceof Error ? err.message : "Arquivo JSON inválido.", "err");
  }
}

async function readPoBCode(raw: string, ctx: OptionsContext): Promise<void> {
  if (!raw || raw.trim().length < 20) {
    setInlineMsg("fst", "Cole um código PoB válido.", "warn");
    return;
  }
  setInlineMsg("fst", "Lendo código PoB…");
  try {
    const xml = await decompressPoB(raw);
    const rec = store.active();
    const parsed = analyzePoBXml(xml, rec.char, rec.profile.resPenalty);
    store.change(r => {
      r.char = parsed;
      if (!r.profile.name || r.profile.name === "Novo Exilado") {
        r.profile.name = parsed.classe ? `${parsed.classe} Nv.${parsed.nivel}` : "Exilado";
      }
      r.profile.league = parsed.liga || r.profile.league;
      r.hist = [...r.hist, { nivel: parsed.nivel, vida: parsed.vida, data: parsed.data }].slice(-20);
    });
    toast("Ficha PoB atualizada!", "ok");
    if (store.state.poe2db.autoImages) void fetchAllEquippedImages(false);
    ctx.onAfterImport();
  } catch (err) {
    setInlineMsg("fst", err instanceof Error ? err.message : "Erro ao ler código PoB.", "err");
  }
}

export function bindOptionsEvents(ctx: OptionsContext): void {
  const host = byId("p-sys");
  if (!host) return;

  host.addEventListener("click", async e => {
    const target = e.target as HTMLElement;
    const stab = target.closest<HTMLElement>("[data-stab]");
    if (stab?.dataset.stab) { ctx.tab = stab.dataset.stab as SysTabId; renderOptions(ctx); return; }
    const jump = target.closest<HTMLElement>("[data-jump-tab]");
    if (jump?.dataset.jumpTab) { ctx.tab = jump.dataset.jumpTab as SysTabId; renderOptions(ctx); return; }
    const langBtn = target.closest<HTMLElement>("[data-set-lang]");
    if (langBtn?.dataset.setLang) {
      store.setState(s => { s.lang = langBtn.dataset.setLang as "pt" | "en"; });
      return;
    }
    if (target.id === "sw-gfx") { store.setState(s => { s.lite = !s.lite; }); return; }
    if (target.id === "sw-nav") { store.setState(s => { s.showNav = !s.showNav; }); return; }
    if (target.id === "sw-pt") { store.setState(s => { s.translateItems = !s.translateItems; }); return; }
    if (target.id === "sw-poe2db-img") { store.setState(s => { s.poe2db.autoImages = !s.poe2db.autoImages; }); return; }

    const cidBtn = target.closest<HTMLElement>("[data-cid]");
    if (cidBtn?.dataset.cid) {
      const id = cidBtn.dataset.cid;
      store.setState(s => {
        s.connections = s.connections.map(c => c.id === id ? { ...c, enabled: !c.enabled } : c);
      });
      return;
    }

    if (target.id === "btn-install" && ctx.deferredInstall) { await ctx.deferredInstall(); return; }
    if (target.id === "btn-check-upd") {
      setInlineMsg("inst-msg", "Verificando nova versão...");
      if (!("serviceWorker" in navigator)) {
        pushUpdateLog("Service Worker indisponível.");
        renderOptions(ctx);
        setInlineMsg("inst-msg", "Service Worker indisponível.", "warn");
        return;
      }
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
          if (reg.waiting) {
            pushUpdateLog("Nova versão encontrada — aplicando...");
            reg.waiting.postMessage({ type: "SKIP_WAITING" });
            toast("Atualizando para a nova versão...", "ok");
            window.setTimeout(() => window.location.reload(), 350);
            return;
          }
        }
        pushUpdateLog(`Verificado: já em ${APP_VERSION}.`);
        renderOptions(ctx);
        setInlineMsg("inst-msg", `Você já está na versão mais recente (${APP_VERSION}).`, "ok");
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
    if (target.id === "btn-clear-upd-log") {
      localStorage.removeItem(UPD_LOG_KEY);
      renderOptions(ctx);
      return;
    }

    if (target.id === "btn-add-db") {
      const data = await openFormModal("Adicionar fonte / DB", [
        { id: "name", label: "Nome da DB", placeholder: "Ex.: Maxroll, Craft of Exile", required: true },
        { id: "url", label: "URL base (opcional)", placeholder: "https://..." }
      ], "Adicionar");
      if (!data?.name) return;
      store.setState(s => {
        s.connections.push({
          id: `db_${Date.now()}`,
          name: data.name,
          kind: "DB Personalizada",
          url: data.url,
          enabled: true,
          status: "Ativa"
        });
      });
      toast(`Fonte "${data.name}" adicionada!`, "ok");
      return;
    }

    if (target.id === "btn-sync-all") {
      const activeNames = store.state.connections.filter(c => c.enabled).map(c => c.name);
      if (store.state.poe2db.autoImages && store.active().char.hasData) {
        const res = await fetchAllEquippedImages(false);
        setInlineMsg("cst", `Fontes ativas: ${activeNames.join(", ")} · Fotos: ${res.found}/${res.total}.`, "ok");
      } else {
        setInlineMsg("cst", activeNames.length ? `Fontes prontas: ${activeNames.join(", ")}.` : "Nenhuma fonte ativada.", activeNames.length ? "ok" : "warn");
      }
      return;
    }

    if (target.id === "btn-poe2db-fetch") {
      setInlineMsg("poe2db-msg", "Buscando imagens no poe2db.tw...");
      const res = await fetchAllEquippedImages(true);
      setInlineMsg("poe2db-msg", res.total ? `Concluído: ${res.found}/${res.total} fotos carregadas.` : "Importe uma build primeiro.", res.found ? "ok" : "warn");
      return;
    }
    if (target.id === "btn-poe2db-clear") {
      clearPoe2dbCache();
      toast("Cache de imagens limpo.", "ok");
      return;
    }
    if (target.id === "btn-save-proxy") {
      const val = byId<HTMLInputElement>("poe2db-proxy")?.value.trim() ?? "";
      store.setState(s => { s.poe2db.proxy = val; });
      toast("Proxy CORS salvo.", "ok");
      return;
    }

    if (target.id === "btn-parse-pob") {
      const raw = byId<HTMLInputElement>("pob")?.value ?? "";
      await readPoBCode(raw, ctx);
      return;
    }
    if (target.id === "btn-clear-pob") {
      const inp = byId<HTMLInputElement>("pob");
      if (inp) inp.value = "";
      setInlineMsg("fst", "");
      return;
    }
    if (target.id === "btn-parse-ninja") {
      const txt = byId<HTMLTextAreaElement>("ninja-text")?.value ?? "";
      if (!txt.trim()) { setInlineMsg("nst", "Cole o texto do poe.ninja primeiro.", "warn"); return; }
      const { updated, matched } = matchNinjaRewards(txt, store.active().quests);
      store.change(rec => { rec.quests = updated; });
      setInlineMsg("nst", matched ? `${matched} recompensa(s) reconhecida(s) e marcada(s)!` : "Nenhuma recompensa reconhecida (tente PT ou EN).", matched ? "ok" : "warn");
      return;
    }

    if (target.id === "btn-export") { store.exportJson(); toast("Backup JSON exportado!", "ok"); return; }
    if (target.id === "btn-import") { byId<HTMLInputElement>("import-file")?.click(); return; }
    if (target.id === "undo") { store.undo(); return; }
    if (target.id === "redo") { store.redo(); return; }
    if (target.id === "save-point") { store.createPoint(); toast("Ponto salvo criado!", "ok"); return; }
    const restoreBtn = target.closest<HTMLElement>("[data-restore-point]");
    if (restoreBtn?.dataset.restorePoint !== undefined) {
      store.restorePoint(Number(restoreBtn.dataset.restorePoint));
      toast("Ponto restaurado!", "ok");
      return;
    }

    if (target.id === "btn-google-save-id") {
      const cid = byId<HTMLInputElement>("g-client-id")?.value ?? "";
      googleSync.saveClientId(cid);
      setInlineMsg("g-msg", cid.trim() ? "Client ID salvo localmente!" : "Client ID limpo.", cid.trim() ? "ok" : "warn");
      return;
    }
    if (target.id === "btn-google-login") {
      const cid = byId<HTMLInputElement>("g-client-id")?.value ?? "";
      setInlineMsg("g-msg", "Abrindo login Google...");
      try {
        const user = await googleSync.connect(cid);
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
      setInlineMsg("drive-msg", "Enviando backup...");
      try { await googleSync.saveBackup(); setInlineMsg("drive-msg", "Backup salvo no Google Drive!", "ok"); }
      catch (err) { setInlineMsg("drive-msg", err instanceof Error ? err.message : "Erro no Drive.", "err"); }
      return;
    }
    if (target.id === "btn-drive-load") {
      setInlineMsg("drive-msg", "Baixando backup...");
      try { const msg = await googleSync.loadBackup(); toast(msg, "ok"); setInlineMsg("drive-msg", msg, "ok"); }
      catch (err) { setInlineMsg("drive-msg", err instanceof Error ? err.message : "Erro no Drive.", "err"); }
    }
  });
}
