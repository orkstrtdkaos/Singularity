// engine/release.js — a character, let go into the world as a person of it (CCODE-1157).
//
// ⛔ ERIK, 2026-12-18: "an option to release unplayed characters into the world... if a player doesn't want to play them any more.. or even if they just want to create new NPCs... they could do the entire
// character build and then release those characters as NPCs.. they can meet them as they grow and even party up and take them on as followers, or follow them." And: "This is why everything needs a character sheet."
//
// WHAT THIS IS: the character's own sheet becomes a person's record, the same kind every person in the world has: level, body, crafts at the ranks they hold, what they made themselves, how they look. The player
// says where they settle, what they want, what they fear and how they talk. It goes into the shared world through the one door everything grown goes through (`promoteInto`), and every game has them from its next read.
// The character's save is kept, and can be taken up again.
//
// ⚠️ PURE: no storage, no page, no model. Nothing here is made up for them: a line nobody wrote stays empty, except a fear, which every person in the world must have and which is said plainly.

import { smartClamp } from "./namematch.js";
import { isMinorSubject } from "./art.js";
import { slugify } from "./quests.js";
import { tierOf } from "./npcsheet.js";
import { ensureCanonStore, findCanonCollision, promoteInto } from "./canon.js";

const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const num = (v, d = 0) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : d);
const said = (v, most = 400) => smartClamp(String(v || "").replace(/\s+/g, " ").trim(), most);
const copy = (x) => (x == null ? undefined : JSON.parse(JSON.stringify(x)));
/** How real somebody is who was played: far above anybody made up in passing, and under the people the world was written with. */
export const RELEASED_WEIGHT = 40;

/** Whether a character can be let go now, and why not in plain words. Pure. */
export function canRelease(c, { shared = true } = {}) {
  const no = (why) => ({ ok: false, why });
  if (!c?.id || !String(c.name || "").trim()) return no("they have no name yet");
  if (c.released) return no(`${c.name} already lives in the world`);
  if (c.status === "dead") return no(`${c.name} is dead, and has to come back first`);
  if (c.carriedFrom?.characterId) return no(`${c.name} is already a person in ${c.carriedFrom.name || "somebody"}'s story`);
  if (c.sharedSceneId) return no(`${c.name} is in a shared scene. Leave it first`);
  if (c.activeEncounter && !c.activeEncounter.over) return no(`${c.name} is in the middle of something. Finish it first`);
  if (!shared) return no("this needs the shared world. Set up sync in Settings first");
  return { ok: true };
}

/** What the page starts with: the player's own words about them, from the record. Nothing invented. Pure. */
export function releaseDraft(c, { backgroundName = "" } = {}) {
  const b = c?.bio || {}, why = said(b.motivation, 300), theirs = why && why !== said(c?.whyHere, 300) && !/^you\b/i.test(why) ? why : "";   // the line every character of a people arrives with is the game's, not a want of theirs
  return { role: said(b.livelihood, 160) || said(backgroundName, 80), wants: theirs, fears: said(b.fears, 200), voice: said(b.personality, 300), days: said(b.hobbies, 200), knows: deedsTold(c).join("\n") };
}
/** The three things they did that weighed most: what people could hear from them. */
export function deedsTold(c, { most = 3 } = {}) {
  return arr(c?.deeds).filter(d => d.description && !d.secret && !d.hidden).sort((a, b) => Math.abs(num(b.weight)) - Math.abs(num(a.weight))).slice(0, most).map(d => said(d.description, 180));
}
/** Where they could settle: where they stand, where they began, and places they know, only ones everybody's world has. `locations`: the content's own. Pure. → `[{ id, name }]` */
export function homesFor(c, locations = {}, { most = 14, days = null } = {}) {
  const out = [], add = (id) => { let l = locations?.[id]; for (let n = 0; l && n < 4 && (l._gen || l.generated); n++) l = locations?.[l.parentId]; if (l?.id && l.name && !l._gen && !l.supersededBy && !out.some(o => o.id === l.id)) out.push({ id: l.id, name: l.name }); };
  add(c?.currentLocationId); add(c?.startingLocation); for (const k of arr(c?.knownPlaces).slice().reverse()) add(typeof k === "string" ? k : k.id || k.locationId);
  // somebody made to be let go knows one place: the towns nearest to it are offered as well, nearest first (the world is wide: two lie within a fortnight of Millbrook). `days(a, b)`: the walk between two places
  const from = locations?.[out[0]?.id]; if (days && from && out.length < most) for (const x of Object.values(locations).filter(l => l?.id !== from.id && !l.parentId && arr(l.tags).some(t => LIVED_IN.test(t)) && num(l.dangerLevel, 0) < 3).map(l => ({ l, d: days(from, l) })).filter(x => Number.isFinite(x.d)).sort((a, b) => a.d - b.d)) add(x.l.id);
  return out.slice(0, most);
}
const LIVED_IN = /^(?:village|town|city|settlement|hamlet|harbou?r|port|market|outpost|trade|crossroads)$/i;
/** ⛔ THE PERSON. `told`: what the player wrote on the page. `home`: the place's record. Pure → a record in the world's own shape for people, with `_gen` saying whose they were. */
export function personFrom(c, { told = {}, home = null, worldDay = null, rating = null, catalog = {}, cfg = {} } = {}) {
  const mine = Object.fromEntries(Object.entries(c.customAbilities || {}).filter(([k]) => arr(c.abilities).some(a => a.abilityId === k))), clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && !v.length)));
  const spectrum = {}; for (const [k, v] of Object.entries(c.alignment || {})) if (Number.isFinite(Number(v)) && Math.abs(v) >= 0.02) spectrum[k] = Math.round(Math.max(-1, Math.min(1, Number(v))) * 100) / 100;
  return clean({ schemaVersion: 1, id: slugify(c.name), name: c.name, role: said(told.role, 200) || "somebody who has been about in the world", homeLocation: home?.id || null, communityId: home?.communityId || null, spectrum, level: Math.max(1, Math.round(num(c.level, 1))), tier: tierOf(num(c.level, 1), { cfg }),   // their standing, or a smith of level 34 is "a rung under" somebody of 13
   
    subAttributes: copy(c.subAttributes), abilities: arr(c.abilities).filter(a => catalog[a.abilityId] || mine[a.abilityId]).map(a => ({ abilityId: a.abilityId, level: Math.max(1, Math.min(3, Math.round(num(a.level, 1)))) })), ownCrafts: Object.keys(mine).length ? copy(mine) : undefined,
    domains: copy(c.domains), people: c.people, sex: c.sex, gender: c.gender, pronouns: c.pronouns, age: c.age, ...(isMinorSubject(c) ? { isMinor: true } : {}), appearance: said(c.form, 600) || said(c.appearance, 600) || said(c.bio?.appearance, 600), image: c.portrait,
    wants: said(told.wants, 300) || "to see what comes next", fears: said(told.fears, 240) || "being forgotten", voiceHints: said(told.voice, 400), dailyPattern: said(told.days, 300), knowledge: String(told.knows || "").split("\n").map(x => said(x, 200)).filter(Boolean).slice(0, 8),
    history: said(c.bio?.story, 700), gear: arr(c.inventory).filter(i => i.name && (i.kind === "weapon" || i.kind === "armor" || i.equipped || i.customName)).slice(0, 6).map(i => i.customName || i.name), releasedFrom: { characterId: c.id, worldDay }, mintedWorldDay: worldDay,   // they grow from the day they were let go
    _gen: { type: "npc", birthWeight: RELEASED_WEIGHT, ...(rating ? { rating } : {}), provenance: { playerKey: c.playerKey || null, characterId: c.id, locationId: home?.id || null, worldDay, why: "played by somebody, and let go into the world" } } });
}

/** Into the shared store, for the merge: nobody is let go over somebody who is already there. Changes `store`. → `{ ok, why?, store }` */
export function settleIn(store, person, { authored = {}, worldDay = null } = {}) {
  ensureCanonStore(store); const met = findCanonCollision("npc", person.name, { canon: store.entities, authored });
  if (met && met.record?.releasedFrom?.characterId !== person.releasedFrom?.characterId) return { ok: false, why: `somebody called ${met.record?.name || person.name} already lives in the world`, store };
  if (store.entities[person.id] && store.entities[person.id].releasedFrom?.characterId !== person.releasedFrom?.characterId) return { ok: false, why: `somebody called ${store.entities[person.id].name} already lives in the world`, store };
  if (met) delete store.entities[met.id];   // the same one, let go again: the newer record stands
  promoteInto(store, [{ record: person, weight: RELEASED_WEIGHT }], { authored, worldDay });
  return { ok: !!store.entities[person.id], store };
}
/** Out of it again, when their player takes them up: only their own. Changes `store`. → whether anybody went. */
export function takeOut(store, characterId) {
  ensureCanonStore(store); let went = false; for (const [k, e] of Object.entries(store.entities)) if (e?.releasedFrom?.characterId === characterId) { delete store.entities[k]; went = true; }
  return went;
}
/** The news of somebody who has settled, once in each game. `told`: that game's list of ids. Changes `told`. Pure. */
export function settledNews(view = [], told = [], { selfId = null, locations = {} } = {}) {
  const out = [];
  for (const v of arr(view)) { const r = v.record || v, from = r?.releasedFrom; if (!from?.characterId || from.characterId === selfId || told.includes(r.id)) continue; told.push(r.id); out.push({ text: `${r.name}, ${r.role}, has settled at ${locations?.[r.homeLocation]?.name || "a place of their own"}.`, section: "world" }); }
  return out;
}

/** THE ASK for the lines the player left empty. → `{ system, user }`; the answer is read by `readFill`. Pure. */
export function fillAsk(c, told = {}, { home = null, ratingLine = "" } = {}) {
  const have = Object.entries(told).filter(([, v]) => said(v)), b = c.bio || {};
  return { system: `You write the people of SINGULARITY, a fantasy world where a few still carry old crafts. A player is letting a character of theirs go, to live in the world as a person anybody may meet. From the character's record, write the lines that are missing. Keep every word the player has written and contradict none of it. Invent no events, no relatives and no secrets: only what follows from the record. Plain, concrete, particular. ${said(ratingLine) || "Keep it within a PG-13 ceiling."}
Reply with ONLY JSON: {"role":"what they do, under 14 words","wants":"one thing they want, concrete","fears":"one thing they fear, concrete","voice":"how they talk, in one or two sentences","days":"what somebody would find them doing on an ordinary day","knows":["up to three things they could tell a stranger, each from the record"]}`,
    user: [`NAME: ${c.name}${c.pronouns ? ` (${c.pronouns})` : c.sex ? ` (${c.sex})` : ""}. Level ${num(c.level, 1)}.`, home ? `WHERE THEY SETTLE: ${home.name}. ${said(home.descriptionSeed || home.appearance, 240)}` : "", `THEIR STORY: ${["hometown", "residence", "livelihood", "hobbies", "motivation", "story", "personality"].filter(k => said(b[k])).map(k => `${k}: ${said(b[k], 500)}`).join(" | ") || "nothing is written"}`,
      deedsTold(c, { most: 5 }).length ? `WHAT THEY DID: ${deedsTold(c, { most: 5 }).join("; ")}` : "", have.length ? `WHAT THE PLAYER HAS WRITTEN (keep it, word for word):\n${have.map(([k, v]) => `- ${k}: ${said(v, 400)}`).join("\n")}` : "The player has written nothing here yet."].filter(Boolean).join("\n\n") };
}
/** The blanks filled, and only the blanks. Pure. */
export function readFill(got, told = {}) {
  const g = got && typeof got === "object" ? got : {}, out = { ...told };
  for (const k of ["role", "wants", "fears", "voice", "days"]) if (!said(out[k]) && typeof g[k] === "string") out[k] = said(g[k], 400);
  if (!said(out.knows)) out.knows = (Array.isArray(g.knows) ? g.knows : []).filter(x => typeof x === "string").slice(0, 3).map(x => said(x, 200)).join("\n");
  return out;
}
