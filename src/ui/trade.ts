import { tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { buildTradeUrl } from "../services/orio";
import { store } from "../services/store";
import { byId, esc } from "./dom";

export function renderTrade(): void {
  const host = byId("buy");
  if (!host) return;

  const lang = store.state.lang;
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

  const mainTrade = buildTradeUrl(miss.length ? "Ring" : "Boots", rec.profile.league, "budget");

  host.innerHTML = `
    <h2>${esc(tr(lang, "buy"))}</h2>
    ${c.hasData
      ? `
        ${miss.length
          ? `<div class="cap-box"><strong>${esc(tr(lang, "capMiss"))}</strong> ${miss.map(([n, v]) => `${esc(n)} (${75 - v}%)`).join(" · ")}</div>`
          : `<div class="cap-box ok">${esc(tr(lang, "capOk"))}</div>`}
        ${c.compras.length
          ? c.compras.map(x => `<div class="buy ${x.priority === "high" ? "high" : ""}">${uiIc(x.icon)}<span>${esc(x.text)}</span></div>`).join("")
          : `<div class="buy ok">${uiIc("shield")}<span>${esc(tr(lang, "noBuy"))}</span></div>`}
      `
      : `<p class="mut">${esc(tr(lang, "emptyHeroText"))}</p>`}
    <div class="row" style="margin-top:8px">
      <a class="btn-sm btn-link" href="${esc(mainTrade)}" target="_blank" rel="noopener">🛒 ${esc(tr(lang, "openTrade"))}</a>
      <button type="button" class="btn-sm" data-ask-orio="trade">${esc(tr(lang, "cheapUpgrades"))}</button>
    </div>
  `;
}
