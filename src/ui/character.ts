import { ACT_META, autoDetectCampaignFromStats, computeCampaignSummary } from "../data/campaign";
import { formatClassLabel, resolveClassMeta } from "../data/classes";
import { tr } from "../data/i18n";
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

export function renderCharacter(ui: CharacterUiState): void {
  const host = byId("p-char");
  if (!host) return;

  const lang = store.state.lang;
  const rec = store.active();
  const c = rec.char;
  const prof = rec.profile;
  const camp = computeCampaignSummary(rec.quests);
  const pen = Number.isFinite(Number(prof.resPenalty)) ? Number(prof.resPenalty) : 0;
  const eff = (v: number | null) => (v !== null ? v + pen : null);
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
    const vidaRegenTxt = c.vidaRegen !== null && c.vidaRegen !== undefined
      ? `${c.vidaRegen.toFixed(1)}/s`
      : (c.vida ? `~${Math.round(c.vida * 0.015)}/s est.` : "Regen: –");
    const esSubTxt = c.esRegen
      ? `${c.esRegen.toFixed(1)}/s regen`
      : (c.esRecharge ? `${c.esRecharge.toFixed(0)}/s recarga` : (c.escudo ? `~${Math.round(c.escudo * 0.125)}/s recarga` : "Recarga: –"));
    const manaSubTxt = c.manaRegen !== null && c.manaRegen !== undefined
      ? `${c.manaRegen.toFixed(1)}/s`
      : (c.mana ? `~${Math.round(c.mana * 0.04)}/s base` : "Regen: –");
    const evaPct = c.evadeChance ?? estimateEvadePct(c.evasao, c.nivel);
    const armPct = c.physMit ?? estimatePhysMit(c.armadura, c.nivel);
    const strBonus = c.forca !== null ? `+${c.forca * 2} Vida máx.` : "Vida máx. (+2/Força)";
    const dexBonus = c.destreza !== null ? `+${c.destreza * 5} Precisão` : "Precisão (+5/Destreza)";
    const intBonus = c.intel !== null ? `+${c.intel * 2} Mana máx.` : "Mana máx. (+2/Int.)";

    const resRows: Array<{ label: string; ico: string; raw: number | null; effVal: number | null; col: string; cap: number }> = [
      { label: tr(lang, "fire"), ico: "fire", raw: c.fogo, effVal: eff(c.fogo), col: "var(--fire)", cap: 75 },
      { label: tr(lang, "cold"), ico: "cold", raw: c.gelo, effVal: eff(c.gelo), col: "var(--cold)", cap: 75 },
      { label: tr(lang, "light"), ico: "light", raw: c.raio, effVal: eff(c.raio), col: "var(--light)", cap: 75 },
      { label: tr(lang, "chaos"), ico: "chaos", raw: c.caos, effVal: eff(c.caos), col: "var(--chaos)", cap: 30 }
    ];
    const allCapped = resRows.slice(0, 3).every(r => r.effVal !== null && r.effVal >= 75);

    const statCards = [
      { key: "life", ico: "heart", col: "var(--life)", label: tr(lang, "life"), val: c.vida ?? "–", sub: vidaRegenTxt },
      { key: "es", ico: "es", col: "var(--es)", label: tr(lang, "es"), val: c.escudo ?? "–", sub: esSubTxt },
      { key: "mana", ico: "drop", col: "#5a9cff", label: tr(lang, "mana"), val: c.mana ?? "–", sub: manaSubTxt },
      { key: "eva", ico: "evasion", col: "var(--eva)", label: tr(lang, "evasion"), val: c.evasao ?? "–", sub: evaPct !== null ? `${evaPct}% desvio est.` : "Sem desvio" },
      { key: "arm", ico: "armour", col: "var(--gold)", label: tr(lang, "armour"), val: c.armadura ?? "–", sub: armPct !== null ? `${armPct}% red. física` : "Sem redução" },
      { key: "spirit", ico: "spirit", col: "#c59bff", label: tr(lang, "spirit"), val: c.espirito ?? "–", sub: `+${camp.spirit} da campanha` },
      { key: "str", ico: "str", col: "#f08060", label: tr(lang, "str"), val: c.forca ?? "–", sub: strBonus },
      { key: "dex", ico: "dex", col: "#66e09a", label: tr(lang, "dex"), val: c.destreza ?? "–", sub: dexBonus },
      { key: "int", ico: "int", col: "#69baff", label: tr(lang, "int"), val: c.intel ?? "–", sub: intBonus }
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
          ${c.fullDps ? `<span class="badge ok">DPS ${c.fullDps.toLocaleString("pt-BR")}</span>` : ""}
        </div>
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
          <span class="badge ${allCapped ? "ok" : "warn"}">${allCapped ? "Elementais no cap" : `${esc(tr(lang, "penalty"))}: ${esc(pen)}%`}</span>
        </div>
        <div class="res-detailed-grid">
          ${resRows.map(r => {
            const pct = r.effVal !== null ? clamp((r.effVal / r.cap) * 100, 0, 100) : 0;
            const diff = r.effVal !== null ? r.effVal - r.cap : null;
            const bad = diff !== null && diff < 0;
            const statusLbl = diff === null
              ? "Sem leitura"
              : (diff < 0 ? `Faltam ${Math.abs(diff)}%` : (diff > 0 ? `Cap (+${diff}% extra)` : "Cap exato!"));
            return `
              <div class="res-det-card ${bad ? "bad" : (diff !== null && diff >= 0 ? "ok" : "")}" style="--c:${r.col}">
                <div class="res-det-head">
                  <span class="res-det-name">${uiIc(r.ico)} ${esc(r.label)}</span>
                  <strong>${r.effVal !== null ? `${esc(r.effVal)}%` : "–"}</strong>
                </div>
                <div class="res-bar-track"><div class="res-bar-fill" style="width:${pct}%"></div></div>
                <div class="res-det-foot">
                  <span>Base ${r.raw !== null ? `${esc(r.raw)}%` : "–"} · Pen. ${esc(pen)}% · Meta ${r.cap}%</span>
                  <b class="${bad ? "txt-err" : "txt-ok"}">${esc(statusLbl)}</b>
                </div>
              </div>`;
          }).join("")}
        </div>
        <div class="pen-control">
          <span>Ajuste de penalidade (atos):</span>
          <div class="pen-stepper">
            <button type="button" data-pen-delta="-10">−10%</button>
            <span class="pen-val">${esc(pen)}%</span>
            <button type="button" data-pen-delta="10">+10%</button>
            <button type="button" data-pen-set="0">0%</button>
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
          <small class="mut" style="font-size:.72rem">Sincronizado ao importar PoB/JSON</small>
        </div>
      </div>
      <h3>Buffs permanentes adquiridos</h3>
      <div class="buff-chips" style="margin-top:4px">
        <span class="buff-chip ${camp.spirit >= 100 ? "ok" : ""}">✨ +${camp.spirit}/110 Espírito</span>
        <span class="buff-chip ${camp.points >= 24 ? "ok" : ""}">⚔ +${camp.points}/24 Pontos</span>
        <span class="buff-chip ${camp.fire >= 10 ? "ok" : ""}">🔥 +${camp.fire}% Fogo</span>
        <span class="buff-chip ${camp.cold >= 10 ? "ok" : ""}">❄️ +${camp.cold}% Gelo</span>
        <span class="buff-chip ${camp.light >= 10 ? "ok" : ""}">⚡ +${camp.light}% Raio</span>
        <span class="buff-chip ${camp.lifeFlat || camp.lifePct ? "ok" : ""}">❤️ +${camp.lifeFlat} / +${camp.lifePct}% Vida</span>
        <span class="buff-chip ${camp.manaPct ? "ok" : ""}">💧 +${camp.manaPct}% Mana</span>
        ${camp.charmSlot ? `<span class="buff-chip ok">🧿 +${camp.charmSlot} Patuá</span>` : ""}
        ${(camp.str || camp.dex || camp.intel) ? `<span class="buff-chip ok">📈 +${camp.str} Str · +${camp.dex} Dex · +${camp.intel} Int</span>` : ""}
      </div>
    </section>

    <section>
      <h2>Atos &amp; Missões <span class="badge">Toque em um ato</span></h2>
      <div class="act-grid">
        ${Object.keys(ACT_META).map(Number).map(num => {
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

      <div class="act-detail-panel">
        <div class="act-detail-head">
          <div>
            <strong style="color:var(--gold);font-size:1.05rem">${esc(lang === "en" ? meta.en : meta.title)} · ${esc(meta.sub)}</strong>
            <div class="mut" style="font-size:.78rem">${actData.done}/${actData.total} (${actData.pct}%)</div>
          </div>
          <div class="row" style="gap:4px">
            <button type="button" class="btn-xs" data-act-all="${actNum}" data-val="1">${esc(tr(lang, "markAct"))}</button>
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
                <div class="q-name">${esc(lang === "en" ? q.nameEn : q.name)} ${q.done ? `<span class="badge ok">✓</span>` : ""} ${q.autoDetected && q.done ? `<span class="badge gold">Auto</span>` : ""}</div>
                <div class="q-eff">${esc(q.eff)}</div>
                ${q.options ? `<select class="q-choice-sel" data-qopt="${esc(q.id)}" aria-label="${esc(q.name)}">${q.options.map(o => `<option value="${esc(o.id)}" ${q.selectedOption === o.id ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>` : ""}
              </div>
            </div>`).join("")
          : `<p class="mut" style="margin:6px 0">Nenhum item neste filtro.</p>`}
        <p class="opt-hint" style="text-align:left;margin-top:8px">
          As escolhas exclusivas (Tatuagens, Tônico Venenoso, Lição Karui) ficam abertas para você confirmar ou colar o texto em <button type="button" class="inline-link" data-open-view="sys" data-open-tab="connections">🔌 ${esc(tr(lang, "sources"))}</button>.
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
      store.change(rec => { rec.profile.resPenalty = clamp(Number(pSet.dataset.penSet), -100, 0); });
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
