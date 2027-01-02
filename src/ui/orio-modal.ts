import { downloadTextFile } from "../services/filter-gen";
import { AI_PROVIDERS, orio } from "../services/orio";
import { store } from "../services/store";
import type { ActionLink, OrioDownload } from "../types";
import { byId, esc, toast } from "./dom";

export interface OrioModalController {
  open: (preset?: string) => void;
  toggle: () => void;
  close: () => void;
  syncConfig: () => void;
}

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

  let useExternalAi = store.state.orio.defaultMode === "gemini";
  let lastFocusedShown = "";
  let busy = false;

  modal.innerHTML = `
    <div class="ai-head">
      <div>
        <div class="ai-head-title">
          <b>✦ Orio</b>
          <span id="orio-focus-badge" class="badge gold" hidden></span>
        </div>
        <small id="orio-mode-lbl" class="ai-sub">Inteligência PoE2</small>
      </div>
      <div class="row" style="gap:4px">
        <button type="button" id="orio-mode-btn" class="btn-xs">IA Externa</button>
        <button type="button" id="orio-clear-btn" class="btn-xs" title="Limpar conversa">🗑</button>
        <button type="button" id="orio-close-btn" class="btn-xs" aria-label="Fechar Orio">✕</button>
      </div>
    </div>
    <div class="ai-actions">
      <button type="button" data-orio-preset="upgrades">⚡ Melhorias</button>
      <button type="button" data-orio-preset="gems">💎 Gemas</button>
      <button type="button" data-orio-preset="jewels">💠 Joias</button>
      <button type="button" data-orio-preset="res">🛡️ Resist.</button>
    </div>
    <div class="ai-key-row" id="orio-key-wrap" hidden>
      <input id="orio-key" type="password" autocomplete="off" placeholder="Chave API (veja Opções → Agente)">
      <button type="button" id="orio-key-save" class="btn-xs">Usar</button>
    </div>
    <div class="ai-log" id="orio-log" aria-live="polite"></div>
    <div class="ai-send-row">
      <textarea id="orio-input" rows="1" placeholder="Pergunte sobre itens, gemas, builds ou cole um item..."></textarea>
      <button type="button" id="orio-send" class="btn-primary">Enviar</button>
    </div>
  `;

  const syncConfig = (): void => {
    const modeBtn = byId("orio-mode-btn");
    const modeLbl = byId("orio-mode-lbl");
    const keyWrap = byId("orio-key-wrap");
    const keyInp = byId<HTMLInputElement>("orio-key");
    const focusBadge = byId("orio-focus-badge");
    const active = orio.getActiveProvider();
    const fallbackList = store.state.orio.fallbackEnabled !== false ? orio.listConfiguredProviders() : [];
    const effective = orio.hasProviderKey(active) ? active : (fallbackList[0] ?? active);
    const meta = AI_PROVIDERS[effective];
    const f = orio.getFocusedSkill();
    if (focusBadge) {
      focusBadge.hidden = !f;
      focusBadge.textContent = f ? f.name : "";
    }
    if (modeBtn) modeBtn.textContent = useExternalAi ? "Local" : meta.short;
    if (modeLbl) modeLbl.textContent = useExternalAi ? `${meta.short} + DB local` : "Especialista local · DB PoE2";
    if (keyWrap) keyWrap.hidden = !useExternalAi || effective === "proxy" || orio.hasProviderKey(effective);
    if (keyInp) keyInp.placeholder = `Chave ${meta.short} (${meta.keyPlaceholder || "API key"})`;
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
          toast(`Arquivo ${downloadFile.filename} baixado!`, "ok");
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
        .then(() => toast("Copiado!", "ok"))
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
      if (text !== "Orio está analisando...") {
        renderReplyExtras(div, text, links, downloadFile);
      }
    } else {
      div.textContent = text;
    }
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  };

  const send = async (prompt: string, preset: string | null = null): Promise<void> => {
    const clean = prompt.trim();
    if (!clean || busy) return;
    busy = true;
    try {
      append("user", clean);
      const hasAnyAi = orio.listConfiguredProviders().length > 0;
      const placeholder = useExternalAi && hasAnyAi
        ? append("orio", "Orio está analisando...")
        : null;
      if (placeholder) placeholder.classList.add("typing");
      const reply = await orio.ask(clean, preset, "budget", "auto", useExternalAi);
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
    } finally {
      busy = false;
    }
  };

  const ensureGreeting = (): void => {
    const log = byId("orio-log");
    if (!log) return;
    const focused = orio.getFocusedSkill();
    if (log.children.length === 0) {
      if (focused) {
        lastFocusedShown = focused.name;
        const reply = orio.localReply(`skill:${focused.name}`, "budget", "auto", focused.name);
        append("orio", reply.text, reply.links);
      } else {
        const rec = store.active();
        const greet = rec.char.hasData
          ? `Olá! Pronto para analisar **${rec.profile.name}** (${rec.char.classe || "Exilado"} Nv.${rec.char.nivel ?? "–"}). Escolha um atalho acima ou me pergunte diretamente.`
          : "Olá! Importe sua ficha em **Opções → Fontes** para eu sugerir melhorias baratas, gemas e joias.";
        append("orio", greet);
      }
    } else if (focused && focused.name !== lastFocusedShown) {
      // Usuário acabou de expandir uma nova gema na aba Gemas — mostra dicas dela uma única vez!
      lastFocusedShown = focused.name;
      const reply = orio.localReply(`skill:${focused.name}`, "budget", "auto", focused.name);
      append("orio", reply.text, reply.links);
    }
  };

  const presetLabels: Record<string, string> = {
    upgrades: "Encontre melhorias baratas com itens novos para minha classe",
    gems: "Sugira combinações de reforço (dano, área, cast e crítico)",
    jewels: "Recomende joias ideais para minha classe",
    res: "Como fechar minhas resistências gastando pouco?"
  };

  modal.addEventListener("click", e => {
    const target = e.target as HTMLElement;
    if (target.id === "orio-close-btn") { modal.hidden = true; return; }
    if (target.id === "orio-clear-btn") {
      orio.history = [];
      lastFocusedShown = "";
      const log = byId("orio-log");
      if (log) log.innerHTML = "";
      ensureGreeting();
      return;
    }
    if (target.id === "orio-mode-btn") {
      useExternalAi = !useExternalAi;
      syncConfig();
      const active = orio.getActiveProvider();
      if (useExternalAi && active !== "proxy") byId<HTMLInputElement>("orio-key")!.value = orio.getProviderKey(active);
      return;
    }
    if (target.id === "orio-key-save") {
      const active = orio.getActiveProvider();
      const k = byId<HTMLInputElement>("orio-key")?.value ?? "";
      orio.setProviderKey(active, k);
      syncConfig();
      append("orio", k.trim() ? `**Chave ${AI_PROVIDERS[active].short} salva!**` : "Chave limpa; modo local ativo.");
      return;
    }
    const pBtn = target.closest<HTMLElement>("[data-orio-preset]");
    if (pBtn?.dataset.orioPreset) {
      const p = pBtn.dataset.orioPreset;
      void send(presetLabels[p] ?? "Melhorias", p);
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
    useExternalAi = store.state.orio.defaultMode === "gemini";
    syncConfig();
    modal.hidden = false;
    byId("nav")!.hidden = true;
    byId("nav-fab")?.setAttribute("aria-expanded", "false");
    ensureGreeting();
    if (preset) {
      const label = preset.startsWith("skill:")
        ? `Quais combinações funcionam em ${preset.slice(6)}?`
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
