/* Netlify Functions v2 wrapper for the same AI handler used on Vercel.
   The site calls /api/ask; netlify.toml rewrites that path to this function.
   No environment variables are required - the key falls back inside api/ask.mjs. */
import { handleAsk } from "../../api/ask.mjs";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json"
};

export default async function netlifyAsk(request) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ text: "" }), { status: 405, headers: CORS });
  }

  let payload = {};
  try { payload = await request.json(); } catch (_) { /* empty body */ }

  const env = (typeof process !== "undefined" && process.env) ? process.env : {};
  try {
    const result = await handleAsk(payload, env);
    return new Response(JSON.stringify(result.body), { status: result.status, headers: CORS });
  } catch (e) {
    return new Response(JSON.stringify({ text: "", error: String((e && e.message) || e) }),
      { status: 200, headers: CORS });
  }
}
