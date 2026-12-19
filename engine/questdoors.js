// engine/questdoors.js — the quest keeper: a quest comes through a door (CCODE-1169; the one list §12, sessions (a) to (d)).
//
// ⛔ ERIK, 2026-12-18: "I don't want all the quests just available to everybody, wherever they are. We probably need… one agent… to know what quests are available and to know the reasons why they might be available to the
// player wherever they are, or maybe based on who they're talking to. They need some sort of people, place, or thing that makes it available."
//
// BEFORE: the Quest Log offered a written quest to anybody next door to it, to anybody who had ever met its giver, and, with no place to go by, to everybody. And the storyteller was never told of one at all: 27 written
// quests, and not one could come up in a conversation. It was a button on a list.
// NOW a quest has DOORS, read from what is written on it: somebody who gives it, somebody who knows of it, the place it starts or stands, a thing that carries it. One that opens here and now can be asked or found; one a
// person only knows of is HEARD OF, and goes in the log as a rumour, with where it starts. ⛔ The keeper says a person CAN ask; whether they DO is theirs, so the storyteller is given the door and not the answer.
//
// ⚠️ PURE. `scene`: `{ locationId, people: [{ id, name }], locations, items, npcs, reasons? }`.

import { isRealQuest, slugify } from "./quests.js";
import { namesMatch, smartClamp } from "./namematch.js";
import { walkingDays } from "./worldmap.js";

const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const num = (v, d = 0) => (v == null || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const said = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
export const DOORS = Object.freeze({ told: 2, wait: 6, rest: 5, cold: -3 });
/** `rules.quests.doors`: "off" is the gate before this. */
export const doorsOn = (rules = {}) => String(rules?.quests?.doors || "live") !== "off";

/** Is this the same place, or the place it stands in, or one that stands in it? Cairngate is Cairnhold's; the next town over is not. Pure. */
export function samePlace(a, b, locations = {}) {
  if (!a || !b) return false; if (a === b) return true; if (locations[a]?.parentId !== b && locations[b]?.parentId !== a) return false;
  const d = walkingDays(locations[a], locations[b]); return d == null || d <= 0.5;   // ⛔ CCODE-1178 (Aevi's P194): Grief House belongs to Wellspring and is nineteen days from it, and its door stood open in the town
}
/** Where a quest starts, and where it stands. */
export const placesOf = (def) => [...new Set([def?.stages?.[0]?.locationId, def?.locationId, ...arr(def?.postedAt).map(p => p?.at || p)].filter(Boolean))];
/** ⛔ EVERY DOOR A QUEST HAS: `[{ kind: "self" | "person" | "place" | "thing", id, name?, how? }]`. A quest with none can't be reached by anybody, and the suite refuses it. Pure. */
export function doorsOf(def, { items = {}, npcs = {}, locations = {} } = {}) {
  if (!def) return []; if (def.boundToCharacter || def.boundToPlayer) return [{ kind: "self", id: def.boundToPlayer || def.boundToCharacter }];
  const start = placesOf(def)[0], out = []; if (def.giver) out.push({ kind: "person", id: def.giver, name: npcs[def.giver]?.name || String(def.giver), how: "gives" });
  for (const k of arr(def.knownBy)) out.push({ kind: "person", id: k.id || k, name: npcs[k.id || k]?.name || k.name || String(k.id || k), how: "knows", ...(k.why ? { why: k.why } : {}) });
  for (const id of placesOf(def)) out.push({ kind: "place", id, name: locations[id]?.name || id });
  for (const it of Object.values(items)) if (arr(it?.opensQuest ? [].concat(it.opensQuest) : []).includes(def.id)) out.push({ kind: "thing", id: it.id, name: it.name });
  // whoever lives where it starts has heard of it, whether or not anybody wrote them down
  if (start) for (const n of Object.values(npcs)) if (n?.id && n.homeLocation && n.id !== def.giver && samePlace(n.homeLocation, start, locations) && !out.some(d => d.kind === "person" && d.id === n.id)) out.push({ kind: "person", id: n.id, name: n.name, how: "knows", near: true });
  return out;
}
/** ⛔ WHY THIS PLAYER: a quest may say whom it would ask (`asks`: `{ traditions: [], standing: { people, least }, afterQuest, note }`). Never a door of its own: only whether an open one asks, or only lets them hear. Pure. */
export function wouldAsk(def, character = {}) {
  const a = def?.asks; if (!a) return { ok: true }; const dom = Object.values(character.domains || {}), own = arr(a.traditions).some(t => dom.includes(t)), stands = a.standing?.people && num(character.peopleDisposition?.[a.standing.people]) >= num(a.standing.least, 1), did = a.afterQuest && arr(character.quests).some(q => q.id === slugify(a.afterQuest) && ["resolved", "completed"].includes(q.status));
  return own || stands || did ? { ok: true } : { ok: false, why: said(a.note) || "they would ask somebody they have more reason to trust" };
}
const inScene = (d, people) => people.some(p => p && (p.id === d.id || (d.name && p.name && namesMatch(p.name, d.name))));
/** ⛔ THE DOORS OPEN HERE AND NOW, to this character: `[{ def, door, opens: "ask" | "hear", why? }]`, one for each quest, the widest. Nothing with no place and nobody by: there is no offer to everybody. Pure. */
export function openDoors(character, catalog = [], scene = {}) {
  const { locationId = null, people = [], items = {}, npcs = {}, locations = {} } = scene, have = new Set(arr(character?.quests).map(q => q.id)), arcs = new Set(arr(character?.quests).map(q => q.arcId).filter(Boolean)), out = [];
  for (const def of arr(catalog).filter(isRealQuest)) {
    if (have.has(slugify(def.id)) || (def.arcId && arcs.has(def.arcId))) continue;
    if (def.boundToCharacter || def.boundToPlayer) { if ((def.boundToCharacter && character?.name && namesMatch(character.name, def.boundToCharacter)) || (def.boundToPlayer && character?.playerKey && character.playerKey === def.boundToPlayer)) out.push({ def, door: { kind: "self", id: character.id || null }, opens: "ask" }); continue; }
    const reason = wouldAsk(def, character), found = [];
    for (const d of doorsOf(def, { items, npcs, locations })) {
      if (d.kind === "person" && inScene(d, people)) { const cold = num(character?.npcRegistry?.[d.id]?.relationship) <= DOORS.cold; if (cold) continue; found.push({ door: d, opens: d.how === "gives" && reason.ok ? "ask" : "hear", ...(d.how === "gives" && !reason.ok ? { why: reason.why } : {}) }); }
      else if (d.kind === "place" && samePlace(locationId, d.id, locations)) found.push({ door: d, opens: reason.ok ? "ask" : "hear", ...(reason.ok ? {} : { why: reason.why }) });
      else if (d.kind === "thing" && arr(character?.inventory).some(i => i?.id === d.id || i?.defId === d.id || (i?.name && d.name && said(i.name).toLowerCase() === d.name.toLowerCase()))) found.push({ door: d, opens: "ask" });
    }
    const rank = (f) => (f.opens === "ask" ? 0 : 10) + { person: 0, thing: 1, place: 2 }[f.door.kind] + (f.door.near ? 1 : 0); found.sort((a, b) => rank(a) - rank(b));
    if (found[0]) out.push({ def, ...found[0] });
  }
  return out;
}
/** The door, in words, for the log. Pure. */
export function doorSaid(o) {
  const d = o.door; if (d.kind === "self") return "It is yours."; if (d.kind === "thing") return `It's in what you're carrying: ${d.name}.`; if (d.kind === "place") return `It's here, at ${d.name}.`; return d.how === "gives" ? `${d.name} is here, and it's theirs to ask.` : `${d.name} is here, and has heard of it.`;
}
/** What they have only heard of, still to be reached: `[{ def, by, day }]`. Pure. */
export function heardOf(character, catalog = []) { const H = character?.questsHeard || {}, have = new Set(arr(character?.quests).map(q => q.id)); return arr(catalog).filter(d => d?.id && H[d.id] && !have.has(slugify(d.id))).map(def => ({ def, ...H[def.id] })); }
/** They have heard of it. Changes `character`. → true the first time. */
export function hear(character, def, { by = null, day = null } = {}) { if (!def?.id || character?.questsHeard?.[def.id]) return false; character.questsHeard = Object.fromEntries([...Object.entries(character.questsHeard || {}), [def.id, { ...(by ? { by } : {}), ...(day != null ? { day } : {}) }]].slice(-40)); return true; }
/** Did a telling speak of it: its name, what people there call it, or who gives it together with where it is? Pure. */
export function spokenOf(def, text, { npcs = {}, locations = {} } = {}) {
  const t = said(text).toLowerCase(), has = (s) => { const k = said(s).toLowerCase().replace(/^the /, ""); return k.length > 5 && t.includes(k); }; if (has(def?.name)) return true; if (arr(def?.calledHere).some(c => /\s/.test(said(c).replace(/^the /i, "")) && has(c))) return true;
  const giver = npcs[def?.giver]?.name, at = placesOf(def).map(id => locations[id]?.name).filter(Boolean); return !!giver && has(giver) && at.some(has);
}

/* ═════ THE STORYTELLER ═════ */
/** Which doors it is told of on this beat: the widest first, two at most, and one that has been told and left alone waits longer each time. Changes `character.questDoors`. */
export function doorsToTell(character, open = [], { beat = 0 } = {}) {
  const D = character.questDoors = character.questDoors || {}, due = open.filter(o => o.door.kind !== "self").filter(o => { const t = D[o.def.id]; return !t || (t.n < DOORS.rest && beat - t.beat >= DOORS.wait * t.n); }).sort((a, b) => (a.opens === "ask" ? 0 : 1) - (b.opens === "ask" ? 0 : 1) || (D[a.def.id]?.n || 0) - (D[b.def.id]?.n || 0)).slice(0, DOORS.told);
  return due;
}
export function doorsTold(character, due = [], { beat = 0 } = {}) { const D = character.questDoors = character.questDoors || {}; for (const o of due) D[o.def.id] = { n: num(D[o.def.id]?.n) + 1, beat }; const keys = Object.keys(D); if (keys.length > 60) for (const k of keys.slice(0, keys.length - 60)) delete D[k]; }
/** What is said of them. Null when no door is open. Pure. */
export function doorsForGM(due = [], character = {}, { locations = {} } = {}) {
  if (!due.length) return null; const me = character.name || "the character", reg = character.npcRegistry || {}, where = (def) => locations[placesOf(def)[0]]?.name || "where it happened", about = (def) => `${smartClamp(said(def.premise).replace(/[⛔⚠️⛑✅]/g, "").trim(), 420)}${def.stakes ? ` If nobody does: ${smartClamp(said(def.stakes).replace(/[⛔⚠️⛑✅]/g, "").trim(), 220)}` : ""}`;
  return due.map(o => { const { def, door } = o, rel = num(reg[door.id]?.relationship);
    if (o.opens === "hear") return door.kind === "person" ? `- ${door.name} HAS HEARD OF THIS (${def.id}): ${about(def)} It starts at ${where(def)}.${o.why ? ` It is theirs to ask, and they wouldn't ask ${me} yet: ${o.why}.` : " It isn't theirs to ask."} If talk goes near it, let them say what people say, in their own words, and no more than they'd know. Then send questUpdates {"op":"heard","questId":"${def.id}"}.`
      : `- WORD OF THIS IS ABOUT HERE (${def.id}): ${about(def)} Nobody would put it in ${me}'s hands yet: ${o.why || "they don't know them"}. If it comes up, send questUpdates {"op":"heard","questId":"${def.id}"}.`;
    const door1 = door.kind === "person" ? `${door.name}, WHO IS HERE, COULD ASK THIS OF ${me} (${def.id})` : door.kind === "thing" ? `${door.name}, WHICH ${me} CARRIES, LEADS TO THIS (${def.id})` : `THIS IS TO BE FOUND HERE (${def.id})`;
    const going = o.standing && (o.standing.who.length || o.standing.stage) ? ` IT IS ALREADY GOING ON: ${o.standing.who.length ? `${o.standing.who.join(" and ")} took it up before them` : "others have been at it"}, and it stands now at this: ${said(arr(def.stages)[Math.min(o.standing.stage, arr(def.stages).length - 1)]?.objective || "its beginning")} ${me} would come into it there, not at the start. Let that show.` : "";   // CCODE-1170
    return `- ${door1}: ${about(def)}${going} ${door.kind === "person" ? `Whether they ask, and when, is theirs: how they see ${me} (${rel > 5 ? "close" : rel > 1 ? "warmly" : rel < 0 ? "warily" : "as somebody new"}), and whether it's the moment. Never as a list, never out of nowhere.` : "Let it be come upon, in what is seen or said here, when the scene has room for it."} If ${me} takes it on, send questUpdates {"op":"take","questId":"${def.id}"}; the game has the quest written, with its parts and endings, so never write one of your own for it.`; }).join("\n");
}
/** ⛔ WHAT CAME BACK ABOUT A WRITTEN QUEST: taken (only through a door that asks), or heard of. A written quest is never made a second time as one of the storyteller's own. Changes the character through `start` and `hear`.
 *  → `{ rest, notes, refused }`: the updates that are somebody else's to apply. */
export function settleDoorOps(character, updates = [], { catalog = [], open = [], day = null, start = () => ({ ok: false }), by = null } = {}) {
  const rest = [], notes = [], refused = [], find = (u) => arr(catalog).find(d => d?.id && (d.id === u.questId || slugify(d.id) === slugify(u.questId || "") || (u.title && namesMatch(d.name, u.title)))) || null;
  for (const u of arr(updates)) {
    const op = String(u.op || "").toLowerCase(), def = ["take", "start", "heard"].includes(op) ? find(u) : null; if (!def) { if (op !== "take" && op !== "heard") rest.push(u); else refused.push(`"${op}" "${u.questId || u.title || "nothing"}": no written quest goes by that`); continue; }
    if (arr(character.quests).some(q => q.id === slugify(def.id))) { if (op === "start") rest.push(u); continue; }
    const o = open.find(x => x.def.id === def.id);
    if (op !== "heard" && o?.opens === "ask") { const r = start(def); if (r?.ok) { notes.push(`New quest: ${def.name}`); if (character.questsHeard) delete character.questsHeard[def.id]; } else refused.push(`"${def.name}" could not be taken up: ${r?.why || "it isn't open"}`); continue; }
    if (hear(character, def, { by: by || (o?.door.kind === "person" ? o.door.name : null), day })) notes.push(`Heard of: ${def.name}`);
    if (op !== "heard") refused.push(`"${def.name}" can't be taken up from here: nobody and nothing here opens it. ${character.name || "The character"} has heard of it, and it is in their log as that`);
  }
  return { rest, notes, refused };
}
