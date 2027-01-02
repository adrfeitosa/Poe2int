import { tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { store } from "../services/store";
import { byId, esc } from "./dom";

export function renderGems(filter: string, onFilter: (val: string) => void): void {
  const host = byId("gems");
  if (!host) return;

  const lang = store.state.lang;
  const gems = store.active().char.gemas;
  const q = filter.trim().toLowerCase();
  const filtered = q ? gems.filter(g => g.some(n => n.toLowerCase().includes(q))) : gems;
  const prev = byId<HTMLInputElement>("gem-search");
  const focused = document.activeElement === prev;
  const caret = focused ? prev?.selectionStart ?? null : null;

  host.innerHTML = `
    <h2>${esc(tr(lang, "gems"))} <span class="badge">${filtered.length}/${gems.length}</span></h2>
    ${gems.length ? `<input id="gem-search" class="search-bar" type="search" placeholder="${esc(tr(lang, "filterGems"))}" value="${esc(filter)}">` : ""}
    ${filtered.length
      ? filtered.map(g => `
        <div class="gem">
          <div class="gem-ico">${uiIc("jewel")}</div>
          <div>
            <strong>${esc(g[0])}</strong>
            ${g.length > 1 ? `<div class="mut" style="font-size:.8rem">${g.slice(1).map(esc).join(" · ")}</div>` : ""}
          </div>
        </div>`).join("")
      : `<p class="mut">${esc(tr(lang, "noGems"))}</p>`}
  `;

  const next = byId<HTMLInputElement>("gem-search");
  if (next) {
    next.oninput = () => onFilter(next.value);
    if (focused) {
      next.focus();
      if (caret !== null) next.setSelectionRange(caret, caret);
    }
  }
}
