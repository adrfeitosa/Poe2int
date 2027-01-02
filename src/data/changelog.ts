export const APP_VERSION = "v4.8.2";
export const APP_SW_CACHE = "exilio-v4.8.2";

export interface ChangelogEntry {
  ver: string;
  date: string;
  current?: boolean;
  items: string[];
}

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    ver: "v4.8.2",
    date: "02/01/2027",
    current: true,
    items: [
      "Proxy Multi-IA do Orio publicado na Cloudflare (`exilio-orio-proxy.adrfeitosa93.workers.dev`) com observabilidade e já fixado por padrão no app via OTA.",
      "Teste de conexão do Proxy agora mostra os provedores ativos configurados na Cloudflare e o chat Orio usa o Proxy automaticamente no fallback sem pedir chave local."
    ]
  },
  {
    ver: "v4.8.1",
    date: "02/01/2027",
    items: [
      "Orio Multi-IA: suporte a Gemini, Groq, OpenRouter, OpenAI (GPT), DeepSeek, Claude e Proxy Exílio com fallback automático entre provedores.",
      "Opções → Agente: seletor rápido com LED por provedor, modelo personalizável, teste de conexão e chaves salvas no aparelho.",
      "Adicionado template gratuito de Cloudflare Worker (`workers/orio-proxy/`) para deixar o Orio fixo para qualquer usuário do APK sem expor chaves."
    ]
  },
  {
    ver: "v4.8.0",
    date: "02/01/2027",
    items: [
      "Atualização automática interna (OTA / Live Update): o app Android agora baixa e aplica novas versões direto do GitHub Pages (~450 KB) sem precisar baixar ou instalar novo APK.",
      "Checagem silenciosa em segundo plano ao abrir + botão 'Atualizar agora' em Opções → Verificar.",
      "Verificação de integridade SHA-256 e rollback automático caso algum bundle falhe ao iniciar."
    ]
  },
  {
    ver: "v4.7.1",
    date: "02/01/2027",
    items: [
      "Opções → Agente: chave Gemini API agora fica fixa neste aparelho por padrão (mantida ao fechar o app e entre updates do APK).",
      "Adicionado indicador de status (LED verde), link direto para gerar chave no Google AI Studio, botão Testar conexão e botão Remover."
    ]
  },
  {
    ver: "v4.7.0",
    date: "02/01/2027",
    items: [
      "Android: barra de status e navegação escuras (#0a0d14) com texto claro e safe-area corrigida.",
      "Equipamentos: ícones de afixos agora aparecem diretamente sobre cada peça, com barra de filtros (pinça) e opções de posição (direita/esquerda/topo/base) e direção (lista/linha).",
      "Árvore: removido o card 'Árvore das Passivas'; Ascendência exibe apenas nós que você possui com ícones e descrições PT-BR do DB, em cards retráteis.",
      "Gemas: reforços em algarismos romanos (Tier I–V), descrições completas do DB e sincronização automática com o Orio ao expandir uma gema.",
      "Personagem: removida a faixa de DPS da Ficha.",
      "Opções compactas em todas as 4 abas: Fontes com mini-badges de LED, poe.ninja focado em PoB, Path of Exile focado em Conta GGG (com aviso claro para perfis privados/HTTP 401/403) e autorizações na aba Conta.",
      "Orio reformulado: fim de duplicações e auditoria repetida, foco em melhorias diretas com valores estimados (sem forçar links do Trade oficial)."
    ]
  },
  {
    ver: "v4.6.2",
    date: "02/01/2027",
    items: [
      "Ícone & splash personalizados do Exílio gerados em todas as densidades Android (mdpi a xxxhdpi) com fundo escuro #0E1018.",
      "Corrigido build automático do APK no GitHub Actions (`.github/workflows/build-apk.yml`): usa Android SDK 36 pré-instalado no runner em vez do pacote legado `tools`.",
      "Créditos adicionados para DriiFeitosa (adrfeitosa) & Antigravity (IA) em Opções e no README."
    ]
  },
  {
    ver: "v4.6.1",
    date: "02/01/2027",
    items: [
      "Fase 2 — APK Android (Capacitor): projeto nativo `android/` configurado com `CapacitorHttp` (chamadas diretas para API oficial GGG e `poe.ninja` sem bloqueio de CORS) e deep link `exilio://` para OAuth2 GGG.",
      "Atualizador integrado via GitHub Releases: Opções → Verificar agora consulta a última Release (`exilio-*.apk`) com versão, notas e botão direto para baixar o APK.",
      "Workflow automático `.github/workflows/build-apk.yml`: gera, calcula SHA-256 e publica o APK em GitHub Releases a cada tag `v*` (assinado se secrets de keystore estiverem configurados)."
    ]
  },
  {
    ver: "v4.6.0",
    date: "02/01/2027",
    items: [
      "Orio Brain — Conhecimento local (RAG leve): novo índice `knowledge.json` (58 KB gzip, MIT `repoe-fork/poe2`) com 510 únicos, 2.206 bases de equipamento/frasco/patuá e 559 keystones/ascendências com descrições oficiais PT-BR.",
      "Simulador What-If & EHP: colar qualquer item do Trade agora calcula Δ EHP Elemental/Físico estimado, valor de referência e tempo aproximado de farm.",
      "Tempo de farm & Presets de objetivo: configuráveis em Opções → Agente (`Ex/h`, Balanceado, League Start, Zoom Mapper, Boss Killer, HC Tank).",
      "Gerador de Loot Filter `.filter` PoE2 1.0: novo chip 'Filtro' no Orio gera e baixa arquivo `.filter` personalizado destacando moeda, omens, únicos, joia da build e bases para seus slots fracos.",
      "Function Calling (Tools) real no modo Gemini Helium: 6 ferramentas locais (`buscar_conhecimento`, `diagnosticar_build`, `buscar_gema_e_reforcos`, `calcular_economia`, `gerar_link_trade2`, `sugerir_joias`) + busca web."
    ]
  },
  {
    ver: "v4.5.2",
    date: "02/01/2027",
    items: [
      "Campanha: removido qualquer rótulo 'Ato 7' (Hero, Trade e Orio agora exibem 'Pós-Campanha' / 'Endgame'); grade de Atos 1–6 separada visualmente do card Pós-Campanha.",
      "Equipamentos: corrigido redimensionamento das imagens de armas, armaduras e frascos dentro do quadrado de detalhes (#det) e dos slots do boneco.",
      "Equipamentos: adicionados selos com ícones de resistências (Fogo, Gelo, Raio e Caos, incluindo mods duplos), pontos indicadores nos slots do boneco e ícones coloridos para cada afixo do item."
    ]
  },
  {
    ver: "v4.5.1",
    date: "02/01/2027",
    items: [
      "Campanha: corrigida detecção automática do Ato 4 (inclui Tatuagens, Lição Karui, Deusa da Justiça e Tônico Venenoso marcados como 'Auto · confirmar'); Atos 2 a 6 usam o mesmo ícone do Ato 1; Buffs permanentes organizados em grade KPI com ícones SVG.",
      "Árvore: layout reorganizado em 2 colunas no desktop (Ascendência & Joias) e barra automática de 122 pontos de passiva (até 98 por nível + 24 da campanha) lidos do DB.",
      "Ficha: verificação reforçada do DB (regen/mitigação/precisão/overcap), faixa de DPS Principal + Média DPS + Dano Médio e penalidade automática de resistências sem subtração duplicada do PoB.",
      "Barra equipamento (#hero): removido o badge 'poe.ninja' e sincronizados os ícones coloridos arredondados de Força, Destreza, Inteligência e Espírito em Atributos rápidos."
    ]
  },
  {
    ver: "v4.5.0",
    date: "02/01/2027",
    items: [
      "Trade & Orio com economia: conversor Exalted/Divine/Chaos/Vaal/Alch/Regal (sincronização poe.ninja + taxas manuais) e estimativa de valor dos itens.",
      "Opções ganhou a nova aba Agente (4 abas) com motor padrão, personalidade, orçamento, persistência da chave Gemini, sugestões automáticas e exportação do resumo.",
      "Chat do Orio reformulado com formatação em negrito/itálico, botão Copiar, indicador de digitação, badge de estilo e chips de Joias e Preços.",
      "Aba Árvore enxuta: removidos os stats do topo; só Ascendência e Joias abertos com ícones, alternador Lista/Grade, Orio para Joias e constelação interativa das passivas.",
      "Aba Personagem: removidos editor inline, card Ascendência e tiles Passivas/Itens/Únicos; aba renomeada para Ficha (ícone pergaminho), Defesas & Atributos unificados com regen/bônus reais, barras de Resistências com overcap e Campanha com detecção automática ao importar."
    ]
  },
  {
    ver: "v4.4.0",
    date: "02/01/2027",
    items: [
      "Aba Gemas com compactar e ampliar: botão global Ampliar/Compactar e acordeão individual por habilidade.",
      "Exibição simultânea de DPS e Dano médio (com mais fallbacks do PoB: AverageHit, CombinedAvg, Ignite/Bleed/Poison/DoT DPS).",
      "Visualização detalhada dos reforços equipados com ícone .webp e descrição oficial PT-BR (repoe-fork/poe2 gem-links.json, 1.514 entradas · 51 KB gzip).",
      "Orio evoluído para gemas: informa reforços compatíveis que funcionam na skill, sugere upgrades de dano, exibe combinações mais usadas pela comunidade e tem botão dedicado em cada habilidade."
    ]
  },
  {
    ver: "v4.3.1",
    date: "02/01/2027",
    items: [
      "Corrigidos ícones ausentes em repoe-fork/poe2: incluídos Frascos (LifeFlask/ManaFlask), Patuás (UtilityFlask), Escudos (Crest/Tower/Targe), Talismãs, Relíquias e Meta Skill Gems (+241 itens e +56 gemas).",
      "Busca inteligente para itens mágicos/raros com prefixos e sufixos (ex.: frascos, patuás e bases 'Superior') e índice reverso PT-BR.",
      "Miniaturas .webp também adicionadas ao painel de detalhes das Moedas de Prospero e aos cards da aba Trade."
    ]
  },
  {
    ver: "v4.3.0",
    date: "02/01/2027",
    items: [
      "Integração estática leve com repoe-fork/poe2 (MIT, PoE2 1.0.1.2.3): índice compacto local (~165 KB gzip) com 2.477 itens, 1.465 gemas e 5.169 nós da árvore.",
      "Ícones .webp reais sob demanda em Equipamentos (incluindo únicos, bases, joias e Moedas de Prospero), Gemas Ativas e Reforços, e nós da Árvore.",
      "Tradução oficial PT-BR automática para nomes de únicos, bases, gemas, reforços, keystones, notáveis e ascendência.",
      "Árvore enriquecida automaticamente a partir dos IDs de nós do PoB/GGG, com novo card de status de repoe-fork/poe2 em Opções → Fontes."
    ]
  },
  {
    ver: "v4.2.0",
    date: "02/01/2027",
    items: [
      "Card do topo redesenhado: ícone exclusivo por classe PoE2, selo de nível integrado no brasão, Classe + Ascendência, origem do banco (poe.ninja / API GGG) e botão único de módulos (sem engrenagem).",
      "Removida a mensagem 'Desde a última leitura' do card principal e do parser PoB.",
      "Indicador do cabeçalho atualizado para exibir o nome da conta da GGG (extraído do link do poe.ninja ou configuração GGG).",
      "Aba Equipamentos sem badge de origem e com encaixes exclusivos por classe: 2 Moedas de Prospero (Assassino) e boneco de Runas (Monge)."
    ]
  },
  {
    ver: "v4.1.1",
    date: "02/01/2027",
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
