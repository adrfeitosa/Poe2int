import { computeCampaignSummary, formatActLabel } from "../data/campaign";
import { formatClassLabel, resolveClassMeta } from "../data/classes";
import { tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { DEFAULT_LEAGUE } from "../data/slots";
import { buildTradeUrl } from "../services/orio";
import { clamp, store } from "../services/store";
import { byId, esc } from "./dom";

export interface HeroUiState {
  selectedRes: string | null;
  showCfg: boolean;
}

export function renderHero(ui: HeroUiState): void {
  const host = byId("hero");
  if (!host) return;

  const lang = store.state.lang;
  const rec = store.active();
  const c = rec.char;
  const prof = rec.profile;
  const mods = store.state.heroModules;
  const camp = computeCampaignSummary(rec.quests);
  const rawPen = Number.isFinite(Number(prof.resPenalty)) ? Number(prof.resPenalty) : 0;
  const pen = c.resIncludesPenalty ? 0 : rawPen;
  const eff = (v: number | null) => (v !== null && Number.isFinite(v) ? v + pen : null);
  const profiles = store.state.profiles;
  const classMeta = resolveClassMeta(c.classe, c.baseClasse);
  const classLabel = formatClassLabel(classMeta, lang);
  const lvlText = c.hasData && c.nivel !== null ? `${tr(lang, "levelShort")}${c.nivel}` : "";
  const penLabel = c.resIncludesPenalty
    ? "Pen. PoE2 aplicada"
    : `${esc(tr(lang, "penalty"))}: ${esc(rawPen)}%`;

  const rings = [
    { key: "fogo", label: tr(lang, "fire"), ico: "fire", raw: c.fogo, val: eff(c.fogo), over: c.fogoOverCap ?? null, col: "var(--fire)", cap: 75 },
    { key: "gelo", label: tr(lang, "cold"), ico: "cold", raw: c.gelo, val: eff(c.gelo), over: c.geloOverCap ?? null, col: "var(--cold)", cap: 75 },
    { key: "raio", label: tr(lang, "light"), ico: "light", raw: c.raio, val: eff(c.raio), over: c.raioOverCap ?? null, col: "var(--light)", cap: 75 },
    { key: "caos", label: tr(lang, "chaos"), ico: "chaos", raw: c.caos, val: eff(c.caos), over: c.caosOverCap ?? null, col: "var(--chaos)", cap: 30 }
  ];

  const profBar = profiles.length > 1
    ? `<div class="hero-profile-bar">
        ${uiIc("user")}
        <select id="hero-prof-sel" aria-label="Selecionar personagem">
          ${profiles.map(p => `<option value="${esc(p.id)}" ${p.id === store.state.activeProfileId ? "selected" : ""}>${esc(p.profile.name)} (${tr(lang, "levelShort")}${esc(p.char.nivel ?? "–")})</option>`).join("")}
        </select>
        <button type="button" class="btn-xs" data-new-prof title="Novo personagem">+</button>
      </div>`
    : "";

  const modPanel = ui.showCfg
    ? `<div class="hero-mod-panel" aria-label="${esc(tr(lang, "heroModulesTitle"))}">
        ${([
          ["defenses", tr(lang, "defenses")],
          ["resists", tr(lang, "resists")],
          ["attrs", tr(lang, "quickAttrs")],
          ["campaign", tr(lang, "campaign")]
        ] as const).map(([k, lbl]) =>
          `<button type="button" data-hmod="${k}" aria-pressed="${mods[k]}">${mods[k] ? "✓ " : ""}${esc(lbl)}</button>`
        ).join("")}
      </div>`
    : "";

  const header = `
    <div class="hero-head">
      <button type="button" class="hero-id-btn" data-open-view="char" data-open-ctab="attrs" aria-label="${esc(`${prof.name} · ${tr(lang, "char")}`)}">
        <div class="hero-crest ${c.hasData ? "active" : ""}">
          ${uiIc(c.hasData ? classMeta.iconKey : "user")}
          ${lvlText ? `<span class="hero-lvl-pill">${esc(lvlText)}</span>` : ""}
        </div>
        <div class="hero-title">
          <div class="hero-name-row">
            <b>${esc(prof.name)}</b>
            ${!c.hasData ? `<span class="badge warn">${esc(tr(lang, "noData"))}</span>` : ""}
          </div>
          <div class="hero-class-line">${esc(classLabel || tr(lang, "noClass"))}</div>
          <div class="hero-meta">
            <span>${esc(prof.league || c.liga || DEFAULT_LEAGUE)}</span>
          </div>
        </div>
      </button>
      <button type="button" id="btn-hero-cfg" class="hero-toggle-btn" aria-pressed="${ui.showCfg}" aria-label="${esc(tr(lang, "heroModulesTitle"))}" title="${esc(tr(lang, "heroModulesTitle"))}">
        ${uiIc("sliders")}
      </button>
    </div>
    ${profBar}
    ${modPanel}
  `;

  if (!c.hasData) {
    host.innerHTML = `${header}
      <div class="hero-empty">
        <strong>${esc(tr(lang, "emptyHeroTitle"))}</strong>
        <p>${esc(tr(lang, "emptyHeroText"))}</p>
        <div class="row" style="justify-content:center">
          <button type="button" class="btn-sm btn-primary" data-open-view="sys" data-open-tab="connections">${esc(tr(lang, "syncSourcesBtn"))}</button>
        </div>
      </div>`;
    return;
  }

  let body = "";

  if (mods.defenses) {
    const lifePct = clamp(((c.vida ?? 0) / 3000) * 100, 10, 100);
    const esPct = clamp(((c.escudo ?? 0) / 2500) * 100, 6, 100);
    const evaPct = clamp(((c.evasao ?? 0) / 10000) * 100, 6, 100);
    const armPct = clamp(((c.armadura ?? 0) / 10000) * 100, 6, 100);
    body += `
      <div class="hud-module">
        <div class="hud-mod-lbl"><span>${esc(tr(lang, "defenses"))}</span></div>
        <div class="hud-bars">
          <button type="button" class="hbar life" data-open-view="char" data-open-ctab="attrs">
            <div class="hbar-lbl"><span>${uiIc("heart")}${esc(tr(lang, "life"))}</span><b>${esc(c.vida ?? "–")}</b></div>
            <div class="hbar-track"><div class="hbar-fill" style="width:${lifePct}%"></div></div>
          </button>
          <button type="button" class="hbar es" data-open-view="char" data-open-ctab="attrs">
            <div class="hbar-lbl"><span>${uiIc("es")}${esc(tr(lang, "es"))}</span><b>${esc(c.escudo ?? 0)}</b></div>
            <div class="hbar-track"><div class="hbar-fill" style="width:${esPct}%"></div></div>
          </button>
          <button type="button" class="hbar eva" data-open-view="char" data-open-ctab="attrs">
            <div class="hbar-lbl"><span>${uiIc("evasion")}${esc(tr(lang, "evasion"))}</span><b>${esc(c.evasao ?? 0)}</b></div>
            <div class="hbar-track"><div class="hbar-fill" style="width:${evaPct}%"></div></div>
          </button>
          <button type="button" class="hbar arm" data-open-view="char" data-open-ctab="attrs">
            <div class="hbar-lbl"><span>${uiIc("armour")}${esc(tr(lang, "armour"))}</span><b>${esc(c.armadura ?? 0)}</b></div>
            <div class="hbar-track"><div class="hbar-fill" style="width:${armPct}%"></div></div>
          </button>
        </div>
      </div>`;
  }

  if (mods.resists) {
    const sel = rings.find(x => x.key === ui.selectedRes);
    let drawer = "";
    if (sel) {
      const miss = sel.val !== null ? Math.max(0, sel.cap - sel.val) : null;
      const freeBuffs = rec.quests.filter(q => !q.done && q.cat === "res" && (q.resKey === sel.key || q.resKey === "all"));
      const tradeUrl = buildTradeUrl("Ring", prof.league, "budget");
      drawer = `
        <div class="res-detail-box">
          <div class="res-detail-top">
            <strong style="color:${sel.col}">${esc(sel.label)} · ${sel.val !== null ? `${esc(sel.val)}%` : "–"}</strong>
            <button type="button" class="btn-xs" data-close-res aria-label="Fechar">✕</button>
          </div>
          <div class="res-detail-stats">
            <span>${c.resIncludesPenalty ? "Líq." : esc(tr(lang, "base"))}: <b>${sel.raw !== null ? `${esc(sel.raw)}%` : "–"}</b></span>
            <span>${c.resIncludesPenalty ? "Pen. PoE2: <b>inclusa</b>" : `${esc(tr(lang, "penalty"))}: <b>${esc(rawPen)}%</b>`}</span>
            ${sel.over !== null ? `<span>Overcap: <b>+${esc(sel.over)}%</b></span>` : `<span>${esc(tr(lang, "goal"))}: <b>${sel.cap}%</b></span>`}
            <span>${miss === 0 ? `<b style="color:var(--ok)">${esc(tr(lang, "capReached"))}</b>` : `${esc(tr(lang, "missing"))} <b style="color:var(--err)">${esc(miss)}%</b>`}</span>
          </div>
          ${freeBuffs.length ? `<div class="mut" style="font-size:.78rem;margin-bottom:7px">${esc(tr(lang, "pendingFree"))} ${freeBuffs.map(q => `${esc(formatActLabel(q.act, lang))} (${esc(q.name)})`).join(", ")}</div>` : ""}
          <div class="row" style="gap:6px">
            <a class="ai-trade-btn" href="${esc(tradeUrl)}" target="_blank" rel="noopener">🛒 ${esc(tr(lang, "searchInTrade"))}</a>
            <button type="button" class="btn-xs" data-ask-orio="res">${esc(tr(lang, "askOrio"))}</button>
          </div>
        </div>`;
    }

    body += `
      <div class="hud-module">
        <div class="hud-mod-lbl"><span>${esc(tr(lang, "resists"))}</span><span>${penLabel}</span></div>
        <div class="rings">
          ${rings.map(r => {
            const pct = clamp(r.val !== null ? (r.val / r.cap) * 100 : 0, 0, 100);
            const bad = r.val !== null && r.val < r.cap;
            return `<button type="button" class="ring ${bad ? "bad" : ""}" data-res="${r.key}" aria-expanded="${ui.selectedRes === r.key}" style="--c:${r.col};--v:${pct}">
              <span class="ring-ico">${uiIc(r.ico)}</span>
              ${r.val !== null ? `${esc(r.val)}%` : "–"}
              <small>${esc(r.label)}</small>
            </button>`;
          }).join("")}
        </div>
        ${drawer}
      </div>`;
  }

  if (mods.attrs) {
    const quickAttrs = [
      { ico: "str", col: "#f08060", val: c.forca ?? "–", label: tr(lang, "str") },
      { ico: "dex", col: "#66e09a", val: c.destreza ?? "–", label: tr(lang, "dex") },
      { ico: "int", col: "#69baff", val: c.intel ?? "–", label: tr(lang, "int") },
      { ico: "spirit", col: "#c59bff", val: c.espirito ?? camp.spirit, label: tr(lang, "spirit") }
    ];
    body += `
      <div class="hud-module">
        <div class="hud-mod-lbl"><span>${esc(tr(lang, "quickAttrs"))}</span></div>
        <div class="hud-mini-strip">
          ${quickAttrs.map(a => `
            <button type="button" class="mini-pill" data-open-view="char" data-open-ctab="attrs" style="--sc:${a.col}">
              <span class="src-ico">${uiIc(a.ico)}</span>
              <b>${esc(a.val)}</b>
              <span class="mini-lbl">${esc(a.label)}</span>
            </button>`).join("")}
        </div>
      </div>`;
  }

  if (mods.campaign) {
    body += `
      <div class="hud-module">
        <button type="button" class="hero-camp-btn" data-open-view="char" data-open-ctab="campaign">
          <div class="hero-camp-top"><span>${esc(tr(lang, "campaign"))} PoE2 (${camp.totalDone}/${camp.total})</span><b>${camp.pct}% ›</b></div>
          <div class="prog-track"><div class="prog-fill" style="width:${camp.pct}%"></div></div>
          <div class="buff-chips">
            <span class="buff-chip ${camp.spirit >= 100 ? "ok" : ""}">✨ +${camp.spirit} Esp.</span>
            <span class="buff-chip ${camp.points >= 24 ? "ok" : ""}">⚔ +${camp.points} pts</span>
            <span class="buff-chip ${camp.fire >= 10 && camp.cold >= 10 && camp.light >= 10 ? "ok" : ""}">🔥${camp.fire}% ❄${camp.cold}% ⚡${camp.light}%</span>
            ${camp.charmSlot ? `<span class="buff-chip ok">🧿 +${camp.charmSlot}</span>` : ""}
          </div>
        </button>
      </div>`;
  }

  host.innerHTML = header + body;
}
