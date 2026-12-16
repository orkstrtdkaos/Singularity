import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
const root = "/home/claude/singularity";
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
localStorage.setItem("singularity.anthropicKey", "sk-sim-not-a-key");
const DIR = process.env.SIM_DIR || "/tmp/sim/cassettes";   // a reference for tests/sim/, not a test itself mkdirSync(DIR, { recursive: true });
globalThis.fetch = async (url, opts = {}) => {
  if (!/anthropic\.com|\/api\/claude/.test(String(url))) throw new Error("sim: no network for " + url);
  const body = JSON.parse(opts.body);
  const raw = body.raw || body;
  const key = createHash("sha256").update(JSON.stringify({ s: raw.system, m: raw.messages })).digest("hex").slice(0, 16);
  const f = `${DIR}/${key}.json`;
  if (existsSync(f)) return new Response(readFileSync(f, "utf8"), { status: 200, headers: { "content-type": "application/json" } });
  writeFileSync(`${DIR}/${key}.request.json`, JSON.stringify(raw, null, 1));
  const sys = (Array.isArray(raw.system) ? raw.system : [{ text: raw.system || "" }]);
  console.log("PENDING", key, "model", raw.model, "max", raw.max_tokens, "system blocks", sys.length, "marks", sys.filter(b => b.cache_control).map(b => b.cache_control.ttl || "5m").join(","), "chars", JSON.stringify(raw).length);
  throw new Error("sim: pending " + key);
};
const { gmTurn } = await import(root + "/engine/gm.js");
const load = p => JSON.parse(readFileSync(root + "/" + p, "utf8"));
const character = { schemaVersion: 1, id: "test-char", playerKey: "test", name: "Kaelen", origin: "valley", background: "craftsman", level: 1, xp: 0,
  attributes: { physical: 3, mental: 3, social: 3, practical: 3 }, skills: {}, abilities: [], alignment: {}, attunement: 1, health: 30, maxHealth: 30, energy: 100, maxEnergy: 100,
  inventory: [], deeds: [], relationships: {}, chronicle: [], currentLocationId: "millbrook" };
try {
  const r = await gmTurn({ character, location: load("content/packs/valley/locations/millbrook.json"), rules: load("content/packs/core/rules/resolution.json"), lore: "", action: "I look around the square.", history: [] });
  console.log("RESULT", JSON.stringify(r).slice(0, 300));
} catch (e) { console.log("STOP", String(e.message).slice(0, 200)); }
