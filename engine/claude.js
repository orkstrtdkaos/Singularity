// claude.js — Anthropic API transport. Same conventions as Tether's github.js:
// MODEL_MAP is the single source of truth for task -> model routing; every call
// site passes a task id; token budget + stop_reason logged per call.
// API key lives in localStorage ONLY (settings screen) — never in committed files.

// SNG-242: the two model tiers, exported so the A/B tool + in-play switch can name them without stringly-typing.
// ⛔ CCODE-928 (Erik, 2026-12-16 13:30: no older model that costs more and does less): Sonnet 5.5 and Haiku 5.5, here as at the door. Where the door
//  doesn't reach (a player's own key, and the edge's direct call when the door is down) this table is what runs. See THINK_RUNGS for what they need.
export const MODELS = { sonnet: "claude-sonnet-5-5", haiku: "claude-haiku-5-5" };

const MODEL_MAP = {
  "gm-narrate": "claude-sonnet-5-5",
  "gm-narrate-fast": "claude-haiku-5-5", // SNG-242 §5: the player's "Fast" telling — Haiku (cheap + snappy); opt-in via the narration-richness setting. The ✦ Rich toggle always spends up to the flagship for a beat.
  "party-round": "claude-sonnet-5-5", // CCODE-776: one telling for a whole party, with each player's own part in it
  "gm-narrate-rich": "claude-sonnet-5-5", // SNG-242 §5: the player's "richer telling" — flagship + a fuller budget
  "npc-mind": "claude-sonnet-5-5",        // CCODE-793, a trial, off unless a developer turns it on: what one person in the scene wants right now. Small in, small out
  "mind-short": "claude-haiku-5-5",   // CCODE-818 (§16): somebody at the edge of the scene, whom the last telling showed doing something: what they want and the one thing they would do. About sixty words out
  "npc-step": "claude-haiku-5-5",   // CCODE-816, on the same footing: did this one person do anything about what they want while the days went by? Usually not, and nobody waits for it
  "canon-keeper": "claude-haiku-5-5",   // CCODE-798, on the same trial footing as the minds: which of the things already so bear on this moment. It picks numbers off a list and writes nothing
  "power-mind": "claude-haiku-5-5",   // CCODE-1113 (Q54 §3): what one of the world's powers is working toward, at a season's turn or a jolt. A few a day across the family, and nobody waits for it
  "party-recall": "claude-haiku-5-5",   // CCODE-951 (§3.3b): one player's own story, held by their own game for the party's telling. It points at numbered entries of their record, and nobody waits for it
  "continuity": "claude-haiku-5-5",   // CCODE-819, logged only: does a telling go against the record, or say what only the GM should know? It points at a line and copies a few words, and nobody waits for it
  "case-file": "claude-haiku-5-5",   // CCODE-824 (§18): the scene has left a question open, and nobody has decided what lies behind it. Asked once for each, up to five together, and nobody waits for it
  "person-crafts": "claude-sonnet-5-5",   // CCODE-847: a person who stays gets crafts of their own, written through the JSON creation step
  "npc-sex": "claude-haiku-5-5",   // CCODE-943: the sex of the people the record doesn't say, in one small read for all of them
  "feed-gentle": "claude-haiku-5-5",   // CCODE-940 (P19): one gentle line for the family feed, written once when a player posts an intense moment
  "ask-answer": "claude-haiku-5-5",   // CCODE-846 (F249): an ask the GM sent no op for — did the telling say yes, no, or neither? One small read after the beat
  "how-it-ended": "claude-haiku-5-5",   // CCODE-823 (§19): the hour of a promise has gone by, or what it waited on has been told. Does the record show how it came out? Once or twice a day of the story, and nobody waits for it
  "regard": "claude-haiku-5-5",   // CCODE-838 (§26): did what the character just did serve what each person there wants, cut against it, or neither? One call for all of them, only when something was done, and nobody waits for it
  "gm-retell": "claude-sonnet-5-5",       // SNG-242 §5c: the state-safe "tell it again, richer" — re-renders PROSE only from a committed beat, never re-rolls
  "rescue-mind": "claude-haiku-5-5",   // CCODE-1167 (one list §8 (c)): what one person does when somebody they love, or hate, has died. At most six at a death, all at once
  "trade-read": "claude-haiku-5-5",   // CCODE-1162 (the one list §15 (b)): what a character does for a living, read once from their own words, and nobody waits for it
  "death-scene": "claude-sonnet-5-5",   // CCODE-1156 (Erik, 12-18: "that death page needs a nice rich death scene"): the dying, told once for a death, and a reach that failed, told once. Prose, and the player is reading the page meanwhile
  "gm-meta": "claude-sonnet-5-5",
  "bio-gen": "claude-sonnet-5-5",
  "world-tick": "claude-sonnet-5-5",
  "generate": "claude-sonnet-5-5",
  "quest-plan": "claude-sonnet-5-5",   // CCODE-1171 (the one list §11): what a new quest is, and who it takes. At most once in thirty beats and a world day, and nobody waits
  "ripple": "claude-sonnet-5-5",   // CCODE-1172 (§11 (c)): what an ending changes for people who weren't there. Once for a quest, in the game that ended it, and only where its author wrote nothing
  "quest-write": "claude-sonnet-5-5",   // CCODE-1171 (§12 (g)): the quest itself, after the written one of its shape; checked, and sent back once
  // CCODE-47 (Erik): "you could have haiku do a short narration of the different skills each is using to
  // describe the turn - and indicate the narration is processing - then show the big narrative result."
  // A fast, cheap beat that lands in a second, so the player is never staring at a dead panel.
  "combat-quick-beat": "claude-haiku-5-5",
  "intent-parse": "claude-haiku-5-5",
  "fight-move": "claude-haiku-5-5",   // CCODE-799: which move on the fight's list a player's own words are. One number back
  "story-lived": "claude-sonnet-5-5",   // CCODE-760: has this stage of their own story already been played? Judgement, a yes or no each, rarely asked
  "codex-adjudicate": "claude-sonnet-5-5",   // SNG-153: identity judgement — worth Sonnet, one batched call
  "codex-summarise": "claude-haiku-5-5",   // SPEC_codex §3a: compression, not judgement — cheap, one batched call on codex open
  // CCODE-190 (Erik): "wire it. Do this for every image because i think it will be hugely valuable."
  // ⛔ THE DETERMINISTIC BUILDER CANNOT COMPOSE. Measured on 269 real fights: median 14 comma clauses,
  // 268 of 269 with eight or more, 248 repeating a word — "a list with a conjunction in it", the exact
  // failure battleprompt.js was written to replace, after two rounds of tuning the clamps. Selecting the
  // right fields is code's job; turning four long authored fields into one sentence is a model's.
  // ⚠️ HAIKU, AND CHEAP ON PURPOSE: one call per subject EVER (the result is cached beside the picture),
  // in front of an image call that already costs more. CCODE-928: on Haiku 5.5 thinking is turned off (THINK_RUNGS), so the 300 are all answer.
  "image-prompt": "claude-haiku-5-5",
  "battle-scene": "claude-haiku-5-5",   // CCODE-829 (§25): one fight as one moment, in five parts of a fixed shape. Once for a fight, and kept
  "moment-check": "claude-haiku-5-5",   // CCODE-985 (§34.3 point 8): the same look at a moment, and its reference when it has one. Its own task, so the door can leave it out at lean and minimal
  "picture-check": "claude-haiku-5-5",   // CCODE-829 (§25): somebody looks at the picture of a fight: two people, touching, doing what was asked? Three short answers
  "chronicle": "claude-sonnet-5-5",
  // ⛔ CCODE-1134 (Aevi's knowledge-graph spec, rule O3): four tasks were called with no row and ran on the default. A task the code calls has a row, and a
  //  row has a caller (`chronicle-compress`, a placeholder from the first table, never had one). CCODE-1135 (Erik, 12-18: "if Haiku can handle the jobs with
  //  decent quality, then yes, move to Haiku"): three are reading and choosing, Haiku's kind of work; the fourth composes a whole character and stays on Sonnet
  //  until it is tried on Haiku from the models page (feedback.orkstrtdkaos.com/models can move one task without a release)
  "gambit-extract": "claude-haiku-5-5",   // a plan out of the talk, when the plan builder opens: reading what was said into a goal and steps
  "nemesis-choose": "claude-haiku-5-5",   // one name from code's shortlist of recorded reasons
  "describe-build": "claude-sonnet-5-5",   // a whole character composed from a description: kept on Sonnet until tried
  "suggest-next-crafts": "claude-haiku-5-5",   // the next crafts, chosen from the list the gate allows, each with its reason
  _default: "claude-sonnet-5-5"
};

const BUDGETS = { "quest-plan": 1600, "ripple": 700, "quest-write": 4500, "power-mind": 900, "npc-sex": 700, "feed-gentle": 300, "gm-narrate": 8000, "gm-narrate-fast": 4000, "gm-narrate-rich": 12000, "party-round": 14000, "gm-retell": 4000, "death-scene": 2400, "trade-read": 500, "rescue-mind": 300, "npc-mind": 900, "mind-short": 260, "npc-step": 600, "canon-keeper": 400, "continuity": 500, "party-recall": 1800, "how-it-ended": 700, "case-file": 4000, "regard": 600, "battle-scene": 900, "picture-check": 220, "moment-check": 220, "codex-adjudicate": 1600, "story-lived": 1000, "gm-meta": 1024, "bio-gen": 2400, "world-tick": 1024, "generate": 1500, "intent-parse": 1024, "fight-move": 60, "codex-summarise": 1600, "chronicle": 768, "image-prompt": 300, _default: 2048 };

// Minimum cacheable prefix, per model (Anthropic silently skips caching below this,
// with no write premium). A breakpoint on a sub-min block is wasted — we fold small
// tiers forward so a breakpoint only lands where it can actually cache.
// CCODE-928: Anthropic gives 512 as the floor for both 5.5 models. These keep the fold the costs of 12-16 were measured on (the door already ran the
//  5.5 models then); folding less is a change of its own, to be measured at the door.
const MIN_CACHE_TOKENS = { "claude-sonnet-5-5": 2048, "claude-haiku-5-5": 4096, _default: 2048 };

// ⛔ CCODE-928: THE 5.5 MODELS THINK UNLESS TOLD NOT TO, AND THE THINKING IS PAID OUT OF max_tokens. Every budget above was sized for a model that
//  doesn't think, so each call asks for the least thinking its model takes: Haiku 5.5 takes "disabled"; Sonnet 5.5 refuses it (400) and its lowest
//  is "between_tools"; a model that can't stop thinking gets low effort. The door does the same when it moves a task (rating-apps ask/worker.js,
//  OFF and LOW), and sends a request that already says how to think as it was written — so a 400 about thinking moves this call one rung down.
export const THINK_RUNGS = [{ thinking: { type: "disabled" } }, { thinking: { type: "between_tools" } }, { output_config: { effort: "low" } }, {}];
const FIRST_RUNG = { "claude-haiku-5-5": 0, "claude-sonnet-5-5": 1 };
const rungOf = new Map();   // "task|model" → the rung that was taken, while this page is open
/** PURE. The rung a call starts on: the one this task and model last took, else the model's own; -1 for a model that doesn't think unasked. */
export function firstRung(model, task, memo = rungOf) { const own = FIRST_RUNG[model]; return own == null ? -1 : (memo.get(`${task}|${model}`) ?? own); }
/** PURE. Whether a refusal is about thinking or effort, so the next rung may take it. */
export const refusedThinking = (status, text) => status === 400 && /thinking|effort|output_config/i.test(String(text || ""));
// ⛔ CCODE-928: THE SAME WORDS ARE ABOUT 35% MORE TOKENS on the 5.5 models (the door's own factor when it moves a task to one). BUDGETS are in the old
//  count, so a call on one of them gets that much more room. A retry's room is already in the new count and is passed as it is (`exact`).
export const ROOM = { "claude-sonnet-5-5": 1.35, "claude-haiku-5-5": 1.35 };
export const roomFor = (model, tokens, ceiling = 16000) => Math.min(Math.ceil(tokens * (ROOM[model] || 1)), Math.max(ceiling, tokens));
const CHARS_PER_TOKEN = 4; // rough estimate for the fold heuristic

/** Assemble the `system` array from stable→volatile tier blocks. Folds any tier below
 *  the model's cache minimum into the next tier (so we never spend one of the 4
 *  breakpoints on a block too small to cache), and puts a 1h-TTL cache_control on each
 *  resulting block — the four-tier cached prefix IS the runtime prompt cache.
 *  ⛔ CCODE-827: a block marked `now` is different on nearly every turn, so it goes last and is never put in the cache: writing a block there costs twice what sending it does, and nobody would ever read this one back. */
export function buildSystemArray(systemBlocks, model) {
  const min = MIN_CACHE_TOKENS[model] || MIN_CACHE_TOKENS._default;
  const texts = systemBlocks.filter(b => !b.now).map(b => b.text).filter(t => t && t.trim()), now = systemBlocks.filter(b => b.now).map(b => b.text).filter(t => t && t.trim());
  const folded = [];
  let buf = "";
  for (let i = 0; i < texts.length; i++) {
    buf = buf ? buf + "\n\n" + texts[i] : texts[i];
    const bigEnough = Math.ceil(buf.length / CHARS_PER_TOKEN) >= min;
    if (bigEnough || i === texts.length - 1) { folded.push(buf); buf = ""; }
  }
  // ⛔ CCODE-923: four marks at most, and nothing past the fourth is ever dropped. `slice(0, 4)` left a fifth block out of the prompt altogether; with the
  //  fixed rules now a block of their own (gmTurn) there can be five, so whatever comes after the third is one block, under the fourth mark.
  const kept = folded.length > 4 ? [...folded.slice(0, 3), folded.slice(3).join("\n\n")] : folded;
  return [...kept.map(text => ({ type: "text", text, cache_control: { type: "ephemeral", ttl: "1h" } })), ...now.map(text => ({ type: "text", text }))];
}

// ⛔ CCODE-923 (Aevi's costs spec, Erik 2026-12-16: "I need to see where the costs are coming from"): every call through the family door says whose run it is,
//  so developer play and Aevi's playtests can be counted and priced apart from real play. app.js says how it is decided (`runNow`); without it, "play".
export const RUNS = ["play", "playtest", "dev", "rich", "replay"];   // CCODE-930: "replay" — the door answers from a recording of an earlier call, or says it has none (cost lockdown §2)
let _runOf = null;
export function setRunOf(fn) { _runOf = typeof fn === "function" ? fn : null; }
export function runTag() { try { const r = _runOf?.(); return RUNS.includes(r) ? r : "play"; } catch { return "play"; } }

// ⛔ CCODE-930 (Aevi's cost lockdown §2; Erik 2026-12-16: "lock down the retelling and caching practices"). A scripted run
//  — the same save, the same words — makes the same prompts only if it rolls the same dice, and a recording at the door
//  answers only the same prompt. `?dice=<seed>` makes every Math.random of the page load come from that seed.
//  ⚠️ ONLY ON A RUN THAT IS NOT PLAY: playtest, replay or dev. A player's own game never has its dice pinned, so a seed
//  can't be shopped for in real play, and a pinned run is always counted apart from it.
export const DICE_RUNS = ["playtest", "replay", "dev"];
export function seededRandom(seed) {
  let a = 2166136261 >>> 0;   // FNV-1a over the seed's text, then mulberry32: small, fast, and the same in Node and every browser
  for (const ch of String(seed)) { a ^= ch.codePointAt(0); a = Math.imul(a, 16777619) >>> 0; }
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function pinDice(seed, run, target = Math) {
  if (seed == null || String(seed).trim() === "" || !DICE_RUNS.includes(run)) return false;
  target.random = seededRandom(String(seed).trim());
  return true;
}

// ⛔ CCODE-930 (cost lockdown §1 and §2): ONE HASH FOR A REQUEST, the game's and the door's. The simulator's cassettes and
//  the door's recordings are filed under it, so the two must compute it the same way. The steps, to copy exactly:
//   1. Take only `system`, `messages` and (when present) `tools` from the request body. Everything else is left out:
//      `model`, `max_tokens`, `thinking`, `output_config`, `metadata`, `stream` — a recording survives a model change,
//      a new allowance and the 5.5 thinking setting (CCODE-928), because none of them is the prompt.
//   2. A `system` that is a string becomes [{type:"text", text}]; a message `content` that is a string becomes
//      [{type:"text", text}]. So the two ways of writing the same prompt are one.
//   3. Drop every `cache_control` key at any depth (a cache mark is not the prompt either), and sort every object's
//      keys. Arrays keep their order.
//   4. JSON.stringify the object {system, messages[, tools]} with no spaces, UTF-8 encode it, SHA-256, lowercase hex.
//      (In Python that is json.dumps(o, sort_keys=True, separators=(",", ":"), ensure_ascii=False) — ensure_ascii=False
//      matters: the prompts are full of em dashes and curly quotes, and JSON.stringify writes them as they are.)
//  `tests/how_it_works.mjs` §614 pins three known hashes, so a change to these steps on either side shows.
const asBlocks = (v) => typeof v === "string" ? [{ type: "text", text: v }] : v;
function canonical(v) {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === "object") { const o = {}; for (const k of Object.keys(v).sort()) if (k !== "cache_control") o[k] = canonical(v[k]); return o; }
  return v;
}
export function requestCanon(body = {}) {
  const out = { system: asBlocks(body.system ?? []), messages: (body.messages || []).map(m => ({ ...m, content: asBlocks(m.content) })) };
  if (body.tools) out.tools = body.tools;
  return JSON.stringify(canonical(out));
}
export async function requestHash(body) {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(requestCanon(body)));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}

// FAMILY KEY (2026-12-11, Erik: "have it use my anthropic key if it's one of my family. If it's anyone else, they'll
// need to bring their own key."). On singularity.orkstrtdkaos.com the site's Worker holds Erik's key as a Cloudflare
// secret and answers /api/claude for signed-in family only. The browser never sees that key: getApiKey() hands back a
// sentinel, and callClaude sends the request to the Worker instead of to Anthropic. ⚠️ A key the player typed always wins,
// so anyone (family included) can still play on their own key. On any other host /api/me is absent and nothing changes.
export const FAMILY_KEY = "__family__";
let _familyKey = false;
export function setFamilyAccess(on) { _familyKey = !!on; }
export function usingFamilyKey() { return !getOwnApiKey() && _familyKey; }
export function getOwnApiKey() { try { return localStorage.getItem("singularity.anthropicKey") || ""; } catch { return ""; } }
export function getApiKey() { return getOwnApiKey() || (_familyKey ? FAMILY_KEY : ""); }
export function setApiKey(k) { localStorage.setItem("singularity.anthropicKey", String(k || "").trim()); }

// SNG-186 §2f: a single optional observer of every model exchange. The transport stays
// dev-agnostic — it knows nothing about the dev workbench; app.js registers devcapture here ONLY
// under isDevMode(). In normal play `_callObserver` is null, so the call below is a no-op and the
// whole capture path costs nothing and ships nothing reachable (§3.4). Every model call in the app
// routes through callClaude, so this one seam sees the GM turn AND every sub-call (intent-parse,
// gm-narrate, generate, chronicle) for free.
let _callObserver = null;
export function setCallObserver(fn) { _callObserver = typeof fn === "function" ? fn : null; }

// CCODE-820: told of every call as it begins and as it ends, so the row of who is working on a turn can be drawn (atwork.js). `who` in a call's options is the person it is for.
let _workObserver = null, _workNo = 0;
export function setWorkObserver(fn) { _workObserver = typeof fn === "function" ? fn : null; }
/** Tell it that a call began; returns what tells it that the same call ended. A watcher never breaks a call. */
function workBegins(task, who) {
  if (!_workObserver) return () => {};
  const id = ++_workNo, tell = o => { try { _workObserver?.(o); } catch (e) { console.warn("[at work] watcher threw (ignored):", e?.message); } };
  tell({ id, task, who: who || null, began: true, at: Date.now() });
  return (ok, u = {}) => tell({ id, ok, at: Date.now(), read: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), wrote: u.output_tokens || 0 });
}

/** Call Claude. messages: [{role, content}]. opts: { task, system, maxTokens }. Returns text. */
export async function callClaude(messages, opts = {}) {
  const task = opts.task || "_default";
  // SNG-242: an explicit per-call model override wins over the task router — used by the world-tick A/B tool
  // (force Sonnet vs Haiku on the SAME input) and the world-tick in-play switch. Falls back to the task map.
  const model = opts.model || MODEL_MAP[task] || MODEL_MAP._default;
  const wanted = opts.maxTokens || BUDGETS[task] || BUDGETS._default, max_tokens = opts.exact ? wanted : roomFor(model, wanted);
  const key = getApiKey();
  if (!key) throw new Error("NO_API_KEY");

  // Prompt caching (GA — no beta header). Caching is a PREFIX match: identical bytes
  // before a cache_control breakpoint are written once, then read on every subsequent
  // call within the TTL. Two modes:
  //  • opts.systemBlocks — the runtime 4-tier prefix (GM system+rules / world / scene /
  //    rolling state), each a 1h-cached block; the volatile player turn is the (uncached)
  //    user message after the last breakpoint. See engine/gm.js gmTurn.
  //  • opts.system (string) — a single cached system prompt (meta / one-off calls).
  // NOTE: Anthropic caches by prefix hash + org — there is NO client-supplied cache key
  // (prompt_cache_key is an OpenAI parameter; sending it here would 400). opts.cacheKey
  // is accepted for call-site intent but not sent on the wire.
  const body = { model, max_tokens, messages };
  if (opts.systemBlocks?.length) body.system = buildSystemArray(opts.systemBlocks, model);
  else if (opts.system) body.system = [{ type: "text", text: opts.system, cache_control: { type: "ephemeral", ttl: "1h" } }];

  const startedAt = Date.now();
  const viaFamily = key === FAMILY_KEY, workEnds = workBegins(task, opts.who), lost = err => { workEnds(false); throw err; };
  // CCODE-930: on a run that isn't play, the call says its own hash, so the door files a recording, and finds it again on a replay, under
  //  the game's hash rather than a copy of the steps (`requestHash`; the thinking rung below isn't in it, so one hash serves every rung).
  const run = viaFamily ? runTag() : null, hashed = run && DICE_RUNS.includes(run) ? await requestHash(body).catch(() => null) : null;
  // CCODE-928: the least thinking the model takes, one rung down on a refusal about it (THINK_RUNGS). A model not in the table is sent as before.
  let rung = firstRung(model, task), res;
  for (;;) {
    if (rung >= 0) { delete body.thinking; delete body.output_config; Object.assign(body, THINK_RUNGS[rung]); }
    res = await fetch(viaFamily ? "/api/claude" : "https://api.anthropic.com/v1/messages", {
      method: "POST",
      // x-task lets the family door route by task (feedback.orkstrtdkaos.com/models); x-model-forced keeps an explicit override (SNG-242).
      headers: viaFamily ? { "content-type": "application/json", "x-task": task, "x-run": run, ...(hashed ? { "x-request-hash": hashed } : {}), ...(opts.model ? { "x-model-forced": "1" } : {}) } : {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify(body)
    }).catch(lost);
    if (res.ok) { if (rung >= 0) rungOf.set(`${task}|${model}`, rung); break; }
    const errText = await res.text().catch(() => "");
    if (rung >= 0 && rung < THINK_RUNGS.length - 1 && refusedThinking(res.status, errText)) { console.warn(`[callClaude] task=${task} refused ${JSON.stringify(THINK_RUNGS[rung])}; trying the next`); rung++; continue; }
    workEnds(false);
    throw new Error(`API_${res.status}: ${errText.slice(0, 300)}`);
  }
  const data = await res.json().catch(lost);
  const u = data.usage || {}; workEnds(true, u);
  // ⛑ THE ALLOWANCE THIS REPLY WAS REALLY WRITTEN UNDER (CCODE-742). On the family key the door gives a newer model more
  // room than the game asked for, and asks again itself when a reply is cut off — so the number above is not the one the
  // reply ran out of. The door says which it was. On a player's own key there is no such header, and ours is the truth.
  const sent = Number(res.headers?.get?.("x-max-tokens")) || max_tokens;
  // ⛔ THE MODEL THAT ANSWERED, NOT THE ONE WE ASKED FOR. On the family key the door may hand a task to another model
  // (feedback.orkstrtdkaos.com/models), and this line printed our own request back as if it were the answer: on
  // 2026-12-12 it said "claude-sonnet-4-6" for a telling Sonnet 5.5 wrote and a biography Fable 5.2 wrote, which is
  // why two cut-off replies looked like a mystery. `served` is the reply's own word for who wrote it.
  const served = data.model || model;
  console.log(`[callClaude] task=${task} model=${served}${served !== model ? ` (asked ${model})` : ""} stop=${data.stop_reason} out=${u.output_tokens} in=${u.input_tokens} cacheWrite=${u.cache_creation_input_tokens ?? 0} cacheRead=${u.cache_read_input_tokens ?? 0}`);
  // ⛑ READ BY TYPE. A model that thinks first answers with `thinking` blocks ahead of its `text`; only text is the reply.
  const text = (data.content || []).filter(b => !b.type || b.type === "text").map(b => b.text || "").join("");
  // A reply that ran out of room is a different failure from a reply that was badly formed, and every caller's
  // message said "NO_JSON_FOUND" for both. Said once here, where the stop reason is still known.
  if (data.stop_reason === "max_tokens") console.warn(`[callClaude] task=${task} ran out of room at ${sent} tokens${sent !== max_tokens ? ` (the game asked for ${max_tokens})` : ""} (${text.trim() ? "the answer is cut off" : "nothing was written — the allowance went to thinking"})`);
  if (typeof opts.onMeta === "function") { try { opts.onMeta({ stop_reason: data.stop_reason, model: served, usage: u, max_tokens: sent, asked: max_tokens }); } catch { /* a listener never breaks a call */ } }
  // SNG-186 §2f: hand the whole exchange to the dev observer if one is armed. Wrapped so a capture
  // bug can never break a turn — observation must be strictly safer than not observing.
  if (_callObserver) {
    try { _callObserver({ task, model: served, asked: model, system: body.system || (opts.system ? [{ type: "text", text: opts.system }] : []), messages, raw: text, stop_reason: data.stop_reason, usage: u, ms: Date.now() - startedAt, at: new Date().toISOString() }); }
    catch (e) { console.warn("[devcapture] observer threw (ignored):", e?.message); }
  }
  return text;
}

/** Call expecting a JSON object back. Strips code fences; throws on unparseable.
 *  Callers must wrap in try/catch with a graceful fallback (project law: a hiccup
 *  never blocks play). */
export function parseLooseJSON(raw, { list = false } = {}) {
  const cleaned = String(raw).trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  // ⛔ `list`: A PROMPT THAT ASKS FOR AN ARRAY HAS TO SAY SO HERE (CCODE-743). Reading from the first { to the last } cuts
  // the brackets off: one entry comes back as a bare object and two or more are not JSON at all. Opt-in, because everywhere
  // else an array around the object is the model's slip and the object inside it is what was asked for.
  if (list) {
    const a = cleaned.indexOf("["), z = cleaned.lastIndexOf("]");
    // a list with no closing bracket was cut off: it throws here, or its first entry would pass for the whole answer
    if (a !== -1 && (start === -1 || a < start)) return readJSON(cleaned.slice(a, z > a ? z + 1 : undefined));
  }
  if (start === -1 || end === -1) throw new Error("NO_JSON_FOUND");
  return readJSON(cleaned.slice(start, end + 1));
}
/** ⛔ CCODE-1159 (Aevi's P187, F440): A WHOLE TELLING WAS THROWN AWAY OVER ONE RAW LINE BREAK, and asked for again: ten to thirty seconds of the player's, twice in eleven turns. When that is what is wrong, and only then, the
 *  control characters that stand inside strings are written the way JSON wants them, and it is read once more. Anything else that can't be read is still an error. */
function readJSON(text) {
  try { return JSON.parse(text); } catch (err) {
    if (!/control character/i.test(err?.message || "")) throw err;
    const read = JSON.parse(escapeInside(text)); console.info("[reply] a raw line break stood inside a string; read it all the same"); return read;
  }
}
/** The control characters inside a JSON text's strings, escaped; everything outside them as it was. Pure. */
export function escapeInside(text) {
  let out = "", inside = false, esc = false;
  for (const ch of String(text)) {
    if (inside && !esc && ch < " ") { out += ch === "\n" ? "\\n" : ch === "\t" ? "\\t" : ch === "\r" ? "" : " "; continue; }
    if (esc) esc = false; else if (ch === "\\") esc = inside; else if (ch === '"') inside = !inside;
    out += ch;
  }
  return out;
}

/** PURE. How much room ONE more ask should get after a reply that was cut off; 0 when asking again would buy nothing.
 *  ⛔ THE CHECK COMPARED THE GAME'S OWN NUMBER AND COULD NEVER FIRE (CCODE-742): no task asks for the ceiling, and the door
 *  is what reaches it. A telling that stayed cut off was paid for five times, and a 900-token task's "second try" went out
 *  with less room than the door had already given it. Two ways there is nothing more to give: the reply is at the ceiling,
 *  or it already had twice what the game asked for — that IS the second ask, made by the door. */
export function roomToAskAgain(meta, ceiling = 16000) {
  if (meta?.stop_reason !== "max_tokens") return 0;
  const asked = Number(meta.asked) || 0, sent = Number(meta.max_tokens) || asked || 1024;
  if (asked && sent >= asked * 2) return 0;
  const room = Math.min(sent * 2, ceiling);
  return room > sent ? room : 0;
}

export async function callClaudeJSON(messages, opts = {}) {
  let meta = null;
  const hear = m => { meta = m; if (typeof opts.onMeta === "function") opts.onMeta(m); };   // a caller that listens still hears every call
  const raw = await callClaude(messages, { ...opts, onMeta: hear });
  const read = text => parseLooseJSON(text, { list: !!opts.list });
  try { return read(raw); }
  catch (err) {
    // ⛔ CUT OFF IS NOT MALFORMED. A reply that stopped at its allowance has no closing brace to find, so it failed
    // here as "NO_JSON_FOUND" and every caller threw the whole answer away ("The weave slipped", twice in a row,
    // 2026-12-12). Asked again ONCE with twice the room; a second cut-off is reported as what it is.
    if (meta?.stop_reason !== "max_tokens") throw err;
    // ⛑ Only when there IS more room to give: otherwise a second ask is the same ask, paid for twice.
    const room = roomToAskAgain(meta);
    if (!room) throw new Error("REPLY_CUT_OFF");
    console.warn(`[callClaudeJSON] task=${opts.task || "_default"} was cut off — asking once more with ${room} tokens`);
    meta = null;
    const raw2 = await callClaude(messages, { ...opts, maxTokens: room, exact: true, onMeta: hear });   // CCODE-928: the room is in the new count already
    try { return read(raw2); }
    catch (err2) { throw (meta?.stop_reason === "max_tokens" ? new Error("REPLY_CUT_OFF") : err2); }
  }
}
