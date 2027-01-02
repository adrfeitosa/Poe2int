import { autoDetectCampaignFromStats, calcPoE2ResPenalty } from "../data/campaign";
import { APP_CHANGELOG, APP_VERSION } from "../data/changelog";
import { tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { DEFAULT_LEAGUE } from "../data/slots";
import { DEFAULT_FARM_EX_PER_HOUR } from "../services/economy";
import { googleSync } from "../services/google";
import { orio } from "../services/orio";
import {
  analyzePoBXml,
  decompressPoB,
  extractAccountFromNinjaUrl,
  extractLeagueFromUrl,
  extractNameFromNinjaUrl,
  matchNinjaRewards
} from "../services/parser";
import { store } from "../services/store";
import { getRepoeMeta, isRepoeLoaded } from "../services/repoe";
import { checkLatestApkRelease, formatBytesMb, isNativeApk, RELEASES_PAGE_URL, type ApkReleaseInfo } from "../services/updater";
import type { BudgetTier, GoalPreset, OrioPersona, SysTabId } from "../types";
import { backHudBtn, byId, esc, setInlineMsg, toast } from "./dom";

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
  const ggg = s.ggg;
  const gu = s.googleUser;
  const oc = s.orio;
  const canDrive = Boolean(googleSync.token);
  const logs = getUpdateLogs();
  const lastLog = logs[0] ? ` · ${logs[0].slice(1, 17)}` : "";
  const nativeApk = isNativeApk();
  const runtimeLabel = nativeApk ? "APK Android (HTTP nativo · sem CORS)" : "PWA Web";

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
          <div><strong>Traduzir itens e gemas (PT-BR)</strong><small>Converte nomes, reforços e mods básicos</small></div>
          <button type="button" class="sw-toggle" id="sw-pt" role="switch" aria-checked="${s.translateItems}" aria-label="Traduzir itens e gemas"></button>
        </div>
      </div>

      <div class="opt-group-title">App &amp; Atualização</div>
      <div class="opt-group">
        <div class="opt-item">
          <div><strong>Atualizações do app</strong><small id="upd-status">${esc(runtimeLabel)} · ${APP_VERSION}${esc(lastLog)}</small></div>
          <div class="row" style="gap:6px;flex:none">
            <button type="button" id="btn-check-upd" class="btn-sm">Verificar</button>
            <button type="button" id="btn-force-upd" class="btn-sm" title="Limpar cache e recarregar">Recarregar</button>
          </div>
        </div>
        <div class="opt-item" id="apk-release-row">
          <div><strong>APK Android (GitHub Releases)</strong><small>Atualização direta sem Play Store</small></div>
          <a class="btn-sm btn-link" href="${esc(RELEASES_PAGE_URL)}" target="_blank" rel="noopener">Releases</a>
        </div>
        <div class="opt-item">
          <div><strong>Instalar como App (PWA)</strong><small>Android: ⋮ → Tela inicial · iOS: Compartilhar</small></div>
          <button type="button" id="btn-install" class="btn-sm" ${ctx.deferredInstall && !nativeApk ? "" : "hidden"}>Instalar</button>
        </div>
      </div>
      <div id="apk-upd-box" hidden></div>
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

      <div class="opt-group-title">Créditos</div>
      <div class="opt-group">
        <div class="credits-card">
          <div class="credits-icon" aria-hidden="true">✦</div>
          <div class="credits-body">
            <strong>Idealizado &amp; desenvolvido por</strong>
            <div class="credits-authors">
              <span class="badge gold">DriiFeitosa (adrfeitosa)</span>
              <span class="credits-plus">+</span>
              <span class="badge ok">Antigravity (IA)</span>
            </div>
            <small>Arquitetura, curadoria PoE2, engenharia e agente Orio em parceria.</small>
          </div>
        </div>
      </div>

      <footer class="sys-footer">
        <b>Exílio ${APP_VERSION}</b> · Feito por <b>DriiFeitosa</b> &amp; <b>Antigravity (IA)</b><br>
        Fontes: poe.ninja, API oficial GGG &amp; repoe-fork/poe2 (MIT) · IA: Orio
      </footer>
    </div>

    <div id="stab-agent" role="tabpanel" ${ctx.tab !== "agent" ? "hidden" : ""}>
      <div class="opt-group-title">Agente Orio · Inteligência PoE2</div>
      <div class="opt-group" style="padding:12px">
        <div class="stack">
          <div class="field">
            <label for="orio-cfg-mode">Motor padrão ao abrir o chat</label>
            <select id="orio-cfg-mode">
              <option value="local" ${oc.defaultMode === "local" ? "selected" : ""}>Local (offline + repoe-fork/poe2)</option>
              <option value="gemini" ${oc.defaultMode === "gemini" ? "selected" : ""}>Gemini IA (Helium + Busca Web)</option>
            </select>
          </div>
          <div class="field">
            <label for="orio-cfg-persona">Estilo de resposta (Personalidade)</label>
            <select id="orio-cfg-persona">
              <option value="economist" ${oc.persona === "economist" ? "selected" : ""}>Economista (foco custo-benefício &amp; preços)</option>
              <option value="direct" ${oc.persona === "direct" ? "selected" : ""}>Direto (tático e resumido)</option>
              <option value="detailed" ${oc.persona === "detailed" ? "selected" : ""}>Detalhista (explica sinergias e escalonamento)</option>
            </select>
          </div>
          <div class="field">
            <label for="orio-cfg-goal">Objetivo da build (Preset)</label>
            <select id="orio-cfg-goal">
              <option value="balanced" ${(oc.goalPreset || "balanced") === "balanced" ? "selected" : ""}>Balanceado (cap 75% · Caos 30%+)</option>
              <option value="league_start" ${oc.goalPreset === "league_start" ? "selected" : ""}>League Start (econômico &amp; buffs grátis)</option>
              <option value="zoom_mapper" ${oc.goalPreset === "zoom_mapper" ? "selected" : ""}>Zoom Mapper (Move Speed &amp; filtro rígido)</option>
              <option value="boss_killer" ${oc.goalPreset === "boss_killer" ? "selected" : ""}>Boss Killer (single-target &amp; Caos 50%+)</option>
              <option value="hc_tank" ${oc.goalPreset === "hc_tank" ? "selected" : ""}>HC Tank (EHP máximo &amp; Caos 60%+)</option>
            </select>
          </div>
          <div class="field">
            <label for="orio-cfg-farm">Ritmo médio de farm (Exalted / hora)</label>
            <input id="orio-cfg-farm" type="number" min="1" max="5000" step="1" value="${esc(oc.farmRateExPerHour || DEFAULT_FARM_EX_PER_HOUR)}">
            <small class="mut">Usado para estimar tempo de farm dos upgrades (~${((oc.farmRateExPerHour || DEFAULT_FARM_EX_PER_HOUR) / Math.max(1, s.economy.divineToEx)).toFixed(2)} Div/h).</small>
          </div>
          <div class="field">
            <label for="orio-cfg-budget">Orçamento padrão no Trade</label>
            <select id="orio-cfg-budget">
              <option value="budget" ${oc.defaultBudget === "budget" ? "selected" : ""}>Econômico (1–15 Exalted)</option>
              <option value="mid" ${oc.defaultBudget === "mid" ? "selected" : ""}>Custo-benefício (15–60 Exalted)</option>
              <option value="endgame" ${oc.defaultBudget === "endgame" ? "selected" : ""}>Endgame (60+ Exalted)</option>
            </select>
          </div>
          <div class="field">
            <label for="orio-cfg-key">Chave Gemini API (opcional p/ busca na web)</label>
            <input id="orio-cfg-key" type="password" autocomplete="off" value="${esc(orio.getSessionKey())}" placeholder="AIza...">
            <small class="mut">Sem chave, o Orio roda 100% local com dados reais do <code>repoe-fork/poe2</code>.</small>
          </div>
          <div class="opt-item" style="padding:6px 0">
            <div><strong>Lembrar chave neste aparelho</strong><small>Desligado: mantém só durante a sessão</small></div>
            <button type="button" class="sw-toggle" id="sw-orio-persist" role="switch" aria-checked="${oc.persistKey}" aria-label="Lembrar chave Gemini"></button>
          </div>
          <div class="row">
            <button type="button" id="btn-orio-save-key" class="btn-sm btn-primary">Salvar chave</button>
            <button type="button" id="btn-orio-open-chat" class="btn-sm">✦ Abrir chat</button>
          </div>
        </div>
      </div>

      <div class="opt-group-title">Sugestões Automáticas</div>
      <div class="opt-group">
        <div class="opt-item">
          <div><strong>Alertar resistências fora do cap</strong><small>Destaca Fogo/Gelo/Raio &lt;75% na auditoria</small></div>
          <button type="button" class="sw-toggle" id="sw-orio-res" role="switch" aria-checked="${oc.autoAlertRes}" aria-label="Alertar resistências"></button>
        </div>
        <div class="opt-item">
          <div><strong>Sugerir gemas &amp; combos</strong><small>Reforços compatíveis e metas da comunidade</small></div>
          <button type="button" class="sw-toggle" id="sw-orio-gems" role="switch" aria-checked="${oc.autoSuggestGems}" aria-label="Sugerir gemas"></button>
        </div>
        <div class="opt-item">
          <div><strong>Sugerir joias na Árvore</strong><small>Recomenda mods e bases p/ sua classe</small></div>
          <button type="button" class="sw-toggle" id="sw-orio-jewels" role="switch" aria-checked="${oc.autoSuggestJewels}" aria-label="Sugerir joias"></button>
        </div>
        <div class="opt-item">
          <div><strong>Mostrar conversão Exalted / Divine</strong><small>Estimativas de preço no Trade e comparador</small></div>
          <button type="button" class="sw-toggle" id="sw-orio-conv" role="switch" aria-checked="${oc.showConversions}" aria-label="Mostrar conversões"></button>
        </div>
      </div>

      <div class="opt-group-title">Ações do Agente</div>
      <div class="opt-group">
        <div class="opt-item">
          <div><strong>Copiar resumo da build</strong><small>Gera relatório pronto para colar ou compartilhar</small></div>
          <button type="button" id="btn-orio-copy-audit" class="btn-sm">Copiar</button>
        </div>
        <div class="opt-item">
          <div><strong>Limpar histórico do chat</strong><small>Remove mensagens atuais do Orio</small></div>
          <button type="button" id="btn-orio-clear-hist" class="btn-sm danger-outline">Limpar</button>
        </div>
      </div>
    </div>

    <div id="stab-connections" role="tabpanel" ${ctx.tab !== "connections" ? "hidden" : ""}>
      <div class="opt-group-title">Fontes Oficiais &amp; Estáticas</div>
      <div class="hub-grid">
        <div class="hub-tile on">
          <div class="hub-top">
            <span class="hub-ico">${uiIc("sync")}</span>
            <span class="dot ${store.active().char.source === "ninja" ? "on" : ""}"></span>
          </div>
          <div class="hub-name">poe.ninja</div>
          <div class="hub-sub">Build, PoB, DPS das gemas &amp; árvore</div>
        </div>
        <div class="hub-tile on">
          <div class="hub-top">
            <span class="hub-ico">${uiIc("shield")}</span>
            <span class="dot ${store.active().char.source === "ggg" ? "on" : ""}"></span>
          </div>
          <div class="hub-name">API oficial GGG</div>
          <div class="hub-sub">Equipamentos, ícones, gemas &amp; árvore</div>
        </div>
        <div class="hub-tile on hub-tile-wide">
          <div class="hub-top">
            <span class="hub-ico">${uiIc("jewel")}</span>
            <span class="dot ${isRepoeLoaded() ? "on" : ""}"></span>
          </div>
          <div class="hub-name">repoe-fork/poe2 ${getRepoeMeta()?.version ? `<span class="badge gold">${esc(getRepoeMeta()!.version)}</span>` : ""}</div>
          <div class="hub-sub">${getRepoeMeta()
            ? `${getRepoeMeta()!.counts.items.toLocaleString("pt-BR")} itens · ${getRepoeMeta()!.counts.gems.toLocaleString("pt-BR")} gemas · ${getRepoeMeta()!.counts.treeNodes.toLocaleString("pt-BR")} nós (MIT · ícones .webp &amp; PT-BR)`
            : "Ícones .webp, traduções PT-BR e nós da árvore (MIT)"}</div>
        </div>
      </div>

      <div class="opt-group-title">1. poe.ninja (PoB / Export)</div>
      <div class="opt-group" style="padding:12px">
        <div class="field">
          <label for="ninja-url-input">Link do personagem no poe.ninja</label>
          <input id="ninja-url-input" value="${esc(prof.ninjaUrl)}" placeholder="https://poe.ninja/pt-br/poe2/profile/.../character/...">
        </div>
        <div class="row" style="margin-top:8px">
          <button type="button" id="btn-save-ninja-url" class="btn-sm">Salvar link</button>
          <a class="btn-sm btn-link" href="${esc(prof.ninjaUrl || "https://poe.ninja/pt-br/poe2/")}" target="_blank" rel="noopener">${esc(tr(lang, "openNinja"))}</a>
        </div>

        <details class="opt-sub-acc" open style="margin-top:10px">
          <summary>📋 Colar código PoB (do poe.ninja)</summary>
          <div class="field" style="margin-top:6px">
            <input id="pob" autocomplete="off" placeholder="Cole o código PoB copiado do poe.ninja">
          </div>
          <div class="row" style="margin-top:8px">
            <button type="button" id="btn-parse-pob" class="btn-sm btn-primary">Ler PoB</button>
            <button type="button" id="btn-clear-pob" class="btn-sm">Limpar</button>
          </div>
          <p id="fst" class="msg" role="status"></p>
        </details>

        <details class="opt-sub-acc">
          <summary>📄 Colar resposta JSON do poe.ninja</summary>
          <div class="field" style="margin-top:6px">
            <textarea id="ninja-json" rows="3" placeholder="Cole o JSON do personagem exportado do poe.ninja..."></textarea>
          </div>
          <div class="row" style="margin-top:6px">
            <button type="button" id="btn-parse-ninja-json" class="btn-sm btn-primary">Importar do poe.ninja</button>
          </div>
          <p id="njst" class="msg" role="status"></p>
        </details>

        <details class="opt-sub-acc">
          <summary>🏆 Recompensas de missão (PT / EN)</summary>
          <div class="field" style="margin-top:6px">
            <textarea id="ninja-text" rows="2" placeholder="Cole o texto de recompensas de missão do poe.ninja..."></textarea>
          </div>
          <div class="row" style="margin-top:6px">
            <button type="button" id="btn-parse-ninja" class="btn-sm">Reconhecer bônus</button>
          </div>
          <p id="nst" class="msg" role="status"></p>
        </details>
      </div>

      <div class="opt-group-title">2. API Oficial da GGG (Path of Exile 2)</div>
      <div class="opt-group" style="padding:12px">
        <div class="stack">
          <div class="field">
            <label for="ggg-account">Conta GGG (ex.: Nome#1234)</label>
            <input id="ggg-account" value="${esc(ggg.accountName)}" placeholder="Conta#1234">
          </div>
          <div class="field">
            <label for="ggg-char">Nome do personagem</label>
            <input id="ggg-char" value="${esc(ggg.characterName)}" placeholder="SeuPersonagem">
          </div>
          <div class="field">
            <label for="ggg-league">Liga</label>
            <input id="ggg-league" value="${esc(ggg.league || DEFAULT_LEAGUE)}">
          </div>
          <div class="field">
            <label for="ggg-proxy">Proxy CORS/OAuth (opcional para busca direta)</label>
            <input id="ggg-proxy" value="${esc(ggg.proxyUrl)}" placeholder="https://seu-worker.workers.dev/?url=">
            <small class="mut">Navegadores bloqueiam chamadas diretas sem CORS para <code>pathofexile.com/api</code>. Sem proxy, cole o JSON oficial da API logo abaixo.</small>
          </div>
          <div class="row">
            <button type="button" id="btn-ggg-save" class="btn-sm">Salvar config GGG</button>
            <button type="button" id="btn-ggg-fetch" class="btn-sm btn-primary">Buscar na API GGG</button>
          </div>
          <p id="ggg-msg" class="msg" role="status"></p>
        </div>

        <details class="opt-sub-acc" style="margin-top:10px">
          <summary>📄 Colar resposta JSON oficial da GGG</summary>
          <div class="field" style="margin-top:6px">
            <textarea id="ggg-json" rows="3" placeholder="Cole o JSON retornado por /api/character/{nome}..."></textarea>
          </div>
          <div class="row" style="margin-top:6px">
            <button type="button" id="btn-parse-ggg-json" class="btn-sm btn-primary">Ler JSON da GGG</button>
          </div>
          <p id="ggg-json-msg" class="msg" role="status"></p>
        </details>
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
            <small>${esc(gu ? (gu.email || "Conta conectada") : "Conecte para sincronizar seus dados no Google Drive")}</small>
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
          <button type="button" id="btn-drive-save" class="btn-sm" ${canDrive ? "" : "disabled"}>Salvar na nuvem</button>
          <button type="button" id="btn-drive-load" class="btn-sm" ${canDrive ? "" : "disabled"}>Carregar da nuvem</button>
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

      <div class="opt-group-title">Armazenamento Local</div>
      <div class="opt-group">
        <div class="opt-item">
          <div><strong>Resetar dados locais</strong><small>Apaga perfis salvos neste aparelho</small></div>
          <button type="button" id="btn-clear-local" class="btn-sm danger-outline">Limpar</button>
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
      // PoB XML já exporta resistências líquidas com penalidade do PoE2 aplicada
      r.profile.resPenalty = parsed.resIncludesPenalty ? 0 : calcPoE2ResPenalty(parsed.nivel);
      const auto = autoDetectCampaignFromStats(parsed, r.quests);
      r.quests = auto.updated;
      autoAdded = auto.added;
      r.hist = [...r.hist, { nivel: parsed.nivel, vida: parsed.vida, dps: parsed.fullDps, source: "ninja" as const, data: parsed.data }].slice(-20);
    });
    toast(autoAdded ? `Atualizado via poe.ninja (+${autoAdded} marcos de campanha)!` : "Personagem atualizado via poe.ninja!", "ok");
    ctx.onAfterImport();
  } catch (err) {
    setInlineMsg("fst", err instanceof Error ? err.message : "Erro ao ler código PoB.", "err");
  }
}

export function bindOptionsEvents(ctx: OptionsContext): void {
  const host = byId("p-sys");
  if (!host) return;

  host.addEventListener("change", e => {
    const target = e.target as HTMLSelectElement;
    if (target.id === "orio-cfg-mode") {
      store.setState(s => { s.orio.defaultMode = target.value === "gemini" ? "gemini" : "local"; });
      return;
    }
    if (target.id === "orio-cfg-persona") {
      store.setState(s => { s.orio.persona = target.value as OrioPersona; });
      return;
    }
    if (target.id === "orio-cfg-goal") {
      store.setState(s => { s.orio.goalPreset = target.value as GoalPreset; });
      return;
    }
    if (target.id === "orio-cfg-farm") {
      const n = Math.max(1, Math.min(5000, Math.round(Number(target.value) || DEFAULT_FARM_EX_PER_HOUR)));
      store.setState(s => { s.orio.farmRateExPerHour = n; });
      return;
    }
    if (target.id === "orio-cfg-budget") {
      store.setState(s => { s.orio.defaultBudget = target.value as BudgetTier; });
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

    // Agente Orio
    if (target.id === "sw-orio-persist") {
      const existing = orio.getSessionKey();
      store.setState(s => { s.orio.persistKey = !s.orio.persistKey; });
      if (existing) orio.setSessionKey(existing);
      return;
    }
    if (target.id === "sw-orio-res") { store.setState(s => { s.orio.autoAlertRes = !s.orio.autoAlertRes; }); return; }
    if (target.id === "sw-orio-gems") { store.setState(s => { s.orio.autoSuggestGems = !s.orio.autoSuggestGems; }); return; }
    if (target.id === "sw-orio-jewels") { store.setState(s => { s.orio.autoSuggestJewels = !s.orio.autoSuggestJewels; }); return; }
    if (target.id === "sw-orio-conv") { store.setState(s => { s.orio.showConversions = !s.orio.showConversions; }); return; }
    if (target.id === "btn-orio-save-key") {
      const k = byId<HTMLInputElement>("orio-cfg-key")?.value ?? "";
      orio.setSessionKey(k);
      toast(k.trim() ? "Chave Gemini salva!" : "Chave Gemini limpa.", k.trim() ? "ok" : "warn");
      return;
    }
    if (target.id === "btn-orio-open-chat") {
      byId<HTMLButtonElement>("orio-fab")?.click();
      return;
    }
    if (target.id === "btn-orio-copy-audit") {
      const report = orio.localReply("audit", store.state.orio.defaultBudget).text.replace(/\*\*/g, "");
      navigator.clipboard?.writeText(report)
        .then(() => toast("Resumo copiado!", "ok"))
        .catch(() => toast("Não foi possível copiar.", "warn"));
      return;
    }
    if (target.id === "btn-orio-clear-hist") {
      orio.history = [];
      const log = byId("orio-log");
      if (log) log.innerHTML = "";
      toast("Histórico do Orio limpo.", "ok");
      return;
    }

    // Atualização SW & GitHub Releases (APK Android)
    if (target.id === "btn-install" && ctx.deferredInstall) { await ctx.deferredInstall(); return; }
    if (target.id === "btn-check-upd") {
      setInlineMsg("inst-msg", "Verificando nova versão (SW + GitHub Releases)...");
      let swUpdated = false;
      try {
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
          setInlineMsg("inst-msg", `Nova versão ${rel.tag} disponível em GitHub Releases!`, "ok");
        } else if (!swUpdated) {
          if (box) box.hidden = true;
          pushUpdateLog(`Verificado: já em ${APP_VERSION}${rel ? ` (Release: ${rel.tag})` : ""}.`);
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
    if (target.id === "btn-parse-ninja-json") {
      const txt = byId<HTMLTextAreaElement>("ninja-json")?.value.trim() ?? "";
      if (!txt) { setInlineMsg("njst", "Cole o JSON do poe.ninja primeiro.", "warn"); return; }
      try {
        const msg = store.applySourceJson(txt, "ninja");
        toast(msg, "ok");
        ctx.onAfterImport();
      } catch (err) {
        setInlineMsg("njst", err instanceof Error ? err.message : "JSON do poe.ninja inválido.", "err");
      }
      return;
    }
    if (target.id === "btn-parse-ninja") {
      const txt = byId<HTMLTextAreaElement>("ninja-text")?.value ?? "";
      if (!txt.trim()) { setInlineMsg("nst", "Cole o texto do poe.ninja primeiro.", "warn"); return; }
      const { updated, matched } = matchNinjaRewards(txt, store.active().quests);
      store.change(rec => { rec.quests = updated; });
      setInlineMsg("nst", matched ? `${matched} recompensa(s) reconhecida(s)!` : "Nenhuma recompensa reconhecida (tente PT ou EN).", matched ? "ok" : "warn");
      return;
    }

    // API oficial da GGG
    if (target.id === "btn-ggg-save") {
      store.setState(s => {
        s.ggg.accountName = byId<HTMLInputElement>("ggg-account")?.value.trim() ?? "";
        s.ggg.characterName = byId<HTMLInputElement>("ggg-char")?.value.trim() ?? "";
        s.ggg.league = byId<HTMLInputElement>("ggg-league")?.value.trim() || DEFAULT_LEAGUE;
        s.ggg.proxyUrl = byId<HTMLInputElement>("ggg-proxy")?.value.trim() ?? "";
      });
      setInlineMsg("ggg-msg", "Configuração da API GGG salva!", "ok");
      return;
    }
    if (target.id === "btn-ggg-fetch") {
      const acc = byId<HTMLInputElement>("ggg-account")?.value.trim() ?? "";
      const ch = byId<HTMLInputElement>("ggg-char")?.value.trim() ?? "";
      const proxy = byId<HTMLInputElement>("ggg-proxy")?.value.trim() ?? "";
      if (!ch) { setInlineMsg("ggg-msg", "Informe o nome do personagem.", "warn"); return; }
      store.setState(s => {
        s.ggg.accountName = acc;
        s.ggg.characterName = ch;
        s.ggg.proxyUrl = proxy;
      });
      const canDirect = isNativeApk();
      if (!proxy && !canDirect) {
        setInlineMsg("ggg-msg", "No navegador, configure um proxy CORS/OAuth acima ou cole o JSON oficial abaixo. No APK Android a consulta é direta.", "warn");
        return;
      }
      setInlineMsg("ggg-msg", canDirect && !proxy ? "Consultando API oficial da GGG diretamente (HTTP nativo)..." : "Consultando API oficial da GGG...");
      try {
        const apiUrl = `https://www.pathofexile.com/api/character/${encodeURIComponent(ch)}`;
        const res = await fetch(proxy ? proxy + encodeURIComponent(apiUrl) : apiUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status} da API GGG.`);
        const msg = store.applySourceJson(await res.text(), "ggg");
        toast(msg, "ok");
        ctx.onAfterImport();
      } catch (err) {
        setInlineMsg("ggg-msg", err instanceof Error ? err.message : "Falha ao consultar API GGG.", "err");
      }
      return;
    }
    if (target.id === "btn-parse-ggg-json") {
      const txt = byId<HTMLTextAreaElement>("ggg-json")?.value.trim() ?? "";
      if (!txt) { setInlineMsg("ggg-json-msg", "Cole o JSON oficial da GGG primeiro.", "warn"); return; }
      try {
        const msg = store.applySourceJson(txt, "ggg");
        toast(msg, "ok");
        ctx.onAfterImport();
      } catch (err) {
        setInlineMsg("ggg-json-msg", err instanceof Error ? err.message : "JSON da GGG inválido.", "err");
      }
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
