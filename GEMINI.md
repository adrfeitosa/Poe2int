# Exílio
- App PWA em **TypeScript + Vite** hospedado no GitHub Pages (branch `main`, deploy automático de `dist/` via `.github/workflows/deploy-pages.yml`).
- Assistente de IA integrado: **Orio** (`src/services/orio.ts` + `src/ui/orio-modal.ts`).
- Estrutura modular: `src/data/`, `src/services/`, `src/ui/`, `public/` (`sw.js`, `manifest.json`, `icon.svg`) e `tests/`.
- Manter o layout HUD modular, o arranjo do boneco PoE2 (`src/data/slots.ts`), o menu flutuante de navegação e o menu de conexões/DBs (`poe2db.net`, `poe.ninja`, PoB, JSON).
- Ao alterar cache ou versão, atualizar `CACHE` em `public/sw.js` e `APP_VERSION`/`APP_CHANGELOG` em `src/data/changelog.ts`.
- Rodar `npm test && npm run build` antes de subir alterações.
