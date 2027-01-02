#!/usr/bin/env node
// Gera índices compactos em public/data/repoe/ a partir do repositório estático MIT repoe-fork/poe2.
// Uso: node scripts/sync-repoe.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = "https://repoe-fork.github.io/poe2";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(ROOT, "public/data/repoe");

const toWebp = dds => (typeof dds === "string" && dds ? dds.replace(/\.dds$/i, ".webp") : "");
const keyOf = s => String(s || "").trim().toLowerCase();

async function fetchJson(path) {
  const url = `${BASE}/${path}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} ao baixar ${url}`);
  return res.json();
}

const KEEP_ITEM_CLASSES = new Set([
  "Amulet", "Ring", "Belt", "Body Armour", "Helmet", "Gloves", "Boots",
  "Shield", "Buckler", "CrestShield", "TowerShield", "Targe", "Focus", "Quiver",
  "LifeFlask", "ManaFlask", "UtilityFlask", "Flask", "Charm",
  "Jewel", "AbyssJewel", "AssassinCoin", "SoulCore", "Relic", "SanctumSpecialRelic",
  "Bow", "Crossbow", "Claw", "Dagger", "Flail", "One Hand Axe", "One Hand Mace",
  "One Hand Sword", "Sceptre", "Spear", "Staff", "Two Hand Axe", "Two Hand Mace",
  "Two Hand Sword", "Wand", "Quarterstaff", "Warstaff", "Talisman", "TrapTool", "FishingRod"
]);

async function main() {
  await mkdir(OUT, { recursive: true });
  console.log("Baixando metadados de repoe-fork/poe2...");

  const [
    version,
    uniquesEn, uniquesPt,
    baseEn, basePt,
    skillGemsEn, skillGemsPt,
    treeEn, treePt
  ] = await Promise.all([
    fetch(`${BASE}/version.txt`).then(r => r.text()),
    fetchJson("uniques.json"),
    fetchJson("Portuguese/uniques.json"),
    fetchJson("base_items.json"),
    fetchJson("Portuguese/base_items.json"),
    fetchJson("skill_gems.json"),
    fetchJson("Portuguese/skill_gems.json"),
    fetchJson("passive_skill_trees/Default.json"),
    fetchJson("Portuguese/passive_skill_trees/Default.json")
  ]);

  // 1) Itens (Únicos + Bases de equipamento / Frascos / Patuás / Moedas de Prospero / Runas / Joias)
  // Formato: { [enLower]: [ptName, webpPath] }
  const items = {};
  for (const [id, u] of Object.entries(uniquesEn)) {
    if (!u || !u.name) continue;
    const pt = uniquesPt[id]?.name || u.name;
    const icon = toWebp(u.visual_identity?.dds_file);
    const k = keyOf(u.name);
    if (!items[k] || (!u.is_alternate_art && !items[k][1] && icon)) {
      items[k] = [pt, icon];
    } else if (!u.is_alternate_art && icon && items[k][1] !== icon && uniquesPt[id]?.is_alternate_art === false) {
      items[k] = [pt, icon];
    }
  }
  for (const [id, b] of Object.entries(baseEn)) {
    if (!b || !b.name || b.release_state === "unreleased") continue;
    if (!KEEP_ITEM_CLASSES.has(b.item_class)) continue;
    const pt = basePt[id]?.name || b.name;
    const icon = toWebp(b.visual_identity?.dds_file);
    const k = keyOf(b.name);
    if (!items[k] || (!items[k][1] && icon)) items[k] = [pt, icon];
    // Alias para Prospero Coin 1/2
    if (b.item_class === "AssassinCoin") {
      if (id.endsWith("AssassinCoin1")) items["prospero coin 1"] = [pt, icon];
      if (id.endsWith("AssassinCoin2")) items["prospero coin 2"] = [pt, icon];
    }
  }

  // 2) Gemas Ativas, Meta Skills e Reforços (Support Skill Gems)
  // Formato: { [enLower]: [ptName, webpPath, 0|1 (isSupport)] }
  const gems = {};
  for (const [id, b] of Object.entries(baseEn)) {
    if (!b || !b.name || b.release_state === "unreleased") continue;
    const cls = String(b.item_class || "");
    if (cls !== "Active Skill Gem" && cls !== "Support Skill Gem" && cls !== "Meta Skill Gem") continue;
    const isSup = cls === "Support Skill Gem" ? 1 : 0;
    const pt = basePt[id]?.name || b.name;
    const icon = toWebp(b.visual_identity?.dds_file);
    const k = keyOf(b.name);
    if (!gems[k] || (!gems[k][1] && icon)) {
      gems[k] = [pt, icon, isSup];
    }
    // Indexar também sem sufixo de tier romano ("Close Combat I" -> "close combat")
    const stripped = b.name.replace(/\s+(I|II|III|IV|V)$/i, "").trim();
    const sk = keyOf(stripped);
    if (stripped !== b.name && !gems[sk]) {
      gems[sk] = [pt.replace(/\s+(I|II|III|IV|V)$/i, "").trim(), icon, isSup];
    }
  }

  // 2b) Vínculos de compatibilidade, tags e descrições PT-BR de gemas (para Aba Gemas & Orio)
  // Formato: { [enLower]: [tags[], recSupportNames[], shortDescPtOrEn] }
  const cleanWikiText = raw =>
    String(raw || "")
      .replace(/\[[^\]|]+\|([^\]]+)\]/g, "$1")
      .replace(/\[([^\]]+)\]/g, "$1")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 175);

  const idToGemName = {};
  for (const [gid, g] of Object.entries(skillGemsEn)) {
    if (g?.base_item?.display_name) idToGemName[gid] = g.base_item.display_name;
  }

  const IGNORE_TAGS = new Set(["grants_active_skill", "support", "repeatable", "meta", "gem"]);
  const gemLinks = {};
  for (const [gid, g] of Object.entries(skillGemsEn)) {
    const rawName = g?.base_item?.display_name;
    if (!rawName || g?.base_item?.release_state === "unreleased") continue;
    const baseName = rawName.replace(/\s+(I|II|III|IV|V)$/i, "").trim();
    const k = keyOf(rawName);
    const bk = keyOf(baseName);
    const tags = Array.isArray(g.tags) ? g.tags.filter(t => !IGNORE_TAGS.has(t)).slice(0, 6) : [];
    const recIds = Array.isArray(g.recommended_supports) ? g.recommended_supports : [];
    const recNames = [];
    const seenRec = new Set();
    for (const rid of recIds) {
      const rn = idToGemName[rid];
      if (!rn) continue;
      const cleanRn = rn.replace(/\s+(I|II|III|IV|V)$/i, "").trim();
      const rk = keyOf(cleanRn);
      if (rk && !seenRec.has(rk)) {
        seenRec.add(rk);
        recNames.push(cleanRn);
      }
      if (recNames.length >= 12) break;
    }
    const ptText = skillGemsPt[gid]?.support_text || g.support_text || "";
    const desc = cleanWikiText(ptText);
    if (!tags.length && !recNames.length && !desc) continue;
    const entry = [tags, recNames];
    if (desc) entry.push(desc);
    if (!gemLinks[k]) gemLinks[k] = entry;
    if (bk !== k && !gemLinks[bk]) gemLinks[bk] = entry;
  }

  // 3) Árvore de Passivas & Ascendências
  // Formato: { [hash]: [enName, ptName, kind("k"|"n"|"j"|"a"|"s"), iconWebp?, asc?] }
  const tree = {};
  const passivesEn = treeEn.passives || {};
  const passivesPt = treePt.passives || {};
  for (const [hash, node] of Object.entries(passivesEn)) {
    if (!node || !node.name || node.is_icon_only || node.atlas_group) continue;
    const ptName = passivesPt[hash]?.name || node.name;
    const isK = Boolean(node.is_keystone);
    const isN = Boolean(node.is_notable);
    const isJ = Boolean(node.is_jewel_socket);
    const asc = node.ascendancy || "";
    const kind = isK ? "k" : isN ? "n" : isJ ? "j" : asc ? "a" : "s";
    const entry = [node.name, ptName === node.name ? "" : ptName, kind];
    if (kind !== "s") {
      entry.push(toWebp(node.icon));
      if (asc) entry.push(asc);
    }
    tree[hash] = entry;
  }

  // 4) Base de Conhecimento compacta p/ Orio RAG & Gerador de Filtro (.filter)
  // Baixa traduções PT-BR de passivas/keystones (opcional, falha graciosa)
  let passiveDescById = new Map();
  try {
    const statTrans = await fetchJson("Portuguese/stat_translations/passive_skill_stat_descriptions.json");
    if (Array.isArray(statTrans)) {
      for (const block of statTrans) {
        const str = block?.Portuguese?.[0]?.string || "";
        if (!str || !Array.isArray(block.ids)) continue;
        const clean = cleanWikiText(str.replace(/\n/g, " · "));
        for (const sid of block.ids) {
          if (sid && !passiveDescById.has(sid)) passiveDescById.set(sid, clean);
        }
      }
    }
  } catch {
    // Segue sem descrições se endpoint indisponível
  }

  const kUniques = [];
  const seenUnique = new Set();
  for (const [id, u] of Object.entries(uniquesEn)) {
    if (!u || !u.name || u.is_alternate_art) continue;
    const uk = keyOf(u.name);
    if (seenUnique.has(uk)) continue;
    seenUnique.add(uk);
    const pt = uniquesPt[id]?.name || u.name;
    kUniques.push([u.name, pt === u.name ? "" : pt, String(u.item_class || "")]);
  }

  const kBases = [];
  const seenBase = new Set();
  for (const [id, b] of Object.entries(baseEn)) {
    if (!b || !b.name || b.release_state === "unreleased") continue;
    if (!KEEP_ITEM_CLASSES.has(b.item_class)) continue;
    const bk = keyOf(b.name);
    if (seenBase.has(bk)) continue;
    seenBase.add(bk);
    const pt = basePt[id]?.name || b.name;
    const p = b.properties || {};
    const arm = p.armour?.max || 0;
    const eva = p.evasion?.max || 0;
    const es = p.energy_shield?.max || 0;
    kBases.push([b.name, pt === b.name ? "" : pt, String(b.item_class || ""), Number(b.drop_level || 0), arm, eva, es]);
  }

  const kPassives = [];
  const seenPassive = new Set();
  for (const [hash, node] of Object.entries(passivesEn)) {
    if (!node || !node.name || node.is_icon_only || node.atlas_group) continue;
    const isK = Boolean(node.is_keystone);
    const isA = Boolean(node.ascendancy);
    if (!isK && !isA) continue;
    const pk = keyOf(node.name);
    if (seenPassive.has(pk)) continue;
    seenPassive.add(pk);
    const ptName = passivesPt[hash]?.name || node.name;
    const descs = [];
    for (const sid of Object.keys(node.stats || {})) {
      const d = passiveDescById.get(sid);
      if (d) descs.push(d);
    }
    const kind = isK ? "k" : "a";
    const desc = descs.join(" · ").slice(0, 220);
    kPassives.push([node.name, ptName === node.name ? "" : ptName, kind, desc, String(node.ascendancy || "")]);
  }

  const knowledge = {
    uniques: kUniques,
    bases: kBases,
    passives: kPassives
  };

  const meta = {
    source: "repoe-fork/poe2",
    license: "MIT",
    version: version.trim(),
    artBase: `${BASE}/`,
    updatedAt: new Date().toISOString(),
    counts: {
      items: Object.keys(items).length,
      gems: Object.keys(gems).length,
      gemLinks: Object.keys(gemLinks).length,
      treeNodes: Object.keys(tree).length,
      uniques: kUniques.length,
      bases: kBases.length,
      knowledgePassives: kPassives.length
    }
  };

  await Promise.all([
    writeFile(resolve(OUT, "meta.json"), JSON.stringify(meta)),
    writeFile(resolve(OUT, "items.json"), JSON.stringify(items)),
    writeFile(resolve(OUT, "gems.json"), JSON.stringify(gems)),
    writeFile(resolve(OUT, "gem-links.json"), JSON.stringify(gemLinks)),
    writeFile(resolve(OUT, "tree.json"), JSON.stringify(tree)),
    writeFile(resolve(OUT, "knowledge.json"), JSON.stringify(knowledge))
  ]);

  console.log("Concluído:", meta);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
