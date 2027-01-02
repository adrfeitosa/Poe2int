import { describe, expect, it } from "vitest";
import { ACT_META, autoDetectCampaignFromStats, buildDefaultQuests, calcPassivePointBudget, calcPoE2ResPenalty, CAMPAIGN_CATALOG, computeCampaignSummary, formatActLabel, MAX_PASSIVE_POINTS, mergeCampaignDefaults } from "../src/data/campaign";
import { formatClassLabel, resolveClassMeta } from "../src/data/classes";
import { formatCompactNumber, translateGemName, translatePtText } from "../src/data/i18n";
import { convertCurrency, DEFAULT_ECONOMY_RATES, estimateItemValue, formatFarmTime, parseCurrencyQuery } from "../src/services/economy";
import { generateBuildFilter } from "../src/services/filter-gen";
import { recommendBasesForSlot, searchKnowledge, setKnowledgeDataForTest } from "../src/services/knowledge";
import { AI_PROVIDER_ORDER, AI_PROVIDERS, buildTradeUrl, comparePastedItem, estimateEhp, looksLikePastedItem, orio, parseItemModStats, recommendJewels, recommendSupportsForSkill } from "../src/services/orio";
import { extractAccountFromNinjaUrl, matchNinjaRewards, parseGggCharacterJson, parseNinjaCharacterJson } from "../src/services/parser";
import { repoeCompatibleSupports, repoeGemMeta, repoeItemIcon, resolveRepoeTreeIds, setRepoeDataForTest } from "../src/services/repoe";
import { createEmptyChar, DEFAULT_ORIO_PROXY_URL, defaultOrioConfig, store } from "../src/services/store";
import { compareSemver, extractOtaManifest, extractReleaseInfo } from "../src/services/updater";
import { formatSupportTier } from "../src/ui/gems";

describe("Campaign PoE2 1.0", () => {
  it("contains all 31 permanent rewards", () => {
    expect(CAMPAIGN_CATALOG.length).toBe(31);
    const summary = computeCampaignSummary(buildDefaultQuests());
    expect(summary.total).toBe(31);
    expect(summary.pct).toBe(0);
  });

  it("matches PT/EN rewards and calculates percentages & buffs", () => {
    const { updated, matched } = matchNinjaRewards(
      "Head of the Winter Wolf, Relíquia do Clã do Sol, Tattoo of Tawhoa Lightning Resistance",
      buildDefaultQuests()
    );
    expect(matched).toBe(3);
    const s = computeCampaignSummary(updated);
    expect(s.cold).toBe(10);
    expect(s.light).toBe(5);
    expect(s.charmSlot).toBe(1);
    expect(s.byAct[1].pct).toBe(20);
    expect(s.byAct[2].pct).toBe(25);
  });

  it("migrates legacy v3.16 quest IDs cleanly", () => {
    const merged = mergeCampaignDefaults([{ id: "a2_sun_relic", done: true }]);
    const relic = merged.find(q => q.id === "a2_relics");
    expect(relic?.done).toBe(true);
    expect(relic?.selectedOption).toBe("sun");
  });
});

describe("poe.ninja & GGG API parsers", () => {
  it("parses poe.ninja JSON with skill DPS, supports and tree info", () => {
    const res = parseNinjaCharacterJson({
      character: { name: "DriiTest", level: 88, class: "Stormweaver", league: "Conquerors of Wraeclast" },
      stats: { life: 1700, energyShield: 2400, fireRes: 78, coldRes: 75, lightningRes: 76, chaosRes: 32 },
      skills: [
        {
          name: "Spark",
          level: 20,
          quality: 20,
          dps: 145000,
          castSpeed: 3.4,
          critChance: 28.5,
          supports: [{ name: "Inspiration", level: 20, quality: 20 }, { name: "Controlled Destruction", level: 20 }]
        }
      ],
      tree: { totalNodes: 94, weaponSet1Pts: 12, weaponSet2Pts: 12, ascPoints: 8, keystones: ["Chaos Inoculation"], notables: ["Storm Surge"] }
    });
    expect(res.char.source).toBe("ninja");
    expect(res.char.fullDps).toBe(145000);
    expect(res.char.skills[0].supports.length).toBe(2);
    expect(res.char.tree.totalNodes).toBe(94);
    expect(res.char.tree.keystones).toContain("Chaos Inoculation");
  });

  it("parses official GGG API JSON with icons and socketed gems", () => {
    const res = parseGggCharacterJson({
      character: {
        name: "ExileGGG",
        league: "Conquerors of Wraeclast",
        class: "Invoker",
        level: 85,
        stats: { life: 1900, evasion: 5400, fireRes: 75, coldRes: 75, lightningRes: 75, chaosRes: 20 },
        equipment: [
          {
            inventoryId: "BodyArmour",
            frameType: 2,
            name: "Storm Mantle",
            typeLine: "Waxed Jacket",
            icon: "https://web.poecdn.com/image/example.png",
            explicitMods: ["+95 to maximum Life"],
            socketedItems: [
              { typeLine: "Ice Strike", support: false, properties: [{ name: "Level", values: [["19", 0]] }] },
              { typeLine: "Martial Tempo", support: true, properties: [{ name: "Quality", values: [["+20%", 0]] }] }
            ]
          }
        ],
        passives: { hashes: [1, 2, 3, 4, 5], ascendancyPoints: 6, keystones: ["Acrobatics"] }
      }
    });
    expect(res.char.source).toBe("ggg");
    expect(res.char.itens["Body Armour"].iconUrl).toBe("https://web.poecdn.com/image/example.png");
    expect(res.char.skills[0].active.name).toBe("Ice Strike");
    expect(res.char.skills[0].supports[0].quality).toBe(20);
    expect(res.char.tree.totalNodes).toBe(5);
    expect(res.char.tree.ascPoints).toBe(6);
  });
});

describe("Gems PT-BR translation & formatting", () => {
  it("translates active and support gem names and formats compact DPS", () => {
    expect(translateGemName("Spark")).toBe("Centelha");
    expect(translateGemName("Controlled Destruction")).toBe("Destruição Controlada");
    expect(formatCompactNumber(145200)).toBe("145.2k");
    expect(formatCompactNumber(1_250_000)).toBe("1.25M");
  });
});

describe("Orio AI Engine", () => {
  it("parses EN and PT item modifiers accurately", () => {
    const en = parseItemModStats(["+50 to maximum Life", "+35% to all Elemental Resistances", "25% increased Movement Speed"]);
    expect(en.life).toBe(50);
    expect(en.fire).toBe(35);
    expect(en.ms).toBe(25);

    const pt = parseItemModStats(["+60 de Vida Máxima", "Resistências elementais +12%"]);
    expect(pt.life).toBe(60);
    expect(pt.cold).toBe(12);

    const dual = parseItemModStats(["+18% to Fire and Cold Resistances"]);
    expect(dual.fire).toBe(18);
    expect(dual.cold).toBe(18);
    expect(dual.light).toBe(0);
  });

  it("builds valid Trade2 URLs and compares pasted items", () => {
    store.active().char = {
      ...createEmptyChar(),
      hasData: true,
      nivel: 80,
      vida: 1600,
      fogo: 70,
      gelo: 60,
      raio: 75,
      caos: 10,
      itens: {
        Boots: { r: "RARE", n: "Old Boots", b: "Velvet Slippers", m: ["+40 to maximum Life"] }
      }
    };
    const pasted = "Rarity: Rare\nWind Dash\nSilk Slippers\n--------\n+75 to maximum Life\n+25% increased Movement Speed\n+30% to Cold Resistance";
    expect(looksLikePastedItem(pasted)).toBe(true);
    const cmp = comparePastedItem(pasted, "budget");
    expect(cmp.verdict).toBe("up");
    expect(cmp.text).toContain("UPGRADE FORTE");
    const tradeUrl = buildTradeUrl("Ring", "Conquerors of Wraeclast", "budget");
    expect(tradeUrl).toContain("Conquerors%20of%20Wraeclast");
  });
});

describe("Class icons, exclusive gear & GGG account", () => {
  it("resolves base class, ascendancy and exclusive slots accurately", () => {
    const assassin = resolveClassMeta("Assassin");
    expect(assassin.basePt).toBe("Sombra");
    expect(assassin.ascPt).toBe("Assassino");
    expect(assassin.iconKey).toBe("class_assassin");
    expect(assassin.exclusive).toBe("prospero");
    expect(formatClassLabel(assassin, "pt")).toBe("Sombra · Assassino");
    expect(formatClassLabel(assassin, "en")).toBe("Shadow · Assassin");

    const invoker = resolveClassMeta("Invoker");
    expect(invoker.basePt).toBe("Monge");
    expect(invoker.ascPt).toBe("Invocador");
    expect(invoker.iconKey).toBe("class_monk");
    expect(invoker.exclusive).toBe("monk_runes");

    const weaver = resolveClassMeta("Stormweaver");
    expect(weaver.baseEn).toBe("Sorceress");
    expect(weaver.exclusive).toBeNull();
  });

  it("extracts GGG account from poe.ninja URL and clears notas", () => {
    const url = "https://poe.ninja/pt-br/poe2/profile/DriiFeitosa%231234/Conquerors/character/MyChar";
    expect(extractAccountFromNinjaUrl(url)).toBe("DriiFeitosa#1234");
    const res = parseNinjaCharacterJson({
      character: { name: "MyChar", level: 90, ascendancy: "Assassin", ninjaUrl: url }
    });
    expect(res.account).toBe("DriiFeitosa#1234");
    expect(res.char.notas).toBe("");
  });
});

describe("repoe-fork/poe2 integration", () => {
  it("resolves .webp item/gem icons, official PT-BR names and passive tree nodes", () => {
    setRepoeDataForTest({
      items: {
        bramblejack: ["Espinhoral", "Art/2DItems/Armours/BodyArmours/Uniques/Bramblejack.webp"],
        "prospero coin 1": ["Moeda de Prospero", "Art/2DItems/Jewels/ShadowProsperosCoin1.webp"],
        "ultimate life flask": ["Frasco de Vida Supremo", "Art/2DItems/Flasks/Basetypes/FlaskLife09.webp"],
        "thawing charm": ["Patuá do Descongelamento", "Art/2DItems/Charms/Basetypes/ThawingCharm.webp"],
        "blazon crest shield": ["Escudo-brasão Heráldico", "Art/2DItems/Offhand/Shields/Crest01.webp"]
      },
      gems: {
        spark: ["Centelha", "Art/2DItems/Gems/New/SparkSkillGem.webp", 0],
        "close combat": ["Combate Próximo", "Art/2DItems/Gems/New/NewSupport/CloseCombatSupportGem.webp", 1],
        "cast on shock": ["Conjurar ao Eletrificar", "Art/2DItems/Gems/New/CastOnShockMetaSkillGem.webp", 0]
      },
      tree: {
        "52": ["Zealot's Oath", "Juramento do Fanático", "k", "Art/2DArt/SkillIcons/passives/liferegentoenergyshield.webp"],
        "30": ["Gathering Winds", "Ventos Reunidos", "n", "Art/2DArt/SkillIcons/passives/DeadEye/DeadeyeTailwind.webp", "Ranger1"],
        "100": ["Storm Surge", "Surto de Tempestade", "n", "Art/2DArt/SkillIcons/passives/storm.webp"],
        "200": ["Jewel Socket", "Engaste de Joia", "j", ""]
      }
    });

    expect(translatePtText("Bramblejack")).toBe("Espinhoral");
    expect(repoeItemIcon("Bramblejack")).toBe("https://repoe-fork.github.io/poe2/Art/2DItems/Armours/BodyArmours/Uniques/Bramblejack.webp");
    expect(repoeItemIcon("Espinhoral")).toContain("Bramblejack.webp");
    expect(repoeItemIcon("Bubbling Ultimate Life Flask of Staunching")).toContain("FlaskLife09.webp");
    expect(repoeItemIcon("Enduring Thawing Charm of the Alchemist")).toContain("ThawingCharm.webp");
    expect(repoeItemIcon("My Rare Shield", "Superior Blazon Crest Shield")).toContain("Crest01.webp");
    expect(repoeItemIcon(undefined, undefined, "Prospero Coin 1")).toContain("ShadowProsperosCoin1.webp");

    expect(translateGemName("Close Combat II")).toBe("Combate Próximo");
    expect(repoeGemMeta("Spark")?.icon).toContain("SparkSkillGem.webp");
    expect(repoeGemMeta("Centelha")?.icon).toContain("SparkSkillGem.webp");
    expect(repoeGemMeta("Cast on Shock")?.icon).toContain("CastOnShockMetaSkillGem.webp");

    const breakdown = resolveRepoeTreeIds(["52", "30", "100", "200"]);
    expect(breakdown.keystones.map(k => k.pt)).toEqual(["Juramento do Fanático"]);
    expect(breakdown.ascNodes.map(a => a.pt)).toEqual(["Ventos Reunidos"]);
    expect(breakdown.notables.map(n => n.pt)).toEqual(["Surto de Tempestade"]);
    expect(breakdown.jewelSockets).toBe(1);

    setRepoeDataForTest({ items: null, gems: null, gemLinks: null, tree: null });
  });

  it("recommends compatible supports and community combos for skills in Orio", () => {
    setRepoeDataForTest({
      gems: {
        spark: ["Centelha", "Art/2DItems/Gems/New/SparkSkillGem.webp", 0],
        pierce: ["Perfuração", "Art/2DItems/Gems/New/NewSupport/Pierce.webp", 1],
        "elemental focus": ["Foco Elemental", "Art/2DItems/Gems/New/NewSupport/ElementalFocus.webp", 1]
      },
      gemLinks: {
        spark: [["spell", "projectile", "lightning"], ["Pierce", "Elemental Focus"]],
        "elemental focus": [[], [], "Mais dano elemental, sem infligir afecções."]
      }
    });

    const compat = repoeCompatibleSupports("Spark", ["Pierce"]);
    expect(compat.equipped.map(x => x.name)).toEqual(["Pierce"]);
    expect(compat.suggested.map(x => x.name)).toEqual(["Elemental Focus"]);
    expect(compat.suggested[0].desc).toContain("Mais dano elemental");

    const reply = recommendSupportsForSkill("Spark", ["Pierce"]);
    expect(reply.tag).toBe("gems");
    expect(reply.text).toContain("Foco Elemental");
    expect(reply.text).toContain("Combo popular da comunidade");
    expect(reply.text).toContain("Spark + Pierce");

    setRepoeDataForTest({ items: null, gems: null, gemLinks: null, tree: null });
  });
});

describe("Economy, Campaign Auto-Detect & Jewels Advisor (v4.5)", () => {
  it("converts PoE2 currencies and parses natural language queries", () => {
    const rates = { ...DEFAULT_ECONOMY_RATES, divineToEx: 150, chaosToEx: 5 };
    expect(convertCurrency(2, "divine", "exalted", rates)).toBe(300);
    expect(convertCurrency(300, "exalted", "divine", rates)).toBe(2);
    expect(convertCurrency(10, "chaos", "exalted", rates)).toBe(50);

    expect(parseCurrencyQuery("quanto vale 2 div em ex")).toEqual({ amount: 2, from: "divine", to: "exalted" });
    expect(parseCurrencyQuery("150 ex em div")).toEqual({ amount: 150, from: "exalted", to: "divine" });

    const est = estimateItemValue(
      { r: "RARE", n: "Test Boots", b: "Silk Slippers", m: ["+90 to maximum Life", "+30% increased Movement Speed", "+40% to Fire Resistance"] },
      "Boots",
      rates
    );
    expect(est.maxEx).toBeGreaterThan(est.minEx);
    expect(est.label).toContain("Ex");
  });

  it("auto-detects campaign milestones including Act 4 choices, icons, penalty and 122 passive budget", () => {
    const { updated, added } = autoDetectCampaignFromStats(
      { nivel: 70, espirito: 100, passivas: 90, itens: { "Charm 3": {} }, hasData: true },
      buildDefaultQuests()
    );
    expect(added).toBeGreaterThan(25);
    expect(updated.find(q => q.id === "a1_cold")?.done).toBe(true);
    expect(updated.find(q => q.id === "a2_relics")?.done).toBe(true);
    expect(updated.find(q => q.id === "a5_spirit")?.autoDetected).toBe(true);
    // Escolhas obrigatórias dos Atos 3 e 4 agora são detectadas automaticamente com flag autoDetected
    for (const id of ["a3_venom", "a4_karui", "a4_justice", "a4_tawhoa", "a4_tasalio", "a4_ngamahu"]) {
      const q = updated.find(x => x.id === id);
      expect(q?.done).toBe(true);
      expect(q?.autoDetected).toBe(true);
    }

    // Atos 2 a 6 compartilham o mesmo ícone do Ato 1
    for (const act of [1, 2, 3, 4, 5, 6]) {
      expect(ACT_META[act].ico).toBe(ACT_META[1].ico);
    }
    expect(ACT_META[7].ico).toBe("trophy");
    expect(formatActLabel(6, "pt")).toBe("Ato 6");
    expect(formatActLabel(7, "pt")).toBe("Pós-Campanha");
    expect(formatActLabel(7, "en")).toBe("Endgame");

    // Penalidade automática de resistências no PoE2
    expect(calcPoE2ResPenalty(10)).toBe(0);
    expect(calcPoE2ResPenalty(35)).toBe(-30);
    expect(calcPoE2ResPenalty(70)).toBe(-60);

    // Orçamento oficial de até 122 pontos de passiva (98 nível + 24 campanha)
    expect(MAX_PASSIVE_POINTS).toBe(122);
    expect(calcPassivePointBudget(99, 24)).toBe(122);
    expect(calcPassivePointBudget(70, 20)).toBe(89);
  });

  it("generates jewel upgrade suggestions with Trade2 link", () => {
    store.active().char = {
      ...createEmptyChar(),
      hasData: true,
      classe: "Invoker",
      nivel: 85,
      fogo: 65,
      gelo: 75,
      raio: 75,
      joias: [{ r: "RARE", n: "Emerald 1", b: "Emerald", m: ["+10% increased Attack Speed"] }]
    };
    const reply = recommendJewels("budget");
    expect(reply.tag).toBe("jewels");
    expect(reply.text).toContain("Emerald");
    expect(reply.text).toContain("Resistência Elemental");
    expect(reply.links).toBeUndefined();
  });
});

describe("Orio Brain v4.6 (RAG, Filter Gen, EHP What-If & Farm Time)", () => {
  it("searches uniques, bases and PT-BR keystones in local knowledge index", () => {
    setKnowledgeDataForTest({
      uniques: [["Bramblejack", "Espinhoral", "Body Armour"]],
      bases: [
        ["Glorious Plate", "Placa Gloriosa", "Body Armour", 61, 467, 0, 0],
        ["Waxed Jacket", "Jaqueta Encerada", "Body Armour", 52, 0, 210, 120]
      ],
      passives: [["Zealot's Oath", "Juramento do Fanático", "k", "O excesso de vida regenerada é aplicado ao escudo de energia.", ""]]
    });

    const uHit = searchKnowledge("espinhoral");
    expect(uHit[0]?.en).toBe("Bramblejack");
    expect(uHit[0]?.type).toBe("unique");

    const kHit = searchKnowledge("zealot");
    expect(kHit[0]?.pt).toBe("Juramento do Fanático");
    expect(kHit[0]?.detail).toContain("escudo de energia");

    const armBases = recommendBasesForSlot("Body Armour", 70, "armour", 2);
    expect(armBases[0]?.en).toBe("Glorious Plate");

    setKnowledgeDataForTest(null);
  });

  it("formats farm time and computes What-If EHP accurately", () => {
    expect(formatFarmTime(0, 35)).toBe("0 min");
    expect(formatFarmTime(18, 36)).toBe("~30 min");
    expect(formatFarmTime(70, 35)).toBe("~2.0h");
    expect(formatFarmTime(400, 35)).toBe("~11h");

    const char = {
      ...createEmptyChar(),
      hasData: true,
      nivel: 80,
      vida: 2000,
      escudo: 1000,
      fogo: 75,
      gelo: 75,
      raio: 75,
      caos: 0,
      resIncludesPenalty: true
    };
    const ehp = estimateEhp(char);
    expect(ehp.pool).toBe(3000);
    expect(ehp.elemEhp).toBe(12000);
    expect(ehp.chaosEhp).toBe(3000);
  });

  it("generates valid PoE2 1.0 .filter tailored to build gaps", () => {
    setKnowledgeDataForTest({
      uniques: [],
      bases: [["Velvet Slippers", "Chinelos de Veludo", "Boots", 58, 0, 0, 120]],
      passives: []
    });
    const char = {
      ...createEmptyChar(),
      hasData: true,
      classe: "Stormweaver",
      nivel: 88,
      escudo: 2600,
      armadura: 0,
      evasao: 0,
      fogo: 60,
      gelo: 75,
      raio: 75
    };
    const f = generateBuildFilter("DriiTest", "Conquerors of Wraeclast", char, ["Boots", "Ring 1"], ["Fogo"], "zoom_mapper");
    expect(f.filename).toBe("exilio-driitest-poe2.filter");
    expect(f.content).toContain("Divine Orb");
    expect(f.content).toContain("Sapphire");
    expect(f.content).toContain("Velvet Slippers");
    expect(f.content).toContain("Hide");

    store.active().char = char;
    const reply = orio.formatFilterReply();
    expect(reply.downloadFile?.filename).toContain(".filter");
    expect(reply.tag).toBe("filter");

    setKnowledgeDataForTest(null);
  });
});

describe("Capacitor APK updater (GitHub Releases)", () => {
  it("compares semantic versions and extracts .apk release asset metadata", () => {
    expect(compareSemver("v4.6.2", "v4.6.1")).toBeGreaterThan(0);
    expect(compareSemver("4.6.1", "v4.6.1")).toBe(0);
    expect(compareSemver("4.5.9", "4.6.0")).toBeLessThan(0);

    const info = extractReleaseInfo({
      tag_name: "v4.7.0",
      name: "Exílio v4.7.0",
      body: "Novidades do APK",
      html_url: "https://github.com/adrfeitosa/Poe2int/releases/tag/v4.7.0",
      assets: [
        { name: "SHA256SUMS.txt", browser_download_url: "https://example.com/SHA256SUMS.txt", size: 100 },
        { name: "exilio-v4.7.0.apk", browser_download_url: "https://example.com/exilio-v4.7.0.apk", size: 5_242_880 }
      ]
    }, "v4.6.1");

    expect(info.hasUpdate).toBe(true);
    expect(info.apkName).toBe("exilio-v4.7.0.apk");
    expect(info.apkUrl).toBe("https://example.com/exilio-v4.7.0.apk");
    expect(info.apkSize).toBe(5_242_880);
  });
});

describe("Exílio v4.7.0 (Roman Tiers, Smart Orio & Direct Upgrades)", () => {
  it("formats support gem tiers in Roman numerals (I-V)", () => {
    const mk = (name: string, level: number | null) => ({
      name, level, quality: null, enabled: true, isSupport: true,
      dps: null, avgDmg: null, castSpeed: null, critChance: null, spirit: null
    });
    expect(formatSupportTier(mk("Martial Tempo", 1))).toBe("Tier I");
    expect(formatSupportTier(mk("Close Combat II", 1))).toBe("Tier II");
    expect(formatSupportTier(mk("Primal Armament", 3))).toBe("Tier III");
    expect(formatSupportTier(mk("Elemental Focus", 5))).toBe("Tier V");
    expect(formatSupportTier(mk("Legacy Support", 20))).toBe("Nv.20");
  });

  it("syncs focused skill and suggests direct upgrades without Trade URL spam", () => {
    store.active().char = {
      ...createEmptyChar(),
      hasData: true,
      classe: "Invoker",
      nivel: 82,
      fogo: 55,
      gelo: 75,
      raio: 75,
      caos: 10,
      resIncludesPenalty: true,
      itens: {
        "Ring 1": { r: "MAGIC", n: "Iron Ring", b: "Iron Ring", m: ["+10 to maximum Life"] }
      }
    };
    orio.setFocusedSkill("Ice Strike", ["Close Combat"]);
    expect(orio.getFocusedSkill()?.name).toBe("Ice Strike");

    const up = orio.recommendUpgradesDirect("Ring 1");
    expect(up.tag).toBe("upgrades");
    expect(up.text).toContain("Ring 1");
    expect(up.text).toContain("Ex");
    expect(up.text).not.toContain("undefined");
    expect(up.links).toBeUndefined();

    const chat = orio.localReply("chat", "budget", "auto", "como vai voce hoje?");
    expect(chat.tag).toBe("chat");
    expect(chat.text).not.toContain("Auditoria do Orio");
    orio.setFocusedSkill("");
  });
});

describe("Exílio v4.8.0 (OTA Live Update & Persistent Key)", () => {
  it("parses self-hosted OTA manifest and detects newer versions", () => {
    const newer = extractOtaManifest({
      version: "4.8.1",
      url: "https://adrfeitosa.github.io/Poe2int/exilio-bundle.zip?v=4.8.1",
      checksum: "abc123"
    }, "v4.8.0");
    expect(newer?.hasUpdate).toBe(true);
    expect(newer?.version).toBe("4.8.1");
    expect(newer?.checksum).toBe("abc123");

    const same = extractOtaManifest({
      version: "4.8.0",
      url: "https://adrfeitosa.github.io/Poe2int/exilio-bundle.zip?v=4.8.0"
    }, "4.8.0");
    expect(same?.hasUpdate).toBe(false);

    expect(extractOtaManifest({ version: "", url: "" }, "4.8.0")).toBeNull();
  });

  it("defaults Gemini API key persistence and built-in Orio Proxy URL", () => {
    expect(defaultOrioConfig().persistKey).toBe(true);
    expect(defaultOrioConfig().fallbackEnabled).toBe(true);
    expect(defaultOrioConfig().provider).toBe("gemini");
    expect(DEFAULT_ORIO_PROXY_URL).toBe("https://exilio-orio-proxy.adrfeitosa93.workers.dev");
    expect(defaultOrioConfig().proxyUrl).toBe(DEFAULT_ORIO_PROXY_URL);
  });

  it("registers all multi-AI providers and validates proxy URLs safely", () => {
    expect(AI_PROVIDER_ORDER).toEqual(["gemini", "groq", "openrouter", "openai", "deepseek", "anthropic", "proxy"]);
    expect(AI_PROVIDERS.groq.defaultModel).toContain("llama");
    expect(orio.getProviderModel("openai")).toBe("gpt-4o-mini");

    store.state.orio.proxyUrl = "not-a-url";
    expect(orio.hasProviderKey("proxy")).toBe(false);
    store.state.orio.proxyUrl = "https://exilio-orio-proxy.example.workers.dev";
    expect(orio.hasProviderKey("proxy")).toBe(true);
    store.state.orio.proxyUrl = DEFAULT_ORIO_PROXY_URL;
    expect(orio.hasProviderKey("proxy")).toBe(true);
  });
});


