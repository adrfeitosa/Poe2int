# Exílio — Proxy Multi-IA (Orio fixo para qualquer usuário)

Este Cloudflare Worker (plano grátis: **100.000 requisições/dia**) mantém todas as suas chaves de IA **escondidas e criptografadas no servidor**, permitindo que qualquer pessoa usando o APK do **Exílio** use o **Orio** com IA sem você nunca expor uma chave no GitHub ou no APK.

## Como publicar em 2 minutos
1. Crie uma conta grátis em https://dash.cloudflare.com → **Workers & Pages** → **Create Worker**.
2. Cole o conteúdo de `worker.js` e clique em **Deploy**.
3. Em **Settings → Variables and Secrets**, adicione apenas os Secrets que quiser usar (quanto mais adicionar, melhor o fallback automático):
   - `GEMINI_API_KEY` (Google AI Studio)
   - `GROQ_API_KEY` (Groq — plano grátis ultra-rápido)
   - `OPENROUTER_API_KEY` (OpenRouter — modelos grátis e pagos)
   - `OPENAI_API_KEY` (ChatGPT / OpenAI)
   - `DEEPSEEK_API_KEY` (DeepSeek)
   - `ANTHROPIC_API_KEY` (Claude)
4. Copie a URL do Worker (ex.: `https://exilio-orio-proxy.seu-nome.workers.dev`).
5. No **Exílio**: vá em **Opções → Agente → Proxy**, cole a URL e toque em **Salvar** + **Testar**.

### Opcional: deixar essa URL fixa para todo mundo no app
Como a URL do Worker **não é secreta** (as chaves ficam só na Cloudflare), basta configurar a variável `VITE_ORIO_PROXY_URL` nos Variables do GitHub Actions ou passá-la no build — assim todo novo APK/OTA já sai apontando para o seu proxy automaticamente!
