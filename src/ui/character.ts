import { ACT_META, autoDetectCampaignFromStats, calcPoE2ResPenalty, computeCampaignSummary } from "../data/campaign";
import { formatClassLabel, resolveClassMeta } from "../data/classes";
import { formatCompactNumber, tr } from "../data/i18n";
import { uiIc } from "../data/icons";
import { DEFAULT_LEAGUE } from "../data/slots";
import { clamp, store } from "../services/store";
import type { CharTabId, QuestFilter } from "../types";
import { backHudBtn, byId, esc, toast } from "./dom";

export interface CharacterUiState {
  tab: CharTabId;
  selectedAct: number;
}

function estimateEvadePct(evasion: number | null, level: number | null): number | null {
  if (evasion === null || evasion <= 0) return null;
  const lv = Math.max(1, level ?? 70);
  const atk = lv * 14 + 120;
  return clamp(Math.round((1 - atk / (atk + Math.pow(evasion / 5, 0.85) * 4)) * 100), 5, 90);
}

function estimatePhysMit(armour: number | null, level: number | null): number | null {
  if (armour === null || armour <= 0) return null;
  const hit = Math.max(150, (level ?? 70) * 18);
  return clamp(Math.round((armour / (armour + 5 * hit)) * 100), 1, 90);
}

function safeNum(v: number | null | undefined): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

export function renderCharacter(ui: CharacterUiState): void {
  const host = byId("p-char");
  if (!host) return;

  const lang = store.state.lang;
  const rec = store.active();
  const c = rec.char;
  const prof = rec.profile;
  const camp = computeCampaignSummary(rec.quests);
  const rawPen = Number.isFinite(Number(prof.resPenalty)) ? Number(prof.resPenalty) : 0;
  const pen = c.resIncludesPenalty ? 0 : rawPen;
  const eff = (v: number | null) => {
    const n = safeNum(v);
    return n !== null ? n + pen : null;
  };
  const profiles = store.state.profiles;
  const classMeta = resolveClassMeta(c.classe, c.baseClasse);
  const classLabel = formatClassLabel(classMeta, lang);

  const head = `
    <div class="subpage-head">
      ${backHudBtn(tr(lang, "backHud"))}
      <h2>${uiIc(classMeta.iconKey || "user")} ${esc(tr(lang, "char"))}</h2>
    </div>
    <div class="sub-tabs" role="tablist">
      <button type="button" role="tab" data-ctab="attrs" aria-pressed="${ui.tab === "attrs"}">${uiIc("scroll")}<span>${esc(tr(lang, "attrsTab"))}</span></button>
      <button type="button" role="tab" data-ctab="campaign" aria-pressed="${ui.tab === "campaign"}">${uiIc("trophy")}<span>${esc(tr(lang, "campTab"))} (${camp.pct}%)</span></button>
    </div>
  `;

  if (ui.tab === "attrs") {
    const vida = safeNum(c.vida);
    const escudo = safeNum(c.escudo);
    const mana = safeNum(c.mana);
    const evasao = safeNum(c.evasao);
    const armadura = safeNum(c.armadura);
    const forca = safeNum(c.forca);
    const destreza = safeNum(c.destreza);
    const intel = safeNum(c.intel);
    const espirito = safeNum(c.espirito);

    const vidaRegen = safeNum(c.vidaRegen);
    const esRegen = safeNum(c.esRegen);
    const esRecharge = safeNum(c.esRecharge);
    const manaRegen = safeNum(c.manaRegen);
    const accVal = safeNum(c.accuracy);

    const vidaRegenTxt = vidaRegen !== null
      ? `${vidaRegen.toFixed(1)}/s regen`
      : (vida ? `~${Math.round(vida * 0.015)}/s est.` : "Regen: –");
    const esSubTxt = esRegen
      ? `${esRegen.toFixed(1)}/s regen`
      : (esRecharge ? `${esRecharge.toFixed(0)}/s recarga` : (escudo ? `~${Math.round(escudo * 0.125)}/s recarga` : "Recarga: –"));
    const manaSubTxt = manaRegen !== null
      ? `${manaRegen.toFixed(1)}/s regen`
      : (mana ? `~${Math.round(mana * 0.04)}/s base` : "Regen: –");
    const evaPct = safeNum(c.evadeChance) ?? estimateEvadePct(evasao, c.nivel);
    const armPct = safeNum(c.physMit) ?? estimatePhysMit(armadura, c.nivel);
    const strBonus = forca !== null ? `+${forca * 2} Vida máx.` : "Vida máx. (+2/Força)";
    const dexBonus = accVal !== null
      ? `${accVal.toLocaleString("pt-BR")} Precisão (DB)`
      : (destreza !== null ? `+${destreza * 5} Precisão` : "Precisão (+5/Destreza)");
    const intBonus = intel !== null ? `+${intel * 2} Mana máx.` : "Mana máx. (+2/Int.)";

    // Cálculo de DPS total, média entre habilidades com DPS e dano médio por acerto
    const dpsList = (c.skills ?? [])
      .map(s => safeNum(s.dps))
      .filter((n): n is number => n !== null && n > 0);
    const fullDps = safeNum(c.fullDps);
    const avgSkillDps = dpsList.length
      ? Math.round(dpsList.reduce((acc, n) => acc + n, 0) / dpsList.length)
      : fullDps;
    const avgDmg = safeNum(c.avgDmg)
      ?? (c.skills ?? []).map(s => safeNum(s.avgDmg)).find((n): n is number => n !== null && n > 0)
      ?? null;
    const hasDpsStrip = Boolean(fullDps || avgSkillDps || avgDmg);

    const resRows: Array<{ label: string; ico: string; raw: number | null; effVal: number | null; over: number | null; col: string; cap: number }> = [
      { label: tr(lang, "fire"), ico: "fire", raw: safeNum(c.fogo), effVal: eff(c.fogo), over: safeNum(c.fogoOverCap), col: "var(--fire)", cap: 75 },
      { label: tr(lang, "cold"), ico: "cold", raw: safeNum(c.gelo), effVal: eff(c.gelo), over: safeNum(c.geloOverCap), col: "var(--cold)", cap: 75 },
      { label: tr(lang, "light"), ico: "light", raw: safeNum(c.raio), effVal: eff(c.raio), over: safeNum(c.raioOverCap), col: "var(--light)", cap: 75 },
      { label: tr(lang, "chaos"), ico: "chaos", raw: safeNum(c.caos), effVal: eff(c.caos), over: safeNum(c.caosOverCap), col: "var(--chaos)", cap: 30 }
    ];
    const allCapped = resRows.slice(0, 3).every(r => r.effVal !== null && r.effVal >= 75);
    const autoPen = c.resIncludesPenalty ? 0 : calcPoE2ResPenalty(c.nivel);
    const resBadgeText = allCapped
      ? "Elementais no cap"
      : (c.resIncludesPenalty ? "Pen. PoE2 aplicada" : `${esc(tr(lang, "penalty"))}: ${esc(rawPen)}%`);

    const statCards = [
      { key: "life", ico: "heart", col: "var(--life)", label: tr(lang, "life"), val: vida ?? "–", sub: vidaRegenTxt },
      { key: "es", ico: "es", col: "var(--es)", label: tr(lang, "es"), val: escudo ?? "–", sub: esSubTxt },
      { key: "mana", ico: "drop", col: "#5a9cff", label: tr(lang, "mana"), val: mana ?? "–", sub: manaSubTxt },
      { key: "eva", ico: "evasion", col: "var(--eva)", label: tr(lang, "evasion"), val: evasao ?? "–", sub: evaPct !== null ? `${evaPct}% desvio` : "Sem desvio" },
      { key: "arm", ico: "armour", col: "var(--gold)", label: tr(lang, "armour"), val: armadura ?? "–", sub: armPct !== null ? `${armPct}% red. física` : "Sem redução" },
      { key: "spirit", ico: "spirit", col: "#c59bff", label: tr(lang, "spirit"), val: espirito ?? "–", sub: `+${camp.spirit} da campanha` },
      { key: "str", ico: "str", col: "#f08060", label: tr(lang, "str"), val: forca ?? "–", sub: strBonus },
      { key: "dex", ico: "dex", col: "#66e09a", label: tr(lang, "dex"), val: destreza ?? "–", sub: dexBonus },
      { key: "int", ico: "int", col: "#69baff", label: tr(lang, "int"), val: intel ?? "–", sub: intBonus }
    ];

    host.innerHTML = `${head}
      <section class="char-banner-card">
        <div class="char-banner">
          <div class="hero-crest ${c.hasData ? "active" : ""}">
            ${uiIc(c.hasData ? classMeta.iconKey : "user")}
            ${c.hasData && c.nivel !== null ? `<span class="hero-lvl-pill">${tr(lang, "levelShort")}${esc(c.nivel)}</span>` : ""}
          </div>
          <div class="char-banner-info">
            <b>${esc(prof.name)}</b>
            <small>${esc(classLabel || tr(lang, "noClass"))} · ${esc(prof.league || DEFAULT_LEAGUE)}</small>
          </div>
          <button type="button" class="btn-xs" data-new-prof>+ Novo</button>
        </div>
        ${profiles.length > 1 ? `
          <div class="hero-profile-bar" style="margin-bottom:0">
            ${uiIc("user")}
            <select id="char-prof-sel" aria-label="Trocar personagem">
              ${profiles.map(p => `<option value="${esc(p.id)}" ${p.id === store.state.activeProfileId ? "selected" : ""}>${esc(p.profile.name)} (${tr(lang, "levelShort")}${esc(p.char.nivel ?? "–")})</option>`).join("")}
            </select>
            <button type="button" class="btn-xs danger-outline" id="btn-del-prof" title="Excluir este perfil">🗑</button>
          </div>` : ""}
      </section>

      <section>
        <div class="sec-head-row">
          <h2>${uiIc("shield")} ${esc(tr(lang, "defsAndAttrs"))}</h2>
          ${c.hasData ? `<span class="badge ok">DB verificado</span>` : ""}
        </div>
        ${hasDpsStrip ? `
          <div class="dps-avg-strip">
            <div class="dps-avg-item main">
              <span>DPS Principal</span>
              <b>${fullDps ? esc(formatCompactNumber(fullDps)) : "–"}</b>
              ${fullDps ? `<small>${fullDps.toLocaleString("pt-BR")} / s</small>` : ""}
            </div>
            <div class="dps-avg-item">
              <span>Média DPS ${dpsList.length > 1 ? `(${dpsList.length} skills)` : ""}</span>
              <b>${avgSkillDps ? esc(formatCompactNumber(avgSkillDps)) : "–"}</b>
              ${avgSkillDps ? `<small>${avgSkillDps.toLocaleString("pt-BR")} / s</small>` : ""}
            </div>
            <div class="dps-avg-item">
              <span>Dano Médio</span>
              <b>${avgDmg ? esc(formatCompactNumber(avgDmg)) : "–"}</b>
              ${avgDmg ? `<small>${avgDmg.toLocaleString("pt-BR")} / acerto</small>` : `<small>Sem leitura DB</small>`}
            </div>
          </div>` : ""}
        <div class="stat-rich-grid">
          ${statCards.map(s => `
            <div class="stat-rich-card" style="--sc:${s.col}">
              <div class="src-ico">${uiIc(s.ico)}</div>
              <div class="src-body">
                <div class="src-top"><span>${esc(s.label)}</span><b>${esc(s.val)}</b></div>
                <small>${esc(s.sub)}</small>
              </div>
            </div>`).join("")}
        </div>
      </section>

      <section>
        <div class="sec-head-row">
          <h2>${uiIc("fire")} ${esc(tr(lang, "resists"))}</h2>
          <span class="badge ${allCapped ? "ok" : "warn"}">${resBadgeText}</span>
        </div>
        <div class="res-detailed-grid">
          ${resRows.map(r => {
            const pct = r.effVal !== null ? clamp((r.effVal / r.cap) * 100, 0, 100) : 0;
            const diff = r.effVal !== null ? r.effVal - r.cap : null;
            const bad = diff !== null && diff < 0;
            const extraVal = r.over !== null ? r.over : (diff !== null && diff > 0 ? diff : 0);
            const statusLbl = diff === null
              ? "Sem leitura"
              : (diff < 0 ? `Faltam ${Math.abs(diff)}%` : (extraVal > 0 ? `Cap (+${extraVal}% extra)` : "Cap exato!"));
            const metaLine = c.resIncludesPenalty
              ? `Líq. ${r.raw !== null ? `${esc(r.raw)}%` : "–"} · Pen. PoE2 inclusa · Meta ${r.cap}%`
              : `Base ${r.raw !== null ? `${esc(r.raw)}%` : "–"} · Pen. ${esc(rawPen)}% · Meta ${r.cap}%`;
            return `
              <div class="res-det-card ${bad ? "bad" : (diff !== null && diff >= 0 ? "ok" : "")}" style="--c:${r.col}">
                <div class="res-det-head">
                  <span class="res-det-name">${uiIc(r.ico)} ${esc(r.label)}</span>
                  <strong>${r.effVal !== null ? `${esc(r.effVal)}%` : "–"}</strong>
                </div>
                <div class="res-bar-track"><div class="res-bar-fill" style="width:${pct}%"></div></div>
                <div class="res-det-foot">
                  <span>${metaLine}</span>
                  <b class="${bad ? "txt-err" : "txt-ok"}">${esc(statusLbl)}</b>
                </div>
              </div>`;
          }).join("")}
        </div>
        <div class="pen-control">
          <span>${c.resIncludesPenalty ? "Penalidade do PoE2 já incluída pelo PoB:" : "Penalidade de atos (JSON bruto):"}</span>
          <div class="pen-stepper">
            <button type="button" data-pen-delta="-10" ${c.resIncludesPenalty ? "disabled" : ""}>−10%</button>
            <span class="pen-val">${c.resIncludesPenalty ? "Auto" : `${esc(rawPen)}%`}</span>
            <button type="button" data-pen-delta="10" ${c.resIncludesPenalty ? "disabled" : ""}>+10%</button>
            <button type="button" class="pen-auto-btn" data-pen-set="${autoPen}" title="Aplicar penalidade automática do nível">⚡ Auto</button>
          </div>
        </div>
        ${!allCapped ? `
          <div class="row" style="margin-top:8px">
            <button type="button" class="btn-xs btn-primary" data-ask-orio="res">✦ Orio: como fechar resistências</button>
          </div>` : ""}
      </section>
    `;
    return;
  }

  // Sub-aba Campanha & Buffs (%)
  const actNum = ACT_META[ui.selectedAct] ? ui.selectedAct : 1;
  const actData = camp.byAct[actNum];
  const meta = ACT_META[actNum];
  const qFilter: QuestFilter = store.state.questFilter;
  const visible = actData.items.filter(q => qFilter === "pending" ? !q.done : qFilter === "choices" ? Boolean(q.choice) : true);
  const autoCount = rec.quests.filter(q => q.done && q.autoDetected).length;
  const attrTotals = [
    camp.str ? `+${camp.str} For` : "",
    camp.dex ? `+${camp.dex} Des` : "",
    camp.intel ? `+${camp.intel} Int` : ""
  ].filter(Boolean).join(" · ");

  const buffCards = [
    { ico: "spirit", col: "#c59bff", label: "Espírito", val: `+${camp.spirit}/110`, ok: camp.spirit >= 100 },
    { ico: "star", col: "var(--gold2)", label: "Passivas", val: `+${camp.points}/24 pts`, ok: camp.points >= 24 },
    { ico: "fire", col: "var(--fire)", label: "Res. Fogo", val: `+${camp.fire}%`, ok: camp.fire >= 10 },
    { ico: "cold", col: "var(--cold)", label: "Res. Gelo", val: `+${camp.cold}%`, ok: camp.cold >= 10 },
    { ico: "light", col: "var(--light)", label: "Res. Raio", val: `+${camp.light}%`, ok: camp.light >= 10 },
    { ico: "heart", col: "var(--life)", label: "Vida Máx.", val: `+${camp.lifeFlat} / +${camp.lifePct}%`, ok: camp.lifeFlat > 0 || camp.lifePct > 0 },
    { ico: "drop", col: "#5a9cff", label: "Mana Máx.", val: `+${camp.manaPct}%`, ok: camp.manaPct > 0 },
    { ico: "charm", col: "#66e8a4", label: "Patuá", val: camp.charmSlot ? `+${camp.charmSlot} slot` : "0/1", ok: camp.charmSlot > 0 },
    ...(attrTotals ? [{ ico: "str", col: "#f08060", label: "Tatuagens", val: attrTotals, ok: true }] : [])
  ];

  host.innerHTML = `${head}
    <section>
      <div class="sec-head-row">
        <h2 style="margin:0">${uiIc("trophy")} Progresso da Campanha</h2>
        <button type="button" class="btn-xs btn-primary" id="btn-auto-campaign">⚡ Detectar pelo DB</button>
      </div>
      <div class="camp-summary-grid" style="margin-top:8px">
        <div class="camp-kpi">
          <div class="camp-kpi-top"><span>Campanha Total</span><span>${camp.totalDone}/${camp.total}</span></div>
          <b>${camp.pct}%</b>
          <div class="prog-track" style="margin-top:6px"><div class="prog-fill" style="width:${camp.pct}%"></div></div>
        </div>
        <div class="camp-kpi">
          <div class="camp-kpi-top"><span>Auto-detectados</span><span>${c.hasData ? `Nv.${c.nivel ?? "–"}` : "Sem ficha"}</span></div>
          <b>${autoCount}</b>
          <small class="mut" style="font-size:.72rem">Inclui escolhas dos Atos 3 e 4</small>
        </div>
      </div>

      <h3 class="buff-sec-title">Buffs permanentes adquiridos</h3>
      <div class="buff-grid">
        ${buffCards.map(b => `
          <div class="buff-kpi-card ${b.ok ? "ok" : ""}" style="--sc:${b.col}">
            <span class="buff-ico">${uiIc(b.ico)}</span>
            <div class="buff-kpi-body">
              <small>${esc(b.label)}</small>
              <b>${esc(b.val)}</b>
            </div>
          </div>`).join("")}
      </div>
    </section>

    <section>
      <h2>Atos 1–6 &amp; Pós-Campanha <span class="badge">Toque para abrir</span></h2>
      <div class="act-grid">
        ${[1, 2, 3, 4, 5, 6].map(num => {
          const m = ACT_META[num];
          const a = camp.byAct[num];
          return `
            <button type="button" class="act-card ${a.pct === 100 ? "done" : ""} ${actNum === num ? "active" : ""}" data-select-act="${num}">
              <div class="act-card-top">${uiIc(m.ico)}<span class="act-pct">${a.pct}%</span></div>
              <div class="act-card-title">${esc(lang === "en" ? m.en : m.title)}</div>
              <small>${esc(m.sub)} · ${a.done}/${a.total}</small>
              <div class="prog-track"><div class="prog-fill" style="width:${a.pct}%"></div></div>
            </button>`;
        }).join("")}
      </div>
      ${(() => {
        const em = ACT_META[7];
        const ea = camp.byAct[7];
        return `
          <div class="act-endgame-sep"><span>${uiIc("trophy")} ${lang === "en" ? "Endgame · Post-Campaign" : "Endgame · Pós-Campanha"}</span></div>
          <button type="button" class="act-card act-card-endgame ${ea.pct === 100 ? "done" : ""} ${actNum === 7 ? "active" : ""}" data-select-act="7">
            <div class="act-endgame-left">
              <div class="act-card-top">${uiIc(em.ico)}<strong>${esc(lang === "en" ? em.en : em.title)}</strong></div>
              <small>${esc(em.sub)} · ${ea.done}/${ea.total} bônus permanentes</small>
            </div>
            <div class="act-endgame-right">
              <span class="act-pct">${ea.pct}%</span>
              <div class="prog-track"><div class="prog-fill" style="width:${ea.pct}%"></div></div>
            </div>
          </button>`;
      })()}

      <div class="act-detail-panel">
        <div class="act-detail-head">
          <div>
            <strong style="color:var(--gold);font-size:1.05rem">${esc(lang === "en" ? meta.en : meta.title)} · ${esc(meta.sub)}</strong>
            <div class="mut" style="font-size:.78rem">${actData.done}/${actData.total} (${actData.pct}%)</div>
          </div>
          <div class="row" style="gap:4px">
            <button type="button" class="btn-xs" data-act-all="${actNum}" data-val="1">${actNum >= 7 ? (lang === "en" ? "Mark all" : "Marcar tudo") : esc(tr(lang, "markAct"))}</button>
            <button type="button" class="btn-xs" data-act-all="${actNum}" data-val="0">${esc(tr(lang, "clear"))}</button>
          </div>
        </div>
        <div class="row" style="gap:4px;margin-bottom:8px">
          ${([
            ["all", tr(lang, "all")],
            ["pending", tr(lang, "pending")],
            ["choices", tr(lang, "choices")]
          ] as const).map(([k, lbl]) => `<button type="button" class="btn-xs" data-qfilter="${k}" aria-pressed="${qFilter === k}">${esc(lbl)}</button>`).join("")}
        </div>
        ${visible.length
          ? visible.map(q => `
            <div class="q-row ${q.done ? "done" : ""}">
              <input type="checkbox" data-qid="${esc(q.id)}" ${q.done ? "checked" : ""} aria-label="${esc(q.name)}">
              <div class="q-info">
                <div class="q-sub">${esc(q.loc)}</div>
                <div class="q-name">
                  ${esc(lang === "en" ? q.nameEn : q.name)}
                  ${q.done ? `<span class="badge ok">✓</span>` : ""}
                  ${q.autoDetected && q.done ? `<span class="badge gold">${q.choice ? "Auto · confirmar" : "Auto"}</span>` : ""}
                </div>
                <div class="q-eff">${esc(q.eff)}</div>
                ${q.options ? `<select class="q-choice-sel" data-qopt="${esc(q.id)}" aria-label="${esc(q.name)}">${q.options.map(o => `<option value="${esc(o.id)}" ${q.selectedOption === o.id ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>` : ""}
              </div>
            </div>`).join("")
          : `<p class="mut" style="margin:6px 0">Nenhum item neste filtro.</p>`}
        <p class="opt-hint" style="text-align:left;margin-top:8px">
          As escolhas detectadas automaticamente (Tatuagens, Lição Karui, Tônico Venenoso) podem ser confirmadas acima ou coladas em <button type="button" class="inline-link" data-open-view="sys" data-open-tab="connections">🔌 ${esc(tr(lang, "sources"))}</button>.
        </p>
      </div>
    </section>

    <section>
      <h2>${esc(tr(lang, "histTitle"))}</h2>
      ${rec.hist.length
        ? rec.hist.slice().reverse().map(x => `<div class="gem">${esc(tr(lang, "level"))} ${esc(x.nivel)} · ${esc(tr(lang, "life").toLowerCase())} ${esc(x.vida)} · ${esc(x.data)}</div>`).join("")
        : `<p class="mut">—</p>`}
    </section>
  `;
}

export function bindCharacterEvents(ui: CharacterUiState, onSwitch: () => void): void {
  const host = byId("p-char");
  if (!host) return;

  host.addEventListener("click", e => {
    const target = e.target as HTMLElement;
    const ctab = target.closest<HTMLElement>("[data-ctab]");
    if (ctab?.dataset.ctab) {
      ui.tab = ctab.dataset.ctab as CharTabId;
      renderCharacter(ui);
      return;
    }
    const actBtn = target.closest<HTMLElement>("[data-select-act]");
    if (actBtn?.dataset.selectAct) {
      ui.selectedAct = Number(actBtn.dataset.selectAct);
      renderCharacter(ui);
      return;
    }
    const qf = target.closest<HTMLElement>("[data-qfilter]");
    if (qf?.dataset.qfilter) {
      store.setState(s => { s.questFilter = qf.dataset.qfilter as QuestFilter; });
      return;
    }
    const actAll = target.closest<HTMLElement>("[data-act-all]");
    if (actAll?.dataset.actAll) {
      const aNum = Number(actAll.dataset.actAll);
      const val = actAll.dataset.val === "1";
      store.change(rec => { rec.quests = rec.quests.map(q => q.act === aNum ? { ...q, done: val, autoDetected: false } : q); });
      return;
    }
    if (target.closest("#btn-auto-campaign")) {
      const rec = store.active();
      if (!rec.char.hasData) {
        toast("Importe sua ficha primeiro em Fontes.", "warn");
        return;
      }
      const { updated, added } = autoDetectCampaignFromStats(rec.char, rec.quests);
      store.change(r => { r.quests = updated; });
      toast(added ? `${added} marco(s) detectado(s) automaticamente!` : "Todos os marcos compatíveis já estão marcados!", "ok");
      return;
    }
    const pDelta = target.closest<HTMLElement>("[data-pen-delta]");
    if (pDelta?.dataset.penDelta) {
      const delta = Number(pDelta.dataset.penDelta);
      store.change(rec => { rec.profile.resPenalty = clamp((Number(rec.profile.resPenalty) || 0) + delta, -100, 0); });
      return;
    }
    const pSet = target.closest<HTMLElement>("[data-pen-set]");
    if (pSet?.dataset.penSet !== undefined) {
      const next = clamp(Number(pSet.dataset.penSet), -100, 0);
      store.change(rec => { rec.profile.resPenalty = next; });
      toast(`Penalidade ajustada para ${next}%.`, "ok");
      return;
    }
    if (target.id === "btn-del-prof") {
      if (store.deleteProfile(store.state.activeProfileId)) {
        toast("Perfil removido.", "warn");
        onSwitch();
      }
    }
  });

  host.addEventListener("change", e => {
    const target = e.target as HTMLInputElement | HTMLSelectElement;
    if (target.id === "char-prof-sel") {
      store.switchProfile(target.value);
      onSwitch();
      return;
    }
    if (target.dataset.qid) {
      const qid = target.dataset.qid;
      const checked = (target as HTMLInputElement).checked;
      store.change(rec => {
        rec.quests = rec.quests.map(q => q.id === qid ? { ...q, done: checked, autoDetected: false } : q);
      });
      return;
    }
    if (target.dataset.qopt) {
      const qopt = target.dataset.qopt;
      store.change(rec => {
        rec.quests = rec.quests.map(q => q.id === qopt ? { ...q, selectedOption: target.value, done: true, autoDetected: false } : q);
      });
    }
  });
}
