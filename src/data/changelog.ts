export const APP_VERSION = "v4.0.0";
export const APP_SW_CACHE = "exilio-v4.0";

export interface ChangelogEntry {
  ver: string;
  date: string;
  current?: boolean;
  items: string[];
}

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    ver: "v4.0.0",
    date: "02/01/2027",
    current: true,
    items: [
      "Projeto refeito do zero em TypeScript + Vite, modular, tipado e muito mais rápido no celular.",
      "Nome oficial atualizado para Exílio, com manifest.json e icon.svg nativos (sem 404 de favicon).",
      "Nova IA Orio criada do zero: auditoria profunda da build, pontuação de slots, buffs grátis pendentes, Trade2 inteligente por orçamento, comparador de itens PT/EN e modo Gemini Helium com busca web.",
      "Service Worker v4.0 com estratégia network-first no HTML (fim do cache preso no celular).",
      "Modais próprios no lugar de prompt() nativo do navegador + notificações toast.",
      "Hero Card modular, arranjo de equipamentos PoE2 com fotos poe2db.net, Gemas, Personagem/Campanha 1–6 (31 buffs), Conta Google OAuth2/Drive e Log de atualizações.",
      "Deploy do GitHub Pages otimizado: publica apenas dist/ via GitHub Actions + testes unitários automatizados (Vitest)."
    ]
  },
  {
    ver: "v3.18.0",
    date: "02/01/2027",
    items: [
      "Hero Card dinâmico multi-perfil, aba Personagem com Atributos e Campanha 1–6 em %, poe2db.net e Conta somente Google."
    ]
  },
  {
    ver: "v3.17.0",
    date: "01/01/2027",
    items: [
      "Menu de Opções organizado em 4 abas fixas no topo (Opções, Conexões, Dados e Conta) e remoção de IDs duplicados."
    ]
  }
];
