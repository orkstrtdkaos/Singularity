// codex.js — the character's knowledge graph: what they have LEARNED, cataloged
// as linked topics (mysteries, factions, lore, events, people, places) with
// accumulating facts. Same architecture instinct as Tether's knowledge graph:
// typed nodes + links, written only through clamped ops, surfaced contextually.
// The GM records durable knowledge via codexUpdates; each turn the codex feeds
// back the topics RELEVANT to where the character is and what they're pursuing.

import { slugify } from "./quests.js";
import { normName, namesMatch, smartClamp, givenName } from "./namematch.js"; // SNG-152 · CCODE-400: a mystery named after somebody
import { claimsBehind, asTheirWord } from "./claims.js"; // CCODE-779: a line that only repeats what somebody claimed
export { namesMatch }; // back-compat: callers/tests import namesMatch from codex.js

const KINDS = ["mystery", "faction", "lore", "event", "person", "place"];
// SNG-019: a PRIMARY node (anchored to a known entity via entityId) holds more facts —
// a major NPC warrants 20+; ordinary topics keep the original cap.
const CAPS = { factsPerTopic: 12, factsPerPrimary: 24, linksPerTopic: 8, aliasesPerTopic: 8,
  // DESIGN_codex_admission §3 (supersedes SPEC_codex §3a): the FIRST summary at 8 facts, rederived every 4
  // after, so a topic is a paragraph long before it is a wall. `keepFacts` is how many stay in `facts` as live
  // evidence after a summary; the rest retire to `archive` so the topic drops under its ceiling and accepts again.
  summariseAt: 8, summariseEvery: 4, keepFacts: 8, archivePerTopic: 48, summaryChars: 700,
  // ⛔ CCODE-484 (ERIK, 2026-09-24) — `topics: 60` IS GONE. It was a HARD REFUSAL: at sixty subjects the codex
  // stopped admitting new ones and glued the next fact onto whatever lore topic was most recent. Erik: "i don't
  // want to arbitrarily cap it at 60. we were working on a way to summarize the learned facts as they pile up."
  // Both open design notes had left it as a question (SPEC_codex_summaries §4.4, DESIGN_codex_admission §3) and
  // this is the answer: the number stays, as the point where CONDENSING BEGINS rather than where learning stops.
  // ⛑ SO A LEARNED SUBJECT IS NEVER REFUSED, AND THE PRESSURE RAMPS: for every `pressureStep` subjects past
  // `summariseFrom`, the first summary comes one fact sooner and the pass takes four more topics. The bar floors
  // at `summariseFloor` (below four facts there is nothing to condense) and one pass tops out at `maxPerPass`,
  // which bounds a single model call rather than the codex.
  summariseFrom: 60, pressureStep: 20, summariseFloor: 4, basePerPass: 8, maxPerPass: 24 };

/** ⛔ THE FIELDS A TOPIC IS READ FOR WITHOUT A GUARD. `absorb` iterates `facts` and `links` and pushes onto both,
 *  so a topic missing either is a crash waiting for a merge — that is Erik's `s.links is not iterable`. `aliases`
 *  was already backfilled here before this fix and stays.
 *  ⚠️ `archive` IS DELIBERATELY ABSENT. It is optional by design and read guarded everywhere (`s.archive?.length`,
 *  `p.archive || []`), so defaulting it fixes nothing — and smoke 153 caught what it broke instead: `undo` restores
 *  an absorbed topic CONTENT-EXACT, and stamping `archive: []` on every topic changed what came back. ⛑ A
 *  defensive default is a WRITE, and a write nobody needed still turns up in someone's undo. */
const TOPIC_ARRAYS = ["facts", "links", "aliases"];

export function ensureCodex(character) {
  if (!character.codex) character.codex = { schemaVersion: 1, topics: {} };
  // ⛔ ERIK 2026-09-07, ON THE LOAD PATH: `TypeError: s.links is not iterable` in `absorb`, which meant Silas
  // could not be OPENED. ⚠️ This loop already backfilled `aliases` and only `aliases` — the drift was known and
  // repaired one field deep, so the next field to go missing took the whole character down with it.
  // ⚑ NORMALISE THE WHOLE SHAPE, and do it by the LIST rather than one `if` per field, so adding an array field
  // to a topic cannot reintroduce this. A non-array value is replaced rather than trusted: `links: null` and
  // `links: "a,b"` both fail `for…of` the same way a missing one does.
  for (const t of Object.values(character.codex.topics)) {
    if (!t || typeof t !== "object") continue;
    for (const k of TOPIC_ARRAYS) if (!Array.isArray(t[k])) t[k] = [];
  }
  return character;
}

// ---------- SNG-019: entity resolution — facts collect under primary nodes ----------
// (normName + namesMatch live in namematch.js so quests/inventory share them.)

/** Resolve an incoming codexUpdate to an existing topic (or a canonical anchor).
 *  Order: explicit entityId → known-entity name anchor (ctx.entities) → label/alias scan.
 *  ctx.entities: { people: {id: name}, places: {id: name} } — known NPC/location ids. */
export function resolveTopic(character, u, ctx = {}) {
  const topics = character.codex.topics;
  const raw = String(u.label || u.topic || "").slice(0, 60);
  let entityId = u.entityId ? slugify(u.entityId) : null;

  // ⛔ CCODE-400 (Erik: "why Loki's save still has 'Halvex' as a mystery person, 'Halvex Coil' as the legend and orchestrator") —
  // A MYSTERY WHOSE LABEL IS SOMEBODY'S NAME IS ABOUT THAT SOMEBODY. ⚑ The chain, measured on his save: the guard below excluded
  // `mystery` from the entity lookup, so the topic got no `entityId`; `kindFromEntity` needs one and could never correct the kind;
  // and `compatibleKinds` then made the wrong kind — as the note on it says — a PERMANENT barrier to tidying. One man, two cards,
  // and clicking his name opened a mystery. ⚠️ `namesMatch` was always capable of it: "Halvex" ↔ "Halvex Coil" is true.
  //
  // ⚠️ A MYSTERY TAKES THE STRICT MATCH, NOT `namesMatch`. A mystery's label is usually a PHRASE, and `namesMatch` accepts whole-word
  // containment: "The Long Bough" would have bound itself to "Vessin of the Long Bough" — a mystery about a place filed under a
  // person. So a mystery anchors only where its label IS the person's name or their given name.
  if (!entityId && raw && u.kind === "mystery") {
    const want = normName(raw);
    // ⛑ AND IT PREFERS THE MAN THEY MET. The people pool holds the content record AND the registry one — `halvex_coil` the legend and
    // `churn-revel-orchestrator` the man — so taking the first match anchors the new page to the legend and reopens the very split
    // this closes. The registry is the record with the meetings on it. (My own gate caught this taking `halvex-coil`.)
    const named = want ? Object.entries(ctx.entities?.people || {}).filter(([, name]) => normName(name) === want || givenName(name) === want) : [];
    const pick = named.find(([id]) => character?.npcRegistry?.[id]) || named[0];
    if (pick) entityId = slugify(pick[0]);
  }
  // anchor a person/place label to a KNOWN entity id when the GM didn't pass one
  if (!entityId && raw && (!u.kind || u.kind === "person" || u.kind === "place")) {
    const pools = u.kind === "person" ? ["people"] : u.kind === "place" ? ["places"] : ["people", "places"];
    for (const pool of pools) {
      for (const [id, name] of Object.entries(ctx.entities?.[pool] || {})) {
        if (namesMatch(raw, name) || namesMatch(raw, id.replace(/-/g, " "))) { entityId = slugify(id); break; }
      }
      if (entityId) break;
    }
  }

  // 1) entityId beats everything: an existing node anchored to this entity
  if (entityId) {
    const hit = Object.values(topics).find(t => t.entityId === entityId) || topics[entityId];
    if (hit) return { topic: hit, entityId };
  }
  // 2) exact slug of the incoming topic
  const id = slugify(u.topic || u.label || "");
  if (id && topics[id]) return { topic: topics[id], entityId };
  // 3) label/alias scan (same-kind preferred; lore accepts any)
  if (raw) {
    const hit = Object.values(topics).find(t =>
      (namesMatch(t.label, raw) || (t.aliases || []).some(a => namesMatch(a, raw))) &&
      (!u.kind || t.kind === u.kind || t.kind === "lore" || u.kind === "lore"));
    if (hit) return { topic: hit, entityId };
  }
  return { topic: null, entityId };
}

/** ⛔ NOTHING OFF THE FLOOR. A topic over its cap retires its OLDEST facts to the archive — exactly as a summary
 *  does — never slices them away. Measured 2026-09-06: an absorb of 10 facts into a topic at 33 cut 43 to 24. */
function retireOverCap(t) {
  const cap = t.entityId ? CAPS.factsPerPrimary : CAPS.factsPerTopic;
  if (!Array.isArray(t.facts) || t.facts.length <= cap) return;
  t.archive = [...(t.archive || []), ...t.facts.slice(0, t.facts.length - cap)].slice(-CAPS.archivePerTopic);
  t.facts = t.facts.slice(-cap);
}

/** PURE. CCODE-754 (F66) — AN ID IS NOT A NAME. A topic id is hyphenated and the content's is underscored, so `places["the-unblinking-stone"]`
 *  found nothing beside `places["the_unblinking_stone"]` and the page was labelled with its own slug. One lookup, either spelling. */
function entityName(entities, id) {
  for (const pool of ["people", "places"]) {
    const p = entities?.[pool];
    if (!p) continue;
    if (p[id]) return p[id];
    const hit = Object.keys(p).find(k => slugify(k) === id);
    if (hit && p[hit] !== hit) return p[hit];
  }
  return null;
}
const SMALL = new Set(["of", "the", "a", "an", "in", "at", "on", "and", "to", "for", "from", "by"]);
const ID_SHAPED = /^[a-z0-9]+(?:[-_][a-z0-9]+)+$/;
/** PURE. An id said as a name: "the-unblinking-stone" → "The Unblinking Stone". Anything already a name comes back as it was. */
export function spokenLabel(raw) {
  const s = String(raw || "").trim();
  if (!ID_SHAPED.test(s)) return s;
  return s.split(/[-_]+/).map((w, i) => (i && SMALL.has(w)) ? w : w[0].toUpperCase() + w.slice(1)).join(" ");
}

/** CCODE-754 (F65) — A NAME BELONGS TO ONE ENTRY. An update that arrives anchored to a person carries whatever subject the GM was writing
 *  about, and that subject was kept as another name for the person: Dren Marr, "also called The Missing Page". ⚑ 22 of these across the
 *  live saves. The entry whose LABEL it is keeps it and everyone else gives it up. ⚠️ While play is going on only a pair that could never be
 *  one thing is touched (`compatibleKinds`); two entries that might be the same wait for the load-time merge, which reads these very names. */
function returnBorrowedNames(codex, { all = false } = {}) {
  const topics = Object.values(codex?.topics || {}), owner = new Map();
  for (const t of topics) { const n = normName(t?.label); if (n && !owner.has(n)) owner.set(n, t); }
  for (const t of topics) {
    if (!Array.isArray(t?.aliases) || !t.aliases.length) continue;
    const keep = t.aliases.filter(a => { const o = owner.get(normName(a)); return !o || o === t || !(all || !compatibleKinds(o, t)); });
    if (keep.length !== t.aliases.length) t.aliases = keep;
  }
}

/** PURE. CCODE-754 (F67) — a fact is stored as "[d2] text", the shape every reader expects; a person reads "Day 2". `day` is null where it would
 *  say nothing: an unknown day, or the day 0 that marks what the whole world knows. */
export function factParts(f) {
  const m = /^\[d(\d+|\?)\]\s*(?:\[d(?:\d+|\?)\]\s*)*/.exec(String(f ?? ""));   // the GM has written the day itself, so some were stored with it twice (F67)
  const day = m && Number(m[1]) > 0 ? Number(m[1]) : null, all = m ? String(f).slice(m[0].length) : String(f ?? ""), text = all.replace(/^\[while away\]\s*/i, "");
  return { day, text, ...(text !== all ? { away: true } : {}) };   // F211: the world's own tag for what went on elsewhere, which stood on Carol's page as "[while away]"
}
/** PURE. F211 (Aevi) — the lines of a page without those that only start a longer one over: "Bonesetter" under "Bonesetter of the fishers' quarter". Shown so; the record keeps both. */
export function fullerFacts(facts) {
  const list = Array.isArray(facts) ? facts : [], plain = list.map(f => factParts(f).text.toLowerCase().replace(/[.\s]+$/, ""));
  return list.filter((_, i) => !plain[i] || plain[i].split(/\s+/).length > 6 || !plain.some((o, j) => j !== i && o.startsWith(plain[i]) && /^(?:,| (?:of|at|in|on|for|from|by|with|who|whose|to)\b)/.test(o.slice(plain[i].length))));
}

/** Record what the GM called this entity, so future phrasings resolve here too. */
function recordAlias(t, raw) {
  if (!raw) return;
  harvestTitle(t, raw);   // before the identity check — a label that IS the label can still carry a title
  if (normName(raw) === normName(t.label)) return;
  if (!(t.aliases || []).some(a => normName(a) === normName(raw))) {
    t.aliases = [...(t.aliases || []), String(raw).slice(0, 60)].slice(-CAPS.aliasesPerTopic);
  }
}

/** DESIGN_codex_admission §4 — A TITLE IN A LABEL IS AN ALIAS. "Dara Holt, the Ditch-Mother" is one person
 *  who will be called "the Ditch-Mother" next scene; without this the second phrasing mints a second topic. */
const TITLE_IN_LABEL = /^(.{2,}?),\s*((?:the|of)\s.{3,})$/i;
function harvestTitle(t, raw) {
  const m = TITLE_IN_LABEL.exec(String(raw || "").trim());
  if (!m) return;
  for (const part of [m[1], m[2]]) {
    const a = part.trim();
    if (!a || normName(a) === normName(t.label) || (t.aliases || []).some(x => normName(x) === normName(a))) continue;
    t.aliases = [...(t.aliases || []), a.slice(0, 60)].slice(-CAPS.aliasesPerTopic);
  }
}

/** ⛔ THE ADMISSION TEST (DESIGN_codex_admission §2). Asked of every topic that resolved to NOTHING existing,
 *  BEFORE it is minted. It answers with the topic the fact belongs to instead — or null to let the mint proceed.
 *  Refuses when: the label starts with an existing topic's label (edge-district-* under Edge District), or the
 *  label reads like a sentence about a beat ("The Seam in the Returned Animal" is a fact about the rabbit).
 *  ⚠️ A refusal is never a drop: the caller files the fact on what this returns, and the refused label becomes
 *  an alias there so the next phrasing resolves too.
 *  ⛔ AND IT NO LONGER REFUSES FOR FULLNESS (CCODE-484). Both remaining rules are about WHAT THE LABEL IS — a
 *  facet, or a sentence — which is the level a codex should be judged at. "The codex already holds sixty
 *  things" was never a fact about the new subject. */
const BEAT_JOINERS = /\b(in|with|at|from|after|before|who|that|which|when|where|under|behind)\b/i;
export function readsLikeBeat(label) {
  const words = String(label || "").trim().split(/\s+/).filter(Boolean);
  return words.length >= 5 || (words.length >= 4 && BEAT_JOINERS.test(label));
}
/** CCODE-1146 (Aevi's Q67, B): a long label that is somebody's or somewhere's NAME. "The Undercroft of Counted Lamps" was five words, so it was filed as a fact about the person told beside it; so was "Maren Ossitide,
 *  Who Buried the Drowned Year", on a raven's page. Asked only of an entry that says it is a person, a place or a faction, with every word of weight a capital. Pure. */
export const readsLikeName = (label, kind) => ["person", "place", "faction"].includes(kind) && String(label || "").trim().split(/\s+/).every(w => /^["'“‘(]?\p{Lu}/u.test(w) || /^(?:of|the|a|an|and|in|at|on|to|under|below|beneath|by|for|from|with|who|de|von)$/i.test(w)) && !/['’]s\b/.test(String(label));
function admitTopic(character, u, raw, ctx = {}) {
  const topics = character.codex.topics;
  const n = normName(raw);
  // 1 · a label that STARTS with an existing topic's label is a facet of it, not a new subject
  const parent = Object.values(topics).find(t => t && t.label && normName(t.label).length >= 5 && n !== normName(t.label)
    && n.startsWith(normName(t.label) + " "));
  if (parent) return { topic: parent, why: "prefix" };
  // 2 · a label that reads like a beat is a FACT — filed where it happened, or on who it names
  // ⛔ CCODE-484 — AND THAT IS THE WHOLE TEST NOW. The third rule used to be "the codex is full", and what it
  // did was glue the next new subject onto whatever lore topic had been touched most recently. ⚠️ I MET IT AS A
  // DEFECT BEFORE ERIK RULED ON IT: seeding seven powers onto Silas's save, which stood at 59 of 60, listed ONE
  // and folded six onto "Silas — The Two Holds". The Whistling Woman is a person whether or not you already
  // know sixty things, and the fullness of the codex is not a fact about her.
  if (readsLikeBeat(raw) && !readsLikeName(raw, u.kind)) {
    for (const l of (Array.isArray(u.links) ? u.links : [])) {
      const lid = slugify(String(l));
      if (lid && topics[lid]) return { topic: topics[lid], why: "beat" };
    }
    const placeId = ctx.locationId ? slugify(ctx.locationId) : null;
    if (placeId && topics[placeId]) return { topic: topics[placeId], why: "beat" };
    if (placeId) return { mint: { id: placeId, label: ctx.entities?.places?.[placeId] || placeId, kind: "place", entityId: placeId }, why: "beat" };
  }
  return null;
}

/** ⛔ CCODE-483 — A REFERENCE TOPIC, SEEDED BY THE ENGINE FROM AUTHORED CONTENT. This is a SECOND writer of
 *  `codex.topics` and that is deliberate, narrow, and worth explaining: `applyCodexUpdates` exists to admit
 *  the GM's output, and its admission policy (DESIGN_codex_admission) is a filter against noise — a prefix
 *  fold and a beat fold. Those are exactly right for a model's suggestions and exactly wrong for the world's
 *  own furniture, which is known-good, authored, and the thing Erik asked the codex to LIST: "your codex will
 *  list the powers of the region you start in or are from."
 *  ⛑ THE SIXTY-TOPIC STOP THAT ORIGINALLY MADE THIS NECESSARY IS GONE (CCODE-484) — but this door stays, and
 *  earns its keep on the other two grounds: it never overwrites what play has already recorded, and it takes
 *  one authored line rather than a stream.
 *  ⚠️ SO IT IS KEPT AS NARROW AS IT CAN BE: it mints with the canonical shape, it REFUSES to touch a topic
 *  that already exists (so play's own record of a power always wins), it stamps `reference` so the discovery
 *  cap ignores it, and it takes ONE authored fact rather than a stream. Everything else about a topic — the
 *  merges, the summaries, the re-keying — goes on working through the doors that own it. */
export function seedReferenceTopic(character, { id, label, kind = "faction", fact = null, links = [], day = null } = {}) {
  ensureCodex(character);
  const topics = character.codex.topics;
  const tid = slugify(id || "");
  if (!tid || !label) return null;
  if (topics[tid]) return null;                      // play already knows it — never overwrite what happened
  const t = topics[tid] = {
    id: tid,
    label: String(label).slice(0, 60),               // ⚠️ 60, like `applyCodexUpdates` — not an 80 I invented
    kind: KINDS.includes(kind) ? kind : "lore",      // ⚠️ validated, or the UI filters by a kind it does not have
    facts: [], links: [], aliases: [],
    createdDay: day ?? null,
    // ⛔ `updatedDay` IS LEFT UNSET ON PURPOSE. It drives `codexForGM`'s recency lean, and a reference topic
    // was NOT learned today — seven of them stamped with the day of a reconcile would take seven of the GM's
    // eight slots away from the story the character is actually in. They reach the prompt the honest way:
    // because the player is standing on their ground (+3 on a link) or asked about them (+4).
    reference: true,
  };
  // ⛔ A FACT IS A STRING, `[d<day>] text`, CLAMPED AT 300 — the shape every reader already expects.
  // ⚠️ I FIRST WROTE `{ text, day }`, AN OBJECT, AND MEASURED IT WITH A DRIVER THAT PRINTED `facts[0].text`
  // BACK. It agreed with itself and nothing threw. `searchCodex` calls `f.toLowerCase()` and would have
  // thrown on the first search; `codexForGM` joins them, so the GM would have read "[object Object]"; the
  // merge path slices past a "]" that was not there. Seven topics written, zero readable.
  if (fact) t.facts.push(`[d${day ?? "?"}] ${smartClamp(String(fact), 300)}`);
  for (const l of (Array.isArray(links) ? links : []).slice(0, 4)) {   // 4, like the door above
    const lid = slugify(l);
    if (lid && !t.links.includes(lid)) t.links.push(lid);
  }
  return t;
}

/** ⛔ THE TOPIC ID FOLLOWS THE ENTITY, ALWAYS (SPEC_codex §3b). A topic born from a label and anchored LATER
 *  kept the label's id — five on Silas's save: a player looking up Mara finds *the Edge District Ledger*.
 *  ⚑ Re-keys `t` to its entityId when that id is free: the old id becomes an alias (so old links and old
 *  phrasings still resolve), and every other topic's links are rewritten. A rename, not a merge — lossless,
 *  so it records no undo. ⚠️ Idempotent: id === entityId does nothing, which is what lets the standing tidy
 *  call it every load. Returns the new id, or null when nothing moved. */
export function rekeyToEntity(topics, t, entities = null) {
  if (!t || !t.entityId || t.id === t.entityId) return null;
  const to = t.entityId;
  if (topics[to] && topics[to] !== t) return null;          // occupied — the merger's job, not a rename's
  const from = t.id;
  delete topics[from];
  t.id = to;
  topics[to] = t;
  // ⚠️ THE LABEL FOLLOWS TOO, when the entity has a canonical name — "the Edge District Ledger" is what the
  // first fact was called, not who the topic is about. ⛔ AND IT CHANGES FIRST: `recordAlias` refuses a name
  // equal to the CURRENT label, so recording the old name before the label moved skipped it silently and
  // "the Edge District Ledger" stopped resolving to anything. Measured, then fixed.
  const oldLabel = t.label;
  const canonical = entities?.people?.[to] || entities?.places?.[to] || null;
  if (canonical && normName(canonical) !== normName(t.label)) t.label = String(canonical).slice(0, 60);
  recordAlias(t, oldLabel);                                  // what it used to be called still resolves here
  recordAlias(t, from.replace(/-/g, " "));                   // and so does the old id, spoken as words
  // ⛑ an alias equal to the NEW label is no longer an alias — drop it rather than carry "Mara Wells" twice
  t.aliases = (t.aliases || []).filter(a => normName(a) !== normName(t.label));
  for (const o of Object.values(topics)) {
    if (!Array.isArray(o.links)) continue;
    o.links = o.links.map(l => (l === from ? to : l)).filter((l, k, arr) => l !== o.id && arr.indexOf(l) === k);
  }
  return to;
}

/** ⚠️ 3d — A KNOWN ENTITY'S NATURE IS AUTHORITATIVE OVER WHAT THE GM FIRST CALLED IT. `millbrook` was
 *  `kind: event`, and because `compatibleKinds` gates merging, a wrong kind is a PERMANENT barrier to
 *  tidying rather than a cosmetic one. A topic anchored to a known place is a place; to a known person, a
 *  person. Returns true when the kind moved. */
export function kindFromEntity(t, entities = null) {
  if (!t || !t.entityId || !entities) return false;
  const want = entities.places?.[t.entityId] ? "place" : entities.people?.[t.entityId] ? "person" : null;
  if (!want || t.kind === want) return false;
  t.kind = want;
  return true;
}

/** ⚠️ 3c — ALIASES ARE THE MERGE KEY, AND NOTHING FED THEM. `revealName` already writes the old name into the
 *  NPC record's `aliases`; three authored figures carry them; the codex read none of it. Seeds a topic's
 *  aliases from its entity's, so "the water-keeper" resolves to Mara Wells once her record says so. */
export function seedAliasesFromEntity(t, entities = null) {
  if (!t || !t.entityId) return 0;
  const list = entities?.aliases?.[t.entityId];
  if (!Array.isArray(list)) return 0;
  const n = (t.aliases || []).length;
  for (const a of list) if (a) recordAlias(t, String(a).replace(/[_-]/g, " "));
  return (t.aliases || []).length - n;
}

/** R49 — does this update attach to a story that already exists? A link to a quest the character holds or
 *  an arc the world has is a story; a bare kebab id the GM coined is not. */
function linksToStory(u, ctx = {}) {
  const links = (Array.isArray(u.links) ? u.links : []).map(l => slugify(String(l)));
  const q = ctx.questIds instanceof Set ? ctx.questIds : new Set(ctx.questIds || []);
  const a = ctx.arcIds instanceof Set ? ctx.arcIds : new Set(ctx.arcIds || []);
  return links.some(l => q.has(l) || a.has(l));
}

export function applyCodexUpdates(character, updates = [], ctx = {}) {
  ensureCodex(character);
  const topics = character.codex.topics;
  const touched = [];
  const extra = [];                       // R49: facts re-filed under a place, applied once after the loop
  for (let u of [...(updates || []).slice(0, 4)]) {   // `let`: a refused beat folds its label into its fact
    const raw = spokenLabel(u.label || u.topic).slice(0, 60);
    // SNG-019: resolve against existing nodes (entityId → known-entity anchor → alias)
    const res = resolveTopic(character, u, ctx);
    let t = res.topic;
    const adm = (!t && !res.entityId) ? admitTopic(character, u, raw, ctx) : null;   // DESIGN_codex_admission §2
    if (t) {
      recordAlias(t, raw);
      if (res.entityId && !t.entityId) {
        // ⛔ THE LATE ANCHOR IS WHERE EVERY MISFILE CAME FROM. Stamping the entityId and keeping the label's
        // id is how `the-edge-district-ledger` ended up anchored to `mara-wells` — so the id follows too.
        t.entityId = res.entityId;
        rekeyToEntity(topics, t, ctx.entities);
        kindFromEntity(t, ctx.entities);
        seedAliasesFromEntity(t, ctx.entities);
      }
    } else if (adm) {
      // ⛔ DESIGN_codex_admission §2 — REFUSED AS A TOPIC, KEPT AS A FACT. The label goes on as an alias so the
      // GM's next phrasing resolves here; the fact is written below as if the topic had always been this one.
      if (adm.mint) {
        t = topics[adm.mint.id] = { ...adm.mint, facts: [], links: [], aliases: [], createdDay: ctx.day ?? null };
        kindFromEntity(t, ctx.entities);
        seedAliasesFromEntity(t, ctx.entities);
      } else t = adm.topic;
      if (adm.why === "prefix") recordAlias(t, raw);
      // a beat's label is the first clause of the fact — the subject is the topic, so the label is not lost either
      if (adm.why !== "prefix" && u.fact && raw && !String(u.fact).toLowerCase().includes(raw.toLowerCase())) u = { ...u, fact: `${raw} — ${u.fact}` };
      if (adm.why !== "prefix" && !u.fact && raw) u = { ...u, fact: raw };
      const q = character.codex.refused || (character.codex.refused = []);
      q.push({ label: raw, to: t.id, why: adm.why, day: ctx.day ?? null });
      character.codex.refused = q.slice(-12);
    } else {
      // ⛔ R49 — A MYSTERY MAY NOT BE MINTED WITHOUT A STORY BEHIND IT. A bare one — anchored to nothing,
      // linked to no known quest or arc — is a promise the codex cannot keep. The FACT is filed under the
      // place it happened (Erik's own ruling for the seven edge-district hooks), and the STORY is requested.
      if (u.kind === "mystery" && !res.entityId && !linksToStory(u, ctx)) {
        const placeId = ctx.locationId ? slugify(ctx.locationId) : null;
        // ⚠️ THE FACT IS NEVER DROPPED. With a place, it is filed there; with none, it is minted as LORE — a fact
        // without a story is lore, not a mystery — and the story is requested either way.
        if (!placeId && u.fact) extra.push({ ...u, kind: "lore" });
        if (placeId && u.fact) extra.push({ topic: placeId, label: ctx.entities?.places?.[placeId] || placeId, kind: "place", entityId: placeId,
          fact: `${raw ? raw + " — " : ""}${u.fact}`, links: u.links });
        const q = character.codex.deferredMysteries || (character.codex.deferredMysteries = []);
        q.push({ label: raw, hint: smartClamp(String(u.fact || raw), 240), filedUnder: placeId, day: ctx.day ?? null });
        character.codex.deferredMysteries = q.slice(-6);
        continue;
      }
      const id = res.entityId || slugify(u.topic || u.label || "");
      if (!id) continue;
      const canonical = res.entityId
        ? (entityName(ctx.entities, res.entityId) || raw)
        : raw;
      t = topics[id] = {
        id,
        label: String(canonical || raw).slice(0, 60),
        kind: KINDS.includes(u.kind) ? u.kind : "lore",
        facts: [],
        links: [],
        aliases: [],
        createdDay: ctx.day ?? null
      };
      if (res.entityId) {
        t.entityId = res.entityId;
        kindFromEntity(t, ctx.entities);
        seedAliasesFromEntity(t, ctx.entities);
      }
      recordAlias(t, raw);
    }
    if (u.fact) {
      const fact = `[d${ctx.day ?? "?"}] ${smartClamp(String(u.fact).replace(/^(?:\[d(?:\d+|\?)\]\s*)+/, ""), 300)}`; // SNG-152: the reported mid-word cut ("…specification and understo")
      const isDup = t.facts.some(f => f.slice(f.indexOf("]") + 2) === fact.slice(fact.indexOf("]") + 2));
      if (!isDup) { t.facts = [...t.facts, fact]; retireOverCap(t); }   // the wall keeps its foundation in the archive
    }
    for (const link of (Array.isArray(u.links) ? u.links : []).slice(0, 4)) {
      const lid = slugify(link);
      if (lid && lid !== t.id && !t.links.includes(lid)) t.links = [...t.links, lid].slice(-CAPS.linksPerTopic);
    }
    t.updatedDay = ctx.day ?? t.updatedDay ?? null;
    touched.push(t.label);
  }
  // ⚑ the re-filed facts land on their place — one pass, never a mystery, never recursive
  if (extra.length && !ctx._r49) applyCodexUpdates(character, extra, { ...ctx, _r49: true });
  returnBorrowedNames(character.codex);
  return touched;
}

/** Absorb topic s into primary p: facts concatenate (deduped, re-sorted chronological),
 *  links + aliases union, inbound links elsewhere rewire to p, s is deleted. */
const UNDO_CAP = 10; // SNG-153: bounded merge history — measured ~1.2KB/receipt on a real 58-topic codex

/** SNG-153. Record enough to UNDO one absorb exactly, then bound the log.
 *  Absorb is lossy in four ways (fact-cap truncation, link-cap truncation, a discarded entityId
 *  when the target already has one, and the source record deleted with its link topology
 *  rewritten), so "just re-split them" cannot restore the original. Snapshotting BOTH sides of the
 *  mutation is the only exact reversal — and at ~2KB a merge, capped at 10, it costs ~0.6% of a
 *  character. That is the "reversible only if it's free" bar met with a measurement, not a hope. */
function recordUndo(character, p, s, relinked) {
  const cx = character?.codex;
  if (!cx) return;
  const log = cx.mergeUndo || (cx.mergeUndo = []);
  // ⛑ The archive can run to 48 facts, so it is copied only when the merge could not be read back out of it: something in it
  // is also in what is arriving, or the two together go over the cap and the oldest fall off the end.
  const bare = f => String(f).slice(String(f).indexOf("]") + 2);
  const arriving = new Set([...(p.facts || []), ...(s.facts || []), ...(s.archive || [])].map(bare));
  const keepArchive = (p.archive || []).length && ((p.archive || []).some(f => arriving.has(bare(f))) || p.archive.length + arriving.size > CAPS.archivePerTopic);
  log.push({
    at: new Date().toISOString(),
    source: JSON.parse(JSON.stringify(s)),
    targetId: p.id,
    targetBefore: { facts: [...(p.facts || [])], links: [...(p.links || [])], aliases: [...(p.aliases || [])], entityId: p.entityId ?? null,
      summary: p.summary ?? null, summarisedAt: p.summarisedAt ?? null, createdDay: p.createdDay, updatedDay: p.updatedDay,
      ...(keepArchive ? { archive: [...p.archive] } : {}) },
    relinked,
    // a topic that linked to BOTH keeps only one link after the merge; without this, undo gave back the wrong one alone
    relinkedBoth: relinked.filter(id => (cx.topics[id]?.links || []).includes(p.id))
  });
  if (log.length > UNDO_CAP) cx.mergeUndo = log.slice(-UNDO_CAP);
}

/** SNG-153. Undo the most recent merge (or a specific one by index). Restores the absorbed topic
 *  verbatim, takes what it brought back out of the target, and puts the rewritten links back. Returns
 *  { restored, into } or null when there is nothing to undo.
 *
 *  ⛔ CCODE-743 — IT TAKES OUT WHAT THE MERGE BROUGHT, AND NOTHING ELSE. It used to set the target back to how it stood
 *  before the merge, so everything learned since went with it: measured on the live saves, six characters held a receipt
 *  whose undo would have wiped between one and eight facts. Undone in the same breath it is still content-exact.
 *  ⛔ AND IT IS AN ANSWER. Putting an entry back says the two are not the same, so it is written down where "Not the same"
 *  writes it. Otherwise the next automatic pass reads the same pair, gets the same "same", and merges them again. */
export function undoLastMerge(character, index = -1) {
  ensureCodex(character);
  const log = character.codex.mergeUndo || [];
  if (!log.length) return null;
  const i = index < 0 ? log.length + index : index;
  const rec = log[i];
  if (!rec) return null;
  const topics = character.codex.topics;
  const p = topics[rec.targetId], before = rec.targetBefore, src = rec.source;
  const bare = f => String(f).slice(String(f).indexOf("]") + 2);
  const relearned = topics[src.id];   // the same entry can have been learned afresh since; what it holds stays
  const restored = topics[src.id] = JSON.parse(JSON.stringify(src));
  if (relearned) {
    const known = new Set([...(src.facts || []), ...(src.archive || [])].map(bare));
    restored.facts = [...(restored.facts || []), ...(relearned.facts || []).filter(f => !known.has(bare(f)))];
    retireOverCap(restored);
  }
  const had = new Set((before.facts || []).map(bare));
  const brought = new Set([...(src.facts || []), ...(src.archive || [])].map(bare).filter(f => !had.has(f)));
  const names = new Set([src.label, ...(src.aliases || [])].map(normName));
  const links = new Set((src.links || []).filter(l => !(before.links || []).includes(l)));
  if (p) {
    const since = (p.facts || []).filter(f => !had.has(bare(f)) && !brought.has(bare(f)));
    p.facts = [...before.facts, ...since];
    if (p.archive) {
      const old = before.archive || [], kept = new Set(old.map(bare));
      p.archive = [...old, ...p.archive.filter(f => !kept.has(bare(f)) && !brought.has(bare(f)) && !had.has(bare(f)))].slice(-CAPS.archivePerTopic);
      if (!p.archive.length) delete p.archive;
    }
    p.links = [...before.links, ...(p.links || []).filter(l => !before.links.includes(l) && !links.has(l) && l !== src.id)].slice(-CAPS.linksPerTopic);
    const kept = new Set(before.aliases.map(normName));
    p.aliases = [...before.aliases, ...(p.aliases || []).filter(a => !kept.has(normName(a)) && !names.has(normName(a)))].slice(-CAPS.aliasesPerTopic);
    if (before.entityId != null) p.entityId = before.entityId;
    else if (p.entityId === src.entityId) delete p.entityId;   // an anchor the merge brought goes back; one found since stays
    retireOverCap(p);   // after the anchor, which sets the cap
    if ("summary" in before) {   // receipts written before this kept neither the days nor the reading
      const dayOf = f => Number((/^\[d(\d+)\]/.exec(f) || [])[1] || 0);
      const updated = since.length ? Math.max(before.updatedDay ?? 0, ...since.map(dayOf)) : before.updatedDay;
      for (const [k, v] of [["createdDay", before.createdDay], ["updatedDay", updated]]) { if (v === undefined) delete p[k]; else p[k] = v; }
    }
    // a reading written since the merge speaks for both of them: the old one comes back, and is due again if there is more to read
    if ("summary" in before) {
      const same = (p.summary ?? null) === before.summary && !since.length;
      if (before.summary == null) delete p.summary; else p.summary = before.summary;
      if (same && before.summarisedAt != null) p.summarisedAt = before.summarisedAt;
      else if (before.summary == null) delete p.summarisedAt;
      else p.summarisedAt = 0;
    } else if (p.summary) p.summarisedAt = 0;
  }
  const both = new Set(rec.relinkedBoth || []);
  for (const id of rec.relinked || []) {
    const t = topics[id];
    if (t) t.links = (t.links || []).flatMap(l => (l !== rec.targetId ? [l] : both.has(id) ? [l, src.id] : [src.id]));
  }
  // ⛑ A LATER RECEIPT REMEMBERS THE TARGET AS IT STOOD WITH THIS MERGE IN IT, so undoing that one next would bring these facts
  // back a second time. Silas and Loki both hold two receipts on one entry.
  for (let k = i + 1; k < log.length; k++) {
    for (const o of [log[k].targetId === rec.targetId ? log[k].targetBefore : null, log[k].source?.id === rec.targetId ? log[k].source : null]) {
      if (!o) continue;
      o.facts = (o.facts || []).filter(f => !brought.has(bare(f)));
      o.links = (o.links || []).filter(l => !links.has(l));
      o.aliases = (o.aliases || []).filter(a => !names.has(normName(a)) || (before.aliases || []).some(x => normName(x) === normName(a)));
    }
  }
  markNotSame(character, src.id, rec.targetId);
  character.codex.mergeUndo = log.filter((_, k) => k !== i);
  return { restored: rec.source.label, into: p?.label || rec.targetId };
}

function absorb(topics, p, s, character = null) {
  // ⛔ BELT AND BRACES AT THE CRASH SITE. `ensureCodex` runs first on every load and repairs the shape, but this
  // function is also reachable from a manual merge and from undo-restore, and a tidy must never be able to throw
  // a character out of play. ⚠ BEFORE `recordUndo` BELOW, deliberately: the undo receipt snapshots
  // `targetBefore.facts/links/aliases` and restore spreads them, so a snapshot taken of a malformed topic would
  // carry the same hole forward and break the undo instead of the merge.
  for (const k of TOPIC_ARRAYS) { if (!Array.isArray(p[k])) p[k] = []; if (!Array.isArray(s[k])) s[k] = []; }
  // SNG-153: snapshot BEFORE mutating — the undo receipt needs the target's pre-merge state and
  // the set of topics whose links are about to be rewritten from s → p.
  const relinked = Object.values(topics).filter(t => t.id !== s.id && (t.links || []).includes(s.id)).map(t => t.id);
  if (character) recordUndo(character, p, s, relinked);
  const bare = f => f.slice(f.indexOf("]") + 2);
  for (const f of s.facts) if (!p.facts.some(x => bare(x) === bare(f))) p.facts.push(f);
  const dayOf = f => { const m = /^\[d(\d+)\]/.exec(f); return m ? Number(m[1]) : 0; };
  p.facts.sort((x, y) => dayOf(x) - dayOf(y)); // stable: same-day facts keep insertion order
  retireOverCap(p);   // ⛔ a merge over the cap retires, never trims — 19 of Mara Wells's facts went this way once
  for (const l of s.links) if (l !== p.id && !p.links.includes(l)) p.links.push(l);
  p.links = p.links.slice(-CAPS.linksPerTopic);
  recordAlias(p, s.label);
  for (const al of s.aliases || []) recordAlias(p, al);
  if (!p.entityId && s.entityId) p.entityId = s.entityId;
  // ⚑ a merge adds facts the summary never saw — mark it due, and carry the absorbed archive as evidence
  if (s.archive?.length) p.archive = [...(p.archive || []), ...s.archive].slice(-CAPS.archivePerTopic);
  if (p.summary) p.summarisedAt = 0;
  if (s.createdDay != null) p.createdDay = Math.min(p.createdDay ?? s.createdDay, s.createdDay);
  if (s.updatedDay != null) p.updatedDay = Math.max(p.updatedDay ?? 0, s.updatedDay);
  delete topics[s.id];
  for (const t of Object.values(topics)) {
    t.links = t.links.map(l => (l === s.id ? p.id : l)).filter((l, k, arr) => l !== t.id && arr.indexOf(l) === k);
  }
}

const pairKey = (aId, bId) => [aId, bId].sort().join("::");

/** SNG-153. Kinds that may merge. `lore` used to be a UNIVERSAL WILDCARD here — and because this
 *  predicate is shared with the AUTO-merge tier, a lore topic could be silently absorbed into a
 *  person on a name hit alone ("The Ashwarden Rite" swallowed into "Aldric"). Lore now merges only
 *  with lore. Pure. */
export function compatibleKinds(a, b) {
  const ka = a?.kind || "lore", kb = b?.kind || "lore";
  return ka === kb;
}

/** SNG-153 GATE 1 — STRUCTURAL NO, decided for free, before any model call.
 *  Returns a reason string when the pair CANNOT be the same thing, else null.
 *  On Erik's live codex this retires half the queue without a single token:
 *  «Pell»(entityId=pell) ↔ «Calvar»(entityId=calvar) are provably two anchored people, and were
 *  being asked about anyway because the scorer read shared LINKS as evidence of identity. */
export function structuralNo(codex, a, b) {
  if (!a || !b || a.id === b.id) return "same topic";
  if (a.entityId && b.entityId && a.entityId !== b.entityId) return `different anchored entities (${a.entityId} ≠ ${b.entityId})`;
  // ⛔ CCODE-743: the world's own powers are authored one entry each, so two of them are never one. They share words like
  // "Court" and "Crown", and 42 of the 87 pairs waiting across the live saves were these — all 23 of Vell's.
  if (a.reference && b.reference) return "both are the world's own entries";
  if (isNotSame(codex, a.id, b.id)) return "you already said these are not the same";
  if (!compatibleKinds(a, b)) return `different kinds (${a.kind} ≠ ${b.kind})`;
  return null;
}

/** Player verdict: these two are NOT the same thing. Auto-merge and suggestions
 *  respect this forever (until one of the ids disappears). */
export function markNotSame(character, aId, bId) {
  ensureCodex(character);
  const list = character.codex.notSame || (character.codex.notSame = []);
  const key = pairKey(aId, bId);
  if (!list.includes(key)) list.push(key);
}
function isNotSame(codex, aId, bId) {
  return (codex.notSame || []).includes(pairKey(aId, bId));
}

/** SNG-019 player allocation: merge ANY topic into ANY other — the player's judgment
 *  overrides every heuristic. Source's label becomes an alias of the target; target's
 *  kind wins. Returns the target node, or null if either id is missing. */
export function mergeInto(character, sourceId, targetId) {
  ensureCodex(character);
  const topics = character.codex.topics;
  const s = topics[sourceId], p = topics[targetId];
  if (!s || !p || sourceId === targetId) return null;
  absorb(topics, p, s, character); // SNG-153: the player's own merge is undoable too
  return p;
}

/** SNG-019 merge tool: collapse duplicate topics into their primary node — high-confidence
 *  only (same entityId, or matching label/alias with compatible kind). Respects the
 *  player's not-same verdicts. Idempotent. Returns [{into, absorbed}] for reporting. */
/** ⚑ ONE FOLD, TWO CALLERS. A child topic folds into its parent: facts move (deduped on text), archive carries,
 *  overflow RETIRES (never trims), label and aliases become aliases, links carry, the parent's summary falls due,
 *  the fold is on the record, the child is gone. The standing sweep calls this on a label prefix; a reconcile
 *  step calls it with the parent NAMED — Aevi: "a standing id-prefix rule would need to guess a parent, and
 *  guessing is how a fold becomes a deletion." */
function foldTopicInto(character, topics, t, parent) {
  let moved = 0;
  for (const f of (t.facts || [])) if (!parent.facts.some(x => x.slice(x.indexOf("]") + 2) === f.slice(f.indexOf("]") + 2))) { parent.facts = [...parent.facts, f]; moved++; }
  if (t.archive?.length) parent.archive = [...(parent.archive || []), ...t.archive];
  // ⛔ NOTHING OFF THE FLOOR: a parent over its cap retires its OLDEST to the archive, exactly as a summary does
  retireOverCap(parent);
  if (parent.archive) parent.archive = parent.archive.slice(-CAPS.archivePerTopic);
  const sw = character.codex.swept || (character.codex.swept = []);
  sw.push({ from: t.id, label: t.label, to: parent.id, moved });
  character.codex.swept = sw.slice(-12);
  recordAlias(parent, t.label); for (const a of (t.aliases || [])) recordAlias(parent, a);
  for (const l of (t.links || [])) if (l !== parent.id && !parent.links.includes(l)) parent.links = [...parent.links, l].slice(-CAPS.linksPerTopic);
  parent.summarisedAt = 0;   // a fold is a merge: the reading never saw what moved — facts, archive, the child's own summary — so it falls due, as absorb does
  delete topics[t.id];
  return moved;
}

/** ⛔ THE NAMED FOLD (Aevi, REPLY_admission_landing §2). Every unanchored topic whose ID starts with `prefix` folds
 *  into `parentId` — which the caller NAMES, because only a human can say that `edge-district-*` means the place
 *  labelled "Huginn's Building — Edge District". Measured: `edge-district` is the only id-prefix family of 3+ on the
 *  save, so this is a one-off with a name, not a heuristic. Returns the folded ids; nothing if the parent is absent. */
export function foldTopicsByIdPrefix(character, prefix, parentId) {
  ensureCodex(character);
  const topics = character.codex.topics;
  const parent = topics[parentId];
  if (!parent || !prefix) return [];
  const folded = [];
  for (const t of Object.values(topics)) {
    if (!t || t.id === parentId || t.entityId || !String(t.id).startsWith(prefix)) continue;
    foldTopicInto(character, topics, t, parent);
    folded.push(t.id);
  }
  return folded;
}

export function mergeCodexTopics(character, { entities = null } = {}) {
  ensureCodex(character);
  const topics = character.codex.topics;
  // ⛔ CCODE-400 (Erik: "why Loki's save still has 'Halvex' as a mystery person, 'Halvex Coil' as the legend and orchstrater") —
  // A PAGE ABOUT SOMEBODY YOU KNOW IS BOUND TO THEM, AND THAT IS WHAT MAKES IT MERGEABLE. ⚑ Measured on his save: Halvex has TWO
  // pages — `churn-revel-orchestrator`, anchored, kind `person`, 4 facts, and `halvex`, anchored to NOTHING, kind `mystery`, with
  // TEN. Most of what he knows about the man sits on the page that cannot point at him. Silas's Mara Wells is the same shape.
  //
  // ⚠️ THE CHAIN, AND EVERY LINK OF IT WAS ALREADY HERE. `resolveTopic` never looked an entity up for a `mystery`, so no `entityId`
  // was set; `kindFromEntity` needs one, so the kind stayed `mystery`; and `compatibleKinds` then made that — as its own note says —
  // a PERMANENT barrier to tidying. Binding is the one missing link: the repair loop below corrects the kind, and the merger folds
  // the pair on `sameEntity` without needing the kinds to agree at all.
  //
  // ⛔ IT BINDS ONLY ON AN EXACT NAME, NEVER `namesMatch`'s containment, and never where two people could answer. A label is often a
  // PHRASE — "The Long Bough" would have bound itself to "Vessin of the Long Bough", filing a mystery about a place under a person —
  // so the label must BE the person's name or their given name, and exactly one person may hold it. ⚠️ Nothing is folded here: this
  // states who a page is about, and the sweep that follows does what that implies. Without `entities` it does nothing at all.
  //
  // ⛔ AND ONE MAN UNDER TWO IDS IS THE COMMON CASE, NOT THE EXCEPTION — this is the rest of what Erik reported. Halvex is THREE
  // records: the mystery page, `halvex_coil` "Halvex Coil, the Rewriter" in the content pool (the legend), and
  // `churn-revel-orchestrator` "Halvex Coil" in the registry (the man he has met ten times). A count of candidates therefore refuses
  // his case for the wrong reason, so the test is whether the candidates are the SAME PERSON: they must all match one another, which
  // "Halvex Coil" and "Halvex Coil, the Rewriter" do — a title suffix is not a different man. ⚠️ Vessin is why this is not loosened
  // further: "Vessin Tallow-bark" and "Vessin of the Long Bough" share a given name, do NOT match each other, and are two people.
  // ⛑ The binding goes to the record the PLAYER'S OWN REGISTRY holds — that is the one with the meetings on it, the one the who-is
  // card answers for, and the one every other page in their codex is keyed by.
  const registry = character.npcRegistry || {};
  for (const t of Object.values(topics)) {
    if (!t || t.entityId || !t.label) continue;
    const want = normName(t.label);
    if (!want) continue;
    const hits = Object.entries(entities?.people || {}).filter(([, name]) => normName(name) === want || givenName(name) === want);
    if (!hits.length) continue;
    const onePerson = hits.every(([, a]) => hits.every(([, b]) => namesMatch(a, b)));
    if (!onePerson) continue;                                  // two people could answer to it: only the player can say which
    const pick = hits.find(([id]) => registry[id]) || hits[0];
    t.entityId = slugify(pick[0]);
  }
  // ⚑ REPAIR BEFORE MERGE, AND ON EVERY PASS. This runs at every load, so the five misfiled topics on a real
  // save heal here with no reconcile step — and a wrong kind stops being a permanent barrier. ⚠️ Not counted
  // in `merged`: a re-key is a rename, and smoke pins a second pass as returning nothing.
  for (const t of Object.values(topics)) {
    if (!t || !t.entityId) continue;
    rekeyToEntity(topics, t, entities);
    kindFromEntity(t, entities);
    seedAliasesFromEntity(t, entities);
  }
  // DESIGN_codex_admission §5 — THE SWEEP OF WHAT WAS ADMITTED BEFORE THE TEST EXISTED. An unanchored topic whose
  // label starts with another topic's label (the seven edge-district-* hooks) folds into it: its facts move,
  // its label and aliases become aliases there. ⚠️ Only the prefix class — a beat-shaped label is a judgement
  // the sweep does not make on a real save. Idempotent: a folded topic is gone, so a second pass finds nothing.
  for (const t of Object.values(topics)) {
    if (!t || t.entityId || !t.label) continue;
    const n = normName(t.label);
    const parent = Object.values(topics).find(o => o && o !== t && o.label && normName(o.label).length >= 5 && n.startsWith(normName(o.label) + " "));
    if (parent) foldTopicInto(character, topics, t, parent);
  }
  // CCODE-754: a page still labelled with its own id gets the name it should have been born with
  for (const t of Object.values(topics)) if (t && ID_SHAPED.test(String(t.label || ""))) t.label = String(entityName(entities, t.entityId || t.id) || spokenLabel(t.label)).slice(0, 60);
  const merged = [];
  const kindRank = { person: 3, place: 3, faction: 2, event: 2, mystery: 1, lore: 0 };
  const compatible = compatibleKinds;
  const priOf = (x) => (x.entityId ? 1000 : 0) + (kindRank[x.kind] ?? 0) * 100 + Math.min(99, x.facts.length);

  let changed = true;
  while (changed) {
    changed = false;
    const list = Object.values(topics);
    outer:
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (isNotSame(character.codex, a.id, b.id)) continue;
        const sameEntity = a.entityId && b.entityId && a.entityId === b.entityId;
        const nameHit = (namesMatch(a.label, b.label) ||
          (a.aliases || []).some(x => namesMatch(x, b.label)) ||
          (b.aliases || []).some(x => namesMatch(x, a.label))) && compatible(a, b);
        if (!sameEntity && !nameHit) continue;
        // primary: anchored > higher-rank kind > more facts
        const [p, s] = priOf(a) >= priOf(b) ? [a, b] : [b, a];
        absorb(topics, p, s, character);
        merged.push({ into: p.label, absorbed: s.label });
        changed = true;
        break outer;
      }
    }
  }
  returnBorrowedNames(character.codex, { all: true });   // whatever was one thing is merged by now
  return merged;
}

/** SNG-019 suggestions: medium-confidence duplicate candidates for the PLAYER to judge —
 *  looser than auto-merge (shared substantial name-token via label/alias, mutual links,
 *  or link overlap), same-kind-compatible, not-same verdicts excluded. Sorted by score. */
export function suggestMerges(character, { max = 6 } = {}) {
  ensureCodex(character);
  const topics = Object.values(character.codex.topics);
  const STOP = new Set(["the", "a", "an", "of", "in", "at", "on", "from", "with", "and", "for", "to",
    "woman", "man", "girl", "boy", "person", "one", "who", "that", "this", "old", "young", "new"]);
  const tokensOf = t => {
    const out = new Set();
    for (const s of [t.label, ...(t.aliases || [])]) {
      for (const w of normNameTokens(s)) if (w.length >= 4 && !STOP.has(w)) out.add(w);
    }
    return out;
  };
  const compatible = compatibleKinds;
  const toks = new Map(topics.map(t => [t.id, tokensOf(t)]));
  const out = [];
  for (let i = 0; i < topics.length; i++) {
    for (let j = i + 1; j < topics.length; j++) {
      const a = topics[i], b = topics[j];
      if (structuralNo(character.codex, a, b)) continue;   // SNG-153 gate 1 — free, before anything else
      // SNG-153: A SHARED LINK IS EVIDENCE OF RELATIONSHIP, NOT OF IDENTITY. Two people who know
      // each other link to each other; two topics in one arc share links to the same places and
      // events. The old scorer counted both as sameness, and either signal ALONE cleared the
      // threshold — so in a dense storyline every pair surfaced, with no name similarity at all.
      // Name overlap is now NECESSARY; link signals may only reinforce it.
      const shared = [...toks.get(a.id)].filter(w => toks.get(b.id).has(w));
      if (!shared.length) continue;
      let score = shared.length * 2;
      if (a.links.includes(b.id) || b.links.includes(a.id)) score += 1;
      score += Math.min(2, a.links.filter(l => b.links.includes(l)).length);
      if (score >= 2) out.push({ aId: a.id, bId: b.id, a: a.label, b: b.label, score, shared });
    }
  }
  return out.sort((x, y) => y.score - x.score).slice(0, max);
}

/** SNG-153 GATE 3 — the middle band gets a JUDGE. Erik: "it's really smart AI, just do it."
 *  ONE batched call for every surviving pair; the model returns same | different | unsure.
 *  - same      → merged automatically, with a receipt (reversible — see undoLastMerge)
 *  - different → recorded as a not-same verdict, so it is never asked again
 *  - unsure    → the ONLY thing that reaches the player
 *  Pure prompt builder; the caller owns the model call so this module stays dependency-free. */
export function buildMergeAdjudicationPrompt(character, pairs) {
  const topics = character.codex.topics;
  const describe = (id) => {
    const t = topics[id];
    if (!t) return `${id}: (missing)`;
    const facts = (t.facts || []).slice(-4).map(f => f.replace(/^\[d\d+\]\s*/, "")).join(" · ");
    return `"${t.label}" [kind ${t.kind}${t.entityId ? `, anchored to ${t.entityId}` : ", not anchored"}]${(t.aliases || []).length ? ` (also called ${t.aliases.join(", ")})` : ""}${facts ? ` — known: ${facts}` : ""}`;
  };
  const lines = pairs.map((p, i) => `${i + 1}. A = ${describe(p.aId)}\n   B = ${describe(p.bId)}`).join("\n");
  return `You are tidying a player's knowledge journal. For each numbered pair, decide whether A and B are RECORDS OF THE SAME THING written down twice, or two different things.

${lines}

Judge on IDENTITY, not association. Two people who know each other, appear in the same events, or share a cause are DIFFERENT — that they are linked is not evidence they are one. Say "same" only for one thing recorded twice: a person under a description and then their name, a place under two phrasings, an event named two ways.
Prefer "different" when unsure of the world; use "unsure" only when it genuinely could go either way and a careful reader would hesitate.

Reply with ONLY a JSON array, one entry per pair, in order:
[{"n":1,"verdict":"same|different|unsure","why":"under 12 words"}]`;
}

/** ✅ ERIK 2026-12-12 ("yes i want you to fix the codex"): THREE AT A TIME, because three is how many un-merge buttons the
 *  codex shows. The first pass on a full codex can find twenty; merged in one go, most of them would have no way back. */
export const AUTO_MERGES_PER_PASS = 3;

/** SNG-153. Apply adjudicated verdicts. Returns { merged:[{into,absorbed}], rejected:n, unsure:[pairs], held:n }.
 *  Every merge here is structurally re-gated first — a model verdict never bypasses gate 1.
 *  ⛑ `held` counts pairs judged the same and left for another pass: over the cap, or touching an entry this pass has
 *  already merged. One merge per entry per pass keeps the three un-merges independent of each other. */
export function applyMergeVerdicts(character, pairs, verdicts, { cap = AUTO_MERGES_PER_PASS } = {}) {
  ensureCodex(character);
  const topics = character.codex.topics;
  const merged = [], unsure = [], touched = new Set();
  let rejected = 0, held = 0;
  for (let i = 0; i < pairs.length; i++) {
    const pair = pairs[i];
    const v = (verdicts || []).find(x => Number(x?.n) === i + 1)?.verdict;
    const a = topics[pair.aId], b = topics[pair.bId];
    if (!a || !b) { if (v === "same" && touched.size) held++; continue; }
    if (structuralNo(character.codex, a, b)) { rejected++; continue; } // re-gate: the model never overrides structure
    if (v === "same" && (merged.length >= cap || touched.has(a.id) || touched.has(b.id))) { held++; continue; }
    if (v === "same") {
      touched.add(a.id); touched.add(b.id);
      const kindRank = { person: 3, place: 3, faction: 2, event: 2, mystery: 1, lore: 0 };
      const priOf = x => (x.entityId ? 1000 : 0) + (kindRank[x.kind] ?? 0) * 100 + Math.min(99, (x.facts || []).length);
      const [p, s] = priOf(a) >= priOf(b) ? [a, b] : [b, a];
      absorb(topics, p, s, character);
      merged.push({ into: p.label, absorbed: s.label });
    } else if (v === "different") {
      markNotSame(character, pair.aId, pair.bId); rejected++;
    } else {
      unsure.push(pair);
    }
  }
  return { merged, rejected, unsure, held };
}

/** SNG-153. The player gets a RECEIPT, not a queue — generalising the reconcile note that already
 *  reads right ("Your codex has gathered itself — 3 scattered entries merged under Pell, Calvar"). */
export function mergeDigest(merged) {
  if (!merged?.length) return null;
  const intos = [...new Set(merged.map(m => m.into))];
  return `Your codex has gathered itself — ${merged.length} scattered entr${merged.length === 1 ? "y" : "ies"} merged under ${intos.slice(0, 3).join(", ")}${intos.length > 3 ? ` and ${intos.length - 3} more` : ""}.`;
}

function normNameTokens(s) {
  return String(s || "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
}

/** Topics relevant right now: linked to this location, tied to active quests,
 *  or freshly updated. This is how "accumulated knowledge" comes BACK to you. */
/** ⚑ WHICH TOPICS HAVE EARNED A SUMMARY. A topic qualifies at `summariseAt` facts, then every `summariseEvery` it has not yet
 *  been summarised over — first at 8, then every 4 after — so this fires at a threshold and never every turn.
 *  Biggest first, because the wall of 24 is the one the player is actually suffering. PURE. */
/** ⛔ CCODE-484 — HOW HARD THE CODEX IS CONDENSING RIGHT NOW. Erik: "i don't want to arbitrarily cap it at 60.
 *  we were working on a way to summarize the learned facts as they pile up." This is the "as they pile up" part,
 *  and it is what replaced the refusal: nothing stops being learned, and the fuller the codex gets the sooner
 *  and the more of it condenses.
 *  ⛑ THE RAMP IS ONE STEP PER `pressureStep` SUBJECTS PAST `summariseFrom`: the first summary comes one fact
 *  sooner, re-derivation comes one fact sooner, and the pass takes four more topics. ⚠️ `at` floors at
 *  `summariseFloor` because below four facts there is no paragraph to write, and `max` tops out at `maxPerPass`
 *  because that bounds ONE MODEL CALL — the number that must never bound the codex is the topic count, and it
 *  no longer does. PURE. */
export function summaryPressure(character) {
  const live = Object.values(character?.codex?.topics || {}).filter(t => t && !t.reference).length;
  const steps = Math.max(0, Math.floor((live - CAPS.summariseFrom) / CAPS.pressureStep) + 1);
  return {
    topics: live,
    steps,
    at: Math.max(CAPS.summariseFloor, CAPS.summariseAt - steps),
    every: Math.max(2, CAPS.summariseEvery - steps),
    max: Math.min(CAPS.maxPerPass, CAPS.basePerPass + steps * 4),
    // ⚠️ AND THE KEEP COMES DOWN FASTER THAN THE BAR, which my first ramp forgot. Lowering `at` to 7 while
    // `keepFacts` stayed 8 meant a pressured pass wrote a reading and retired NOTHING — measured on Cellaceron's
    // save, the only one actually at the old ceiling: 60 topics, two summaries written, 151 facts before and 151
    // after. Condensing that condenses nothing is worse than no condensing, because it looks like it worked.
    // ⛑ The unpressured pair (8 and 8) is left exactly as DESIGN_codex_admission §3 authored it.
    keep: steps ? Math.max(3, CAPS.keepFacts - steps * 2) : CAPS.keepFacts,
  };
}

export function topicsNeedingSummary(character, opts = {}) {
  const p = summaryPressure(character);
  const { at = p.at, every = p.every, max = p.max } = opts;
  const topics = Object.values(character?.codex?.topics || {});
  const due = topics.filter(t => t && Array.isArray(t.facts)
    && (Number(t.summarisedAt) > 0
      ? (t.facts.length - Number(t.summarisedAt)) >= every      // rederived every `every` NEW facts
      : t.facts.length >= at));                                 // earned the first at `at`
  return due.sort((a, b) => b.facts.length - a.facts.length).slice(0, max).map(t => t.id);
}

/** ⛔ WHAT THE MODEL IS ASKED — one batched call, numbered like the merge adjudicator so answers match by
 *  `n`, never by name. It sees EVERY fact, because the summary is REDERIVED from all of them, never grown
 *  from the last one. ⚠️ And it is told the one thing that matters: no new claims. A summary is a compression
 *  of the record, not a continuation of it. PURE. */
export function buildSummaryPrompt(character, ids = []) {
  const topics = character?.codex?.topics || {};
  const behind = claimsBehind(character), bare = (f) => { const c = behind(f), line = String(f).replace(/^\[d\d+\]\s*/, ""); return c ? asTheirWord(character, c, line) : line; };
  const rows = ids.map((id, i) => {
    const t = topics[id];
    if (!t) return `${i + 1}. (missing)`;
    const all = [...(t.archive || []), ...(t.facts || [])].map(bare);
    return `${i + 1}. "${t.label}" [${t.kind}${t.entityId ? `, anchored to ${t.entityId}` : ""}]${(t.aliases || []).length ? ` (also called ${t.aliases.join(", ")})` : ""}` +
      `\n   facts, oldest first:\n` + all.map(f => `   - ${f}`).join("\n");
  });
  return [
    "You are compressing a character's codex — what they KNOW about each subject below — into a summary a player will read.",
    "For each numbered subject, write 2 to 4 sentences in present tense that a reader could take as the whole of what is known.",
    "⛔ RULES: state only what the facts state — no new claims, no speculation, no softening. Keep every name. A fact marked as somebody's word only is written as what they say, never as so. If the facts contradict each other, say so in one clause rather than choosing.",
    "The facts remain on record beneath the summary as evidence; your job is the reading, not the archive.",
    "Reply with JSON only: {\"summaries\": [{\"n\": 1, \"summary\": \"...\"}, ...]} — one entry per number, in order.",
    "",
    ...rows,
  ].join("\n");
}

/** ⚑ THE ANSWER LANDS. Sets `summary`, remembers how many facts it covered (`summarisedAt`) so the next one
 *  is due after `summariseEvery` more, and RETIRES the oldest facts beyond `keepFacts` into `archive`.
 *  ⛔ Retired, not deleted: "a summary the player cannot audit is a claim." The archive is capped so a
 *  subject that lives for a year does not grow without bound. Returns the ids it wrote. PURE. */
export function applySummaries(character, ids = [], verdicts = [], opts = {}) {
  // ⛑ CCODE-484: the keep follows the pressure unless a caller states one — see `summaryPressure`.
  const { keepFacts = summaryPressure(character).keep, day = null } = opts;
  const topics = character?.codex?.topics || {};
  const written = [];
  const list = Array.isArray(verdicts) ? verdicts : (verdicts?.summaries || []);
  for (let i = 0; i < ids.length; i++) {
    const t = topics[ids[i]];
    const v = list.find(x => Number(x?.n) === i + 1);
    const text = String(v?.summary || "").trim();
    if (!t || !text) continue;
    t.summary = smartClamp(text, CAPS.summaryChars);
    t.summarisedAt = (t.facts || []).length;
    if (day != null) t.summaryDay = day;
    if ((t.facts || []).length > keepFacts) {
      const retire = t.facts.slice(0, t.facts.length - keepFacts);
      t.archive = [...(t.archive || []), ...retire].slice(-CAPS.archivePerTopic);
      t.facts = t.facts.slice(-keepFacts);
      t.summarisedAt = t.facts.length;        // due again after `every` NEW facts, not `every` total
    }
    written.push(t.id);
  }
  return written;
}

/** What the player reads for a topic: the summary if it has one, else the facts. The facts are always the
 *  evidence beneath it. */
export function topicReading(t) {
  if (!t) return { summary: null, evidence: [], archived: 0 };
  return { summary: t.summary || null, evidence: t.facts || [], archived: (t.archive || []).length };
}

export function codexForGM(character, { locationId = null, questTitles = [], playerInput = "" } = {}) {
  const topics = Object.values(character.codex?.topics || {});
  if (!topics.length) return null;
  const locSlug = slugify(locationId || "");
  const questWords = questTitles.flatMap(t => slugify(t).split("-")).filter(w => w.length > 3);
  // SNG-176: the codex was ALREADY global — location is a +3 boost, not a filter, and there is a
  // newest-few fallback. The gap was never scope; it was that the scorer never saw the QUESTION.
  // A topic the player just named outranks the one they happen to be standing on.
  const askWords = slugify(String(playerInput || "")).split("-").filter(w => w.length > 3);
  const scored = topics.map(t => {
    let score = 0;
    if (t.links.includes(locSlug) || t.id === locSlug) score += 3;
    if (questWords.some(w => t.id.includes(w) || t.links.some(l => l.includes(w)))) score += 2;
    if (askWords.length && (askWords.some(w => t.id.includes(w)) || askWords.some(w => slugify(t.label || "").includes(w)))) score += 4;
    score += Math.min(2, (t.updatedDay ?? 0) / 50); // gentle recency lean
    return { t, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);
  const pick = scored.length ? scored.map(x => x.t) : topics.slice(-4); // fallback: newest few
  // ⛔ SNG-360 — THE ID WAS NEVER SHOWN. This emitted the LABEL only, while the op contract asks the GM for
  // a "topic (stable kebab id)". It was asked to reuse an identifier it was never given, and did the only
  // thing it could: invent a fresh one every beat. Erik's codex grew "The Veil's Tiring Hold", "The Veil's
  // Breaking Choice" and "Veil as Boundary-Agent" — three topics, one Veil — and then asked HIM to
  // reconcile them, six pairs at a time.
  //
  // ⚠️ THE MERGE QUEUE WAS NEVER THE BUG. It is the symptom of an allocation that never happened, and no
  // amount of judging pairs downstream repairs a writer that mints a new subject per sentence.
  const behind = claimsBehind(character), as = (f) => { const c = behind(f); return c ? asTheirWord(character, c, f) : f; };
  return pick.map(t =>
    // ⚑ SPEC_codex Q3 — FEED THE SUMMARY, NOT THE FACTS. A summarised topic hands the GM its reading plus
    // only the facts newer than that reading; an unsummarised one still hands the last three.
    `- [${t.id}] ${t.label} (${t.kind}): ${t.summary
      ? `${t.summary}${(t.facts || []).length > (Number(t.summarisedAt) || 0) ? " | since: " + t.facts.slice(Number(t.summarisedAt) || 0).slice(-2).map(as).join(" | ") : ""}`
      : (t.facts.slice(-3).map(as).join(" | ") || "known of, little learned")}` +
    (t.links.length ? ` [linked: ${t.links.join(", ")}]` : "")
  ).join("\n");
}

/** Search the codex (for the UI): label, kind, facts, links. */
export function searchCodex(character, query) {
  const q = (query || "").toLowerCase().trim();
  const topics = Object.values(character.codex?.topics || {});
  if (!q) return topics.sort((a, b) => (b.updatedDay ?? 0) - (a.updatedDay ?? 0));
  return topics.filter(t =>
    t.label.toLowerCase().includes(q) || t.kind.includes(q) ||
    t.facts.some(f => f.toLowerCase().includes(q)) || t.links.some(l => l.includes(q))
  );
}
