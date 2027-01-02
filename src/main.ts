import "./styles.css";
import { tr } from "./data/i18n";
import { uiIc } from "./data/icons";
import { extractAccountFromNinjaUrl } from "./services/parser";
import { APP_VERSION } from "./data/changelog";
import { loadKnowledgeIndex } from "./services/knowledge";
import { loadRepoeIndex } from "./services/repoe";
import { store } from "./services/store";
import { checkOtaManifest, downloadAndApplyOta, getRunningBundleVersion, initOtaUpdater, isNativeApk } from "./services/updater";
import type { CharTabId, HeroModules, SysTabId, ViewId } from "./types";
import { bindCharacterEvents, renderCharacter, type CharacterUiState } from "./ui/character";
import { byId, esc, openFormModal, toast } from "./ui/dom";
import { renderGear, type GearUiState } from "./ui/gear";
import { renderGems, type GemsUiState } from "./ui/gems";
import { renderHero, type HeroUiState } from "./ui/hero";
import { bindOptionsEvents, renderOptions, type OptionsContext } from "./ui/options";
import { mountOrioModal } from "./ui/orio-modal";
import { renderTrade, type TradeUiState } from "./ui/trade";
import { bindTreeEvents, renderTree, type TreeUiState } from "./ui/tree";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

store.load();

let activeView: ViewId = "";
let installEvent: BeforeInstallPromptEvent | null = null;

const heroUi: HeroUiState = { selectedRes: null, showCfg: false };
const gearUi: GearUiState = { set: 1, selectedIndex: null, entries: [] };
const charUi: CharacterUiState = { tab: "attrs", selectedAct: 1 };
const gemsUi: GemsUiState = { search: "", mode: "all", expandedIds: [], allExpanded: false };
const treeUi: TreeUiState = { ascView: "list", jewelsView: "list", nodeFilter: "all", selectedNodeId: null };
const tradeUi: TradeUiState = {
  budget: store.state.orio.defaultBudget,
  compareInput: "",
  compareResult: null,
  convAmount: "1",
  convFrom: "divine",
  convTo: "exalted",
  syncingRates: false
};

const orioModal = mountOrioModal();

const optCtx: OptionsContext = {
  tab: "options",
  deferredInstall: null,
  onGoHome: () => showView(""),
  onAfterImport: () => {
    gearUi.selectedIndex = null;
    heroUi.selectedRes = null;
    tradeUi.compareResult = null;
    showView("");
  }
};

function renderChrome(): void {
  const lang = store.state.lang;
  const rec = store.active();
  const c = rec.char;

  document.documentElement.lang = lang === "en" ? "en" : "pt-BR";
  document.body.className = store.state.lite ? "lite" : "";

  const flagBtn = byId("flag-btn");
  if (flagBtn) flagBtn.textContent = tr(lang, "flag");

  const led = byId("led");
  if (led) {
    const hours = c.quando ? Math.floor((Date.now() - c.quando) / 36e5) : null;
    const ok = c.hasData && hours !== null && hours < 24;
    const gggAccount = rec.profile.account
      || extractAccountFromNinjaUrl(rec.profile.ninjaUrl)
      || store.state.ggg.accountName
      || tr(lang, "gggAccount");
    led.className = ok ? "sync-pill ok" : "sync-pill";
    const span = led.querySelector("span");
    if (span) span.textContent = gggAccount;
    const syncLabel = !c.hasData ? tr(lang, "noData") : (ok ? tr(lang, "syncOk") : tr(lang, "syncNeed"));
    led.title = c.data ? `${gggAccount} · ${syncLabel} (${tr(lang, "readAt")}: ${c.data})` : `${gggAccount} · ${syncLabel}`;
  }

  const menu = byId("menu-pop");
  if (menu) {
    menu.innerHTML = `
      <button type="button" role="menuitem" data-m="connections">${uiIc("plug")}<span>${esc(tr(lang, "menuConn"))}</span></button>
      <button type="button" role="menuitem" data-m="agent">${uiIc("spark")}<span>${esc(tr(lang, "agentTab"))} (Orio)</span></button>
      <button type="button" role="menuitem" data-m="account">${uiIc("cloud")}<span>${esc(tr(lang, "menuAcc"))}</span></button>
      <button type="button" role="menuitem" data-m="options">${uiIc("gear")}<span>${esc(tr(lang, "menuOpt"))}</span></button>
      <div class="sep"></div>
      <button type="button" role="menuitem" data-m="exit" class="menu-home">${uiIc("home")}<span>${esc(tr(lang, "menuExit"))}</span></button>
    `;
  }

  const navFab = byId("nav-fab");
  if (navFab) navFab.classList.toggle("collapsed", !store.state.showNav);

  const nav = byId("nav");
  if (nav) {
    const items: [ViewId, string, string][] = [
      ["", "wp", tr(lang, "gear")],
      ["char", "user", tr(lang, "char")],
      ["gems", "jewel", tr(lang, "gems")],
      ["tree", "star", tr(lang, "tree")],
      ["buy", "shield", tr(lang, "buy")]
    ];
    nav.innerHTML = items.map(([id, ico, label]) =>
      `<button type="button" data-v="${id}" aria-pressed="${activeView === id}">${uiIc(ico)}<span>${esc(label)}</span></button>`
    ).join("");
  }
}

function renderGemsView(): void {
  renderGems(gemsUi, () => renderGemsView());
}

function renderTradeView(): void {
  renderTrade(tradeUi, () => renderTradeView());
}

function renderTreeView(): void {
  renderTree(treeUi);
}

function renderAll(): void {
  renderChrome();
  renderHero(heroUi);
  renderGear(gearUi);
  renderTradeView();
  renderGemsView();
  renderTreeView();
  orioModal.syncConfig();
  if (activeView === "char") renderCharacter(charUi);
  if (activeView === "sys") renderOptions(optCtx);
}

function showView(v: ViewId): void {
  activeView = v;
  const isSub = v === "char" || v === "sys" || v === "tree";
  const home = byId("home");
  if (home) home.hidden = isSub;
  const hero = byId("hero");
  const gear = byId("gear");
  const buy = byId("buy");
  const gems = byId("gems");
  if (hero) hero.hidden = v !== "";
  if (gear) gear.hidden = v !== "";
  if (buy) buy.hidden = v !== "buy";
  if (gems) gems.hidden = v !== "gems";
  const pChar = byId("p-char");
  const pTree = byId("p-tree");
  const pSys = byId("p-sys");
  if (pChar) pChar.hidden = v !== "char";
  if (pTree) pTree.hidden = v !== "tree";
  if (pSys) pSys.hidden = v !== "sys";

  byId("nav")!.hidden = true;
  byId("nav-fab")?.setAttribute("aria-expanded", "false");
  byId("menu-pop")!.hidden = true;
  byId("cfg")?.setAttribute("aria-expanded", "false");

  renderAll();
  window.scrollTo(0, 0);
}

byId("flag-btn")?.addEventListener("click", () => {
  store.setState(s => { s.lang = s.lang === "pt" ? "en" : "pt"; });
});

byId("led")?.addEventListener("click", () => {
  optCtx.tab = "connections";
  showView("sys");
});

byId("cfg")?.addEventListener("click", e => {
  e.stopPropagation();
  const pop = byId("menu-pop");
  if (!pop) return;
  const open = pop.hidden;
  pop.hidden = !open;
  byId("cfg")?.setAttribute("aria-expanded", String(open));
});

byId("menu-pop")?.addEventListener("click", e => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-m]");
  if (!btn?.dataset.m) return;
  const m = btn.dataset.m;
  if (m === "connections") { optCtx.tab = "connections"; showView("sys"); }
  else if (m === "agent") { optCtx.tab = "agent"; showView("sys"); }
  else if (m === "account") { optCtx.tab = "account"; showView("sys"); }
  else if (m === "options") { optCtx.tab = "options"; showView("sys"); }
  else if (m === "exit") showView("");
});

byId("nav-fab")?.addEventListener("click", e => {
  e.stopPropagation();
  const nav = byId("nav");
  if (!nav) return;
  const open = nav.hidden;
  nav.hidden = !open;
  byId("nav-fab")?.setAttribute("aria-expanded", String(open));
  if (open) orioModal.close();
});

byId("nav")?.addEventListener("click", e => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-v]");
  if (btn && btn.dataset.v !== undefined) showView(btn.dataset.v as ViewId);
});

byId("orio-fab")?.addEventListener("click", () => orioModal.toggle());

byId("hero")?.addEventListener("click", e => {
  const target = e.target as HTMLElement;
  if (target.closest("#btn-hero-cfg")) {
    heroUi.showCfg = !heroUi.showCfg;
    renderHero(heroUi);
    return;
  }
  const hmod = target.closest<HTMLElement>("[data-hmod]");
  if (hmod?.dataset.hmod) {
    const key = hmod.dataset.hmod as keyof HeroModules;
    store.setState(s => { s.heroModules[key] = !s.heroModules[key]; });
    return;
  }
  const ring = target.closest<HTMLElement>("[data-res]");
  if (ring?.dataset.res) {
    heroUi.selectedRes = heroUi.selectedRes === ring.dataset.res ? null : ring.dataset.res;
    renderHero(heroUi);
    return;
  }
  if (target.closest("[data-close-res]")) {
    heroUi.selectedRes = null;
    renderHero(heroUi);
  }
});

byId("hero")?.addEventListener("change", e => {
  const sel = e.target as HTMLSelectElement;
  if (sel.id === "hero-prof-sel") {
    gearUi.selectedIndex = null;
    heroUi.selectedRes = null;
    store.switchProfile(sel.value);
  }
});

byId("gear")?.addEventListener("click", e => {
  const target = e.target as HTMLElement;
  const gov = target.closest<HTMLElement>("[data-gov-toggle]");
  if (gov?.dataset.govToggle) {
    const k = gov.dataset.govToggle as "res" | "life" | "attr" | "speed" | "dmg";
    store.setState(s => { s.gearOverlay[k] = !s.gearOverlay[k]; });
    return;
  }
  const setBtn = target.closest<HTMLElement>("[data-gear-set]");
  if (setBtn?.dataset.gearSet) {
    gearUi.set = Number(setBtn.dataset.gearSet) === 2 ? 2 : 1;
    gearUi.selectedIndex = null;
    renderGear(gearUi);
    return;
  }
  const slotBtn = target.closest<HTMLElement>("[data-gear-idx]");
  if (slotBtn?.dataset.gearIdx !== undefined) {
    gearUi.selectedIndex = Number(slotBtn.dataset.gearIdx);
    renderGear(gearUi);
    byId("gear")?.querySelector<HTMLElement>(`[data-gear-idx="${gearUi.selectedIndex}"]`)?.focus();
  }
});

document.addEventListener("click", async e => {
  const target = e.target as HTMLElement;
  if (!target.closest(".menu-wrap")) {
    const pop = byId("menu-pop");
    if (pop) pop.hidden = true;
    byId("cfg")?.setAttribute("aria-expanded", "false");
  }
  if (!target.closest("#nav") && !target.closest("#nav-fab")) {
    const nav = byId("nav");
    if (nav) nav.hidden = true;
    byId("nav-fab")?.setAttribute("aria-expanded", "false");
  }
  if (target.closest("[data-go-home]")) { showView(""); return; }
  const openView = target.closest<HTMLElement>("[data-open-view]");
  if (openView?.dataset.openView !== undefined) {
    if (openView.dataset.openTab) optCtx.tab = openView.dataset.openTab as SysTabId;
    if (openView.dataset.openCtab) charUi.tab = openView.dataset.openCtab as CharTabId;
    showView(openView.dataset.openView as ViewId);
    return;
  }
  const askOrioSkill = target.closest<HTMLElement>("[data-ask-orio-skill]");
  if (askOrioSkill?.dataset.askOrioSkill) {
    orioModal.open(`skill:${askOrioSkill.dataset.askOrioSkill}`);
    return;
  }
  const askOrio = target.closest<HTMLElement>("[data-ask-orio]");
  if (askOrio?.dataset.askOrio) {
    orioModal.open(askOrio.dataset.askOrio);
    return;
  }
  if (target.closest("[data-new-prof]")) {
    const data = await openFormModal("Novo personagem", [
      { id: "name", label: "Nome do personagem", placeholder: "Ex.: Exilado", required: true }
    ], "Criar");
    if (data?.name) {
      gearUi.selectedIndex = null;
      heroUi.selectedRes = null;
      store.addProfile(data.name);
      toast(`Perfil "${data.name}" criado!`, "ok");
    }
  }
});

window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  installEvent = e as BeforeInstallPromptEvent;
  optCtx.deferredInstall = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const res = await installEvent.userChoice;
    installEvent = null;
    optCtx.deferredInstall = null;
    toast(res.outcome === "accepted" ? "Exílio instalado!" : "Instalação cancelada.", "ok");
    renderAll();
  };
  if (activeView === "sys") renderOptions(optCtx);
});

bindCharacterEvents(charUi, () => {
  gearUi.selectedIndex = null;
  heroUi.selectedRes = null;
});
bindTreeEvents(treeUi, renderTreeView);
bindOptionsEvents(optCtx);

store.subscribe(renderAll);
showView("");
void loadRepoeIndex(() => renderAll());
void loadKnowledgeIndex();

if (isNativeApk()) {
  void initOtaUpdater().then(async () => {
    window.setTimeout(async () => {
      try {
        const running = await getRunningBundleVersion(APP_VERSION);
        const manifest = await checkOtaManifest(running);
        if (!manifest?.hasUpdate) return;
        const res = await downloadAndApplyOta(manifest, false);
        if (res.ok) {
          toast(`Atualização v${res.version} pronta! Reabra o app para aplicar.`, "ok");
        }
      } catch {
        // Silencioso se offline
      }
    }, 2000);
  });
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
