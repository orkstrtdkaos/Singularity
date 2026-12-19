// engine/ripples.js — what an ending changes for other people (CCODE-1172; the one list §11 (c), the ripple maker).
//
// ⛔ ERIK, 2026-12-18: "When something new is needed in the game. Person, object, place, skill, quest, ripple…" and of quests: "It's an opportunity for plot to develop in the game, through players."
//
// BEFORE: when a quest was seen through, every other game heard one line: who, and how it ended. What it did to the place it happened in was told only in the game that did it.
// NOW an ending leaves one to three RIPPLES: something somebody near there would see, hear or find, some days after. What the author wrote into the ending goes first (its `world_event` effects); where there is nothing, the
// ripple maker is asked once, by the game that ended it. They go on the quest's one record. On its day each is true for everybody: it is in the digest every mind and the storyteller reads, where it is; it is news to
// whoever is near; and a new quest can grow from it.
//
// ⚠️ PURE. A ripple decides nothing for anybody who plays, kills nobody, and never names who ended the quest.

import { smartClamp } from "./namematch.js";
import { slugify } from "./quests.js";
import { howAlike } from "./nextstory.js";
import { placesOf } from "./questdoors.js";
import { worldsOwn } from "./questworld.js";
import { SEXUAL_MARKERS, HARD_INTENSITY_MARKERS } from "./canon.js";

const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const num = (v, d = 0) => (v == null || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const said = (v, most = 260) => smartClamp(String(v ?? "").replace(/\s+/g, " ").trim(), most);
export const RIPPLE = Object.freeze({ most: 3, soonest: 1, latest: 20, lasts: 60, tries: 3 });
/** Endings from before this build have had their say: nothing is asked of them. */
const RIPPLES_SINCE = "2026-12-19T00:00:00Z";
const endingOf = (def, rec) => { const o = arr(def?.outcomes).find(x => x.id === rec?.finished?.outcome || x.name === rec?.finished?.name); return o || null; };
const put = (questId, list, day) => list.slice(0, RIPPLE.most).map((x, i) => ({ id: `${questId}~${i + 1}`, text: x.text, at: x.at, ...(x.who?.length ? { who: x.who } : {}), day: day + x.after, size: x.size, ...(x.authored ? { authored: true } : {}) }));

/** What the author already wrote of it: the ending's own events, on the days it gives them. One that speaks to whoever ended it ("it reaches you later") is theirs, and is told to the ripple maker. Pure → the ripples, or an empty list. */
export function writtenRipples(def, rec) {
  const at = placesOf(def)[0] || null, o = endingOf(def, rec); if (!o || !at) return [];
  return put(slugify(def.id), arr(o.effects).filter(e => e.type === "world_event" && said(e.text).length > 20 && !/\byou(?:rs?|rself)?\b/i.test(e.text)).map(e => ({ text: said(e.text), at, after: Math.max(0, num(e.delayDays)), size: 2, authored: true })), num(rec.finished?.day));
}
/** ⛔ THE ENDINGS THIS GAME OWES RIPPLES FOR: ones it made, since this build, with none on the record yet, and not asked for too often. Pure → the quests' definitions. */
export function owedRipples(world = {}, defs = [], { key = null, tries = {} } = {}) {
  return arr(defs).filter(d => { const r = world?.[slugify(d.id)]; return worldsOwn(d) && r?.finished && r.finished.by === key && String(r.finished.at || "") >= RIPPLES_SINCE && !r.ripples && num(tries[r.id]) < RIPPLE.tries; });
}
/** THE RIPPLE MAKER'S ASK. `people`, `places`: who and what is near where it happened, as records; `feed`: what is true in the world now. Pure → `{ system, user }`. */
export function rippleAsk(def, rec, { people = [], places = [], feed = [] } = {}) {
  const o = endingOf(def, rec) || {}, told = [o.summary, ...arr(o.narration), ...arr(o.effects).map(e => e.note || e.fact || e.text).filter(Boolean)].map(t => said(t, 300)).filter(Boolean);
  return { system: `Something has ended in a shared fantasy world of many players. You say what it changes, in the days after, for people who weren't there: what one of them would see, hear, or find.
One to three. Each is one plain sentence about one concrete thing: a price, a shut door, an empty stall, a song nobody sings now, a light where there was none.
- Each comes from what happened, and the first is close by and soon. A later one is further off, or is what the first one led to.
- At least one is trouble for somebody, small or not, that a stranger could one day help with.
- Never say who ended it. Say "somebody", or nobody.
- Nobody dies of it. Nothing is asked of anybody, and nothing is settled for good.
Reply with ONLY JSON: {"ripples":[{"text":"the sentence","at":"a place id from the list","who":["ids of people it touches"],"after":"days from now, 1 to 20","size":"1 known there, 2 known all round there, 3 known everywhere"}]}
It is for every player, the youngest included.`,
    user: [`WHAT IT WAS: ${def.name}. ${said(def.premise, 700)}`, `HOW IT ENDED: ${o.name || rec?.finished?.name || "it was seen through"}. ${told.join(" ")}`, places.length ? `PLACES:\n${places.slice(0, 10).map(l => `- ${l.id}: ${l.name}. ${said(l.appearance || l.descriptionSeed, 110)}`).join("\n")}` : "", people.length ? `PEOPLE THERE:\n${people.slice(0, 14).map(p => `- ${p.id}: ${p.name}${p.role ? `, ${said(p.role, 70)}` : ""}`).join("\n")}` : "", feed.length ? `TRUE IN THE WORLD NOW:\n${feed.map(f => `- ${f}`).join("\n")}` : ""].filter(Boolean).join("\n\n") };
}
/** ⛔ WHAT COMES BACK, CHECKED: real places and people, within twenty days, fit for everybody; none names a player's character, says another again, or has somebody die. Pure → the ripples. */
export function checkRipples(raw, def, rec, { people = [], places = [], never = [] } = {}) {
  const L = new Set(places.map(p => p.id)), P = new Set(people.map(p => p.id)), home = placesOf(def).find(id => L.has(id)) || placesOf(def)[0] || null, out = [], first = [...arr(never), rec?.finished?.byName].map(n => String(n || "").split(/\s+/)[0].replace(/[^\p{L}]/gu, "")).filter(n => n.length > 2);
  for (const x of arr(raw?.ripples)) {
    const text = said(x?.text); if (text.length < 20 || SEXUAL_MARKERS.test(text) || HARD_INTENSITY_MARKERS.test(text) || /\b(?:dies|died|is dead|was killed|the player)\b/i.test(text) || first.some(n => new RegExp(`\\b${n}\\b`, "u").test(text) && !people.some(p => String(p.name).split(/\s+/).includes(n))) || out.some(o => howAlike(o.text, text) > 0.6)) continue;
    const at = L.has(x.at) ? x.at : home; if (!at) continue; out.push({ text, at, who: arr(x.who).filter(id => P.has(id)).slice(0, 4), after: Math.max(RIPPLE.soonest, Math.min(RIPPLE.latest, Math.round(num(x.after, 3)))), size: Math.max(1, Math.min(3, Math.round(num(x.size, 1)))) });
  }
  return put(slugify(def.id), out.sort((a, b) => a.after - b.after), num(rec?.finished?.day));
}
/** ⛔ WHAT HAS SPREAD BY NOW: every ripple whose day has come, for two months after. Pure → `[{ id, text, at, who, day, size, quest, authored, by }]`, the newest first. */
export function ripplesNow(world = {}, worldDay = 0) {
  return Object.values(world || {}).flatMap(r => arr(r?.ripples).filter(x => x.day <= worldDay && worldDay - x.day <= RIPPLE.lasts).map(x => ({ ...x, quest: r.id, by: r.finished?.by || null }))).sort((a, b) => b.day - a.day);
}
/** Is it known where somebody stands: there, all round there, or everywhere. Pure. */
export function reaches(x, at, locations = {}) { const reg = (id) => locations?.[id]?.regionId || locations?.[id]?.region || null; return num(x?.size) >= 3 || x?.at === at || (num(x?.size) >= 2 && !!reg(x.at) && reg(x.at) === reg(at)); }
/** …and what the storyteller is told of them where the character stands, among the world's events. Pure → `[{ eventId, summaryForGM }]`. */
export function ripplesForGM(world = {}, { at = null, locations = {}, worldDay = 0, most = 3 } = {}) {
  return ripplesNow(world, worldDay).filter(x => reaches(x, at, locations)).slice(0, most).map(x => ({ eventId: x.id, summaryForGM: `Lately, ${x.at === at ? "here" : `at ${locations?.[x.at]?.name || "another place"}`}, and people here know it: ${x.text}` }));
}
/** The news of them, once in each game, to whoever is near enough to hear (`reaches`). One too far off waits until they are near. What the author wrote is already told in the game that ended it. Changes `told`. */
export function rippleNews(world = {}, told = {}, { worldDay = 0, selfKey = null, at = null, locations = {}, max = 2 } = {}) {
  const out = []; for (const x of ripplesNow(world, worldDay)) { if (told[x.id] || out.length >= max) continue; if (x.authored && x.by === selfKey) { told[x.id] = true; continue; } if (!reaches(x, at, locations)) continue; told[x.id] = true; out.push({ text: x.text, section: "world" }); }
  return out;
}
/** …and as seeds a new quest can grow from, where they happened: `[{ id, kind: "ripple", name, at, text }]`. Pure. */
export const rippleSeeds = (world = {}, worldDay = 0, locations = {}) => ripplesNow(world, worldDay).filter(x => locations?.[x.at]).map(x => ({ id: x.id, kind: "ripple", name: locations[x.at].name, at: x.at, text: x.text }));
