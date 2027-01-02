import { describe, expect, it } from "vitest";
import { buildDefaultQuests, CAMPAIGN_CATALOG, computeCampaignSummary, mergeCampaignDefaults } from "../src/data/campaign";
import { buildTradeUrl, comparePastedItem, looksLikePastedItem, parseItemModStats } from "../src/services/orio";
import { matchNinjaRewards } from "../src/services/parser";
import { candidateImageUrls, slugifyItem } from "../src/services/poe2db";
import { createEmptyChar, store } from "../src/services/store";

describe("Campaign PoE2 1.0", () => {
  it("contains all 31 permanent rewards", () => {
    expect(CAMPAIGN_CATALOG.length).toBe(31);
    const quests = buildDefaultQuests();
    const summary = computeCampaignSummary(quests);
    expect(summary.total).toBe(31);
    expect(summary.pct).toBe(0);
  });

  it("matches PT/EN rewards and calculates percentages & buffs", () => {
    const quests = buildDefaultQuests();
    const { updated, matched } = matchNinjaRewards(
      "Head of the Winter Wolf, Relíquia do Clã do Sol, Tattoo of Tawhoa Lightning Resistance",
      quests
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

describe("Poe2DB helpers", () => {
  it("slugifies item names and produces candidate URLs", () => {
    expect(slugifyItem("Goldrim (Legacy)")).toBe("Goldrim");
    const urls = candidateImageUrls({ r: "UNIQUE", n: "Goldrim", b: "Felt Cap", m: [] }, "Helmet");
    expect(urls.some(u => u.includes("cdn.poe2db.tw/image/Art/2DItems/Armours/Helmets/Uniques/Goldrim.webp"))).toBe(true);
  });
});

describe("Orio AI Engine", () => {
  it("parses both EN and PT item modifiers accurately", () => {
    const en = parseItemModStats(["+50 to maximum Life", "+35% to all Elemental Resistances", "25% increased Movement Speed"]);
    expect(en.life).toBe(50);
    expect(en.fire).toBe(35);
    expect(en.cold).toBe(35);
    expect(en.light).toBe(35);
    expect(en.ms).toBe(25);

    const pt = parseItemModStats(["+60 de Vida Máxima", "Resistências elementais +12%"]);
    expect(pt.life).toBe(60);
    expect(pt.fire).toBe(12);
    expect(pt.cold).toBe(12);
    expect(pt.light).toBe(12);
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
    expect(cmp.links?.[0]?.url.startsWith("https://www.pathofexile.com/trade2/search/poe2/")).toBe(true);
    const tradeUrl = buildTradeUrl("Ring", "Conquerors of Wraeclast", "budget");
    expect(tradeUrl).toContain("Conquerors%20of%20Wraeclast");
  });
});
