# Exílio — Path of Exile 2 Companion (PWA)

Aplicativo web instalável (PWA) em **TypeScript + Vite** focado em **Path of Exile 2**, puxando dados exclusivamente de **`poe.ninja`** e **`API oficial da GGG`**:

- **HUD modular & interativo:** defesas, atributos rápidos, anéis de resistência clicáveis e progresso da campanha.
- **Equipamentos PoE2:** arranjo fiel do boneco, troca de conjunto I/II, ícones oficiais da GGG/`poe.ninja` com fallback SVG.
- **Personagem:** sub-abas **Atributos** (penalidade ajustável, múltiplos perfis) e **Campanha PoE2 1.0** (31 buffs, `%` por Ato e escolhas).
- **Árvore:** nós passivos, ascendência `%`, pontos de conjunto de arma I/II, keystones, notáveis e joias soquetadas.
- **Gemas (estilo `poe.ninja`):** tradução PT-BR, distinção de **Ativas** e **Reforços (Suportes)**, nível, qualidade, Espírito e dano/DPS.
- **Trade com Orio:** orçamento/liga, ranking de slots fracos, buffs grátis pendentes, buscas rápidas no Trade2 e **comparador inline de itens**.
- **Orio (IA):** auditoria completa, sugestões econômicas e modo **Gemini Helium** com busca na web.
- **Opções enxutas (3 abas):** `Opções` (com **Log de atualizações** e botão `Recarregar`), `Fontes` (`poe.ninja` + `API oficial da GGG`) e `Conta` (`Google OAuth2`).

## Desenvolvimento

```bash
npm install
npm run dev       # servidor local
npm test          # testes unitários (Vitest)
npm run build     # typecheck + bundle em dist/
```
