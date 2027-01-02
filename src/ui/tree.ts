import { formatClassLabel, resolveClassMeta } from "../data/classes";
import { translatePtText, tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { RARITY_COLOR } from "../data/slots";
import { repoeItemIcon, resolveRepoeTreeIds } from "../services/repoe";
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
  const classMeta = resolveClassMeta(c.classe, c.baseClasse);
  const classLabel = formatClassLabel(classMeta, lang);

  const resolved = tree.nodeIds?.length ? resolveRepoeTreeIds(tree.nodeIds) : null;
  const ascItems = rec.asc.length
    ? rec.asc.map(a => ({ name: a.name, iconUrl: "", iconKey: a.icon || "star", effects: a.effects }))
    : (resolved?.ascNodes ?? []).map(n => ({
        name: isPt ? n.pt : n.en,
        iconUrl: n.icon,
        iconKey: "trophy",
        effects: isPt && n.pt !== n.en ? [n.en] : []
      }));

  const keystones = resolved?.keystones.length
    ? resolved.keystones.map(n => ({ label: isPt ? n.pt : n.en, icon: n.icon, title: n.en }))
    : tree.keystones.map(k => ({ label: k, icon: "", title: k }));

  const notables = resolved?.notables.length
    ? resolved.notables.map(n => ({ label: isPt ? n.pt : n.en, icon: n.icon, title: n.en }))
    : tree.notables.map(n => ({ label: n, icon: "", title: n }));

  const totalNodes = tree.totalNodes ?? c.passivas;
  const ascPts = tree.ascPoints ?? c.ascPoints ?? (ascItems.length ? Math.min(8, ascItems.length * 2) : null);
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
        <div class="tree-crest">${uiIc(classMeta.iconKey || "star")}</div>
        <div class="tree-head-info">
          <b>${esc(rec.profile.name)}</b>
          <small>${esc(classLabel || tr(lang, "noClass"))} · ${tr(lang, "levelShort")}${esc(c.nivel ?? "–")}</small>
        </div>
        ${sourceBadge}
      </div>

      <div class="tree-mini-grid">
        <div class="tree-stat">${uiIc("star")}<b>${esc(totalNodes ?? "–")}</b><span>${esc(tr(lang, "passives"))}</span></div>
        <div class="tree-stat">${uiIc("trophy")}<b>${esc(ascPts ?? "–")}/8</b><span>${esc(tr(lang, "ascTitle"))}</span></div>
        <div class="tree-stat">${uiIc("jewel")}<b>${c.joias.length || resolved?.jewelSockets || 0}</b><span>${esc(tr(lang, "jewels"))}</span></div>
        ${tree.masteries !== null ? `<div class="tree-stat">${uiIc("spirit")}<b>${esc(tree.masteries)}</b><span>Masteries</span></div>` : ""}
      </div>

      ${externalUrl ? `
        <div class="tree-links">
          <a class="btn-xs btn-link" href="${esc(externalUrl)}" target="_blank" rel="noopener">🌳 ${esc(tr(lang, "openNinja"))}</a>
          <button type="button" class="btn-xs" data-open-view="sys" data-open-tab="connections">🔄 Atualizar</button>
        </div>` : ""}
    </section>

    <details class="opt-acc tree-acc">
      <summary>${uiIc("trophy")}<span>${esc(tr(lang, "ascTitle"))}</span><span class="badge">${ascItems.length}</span></summary>
      <div class="opt-acc-body tree-acc-body">
        ${ascItems.length
          ? ascItems.map(a => `
            <div class="asc-card compact">
              <div class="asc-ico">${a.iconUrl ? `<img src="${esc(a.iconUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-tree-fb="${esc(a.iconKey)}">` : uiIc(a.iconKey)}</div>
              <div class="asc-body">
                <strong>${esc(a.name)}</strong>
                ${a.effects.map(ef => `<p class="asc-eff">${esc(ef)}</p>`).join("")}
              </div>
            </div>`).join("")
          : `<p class="mut" style="margin:6px 0 0;font-size:.82rem">Nenhuma passiva detalhada nesta leitura.</p>`}
      </div>
    </details>

    ${(keystones.length || notables.length) ? `
      <details class="opt-acc tree-acc">
        <summary>${uiIc("star")}<span>Keystones &amp; Notáveis</span><span class="badge">${keystones.length + notables.length}</span></summary>
        <div class="opt-acc-body tree-acc-body">
          ${keystones.length ? `<div class="buff-chips" style="margin-top:6px">${keystones.map(k => `<span class="buff-chip gold-chip" title="${esc(k.title)}">${k.icon ? `<img class="node-ico" src="${esc(k.icon)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : "◆ "}${esc(k.label)}</span>`).join("")}</div>` : ""}
          ${notables.length ? `<div class="buff-chips" style="margin-top:6px">${notables.slice(0, 32).map(n => `<span class="buff-chip" title="${esc(n.title)}">${n.icon ? `<img class="node-ico" src="${esc(n.icon)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}${esc(n.label)}</span>`).join("")}</div>` : ""}
        </div>
      </details>` : ""}

    <details class="opt-acc tree-acc">
      <summary>${uiIc("jewel")}<span>${esc(tr(lang, "jewels"))} na Árvore</span><span class="badge">${c.joias.length}</span></summary>
      <div class="opt-acc-body tree-acc-body">
        ${c.joias.length
          ? c.joias.map(j => {
              const jIcon = j.iconUrl || repoeItemIcon(j.n, j.b);
              return `
                <div class="tree-jewel-card compact" style="--r:${RARITY_COLOR[j.r]}">
                  <div class="tj-ico">${jIcon ? `<img src="${esc(jIcon)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-tree-fb="jewel">` : uiIc("jewel")}</div>
                  <div class="tj-body">
                    <strong style="color:${RARITY_COLOR[j.r]}">${esc(isPt ? translatePtText(j.n) : j.n)}</strong>
                    ${j.b ? `<small class="mut">${esc(isPt ? translatePtText(j.b) : j.b)}</small>` : ""}
                    ${j.m.length ? `<ul>${j.m.slice(0, 4).map(m => `<li>${esc(isPt ? translatePtText(m) : m)}</li>`).join("")}</ul>` : ""}
                  </div>
                </div>`;
            }).join("")
          : `<p class="mut" style="margin:6px 0 0;font-size:.82rem">Nenhuma joia soquetada nesta leitura.</p>`}
      </div>
    </details>
  `;

  host.querySelectorAll<HTMLImageElement>("img[data-tree-fb]").forEach(img => {
    img.addEventListener("error", () => {
      const wrap = document.createElement("span");
      wrap.innerHTML = uiIc(img.dataset.treeFb || "star");
      img.replaceWith(wrap.firstElementChild ?? wrap);
    }, { once: true });
  });
  host.querySelectorAll<HTMLImageElement>("img.node-ico").forEach(img => {
    img.addEventListener("error", () => img.remove(), { once: true });
  });
}
