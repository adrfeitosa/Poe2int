// Gerador de Loot Filter (.filter) PoE2 1.0 personalizado com base nas lacunas da build.
// Regras 100% compatíveis com Path of Exile 2 (BaseType / Class / Rarity / Currency).
import type { CharacterStats, GoalPreset } from "../types";
import { recommendBasesForSlot } from "./knowledge";

export interface GeneratedFilterResult {
  filename: string;
  content: string;
  summary: string[];
}

function inferDefensePref(c: CharacterStats): "armour" | "evasion" | "es" | "any" {
  const arm = c.armadura ?? 0;
  const eva = c.evasao ?? 0;
  const es = c.escudo ?? 0;
  if (es >= arm && es >= eva && es > 200) return "es";
  if (eva >= arm && eva >= es && eva > 300) return "evasion";
  if (arm > 300) return "armour";
  return "any";
}

function inferJewelBase(c: CharacterStats): string {
  const low = `${c.classe} ${c.baseClasse ?? ""}`.toLowerCase();
  if (/monk|invoker|assassin|shadow|ranger|deadeye|huntress/.test(low)) return "Emerald";
  if (/witch|sorceress|stormweaver|chronomancer|lich/.test(low)) return "Sapphire";
  return "Ruby";
}

function safeFileSlug(name: string): string {
  return (name || "exilado")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "exilado";
}

export function generateBuildFilter(
  profileName: string,
  league: string,
  c: CharacterStats,
  weakSlots: string[],
  missingRes: string[],
  preset: GoalPreset = "balanced"
): GeneratedFilterResult {
  const defPref = inferDefensePref(c);
  const jewelBase = inferJewelBase(c);
  const lvl = c.nivel ?? 70;
  const strict = preset === "zoom_mapper" || lvl >= 85;
  const dateStr = new Date().toLocaleDateString("pt-BR");

  const slotToClass: Record<string, string> = {
    Helmet: "Helmet",
    "Body Armour": "Body Armour",
    Gloves: "Gloves",
    Boots: "Boots",
    Belt: "Belt",
    Amulet: "Amulet",
    "Ring 1": "Ring",
    "Ring 2": "Ring",
    Ring: "Ring"
  };

  const targetClasses = Array.from(new Set(
    weakSlots.map(s => slotToClass[s]).filter((x): x is string => Boolean(x))
  ));
  if (missingRes.length && !targetClasses.includes("Ring")) targetClasses.push("Ring");
  if (!targetClasses.length) targetClasses.push("Boots", "Ring", "Amulet");

  const topBases: string[] = [];
  for (const cls of targetClasses.slice(0, 4)) {
    const found = recommendBasesForSlot(cls, lvl, defPref, 3);
    for (const b of found) {
      if (!topBases.includes(b.en)) topBases.push(b.en);
    }
  }

  const lines: string[] = [
    `# Exílio · Orio Loot Filter (PoE2 1.0)`,
    `# Personagem: ${profileName || "Exilado"} (${c.classe || "Sem classe"} Nv.${lvl})`,
    `# Liga: ${league} | Objetivo: ${preset} | Gerado em: ${dateStr}`,
    `# Lacunas detectadas: ${missingRes.length ? missingRes.join(", ") : "Resistências fechadas"} | Slots foco: ${targetClasses.join(", ")}`,
    `# Como usar: salve em Documentos/My Games/Path of Exile 2/ e selecione em Opções -> Jogo -> Filtro de Itens.`,
    "",
    "# 1. Currency S-Tier (Divine / Mirror / Perfect Jeweller)",
    `Show`,
    `    Class == "Stackable Currency"`,
    `    BaseType == "Mirror of Kalandra" "Divine Orb" "Perfect Jeweller's Orb" "Hinekora's Lock"`,
    `    SetTextColor 255 0 0 255`,
    `    SetBackgroundColor 255 255 255 255`,
    `    SetBorderColor 255 0 0 255`,
    `    SetFontSize 45`,
    `    PlayAlertSound 6 300`,
    `    PlayEffect Red`,
    `    MinimapIcon 0 Red Star`,
    "",
    "# 2. Currency A-Tier (Exalted / Chaos / Vaal / Greater Jeweller)",
    `Show`,
    `    Class == "Stackable Currency"`,
    `    BaseType == "Exalted Orb" "Chaos Orb" "Vaal Orb" "Greater Jeweller's Orb" "Orb of Annulment" "Orb of Chance"`,
    `    SetTextColor 255 208 90 255`,
    `    SetBackgroundColor 46 32 10 240`,
    `    SetBorderColor 255 208 90 255`,
    `    SetFontSize 42`,
    `    PlayAlertSound 2 240`,
    `    PlayEffect Yellow`,
    `    MinimapIcon 1 Yellow Circle`,
    "",
    "# 3. Omens & Essências de alto valor",
    `Show`,
    `    BaseType "Omen of" "Greater Essence"`,
    `    SetTextColor 225 160 255 255`,
    `    SetBackgroundColor 38 14 58 240`,
    `    SetBorderColor 195 120 255 255`,
    `    SetFontSize 40`,
    `    PlayAlertSound 3 220`,
    `    PlayEffect Purple`,
    `    MinimapIcon 1 Purple Diamond`,
    "",
    "# 4. Únicos (sempre visíveis)",
    `Show`,
    `    Rarity == Unique`,
    `    SetTextColor 255 140 50 255`,
    `    SetBackgroundColor 42 18 6 240`,
    `    SetBorderColor 255 140 50 255`,
    `    SetFontSize 42`,
    `    PlayAlertSound 3 240`,
    `    PlayEffect Orange`,
    `    MinimapIcon 1 Orange Star`,
    "",
    `# 5. Joia ideal p/ sua build (${jewelBase})`,
    `Show`,
    `    Class == "Jewel"`,
    `    BaseType "${jewelBase}" "Time-Lost"`,
    `    SetTextColor 90 255 170 255`,
    `    SetBackgroundColor 10 42 28 240`,
    `    SetBorderColor 60 220 132 255`,
    `    SetFontSize 40`,
    `    PlayAlertSound 4 200`,
    `    PlayEffect Green`,
    `    MinimapIcon 1 Green Triangle`,
    ""
  ];

  if (topBases.length) {
    lines.push(
      `# 6. Bases de upgrade recomendadas p/ seus slots fracos (${defPref})`,
      `Show`,
      `    Rarity >= Magic`,
      `    ItemLevel >= ${Math.max(1, Math.min(82, lvl - 6))}`,
      `    BaseType == ${topBases.map(b => `"${b.replace(/"/g, "")}"`).join(" ")}`,
      `    SetTextColor 120 225 255 255`,
      `    SetBackgroundColor 12 34 56 235`,
      `    SetBorderColor 95 190 255 255`,
      `    SetFontSize 38`,
      `    PlayEffect Blue`,
      `    MinimapIcon 2 Blue Square`,
      ""
    );
  }

  lines.push(
    "# 7. Raros gerais e acessórios (prioriza fechar resistências)",
    `Show`,
    `    Rarity == Rare`,
    `    Class == "Ring" "Amulet" "Belt" "Boots"`,
    `    SetBorderColor 226 182 92 220`,
    `    SetFontSize 36`,
    "",
    strict ? "# 8. Modo Mapper/Endgame: oculta normais/mágicos fracos" : "# 8. Restante da build (equilibrado)",
    strict ? `Hide` : `Show`,
    `    Rarity <= Magic`,
    `    AreaLevel >= ${Math.max(40, lvl - 10)}`,
    `    SetFontSize 28`,
    "",
    "# 9. Fallback seguro",
    `Show`
  );

  const summary = [
    `Estilo: **${strict ? "Rígido (Endgame/Mapper)" : "Equilibrado"}**`,
    `Joia destacada: **${jewelBase}** (+ Time-Lost)`,
    `Slots prioritários: **${targetClasses.join(", ")}**`,
    topBases.length ? `Bases alvo: **${topBases.slice(0, 6).join(", ")}**` : "Bases alvo: anéis, amuletos, cintos e botas raros"
  ];

  return {
    filename: `exilio-${safeFileSlug(profileName)}-poe2.filter`,
    content: lines.join("\n"),
    summary
  };
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
