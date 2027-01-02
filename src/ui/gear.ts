import { translatePtText, tr } from "../data/i18n";
import { ART_SVGS, artIc } from "../data/icons";
import { RARITY_COLOR, SLOTS } from "../data/slots";
import { buildTradeUrl, TRADE_CATEGORIES } from "../services/orio";
import { itemCacheKey, poe2dbPageUrl } from "../services/poe2db";
import { store } from "../services/store";
import type { ItemData } from "../types";
import { byId, esc } from "./dom";

export interface GearSlotEntry {
  slotKey: string;
  label: string;
  item: ItemData | null;
  icon: string;
}

export interface GearUiState {
  set: 1 | 2;
  selectedIndex: number | null;
  entries: GearSlotEntry[];
  fetchingPhotos: boolean;
}

function slotImageHtml(item: ItemData | null, slotKey: string, icon: string): string {
  if (!item) return artIc(icon);
  const url = item.iconUrl || store.state.poe2db.imgCache[itemCacheKey(item, slotKey)];
  if (!url || url === "__none__") return artIc(icon);
  return `<img src="${esc(url)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-fb-icon="${esc(icon)}">`;
}

function attachImgFallbacks(container: HTMLElement): void {
  container.querySelectorAll<HTMLImageElement>("img[data-fb-icon]").forEach(img => {
    img.addEventListener("error", () => {
      const icon = img.dataset.fbIcon || "star";
      const wrap = document.createElement("span");
      wrap.innerHTML = ART_SVGS[icon] ?? "";
      img.replaceWith(wrap.firstElementChild ?? wrap);
    }, { once: true });
  });
}

export function renderGear(ui: GearUiState): void {
  const host = byId("gear");
  if (!host) return;

  const lang = store.state.lang;
  const rec = store.active();
  const it = rec.char.itens;
  const isPt = lang === "pt" && store.state.translateItems;
  ui.entries = [];

  const pushBtn = (slotKey: string, item: ItemData | null, icon: string, label: string, style = ""): string => {
    const idx = ui.entries.push({ slotKey, label, item, icon }) - 1;
    const color = item ? RARITY_COLOR[item.r] : "#888";
    const nm = item ? (isPt ? translatePtText(item.n) : item.n) : "";
    return `<button type="button" class="slot ${item ? "on" : ""}" data-gear-idx="${idx}" style="${style}${item ? `;--r:${color}` : ""}" aria-label="${esc(label + (nm ? `: ${nm}` : ""))}" aria-pressed="${ui.selectedIndex === idx}">${slotImageHtml(item, slotKey, icon)}</button>`;
  };

  const dollHtml = Object.entries(SLOTS).map(([k, cfg]) => {
    const label = lang === "en" ? cfg.labelEn : cfg.labelPt;
    const key = ui.set === 2 && k.startsWith("Weapon") ? `${k} Swap` : k;
    return pushBtn(key, it[key] ?? null, cfg.icon, label, `grid-column:${cfg.col};grid-row:${cfg.row}/span ${cfg.span}`);
  }).join("");

  const jewelItems: (ItemData | null)[] = rec.char.joias.length ? rec.char.joias : [null, null, null, null];
  const jewelsHtml = jewelItems.map(j => pushBtn("Jewel", j, "jewel", tr(lang, "jewels"))).join("");

  let detHtml = `<small class="mut">${esc(tr(lang, "emptyHint"))}</small>`;
  const selected = ui.selectedIndex !== null ? ui.entries[ui.selectedIndex] : null;
  if (selected) {
    if (!selected.item) {
      detHtml = `<strong style="color:var(--gold)">${esc(selected.label)}</strong><br><span class="mut">${esc(tr(lang, "noItem"))}</span>`;
    } else {
      const item = selected.item;
      const color = RARITY_COLOR[item.r];
      const nm = isPt ? translatePtText(item.n) : item.n;
      const base = item.b ? (isPt ? translatePtText(item.b) : item.b) : "";
      const dbUrl = poe2dbPageUrl(item);
      const cleanSlot = selected.slotKey.replace(" Swap", "");
      const tradeSlot = TRADE_CATEGORIES[cleanSlot] ? cleanSlot : "Ring";
      const tradeUrl = buildTradeUrl(tradeSlot, rec.profile.league, "budget");
      detHtml = `
        <div class="det-head">
          <div class="det-thumb" style="--r:${color}">${slotImageHtml(item, selected.slotKey, selected.icon)}</div>
          <div class="det-title">
            <strong style="--r:${color}">${esc(nm)}</strong>
            <div class="det-base">${esc(selected.label)}${base ? ` · ${esc(base)}` : ""} · ${esc(item.r)}</div>
          </div>
        </div>
        <ul class="det-mods">${item.m.map(m => `<li>${esc(isPt ? translatePtText(m) : m)}</li>`).join("")}</ul>
        <div class="det-actions">
          <a class="btn-xs btn-link" href="${esc(dbUrl)}" target="_blank" rel="noopener">${esc(tr(lang, "viewPoe2db"))}</a>
          <a class="btn-xs btn-link" href="${esc(tradeUrl)}" target="_blank" rel="noopener">${esc(tr(lang, "upgradesTrade"))}</a>
          <button type="button" class="btn-xs" data-ask-orio="trade">${esc(tr(lang, "askOrio"))}</button>
        </div>`;
    }
  }

  host.innerHTML = `
    <div class="sec-head-row">
      <h2>${esc(tr(lang, "gear"))}</h2>
      <button type="button" id="btn-fetch-gear-imgs" class="btn-chip" ${ui.fetchingPhotos ? "disabled" : ""}>
        ${ui.fetchingPhotos ? "⏳ ..." : esc(tr(lang, "photosBtn"))}
      </button>
    </div>
    <div class="sw">
      <button type="button" data-gear-set="1" aria-pressed="${ui.set === 1}">I</button>
      <button type="button" data-gear-set="2" aria-pressed="${ui.set === 2}">II</button>
    </div>
    <div id="eq">
      <div class="doll">${dollHtml}</div>
      <h3>${esc(tr(lang, "jewels"))}</h3>
      <div class="jw">${jewelsHtml}</div>
    </div>
    <div id="det" aria-live="polite">${detHtml}</div>
  `;

  attachImgFallbacks(host);
}
