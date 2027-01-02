import { formatCompactNumber, translateGemName, tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { normalizeLegacyGems } from "../services/parser";
import { repoeGemMeta } from "../services/repoe";
import { store } from "../services/store";
import type { SkillGroup } from "../types";
import { byId, esc } from "./dom";

export type GemFilterMode = "all" | "active" | "support" | "dps";

export interface GemsUiState {
  search: string;
  mode: GemFilterMode;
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
  const prev = byId<HTMLInputElement>("gem-search");
  const focused = document.activeElement === prev;
  const caret = focused ? prev?.selectionStart ?? null : null;

  host.innerHTML = `
    <div class="sec-head-row">
      <h2>${esc(tr(lang, "gems"))} <span class="badge gold">${groups.length} ${esc(tr(lang, "activeGems"))}</span> <span class="badge">${totalSupports} ${esc(tr(lang, "supports"))}</span></h2>
      ${c.fullDps ? `<span class="badge ok">DPS ${formatCompactNumber(c.fullDps)}</span>` : ""}
    </div>

    ${groups.length ? `
      <input id="gem-search" class="search-bar" type="search" placeholder="${esc(tr(lang, "filterGems"))}" value="${esc(ui.search)}">
      <div class="row" style="gap:5px;margin-bottom:10px">
        ${([
          ["all", tr(lang, "all")],
          ["active", tr(lang, "activeGems")],
          ["support", tr(lang, "supports")],
          ["dps", tr(lang, "withDps")]
        ] as const).map(([k, lbl]) => `<button type="button" class="btn-xs" data-gem-mode="${k}" aria-pressed="${ui.mode === k}">${esc(lbl)}</button>`).join("")}
      </div>
    ` : ""}

    ${filtered.length
      ? filtered.map(g => {
        const activePt = translateGemName(g.active.name);
        const activeIcon = g.active.iconUrl || repoeGemMeta(g.active.name)?.icon || "";
        const showEnSub = isPt && activePt.toLowerCase() !== g.active.name.toLowerCase();
        const dpsVal = g.dps ?? g.active.dps;
        const avgVal = g.avgDmg ?? g.active.avgDmg;
        const showSupportsOnly = ui.mode === "support";

        return `
          <div class="skill-card ${!g.enabled ? "disabled" : ""}">
            <div class="skill-head">
              <div class="gem-ico active-gem">${activeIcon ? `<img src="${esc(activeIcon)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-gem-fb>` : uiIc("jewel")}</div>
              <div class="skill-title">
                <strong>${esc(isPt ? activePt : g.active.name)}</strong>
                ${showEnSub ? `<small class="mut">${esc(g.active.name)}</small>` : ""}
                <div class="skill-meta">
                  ${g.active.level !== null ? `<span class="badge">Nv.${g.active.level}</span>` : ""}
                  ${g.active.quality ? `<span class="badge">+${g.active.quality}% Q</span>` : ""}
                  ${g.active.spirit ? `<span class="badge gold">✨ ${g.active.spirit} Esp.</span>` : ""}
                  ${g.slot ? `<span class="badge">${esc(g.slot)}</span>` : ""}
                </div>
              </div>
              <div class="skill-dps">
                ${dpsVal ? `<b>${formatCompactNumber(dpsVal)}</b><small>${esc(tr(lang, "dpsLabel"))}</small>`
                  : avgVal ? `<b>${formatCompactNumber(avgVal)}</b><small>${esc(tr(lang, "avgDmgLabel"))}</small>`
                  : `<small class="mut">s/ DPS</small>`}
              </div>
            </div>

            ${(g.castSpeed || g.critChance) ? `
              <div class="skill-stats-row">
                ${g.castSpeed ? `<span>Veloc.: <b>${g.castSpeed.toFixed(2)}/s</b></span>` : ""}
                ${g.critChance ? `<span>Crítico: <b>${g.critChance.toFixed(1)}%</b></span>` : ""}
                <span>Reforços: <b>${g.supports.length}</b></span>
              </div>` : ""}

            ${g.supports.length ? `
              <div class="sup-list ${showSupportsOnly ? "expanded" : ""}">
                <div class="sup-lbl">${esc(tr(lang, "supports"))} (${g.supports.length})</div>
                <div class="sup-chips">
                  ${g.supports.map(s => {
                    const sPt = translateGemName(s.name);
                    const sIcon = s.iconUrl || repoeGemMeta(s.name)?.icon || "";
                    const label = isPt ? sPt : s.name;
                    const sub = isPt && sPt.toLowerCase() !== s.name.toLowerCase() ? ` title="${esc(s.name)}"` : "";
                    const meta = [s.level ? `N${s.level}` : "", s.quality ? `${s.quality}%` : ""].filter(Boolean).join(" ");
                    return `<span class="sup-chip"${sub}>${sIcon ? `<img class="sup-ico" src="${esc(sIcon)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}<em>${esc(label)}</em>${meta ? ` <small>${esc(meta)}</small>` : ""}</span>`;
                  }).join("")}
                </div>
              </div>` : ""}

            <div class="skill-foot">
              <button type="button" class="btn-xs" data-ask-orio="gems">✦ Analisar no Orio</button>
            </div>
          </div>`;
      }).join("")
      : `<p class="mut">${esc(tr(lang, "noGems"))}</p>`}

    ${groups.length && !c.fullDps ? `<p class="opt-hint" style="text-align:left">Dica: ao importar o código do <b>poe.ninja</b> (PoB), o DPS/Dano médio e o nível/qualidade das gemas aparecem automaticamente quando incluídos no export.</p>` : ""}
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
