import { translatePtText, tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { RARITY_COLOR } from "../data/slots";
import { store } from "../services/store";
import { backHudBtn, byId, esc } from "./dom";

export function renderTree(): void {
  const host = byId("p-tree");
  if (!host) return;

  const lang = store.state.lang;
  const isPt = lang === "pt" && store.state.translateItems;
  const rec = store.active();
  const c = rec.char;
  const tree = c.tree;

  const totalNodes = tree.totalNodes ?? c.passivas;
  const ascPts = tree.ascPoints ?? c.ascPoints ?? (rec.asc.length ? rec.asc.length * 2 : null);
  const sourceBadge = c.source === "ggg"
    ? `<span class="badge ok">API GGG</span>`
    : c.source === "ninja"
      ? `<span class="badge gold">poe.ninja</span>`
      : `<span class="badge warn">${esc(tr(lang, "noData"))}</span>`;

  const externalUrl = rec.profile.ninjaUrl || tree.url || "";

  if (!c.hasData) {
    host.innerHTML = `
      <div class="subpage-head">
        ${backHudBtn(tr(lang, "backHud"))}
        <h2>🌳 ${esc(tr(lang, "tree"))}</h2>
      </div>
      <section>
        <div class="hero-empty">
          <strong>Nenhuma árvore carregada</strong>
          <p>Sincronize pelo <b>poe.ninja</b> ou <b>API oficial da GGG</b> para ver passivas, ascendência e joias.</p>
          <button type="button" class="btn-sm btn-primary" data-open-view="sys" data-open-tab="connections">${esc(tr(lang, "syncSourcesBtn"))}</button>
        </div>
      </section>
    `;
    return;
  }

  host.innerHTML = `
    <div class="subpage-head">
      ${backHudBtn(tr(lang, "backHud"))}
      <h2>🌳 ${esc(tr(lang, "tree"))}</h2>
    </div>

    <section class="tree-summary">
      <div class="tree-head-compact">
        <div class="tree-crest">${uiIc("star")}</div>
        <div class="tree-head-info">
          <b>${esc(rec.profile.name)}</b>
          <small>${esc(c.classe || tr(lang, "noClass"))} · Nv.${esc(c.nivel ?? "–")}</small>
        </div>
        ${sourceBadge}
      </div>

      <div class="tree-mini-grid">
        <div class="tree-stat">${uiIc("star")}<b>${esc(totalNodes ?? "–")}</b><span>${esc(tr(lang, "passives"))}</span></div>
        <div class="tree-stat">${uiIc("trophy")}<b>${esc(ascPts ?? "–")}/8</b><span>${esc(tr(lang, "ascTitle"))}</span></div>
        <div class="tree-stat">${uiIc("jewel")}<b>${c.joias.length}</b><span>${esc(tr(lang, "jewels"))}</span></div>
        ${tree.masteries !== null ? `<div class="tree-stat">${uiIc("spirit")}<b>${esc(tree.masteries)}</b><span>Masteries</span></div>` : ""}
      </div>

      ${externalUrl ? `
        <div class="tree-links">
          <a class="btn-xs btn-link" href="${esc(externalUrl)}" target="_blank" rel="noopener">🌳 ${esc(tr(lang, "openNinja"))}</a>
          <button type="button" class="btn-xs" data-open-view="sys" data-open-tab="connections">🔄 Atualizar</button>
        </div>` : ""}
    </section>

    <details class="opt-acc tree-acc">
      <summary>${uiIc("trophy")}<span>${esc(tr(lang, "ascTitle"))}</span><span class="badge">${rec.asc.length}</span></summary>
      <div class="opt-acc-body tree-acc-body">
        ${rec.asc.length
          ? rec.asc.map(a => `
            <div class="asc-card compact">
              <div class="asc-ico">${uiIc(a.icon || "star")}</div>
              <div class="asc-body">
                <strong>${esc(a.name)}</strong>
                ${a.effects.map(ef => `<p class="asc-eff">${esc(ef)}</p>`).join("")}
              </div>
            </div>`).join("")
          : `<p class="mut" style="margin:6px 0 0;font-size:.82rem">Nenhuma passiva detalhada nesta leitura.</p>`}
      </div>
    </details>

    ${(tree.keystones.length || tree.notables.length) ? `
      <details class="opt-acc tree-acc">
        <summary>${uiIc("star")}<span>Keystones &amp; Notáveis</span><span class="badge">${tree.keystones.length + tree.notables.length}</span></summary>
        <div class="opt-acc-body tree-acc-body">
          ${tree.keystones.length ? `<div class="buff-chips" style="margin-top:6px">${tree.keystones.map(k => `<span class="buff-chip gold-chip">◆ ${esc(k)}</span>`).join("")}</div>` : ""}
          ${tree.notables.length ? `<div class="buff-chips" style="margin-top:6px">${tree.notables.slice(0, 24).map(n => `<span class="buff-chip">${esc(n)}</span>`).join("")}</div>` : ""}
        </div>
      </details>` : ""}

    <details class="opt-acc tree-acc">
      <summary>${uiIc("jewel")}<span>${esc(tr(lang, "jewels"))} na Árvore</span><span class="badge">${c.joias.length}</span></summary>
      <div class="opt-acc-body tree-acc-body">
        ${c.joias.length
          ? c.joias.map(j => `
            <div class="tree-jewel-card compact" style="--r:${RARITY_COLOR[j.r]}">
              <div class="tj-ico">${j.iconUrl ? `<img src="${esc(j.iconUrl)}" alt="" referrerpolicy="no-referrer">` : uiIc("jewel")}</div>
              <div class="tj-body">
                <strong style="color:${RARITY_COLOR[j.r]}">${esc(isPt ? translatePtText(j.n) : j.n)}</strong>
                ${j.b ? `<small class="mut">${esc(isPt ? translatePtText(j.b) : j.b)}</small>` : ""}
                ${j.m.length ? `<ul>${j.m.slice(0, 4).map(m => `<li>${esc(isPt ? translatePtText(m) : m)}</li>`).join("")}</ul>` : ""}
              </div>
            </div>`).join("")
          : `<p class="mut" style="margin:6px 0 0;font-size:.82rem">Nenhuma joia soquetada nesta leitura.</p>`}
      </div>
    </details>
  `;
}
