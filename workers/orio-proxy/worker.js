// Exílio — Proxy Multi-IA gratuito para Cloudflare Workers (100k req/dia grátis).
// Todas as chaves ficam escondidas como Secrets na Cloudflare — NUNCA dentro do APK ou do GitHub!

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function jsonRes(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS }
  });
}

async function callGemini(env, system, input, model) {
  const key = env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY não configurada");
  const m = !model || model === "auto" ? "gemini-2.5-flash" : model;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": key
    },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: input }] }]
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `Gemini HTTP ${res.status}`);
  const text = (data.candidates?.[0]?.content?.parts ?? []).map(p => p.text || "").join("\n").trim();
  if (!text) throw new Error("Gemini retornou vazio");
  return text;
}

async function callOpenAiCompat(endpoint, key, defaultModel, system, input, model) {
  if (!key) throw new Error("chave não configurada");
  const m = !model || model === "auto" ? defaultModel : model;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: m,
      temperature: 0.4,
      messages: [
        { role: "system", content: system },
        { role: "user", content: input }
      ]
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);
  const text = (data.choices?.[0]?.message?.content ?? "").trim();
  if (!text) throw new Error("resposta vazia");
  return text;
}

async function callAnthropic(env, system, input, model) {
  const key = env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY não configurada");
  const m = !model || model === "auto" ? "claude-3-5-sonnet-latest" : model;
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: m,
      max_tokens: 900,
      system,
      messages: [{ role: "user", content: input }]
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `Claude HTTP ${res.status}`);
  const text = (data.content ?? []).filter(c => c.type === "text").map(c => c.text).join("\n").trim();
  if (!text) throw new Error("Claude retornou vazio");
  return text;
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });

    if (request.method === "GET") {
      const configured = [
        env.GEMINI_API_KEY && "gemini",
        env.GROQ_API_KEY && "groq",
        env.OPENROUTER_API_KEY && "openrouter",
        env.OPENAI_API_KEY && "openai",
        env.DEEPSEEK_API_KEY && "deepseek",
        env.ANTHROPIC_API_KEY && "anthropic"
      ].filter(Boolean);
      return jsonRes({ ok: true, service: "exilio-orio-proxy", providers: configured });
    }

    if (request.method !== "POST") return jsonRes({ error: "Método não permitido" }, 405);

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonRes({ error: "JSON inválido" }, 400);
    }

    const system = String(body.system ?? "Você é o Orio, especialista em Path of Exile 2.").slice(0, 4000);
    const input = String(body.input ?? "").slice(0, 14000);
    const model = String(body.model ?? "auto");
    if (!input.trim()) return jsonRes({ error: "Campo input vazio" }, 400);

    // Ordem automática de fallback entre todas as chaves configuradas nos Secrets
    const chain = [
      env.GEMINI_API_KEY && ["gemini", () => callGemini(env, system, input, model)],
      env.GROQ_API_KEY && ["groq", () => callOpenAiCompat("https://api.groq.com/openai/v1/chat/completions", env.GROQ_API_KEY, "llama-3.3-70b-versatile", system, input, model)],
      env.OPENROUTER_API_KEY && ["openrouter", () => callOpenAiCompat("https://openrouter.ai/api/v1/chat/completions", env.OPENROUTER_API_KEY, "meta-llama/llama-3.3-70b-instruct:free", system, input, model)],
      env.OPENAI_API_KEY && ["openai", () => callOpenAiCompat("https://api.openai.com/v1/chat/completions", env.OPENAI_API_KEY, "gpt-4o-mini", system, input, model)],
      env.DEEPSEEK_API_KEY && ["deepseek", () => callOpenAiCompat("https://api.deepseek.com/chat/completions", env.DEEPSEEK_API_KEY, "deepseek-chat", system, input, model)],
      env.ANTHROPIC_API_KEY && ["anthropic", () => callAnthropic(env, system, input, model)]
    ].filter(Boolean);

    if (!chain.length) {
      return jsonRes({ error: "Nenhuma chave configurada nos Secrets do Worker." }, 503);
    }

    const errors = [];
    for (const [name, fn] of chain) {
      try {
        const text = await fn();
        console.log(JSON.stringify({ event: "orio_proxy_ok", provider: name, chars: text.length }));
        return jsonRes({ ok: true, provider: name, text });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "erro";
        console.error(JSON.stringify({ event: "orio_proxy_provider_error", provider: name, error: msg }));
        errors.push(`${name}: ${msg}`);
      }
    }

    return jsonRes({ error: errors.join(" | ") }, 502);
  }
};
