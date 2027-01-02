import { resolveClassMeta } from "../data/classes";
import { translatePtText, tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { RARITY_COLOR } from "../data/slots";
import { lookupPassiveDescByName } from "../services/knowledge";
import { repoeFindTreeNodeByName, repoeItemIcon, resolveRepoeTreeIds } from "../services/repoe";
import { store } from "../services/store";
import { backHudBtn, byId, esc } from "./dom";

export type TreeLayoutMode = "list" | "grid";
export type TreeFilterKind = "all" | "k" | "n" | "a";

export interface TreeUiState {
  ascView: TreeLayoutMode;
  jewelsView: TreeLayoutMode;
  nodeFilter: TreeFilterKind;
  selectedNodeId: string | null;
  ascOpen?: boolean;
  jewelsOpen?: boolean;
}

export function renderTree(ui: TreeUiState = { ascView: "list", jewelsView: "list", nodeFilter: "all", selectedNodeId: null, ascOpen: true, jewelsOpen: true }): void {
  const host = byId("p-tree");
  if (!host) return;

  const lang = store.state.lang;
  const isPt = lang === "pt" && store.state.translateItems;
  const rec = store.active();
  const c = rec.char;
  const tree = c.tree;
  const classMeta = resolveClassMeta(c.classe, c.baseClasse);

  const resolved = tree.nodeIds?.length ? resolveRepoeTreeIds(tree.nodeIds) : null;

  // Mostra APENAS nós de ascendência que o personagem realmente possui, enriquecidos com ícone .webp e descrição PT-BR do DB
  const rawAscOwned = resolved?.ascNodes.length
    ? resolved.ascNodes.map(n => {
        const k = lookupPassiveDescByName(n.en) ?? lookupPassiveDescByName(n.pt);
        return {
          name: isPt ? (n.pt || n.en) : n.en,
          iconUrl: n.icon,
          iconKey: classMeta.iconKey || "trophy",
          effects: k?.desc ? [k.desc] : (isPt && n.pt && n.pt !== n.en ? [n.en] : [])
        };
      })
    : rec.asc.map(a => {
        const found = repoeFindTreeNodeByName(a.name);
        const k = lookupPassiveDescByName(a.name);
        return {
          name: isPt ? (found?.pt || a.name) : (found?.en || a.name),
          iconUrl: found?.icon || "",
          iconKey: a.icon || classMeta.iconKey || "star",
          effects: a.effects?.length ? a.effects : (k?.desc ? [k.desc] : [])
        };
      });

  const externalUrl = rec.profile.ninjaUrl || tree.url || "";
  const jewelTotal = c.joias.length;
  const ascPts = tree.ascPoints ?? c.ascPoints ?? (rawAscOwned.length ? Math.min(8, rawAscOwned.length * 2) : null);
  const ascOpen = ui.ascOpen !== false;
  const jewelsOpen = ui.jewelsOpen !== false;

  if (!c.hasData) {
    host.innerHTML = `
      <div class="subpage-head">
        ${backHudBtn(tr(lang, "backHud"))}
        <h2>🌳 ${esc(tr(lang, "tree"))}</h2>
      </div>
      <section>
        <div class="hero-empty">
          <strong>Nenhuma árvore carregada</strong>
          <p>Sincronize pelo <b>poe.ninja</b> ou <b>Path of Exile</b> para ver sua ascendência e joias equipadas.</p>
          <button type="button" class="btn-sm btn-primary" data-open-view="sys" data-open-tab="connections">${esc(tr(lang, "syncSourcesBtn"))}</button>
        </div>
      </section>
    `;
    return;
  }

  const viewToggle = (target: "asc" | "jewels", current: TreeLayoutMode) => `
    <div class="view-toggle" role="group" aria-label="Modo de visualização">
      <button type="button" data-tree-view="${target}" data-mode="list" aria-pressed="${current === "list"}" title="Lista">${uiIc("list")}</button>
      <button type="button" data-tree-view="${target}" data-mode="grid" aria-pressed="${current === "grid"}" title="Grade">${uiIc("grid")}</button>
    </div>`;

  host.innerHTML = `
    <div class="subpage-head">
      ${backHudBtn(tr(lang, "backHud"))}
      <h2>🌳 ${esc(tr(lang, "tree"))}</h2>
      <div class="tree-head-actions">
        ${externalUrl ? `<a class="btn-xs btn-link" href="${esc(externalUrl)}" target="_blank" rel="noopener">↗ poe.ninja</a>` : ""}
        <button type="button" class="btn-xs" data-open-view="sys" data-open-tab="connections">🔄</button>
      </div>
    </div>

    <div class="tree-cards-grid">
      <section class="tree-card ${ascOpen ? "open" : "compact"}">
        <div class="tree-card-head">
          <button type="button" class="tree-card-toggle" data-tree-toggle="asc" aria-expanded="${ascOpen}">
            <span class="tree-card-ico asc">${uiIc(classMeta.iconKey || "trophy")}</span>
            <div class="tree-card-tmeta">
              <h3>${esc(tr(lang, "ascTitle"))} <span class="badge gold">${ascPts ?? 0}/8</span></h3>
              <small class="mut">${rawAscOwned.length} ativa(s)</small>
            </div>
            <span class="skill-chev" aria-hidden="true">▾</span>
          </button>
          ${ascOpen ? viewToggle("asc", ui.ascView) : ""}
        </div>
        ${ascOpen ? (rawAscOwned.length
          ? `<div class="${ui.ascView === "grid" ? "tree-items-grid" : "tree-items-list"}">
              ${rawAscOwned.map(a => `
                <div class="asc-card ${ui.ascView === "grid" ? "grid-mode" : "compact"}">
                  <div class="asc-ico">${a.iconUrl ? `<img src="${esc(a.iconUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-tree-fb="${esc(a.iconKey)}">` : uiIc(a.iconKey)}</div>
                  <div class="asc-body">
                    <strong>${esc(a.name)}</strong>
                    ${a.effects.map(ef => `<p class="asc-eff">${esc(ef)}</p>`).join("")}
                  </div>
                </div>`).join("")}
            </div>`
          : `<p class="mut" style="margin:6px 0 0;font-size:.8rem">Nenhuma passiva de ascendência alocada nesta leitura.</p>`) : ""}
      </section>

      <section class="tree-card ${jewelsOpen ? "open" : "compact"}">
        <div class="tree-card-head">
          <button type="button" class="tree-card-toggle" data-tree-toggle="jewels" aria-expanded="${jewelsOpen}">
            <span class="tree-card-ico jewel">${uiIc("jewel")}</span>
            <div class="tree-card-tmeta">
              <h3>${esc(tr(lang, "jewels"))} <span class="badge ok">${jewelTotal}</span></h3>
              <small class="mut">${jewelTotal} equipada(s)</small>
            </div>
            <span class="skill-chev" aria-hidden="true">▾</span>
          </button>
          ${jewelsOpen ? viewToggle("jewels", ui.jewelsView) : ""}
        </div>
        ${jewelsOpen ? (c.joias.length
          ? `<div class="${ui.jewelsView === "grid" ? "tree-items-grid" : "tree-items-list"}">
              ${c.joias.map(j => {
                const jIcon = j.iconUrl || repoeItemIcon(j.n, j.b);
                return `
                  <div class="tree-jewel-card ${ui.jewelsView === "grid" ? "grid-mode" : "compact"}" style="--r:${RARITY_COLOR[j.r]}">
                    <div class="tj-ico">${jIcon ? `<img src="${esc(jIcon)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-tree-fb="jewel">` : uiIc("jewel")}</div>
                    <div class="tj-body">
                      <strong style="color:${RARITY_COLOR[j.r]}">${esc(isPt ? translatePtText(j.n) : j.n)}</strong>
                      ${j.b ? `<small class="mut">${esc(isPt ? translatePtText(j.b) : j.b)}</small>` : ""}
                      ${j.m.length ? `<ul>${j.m.slice(0, ui.jewelsView === "grid" ? 3 : 6).map(m => `<li>${esc(isPt ? translatePtText(m) : m)}</li>`).join("")}</ul>` : ""}
                    </div>
                  </div>`;
              }).join("")}
            </div>`
          : `<p class="mut" style="margin:6px 0 0;font-size:.8rem">Nenhuma joia equipada nesta leitura.</p>`) : ""}
      </section>
    </div>
  `;

  host.querySelectorAll<HTMLImageElement>("img[data-tree-fb]").forEach(img => {
    img.addEventListener("error", () => {
      const wrap = document.createElement("span");
      wrap.innerHTML = uiIc(img.dataset.treeFb || "star");
      img.replaceWith(wrap.firstElementChild ?? wrap);
    }, { once: true });
  });
}

export function bindTreeEvents(ui: TreeUiState, onChange: () => void): void {
  const host = byId("p-tree");
  if (!host) return;
  host.addEventListener("click", e => {
    const target = e.target as HTMLElement;
    const tog = target.closest<HTMLElement>("[data-tree-toggle]");
    if (tog?.dataset.treeToggle) {
      if (tog.dataset.treeToggle === "asc") ui.ascOpen = ui.ascOpen === false;
      else ui.jewelsOpen = ui.jewelsOpen === false;
      onChange();
      return;
    }
    const tv = target.closest<HTMLElement>("[data-tree-view]");
    if (tv?.dataset.treeView && tv.dataset.mode) {
      const mode = tv.dataset.mode as TreeLayoutMode;
      if (tv.dataset.treeView === "asc") ui.ascView = mode;
      else ui.jewelsView = mode;
      onChange();
    }
  });
}
