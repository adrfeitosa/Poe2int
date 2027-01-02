import { ACT_META, computeCampaignSummary } from "../data/campaign";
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
  const itArr = Object.values(c.itens);
  const profiles = store.state.profiles;
  const classMeta = resolveClassMeta(c.classe, c.baseClasse);
  const classLabel = formatClassLabel(classMeta, lang);

  const head = `
    <div class="subpage-head">
      ${backHudBtn(tr(lang, "backHud"))}
      <h2>⚔️ ${esc(tr(lang, "char"))}</h2>
    </div>
    <div class="sub-tabs" role="tablist">
      <button type="button" role="tab" data-ctab="attrs" aria-pressed="${ui.tab === "attrs"}">📊 ${esc(tr(lang, "attrsTab"))}</button>
      <button type="button" role="tab" data-ctab="campaign" aria-pressed="${ui.tab === "campaign"}">🏆 ${esc(tr(lang, "campTab"))} (${camp.pct}%)</button>
    </div>
  `;

  if (ui.tab === "attrs") {
    const resRows: [string, string, number | null, number | null, string, number][] = [
      [tr(lang, "fire"), "fire", c.fogo, eff(c.fogo), "var(--fire)", 75],
      [tr(lang, "cold"), "cold", c.gelo, eff(c.gelo), "var(--cold)", 75],
      [tr(lang, "light"), "light", c.raio, eff(c.raio), "var(--light)", 75],
      [tr(lang, "chaos"), "chaos", c.caos, eff(c.caos), "var(--chaos)", 30]
    ];
    const allCapped = resRows.slice(0, 3).every(r => r[3] !== null && r[3] >= 75);

    host.innerHTML = `${head}
      <section>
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
          <div class="hero-profile-bar">
            ${uiIc("user")}
            <select id="char-prof-sel" aria-label="Trocar personagem">
              ${profiles.map(p => `<option value="${esc(p.id)}" ${p.id === store.state.activeProfileId ? "selected" : ""}>${esc(p.profile.name)} (Nv.${esc(p.char.nivel ?? "–")})</option>`).join("")}
            </select>
            <button type="button" class="btn-xs danger-outline" id="btn-del-prof" title="Excluir este perfil">🗑</button>
          </div>` : ""}
        <details class="opt-sub-acc">
          <summary>✏️ Editar dados do personagem / link poe.ninja</summary>
          <div class="stack" style="margin-top:8px">
            <div class="field"><label for="cp-name">Nome do personagem</label><input id="cp-name" value="${esc(prof.name)}"></div>
            <div class="field"><label for="cp-league">Liga (Trade2)</label><input id="cp-league" value="${esc(prof.league || DEFAULT_LEAGUE)}"></div>
            <div class="field"><label for="cp-url">Link do poe.ninja</label><input id="cp-url" value="${esc(prof.ninjaUrl)}" placeholder="https://poe.ninja/pt-br/poe2/..."></div>
            <div class="row"><button type="button" id="cp-save" class="btn-sm btn-primary">Salvar dados</button></div>
          </div>
        </details>
      </section>

      <section>
        <h2>${esc(tr(lang, "defenses"))} &amp; Recursos</h2>
        <div class="tiles">
          <div class="tile">${uiIc("heart")}<b>${esc(c.vida ?? "–")}</b><span>${esc(tr(lang, "life"))}</span></div>
          <div class="tile">${uiIc("es")}<b>${esc(c.escudo ?? "–")}</b><span>${esc(tr(lang, "es"))}</span></div>
          <div class="tile">${uiIc("drop")}<b>${esc(c.mana ?? "–")}</b><span>${esc(tr(lang, "mana"))}</span></div>
          <div class="tile">${uiIc("evasion")}<b>${esc(c.evasao ?? "–")}</b><span>${esc(tr(lang, "evasion"))}</span></div>
          <div class="tile">${uiIc("armour")}<b>${esc(c.armadura ?? "–")}</b><span>${esc(tr(lang, "armour"))}</span></div>
          <div class="tile">${uiIc("spirit")}<b>${esc(c.espirito ?? "–")}</b><span>${esc(tr(lang, "spirit"))}</span></div>
        </div>
      </section>

      <section>
        <h2>${esc(tr(lang, "attrsTab"))} &amp; Build</h2>
        <div class="tiles">
          <div class="tile">${uiIc("str")}<b>${esc(c.forca ?? "–")}</b><span>${esc(tr(lang, "str"))}</span></div>
          <div class="tile">${uiIc("dex")}<b>${esc(c.destreza ?? "–")}</b><span>${esc(tr(lang, "dex"))}</span></div>
          <div class="tile">${uiIc("int")}<b>${esc(c.intel ?? "–")}</b><span>${esc(tr(lang, "int"))}</span></div>
          <div class="tile">${uiIc("star")}<b>${esc(c.passivas ?? "–")}</b><span>${esc(tr(lang, "passives"))}</span></div>
          <div class="tile">${uiIc("body")}<b>${itArr.length}</b><span>${esc(tr(lang, "items"))}</span></div>
          <div class="tile">${uiIc("amu")}<b>${itArr.filter(x => x.r === "UNIQUE").length}</b><span>${esc(tr(lang, "uniques"))}</span></div>
        </div>
      </section>

      <section>
        <h2>${esc(tr(lang, "resists"))} <span class="badge ${allCapped ? "ok" : "warn"}">${esc(tr(lang, "penalty"))}: ${esc(pen)}%</span></h2>
        <div class="res-grid">
          ${resRows.map(([n, ico, raw, fin, col, cap]) => `
            <div class="res-card ${fin !== null && fin < cap ? "bad" : ""}" style="--c:${col}">
              ${uiIc(ico)}
              <div>
                <b>${fin !== null ? `${esc(fin)}%` : "–"}</b>
                <small>${esc(n)} · ${esc(tr(lang, "base"))} ${raw !== null ? `${esc(raw)}%` : "–"} · ${esc(tr(lang, "goal"))} ${cap}%</small>
              </div>
            </div>`).join("")}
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
      </section>

      <section>
        <h2>${esc(tr(lang, "ascTitle"))}</h2>
        ${rec.asc.length
          ? rec.asc.map(a => `
            <div class="asc-card">
              <div class="asc-ico">${uiIc(a.icon || "star")}</div>
              <div class="asc-body">
                <div class="asc-head"><strong>${esc(a.name)}</strong><span class="badge">${esc(tr(lang, "ascTag"))}</span></div>
                ${a.effects.map(ef => `<p class="asc-eff">${esc(ef)}</p>`).join("")}
              </div>
            </div>`).join("")
          : `<p class="mut" style="margin:4px 0">As passivas de ascendência aparecem após importar seu código PoB ou JSON. <a href="${esc(prof.ninjaUrl || "https://poe.ninja/pt-br/poe2/")}" target="_blank" rel="noopener">${esc(tr(lang, "openNinja"))}</a></p>`}
      </section>
    `;
    return;
  }

  // Sub-aba Campanha & Buffs (%)
  const ascPct = c.ascPoints !== null ? clamp(Math.round((c.ascPoints / 8) * 100), 0, 100) : clamp(rec.asc.length * 25, 0, 100);
  const ascLbl = c.ascPoints !== null ? `${c.ascPoints}/8 pts` : `${rec.asc.length}/4 nós`;
  const actNum = ACT_META[ui.selectedAct] ? ui.selectedAct : 1;
  const actData = camp.byAct[actNum];
  const meta = ACT_META[actNum];
  const qFilter: QuestFilter = store.state.questFilter;
  const visible = actData.items.filter(q => qFilter === "pending" ? !q.done : qFilter === "choices" ? Boolean(q.choice) : true);

  host.innerHTML = `${head}
    <section>
      <div class="camp-summary-grid">
        <div class="camp-kpi">
          <div class="camp-kpi-top"><span>Campanha Total</span><span>${camp.totalDone}/${camp.total}</span></div>
          <b>${camp.pct}%</b>
          <div class="prog-track" style="margin-top:6px"><div class="prog-fill" style="width:${camp.pct}%"></div></div>
        </div>
        <div class="camp-kpi">
          <div class="camp-kpi-top"><span>Ascendência</span><span>${esc(ascLbl)}</span></div>
          <b>${ascPct}%</b>
          <div class="prog-track" style="margin-top:6px"><div class="prog-fill" style="width:${ascPct}%"></div></div>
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
      <h2>Progresso por Ato <span class="badge">Toque em um ato</span></h2>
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
                <div class="q-name">${esc(lang === "en" ? q.nameEn : q.name)} ${q.done ? `<span class="badge ok">✓</span>` : ""}</div>
                <div class="q-eff">${esc(q.eff)}</div>
                ${q.options ? `<select class="q-choice-sel" data-qopt="${esc(q.id)}" aria-label="${esc(q.name)}">${q.options.map(o => `<option value="${esc(o.id)}" ${q.selectedOption === o.id ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>` : ""}
              </div>
            </div>`).join("")
          : `<p class="mut" style="margin:6px 0">Nenhum item neste filtro.</p>`}
        <p class="opt-hint" style="text-align:left;margin-top:8px">
          Importar automaticamente do poe.ninja? <button type="button" class="inline-link" data-open-view="sys" data-open-tab="connections">🔌 ${esc(tr(lang, "sources"))}</button>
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
      store.change(rec => { rec.quests = rec.quests.map(q => q.act === aNum ? { ...q, done: val } : q); });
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
    if (target.id === "cp-save") {
      const nm = byId<HTMLInputElement>("cp-name")?.value.trim() || "Exilado";
      const lg = byId<HTMLInputElement>("cp-league")?.value.trim() || DEFAULT_LEAGUE;
      const url = byId<HTMLInputElement>("cp-url")?.value.trim() ?? "";
      store.change(rec => {
        rec.profile.name = nm;
        rec.profile.league = lg;
        rec.profile.ninjaUrl = url;
        rec.char.liga = lg;
      });
      toast("Dados do personagem salvos!", "ok");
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
        rec.quests = rec.quests.map(q => q.id === qid ? { ...q, done: checked } : q);
      });
      return;
    }
    if (target.dataset.qopt) {
      const qopt = target.dataset.qopt;
      store.change(rec => {
        rec.quests = rec.quests.map(q => q.id === qopt ? { ...q, selectedOption: target.value, done: true } : q);
      });
    }
  });
}
