import { computeCampaignSummary } from "../data/campaign";
import { translatePtText, tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { RARITY_COLOR } from "../data/slots";
import { clamp, store } from "../services/store";
import { byId, esc } from "./dom";

export function renderTree(): void {
  const host = byId("p-tree");
  if (!host) return;

  const lang = store.state.lang;
  const isPt = lang === "pt" && store.state.translateItems;
  const rec = store.active();
  const c = rec.char;
  const tree = c.tree;
  const camp = computeCampaignSummary(rec.quests);

  const totalNodes = tree.totalNodes ?? c.passivas;
  const ascPts = tree.ascPoints ?? c.ascPoints ?? (rec.asc.length ? rec.asc.length * 2 : null);
  const ascPct = ascPts !== null ? clamp(Math.round((ascPts / 8) * 100), 0, 100) : 0;
  const sourceBadge = c.source === "ggg"
    ? `<span class="badge ok">API Oficial GGG</span>`
    : c.source === "ninja"
      ? `<span class="badge gold">poe.ninja</span>`
      : `<span class="badge warn">${esc(tr(lang, "noData"))}</span>`;

  const externalUrl = rec.profile.ninjaUrl || tree.url || "";

  if (!c.hasData) {
    host.innerHTML = `
      <div class="subpage-head">
        <button type="button" class="btn-back" data-go-home>${esc(tr(lang, "backHud"))}</button>
        <h2>🌳 ${esc(tr(lang, "tree"))}</h2>
      </div>
      <section>
        <div class="hero-empty">
          <strong>Nenhuma árvore carregada</strong>
          <p>Sincronize seu personagem pelo <b>poe.ninja</b> ou pela <b>API oficial da GGG</b> para ver nós passivos, ascendência, pontos de arma, keystones e joias da árvore.</p>
          <button type="button" class="btn-sm btn-primary" data-open-view="sys" data-open-tab="connections">${esc(tr(lang, "syncSourcesBtn"))}</button>
        </div>
      </section>
    `;
    return;
  }

  host.innerHTML = `
    <div class="subpage-head">
      <button type="button" class="btn-back" data-go-home>${esc(tr(lang, "backHud"))}</button>
      <h2>🌳 ${esc(tr(lang, "tree"))}</h2>
    </div>

    <section>
      <div class="char-banner">
        <div class="hero-crest">${uiIc("star")}</div>
        <div class="char-banner-info">
          <b>${esc(rec.profile.name)}</b>
          <small>${esc(c.classe || tr(lang, "noClass"))} · Nv.${esc(c.nivel ?? "–")} · ${esc(rec.profile.league)}</small>
        </div>
        ${sourceBadge}
      </div>

      <div class="tiles">
        <div class="tile">${uiIc("star")}<b>${esc(totalNodes ?? "–")}</b><span>${esc(tr(lang, "passives"))}</span></div>
        <div class="tile">${uiIc("trophy")}<b>${esc(ascPts ?? "–")}/8</b><span>${esc(tr(lang, "ascTitle"))}</span></div>
        <div class="tile">${uiIc("wp")}<b>${esc(tree.weaponSet1Pts ?? "–")} / ${esc(tree.weaponSet2Pts ?? "–")}</b><span>Set I / II</span></div>
        <div class="tile">${uiIc("flag")}<b>${camp.points}/24</b><span>Pts Campanha</span></div>
        <div class="tile">${uiIc("jewel")}<b>${c.joias.length}</b><span>${esc(tr(lang, "jewels"))}</span></div>
        ${tree.masteries !== null ? `<div class="tile">${uiIc("spirit")}<b>${esc(tree.masteries)}</b><span>Masteries</span></div>` : ""}
      </div>

      <div style="margin-top:10px">
        <div class="hero-camp-top"><span>Progresso de Ascendência</span><b>${ascPct}%</b></div>
        <div class="prog-track"><div class="prog-fill" style="width:${ascPct}%"></div></div>
      </div>

      ${externalUrl ? `
        <div class="row" style="margin-top:10px">
          <a class="btn-sm btn-link" href="${esc(externalUrl)}" target="_blank" rel="noopener">🌳 ${esc(tr(lang, "openNinja"))}</a>
          <button type="button" class="btn-sm" data-open-view="sys" data-open-tab="connections">🔄 Atualizar</button>
        </div>` : ""}
    </section>

    <section>
      <h2>${esc(tr(lang, "ascTitle"))}</h2>
      ${rec.asc.length
        ? rec.asc.map(a => `
          <div class="asc-card">
            <div class="asc-ico">${uiIc(a.icon || "star")}</div>
            <div class="asc-body">
              <div class="asc-head"><strong>${esc(a.name)}</strong><span class="badge">${esc(tr(lang, "ascTag"))}</span></div>
              ${a.effects.map(ef => `<p class="asc-eff">${esc(ef)}</p>`).join("")}
            </div>
          </div>`).join("")
        : `<p class="mut" style="margin:4px 0">Nenhuma passiva de ascendência detalhada nesta leitura. O <b>poe.ninja</b> (PoB) ou a <b>API da GGG</b> preenche automaticamente quando disponível.</p>`}
    </section>

    ${(tree.keystones.length || tree.notables.length) ? `
      <section>
        <h2>Keystones &amp; Notáveis</h2>
        ${tree.keystones.length ? `<h3>Keystones</h3><div class="buff-chips">${tree.keystones.map(k => `<span class="buff-chip gold-chip">◆ ${esc(k)}</span>`).join("")}</div>` : ""}
        ${tree.notables.length ? `<h3>Notáveis (${tree.notables.length})</h3><div class="buff-chips">${tree.notables.slice(0, 24).map(n => `<span class="buff-chip">${esc(n)}</span>`).join("")}</div>` : ""}
      </section>` : ""}

    <section>
      <h2>${esc(tr(lang, "jewels"))} na Árvore <span class="badge">${c.joias.length}</span></h2>
      ${c.joias.length
        ? c.joias.map(j => `
          <div class="tree-jewel-card" style="--r:${RARITY_COLOR[j.r]}">
            <div class="tj-ico">${j.iconUrl ? `<img src="${esc(j.iconUrl)}" alt="" referrerpolicy="no-referrer">` : uiIc("jewel")}</div>
            <div class="tj-body">
              <strong style="color:${RARITY_COLOR[j.r]}">${esc(isPt ? translatePtText(j.n) : j.n)}</strong>
              ${j.b ? `<small class="mut">${esc(isPt ? translatePtText(j.b) : j.b)}</small>` : ""}
              ${j.m.length ? `<ul>${j.m.slice(0, 5).map(m => `<li>${esc(isPt ? translatePtText(m) : m)}</li>`).join("")}</ul>` : ""}
            </div>
          </div>`).join("")
        : `<p class="mut" style="margin:4px 0">Nenhuma joia soquetada na árvore nesta leitura.</p>`}
    </section>
  `;
}
