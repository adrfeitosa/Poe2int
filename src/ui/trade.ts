import { translatePtText, tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { SLOTS } from "../data/slots";
import { analyzeWeakSlots, buildTradeUrl, comparePastedItem, looksLikePastedItem, ORIO_BUDGETS } from "../services/orio";
import { repoeItemIcon } from "../services/repoe";
import { store } from "../services/store";
import type { BudgetTier, OrioReply } from "../types";
import { byId, esc } from "./dom";

export interface TradeUiState {
  budget: BudgetTier;
  compareInput: string;
  compareResult: OrioReply | null;
}

export function renderTrade(ui: TradeUiState, onChange: () => void): void {
  const host = byId("buy");
  if (!host) return;

  const lang = store.state.lang;
  const isPt = lang === "pt" && store.state.translateItems;
  const rec = store.active();
  const c = rec.char;
  const pen = Number(rec.profile.resPenalty || 0);
  const eff = (v: number | null) => (v !== null ? v + pen : null);
  const rows: [string, number | null][] = [
    [tr(lang, "fire"), eff(c.fogo)],
    [tr(lang, "cold"), eff(c.gelo)],
    [tr(lang, "light"), eff(c.raio)]
  ];
  const miss = rows.filter((x): x is [string, number] => x[1] !== null && x[1] < 75);
  const weak = c.hasData ? analyzeWeakSlots(c).slice(0, 4) : [];
  const freeResBuffs = rec.quests.filter(q => !q.done && q.cat === "res").slice(0, 3);
  const bud = ORIO_BUDGETS[ui.budget];
  const mainTrade = buildTradeUrl(miss.length ? "Ring" : (weak[0]?.slot ?? "Boots"), rec.profile.league, ui.budget);

  host.innerHTML = `
    <div class="sec-head-row">
      <h2>🛒 ${esc(tr(lang, "buy"))} <span class="badge gold">✦ Orio</span></h2>
      <span class="badge">${esc(rec.profile.league)}</span>
    </div>

    <div class="trade-controls">
      <label class="field">
        <span class="mut" style="font-size:.78rem">Orçamento do Orio</span>
        <select id="trade-budget">
          ${(Object.entries(ORIO_BUDGETS) as [BudgetTier, typeof ORIO_BUDGETS.budget][]).map(([k, cfg]) =>
            `<option value="${k}" ${ui.budget === k ? "selected" : ""}>${esc(cfg.label)}</option>`
          ).join("")}
        </select>
      </label>
    </div>

    ${c.hasData ? `
      ${miss.length
        ? `<div class="cap-box"><strong>${esc(tr(lang, "capMiss"))}</strong> ${miss.map(([n, v]) => `${esc(n)} (${75 - v}%)`).join(" · ")}</div>`
        : `<div class="cap-box ok">${esc(tr(lang, "capOk"))}</div>`}

      ${freeResBuffs.length ? `
        <div class="cap-box" style="border-color:#e2b65c66">
          <strong>Antes de gastar Exalted:</strong> pegue grátis na campanha —
          ${freeResBuffs.map(q => `Ato ${q.act}: ${esc(q.name)} (${esc(q.eff)})`).join(" · ")}
        </div>` : ""}

      <h3>Slots com maior ganho custo-benefício (Orio)</h3>
      <div class="trade-slots-grid">
        ${weak.map(w => {
          const fallbackIco = SLOTS[w.slot]?.icon ?? "ring";
          const imgUrl = w.item?.iconUrl || repoeItemIcon(w.item?.n, w.item?.b, w.slot);
          const itemLabel = w.item ? (isPt ? translatePtText(w.item.n) : w.item.n) : "Slot vazio";
          return `
            <div class="trade-slot-card">
              <div class="ts-top">
                <strong>${esc(w.slot)}</strong>
                <span class="badge ${w.score < 80 ? "warn" : ""}">Score ${w.score}</span>
              </div>
              <div class="ts-item-row">
                <span class="ts-ico">${imgUrl ? `<img src="${esc(imgUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-trade-fb="${esc(fallbackIco)}">` : uiIc(fallbackIco)}</span>
                <small class="mut">${esc(itemLabel)}${w.issues.length ? ` · ${esc(w.issues.join(", "))}` : ""}</small>
              </div>
              <div class="row" style="gap:5px;margin-top:6px">
                <a class="ai-trade-btn" href="${esc(buildTradeUrl(w.slot, rec.profile.league, ui.budget))}" target="_blank" rel="noopener">🛒 Buscar (${bud.maxEx ? `≤${bud.maxEx} Ex` : "Endgame"})</a>
              </div>
            </div>`;
        }).join("")}
      </div>

      <h3>Buscas rápidas (${esc(bud.label)})</h3>
      <div class="row" style="gap:6px;margin-bottom:10px">
        ${(["Ring", "Boots", "Belt", "Amulet", "Body Armour", "Weapon"] as const).map(slot =>
          `<a class="btn-xs btn-link" href="${esc(buildTradeUrl(slot, rec.profile.league, ui.budget))}" target="_blank" rel="noopener">${esc(slot)}</a>`
        ).join("")}
      </div>

      <div class="trade-compare-box">
        <h3>✦ Comparador rápido de item (Orio)</h3>
        <textarea id="trade-cmp-input" rows="3" placeholder="Cole aqui o texto do item copiado do jogo ou do Trade2 (PT ou EN)...">${esc(ui.compareInput)}</textarea>
        <div class="row" style="margin-top:6px">
          <button type="button" id="btn-trade-cmp" class="btn-sm btn-primary">Comparar com equipado</button>
          <button type="button" id="btn-trade-cmp-clear" class="btn-sm">Limpar</button>
        </div>
        ${ui.compareResult ? `
          <div class="ai-msg bot verdict-${ui.compareResult.verdict ?? "even"}" style="margin-top:8px">
            ${esc(ui.compareResult.text)}
            ${ui.compareResult.links?.length ? `<div class="ai-card-links">${ui.compareResult.links.map(l => `<a class="ai-trade-btn" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join("")}</div>` : ""}
          </div>` : ""}
      </div>
    ` : `<p class="mut">${esc(tr(lang, "emptyHeroText"))}</p>`}

    <div class="row" style="margin-top:10px">
      <a class="btn-sm btn-link" href="${esc(mainTrade)}" target="_blank" rel="noopener">🛒 ${esc(tr(lang, "openTrade"))}</a>
      <button type="button" class="btn-sm" data-ask-orio="trade">${esc(tr(lang, "cheapUpgrades"))}</button>
    </div>
    <p class="opt-hint" style="text-align:left;margin-top:8px">${uiIc("star")} Dica do Orio: no Trade2 use <b>Weighted Sum</b> (Fogo/Gelo/Raio peso 1, All Res peso 3) para achar upgrades até 50% mais baratos.</p>
  `;

  host.querySelectorAll<HTMLImageElement>("img[data-trade-fb]").forEach(img => {
    img.addEventListener("error", () => {
      const wrap = document.createElement("span");
      wrap.innerHTML = uiIc(img.dataset.tradeFb || "ring");
      img.replaceWith(wrap.firstElementChild ?? wrap);
    }, { once: true });
  });

  byId<HTMLSelectElement>("trade-budget")?.addEventListener("change", e => {
    ui.budget = (e.target as HTMLSelectElement).value as BudgetTier;
    onChange();
  });

  byId("btn-trade-cmp")?.addEventListener("click", () => {
    const raw = byId<HTMLTextAreaElement>("trade-cmp-input")?.value.trim() ?? "";
    ui.compareInput = raw;
    if (!raw || !looksLikePastedItem(raw)) {
      ui.compareResult = { text: "Cole um texto completo de item (ex.: Rarity: Rare, mods de Vida/Resistências/Move Speed).", verdict: "even" };
    } else {
      ui.compareResult = comparePastedItem(raw, ui.budget);
    }
    onChange();
  });

  byId("btn-trade-cmp-clear")?.addEventListener("click", () => {
    ui.compareInput = "";
    ui.compareResult = null;
    onChange();
  });
}
