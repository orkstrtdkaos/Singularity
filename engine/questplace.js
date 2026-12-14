// questplace.js — CCODE-837 (Aevi's P80, §20b): WHERE A QUEST IS, AND WHETHER WHAT WAS SAID MEANS THAT PLACE.
//
// Erik, 2026-12-14: "we need an agent who can tell the difference between the current narrative story and the actual
// factual places … that location needs to have been identified (as the ontological location and ID) in the quest for the
// GM from the start."
//
// ⚑ WHAT HAPPENED (F231): a quest said "go to the drift's edge" and no field anywhere said where that is. The GM told a
// near "grey rise", the player typed "Choir-Height", and the journey card offered a place 192 days off.
// ⛑ So every quest and stage says its place by id (`locationId`), or why it has none (`placeFrom`), and the words a quest
// uses for its place (`calledHere`) are read as that place. Code settles it; nothing here asks a model.
// Pure: quests and locations in, answers out.

import { resolveLocationId } from "./state.js";
import { wholeWordIn } from "./intent.js";

const arr = (x) => (Array.isArray(x) ? x : []);
/** A name as words to compare: no case, no "the" in front, no 's. */
const plain = (s) => String(s || "").toLowerCase().replace(/[’']s\b/g, "").replace(/[’']/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/^(?:the|a|an) /, "");
const SMALL = new Set("the a an of in on at to by for from and or near into under over past".split(" "));
/** Words any town has: alone, they mean the one in front of you. */
const COMMON = new Set(("house hall road street lane gate bridge market wall post inn mill square garden court yard tower shop door room works camp dock shore river water pool hill ridge pass path wood woods forest field fields ground place town city village "
  + "edge center centre core rise valley old new upper lower high low far near great long north south east west first last site reach landing crossing keep hold house stair stairs line board record archive").split(" "));
const words = (s) => plain(s).split(" ").filter(w => w.length > 2 && !SMALL.has(w));

/** The stage a quest stands at, or null. */
export const stageNow = (q) => arr(q?.stages)[q?.stageIndex || 0] || null;

/** PURE. The place of one stage of a quest: { id, site, there, alsoAt, words, from } — `from` is "player" or "story" where it has no one place. A story-settled stage that play has settled has an id.
 *  A character's own quest says its place by an anchor of kind "location". Null when nothing says. */
export function placeOfStage(q, stage = stageNow(q), locations = {}) {
  if (!q) return null;
  const real = (id) => (id ? resolveLocationId(id, locations) : null), base = real(q.locationId);
  const settled = q.placeSettled && (!q.placeSettled.stageId || q.placeSettled.stageId === stage?.id) ? real(q.placeSettled.id) : null;
  const anchor = arr(stage?.anchors).filter(a => a?.kind === "location").map(a => real(a.id) || real(a.name)).find(Boolean) || null;
  const own = settled || real(stage?.locationId) || anchor, from = own ? null : stage?.placeFrom || (stage?.locationId ? null : q.placeFrom) || null;
  const id = own || (from ? null : base);
  if (!id && !from) return null;
  return { id, from, site: stage?.site || null, there: stage?.there || null, alsoAt: [...new Set([...arr(stage?.alsoAt), ...arr(q.metAt?.[id])].map(real).filter(x => x && x !== id))],
    words: [...arr(stage?.calledHere), ...(id && id === base ? arr(q.calledHere) : [])] };
}

/** PURE. Every place the open quests point to, the one to go to now first: [{ questId, title, id, name, words, now, alsoAt, site }]. A quest whose stage is somewhere other than its heart gives both. */
export function questPlaces(quests, locations = {}) {
  const now = [], later = [];
  for (const q of arr(quests)) {
    if (!q || q.status !== "active") continue;
    const p = placeOfStage(q, stageNow(q) || arr(q.stages).at(-1), locations), base = q.locationId ? resolveLocationId(q.locationId, locations) : null;
    const row = (id, w, more) => ({ questId: q.id, title: q.title || q.name || q.id, id, name: locations[id]?.name || id, words: w, ...more });
    if (p?.id) now.push(row(p.id, p.words, { now: true, alsoAt: p.alsoAt, site: p.site, at: Number(q.stageStartedAt) || Number(q.startedBeat) || 0 }));
    if (base && base !== p?.id) later.push(row(base, arr(q.calledHere), { now: false, alsoAt: [] }));
  }
  return [...now, ...later];
}

const namesOf = (p, locations) => [p.name, ...arr(locations[p.id]?.aliases)].filter(Boolean);
/** How surely a short phrase ("the Choir") means a quest's place: 5 the same words, 4 they are inside it, 3 every word of it is the place's and one is its own, 0 no. */
function fits(ref, p, locations) {
  const r = plain(ref), said = [...namesOf(p, locations), ...p.words], w = words(ref);
  if (!r) return 0;
  if (r === plain(p.id) || said.some(n => plain(n) === r)) return 5;
  if (said.some(n => { const x = plain(n); return words(n).some(y => !COMMON.has(y)) && ` ${r} `.includes(` ${x} `); })) return 4;
  const own = new Set(said.flatMap(words));
  return w.length && w.every(x => own.has(x)) && w.some(x => !COMMON.has(x)) ? 3 : 0;
}

/** PURE. WHAT A PLACE IN SOMEBODY'S WORDS IS. → { id, by: "name" | "quest" | "near", quest? } or null.
 *  The name or an alias, whole, first; then an open quest's own words for its place; then the loosest match the map has. ⛔ Before this the loose match came second and the quest was never asked: "the Choir" was nowhere, and nowhere was made. */
export function placeMeant(ref, { quests = [], places = null, locations = {}, here = null } = {}) {
  const raw = String(ref || "").trim(); if (!raw) return null;
  const id = resolveLocationId(raw, locations, { here }), l = id ? locations[id] : null;
  if (l && [id, l.name, ...arr(l.aliases)].some(n => plain(n) === plain(raw))) return { id, by: "name" };
  let best = null, top = 0;
  for (const p of places || questPlaces(quests, locations)) { const n = fits(raw, p, locations); if (n > top) { best = p; top = n; } }
  if (best) return { id: best.id, by: "quest", quest: best };
  return id ? { id, by: "near" } : null;
}

/** PURE. The quest place a line of prose names, in full or in the quest's own words, as whole words: "the drift" is not "a snowdrift", and what is the Choir's ("the Choir's rise") is not the Choir. The longest name wins. Null when it names none. */
export function questPlaceIn(text, places = [], locations = {}) {
  const t = String(text || "").toLowerCase().replace(/[’]/g, "'"); if (!t) return null;
  let best = null, top = 3;
  for (const p of places) for (const n of [...p.words, ...namesOf(p, locations)]) {
    const x = String(n).toLowerCase().replace(/[’]/g, "'"), bare = x.replace(/^the /, ""), say = bare.includes(" ") ? bare : x;
    if (bare.length > top && wholeWordIn(t.split(`${say}'s`).join(" "), say)) { best = p; top = bare.length; }
  }
  return best;
}

/** A line that talks about a place, or means to go there, rather than standing in it. */
const ONLY_SPEAKS = /\b(?:ask|tell|talk|speak|say|explain|describe|question|read|write|learn|hear|listen for|remember|recall|wonder|think|consider|plan|prepare|ready|study|research|look up|find out|search for|news|word of|about|rumou?rs?|before|until|instead|tomorrow|one day|the (?:road|way|journey) to|directions?|far from|away from|send)\b/i;
/** PURE. Does this act take being there for granted? "Step into the drift and sing" does; "ask the mason about the drift" doesn't. */
export function assumesThere(text, places = [], locations = {}) {
  if (ONLY_SPEAKS.test(String(text || ""))) return null;
  return questPlaceIn(text, places, locations);
}

/** A line that stands in a place, rather than one that looks, means or remembers to go there. */
const AFAR = /\b(?:days?|weeks?|months?|miles?|leagues?|valleys?|another|hours?|far|distant|away|until|would|could|might|says?|said|tells?|told|asks?|asked|road to|way to|rumou?rs?)\b/i;
/** PURE. Does this telling stand in the place? It names it, in a sentence that says nothing of distance and isn't somebody talking of it. */
export function standsIn(text, place, locations = {}) {
  return !!place && String(text || "").split(/[.!?]+["”’]?\s+|\n+/).some(s => !AFAR.test(s) && !!questPlaceIn(s, [place], locations));
}
/** ⛔ CCODE-839 — THE STORY HAS BEEN THERE ALREADY. Vell paced the drift's edge and fixed its line, and the step of the quest was done, all from the Heights, before the edge had a place of its own. The map then put it 1.9 days off,
 *  and the next act at it raised a journey to where she stood. A step that the game has accepted, in a telling that stands in its place, says the place is met from here: `q.metAt`. ⛑ Both are needed. A telling alone can be wrong about where it is.
 *  `quest`: the quest with its words; the character's own record of it is what is written. True when something was written. */
export function metHere(character, quest, stage, { here = null, told = "", locations = {} } = {}) {
  const record = arr(character?.quests).find(r => r?.id && r.id === quest?.id), p = placeOfStage(quest, stage, locations); if (!record || !p?.id || !here || p.id === here || p.alsoAt.includes(here)) return false;
  if (!standsIn(told, { name: locations[p.id]?.name || p.id, id: p.id, words: p.words }, locations)) return false;
  record.metAt = { ...(record.metAt || {}), [p.id]: [...arr(record.metAt?.[p.id]), here].slice(-3) };
  return true;
}
/** The same for a game from before this: the last step of an open quest, done in a telling of the scene that is still open. The line the game writes under a step says which telling it was. */
export function metBefore(character, quests, { here = null, locations = {} } = {}) {
  let n = 0;
  for (const q of arr(quests)) {
    const last = arr(q?.completedStages).at(-1); if (!q || q.metAt || q.status !== "active" || !last) continue;
    const line = `✦ ${q.title} (`, t = arr(character?.activeScene?.turns).map(x => String(x?.narration || "")).reverse().find(x => x.includes(line)); if (!t) continue;
    if (metHere(character, q, arr(q.stages).find(s => s.id === last), { here, told: t.slice(0, t.indexOf(line)), locations })) n++;
  }
  return n;
}

/** PURE. Going to `destId`, which no open quest points to: the quest they may have meant, or null. `text`: what they called the place, and not the whole of what they wrote. `shared` when their words are partly that quest's ("Choir-Height", with a quest at the Sunken Choir). */
export function questPointsElsewhere(destId, text, places = [], locations = {}) {
  const now = arr(places).filter(p => p.now);
  if (!now.length || arr(places).some(p => p.id === destId || arr(p.alsoAt).includes(destId))) return null;
  const said = new Set([...words(text), ...words(locations[destId]?.name)].filter(w => !COMMON.has(w)));
  const like = (p) => new Set([p.name, p.title, ...p.words].flatMap(words).filter(w => !COMMON.has(w) && said.has(w))).size, alike = arr(places).filter(like).sort((a, b) => like(b) - like(a))[0] || null;
  return alike ? { ...alike, shared: true } : { ...[...now].sort((a, b) => b.at - a.at)[0], shared: false };
}

const dayWords = (d) => { const n = Number(d), r = n >= 10 ? Math.round(n) : Math.round(n * 10) / 10; return `${r} day${r === 1 ? "" : "s"}`; };
/** PURE. For the GM, under a quest: where it is, what is there, and whether they are. `far(id)`: days to a place by the way they would go, 0 for a step, null when the map can't say. "" when the quest has no place on record. */
export function whereForGM(q, { locations = {}, hereId = null, far = null } = {}) {
  const p = placeOfStage(q, stageNow(q) || arr(q?.stages).at(-1), locations); if (!p) return "";
  if (p.from === "player") return "\n  WHERE: it comes to them. Play it wherever they are.";
  if (p.from === "story") return `\n  WHERE: not settled, and it has to be a real place on the map.${p.there ? ` ${p.there}` : ""} When the story settles it, say which in this quest's "questUpdates" ("place", its whole name) and tag the name.`;
  const name = (id) => locations[id]?.name || id, tag = `[[l:${name(p.id)}|${name(p.id)}]]`, also = p.alsoAt.filter(id => id !== hereId);
  let s = `\n  WHERE: ${tag}${p.site ? `, at ${p.site}` : ""}.${p.words.length ? ` (Also said as ${p.words.map(w => `"${w}"`).join(", ")}.)` : ""}${p.there ? ` There: ${p.there}` : ""}`;
  if (p.id === hereId) return `${s} They are at this place now.`;
  if (p.alsoAt.includes(hereId)) return `${s} It can be met where they are now, too, at ${name(hereId)}.`;
  const d = typeof far === "function" ? far(p.id) : null;
  if (also.length) s += ` It can also be met at ${also.map(name).join(" or ")}.`;
  if (d === 0) return `${s} It is a short way from where they are.`;
  return `${s} ⛔ THEY ARE NOT THERE: ${d ? `it is about ${dayWords(d)} from` : "it is a journey from"} ${name(hereId)}. Nobody reaches it inside a telling, and no choice may have them standing in it. Call it by its name, and let the choices be what can be done from here, or setting out.`;
}

/** PURE. The same for a quest the GM gave itself, which has no stages: " | at X, about 4 days off", or "". */
export function whereShort(q, { locations = {}, hereId = null, far = null } = {}) {
  const id = q?.placeSettled?.id || q?.locationId, real = id ? resolveLocationId(id, locations) : null; if (!real || q.structured) return "";
  const d = real === hereId ? 0 : typeof far === "function" ? far(real) : null;
  return ` | at [[l:${locations[real]?.name || real}|${locations[real]?.name || real}]]${real === hereId ? ", where they are" : d ? `, about ${dayWords(d)} from here` : ""}`;
}

/** PURE. What one telling did with places, for the developer's page. `refs`: the place tags it used; `bad`: the ones that were nowhere; `notes`: [{ how: "ok" | "fixed" | "flag", said }] from the moves, the acts, the choices and the setting. */
export function countPlaces({ refs = [], bad = [], notes = [], locations = {} } = {}) {
  const none = new Set(arr(bad).map(plain)), whole = (r) => { const id = resolveLocationId(r, locations), l = id && locations[id]; return !!l && [id, l.name, ...arr(l.aliases)].some(n => plain(n) === plain(r)); };
  const all = [...arr(refs).map(said => ({ said, how: none.has(plain(said)) ? "flag" : whole(said) ? "ok" : "fixed" })), ...arr(notes)];
  const of = (how) => all.filter(n => n.how === how), say = (l) => [...new Set(l.map(n => String(n.said).slice(0, 60)))].slice(0, 4);
  return { ok: of("ok").length, fixed: of("fixed").length, flag: of("flag").length, ...(of("fixed").length ? { put: say(of("fixed")) } : {}), ...(of("flag").length ? { odd: say(of("flag")) } : {}) };
}
/** The last twenty tellings as one count. null before there is one. Pure. */
export function placesSaid(rows) {
  const l = arr(rows).slice(-20); if (!l.length) return null;
  const sum = (k) => l.reduce((n, r) => n + (Number(r?.[k]) || 0), 0), list = (k) => [...new Set(l.flatMap(r => arr(r?.[k])))].slice(-6);
  return { turns: l.length, ok: sum("ok"), fixed: sum("fixed"), flag: sum("flag"), put: list("put"), odd: list("odd") };
}
