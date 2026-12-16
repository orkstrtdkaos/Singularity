// edge/index.js — Singularity's front door at singularity.orkstrtdkaos.com (2026-12-11).
//
// ⛔ THIS IS NOT THE GAME. The game is the static files beside it, served exactly as GitHub Pages served them. This Worker
// only (1) refuses anyone without a Cloudflare Access sign-in, so a misconfigured policy fails CLOSED, and (2) lets signed-in
// FAMILY play on Erik's Anthropic key and back their saves up to the repo, without either credential ever reaching a browser.
// Erik: "have it use my anthropic key if it's one of my family. If it's anyone else, they'll need to bring their own key."
//
// Secrets (set in the Cloudflare dashboard, never in this repo): ANTHROPIC_API_KEY, GITHUB_TOKEN, FAMILY_LIST.
// Binding ASK (wrangler.toml): claude-ask, which picks each task's model and records its use; the direct call is the fallback.
// Vars (wrangler.toml): TEAM_DOMAIN, POLICY_AUD.
// ⚠️ ZERO DEPENDENCIES, like the game: the Access token is checked with WebCrypto, not a library.

// CCODE-928: any Sonnet or Haiku, never an Opus or a Fable on the family key. The game names Sonnet 5.5 and Haiku 5.5 now; a tab still open on an
//  older version names the older two, and keeps working until it reloads.
const MODEL_OK = /^claude-(sonnet|haiku)-\d[\w-]*$/;
const MAX_TOKENS = 16000;
const REPO = "repos/orkstrtdkaos/singularity";          // compared lower-cased: the only repo the family token may touch
const GH_METHODS = new Set(["GET", "PUT", "POST", "PATCH"]);

const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

// ---------- the Access sign-in ----------
const b64uBytes = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), c => c.charCodeAt(0));
const b64uJson = s => JSON.parse(new TextDecoder().decode(b64uBytes(s)));

let certs = null, certsAt = 0, certsFor = "";
async function accessKeys(team) {
  if (certs && certsFor === team && Date.now() - certsAt < 3600_000) return certs;
  const res = await fetch(team + "/cdn-cgi/access/certs");
  if (!res.ok) throw new Error("certs " + res.status);
  certs = (await res.json()).keys || []; certsAt = Date.now(); certsFor = team;
  return certs;
}

async function signedInEmail(request, env) {
  const host = new URL(request.url).hostname;
  if (env.DEV_BYPASS_EMAIL && (host === "localhost" || host === "127.0.0.1")) return env.DEV_BYPASS_EMAIL.toLowerCase();
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token || !env.TEAM_DOMAIN) return null;
  const team = env.TEAM_DOMAIN.replace(/\/+$/, "");
  try {
    const [h, p, sig] = token.split(".");
    const header = b64uJson(h), payload = b64uJson(p);
    if (header.alg !== "RS256") return null;
    const jwk = (await accessKeys(team)).find(k => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64uBytes(sig), new TextEncoder().encode(h + "." + p));
    if (!ok) return null;
    const now = Math.floor(Date.now() / 1000);
    if (payload.iss !== team) return null;
    if (typeof payload.exp !== "number" || payload.exp < now - 30) return null;
    if (env.POLICY_AUD) { const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud]; if (!aud.includes(env.POLICY_AUD)) return null; }
    return typeof payload.email === "string" ? payload.email.toLowerCase() : null;
  } catch { return null; }
}

// A missing or empty FAMILY_LIST means nobody is family: everyone can still sign in and play on their own key.
const familyOf = env => new Set(String(env.FAMILY_LIST || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean));

// ---------- family: the model ----------
// CCODE-923 (Aevi's costs spec): whose run a call is, so the door can count and price dev play and playtests apart from real play. Anything else is "play".
const runOf = request => { const r = String(request.headers.get("x-run") || ""); return ["play", "playtest", "dev", "rich", "replay"].includes(r) ? r : "play"; };   // CCODE-930: and "replay"
// CCODE-930 (cost lockdown §2): the game's own hash of the prompt, on a run that isn't play, for the door's recordings. Only a SHA-256 hex passes.
const hashOf = request => { const h = String(request.headers.get("x-request-hash") || ""); return /^[0-9a-f]{64}$/.test(h) ? h : undefined; };
async function claude(request, env, email) {
  if (!env.ANTHROPIC_API_KEY) return json({ error: { message: "The family key is not set up yet." } }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: { message: "bad request" } }, 400); }
  if (!MODEL_OK.test(String(body?.model || ""))) return json({ error: { message: "model not allowed: " + body?.model } }, 400);
  body.max_tokens = Math.min(Number(body.max_tokens) || 1024, MAX_TOKENS);
  delete body.stream;
  // 2026-12-11, Erik: "Singularity uses multiple models depending on the task ... we need a way to evaluate and set that..
  // plus monitor the health of the caching savings". The call goes through claude-ask (the rating-apps repo), which can move a
  // task to another model or cache setting from feedback.orkstrtdkaos.com/models and records each task's tokens and cache use.
  // With nothing set there, the request goes out exactly as the game wrote it. If claude-ask can't be reached, straight to Anthropic.
  if (env.ASK) {
    try {
      const r = await env.ASK.fetch("https://claude-ask/", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ raw: body, app: "singularity", task: String(request.headers.get("x-task") || "").slice(0, 60), forced: request.headers.get("x-model-forced") === "1", run: runOf(request), hash: hashOf(request) })
      });
      if (r.status !== 503) {
        const t = await r.text();
        if (r.ok) { try { const u = JSON.parse(t).usage || {}; console.log(`[family-key] ${email} ${r.headers.get("x-model") || body.model} in=${u.input_tokens} out=${u.output_tokens} cacheRead=${u.cache_read_input_tokens || 0}`); } catch { /* log only */ } }
        // The allowance the reply was really written under, so the game's "is there more room?" uses the true number (CCODE-742).
        const room = r.headers.get("x-max-tokens") || "";
        return new Response(t, { status: r.status, headers: { "content-type": "application/json", "cache-control": "no-store", ...(/^\d+$/.test(room) ? { "x-max-tokens": room } : {}) } });
      }
    } catch (e) { console.log(`[family-key] claude-ask unreachable, going direct: ${e?.message}`); }
  }
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify(body)
  });
  const text = await res.text();
  if (res.ok) { try { const u = JSON.parse(text).usage || {}; console.log(`[family-key] ${email} ${body.model} in=${u.input_tokens} out=${u.output_tokens} cacheRead=${u.cache_read_input_tokens || 0}`); } catch { /* log only */ } }
  return new Response(text, { status: res.status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

// ---------- family: the save backup ----------
async function github(request, env, path) {
  if (!env.GITHUB_TOKEN) return json({ message: "The family save backup is not set up yet." }, 503);
  if (!GH_METHODS.has(request.method)) return json({ message: "method not allowed" }, 405);
  const lower = path.toLowerCase();
  if (lower !== REPO && !lower.startsWith(REPO + "/")) return json({ message: "only the Singularity repo" }, 403);
  const url = new URL(request.url);
  const headers = {
    authorization: "Bearer " + env.GITHUB_TOKEN,
    accept: request.headers.get("accept") || "application/vnd.github+json",
    "user-agent": "singularity-family-sync",
    "x-github-api-version": "2022-11-28"
  };
  if (request.headers.get("content-type")) headers["content-type"] = request.headers.get("content-type");
  const res = await fetch("https://api.github.com/" + path + url.search, {
    method: request.method, headers,
    body: request.method === "GET" ? undefined : await request.arrayBuffer()
  });
  const out = new Response(res.body, { status: res.status, headers: { "content-type": res.headers.get("content-type") || "application/json", "cache-control": "no-store" } });
  return out;
}

// The home-screen icon and the app file: a phone fetches these without the sign-in cookie when the game is saved to the
// home screen, so they are served to anyone (an Access bypass app covers the same paths). Pictures and a manifest only.
const PUBLIC_FILES = new Set(["/manifest.webmanifest", "/apple-touch-icon.png", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/icon-maskable-512.png", "/icons/favicon-48.png"]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && PUBLIC_FILES.has(url.pathname)) return env.ASSETS.fetch(request);
    const email = await signedInEmail(request, env);
    if (!email) return new Response("Sign in required.", { status: 403, headers: { "content-type": "text/plain" } });
    const family = familyOf(env).has(email);

    if (url.pathname === "/api/me") return json({ email, family, key: family && !!env.ANTHROPIC_API_KEY, sync: family && !!env.GITHUB_TOKEN });
    if (url.pathname === "/api/claude") {
      if (request.method !== "POST") return json({ error: { message: "method not allowed" } }, 405);
      if (!family) return json({ error: { message: "The family key is for family. Add your own Anthropic key in Settings." } }, 403);
      return claude(request, env, email);
    }
    if (url.pathname.startsWith("/api/gh/")) {
      if (!family) return json({ message: "Family only." }, 403);
      return github(request, env, url.pathname.slice("/api/gh/".length));
    }
    if (url.pathname.startsWith("/api/")) return json({ error: "not found" }, 404);
    return env.ASSETS.fetch(request);
  }
};
