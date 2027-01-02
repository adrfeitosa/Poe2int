export const APP_VERSION = "v4.1.1";
export const APP_SW_CACHE = "exilio-v4.1.1";

export interface ChangelogEntry {
  ver: string;
  date: string;
  current?: boolean;
  items: string[];
}

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    ver: "v4.1.1",
    date: "02/01/2027",
    current: true,
    items: [
      "Menu ⋮ simplificado: removidos Personagem e Campanha & Buffs; renomeado para Fontes.",
      "Botão Voltar ao HUD e botão ← HUD redesenhados com ícones SVG dourados.",
      "Aba Árvore compactada: removidos Set I/II, Pts Campanha e barra de progresso de ascendência; Ascendência, Keystones e Joias agora ficam minimizados em acordeões."
    ]
  },
  {
    ver: "v4.1.0",
    date: "02/01/2027",
    items: [
      "Estrutura repaginada: dados puxados apenas do poe.ninja ou da API oficial da GGG.",
      "Removidos poe2db.net, DBs extras, aba Dados redundante e atalhos de personagem em Opções.",
      "Opções enxuto em 3 abas: Opções, Fontes (poe.ninja + API GGG) e Conta (Google).",
      "Aba Árvore reorganizada com nós passivos, ascendência %, pontos de conjunto de arma, keystones, notáveis e joias da árvore.",
      "Aba Trade renovada com recursos do Orio: seletor de orçamento/liga, ranking de slots fracos, comparador inline de itens e dicas de Weighted Sum.",
      "Aba Gemas estilo poe.ninja: tradução PT-BR, distinção de Ativas e Reforços (Suportes), nível, qualidade, Espírito e dano/DPS."
    ]
  },
  {
    ver: "v4.0.0",
    date: "02/01/2027",
    items: [
      "Reescrita completa em TypeScript + Vite com IA Orio, Service Worker network-first e testes automatizados."
    ]
  }
];
