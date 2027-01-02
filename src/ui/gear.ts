import { resolveClassMeta } from "../data/classes";
import { translatePtText, tr } from "../data/i18n";
import { ART_SVGS, artIc, uiIc } from "../data/icons";
import { RARITY_COLOR, SLOTS } from "../data/slots";
import { buildTradeUrl, TRADE_CATEGORIES } from "../services/orio";
import { repoeItemIcon } from "../services/repoe";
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
}

// Prioridade: ícone oficial da API GGG -> ícone .webp de repoe-fork/poe2 -> arte SVG offline
function slotImageHtml(item: ItemData | null, icon: string, slotKey = ""): string {
  const url = item?.iconUrl || repoeItemIcon(item?.n, item?.b, item ? slotKey : (slotKey.startsWith("Prospero Coin") ? slotKey : ""));
  if (!url) return artIc(icon);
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

function findMatchingItems(items: Record<string, ItemData>, preferredKeys: string[], pattern: RegExp, count: number): Array<{ key: string; item: ItemData | null }> {
  const used = new Set<string>();
  const out: Array<{ key: string; item: ItemData | null }> = [];
  for (const k of preferredKeys) {
    if (out.length >= count) break;
    if (items[k]) {
      used.add(k);
      out.push({ key: k, item: items[k] });
    }
  }
  for (const [k, item] of Object.entries(items)) {
    if (out.length >= count) break;
    if (!used.has(k) && pattern.test(k)) {
      used.add(k);
      out.push({ key: k, item });
    }
  }
  while (out.length < count) {
    out.push({ key: preferredKeys[out.length] ?? `Slot ${out.length + 1}`, item: null });
  }
  return out;
}

export function renderGear(ui: GearUiState): void {
  const host = byId("gear");
  if (!host) return;

  const lang = store.state.lang;
  const rec = store.active();
  const it = rec.char.itens;
  const isPt = lang === "pt" && store.state.translateItems;
  const classMeta = resolveClassMeta(rec.char.classe, rec.char.baseClasse);
  ui.entries = [];

  const pushBtn = (slotKey: string, item: ItemData | null, icon: string, label: string, style = "", extraClass = ""): string => {
    const idx = ui.entries.push({ slotKey, label, item, icon }) - 1;
    const color = item ? RARITY_COLOR[item.r] : "#888";
    const nm = item ? (isPt ? translatePtText(item.n) : item.n) : "";
    return `<button type="button" class="slot ${extraClass} ${item ? "on" : ""}" data-gear-idx="${idx}" style="${style}${item ? `;--r:${color}` : ""}" aria-label="${esc(label + (nm ? `: ${nm}` : ""))}" aria-pressed="${ui.selectedIndex === idx}">${slotImageHtml(item, icon, slotKey)}</button>`;
  };

  const dollHtml = Object.entries(SLOTS).map(([k, cfg]) => {
    const label = lang === "en" ? cfg.labelEn : cfg.labelPt;
    const key = ui.set === 2 && k.startsWith("Weapon") ? `${k} Swap` : k;
    return pushBtn(key, it[key] ?? null, cfg.icon, label, `grid-column:${cfg.col};grid-row:${cfg.row}/span ${cfg.span}`);
  }).join("");

  let exclusiveHtml = "";
  if (classMeta.exclusive === "prospero") {
    const coins = findMatchingItems(it, ["Prospero Coin 1", "Prospero Coin 2"], /prospero|coin|moeda/i, 2);
    exclusiveHtml = `
      <div class="exclusive-gear prospero">
        <div class="exclusive-head">
          ${uiIc("coin")}
          <div>
            <strong>${esc(tr(lang, "prosperoTitle"))}</strong>
            <small>${esc(tr(lang, "prosperoSub"))}</small>
          </div>
        </div>
        <div class="coin-slots">
          ${coins.map((c, idx) => {
            const lbl = `${tr(lang, "prosperoSlot")} ${idx + 1}`;
            return `<div class="coin-slot-wrap">${pushBtn(c.key, c.item, "coin", lbl, "", "coin-slot")}<span>#${idx + 1}</span></div>`;
          }).join("")}
        </div>
      </div>`;
  } else if (classMeta.exclusive === "monk_runes") {
    const runes = findMatchingItems(it, ["Rune 1", "Rune 2", "Rune 3", "Rune 4"], /rune|runa/i, 4);
    exclusiveHtml = `
      <div class="exclusive-gear monk-runes">
        <div class="exclusive-head">
          ${uiIc("rune")}
          <div>
            <strong>${esc(tr(lang, "monkRunesTitle"))}</strong>
            <small>${esc(tr(lang, "monkRunesSub"))}</small>
          </div>
        </div>
        <div class="rune-doll" aria-label="${esc(tr(lang, "monkRunesTitle"))}">
          <div class="rune-pos rune-top">${pushBtn(runes[0].key, runes[0].item, "rune", `${tr(lang, "runeSlot")} 1`, "", "rune-slot")}</div>
          <div class="rune-pos rune-left">${pushBtn(runes[1].key, runes[1].item, "rune", `${tr(lang, "runeSlot")} 2`, "", "rune-slot")}</div>
          <div class="rune-core" aria-hidden="true">${uiIc("class_monk")}</div>
          <div class="rune-pos rune-right">${pushBtn(runes[2].key, runes[2].item, "rune", `${tr(lang, "runeSlot")} 3`, "", "rune-slot")}</div>
          <div class="rune-pos rune-bottom">${pushBtn(runes[3].key, runes[3].item, "rune", `${tr(lang, "runeSlot")} 4`, "", "rune-slot")}</div>
        </div>
      </div>`;
  }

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
      const cleanSlot = selected.slotKey.replace(" Swap", "");
      const tradeSlot = TRADE_CATEGORIES[cleanSlot] ? cleanSlot : "Ring";
      const tradeUrl = buildTradeUrl(tradeSlot, rec.profile.league, "budget");
      detHtml = `
        <div class="det-head">
          <div class="det-thumb" style="--r:${color}">${slotImageHtml(item, selected.icon, selected.slotKey)}</div>
          <div class="det-title">
            <strong style="--r:${color}">${esc(nm)}</strong>
            <div class="det-base">${esc(selected.label)}${base ? ` · ${esc(base)}` : ""} · ${esc(item.r)}</div>
          </div>
        </div>
        <ul class="det-mods">${item.m.map(m => `<li>${esc(isPt ? translatePtText(m) : m)}</li>`).join("")}</ul>
        <div class="det-actions">
          <a class="btn-xs btn-link" href="${esc(tradeUrl)}" target="_blank" rel="noopener">${esc(tr(lang, "upgradesTrade"))}</a>
          <button type="button" class="btn-xs" data-ask-orio="trade">${esc(tr(lang, "askOrio"))}</button>
        </div>`;
    }
  }

  host.innerHTML = `
    <div class="sec-head-row">
      <h2>${esc(tr(lang, "gear"))}</h2>
    </div>
    <div class="sw">
      <button type="button" data-gear-set="1" aria-pressed="${ui.set === 1}">I</button>
      <button type="button" data-gear-set="2" aria-pressed="${ui.set === 2}">II</button>
    </div>
    <div id="eq">
      <div class="doll">${dollHtml}</div>
      ${exclusiveHtml}
      <h3>${esc(tr(lang, "jewels"))}</h3>
      <div class="jw">${jewelsHtml}</div>
    </div>
    <div id="det" aria-live="polite">${detHtml}</div>
  `;

  attachImgFallbacks(host);
}
