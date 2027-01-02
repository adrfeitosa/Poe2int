import { downloadTextFile } from "../services/filter-gen";
import { GOAL_PRESETS, orio } from "../services/orio";
import { store } from "../services/store";
import type { ActionLink, BudgetTier, OrioDownload } from "../types";
import { byId, esc, toast } from "./dom";

export interface OrioModalController {
  open: (preset?: string) => void;
  toggle: () => void;
  close: () => void;
  syncConfig: () => void;
}

const PERSONA_LABELS: Record<string, string> = {
  direct: "Direto",
  detailed: "Detalhista",
  economist: "Economista"
};

// Renderiza **negrito**, *itálico*, `código` e quebras de linha com escape seguro contra XSS
function formatOrioHtml(raw: string): string {
  const escaped = esc(raw);
  return escaped
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
    .replace(/`([^`\n]+)`/g, "<code>$1</code>")
    .replace(/\n/g, "<br>");
}

export function mountOrioModal(): OrioModalController {
  const modal = byId("orio-modal");
  if (!modal) {
    return { open: () => {}, toggle: () => {}, close: () => {}, syncConfig: () => {} };
  }

  let useGemini = store.state.orio.defaultMode === "gemini";
  let initialized = false;

  modal.innerHTML = `
    <div class="ai-head">
      <div>
        <div class="ai-head-title">
          <b>✦ Orio</b>
          <span id="orio-persona-badge" class="badge gold"></span>
          <span id="orio-goal-badge" class="badge ok"></span>
        </div>
        <small id="orio-mode-lbl" class="ai-sub">Inteligência local PoE2</small>
      </div>
      <div class="row" style="gap:4px">
        <button type="button" id="orio-mode-btn" class="btn-xs">Gemini IA</button>
        <button type="button" id="orio-clear-btn" class="btn-xs" title="Limpar conversa">🗑</button>
        <button type="button" id="orio-close-btn" class="btn-xs" aria-label="Fechar Orio">✕</button>
      </div>
    </div>
    <div class="ai-toolbar">
      <select id="orio-budget" aria-label="Orçamento de trade">
        <option value="budget">Econômico (1–15 Ex)</option>
        <option value="mid">Custo-benefício (15–60 Ex)</option>
        <option value="endgame">Endgame (60+ Ex)</option>
      </select>
      <select id="orio-slot" aria-label="Slot alvo">
        <option value="auto">Slot mais fraco (auto)</option>
        <option value="Boots">Botas</option>
        <option value="Ring">Anel</option>
        <option value="Belt">Cinto</option>
        <option value="Amulet">Amuleto</option>
        <option value="Helmet">Capacete</option>
        <option value="Body Armour">Peitoral</option>
        <option value="Gloves">Luvas</option>
        <option value="Weapon">Arma</option>
        <option value="Jewel">Joia</option>
      </select>
    </div>
    <div class="ai-actions">
      <button type="button" data-orio-preset="audit">🩺 Auditoria</button>
      <button type="button" data-orio-preset="trade">🛒 Upgrades</button>
      <button type="button" data-orio-preset="economy">💱 Preços</button>
      <button type="button" data-orio-preset="res">🛡️ Resist.</button>
      <button type="button" data-orio-preset="gems">💎 Gemas</button>
      <button type="button" data-orio-preset="jewels">💠 Joias</button>
      <button type="button" data-orio-preset="filter">🧹 Filtro</button>
      <button type="button" data-orio-preset="buffs">🏆 Buffs</button>
    </div>
    <div class="ai-key-row" id="orio-key-wrap" hidden>
      <input id="orio-key" type="password" autocomplete="off" placeholder="Chave Gemini API (veja Opções → Agente)">
      <button type="button" id="orio-key-save" class="btn-xs">Usar</button>
    </div>
    <div class="ai-log" id="orio-log" aria-live="polite"></div>
    <div class="ai-send-row">
      <textarea id="orio-input" rows="1" placeholder="Pergunte, busque único/keystone, converta moeda ou cole um item..."></textarea>
      <button type="button" id="orio-send" class="btn-primary">Enviar</button>
    </div>
  `;

  const syncConfig = (): void => {
    const cfg = store.state.orio;
    const budgetSel = byId<HTMLSelectElement>("orio-budget");
    if (budgetSel) budgetSel.value = cfg.defaultBudget;
    const personaBadge = byId("orio-persona-badge");
    if (personaBadge) personaBadge.textContent = PERSONA_LABELS[cfg.persona] ?? "Economista";
    const goalBadge = byId("orio-goal-badge");
    if (goalBadge) goalBadge.textContent = GOAL_PRESETS[cfg.goalPreset || "balanced"].short;
    const modeBtn = byId("orio-mode-btn");
    const modeLbl = byId("orio-mode-lbl");
    const keyWrap = byId("orio-key-wrap");
    if (modeBtn) modeBtn.textContent = useGemini ? "Modo local" : "Gemini IA";
    if (modeLbl) modeLbl.textContent = useGemini ? "Gemini Helium + Ferramentas Locais & Web" : "Orio Brain local + repoe-fork/poe2";
    if (keyWrap) keyWrap.hidden = !useGemini;
  };

  const renderReplyExtras = (container: HTMLElement, rawText: string, links?: ActionLink[], downloadFile?: OrioDownload): void => {
    const foot = document.createElement("div");
    foot.className = "ai-msg-foot";
    if (links?.length || downloadFile) {
      const box = document.createElement("div");
      box.className = "ai-card-links";
      if (downloadFile) {
        const dlBtn = document.createElement("button");
        dlBtn.type = "button";
        dlBtn.className = "ai-trade-btn ai-dl-btn";
        dlBtn.textContent = downloadFile.label;
        dlBtn.addEventListener("click", () => {
          downloadTextFile(downloadFile.filename, downloadFile.content);
          toast(`Filtro ${downloadFile.filename} baixado!`, "ok");
        });
        box.appendChild(dlBtn);
      }
      for (const l of links ?? []) {
        const a = document.createElement("a");
        a.className = "ai-trade-btn";
        a.href = l.url;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = l.label;
        box.appendChild(a);
      }
      foot.appendChild(box);
    }
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "ai-copy-btn";
    copyBtn.textContent = "Copiar";
    copyBtn.addEventListener("click", () => {
      navigator.clipboard?.writeText(rawText)
        .then(() => toast("Resposta copiada!", "ok"))
        .catch(() => toast("Não foi possível copiar.", "warn"));
    });
    foot.appendChild(copyBtn);
    container.appendChild(foot);
  };

  const append = (role: "user" | "orio", text: string, links?: ActionLink[], verdict?: string, downloadFile?: OrioDownload): HTMLElement => {
    const log = byId("orio-log")!;
    const div = document.createElement("div");
    div.className = `ai-msg ${role === "user" ? "usr" : "bot"} ${verdict ? `verdict-${verdict}` : ""}`;
    if (role === "orio") {
      const content = document.createElement("div");
      content.className = "ai-msg-body";
      content.innerHTML = formatOrioHtml(text);
      div.appendChild(content);
      if (text !== "Orio está analisando sua build e o mercado...") {
        renderReplyExtras(div, text, links, downloadFile);
      }
    } else {
      div.textContent = text;
    }
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  };

  const budget = (): BudgetTier => (byId<HTMLSelectElement>("orio-budget")?.value as BudgetTier) || store.state.orio.defaultBudget;
  const slot = (): string => byId<HTMLSelectElement>("orio-slot")?.value || "auto";

  const send = async (prompt: string, preset: string | null = null): Promise<void> => {
    const clean = prompt.trim();
    if (!clean) return;
    append("user", clean);
    const placeholder = useGemini && orio.getSessionKey() && preset !== "filter"
      ? append("orio", "Orio está analisando sua build e o mercado...")
      : null;
    if (placeholder) placeholder.classList.add("typing");
    const reply = await orio.ask(clean, preset, budget(), slot(), useGemini);
    if (placeholder) {
      placeholder.classList.remove("typing");
      placeholder.innerHTML = "";
      const content = document.createElement("div");
      content.className = "ai-msg-body";
      content.innerHTML = formatOrioHtml(reply.text);
      placeholder.appendChild(content);
      renderReplyExtras(placeholder, reply.text, reply.links, reply.downloadFile);
      const log = byId("orio-log");
      if (log) log.scrollTop = log.scrollHeight;
    } else {
      append("orio", reply.text, reply.links, reply.verdict, reply.downloadFile);
    }
  };

  const ensureGreeting = (): void => {
    if (initialized) return;
    initialized = true;
    const init = orio.localReply("audit", budget(), slot());
    append("orio", init.text, init.links, undefined, init.downloadFile);
  };

  const presetLabels: Record<string, string> = {
    audit: "Faça uma auditoria completa da minha build",
    trade: "Sugira upgrades bons e baratos no Trade",
    economy: "Mostre as cotações e estimativa de valores",
    res: "Como fechar minhas resistências?",
    buffs: "Quais buffs grátis ainda faltam?",
    gems: "Analise minhas gemas, reforços e combos",
    jewels: "Sugira melhorias e combinações de joias",
    filter: "Gerar meu Loot Filter (.filter) personalizado"
  };

  modal.addEventListener("click", e => {
    const target = e.target as HTMLElement;
    if (target.id === "orio-close-btn") { modal.hidden = true; return; }
    if (target.id === "orio-clear-btn") {
      orio.history = [];
      const log = byId("orio-log");
      if (log) log.innerHTML = "";
      initialized = false;
      ensureGreeting();
      return;
    }
    if (target.id === "orio-mode-btn") {
      useGemini = !useGemini;
      syncConfig();
      if (useGemini) byId<HTMLInputElement>("orio-key")!.value = orio.getSessionKey();
      return;
    }
    if (target.id === "orio-key-save") {
      const k = byId<HTMLInputElement>("orio-key")?.value ?? "";
      orio.setSessionKey(k);
      append("orio", k.trim() ? "**Chave salva!** Busca web com Gemini ativada." : "Chave limpa; usando motor local.");
      return;
    }
    const pBtn = target.closest<HTMLElement>("[data-orio-preset]");
    if (pBtn?.dataset.orioPreset) {
      const p = pBtn.dataset.orioPreset;
      void send(presetLabels[p] ?? "Analisar", p);
      return;
    }
    if (target.id === "orio-send") {
      const inp = byId<HTMLTextAreaElement>("orio-input");
      if (!inp) return;
      const val = inp.value;
      inp.value = "";
      void send(val, null);
    }
  });

  const inp = byId<HTMLTextAreaElement>("orio-input");
  inp?.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const val = inp.value;
      inp.value = "";
      void send(val, null);
    }
  });

  syncConfig();

  const open = (preset?: string): void => {
    useGemini = store.state.orio.defaultMode === "gemini";
    syncConfig();
    modal.hidden = false;
    byId("nav")!.hidden = true;
    byId("nav-fab")?.setAttribute("aria-expanded", "false");
    ensureGreeting();
    if (preset) {
      const label = preset.startsWith("skill:")
        ? `Quais reforços, DPS e combos funcionam em ${preset.slice(6)}?`
        : (presetLabels[preset] ?? preset);
      void send(label, preset);
    }
  };

  return {
    open,
    toggle: () => {
      if (modal.hidden) open();
      else modal.hidden = true;
    },
    close: () => { modal.hidden = true; },
    syncConfig
  };
}
