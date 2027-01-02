# Exílio — Path of Exile 2 Companion (PWA & APK Android)

Aplicativo **TypeScript + Vite + Capacitor** focado em **Path of Exile 2 (1.0 Conquerors of Wraeclast)**, usando exclusivamente fontes permitidas: **`poe.ninja`**, **API oficial da GGG** e **`repoe-fork/poe2`** (MIT).

- **HUD modular & interativo:** defesas, atributos rápidos com ícones coloridos, anéis de resistência clicáveis e progresso da campanha (Atos 1–6 + Pós-Campanha/Endgame).
- **Equipamentos PoE2:** arranjo fiel do boneco, troca de conjunto I/II, encaixes exclusivos (Moedas de Prospero / Runas de Monge), ícones `.webp` reais, selos de resistência por item e ícones por afixo.
- **Personagem:** sub-abas **Ficha** (Defesas & Atributos, DPS Principal/Média/Dano Médio, penalidade automática sem subtração duplicada) e **Campanha** (31 buffs permanentes em grade KPI e detecção automática).
- **Árvore:** Ascendência e Joias em Lista/Grade, barra automática de 122 pontos de passiva e constelação interativa.
- **Gemas:** tradução PT-BR, distinção de Ativas e Reforços, compatibilidade via `repoe-fork/poe2` e combos da comunidade.
- **Trade & Economia:** conversor Exalted/Divine/Chaos/Vaal/Alch/Regal, estimativas de preço e tempo de farm.
- **Orio Brain (IA):** RAG local (`knowledge.json`: únicos, bases e keystones/ascendências PT-BR), simulador What-If (EHP), presets de objetivo, **gerador de Loot Filter `.filter` PoE2 1.0** e **Function Calling** real no modo Gemini Helium.
- **Opções (4 abas):** `Opções` (changelog, verificação PWA + **GitHub Releases APK**), `Agente` (Orio), `Fontes` (`poe.ninja`, API GGG e `repoe-fork/poe2`) e `Conta` (`Google OAuth2`).
- **APK Android (Capacitor):** `CapacitorHttp` nativo (sem CORS para API GGG e `poe.ninja`), deep link `exilio://`, ícone e splash personalizados do Exílio e build/release automático via `.github/workflows/build-apk.yml`.

## Desenvolvimento

```bash
npm install
npm run dev        # servidor local
npm test           # testes unitários (Vitest)
npm run build      # typecheck + bundle em dist/
npm run cap:sync   # build web + sync com projeto Android
```

## Créditos

Criado em parceria por **DriiFeitosa (`adrfeitosa`)** & **Antigravity (IA)**.

Dados estáticos de ícones, traduções PT-BR e metadados: [`repoe-fork/poe2`](https://github.com/repoe-fork/poe2) (licença MIT). Dados de build e economia: `poe.ninja` e API oficial da Grinding Gear Games (Path of Exile 2).
