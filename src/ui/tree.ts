import { calcPassivePointBudget, computeCampaignSummary, MAX_PASSIVE_POINTS } from "../data/campaign";
import { resolveClassMeta } from "../data/classes";
import { translatePtText, tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { RARITY_COLOR } from "../data/slots";
import { repoeItemIcon, resolveRepoeTreeIds } from "../services/repoe";
import { store } from "../services/store";
import { backHudBtn, byId, esc } from "./dom";

export type TreeLayoutMode = "list" | "grid";
export type TreeFilterKind = "all" | "k" | "n" | "a";

export interface TreeUiState {
  ascView: TreeLayoutMode;
  jewelsView: TreeLayoutMode;
  nodeFilter: TreeFilterKind;
  selectedNodeId: string | null;
}

interface ConstellationNode {
  id: string;
  label: string;
  title: string;
  kind: "k" | "n" | "a" | "j";
  icon: string;
  x: number;
  y: number;
}

function layoutConstellation(
  keystones: Array<{ id?: string; label: string; icon: string; title: string }>,
  notables: Array<{ id?: string; label: string; icon: string; title: string }>,
  ascNodes: Array<{ name: string; iconUrl: string }>,
  jewelCount: number
): ConstellationNode[] {
  const cx = 180;
  const cy = 140;
  const out: ConstellationNode[] = [];

  const placeRing = <T,>(items: T[], r: number, startAngle: number, mapper: (item: T, i: number, x: number, y: number) => ConstellationNode): void => {
    const n = items.length;
    if (!n) return;
    items.forEach((item, i) => {
      const ang = startAngle + (i / n) * Math.PI * 2;
      const x = Math.round(cx + Math.cos(ang) * r);
      const y = Math.round(cy + Math.sin(ang) * (r * 0.78));
      out.push(mapper(item, i, x, y));
    });
  };

  placeRing(ascNodes.slice(0, 8), 44, -Math.PI / 2, (a, i, x, y) => ({
    id: `asc_${i}`, label: a.name, title: a.name, kind: "a", icon: a.iconUrl, x, y
  }));

  placeRing(keystones.slice(0, 8), 78, -Math.PI / 3, (k, i, x, y) => ({
    id: k.id || `key_${i}`, label: k.label, title: k.title, kind: "k", icon: k.icon, x, y
  }));

  const jArr = Array.from({ length: Math.min(6, jewelCount) }, (_, i) => i);
  placeRing(jArr, 102, Math.PI / 6, (_, i, x, y) => ({
    id: `jwl_${i}`, label: `Joia #${i + 1}`, title: `Engaste de Joia ${i + 1}`, kind: "j", icon: "", x, y
  }));

  placeRing(notables.slice(0, 22), 128, -Math.PI / 2, (n, i, x, y) => ({
    id: n.id || `not_${i}`, label: n.label, title: n.title, kind: "n", icon: n.icon, x, y
  }));

  return out;
}

export function renderTree(ui: TreeUiState = { ascView: "list", jewelsView: "list", nodeFilter: "all", selectedNodeId: null }): void {
  const host = byId("p-tree");
  if (!host) return;

  const lang = store.state.lang;
  const isPt = lang === "pt" && store.state.translateItems;
  const rec = store.active();
  const c = rec.char;
  const tree = c.tree;
  const classMeta = resolveClassMeta(c.classe, c.baseClasse);
  const camp = computeCampaignSummary(rec.quests);

  const resolved = tree.nodeIds?.length ? resolveRepoeTreeIds(tree.nodeIds) : null;
  const ascItems = rec.asc.length
    ? rec.asc.map(a => ({ name: a.name, iconUrl: "", iconKey: a.icon || classMeta.iconKey || "star", effects: a.effects }))
    : (resolved?.ascNodes ?? []).map(n => ({
        name: isPt ? n.pt : n.en,
        iconUrl: n.icon,
        iconKey: classMeta.iconKey || "trophy",
        effects: isPt && n.pt !== n.en ? [n.en] : []
      }));

  const keystones = resolved?.keystones.length
    ? resolved.keystones.map(n => ({ id: n.id, label: isPt ? n.pt : n.en, icon: n.icon, title: n.en }))
    : tree.keystones.map((k, i) => ({ id: `kp_${i}`, label: k, icon: "", title: k }));

  const notables = resolved?.notables.length
    ? resolved.notables.map(n => ({ id: n.id, label: isPt ? n.pt : n.en, icon: n.icon, title: n.en }))
    : tree.notables.map((n, i) => ({ id: `np_${i}`, label: n, icon: "", title: n }));

  const externalUrl = rec.profile.ninjaUrl || tree.url || "";
  const jewelTotal = c.joias.length || resolved?.jewelSockets || 0;
  const ascPts = tree.ascPoints ?? c.ascPoints ?? (ascItems.length ? Math.min(8, ascItems.length * 2) : null);

  // Pontos de passiva automáticos (máximo oficial PoE2: 98 por nível + 24 da campanha = 122)
  const resolvedPassiveCount = resolved
    ? Math.max(0, (tree.nodeIds?.length ?? 0) - resolved.ascNodes.length)
    : 0;
  const allocatedPts = Math.min(
    MAX_PASSIVE_POINTS,
    tree.totalNodes ?? c.passivas ?? (resolvedPassiveCount || 0)
  );
  const levelBudget = calcPassivePointBudget(c.nivel, camp.points);
  const ptsPct = Math.max(0, Math.min(100, Math.round((allocatedPts / MAX_PASSIVE_POINTS) * 100)));
  const dbSourceLabel = tree.nodeIds?.length
    ? `Auto DB (${tree.nodeIds.length} nós)`
    : (allocatedPts ? "Auto DB" : "Sem IDs");

  if (!c.hasData) {
    host.innerHTML = `
      <div class="subpage-head">
        ${backHudBtn(tr(lang, "backHud"))}
        <h2>🌳 ${esc(tr(lang, "tree"))}</h2>
      </div>
      <section>
        <div class="hero-empty">
          <strong>Nenhuma árvore carregada</strong>
          <p>Sincronize pelo <b>poe.ninja</b> ou <b>API oficial da GGG</b> para ver ascendência, joias e nós da árvore.</p>
          <button type="button" class="btn-sm btn-primary" data-open-view="sys" data-open-tab="connections">${esc(tr(lang, "syncSourcesBtn"))}</button>
        </div>
      </section>
    `;
    return;
  }

  const allNodes = layoutConstellation(keystones, notables, ascItems, jewelTotal);
  const visibleNodes = ui.nodeFilter === "all" ? allNodes : allNodes.filter(n => n.kind === ui.nodeFilter);
  const selectedNode = allNodes.find(n => n.id === ui.selectedNodeId) ?? null;

  const viewToggle = (target: "asc" | "jewels", current: TreeLayoutMode) => `
    <div class="view-toggle" role="group" aria-label="Modo de visualização">
      <button type="button" data-tree-view="${target}" data-mode="list" aria-pressed="${current === "list"}" title="Lista">${uiIc("list")}</button>
      <button type="button" data-tree-view="${target}" data-mode="grid" aria-pressed="${current === "grid"}" title="Grade">${uiIc("grid")}</button>
    </div>`;

  const kindColor: Record<ConstellationNode["kind"], string> = {
    a: "#c084fc",
    k: "#f4d075",
    j: "#3ddc84",
    n: "#5fb0ee"
  };
  const kindLabel: Record<ConstellationNode["kind"], string> = {
    a: "Ascendência",
    k: "Keystone",
    j: "Engaste de Joia",
    n: "Notável"
  };

  host.innerHTML = `
    <div class="subpage-head">
      ${backHudBtn(tr(lang, "backHud"))}
      <h2>🌳 ${esc(tr(lang, "tree"))}</h2>
      <div class="tree-head-actions">
        ${externalUrl ? `<a class="btn-xs btn-link" href="${esc(externalUrl)}" target="_blank" rel="noopener">↗ poe.ninja</a>` : ""}
        <button type="button" class="btn-xs" data-open-view="sys" data-open-tab="connections">🔄 Atualizar</button>
      </div>
    </div>

    <div class="tree-cards-grid">
      <section class="tree-card">
        <div class="tree-card-head">
          <div class="tree-card-title">
            <span class="tree-card-ico asc">${uiIc(classMeta.iconKey || "trophy")}</span>
            <div>
              <h3>${esc(tr(lang, "ascTitle"))} <span class="badge gold">${ascPts ?? 0}/8 pts</span></h3>
              <small class="mut">${ascItems.length} nó(s) detalhado(s)</small>
            </div>
          </div>
          ${viewToggle("asc", ui.ascView)}
        </div>
        ${ascItems.length
          ? `<div class="${ui.ascView === "grid" ? "tree-items-grid" : "tree-items-list"}">
              ${ascItems.map(a => `
                <div class="asc-card ${ui.ascView === "grid" ? "grid-mode" : "compact"}">
                  <div class="asc-ico">${a.iconUrl ? `<img src="${esc(a.iconUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-tree-fb="${esc(a.iconKey)}">` : uiIc(a.iconKey)}</div>
                  <div class="asc-body">
                    <strong>${esc(a.name)}</strong>
                    ${a.effects.map(ef => `<p class="asc-eff">${esc(ef)}</p>`).join("")}
                  </div>
                </div>`).join("")}
            </div>`
          : `<p class="mut" style="margin:6px 0 0;font-size:.82rem">Nenhuma passiva de ascendência detalhada nesta leitura.</p>`}
      </section>

      <section class="tree-card">
        <div class="tree-card-head">
          <div class="tree-card-title">
            <span class="tree-card-ico jewel">${uiIc("jewel")}</span>
            <div>
              <h3>${esc(tr(lang, "jewels"))} na Árvore <span class="badge ok">${jewelTotal}</span></h3>
              <small class="mut">${c.joias.length} equipada(s) com mods</small>
            </div>
          </div>
          ${viewToggle("jewels", ui.jewelsView)}
        </div>
        ${c.joias.length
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
          : `<p class="mut" style="margin:6px 0 0;font-size:.82rem">Nenhuma joia soquetada nesta leitura.</p>`}
        <div class="skill-foot">
          <button type="button" class="btn-xs btn-primary" data-ask-orio="jewels">✦ Orio: sugerir joias</button>
        </div>
      </section>
    </div>

    <section class="tree-card tree-constellation-card">
      <div class="sec-head-row">
        <h2>${uiIc("star")} Árvore das Passivas</h2>
        <span class="badge gold">${esc(dbSourceLabel)}</span>
      </div>
      <div class="tree-pts-strip">
        <div class="tree-pts-top">
          <span><b>${allocatedPts}</b> / ${MAX_PASSIVE_POINTS} pontos de passiva</span>
          <small>Nv.${c.nivel ?? "–"} · Orçamento atual: ${levelBudget} pts (+${camp.points}/24 campanha)</small>
        </div>
        <div class="prog-track"><div class="prog-fill" style="width:${ptsPct}%"></div></div>
      </div>
      <div class="row" style="gap:5px;margin-bottom:8px">
        ${([
          ["all", `Todos (${allNodes.length})`],
          ["k", `Keystones (${keystones.length})`],
          ["n", `Notáveis (${notables.length})`],
          ["a", `Ascend. (${ascItems.length})`]
        ] as const).map(([k, lbl]) => `<button type="button" class="btn-xs" data-tree-filter="${k}" aria-pressed="${ui.nodeFilter === k}">${esc(lbl)}</button>`).join("")}
      </div>

      ${allNodes.length ? `
        <div class="constellation-wrap">
          <svg viewBox="0 0 360 280" class="constellation-svg" role="img" aria-label="Mapa estilizado das passivas alocadas">
            <defs>
              <radialGradient id="treeGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#e2b65c" stop-opacity=".24"/>
                <stop offset="50%" stop-color="#3c8ed6" stop-opacity=".09"/>
                <stop offset="100%" stop-color="#080a0f" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <circle cx="180" cy="140" r="134" fill="url(#treeGlow)"/>
            <ellipse cx="180" cy="140" rx="44" ry="34" class="c-ring asc"/>
            <ellipse cx="180" cy="140" rx="78" ry="61" class="c-ring key"/>
            <ellipse cx="180" cy="140" rx="102" ry="80" class="c-ring jwl"/>
            <ellipse cx="180" cy="140" rx="128" ry="100" class="c-ring not"/>
            ${visibleNodes.map(n => `<line x1="180" y1="140" x2="${n.x}" y2="${n.y}" stroke="${kindColor[n.kind]}" stroke-opacity=".24" stroke-width="1"/>`).join("")}
            <circle cx="180" cy="140" r="12" fill="#171d2c" stroke="#f4d075" stroke-width="2"/>
            <circle cx="180" cy="140" r="4" fill="#f4d075"/>
            ${visibleNodes.map(n => {
              const sel = selectedNode?.id === n.id;
              const col = kindColor[n.kind];
              if (n.kind === "k") {
                return `<g class="c-node ${sel ? "sel" : ""}" data-node-id="${esc(n.id)}" tabindex="0"><rect x="${n.x - 6}" y="${n.y - 6}" width="12" height="12" transform="rotate(45 ${n.x} ${n.y})" fill="#1a1812" stroke="${col}" stroke-width="${sel ? 2.6 : 1.6}"/><circle cx="${n.x}" cy="${n.y}" r="2.6" fill="${col}"/></g>`;
              }
              return `<g class="c-node ${sel ? "sel" : ""}" data-node-id="${esc(n.id)}" tabindex="0"><circle cx="${n.x}" cy="${n.y}" r="${n.kind === "a" ? 6.5 : 5.2}" fill="#0f1522" stroke="${col}" stroke-width="${sel ? 2.6 : 1.5}"/><circle cx="${n.x}" cy="${n.y}" r="2.1" fill="${col}"/></g>`;
            }).join("")}
          </svg>
        </div>

        <div class="constellation-legend">
          <span><i style="background:#f4d075"></i> Keystone</span>
          <span><i style="background:#c084fc"></i> Ascendência</span>
          <span><i style="background:#3ddc84"></i> Joia</span>
          <span><i style="background:#5fb0ee"></i> Notável</span>
        </div>

        ${selectedNode ? `
          <div class="node-inspector" style="--nc:${kindColor[selectedNode.kind]}">
            <div class="ni-ico">${selectedNode.icon ? `<img src="${esc(selectedNode.icon)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-tree-fb="star">` : uiIc(selectedNode.kind === "j" ? "jewel" : "star")}</div>
            <div class="ni-body">
              <strong>${esc(selectedNode.label)}</strong>
              <small>${esc(kindLabel[selectedNode.kind])}${selectedNode.title && selectedNode.title !== selectedNode.label ? ` · ${esc(selectedNode.title)}` : ""}</small>
            </div>
          </div>` : `<p class="mut" style="font-size:.78rem;margin:6px 0 0;text-align:center">Toque em qualquer nó da constelação para inspecionar nome e categoria.</p>`}
      ` : `<p class="mut" style="font-size:.82rem;margin:4px 0 0">Importe seu código PoB ou JSON com IDs de nós para desenhar sua constelação de passivas.</p>`}
    </section>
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
    const tv = target.closest<HTMLElement>("[data-tree-view]");
    if (tv?.dataset.treeView && tv.dataset.mode) {
      const mode = tv.dataset.mode as TreeLayoutMode;
      if (tv.dataset.treeView === "asc") ui.ascView = mode;
      else ui.jewelsView = mode;
      onChange();
      return;
    }
    const tf = target.closest<HTMLElement>("[data-tree-filter]");
    if (tf?.dataset.treeFilter) {
      ui.nodeFilter = tf.dataset.treeFilter as TreeFilterKind;
      onChange();
      return;
    }
    const nd = target.closest<HTMLElement>("[data-node-id]");
    if (nd?.dataset.nodeId) {
      ui.selectedNodeId = nd.dataset.nodeId;
      onChange();
    }
  });
}
