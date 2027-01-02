import { orio } from "../services/orio";
import type { ActionLink, BudgetTier } from "../types";
import { byId } from "./dom";

export interface OrioModalController {
  open: (preset?: string) => void;
  toggle: () => void;
  close: () => void;
}

export function mountOrioModal(): OrioModalController {
  const modal = byId("orio-modal");
  if (!modal) {
    return { open: () => {}, toggle: () => {}, close: () => {} };
  }

  let useGemini = false;
  let initialized = false;

  modal.innerHTML = `
    <div class="ai-head">
      <div>
        <b>✦ Orio</b>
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
      </select>
    </div>
    <div class="ai-actions">
      <button type="button" data-orio-preset="audit">🩺 Auditoria</button>
      <button type="button" data-orio-preset="trade">🛒 Upgrades</button>
      <button type="button" data-orio-preset="res">🛡️ Resistências</button>
      <button type="button" data-orio-preset="buffs">🏆 Buffs grátis</button>
      <button type="button" data-orio-preset="gems">💎 Gemas</button>
    </div>
    <div class="ai-key-row" id="orio-key-wrap" hidden>
      <input id="orio-key" type="password" autocomplete="off" placeholder="Chave Gemini API (só nesta sessão)">
      <button type="button" id="orio-key-save" class="btn-xs">Usar</button>
    </div>
    <div class="ai-log" id="orio-log" aria-live="polite"></div>
    <div class="ai-send-row">
      <textarea id="orio-input" rows="1" placeholder="Pergunte ao Orio ou cole um item para comparar..."></textarea>
      <button type="button" id="orio-send" class="btn-primary">Enviar</button>
    </div>
  `;

  const append = (role: "user" | "orio", text: string, links?: ActionLink[], verdict?: string): HTMLElement => {
    const log = byId("orio-log")!;
    const div = document.createElement("div");
    div.className = `ai-msg ${role === "user" ? "usr" : "bot"} ${verdict ? `verdict-${verdict}` : ""}`;
    div.textContent = text;
    if (links?.length) {
      const box = document.createElement("div");
      box.className = "ai-card-links";
      for (const l of links) {
        const a = document.createElement("a");
        a.className = "ai-trade-btn";
        a.href = l.url;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = l.label;
        box.appendChild(a);
      }
      div.appendChild(box);
    }
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  };

  const budget = (): BudgetTier => (byId<HTMLSelectElement>("orio-budget")?.value as BudgetTier) || "budget";
  const slot = (): string => byId<HTMLSelectElement>("orio-slot")?.value || "auto";

  const send = async (prompt: string, preset: string | null = null): Promise<void> => {
    const clean = prompt.trim();
    if (!clean) return;
    append("user", clean);
    const placeholder = useGemini && orio.getSessionKey()
      ? append("orio", "Orio está analisando sua build e o mercado...")
      : null;
    const reply = await orio.ask(clean, preset, budget(), slot(), useGemini);
    if (placeholder) {
      placeholder.textContent = reply.text;
      if (reply.links?.length) {
        const box = document.createElement("div");
        box.className = "ai-card-links";
        for (const l of reply.links) {
          const a = document.createElement("a");
          a.className = "ai-trade-btn";
          a.href = l.url;
          a.target = "_blank";
          a.rel = "noopener";
          a.textContent = l.label;
          box.appendChild(a);
        }
        placeholder.appendChild(box);
      }
      const log = byId("orio-log");
      if (log) log.scrollTop = log.scrollHeight;
    } else {
      append("orio", reply.text, reply.links, reply.verdict);
    }
  };

  const ensureGreeting = (): void => {
    if (initialized) return;
    initialized = true;
    const init = orio.localReply("audit", budget(), slot());
    append("orio", init.text, init.links);
  };

  const presetLabels: Record<string, string> = {
    audit: "Faça uma auditoria completa da minha build",
    trade: "Sugira upgrades bons e baratos no Trade",
    res: "Como fechar minhas resistências?",
    buffs: "Quais buffs grátis da campanha ainda faltam?",
    gems: "Analise minhas gemas e Espírito"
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
      byId("orio-key-wrap")!.hidden = !useGemini;
      byId("orio-mode-btn")!.textContent = useGemini ? "Modo local" : "Gemini IA";
      byId("orio-mode-lbl")!.textContent = useGemini ? "Gemini Helium + Busca Web" : "Inteligência local PoE2";
      if (useGemini) byId<HTMLInputElement>("orio-key")!.value = orio.getSessionKey();
      return;
    }
    if (target.id === "orio-key-save") {
      const k = byId<HTMLInputElement>("orio-key")?.value ?? "";
      orio.setSessionKey(k);
      append("orio", k.trim() ? "Chave salva apenas nesta sessão! Busca web ativada." : "Chave limpa; usando motor local.");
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

  const open = (preset?: string): void => {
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
    close: () => { modal.hidden = true; }
  };
}
