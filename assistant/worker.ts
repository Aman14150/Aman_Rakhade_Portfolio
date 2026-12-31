// Optional Cloudflare Worker that hides the Gemini key from the GitHub Pages site. Not deployed by this change.
// The key lives only in a Worker secret (`wrangler secret put GUIDE_API_KEY`), never in the site or the repository.
import { createHandler } from "./handler.ts";

type Limit = { limit(input: { key: string }): Promise<{ success: boolean }> };
type Env = {
  GUIDE_API_KEY?: string;
  GUIDE_MODEL?: string;
  GUIDE_ALLOWED_ORIGINS?: string;
  GUIDE_REASONING_EFFORT?: string;
  /** Per visitor address (wrangler.toml). */
  NEBO_LIMIT: Limit;
  /** For the whole site. Approximate and counted per Cloudflare location: it slows floods; the no-billing key is the real cost limit. */
  NEBO_SITE_LIMIT: Limit;
};

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const allowedOrigins = (env.GUIDE_ALLOWED_ORIGINS ?? "https://aman14150.github.io").split(",").map(value => value.trim());
    const origin = request.headers.get("origin") ?? "";
    const cors = { "Access-Control-Allow-Origin": origin, Vary: "Origin", "Cache-Control": "no-store" };
    if (!allowedOrigins.includes(origin)) return new Response("Forbidden", { status: 403 });
    const client = request.headers.get("CF-Connecting-IP");
    if (request.method === "POST") {
      if (!env.GUIDE_API_KEY || !client) return new Response("AI unavailable", { status: 503, headers: cors });
      if (!(await env.NEBO_LIMIT.limit({ key: client })).success) return new Response("Too many questions", { status: 429, headers: cors });
      if (!(await env.NEBO_SITE_LIMIT.limit({ key: "site" })).success) return new Response("AI busy", { status: 429, headers: cors });
    }
    return createHandler({
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
      model: env.GUIDE_MODEL ?? "gemini-3.5-flash-lite",
      apiKey: env.GUIDE_API_KEY,
      allowedOrigins,
      naturalAnswers: true,
      reasoningEffort: env.GUIDE_REASONING_EFFORT || undefined,
      timeoutMs: 5500,
    })(request, client ?? "preflight");
  },
};

export default worker;
