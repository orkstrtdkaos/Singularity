// engine/creator.js — something new, made whole and told to everybody (CCODE-1171; the one list §11 (a) to (c), and §12 (e) and (g)).
//
// ⛔ ERIK, 2026-12-18: "We need a creator and generator agents. When something new is needed in the game… the creator figures out what it is, what it needs (maybe multiple new things) and passes it to the creators who create
// those things then back to the others who need to know they exist and are tracked and used." And of quests: "the quest owner agent should have a library of quest types, and they should know what the current written out quests
// are, and all those hooks… find the right one, to adapt and generate."
//
// BEFORE: 27 written quests, and from today one that is finished is finished for everybody. And 502 seeds for more, written into 115 people and 112 places ("Someone is walking the Horizon roads faster than the roads allow, and
// Aro knows the difference"), that nothing ever grew: the storyteller was handed a place's as colour.
// NOW a quest that is needed starts from one of those. The CREATOR plans it: which shape of story, what is really going on, who it takes, with the people already there before anybody new. The QUEST KEEPER writes it, after the
// written quest of that shape. Whoever is missing is made, as anybody is made. ⛔ It is all checked, and filed as ONE change into the one world (`world/quests/made.json`), where every game finds it behind its doors.
//
// ⚠️ PURE. The app makes the calls, off the turn. Nothing made decides an outcome; nobody under age is put in one; no player's character is ever named in one; a place is always one that is already there; and it is
// always written so the youngest at the table can play it, because it is filed for everybody.

import { smartClamp, namesMatch } from "./namematch.js";
import { slugify } from "./quests.js";
import { howAlike } from "./nextstory.js";
import { placesOf } from "./questdoors.js";
import { SEXUAL_MARKERS, HARD_INTENSITY_MARKERS } from "./canon.js";
import { isMinorSubject } from "./art.js";

export const MADE_FILE = "world/quests/made.json";
const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const num = (v, d = 0) => (v == null || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const said = (v, most = 400) => smartClamp(String(v ?? "").replace(/[⛔⚠️⛑⚑✅]/g, "").replace(/\s+/g, " ").trim(), most);
export const MAKE = Object.freeze({ planned: 36, apart: 2.5, newPeople: 2, near: 4, least: 6, far: 30, active: 2, beats: 30, days: 1, openMine: 2, alike: 0.38 });
/** `rules.create.door`: "off" makes nothing new this way. */
export const creating = (rules = {}) => String(rules?.create?.door || "live") === "live";

/* ═════ THE LIBRARY ═════ the shapes the written quests come in, each with the one it is drawn from. A shape whose exemplar isn't loaded is left out. */
export const SHAPES = Object.freeze([
  ["rescue", "somebody can still be brought back, and somebody else would rather they weren't", "before_the_salt"], ["race", "two sides after one thing, and whoever gets there first acts first", "the_salt_for_the_tithe_lord"], ["record", "something written down, or struck out, that somebody needs kept quiet", "the_edge_district_ledger"],
  ["witness", "a deal or a wrong that only holds if it is said in front of people", "the_take_that_stops_her"], ["mercy", "a thing that has to be ended, and the one who should do it can't", "the_stag_that_wont_die"], ["source", "something is going wrong, and the cause is upstream of where it shows", "the_water_gone_wrong"],
  ["patient", "somebody is in trouble in a way that is not what they say it is", "the_patient_who_is_not_sick_enough"], ["between", "two peoples or two houses, both with a case, and the player in the middle", "the_moot_that_will_not_end"], ["maker", "somebody made something, or is making it, and won't or can't stop", "the_maker_who_would_not_stop"], ["hold", "a place or a people to be kept through something that is coming", "the_tenth_season"],
].map(([id, what, like]) => Object.freeze({ id, what, like })));
export const libraryOf = (quests = []) => SHAPES.map(s => ({ ...s, exemplar: arr(quests).find(q => q.id === s.like) || null })).filter(s => s.exemplar);

/** Every made quest is for every player, whoever's game it was made in. */
const FOR_ALL = "It is for every player, the youngest included: danger, grief and death can be real in it, and nothing is gory, sexual, or cruel for its own sake.";

/* ═════ WHERE ONE CAN START ═════ */
/** Who and what is near enough for one quest: every place within four days by the way they would go, gates and all, and never fewer than the six nearest. `days`: `{ id: days }`. Pure → `[{ id, days }]`, the nearest first. */
export function nearEnough(days = {}) { const all = Object.entries(days).filter(([, d]) => d != null && Number.isFinite(Number(d)) && d <= MAKE.far).map(([id, d]) => ({ id, days: Number(d) })).sort((a, b) => a.days - b.days); return all.filter((x, i) => x.days <= MAKE.near || i < MAKE.least); }
const seedKey = (from, text) => `${from}:${slugify(String(text).slice(0, 60))}`;
const telling = (t) => new Set(String(t || "").toLowerCase().replace(/[^\p{L}]+/gu, " ").split(" ").filter(w => w.length > 3).map(w => w.replace(/(?:ing|ed|es|s)$/, "")));
/** ⛔ DOES A QUEST THAT IS ALREADY THERE ANSWER THIS? Then that one is handed back, and no second is made. It does when they share the words that tell one quest from another: "nobody", "asking" and "wrong" are in half of them.
 *  Three such words, and a third of all the need has. Pure → the quest, or null. */
export function answeredBy(text, quests = []) {
  const Q = arr(quests).map(q => ({ q, w: telling([q.name, q.premise, q.stakes, ...arr(q.calledHere)].join(" ")) })), w = [...telling(said(text, 500))].filter(x => Q.filter(y => y.w.has(x)).length <= 2); if (!w.length) return null;
  const best = Q.map(y => ({ q: y.q, n: w.filter(x => y.w.has(x)).length })).sort((a, b) => b.n - a.n)[0]; return best && best.n >= 3 && best.n / w.length >= 1 / 3 ? best.q : null;
}
/** Every seed near here (`near`, from `nearEnough`) that nothing has grown from yet and no written quest answers, the nearest first: `[{ key, kind: "person" | "place" | "ripple", id, name, at, days, text }]`. Pure. */
export function seedsNear(near = [], { npcs = {}, locations = {}, made = {}, quests = [], ripples = [] } = {}) {
  const grown = new Set(Object.values(made).map(m => m?.seed).filter(Boolean)), spoken = spokenFor(quests, npcs), out = [], dist = Object.fromEntries(near.map(n => [n.id, n.days]));
  const add = (kind, id, name, at, list) => { const d = dist[at]; if (d == null) return; for (const t of arr(list)) { const text = said(t, 500), key = seedKey(id, text); if (text.length > 24 && !grown.has(key) && !answeredBy(text, quests)) out.push({ key, kind, id, name, at, days: d, text }); } };
  for (const n of Object.values(npcs)) if (n?.id && n.homeLocation && locations[n.homeLocation] && !spoken.has(n.id) && !/^(?:dead|departed)/i.test(n.status || "") && !isMinorSubject(n)) add("person", n.id, n.name, n.homeLocation, n.questSeeds);
  for (const l of Object.values(locations)) if (l?.id && l.name && !l._gen) add("place", l.id, l.name, l.id, l.questSeeds);
  for (const r of arr(ripples)) add("ripple", r.id, r.name, r.at, [r.text]);   // CCODE-1172: what an ending left behind it
  return out.sort((a, b) => a.days - b.days || (a.kind === "person" ? 0 : 1) - (b.kind === "person" ? 0 : 1));
}
/** ⛔ IS ONE NEEDED? Not many on their hands, none open here to take up, some time since the last this game made, and not two of its own waiting untouched. Never in the middle of anything. `asked`: the storyteller has come on one, which needs only that they aren't full up and none was made today. Pure. */
export function questNeeded(character, { open = [], made = {}, world = {}, key = null, beat = 0, worldDay = 0, busy = false, asked = false } = {}) {
  if (busy || character?.status === "dead") return { ok: false, why: "busy" }; const active = arr(character?.quests).filter(q => q.status === "active" && q.structured && !/_personal_arc$/.test(String(q.arcId || ""))).length;
  if (active >= MAKE.active + (asked ? 1 : 0)) return { ok: false, why: "enough on their hands" }; if (!asked && arr(open).some(o => o.opens === "ask" && o.door?.kind !== "self")) return { ok: false, why: "one is open here" };
  const M = character?.questMade || {}; if (M.beat != null && ((!asked && beat - M.beat < MAKE.beats) || worldDay - num(M.day, -9) < MAKE.days)) return { ok: false, why: "not so soon" };
  const waiting = Object.values(made).filter(m => m?.madeBy?.key === key && !world?.[slugify(m.def?.id)]).length; if (waiting >= MAKE.openMine) return { ok: false, why: "two of theirs are waiting" };
  return { ok: true };
}
/** ⛔ WHOSE STORY IS ALREADY BEING TOLD. Somebody a quest is about, by id or by name, isn't put into a second: what is written of them would be contradicted. Pure → a Set of ids. */
export function spokenFor(quests = [], npcs = {}) {
  const out = new Set(), all = arr(quests).map(q => [q.name, q.premise, q.stakes, q.truth, ...arr(q.stages).flatMap(s => [s.objective, s.there, s.change, s.truth]), ...arr(q.outcomes).flatMap(o => [o.summary, ...arr(o.narration)])].join(" ")).join(" ");
  for (const q of arr(quests)) { for (const id of [q.giver, ...arr(q.knownBy).map(k => k.id || k), ...arr(q.outcomes).flatMap(o => arr(o.effects).map(e => e.npc))]) if (id) out.add(id); }
  for (const n of Object.values(npcs)) { const own = String(n?.name || "").split(",")[0].trim(); if (n?.id && own.length > 4 && (all.includes(own) || (own.split(" ").length === 2 && all.includes(own.split(" ")[0]) && own.split(" ")[0].length > 4 && !/^(?:The|Elder|Warden|Keeper|Brother|Sister|Master|Mother|Father)$/.test(own.split(" ")[0])))) out.add(n.id); }
  return out;
}
/** Does the seed say that they come to whoever it is for? ("She comes to find them, begging them to prove her wrong.") Pure. */
export const comesToYou = (text) => /\b(?:she|he|they|it) (?:comes?|has come|have come|walks?|rides?) (?:to (?:find|see|ask|you|them|the player)|looking|for (?:you|them))/i.test(String(text || ""));
/** Which seed: one of the few nearest, by a roll that is handed in, and somebody's before a place's when both are as near. ⛔ CCODE-1178 (Aevi's P194): what is days away is only for when nothing nearer is left, unless they come to you; and then it begins
 *  where you are (`here`), not at the far end of the road they walked. Pure. */
export function pickSeed(seeds = [], rng = Math.random, here = null) {
  const by = arr(seeds).map(s => (here && s.kind === "person" && s.days > 0.5 && comesToYou(s.text) ? { ...s, home: s.at, at: here, days: 0, comes: true } : s)), close = by.filter(s => s.days <= MAKE.near), first = (close.length ? close : by).sort((a, b) => a.days - b.days).slice(0, 8);
  return first.length ? first[Math.floor(rng() * first.length) % first.length] : null;
}

/* ═════ THE PLAN ═════ */
const own = (n) => n?.pronouns || ({ female: "she/her", male: "he/him" })[n?.sex] || "";
const who = (n) => `${n.id}: ${n.name}${own(n) ? ` (${own(n)})` : ""}${n.role ? `, ${said(n.role, 80)}` : ""}${n.want || n.wants ? `; wants ${said(n.want || (Array.isArray(n.wants) ? n.wants[0] : n.wants), 110)}` : ""}`;
/** THE CREATOR'S ASK. `need`: a seed, or `{ text }` from the storyteller. `people`, `places`: who and what is already near, as records. Pure → `{ system, user }`. */
export function planAsk(need, { people = [], places = [], far = {}, library = [], peoples = [], feed = [], again = null } = {}) {
  return { system: `You plan a quest for a shared fantasy world of many players. You don't write it yet. You decide what it is, and who and what it takes.
A quest is not an errand: if nobody does it, somebody pays. It has something true underneath that the player is there to work out, and no ending that costs nobody anything.
USE WHO IS ALREADY THERE. Every part somebody plays goes to a person on the list if one of them could play it. Make somebody new only when nobody fits, two at most, and call them by their part everywhere. Whoever is on the list is as they are written there: if the story needs somebody ill, hurt, missing or dead, and their line doesn't say so, that is somebody new. Places are only ever ones on the list, and within a day or two of each other.
Reply with ONLY JSON: {"shape":"one of the shapes","name":"a short title, three to six words","heart":"one sentence: what is wrong, and for whom","truth":"what is really going on, which nobody says at the start","pays":"who pays if nobody acts, and how","giver":"the id of the person who would ask, from the list","parts":[{"as":"the part they play (the one who took it; the witness)","id":"an id from the list, or null when they are new","brief":"only when new: who they are, what they want, a grown person, in two sentences, and no name (they are named when they are made)","at":"a place id"}],"places":["two to four place ids, in the order the story goes"],"ends":["two or three ways it can end, and who is worse off in each"]}
${FOR_ALL}`,
    user: [`WHAT IT GROWS FROM: ${need.name ? `${need.name}${need.kind === "place" ? " (a place)" : ""}: ` : ""}"${said(need.text, 500)}"${need.comes ? ` ${need.name} has come all the way to ${places.find(p => p.id === need.at)?.name || need.at} for it, and the story begins there.` : ""}`, library.length ? `SHAPES:\n${library.map(s => `- ${s.id}: ${s.what}`).join("\n")}` : "", people.length ? `PEOPLE ALREADY THERE (by id):\n${people.slice(0, 24).map(who).map(x => `- ${x}`).join("\n")}` : "", places.length ? `PLACES (by id, the nearest first):\n${places.slice(0, 12).map(l => `- ${l.id}: ${l.name}${far[l.id] >= 0.5 ? ` (${Math.round(far[l.id])} ${Math.round(far[l.id]) === 1 ? "day" : "days"} away)` : ""}. ${said(l.appearance || l.descriptionSeed, 130)}`).join("\n")}` : "", peoples.length ? `PEOPLES HEREABOUTS: ${peoples.join(", ")}` : "", feed.length ? `TRUE IN THE WORLD NOW (nothing in it may say otherwise):\n${feed.map(x => `- ${x}`).join("\n")}` : "", again ? `⛔ YOUR LAST TRY WAS SENT BACK: ${again}` : ""].filter(Boolean).join("\n\n") };
}
const words = (t) => new Set(String(t || "").toLowerCase().replace(/[^\p{L}]+/gu, " ").split(" ").filter(w => w.length > 4));
/** ⛔ THE PLAN, CHECKED: every id is real; nobody new is made where somebody there already does that work; nobody is a child; the places are ones that are there. What can be put right is. Pure → `{ ok, plan, faults }`. */
export function checkPlan(raw, { people = [], places = [], library = [], need = {}, between = null } = {}) {
  const faults = [], P = new Map(people.map(p => [p.id, p])), L = new Map(places.map(p => [p.id, p])); if (!raw || typeof raw !== "object") return { ok: false, plan: null, faults: ["no plan came back"] };
  const shape = library.find(s => s.id === String(raw.shape || "").toLowerCase()) || library[0] || null, said4 = arr(raw.places).filter(id => L.has(id)).slice(0, 4), first = need.at && L.has(need.at) ? need.at : said4[0] || places[0]?.id || null;
  // ⛔ CCODE-1178 (Aevi's P194): the first quest this made had its first part nineteen days from its second, and five days to do it in. Its places are ones that can be walked between while it is going on
  const apart = (id) => (id === first || typeof between !== "function" ? 0 : between(first, id)), at = said4.filter(id => { const d = apart(id); return d == null || d <= MAKE.apart; });
  const giver = P.has(raw.giver) ? raw.giver : need.kind === "person" && P.has(need.id) ? need.id : null; let fresh = 0; const used = new Set([giver]), parts = [];
  for (const p of arr(raw.parts).slice(0, 6)) {
    if (p.id && P.has(p.id)) { if (!used.has(p.id)) { used.add(p.id); parts.push({ as: said(p.as, 90), id: p.id, name: P.get(p.id).name }); } continue; }
    const brief = said(p.brief, 320); if (!brief) continue; const w = words(`${p.as} ${brief}`), fits = people.find(x => !used.has(x.id) && x.role && [...words(x.role)].filter(k => w.has(k)).length >= 2);
    if (fits) { used.add(fits.id); parts.push({ as: said(p.as, 90), id: fits.id, name: fits.name, instead: true }); continue; }
    if (isMinorSubject({ description: brief, role: p.as })) { faults.push("somebody in it is a child"); continue; } if (fresh >= MAKE.newPeople) continue; fresh++; parts.push({ as: said(p.as, 90), key: `new${fresh}`, brief, at: L.has(p.at) ? p.at : first });
  }
  if (!giver) faults.push("nobody on the list would ask it"); if (!first) faults.push("it has no place"); for (const k of ["heart", "truth", "pays"]) if (said(raw[k]).length < 16) faults.push(`it doesn't say its ${k === "pays" ? "cost: who pays if nobody acts" : k}`); if (arr(raw.ends).length < 2) faults.push("it has fewer than two ways to end");
  return { ok: !faults.length, faults, plan: { shape: shape?.id || null, name: said(raw.name, 70), heart: said(raw.heart), truth: said(raw.truth), pays: said(raw.pays), giver, parts, places: [...new Set([first, ...at].filter(Boolean))].slice(0, 4), ends: arr(raw.ends).map(e => said(e, 260).replace(/\b[Tt]he player(?:'s)?\b/g, (x) => (/'s$/.test(x) ? "their" : "whoever takes it up"))).slice(0, 3) } };
}

/* ═════ THE QUEST KEEPER WRITES IT ═════ */
const LASTS = ["npc_state", "disposition", "codex_fact", "world_event", "ally", "person"];
const slim = (q) => ({ name: q.name, axis: q.axis, premise: said(unshout(q.premise), 900), stakes: said(unshout(q.stakes), 500), stages: arr(q.stages).slice(0, 5).map(s => ({ title: said(s.title, 90), objective: said(s.objective, 260), condition: said(s.condition, 220), change: said(s.change, 200), locationId: s.locationId, site: s.site, there: said(s.there, 160) })), routes: (Array.isArray(q.routes) ? q.routes : Object.values(q.routes || {})).slice(0, 3).map(r => said(r, 160)), outcomes: arr(q.outcomes).slice(0, 3).map(o => ({ name: o.name, summary: said(o.summary, 200), narration: arr(o.narration).slice(0, 2).map(n => said(n, 200)), effects: arr(o.effects).filter(e => LASTS.includes(e.type)).slice(0, 3) })) });
/** THE ASK. `people`: everybody in the plan, the new ones already made. `again`: why the last try was sent back. Pure → `{ system, user }`. */
export function questAsk(plan, { people = [], places = [], exemplar = null, axes = [], peoples = [], feed = [], between = null, again = null } = {}) {
  const roles = plan.parts.map(p => { const n = people.find(x => x.id === p.id) || {}; return `- ${p.id}: ${n.name || p.name}${own(n) ? ` (${own(n)})` : ""}, ${said(n.role, 80)}. In this: ${p.as}.${n.want || n.wants ? ` Wants ${said(n.want || (Array.isArray(n.wants) ? n.wants[0] : n.wants), 120)}.` : ""}`; }), g = people.find(x => x.id === plan.giver) || {};
  return { system: `You write quests for a shared fantasy world. A quest here is played over many scenes by a storyteller who improvises: you give the bones, exact and particular, and leave room.
THE LAW
- If nobody does it, somebody pays, and the stakes say who.
- Each stage needs what the one before it produced: a name, a thing, somebody's word. If stage three could be done first, write it again.
- An objective says what to DO, to whom and where, in words a player could say aloud. It never gives away what they are there to find out: that is the truth, and it goes only in "truth".
- "change" is what is different once the stage is done, stated plainly.
- No ending is clean. Somebody is worse off in each, and it is somebody else each time.
- The premise and the stakes say what is wrong as somebody there would say it, who hasn't worked it out. What causes it, and what would mend it, is in "truth" and nowhere before it is found.
- Set no number of days, and say nothing of how far anything is: people take their own time here, and the map knows the roads. What happens if it is left can be close; it waits for whoever is on it.
- The people in it are as they are written. Never say that one of them is ill, hurt or dying now unless it says so here.
- Force, guile and care all get somewhere, to different ends.
- A quest may turn on one thing somebody can hold: a ledger, a key, a coat. If this one does, name it, and say where it is when the story begins.
- Plain words. Concrete things. Nothing cosmic. Nobody's fate is decided before the player acts. Never speak of "the player" or of any player's character by name: write "you", or nobody.
Reply with ONLY JSON, in this form: {"name","axis","traditions":["people ids"],"premise":"three or four sentences: what is wrong, who is asking and why they can't do it themselves","stakes","truth","thing":{"name":"what it is called, two words or more","what":"what it is and how it looks, in a sentence or two, with nothing of the truth","at":"a place id"} or null,"image":"one sentence a painter could work from: the place, the light, who is there and what they are doing, no names","knownBy":[{"id":"somebody else in it who would speak of it to a stranger","why":"why they would, in a few words"}],"calledHere":["what people there call the place it starts, when they have a name of their own for it, of two words or more"],"stages":[{"title","objective","condition","change","locationId","site":"the spot in that place","there":"who or what is found there"}],"routes":["three ways at it: what you could do and what it would cost"],"outcomes":[{"name","summary","narration":["one or two sentences each"],"effects":[...]}]}
Three to five stages. Two or three outcomes. Each outcome has two to four effects, from these only: {"type":"npc_state","npc":"id","state":"a word or two","note":"why"}, {"type":"person","npc":"id","delta":-3..3}, {"type":"ally","npc":"id","note":"why"}, {"type":"disposition","people":"people id","delta":-2..2}, {"type":"codex_fact","topic":"a_slug","fact":"one sentence"}, {"type":"xp","amount":20..60}.
${FOR_ALL}`,
    user: [`THE PLAN\nName: ${plan.name}\nWhat is wrong: ${plan.heart}\nWhat is really going on: ${plan.truth}\nWho pays if nobody acts: ${plan.pays}\nHow it can end: ${plan.ends.join(" / ")}`, `WHO ASKS: ${plan.giver}: ${g.name || ""}${own(g) ? ` (${own(g)})` : ""}, ${said(g.role, 90)}. ${said(typeof g.description === "string" ? g.description : g.want || (Array.isArray(g.wants) ? `Wants ${g.wants.slice(0, 2).join(", and ")}.` : g.wants), 260)}${g.voiceHints ? ` How they talk: ${said(Array.isArray(g.voiceHints) ? g.voiceHints.join("; ") : g.voiceHints, 160)}` : ""}`, roles.length ? `WHO ELSE IS IN IT:\n${roles.join("\n")}` : "",
      `IT BEGINS AT ${plan.places[0]}: whoever asks is there now, and so is the first stage.\nPLACES (use only these ids): ${plan.places.map(id => { const l = places.find(x => x.id === id) || {}; return `${id} (${l.name || id}: ${said(l.appearance || l.descriptionSeed, 160)})`; }).join("; ")}${typeof between === "function" && plan.places.length > 1 ? `\nTHE ROADS BETWEEN THEM: ${plan.places.slice(1).map(id => { const d = between(plan.places[0], id); return d == null ? null : `${plan.places[0]} to ${id}, ${d < 0.5 ? "a short walk" : `about ${Math.max(1, Math.round(d))} ${Math.round(d) > 1 ? "days" : "day"}`}`; }).filter(Boolean).join("; ")}` : ""}`, axes.length ? `AXES (choose one): ${axes.join(", ")}` : "", peoples.length ? `PEOPLE IDS: ${peoples.join(", ")}` : "", exemplar ? `A WRITTEN QUEST OF THIS SHAPE, for its form and its quality; take nothing from its story:\n${JSON.stringify(slim(exemplar))}` : "", feed.length ? `TRUE IN THE WORLD NOW (nothing in it may say otherwise):\n${feed.map(x => `- ${x}`).join("\n")}` : "", again ? `⛔ YOUR LAST TRY WAS SENT BACK: ${again}` : ""].filter(Boolean).join("\n\n") };
}
const PLAIN = new Set("a an and are as at be been but by for from had has have she her him his if in into is it its of on or that the their them then there these they this to was were what when which who will with you your not no one own more most very".split(" "));
/** ⛔ DOES THE OPEN PART SAY THE HIDDEN PART? `run` of the truth's own words in a row is saying it: four, as the content check has it (CCODE-458). Pure → the words, or null. */
export function givesAway(truth, open, run = 4) {
  const w = (t) => String(t || "").toLowerCase().replace(/['’]s\b/g, "").replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter(x => x && !PLAIN.has(x)), A = w(truth), B = ` ${w(open).join(" ")} `;
  for (let i = 0; i + run <= A.length; i++) { const g = A.slice(i, i + run).join(" "); if (B.includes(` ${g} `)) return g; } return null;
}
const LIGHT = new Set("that this with from have been were they them their there would could should which when what where into only before after again more than then also just nobody somebody anybody asks asked asking because those already true herself himself themself while latest first back home found tell told knows know does done made make take come came goes gone being against other others every never ever between without through under over".split(" "));
const tells = (t) => new Set(String(t || "").toLowerCase().replace(/[^\p{L}]+/gu, " ").split(" ").filter(w => w.length > 3 && !LIGHT.has(w)).map(w => w.replace(/(?:ing|ed|es|s)$/, ""))), sentences = (t) => String(t || "").split(/(?<=[.!?])\s+/);
/** ⛔ DOES THE OPENING GIVE THE ANSWER, in other words? One sentence of it shares five telling words with one sentence of the truth ("a marsh-chill that could be broken with bark and cold water"). `known`: what the opening is about anyway, names and all.
 *  Good quests share four at most. Pure → the sentence, or null. (CCODE-1178, Aevi's P194) */
export function tellsTheAnswer(truth, open, known = "") {
  const k = tells(known), T = sentences(truth).map(a => [...tells(a)].filter(w => !k.has(w))); return sentences(open).find(b => { const B = tells(b); return T.some(a => a.filter(w => B.has(w)).length >= 5); }) || null;
}
const COUNT = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7 }, N = "(\\d+|one|two|three|four|five|six|seven|eight|nine|ten)";
/** The fewest days an opening gives anybody to do it in, or null when it sets none. Pure. */
export function daysGiven(text) {
  const t = String(text || "").toLowerCase(), out = []; for (const m of t.matchAll(new RegExp(`\\b(?:in|within|has|have|only|about|perhaps|before)\\s+(?:about\\s+|perhaps\\s+|only\\s+|the\\s+)?${N}\\s+(?:more\\s+)?(?:days?|nights?|mornings?)\\b`, "g"))) out.push(COUNT[m[1]] || Number(m[1]));
  for (const m of t.matchAll(/\b(?:on|by|before) the (first|second|third|fourth|fifth|sixth|seventh) (?:day|night|morning)\b/g)) out.push(COUNT[m[1]]); return out.length ? Math.min(...out) : null;
}
const FAR = new RegExp(`\\b${N}\\s+(?:days?|hours?|weeks?)(?:['’]s?)?\\s+(?:away|off|from(?! (?:now|then|today|tonight))|ride|walk|road|journey)\\b`, "i");
/** A line shouted at whoever reads it ("THE NUMBER IS REAL.") is a note between writers, copied. Pure → the text without it. */
export const unshout = (t) => String(t || "").replace(/(^|[.!?]\s+)(?:[A-Z][A-Z'’-]*[,;]?\s+){2,}[A-Z][A-Z'’-]+[.!?:]\s*/g, "$1").trim();
/** ⛔ THE QUEST, CHECKED: it has a cost, a chain of stages in real places, endings that last, and a giver; it names no player's character; it isn't one that is already written. What can be put right is. Pure → `{ ok, def, faults }`. */
export function checkQuest(raw, plan, { people = [], places = [], quests = [], axes = [], peoples = [], never = [], region = null, madeIds = [], items = {}, between = null } = {}) {
  const faults = [], P = new Set(people.map(p => p.id)), L = new Set(plan.places.filter(id => places.some(p => p.id === id))), T = new Set(peoples); if (!raw || typeof raw !== "object") return { ok: false, def: null, faults: ["nothing came back"] };
  raw = JSON.parse(JSON.stringify(raw), (k, v) => (typeof v === "string" ? unshout(v) : v));
  const name = said(raw.name || plan.name, 70), first = plan.places[0]; let id = `made_${slugify(name).replace(/-/g, "_").slice(0, 44)}`; for (let n = 2; quests.some(q => q.id === id) || madeIds.includes(id); n++) id = `${id.replace(/_\d+$/, "")}_${n}`;
  const stages = arr(raw.stages).slice(0, 5).map((s, i) => ({ id: `s${i + 1}`, locationId: L.has(s.locationId) ? s.locationId : first, ...(said(s.site, 120) ? { site: said(s.site, 120) } : {}), ...(said(s.there, 220) ? { there: said(s.there, 220) } : {}), title: said(s.title, 110) || `Part ${i + 1}`, objective: said(s.objective, 420), condition: said(s.condition, 320), change: said(s.change, 320), imagePrompt: said([s.title, s.there, s.site].map(x => said(x).replace(/[.\s]+$/, "")).filter(Boolean).join(". "), 400) }));
  const outcomes = arr(raw.outcomes).slice(0, 3).map(o => ({ id: slugify(said(o.name, 50)).replace(/-/g, "_"), name: said(o.name, 60), summary: said(o.summary, 300), imagePrompt: said(`${o.name}: ${o.summary}`, 400), narration: arr([].concat(o.narration || [])).map(n => said(n, 320)).slice(0, 3), effects: arr(o.effects).map(e => {
    if (e.type === "npc_state" && P.has(e.npc) && said(e.state)) return { type: "npc_state", npc: e.npc, state: said(e.state, 40), note: said(e.note, 160) }; if (e.type === "person" && P.has(e.npc) && num(e.delta)) return { type: "person", npc: e.npc, delta: Math.max(-3, Math.min(3, Math.round(num(e.delta)))) };
    if (e.type === "ally" && P.has(e.npc)) return { type: "ally", npc: e.npc, note: said(e.note, 160) }; if (e.type === "disposition" && T.has(e.people) && num(e.delta)) return { type: "disposition", people: e.people, delta: Math.max(-2, Math.min(2, Math.round(num(e.delta)))) };
    if (e.type === "codex_fact" && said(e.fact).length > 12) return { type: "codex_fact", topic: slugify(said(e.topic || name, 50)).replace(/-/g, "_"), fact: said(e.fact, 300) }; if (e.type === "xp") return { type: "xp", amount: Math.max(20, Math.min(60, Math.round(num(e.amount, 30)))) }; return null; }).filter(Boolean).slice(0, 4) })).filter(o => o.name);
  const def = { id, name, region: region || "valley", tier: "local", giver: plan.giver, axis: axes.includes(raw.axis) ? raw.axis : axes[0] || "death_life", traditions: arr(raw.traditions).filter(t => T.has(t)).slice(0, 4), locationId: stages[0]?.locationId || first, calledHere: arr(raw.calledHere).map(c => said(c, 60)).filter(c => /\s/.test(c)).slice(0, 2), knownBy: arr(raw.knownBy).map(k => (typeof k === "string" ? { id: k } : k)).filter(k => P.has(k.id) && k.id !== plan.giver).slice(0, 4).map(k => (said(k.why) ? { id: k.id, why: said(k.why, 160) } : k.id)), premise: said(raw.premise, 1200), stakes: said(raw.stakes, 600), truth: said(raw.truth || plan.truth, 600), stages, routes: arr(Array.isArray(raw.routes) ? raw.routes : Object.values(raw.routes || {})).map(r => said(typeof r === "string" ? r : r?.text || "", 420)).filter(Boolean).slice(0, 3), outcomes, shape: plan.shape, ...(said(raw.image).length > 30 ? { image: said(raw.image, 420) } : {}), _made: true };
  // CCODE-1176: the one thing it turns on, when it turns on one. Left out when it is nobody's to hold, gives the truth away, or is something there already
  const t = raw.thing, tn = said(t?.name, 60), tw = said(t?.what, 300); if (/\s/.test(tn) && tw.length >= 20 && !givesAway(def.truth, `${tn} ${tw}`) && !SEXUAL_MARKERS.test(tw) && !Object.values(items || {}).some(i => namesMatch(i?.name, tn))) def.thing = { id: `thing_${slugify(tn).replace(/-/g, "_").slice(0, 40)}`, name: tn, what: tw, at: L.has(t.at) ? t.at : def.locationId };
  if (name.split(" ").length < 2) faults.push("its name is one word"); if (def.premise.length < 80) faults.push("the premise is thin"); if (def.stakes.length < 30) faults.push("the stakes don't say who pays");
  if (stages.length < 3) faults.push("it has fewer than three stages"); if (stages.some(s => s.objective.length < 20 || !s.condition)) faults.push("a stage doesn't say what to do, or when it's done"); if (new Set(stages.map(s => s.objective.toLowerCase())).size < stages.length) faults.push("two stages are the same");
  if (outcomes.length < 2) faults.push("it has fewer than two endings"); if (outcomes.some(o => !o.effects.some(e => LASTS.includes(e.type)))) faults.push("an ending changes nothing that lasts, or names people and peoples that aren't there"); if (!def.giver || !P.has(def.giver)) faults.push("nobody asks it"); if (!placesOf(def).length) faults.push("it has no place");
  const all = [def.premise, def.stakes, ...stages.flatMap(s => [s.title, s.objective, s.change, s.there]), ...outcomes.flatMap(o => [o.name, o.summary, ...o.narration])].join(" "), open = [def.premise, def.stakes, ...stages.map(s => s.objective)].join(" ");
  const first1 = (n) => String(n || "").split(/\s+/)[0].replace(/[^\p{L}]/gu, ""), theirs = new Set(people.flatMap(p => String(p.name || "").split(/\s+/)));   // somebody in it may share a first name with a player's character
  if (never.some(n => n && (all.includes(n) && /\s/.test(n) || (!theirs.has(first1(n)) && new RegExp(`\\b${first1(n)}\\b`, "u").test(all))))) faults.push("it names a player's character. Write \"you\", or nobody"); if (SEXUAL_MARKERS.test(all) || HARD_INTENSITY_MARKERS.test(all)) faults.push("it isn't fit for every player"); if (/\bthe player\b/i.test(all)) faults.push("it speaks of \"the player\"");
  // CCODE-1176: what a player reads before they have earned it. What a stage changes and how it ends are the earned part, and say plainly what was found: two good quests of two were being sent back for that
  const away = [...[def.premise, def.stakes, ...def.routes, ...stages.map(s => s.title)].map(t => givesAway(def.truth, t)), ...stages.map(s => givesAway(def.truth, s.objective, 5))].find(Boolean); if (away) faults.push(`it says the truth out loud: "${away}". Only "truth" may hold it`);
  // ⛔ CCODE-1178 (Aevi's P194): the first one made for anybody gave five days and a six-day ride, and told the cure in its first paragraph
  const known = [plan.name, plan.heart, name, ...people.map(p => p.name)].join(" "), told = [def.premise, def.stakes, stages[0]?.objective, ...def.routes].map(t => tellsTheAnswer(def.truth, t, known)).find(Boolean); if (told) faults.push(`it gives the answer before it is found: "${smartClamp(told, 160)}" Say only what somebody there would say who hasn't worked it out`);
  const walk = typeof between === "function" ? stages.slice(1).reduce((n, s, i) => n + (Number(between(stages[i].locationId, s.locationId)) || 0), 0) : 0, given = daysGiven([def.premise, def.stakes, ...stages.map(s => `${s.objective} ${s.condition}`)].join(" ")); if (given != null && given < walk * 2 + 1) faults.push(`it gives ${given} ${given === 1 ? "day" : "days"}, and its parts are ${Math.round(walk)} days' road apart. Set no number of days`);
  const far = [def.premise, def.stakes, ...stages.flatMap(s => [s.objective, s.condition])].map(t => FAR.exec(t)?.[0]).find(Boolean); if (far) faults.push(`it says how far something is ("${far}"). Leave that to the map`);
  const like = quests.find(q => namesMatch(q.name, name) || howAlike([q.premise, ...arr(q.stages).map(s => s.objective)].join(" "), open) >= MAKE.alike); if (like) faults.push(`it is "${like.name}" again`);
  return { ok: !faults.length, def, faults };
}

/* ═════ THE REGISTRAR ═════ */
/** ⛔ ONE CHANGE: the quest, and everybody made for it, on one record, with what it was made for, by whom and when. Pure. */
export function filedAs(def, { people = [], need = {}, by = {}, worldDay = null, at = null } = {}) {
  return { def, people: people.map(p => { const { _gen, regard, history, ...rest } = p; return { ...rest, madeFor: def.id }; }), ...(def.thing ? { items: [{ id: def.thing.id, name: def.thing.name, kind: "misc", bonusTags: [], description: def.thing.what, consumable: false, worth: "useful", opensQuest: def.id, madeFor: def.id }] } : {}), seed: need.key || null, madeFor: said(need.text, 300), from: need.id ? { kind: need.kind, id: need.id, name: need.name } : null, madeBy: { key: by.key || null, name: by.name || null }, day: worldDay, at };
}
/** Two games' files made one: the first written of each stands. Pure. */
export const mergeMade = (mine = {}, theirs = {}) => ({ ...mine, ...theirs });
/** ⛔ TOLD: what every game does with the file when it reads it: the quests join the written ones, behind their doors; the people are people of the world, and the thing it turns on is a thing of the game, which opens it for whoever holds it; and the seed each grew from is no longer offered as one. Nothing already
 *  there is written over. Changes `content`. → `{ quests, people }`, how many were new. */
export function takeIn(made = {}, content = {}) {
  let quests = 0, people = 0; content.quests = content.quests || []; content.npcs = content.npcs || {};
  for (const m of Object.values(made || {})) { if (!m?.def?.id) continue; const from = m.from?.kind === "place" ? content.locations?.[m.from.id] : content.npcs[m.from?.id]; if (m.seed && arr(from?.questSeeds).length) from.questSeeds = from.questSeeds.filter(t => seedKey(m.from.id, said(t, 500)) !== m.seed);
    for (const p of arr(m.people)) if (p.id && !content.npcs[p.id]) { content.npcs[p.id] = { ...p, _canon: { type: "npc", entityId: p.id, tier: "canonical" } }; people++; } for (const it of arr(m.items)) if (it.id && content.items && !content.items[it.id]) content.items[it.id] = { ...it }; if (!content.quests.some(q => q.id === m.def.id)) { content.quests.push({ ...m.def, _made: true }); quests++; } }
  return { quests, people };
}
/** What nobody has touched in a month of the world's days: `[{ id, name, day }]`, for the developer's page. Pure. */
export const unused = (made = {}, world = {}, worldDay = 0, after = 30) => Object.values(made).filter(m => m?.def && !world?.[slugify(m.def.id)] && worldDay - num(m.day, worldDay) >= after).map(m => ({ id: m.def.id, name: m.def.name, day: m.day }));
