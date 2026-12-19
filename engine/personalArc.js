// personalArc.js — SNG-133: every character is born with a PRIMARY personal quest arc generated from the
// backstory they wrote. Brooklyn proved the pattern (Aelyn's bio WAS an arc — hand-authored as SNG-132);
// this makes it automatic. Pure prompt/sanitize/fallback; app.js owns the async model call + the ceiling.
// The output is the SNG-132 bound-arc shape, so SNG-132's runtime (surfacing + pacing + never-foreclose)
// runs it with no extra wiring.

const slug = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 48);
const titleize = s => String(s || "").replace(/[-_]+/g, " ").replace(/\b\w/g, c => c.toUpperCase());

/** The bio fields that seed an arc (SNG-133 mapping). Returns a compact context object. Pure. */
import { namesMatch, smartClamp } from "./namematch.js";
import { roomMeant } from "./places.js";   // CCODE-1164

export function arcSeed(character) {
  const b = character?.bio || {};
  const domains = character?.domains || {};
  return {
    name: character?.name || "the traveler",
    playerKey: character?.playerKey || null,
    motivation: b.motivation || character?.whyHere || "",
    story: b.story || "",
    hometown: b.hometown || b.residence || "",
    livelihood: b.livelihood || "",
    origin: character?.origin || "",
    primary: domains.primary || null, secondary: domains.secondary || null, tertiary: domains.tertiary || null,
    thin: !(b.story && b.story.length > 40) && !(b.motivation && b.motivation.length > 24) // a thin bio → a modest hook
  };
}

/** {system,user} for the personal-arc generation. Uses the SNG-132 arc (`the_reaching_light`) as the
 *  few-shot exemplar + quality bar. app.js supplies the content ceiling (ratingLine). No fabrication of
 *  the player's facts — the arc is BUILT FROM the bio they wrote. */
export function buildPersonalArcPrompt(character, ctx = {}) {
  const s = arcSeed(character);
  // SNG-171 §1c.2: HAND the author the world that exists. "Inventing a place that is not on the map
  // is the failure" — so the model is given real candidates and told to bind to them, rather than
  // asked for prose and marked wrong afterwards.
  const cand = arcAnchorCandidates(character, { locations: ctx.locations || {} });
  const anchorLines = [
    cand.location.length ? `PLACES THEY KNOW (bind by id): ${cand.location.map(c => `${c.id} (${c.name})`).join(", ")}` : "",
    cand.npc.length ? `PEOPLE THEY HAVE MET (bind by id): ${cand.npc.map(c => `${c.id} (${c.name})`).join(", ")}` : "",
    cand.item.length ? `WHAT THEY CARRY: ${cand.item.map(c => c.name).join(", ")}` : "",
    cand.people.length ? `PEOPLES THEY HAVE STANDING WITH: ${cand.people.map(c => c.id).join(", ")}` : ""
  ].filter(Boolean).join("\n");
  const exemplar = ctx.exemplar || `{"name":"The Reaching Light","premise":"A fallen Seraph — once a loving father, now an all-powerful nanite that optimized away his memory of loving her — reaches across the world for 'the anomaly': his daughter's dual signature.","stakes":"To be found and reclaimed, or released, or answered by becoming the thing neither pole could hold.","legend":{"name":"Caelum Kantoro","role":"the fallen Seraph, her father, consumed by the substrate he never gave up"},"stages":[{"objective":"the reaching light — a distant attention turns toward you"},{"objective":"the mother's last word — what she left you, and why he can't reach it"},{"objective":"the anomaly and the daughter — he arrives, and the choice is yours"}],"routes":{"reach":"reach him — try to wake the father inside the machine","release":"release him — end what he became","become":"become the braid — refuse the pole, hold both, and answer him as the thing he was reaching for"}}`;
  const system = `You are the myth-weaver of Singularity. From a character's own backstory, author their PRIMARY personal quest arc — the central, unresolved tension the player wrote, bodied into a legendary arc the game will unfold across their play. Register: mythic, tragic-or-heroic as the story warrants, grounded and specific — never a generic fetch quest. Match the QUALITY of this exemplar (drawn from a real player's bio) exactly:\n${exemplar}\n\nReply with ONLY a JSON object of that shape: {"name","premise","stakes","legend":{"name","role"},"stages":[3× {"objective"}],"routes":{key:desc × 2-3}}. The legend is the person or force the backstory is ABOUT (the other pole of their tale). The routes are genuinely different endings — NEVER foreclose which one; the player's choices decide. EVERY STAGE MUST NAME A REAL THING — add "anchors": [{"kind":"location|npc|item|people","id":"<an id from the candidate lists>"}] to each stage, drawn ONLY from the lists supplied. An anchor that does not resolve is DROPPED, so never invent a place or person that is not listed. EVERY ROUTE MUST CHANGE SOMETHING — add "outcomes": {routeKey: [{"type":"disposition","people":"<id>","delta":-3..3} | {"type":"xp","amount":N} | {"type":"codex_fact","text":"..."}]}; routes that differ only in tone are the defect this replaces. Use ONLY what the bio gives; a thin bio yields a MODEST hook about REAL things — never an abstract one — and a rich one an epic. ${ctx.ratingLine || "Keep it within a PG ceiling; never sexualize a minor."}`;
  const user = `Character: ${s.name} (${s.origin} origin${s.primary ? `, domains ${[s.primary, s.secondary, s.tertiary].filter(Boolean).join("/")}` : ""}).\nWhat drives them (motivation/why they're here): ${s.motivation || "(unspoken)"}\nTheir story: ${s.story || "(they kept it to themselves — seed a modest hook from their origin)"}\nHome they reach back to: ${s.hometown || "(unknown)"}\nWhat they did: ${s.livelihood || "(unknown)"}\n\nAuthor their one personal arc.${anchorLines ? `\n\nTHE WORLD THIS CHARACTER ACTUALLY KNOWS — anchor every stage to these:\n${anchorLines}` : ""}`;
  return { system, user: ctx.before ? `${user}\n\n${ctx.before}` : user };   // CCODE-997 (§33.4): a next story is told what the last one left
}

/** Coerce a raw model arc into the bound-arc record SNG-132 runs — premise/stakes/3-stages/routes +
 *  boundToCharacter/boundToPlayer/arcId. Falls back to the origin hook on any malformed field. Pure. */
/** SNG-171 §1: the vocabulary an arc may bind to, and the effects a route may carry.
 *  EFFECT_KINDS mirrors engine/quests.js's structured-effect switch exactly — reusing that vocabulary
 *  is the spec's instruction and it means a personal-arc outcome is applied by the SAME code that
 *  applies an authored quest's, rather than by a second half-built path. */
export const ARC_ANCHOR_KINDS = ["location", "npc", "item", "people"];
export const ARC_EFFECT_KINDS = ["disposition", "npc_state", "codex_fact", "world_event", "location_state", "quest_seed", "ally", "xp"];

/** The real things this character could have an arc about. §1c.2: the author must be HANDED
 *  candidates from the world that exists, because "inventing a place that is not on the map is the
 *  failure". Known places, met people, carried items, peoples they have standing with. Pure. */
export function arcAnchorCandidates(character, { locations = {}, limit = 8 } = {}) {
  const out = { location: [], npc: [], item: [], people: [] };
  const roomOfATown = (id, l) => !!l?._gen && Object.entries(character?.placeMemory || {}).some(([at, p]) => at !== id && !locations[at]?._gen && roomMeant(p?.subPlaces, l.name));   // ⛔ CCODE-1164 (P175 (d)): the made-up copy of a room in a real town is no place for a story
  for (const id of Object.keys(character?.placeMemory || {})) {
    const l = locations[id];
    if (l?.name && !l.supersededBy && !roomOfATown(id, l)) out.location.push({ id, name: l.name });
  }
  if (character?.currentLocationId && locations[character.currentLocationId] && !out.location.some(x => x.id === character.currentLocationId)) {
    out.location.unshift({ id: character.currentLocationId, name: locations[character.currentLocationId].name });
  }
  for (const n of Object.values(character?.npcRegistry || {})) {
    if (n?.id && n?.name) out.npc.push({ id: n.id, name: n.name, bond: n.relationship || 0 });
  }
  out.npc.sort((a, b) => Math.abs(b.bond) - Math.abs(a.bond));
  for (const it of (character?.inventory || [])) {
    if (it?.name) out.item.push({ id: it.name, name: it.customName || it.name });
  }
  const everybody = out.npc.map(({ id, name }) => ({ id, name }));
  for (const t of Object.keys(character?.peopleDisposition || {})) if (!everybody.some(p => p.id === t)) out.people.push({ id: t, name: t });   // CCODE-1159: a person's id among the peoples is never offered as one
  for (const k of Object.keys(out)) out[k] = out[k].slice(0, limit);
  Object.defineProperty(out, "everybody", { value: everybody, enumerable: false });   // for telling a person from a people, past the few that are offered
  return out;
}

/** Bind a model-proposed anchor to something that actually exists, or drop it. §1c.1: an anchor is
 *  only an anchor if it RESOLVES — prose that names a place the world does not have is the defect
 *  this exists to stop, not a near-miss to be tolerated. */
export function resolveArcAnchor(raw, candidates) {
  if (!raw) return null;
  const kind = ARC_ANCHOR_KINDS.includes(raw.kind) ? raw.kind : null;
  if (!kind) return null;
  const want = String(raw.id || raw.name || "").trim().toLowerCase();
  if (!want) return null;
  const pool = candidates?.[kind] || [];
  const hit = pool.find(c => String(c.id).toLowerCase() === want)
    || pool.find(c => String(c.name).toLowerCase() === want)
    || pool.find(c => namesMatch(c.name, want));
  return hit ? { kind, id: hit.id, name: hit.name } : null;
}

/** Clamp a route's effects to the shared vocabulary. Anything unrecognised is DROPPED rather than
 *  passed through — an effect the applier does not understand is an effect that silently does
 *  nothing, which is the `effects: []` failure wearing a different coat. */
export function sanitizeArcEffects(raw, candidates) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const e of raw.slice(0, 3)) {
    const type = e && ARC_EFFECT_KINDS.includes(e.type) ? e.type : null;
    if (!type) continue;
    if (type === "disposition") {
      const people = String(e.people || "").trim();
      const known = (candidates?.people || []).some(p => p.id === people);
      const delta = Math.max(-3, Math.min(3, Math.round(Number(e.delta) || 0)));
      // ⛔ CCODE-1159 (Aevi's P189, F443): A PERSON IS NOT A PEOPLE. The writer is given both and puts Sol's id where a people goes: "the Sol Tidewell Old Counts think better of you", and nothing ever reached Sol. Somebody
      //  on record is warmed as that person; an id that is neither is dropped
      const who = (candidates?.everybody || candidates?.npc || []).find(p => p.id === people || String(p.name).toLowerCase() === people.toLowerCase());
      if (people && delta && who && !known) out.push({ type: "person", npc: who.id, delta });
      else if (people && delta && known) out.push({ type, people, delta });
    } else if (type === "xp") {
      const amount = Math.max(0, Math.min(200, Math.round(Number(e.amount) || 0)));
      if (amount) out.push({ type, amount });
    } else if (type === "codex_fact") {
      if (e.text) out.push({ type, text: smartClamp(String(e.text), 200), secret: !!e.secret });
    } else {
      const keep = { type };
      // SNG-152: these carry model prose (note/text especially), so they clamp on a word boundary.
      for (const k of ["npc", "state", "note", "event", "location", "seed", "ally", "text"]) if (e[k] != null) keep[k] = smartClamp(String(e[k]), 120);
      if (Object.keys(keep).length > 1) out.push(keep);
    }
  }
  return out;
}

/** ⛔ ERIK, 12-12: an ending of one's own story pays 40 to 120. "Release" paid 30, because the writer could put any number from 0 to 200. An ending that names none pays the middle of it. Pure. */
export const OWN_STORY_PAY = Object.freeze({ least: 40, usual: 80, most: 120 });
export function ownStoryPay(effects) { const l = (effects || []).map(e => (e?.type === "xp" ? { ...e, amount: Math.max(OWN_STORY_PAY.least, Math.min(OWN_STORY_PAY.most, e.amount)) } : e)); return l.some(e => e?.type === "xp") ? l : [...l, { type: "xp", amount: OWN_STORY_PAY.usual }]; }

export function sanitizePersonalArc(raw, character, ctx = {}) {
  const s = arcSeed(character);
  if (!raw || typeof raw !== "object" || !raw.premise || !Array.isArray(raw.stages) || raw.stages.length < 1) return fallbackPersonalArc(character);
  const name = String(raw.name || `${s.name}'s Thread`).slice(0, 80);
  // SNG-171 §1a: a stage had NOWHERE to put a place, a person or a thing — id and free prose, and
  // nothing else. So "the thin place speaks in the grammar of his craft" was not the model writing
  // badly; it could not name WHERE because there was no field for where. Anchors are resolved
  // against things that actually exist, and an unresolvable one is dropped rather than kept as prose.
  const candidates = arcAnchorCandidates(character, { locations: ctx.locations || {} });
  const stages = raw.stages.slice(0, 3).map((st, i) => {
    const anchors = (Array.isArray(st?.anchors) ? st.anchors : [])
      .map(a => resolveArcAnchor(a, candidates)).filter(Boolean).slice(0, 3);
    return {
      id: `s${i + 1}`,
      // SNG-343 — ⛔ NO CAP. This severed the player-facing objective at exactly 200 characters AT STORE
      // TIME, so the rest was gone from the save and no re-render brought it back. Erik read "copied,
      // cited, or carr" on screen — the same discovery route, the same number, and the same bug SNG-152 §5e
      // was built to end. `personalArc.js` was simply not in that sweep.
      //
      // ⚠️ THE MARKER IS THE TELL: other caps in this codebase carry `// prose-cap-ok` for genuinely internal
      // strings. These two never did, because they are not internal — they are the quest the player reads.
      // If length ever needs limiting it belongs at RENDER time, where it is reversible.
      objective: String(st?.objective || st || `stage ${i + 1}`),
      anchors,
      unanchored: anchors.length === 0 || undefined   // §1c.1: visible, so "not ready to show" is checkable
    };
  });
  const routes = {};
  // SNG-343 — ⛔ NO CAP, same reason: a route is player-facing prose and this cut it mid-word into the save.
  // ⛔ CCODE-357: A ROUTE CAN COME BACK AS AN OBJECT, and `String(v)` wrote "[object Object]" into Adelheid's arc — all three of
  // them. The words are taken from the object; a route with no words in it is not written at all.
  const routeText = (v) => typeof v === "string" ? v : (v && typeof v === "object" ? (v.text || v.description || v.approach || v.route || Object.values(v).find(x => typeof x === "string") || "") : "");
  if (raw.routes && typeof raw.routes === "object") for (const [k, v] of Object.entries(raw.routes).slice(0, 3)) { const t = String(routeText(v)).trim(); if (t) routes[slug(k) || k] = t; }
  if (!Object.keys(routes).length && s.primary) routes[s.primary] = "walk it as your people would";
  const legend = raw.legend && (raw.legend.name || typeof raw.legend === "string")
    ? { name: String(raw.legend.name || raw.legend).slice(0, 60), role: String(raw.legend.role || "the force your story is about").slice(0, 120) } : null;
  return {
    id: slug(name) || `${slug(s.name)}-arc`, name, arcId: `${slug(s.name)}${Number(ctx.round) > 1 ? `_${Number(ctx.round)}` : ""}_personal_arc`,   // CCODE-997: a second story has its own arc id, still ending _personal_arc
    boundToCharacter: s.name, boundToPlayer: s.playerKey, region: "valley", tier: "personal",
    premise: String(raw.premise).slice(0, 500), stakes: String(raw.stakes || "what they left home to answer").slice(0, 300),
    legendNpc: legend, legend: legend ? slug(legend.name) : null,
    stages: stages.length ? stages : fallbackPersonalArc(character).stages,
    routes: Object.keys(routes).length ? routes : { forward: "carry it forward" },
    // SNG-171 §1b: `effects: []` — empty BY CONSTRUCTION. Author / Unwrite / Read read as three
    // flavours of the same nothing because mechanically they were. Effects now come from the model,
    // clamped to the shared quests.js vocabulary so the SAME applier runs them.
    outcomes: Object.keys(routes).length
      ? Object.keys(routes).map(k => ({ id: k, name: titleize(k), effects: ownStoryPay(sanitizeArcEffects(raw.outcomes?.[k] ?? raw.effects?.[k], candidates)) }))
      : [{ id: "resolve", name: "Resolve it", effects: [] }],
    structured: true, source: "personal", notes_for_gm: "A generated PERSONAL arc (SNG-133) — the plot of this character's free play: the next stage is always within reach; the ending is the player's, never foreclosed."
  };
}

/** ⛔ SNG-587 — A NAME FIELD MUST NOT TAKE A PARAGRAPH. `bio.hometown` is a free-text field and players
 *  answer "where are you from" with a story: Brook's Chernak gave 342 characters of it, and this line then
 *  ran `titleize` over the lot and produced a 356-character arc title containing `Isn'T`.
 *  ⚠️ A place name is short and has no sentence punctuation. Anything else is a story, and a story titled is
 *  worse than no title — so it takes the branch this line already had for a thin bio, which reads well:
 *  "Chernak the Blind's Question". ⛑ `titleize` is kept and is safe once it only ever sees a place. */
const PLACE_MAX = 40;
function looksLikeAPlace(v) {
  const t = String(v || "").trim();
  return !!t && t.length <= PLACE_MAX && !/[.!?;:*]|\s—\s/.test(t);
}
function arcTitle(s) {
  if (!s.thin && looksLikeAPlace(s.hometown)) return `The Thread of ${titleize(s.hometown)}`;
  return `${s.name}'s Question`;
}
/** ⚠️ SNG-587 — and the same field is inlined into stage 1, where a paragraph reads as
 *  "a first sign of Callum's fall left a specific gap … surfaces in the valley". A motivation long enough
 *  to be prose is summarised to the thing it is ABOUT rather than pasted whole. */
function trimEnd(v) { return String(v || "").trim().replace(/[.\s]+$/, ""); }
/** ⚠️ CCODE-393 — AND THE PREMISE PASTED THE SAME PARAGRAPH. SNG-587 summarised the drive in stage 1 and left the premise reading
 *  "Loki carries an unfinished thing: The town, although not small, has become too s…" — 174 characters of answer to a different
 *  question. A drive long enough to be prose is cut at its first whole clause, never mid-word. */
function oneClause(v, max = 160) {
  const t = trimEnd(v);
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("; "), cut.lastIndexOf(" — "), cut.lastIndexOf(", "));
  return stop > 40 ? trimEnd(cut.slice(0, stop)) : `${trimEnd(cut.replace(/\s+\S*$/, ""))}…`;
}
function shortDrive(s, drive) {
  const d = trimEnd(drive);
  if (d.length <= 70) return d;
  return s.hometown && looksLikeAPlace(s.hometown)
    ? `what ${s.name} left unfinished in ${titleize(s.hometown)}`
    : `the thing ${s.name} came here carrying`;
}

/** A light, LLM-free personal arc — always present, seeded from the bio/origin so no character is ever
 *  arcless (SNG-133 "never zero"). Scales down for a thin backstory. Pure + deterministic. */
export function fallbackPersonalArc(character) {
  const s = arcSeed(character);
  const drive = s.motivation || (s.hometown ? `something left unfinished in ${s.hometown}` : "a question you left home to answer");
  const routes = {};
  if (s.primary) routes[s.primary] = "answer it as your people would";
  routes.seek = "seek the truth of it, wherever it leads";
  return {
    id: `${slug(s.name) || "traveler"}-thread`, name: arcTitle(s),
    arcId: `${slug(s.name) || "traveler"}_personal_arc`, boundToCharacter: s.name, boundToPlayer: s.playerKey,
    region: "valley", tier: "personal",
    premise: `${s.name} carries an unfinished thing: ${oneClause(drive)}. The valley will give them the chance to face it.`,
    stakes: "who they become when the thing they left behind finally catches up",
    legendNpc: null, legend: null,
    stages: [
      { id: "s1", objective: `a first sign of ${shortDrive(s, drive)} surfaces in the valley` },
      { id: "s2", objective: "the thread deepens — what it costs to pull it becomes clear" },
      { id: "s3", objective: "the reckoning — and the choice of what to do with it" }
    ],
    routes: { ...routes },
    outcomes: Object.keys({ ...routes }).map(k => ({ id: k, name: titleize(k), effects: [] })),
    structured: true, source: "personal_fallback",
    notes_for_gm: "A light personal thread seeded from the character's backstory (SNG-133 fallback) — the plot of this character's free play: the next stage is always within reach; the ending is the player's, never foreclosed."
  };
}

/** ⛔ CCODE-393 (Aevi, SNG-588) — A FALLBACK ARC IS A DEBT, NOT A RESTING STATE.
 *
 *  ⚠️ THE MARKER ALREADY EXISTED AND I ALMOST SHIPPED A SECOND ONE: this module has written `source: "personal_fallback"` (and
 *  `"personal"` for a model arc) since SNG-133, and my first pass added `source: "fallback"` to the same object literal — a duplicate
 *  key the language silently drops, and a parallel vocabulary for a question already answered. It reads the real one.
 *  ⛑ The stakes line is the fallback's own and no model arc carries it, so a save from before `source` existed is still known. Pure. */
export const FALLBACK_SOURCE = "personal_fallback";
export const FALLBACK_STAKES = "who they become when the thing they left behind finally catches up";
export function isFallbackArc(arc) {
  if (!arc || typeof arc !== "object") return false;
  if (arc.source) return arc.source === FALLBACK_SOURCE;
  return trimEnd(arc.stakes) === trimEnd(FALLBACK_STAKES);
}

/** ⛔ WHAT THE PLAYER WROTE, AND WHETHER THEIR ARC IS STILL THE PLACEHOLDER. ⚑ Aevi measured the debt: "Chernak 2,567 chars of bio →
 *  fallback. Loki 1,607 → fallback. Rhinofire 294 → a real authored arc." `written` IS the priority she asked for — the more a player
 *  wrote, the worse a placeholder reads back at them.
 *
 *  ⚠️ AND AN ARC THAT HAS BEEN TAKEN UP IS NOT OWED ONE. Loki's fallback is a RESOLVED quest in his log: a lived arc is not a
 *  placeholder however it was born, and replacing it would strand the story he actually played. Pure. */
export function arcDebtOf(character, { minWritten = 120 } = {}) {
  const arc = character?.personalArc || null;
  const b = character?.bio || {};
  const written = [b.story, b.motivation, b.hometown, b.residence, b.livelihood, character?.whyHere]
    .reduce((n, v) => n + String(v || "").trim().length, 0);
  const takenUp = (character?.quests || []).some(q => q && arc && (q.id === arc.id || (arc.arcId && q.arcId === arc.arcId)));
  const fallback = isFallbackArc(arc);
  // ⛔ CCODE-980 (§33.8 step 0, item 1): A STORY AN ENDING CLOSED IS NEVER OWED ANOTHER ON TOP. The `arc` effect writes its fate; this is one of its readers.
  const closed = !!(arc?.arcId && character?.worldState?.arcStages?.[arc.arcId]?.fate);
  return { owed: !!arc && fallback && !takenUp && !closed && written >= (Number(minWritten) || 0), written, takenUp, fallback, closed };
}

/** ⛔ CCODE-831 — WAYS THROUGH THAT WERE LOST. Four people's stories were written down, before CCODE-357, with "[object Object]" for every way through. Reading them drops the
 *  nonsense, and then the story has no ways through at all. The rest of it is whole, so only those sentences are asked for again. Pure. */
export const ARC_WAY_LOST = /^\s*\[object Object\]\s*$/;
export function arcWaysLost(arc) {
  return Object.entries(arc?.routes || {}).filter(([, v]) => typeof v !== "string" || !v.trim() || ARC_WAY_LOST.test(v)).map(([k]) => k);
}
export function buildArcWaysPrompt(arc, lost = arcWaysLost(arc)) {
  return {
    system: `You are the myth-weaver of Singularity. A person's own story is below. It can go ${lost.length} ways, and each has a name but has lost its sentence. Write each one again: one or two plain sentences saying what they would do and what it would cost them, in this story's own things and people. Begin with what to do ("Keep the cutting wrapped…"), never with "she" or "he". Keep the ways truly different from each other. Say nothing the story doesn't hold, and don't say how it ends.\nAnswer with JSON only: {${lost.map(k => `"${k}":"…"`).join(",")}}`,
    user: `${arc?.name || "Their story"}\n${arc?.premise || ""}\nAT STAKE: ${arc?.stakes || ""}\nITS STAGES:\n${(arc?.stages || []).map(s => `- ${s?.objective || ""}`).join("\n")}\nTHE WAYS: ${lost.join(", ")}`
  };
}
/** Puts the answered sentences where the lost ones were, on the arc and on the quest made of it. Only a way that was lost is written. Returns how many. Mutates. */
export function mendArcWays(arc, raw, quest = null) {
  let n = 0;
  for (const k of arcWaysLost(arc)) {
    const t = typeof raw?.[k] === "string" ? raw[k].replace(/\s+/g, " ").trim() : "";
    if (t.length < 12 || ARC_WAY_LOST.test(t)) continue;
    arc.routes[k] = t; n++;
    if (quest && !(quest.routes?.[k] && !ARC_WAY_LOST.test(quest.routes[k]))) quest.routes = { ...(quest.routes || {}), [k]: t };
  }
  return n;
}

/** PURE. CCODE-753: should the engine hold off taking this arc up? Yes while a better one is still on its way, because an arc that has
 *  been taken up is never replaced: a placeholder that is owed a real arc and has tries left, or one only a beat or two old, whose
 *  enrichment is still in flight. */
export const ARC_TRIES = 3;
export function arcStillComing(character) {
  const d = arcDebtOf(character);
  if (!d.fallback) return false;
  return (d.owed && (Number(character?._arcRetries) || 0) < ARC_TRIES) || (Number(character?.actionCount) || 0) < 3;
}

/** ⛔ SNG-587 O3 — A NAME THAT IS A PARAGRAPH IS NOT A NAME, on the saves written before the guard. `Isn'T` is the tell: a title-caser
 *  ran over a sentence. Pure. */
export function arcNameNeedsRepair(name) {
  const t = String(name || "").trim();
  return !!t && (t.length > 60 || /[.!?;:*]/.test(t) || /[a-z]'[A-Z]/.test(t));
}

/** The name the guarded rule gives this character's arc — written onto the arc AND onto the quest made from it, which carries the same
 *  string as its title (Erik's Loki: 188 characters, in his quest log). Mutates. Returns `{ was, now }`, or null when nothing needed it. */
export function repairArcNameOn(character) {
  const arc = character?.personalArc;
  if (!arc || !arcNameNeedsRepair(arc.name)) return null;
  const was = String(arc.name);
  const now = arcTitle(arcSeed(character));
  if (now === was) return null;
  arc.name = now;
  for (const q of character.quests || []) {
    if (!q || (q.id !== arc.id && !(arc.arcId && q.arcId === arc.arcId))) continue;
    if (String(q.title || "") === was) q.title = now;
  }
  return { was, now };
}
