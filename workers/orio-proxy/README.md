# Exílio — Proxy Multi-IA (Orio fixo para qualquer usuário)

Este Cloudflare Worker (plano grátis: **100.000 requisições/dia**) mantém todas as suas chaves de IA **escondidas e criptografadas no servidor**, permitindo que qualquer pessoa usando o APK do **Exílio** use o **Orio** com IA sem você nunca expor uma chave no GitHub ou no APK.

## Worker publicado em produção
- URL ativa: `https://exilio-orio-proxy.adrfeitosa93.workers.dev`
- Já configurada por padrão no app **Exílio** (`DEFAULT_ORIO_PROXY_URL` em `src/services/store.ts`, distribuída via OTA).

## Como gerenciar Secrets na Cloudflare
1. Acesse https://dash.cloudflare.com → **Workers & Pages** → **`exilio-orio-proxy`** → **Settings → Variables and Secrets**.
2. Adicione ao menos um Secret de IA (quanto mais adicionar, melhor o fallback automático):
   - `GEMINI_API_KEY` (Google AI Studio)
   - `GROQ_API_KEY` (Groq — plano grátis ultra-rápido)
   - `OPENROUTER_API_KEY` (OpenRouter — modelos grátis e pagos)
   - `OPENAI_API_KEY` (ChatGPT / OpenAI)
   - `DEEPSEEK_API_KEY` (DeepSeek)
   - `ANTHROPIC_API_KEY` (Claude)
3. Teste abrindo `https://exilio-orio-proxy.adrfeitosa93.workers.dev` (GET retorna `{ ok: true, service: "exilio-orio-proxy", providers: [...] }`) ou tocando em **Opções → Agente → Proxy → Testar** no Exílio.

### Sobrescrever a URL no build (opcional)
Você pode sobrescrever a URL padrão passando `VITE_ORIO_PROXY_URL` nas variáveis de ambiente do build ou GitHub Actions.

