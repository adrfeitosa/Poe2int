import { formatCompactNumber, translateGemName, tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { orio } from "../services/orio";
import { normalizeLegacyGems } from "../services/parser";
import { repoeCompatibleSupports, repoeGemMeta, repoeSupportDesc } from "../services/repoe";
import { store } from "../services/store";
import type { GemDetail, SkillGroup } from "../types";
import { byId, esc } from "./dom";

export type GemFilterMode = "all" | "active" | "support" | "dps";

export interface GemsUiState {
  search: string;
  mode: GemFilterMode;
  expandedIds: string[];
  allExpanded: boolean;
}

const ROMAN_TIERS = ["", "I", "II", "III", "IV", "V"];

// Em PoE2 gemas de reforço usam tiers em algarismos romanos (I–V) em vez de "Nv.1"
export function formatSupportTier(sup: GemDetail): string {
  const m = sup.name.trim().match(/\s+(I|II|III|IV|V)$/i);
  if (m) return `Tier ${m[1].toUpperCase()}`;
  if (sup.level !== null && sup.level >= 1 && sup.level <= 5) {
    return `Tier ${ROMAN_TIERS[sup.level]}`;
  }
  if (sup.level !== null && sup.level > 5) {
    return `Nv.${sup.level}`;
  }
  return "";
}

export function renderGems(ui: GemsUiState, onChange: () => void): void {
  const host = byId("gems");
  if (!host) return;

  const lang = store.state.lang;
  const isPt = lang === "pt" && store.state.translateItems;
  const c = store.active().char;
  const groups: SkillGroup[] = c.skills.length ? c.skills : normalizeLegacyGems(c.gemas);
  const q = ui.search.trim().toLowerCase();

  const matchesSearch = (g: SkillGroup): boolean => {
    if (!q) return true;
    const names = [g.active.name, translateGemName(g.active.name)];
    for (const s of g.supports) names.push(s.name, translateGemName(s.name));
    return names.some(n => n.toLowerCase().includes(q));
  };

  const filtered = groups.filter(g => {
    if (!matchesSearch(g)) return false;
    if (ui.mode === "dps") return (g.dps ?? g.avgDmg ?? 0) > 0;
    if (ui.mode === "support") return g.supports.length > 0;
    return true;
  });

  const totalSupports = groups.reduce((acc, g) => acc + g.supports.length, 0);
  const expandedSet = new Set(ui.expandedIds);
  const anyExpanded = ui.allExpanded || filtered.some(g => expandedSet.has(g.id));
  const prev = byId<HTMLInputElement>("gem-search");
  const focused = document.activeElement === prev;
  const caret = focused ? prev?.selectionStart ?? null : null;

  host.innerHTML = `
    <div class="sec-head-row">
      <h2>${esc(tr(lang, "gems"))} <span class="badge gold">${groups.length}</span> <span class="badge">${totalSupports} ref.</span></h2>
      ${groups.length ? `
        <button type="button" class="btn-xs gem-expand-all" id="btn-gems-toggle-all" aria-pressed="${anyExpanded}">
          ${anyExpanded ? "▴ Compactar" : "▾ Ampliar"}
        </button>` : ""}
    </div>

    ${groups.length ? `
      <input id="gem-search" class="search-bar" type="search" placeholder="${esc(tr(lang, "filterGems"))}" value="${esc(ui.search)}">
      <div class="gem-toolbar">
        <div class="row" style="gap:5px">
          ${([
            ["all", tr(lang, "all")],
            ["active", tr(lang, "activeGems")],
            ["support", tr(lang, "supports")],
            ["dps", tr(lang, "withDps")]
          ] as const).map(([k, lbl]) => `<button type="button" class="btn-xs" data-gem-mode="${k}" aria-pressed="${ui.mode === k}">${esc(lbl)}</button>`).join("")}
        </div>
      </div>
    ` : ""}

    ${filtered.length
      ? filtered.map(g => {
        const activePt = translateGemName(g.active.name);
        const activeIcon = g.active.iconUrl || repoeGemMeta(g.active.name)?.icon || "";
        const showEnSub = isPt && activePt.toLowerCase() !== g.active.name.toLowerCase();
        const dpsVal = g.dps ?? g.active.dps;
        const avgVal = g.avgDmg ?? g.active.avgDmg;
        const isOpen = ui.allExpanded || ui.mode === "support" || expandedSet.has(g.id);
        const compat = isOpen ? repoeCompatibleSupports(g.active.name, g.supports.map(s => s.name)) : null;

        return `
          <div class="skill-card ${!g.enabled ? "disabled" : ""} ${isOpen ? "open" : "compact"}">
            <button type="button" class="skill-head-btn" data-gem-toggle="${esc(g.id)}" aria-expanded="${isOpen}">
              <div class="gem-ico active-gem">${activeIcon ? `<img src="${esc(activeIcon)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-gem-fb>` : uiIc("jewel")}</div>
              <div class="skill-title">
                <strong>${esc(isPt ? activePt : g.active.name)}</strong>
                <div class="skill-meta">
                  ${g.active.level !== null ? `<span class="badge">Nv.${g.active.level}</span>` : ""}
                  ${g.active.quality ? `<span class="badge">+${g.active.quality}% Q</span>` : ""}
                  ${g.active.spirit ? `<span class="badge gold">✨ ${g.active.spirit}</span>` : ""}
                  <span class="badge">${g.supports.length} ref.</span>
                </div>
              </div>
              <div class="skill-metrics">
                ${dpsVal ? `<div class="sm-dps"><b>${formatCompactNumber(dpsVal)}</b><small>${esc(tr(lang, "dpsLabel"))}</small></div>` : ""}
                ${avgVal ? `<div class="sm-dmg"><b>${formatCompactNumber(avgVal)}</b><small>${esc(tr(lang, "avgDmgLabel"))}</small></div>` : ""}
                ${!dpsVal && !avgVal ? `<small class="mut">s/ dano</small>` : ""}
              </div>
              <span class="skill-chev" aria-hidden="true">▾</span>
            </button>

            ${isOpen ? `
              <div class="skill-body">
                ${showEnSub || g.slot ? `<div class="skill-subline">${showEnSub ? esc(g.active.name) : ""}${showEnSub && g.slot ? " · " : ""}${g.slot ? esc(g.slot) : ""}</div>` : ""}

                ${(g.castSpeed || g.critChance || avgVal || dpsVal) ? `
                  <div class="skill-stats-row">
                    ${dpsVal ? `<span>DPS: <b style="color:var(--ok)">${formatCompactNumber(dpsVal)}</b></span>` : ""}
                    ${avgVal ? `<span>Dano: <b style="color:var(--gold2)">${formatCompactNumber(avgVal)}</b></span>` : ""}
                    ${g.castSpeed ? `<span>Veloc.: <b>${g.castSpeed.toFixed(2)}/s</b></span>` : ""}
                    ${g.critChance ? `<span>Crítico: <b>${g.critChance.toFixed(1)}%</b></span>` : ""}
                  </div>` : ""}

                ${compat?.tags.length ? `
                  <div class="gem-tags">
                    ${compat.tags.map(t => `<span class="gem-tag">${esc(t.replace(/_/g, " "))}</span>`).join("")}
                  </div>` : ""}

                ${g.supports.length ? `
                  <div class="sup-list expanded">
                    <div class="sup-lbl">${esc(tr(lang, "supports"))} equipados (${g.supports.length})</div>
                    <div class="sup-detail-list">
                      ${g.supports.map(s => {
                        const sPt = translateGemName(s.name);
                        const sIcon = s.iconUrl || repoeGemMeta(s.name)?.icon || "";
                        const label = isPt ? sPt : s.name;
                        const desc = repoeSupportDesc(s.name);
                        const tierLbl = formatSupportTier(s);
                        const meta = [tierLbl, s.quality ? `+${s.quality}%` : ""].filter(Boolean).join(" · ");
                        return `
                          <div class="sup-row">
                            <span class="sup-row-ico">${sIcon ? `<img src="${esc(sIcon)}" alt="" loading="lazy" referrerpolicy="no-referrer" class="sup-ico">` : uiIc("jewel")}</span>
                            <div class="sup-row-body">
                              <div class="sup-row-top">
                                <strong>${esc(label)}</strong>
                                ${meta ? `<small class="badge gold">${esc(meta)}</small>` : ""}
                              </div>
                              ${isPt && sPt.toLowerCase() !== s.name.toLowerCase() ? `<small class="mut">${esc(s.name)}</small>` : ""}
                              ${desc ? `<p class="sup-desc">${esc(desc)}</p>` : `<p class="sup-desc mut">Descrição indisponível neste índice.</p>`}
                            </div>
                          </div>`;
                      }).join("")}
                    </div>
                  </div>` : `<p class="mut" style="font-size:.8rem;margin:8px 0 0">Nenhum reforço vinculado nesta leitura.</p>`}

                ${compat?.suggested.length ? `
                  <div class="sup-list compat-list">
                    <div class="sup-lbl">Compatíveis no DB (Área · Dano · Veloc.)</div>
                    <div class="sup-chips">
                      ${compat.suggested.slice(0, 6).map(s => `
                        <span class="sup-chip compat" title="${esc(s.desc || s.name)}">
                          ${s.icon ? `<img class="sup-ico" src="${esc(s.icon)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}
                          <em>${esc(isPt ? s.pt : s.name)}</em>
                        </span>`).join("")}
                    </div>
                  </div>` : ""}
              </div>` : ""}
          </div>`;
      }).join("")
      : `<p class="mut">${esc(tr(lang, "noGems"))}</p>`}
  `;

  host.querySelectorAll<HTMLImageElement>("img[data-gem-fb]").forEach(img => {
    img.addEventListener("error", () => {
      const wrap = document.createElement("span");
      wrap.innerHTML = uiIc("jewel");
      img.replaceWith(wrap.firstElementChild ?? wrap);
    }, { once: true });
  });
  host.querySelectorAll<HTMLImageElement>("img.sup-ico").forEach(img => {
    img.addEventListener("error", () => img.remove(), { once: true });
  });

  host.querySelectorAll<HTMLElement>("[data-gem-mode]").forEach(btn => {
    btn.onclick = () => {
      ui.mode = btn.dataset.gemMode as GemFilterMode;
      onChange();
    };
  });

  const toggleAllBtn = byId("btn-gems-toggle-all");
  if (toggleAllBtn) {
    toggleAllBtn.onclick = () => {
      if (anyExpanded) {
        ui.allExpanded = false;
        ui.expandedIds = [];
      } else {
        ui.allExpanded = true;
        ui.expandedIds = filtered.map(g => g.id);
      }
      onChange();
    };
  }

  host.querySelectorAll<HTMLElement>("[data-gem-toggle]").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.gemToggle;
      if (!id) return;
      const opening = !ui.expandedIds.includes(id) && !ui.allExpanded;
      if (ui.allExpanded) {
        ui.allExpanded = false;
        ui.expandedIds = filtered.map(g => g.id).filter(x => x !== id);
      } else if (ui.expandedIds.includes(id)) {
        ui.expandedIds = ui.expandedIds.filter(x => x !== id);
      } else {
        ui.expandedIds = [...ui.expandedIds, id];
      }
      // Orio inteligente: ao expandir uma gema, já sincroniza o contexto silenciosamente p/ quando abrir o chat
      if (opening) {
        const g = filtered.find(x => x.id === id);
        if (g) orio.setFocusedSkill(g.active.name, g.supports.map(s => s.name));
      }
      onChange();
    };
  });

  const next = byId<HTMLInputElement>("gem-search");
  if (next) {
    next.oninput = () => {
      ui.search = next.value;
      onChange();
    };
    if (focused) {
      next.focus();
      if (caret !== null) next.setSelectionRange(caret, caret);
    }
  }
}
