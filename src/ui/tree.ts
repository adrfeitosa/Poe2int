import { computeCampaignSummary } from "../data/campaign";
import { tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { store } from "../services/store";
import { byId, esc } from "./dom";

export function renderTree(): void {
  const host = byId("p-tree");
  if (!host) return;

  const lang = store.state.lang;
  const rec = store.active();
  const c = rec.char;
  const camp = computeCampaignSummary(rec.quests);

  host.innerHTML = `
    <div class="subpage-head">
      <button type="button" class="btn-back" data-go-home>${esc(tr(lang, "backHud"))}</button>
      <h2>🌳 ${esc(tr(lang, "tree"))}</h2>
    </div>
    <section>
      <h2>${esc(tr(lang, "tree"))} &amp; ${esc(tr(lang, "ascTitle"))}</h2>
      <div class="tiles">
        <div class="tile">${uiIc("star")}<b>${esc(c.passivas ?? "–")}</b><span>${esc(tr(lang, "passives"))}</span></div>
        <div class="tile">${uiIc("flag")}<b>${esc(c.nivel ?? "–")}</b><span>${esc(tr(lang, "level"))}</span></div>
        <div class="tile">${uiIc("trophy")}<b>${camp.points}/24</b><span>Pts Arma</span></div>
      </div>
      <p class="mut" style="margin:10px 0 8px">Os nós detalhados da árvore vêm do código PoB ou do link do poe.ninja.</p>
      <a class="btn-sm btn-link" href="${esc(rec.profile.ninjaUrl || "https://poe.ninja/pt-br/poe2/")}" target="_blank" rel="noopener">🌳 ${esc(tr(lang, "openNinja"))}</a>
    </section>
    ${rec.asc.length ? `
      <section>
        <h2>${esc(tr(lang, "ascTitle"))}</h2>
        ${rec.asc.map(a => `
          <div class="asc-card">
            <div class="asc-ico">${uiIc(a.icon || "star")}</div>
            <div class="asc-body">
              <div class="asc-head"><strong>${esc(a.name)}</strong><span class="badge">${esc(tr(lang, "ascTag"))}</span></div>
              ${a.effects.map(ef => `<p class="asc-eff">${esc(ef)}</p>`).join("")}
            </div>
          </div>`).join("")}
      </section>` : ""}
  `;
}
