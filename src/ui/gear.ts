import { resolveClassMeta } from "../data/classes";
import { translatePtText, tr } from "../data/i18n";
import { ART_SVGS, artIc, uiIc } from "../data/icons";
import { RARITY_COLOR, SLOTS } from "../data/slots";
import { parseItemModStats } from "../services/orio";
import { repoeItemIcon } from "../services/repoe";
import { store } from "../services/store";
import type { GearOverlayConfig, ItemData } from "../types";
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

interface AffixVisual {
  ico: string;
  col: string;
}

function classifyAffix(modText: string): AffixVisual {
  const s = modText.toLowerCase();
  if (/all elemental res|todas as resist[êe]ncias elementais|resist[êe]ncias elementais/.test(s)) return { ico: "shield", col: "var(--gold2)" };
  if (/fire resistance|resist[êe]ncia a fogo|fire damage|dano de fogo|ignite|incend/.test(s)) return { ico: "fire", col: "var(--fire)" };
  if (/cold resistance|resist[êe]ncia a gelo|cold damage|dano de gelo|freeze|chill|congel/.test(s)) return { ico: "cold", col: "var(--cold)" };
  if (/lightning resistance|resist[êe]ncia a raio|lightning damage|dano de raio|shock|eletrific/.test(s)) return { ico: "light", col: "var(--light)" };
  if (/chaos resistance|resist[êe]ncia a caos|chaos damage|dano de caos|poison|venen/.test(s)) return { ico: "chaos", col: "var(--chaos)" };
  if (/maximum life|vida m[áa]xima|life regen|regen.*vida|life leech|roubo de vida|\blife\b|\bvida\b/.test(s)) return { ico: "heart", col: "var(--life)" };
  if (/energy shield|escudo de energia/.test(s)) return { ico: "es", col: "var(--es)" };
  if (/evasion|evas[ãa]o|deflect/.test(s)) return { ico: "evasion", col: "var(--eva)" };
  if (/armour|armadura|block|bloqueio|physical damage reduction/.test(s)) return { ico: "armour", col: "var(--gold)" };
  if (/\bmana\b/.test(s)) return { ico: "drop", col: "#5a9cff" };
  if (/spirit|esp[íi]rito/.test(s)) return { ico: "spirit", col: "#c59bff" };
  if (/movement speed|velocidade de movimento/.test(s)) return { ico: "boot", col: "#6ee7b7" };
  if (/all attributes|todos os atributos/.test(s)) return { ico: "star", col: "var(--gold2)" };
  if (/strength|for[çc]a/.test(s)) return { ico: "str", col: "#f08060" };
  if (/dexterity|destreza|accuracy|precis[ãa]o/.test(s)) return { ico: "dex", col: "#66e09a" };
  if (/intelligence|intelig[êe]ncia/.test(s)) return { ico: "int", col: "#69baff" };
  if (/critical|cr[íi]tico/.test(s)) return { ico: "spark", col: "#fde047" };
  if (/attack speed|cast speed|velocidade de ataque|velocidade de conjura/.test(s)) return { ico: "dex", col: "#38bdf8" };
  if (/level of all|n[íi]vel de todas|skill gem|gema de habilidade/.test(s)) return { ico: "star", col: "#c084fc" };
  if (/flask|frasco|charm|patu[áa]|charge|carga/.test(s)) return { ico: "flask", col: "#fb923c" };
  if (/rarity|raridade|quantity|quantidade/.test(s)) return { ico: "coin", col: "#facc15" };
  if (/rune|runa|socket|engaste|corrupt|corromp/.test(s)) return { ico: "rune", col: "#7ce8c8" };
  if (/damage|dano|physical|f[íi]sico|spell|magia|elemental/.test(s)) return { ico: "wp", col: "#f59e0b" };
  return { ico: "star", col: "var(--mut)" };
}

function getResBadges(item: ItemData): Array<{ key: string; ico: string; col: string; label: string; val: number }> {
  const s = parseItemModStats(item.m);
  const out: Array<{ key: string; ico: string; col: string; label: string; val: number }> = [];
  if (s.fire > 0) out.push({ key: "fire", ico: "fire", col: "var(--fire)", label: "Fogo", val: s.fire });
  if (s.cold > 0) out.push({ key: "cold", ico: "cold", col: "var(--cold)", label: "Gelo", val: s.cold });
  if (s.light > 0) out.push({ key: "light", ico: "light", col: "var(--light)", label: "Raio", val: s.light });
  if (s.chaos > 0) out.push({ key: "chaos", ico: "chaos", col: "var(--chaos)", label: "Caos", val: s.chaos });
  return out;
}

// Ícones principais sobrepostos na peça de equipamento, respeitando toggles, posição e direção configurados pelo usuário
function slotOverlayHtml(item: ItemData | null, cfg: GearOverlayConfig): string {
  if (!item || !item.m?.length) return "";
  const s = parseItemModStats(item.m);
  const icons: Array<{ ico: string; col: string; title: string }> = [];

  if (cfg.res) {
    if (s.fire > 0) icons.push({ ico: "fire", col: "var(--fire)", title: `Fogo +${s.fire}%` });
    if (s.cold > 0) icons.push({ ico: "cold", col: "var(--cold)", title: `Gelo +${s.cold}%` });
    if (s.light > 0) icons.push({ ico: "light", col: "var(--light)", title: `Raio +${s.light}%` });
    if (s.chaos > 0) icons.push({ ico: "chaos", col: "var(--chaos)", title: `Caos +${s.chaos}%` });
  }
  if (cfg.life) {
    if (s.life > 0) icons.push({ ico: "heart", col: "var(--life)", title: `Vida +${s.life}` });
    if (s.es > 0) icons.push({ ico: "es", col: "var(--es)", title: `ES +${s.es}` });
  }
  if (cfg.attr) {
    if (s.spirit > 0) icons.push({ ico: "spirit", col: "#c59bff", title: `Espírito +${s.spirit}` });
    if (s.str > 0) icons.push({ ico: "str", col: "#f08060", title: `Força +${s.str}` });
    if (s.dex > 0) icons.push({ ico: "dex", col: "#66e09a", title: `Destreza +${s.dex}` });
    if (s.int > 0) icons.push({ ico: "int", col: "#69baff", title: `Inteligência +${s.int}` });
  }
  if (cfg.speed) {
    if (s.ms > 0) icons.push({ ico: "boot", col: "#6ee7b7", title: `Mov. +${s.ms}%` });
    if (s.speed > 0) icons.push({ ico: "dex", col: "#38bdf8", title: `Veloc. +${s.speed}%` });
  }
  if (cfg.dmg) {
    if (s.crit > 0) icons.push({ ico: "spark", col: "#fde047", title: `Crítico +${s.crit}%` });
    else if (item.m.some(m => /damage|dano/i.test(m))) icons.push({ ico: "wp", col: "#f59e0b", title: "Dano" });
  }

  if (!icons.length) return "";
  // Limita a 4 ícones visuais limpos para nunca cobrir a arte do item
  const shown = icons.slice(0, 4);
  return `<span class="slot-ov pos-${cfg.pos} dir-${cfg.dir}" aria-hidden="true">${shown.map(ic => `<span class="sov-i" style="--ic:${ic.col}" title="${esc(ic.title)}">${uiIc(ic.ico)}</span>`).join("")}</span>`;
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
  const ov = store.state.gearOverlay;
  ui.entries = [];

  const pushBtn = (slotKey: string, item: ItemData | null, icon: string, label: string, style = "", extraClass = ""): string => {
    const idx = ui.entries.push({ slotKey, label, item, icon }) - 1;
    const color = item ? RARITY_COLOR[item.r] : "#888";
    const nm = item ? (isPt ? translatePtText(item.n) : item.n) : "";
    return `<button type="button" class="slot ${extraClass} ${item ? "on" : ""}" data-gear-idx="${idx}" style="${style}${item ? `;--r:${color}` : ""}" aria-label="${esc(label + (nm ? `: ${nm}` : ""))}" aria-pressed="${ui.selectedIndex === idx}">${slotImageHtml(item, icon, slotKey)}${slotOverlayHtml(item, ov)}</button>`;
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
      const resBadges = getResBadges(item);
      const resStripHtml = resBadges.length
        ? `<div class="det-res-strip" aria-label="Resistências do item">
            ${resBadges.map(r => `<span class="det-res-pill" style="--rc:${r.col}">${uiIc(r.ico)}<b>+${r.val}%</b><small>${esc(r.label)}</small></span>`).join("")}
          </div>`
        : `<div class="det-res-strip"><span class="det-res-empty">${uiIc("shield")} Sem resistências neste item</span></div>`;

      detHtml = `
        <div class="det-head">
          <div class="det-thumb" style="--r:${color}">${slotImageHtml(item, selected.icon, selected.slotKey)}</div>
          <div class="det-title">
            <strong style="--r:${color}">${esc(nm)}</strong>
            <div class="det-base">${esc(selected.label)}${base ? ` · ${esc(base)}` : ""} · ${esc(item.r)}</div>
            ${resStripHtml}
          </div>
        </div>
        <ul class="det-mods">${item.m.map(m => {
          const text = isPt ? translatePtText(m) : m;
          const af = classifyAffix(text);
          return `<li style="--mc:${af.col}"><span class="mod-ico">${uiIc(af.ico)}</span><span class="mod-txt">${esc(text)}</span></li>`;
        }).join("")}</ul>`;
    }
  }

  // Barra compacta (pinça) para escolher quais ícones aparecem por cima das peças sem abrir outra aba
  const ovPills: Array<[keyof Pick<GearOverlayConfig, "res" | "life" | "attr" | "speed" | "dmg">, string]> = [
    ["res", "Resist."],
    ["life", "Vida/ES"],
    ["attr", "Atrib."],
    ["speed", "Veloc."],
    ["dmg", "Dano"]
  ];

  host.innerHTML = `
    <div class="sec-head-row">
      <h2>${esc(tr(lang, "gear"))}</h2>
      <div class="sw" style="margin:0">
        <button type="button" data-gear-set="1" aria-pressed="${ui.set === 1}">I</button>
        <button type="button" data-gear-set="2" aria-pressed="${ui.set === 2}">II</button>
      </div>
    </div>
    <div class="gear-ov-bar" aria-label="Mostrar ícones sobre os itens">
      ${ovPills.map(([k, lbl]) =>
        `<button type="button" class="ov-pill" data-gov-toggle="${k}" aria-pressed="${ov[k]}">${ov[k] ? "✓ " : ""}${lbl}</button>`
      ).join("")}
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
