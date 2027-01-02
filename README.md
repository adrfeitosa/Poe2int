# Exílio — Path of Exile 2 Companion (PWA)

Aplicativo web instalável (PWA) construído em **TypeScript + Vite** para acompanhar personagens de **Path of Exile 2**, com:

- **HUD modular & interativo** com defesas, atributos rápidos, anéis de resistência clicáveis e progresso da campanha.
- **Equipamentos PoE2** com arranjo fiel do boneco, troca de conjunto I/II, joias e busca automática de fotos via **`poe2db.net`**.
- **Personagem**: sub-abas **Atributos** (penalidade ajustável, múltiplos perfis, ascendência) e **Campanha PoE2 1.0** (31 buffs permanentes, `%` por Ato e escolhas).
- **Gemas** com filtro em tempo real.
- **Orio (IA)**: auditoria de build, pontuação de slots fracos, buffs grátis pendentes, links de **Trade2** por orçamento, comparador de item colado (PT/EN) e modo **Gemini Helium** com busca na web.
- **Opções organizadas**: `Opções` (com **Log de atualizações** e botão de recarregar cache), `Conexões` (`poe2db`, `poe.ninja`, PoB), `Dados` (JSON, histórico, Google Drive) e `Conta` (Google OAuth2).

## Desenvolvimento

```bash
npm install
npm run dev       # servidor local
npm test          # testes unitários (Vitest)
npm run build     # typecheck + bundle em dist/
```

## Deploy

Todo push na branch `main` executa `.github/workflows/deploy-pages.yml` (`npm ci`, `npm run typecheck`, `npm test`, `npm run build`) e publica apenas a pasta `dist/` no GitHub Pages.
