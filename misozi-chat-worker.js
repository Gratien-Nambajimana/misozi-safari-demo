// Cloudflare Worker proxy for the Misozi AI Safari Guide. Key stays server-side.
// Deploy: npx wrangler deploy  ·  then: npx wrangler secret put ANTHROPIC_API_KEY
const ALLOWED_ORIGIN = "https://misozisafari.com"; // your live site
export default {
  async fetch(req, env) {
    const cors = { "Access-Control-Allow-Origin": ALLOWED_ORIGIN, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type" };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST" || req.headers.get("Origin") !== ALLOWED_ORIGIN) return new Response("Forbidden", { status: 403, headers: cors });
    const { system = "", messages = [] } = await req.json().catch(() => ({}));
    const clean = messages.slice(-20).map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content).slice(0, 2000) }));
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: "claude-haiku-5-5", max_tokens: 900, system: String(system).slice(0, 12000), messages: clean })
    });
    return new Response(await r.text(), { status: r.status, headers: { ...cors, "content-type": "application/json" } });
  }
};
