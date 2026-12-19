// engine/carryon.js — carrying on as one of your own people (CCODE-1156).
//
// ⛔ ERIK, 2026-12-18: "You can even pick up a quest with a different character to try to resurrect your other one." And then: "I was actually thinking the same thing, so we both arrived at letting them
// pick up and play a companion. If they are able to resurrect the main player they get to choose which character they play that session, otherwise the other becomes an npc." And: "playing as a companion
// would be interesting. This is why everything needs a character sheet."
//
// WHAT THIS IS: when your character is in the dark (threshold.js), somebody who was theirs can be picked up and played: the sheet the game already gives that person becomes a character's, they stand where it
// happened, they know who they knew, and they have one quest. `carriedFrom` on the new character says whom they carry on for and which person they are. Afterwards both can be played, and in each one's story the
// other is a person, at the level they have been played to.
//
// ⚠️ PURE: no storage and no page. The app hands in the sheet and the crafts, makes the character's saves, and starts the scene.

import { isMinorSubject } from "./art.js";

import { smartClamp } from "./namematch.js";

const num = (v, d = 0) => (v == null || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const said = (v) => (typeof v === "string" ? v.trim() : "");
/** The world's own figures are not anybody's to pick up: they belong to every game. */
const WORLDS = new Set(["epic", "legendary", "mythic"]);

/** WHO COULD BE PICKED UP: the people who walked with them, the closest first. Grown people with a body of their own; never an animal, a child, somebody dead, or one of the world's own figures.
 *  `rows`: `[{ id, name, rec, bond, person, level }]`, the app's reading of companions and company. Pure. */
export function whoCarriesOn(rows = [], { most = 4 } = {}) {
  return arr(rows).filter(r => r.id && r.rec && r.person !== false && !/^(?:dead|departed)/i.test(said(r.rec.status)) && !WORLDS.has(said(r.rec.tier).toLowerCase()) && !isMinorSubject(r.rec) && num(r.level, 1) > 0)
    .sort((a, b) => num(b.bond) - num(a.bond) || num(b.level) - num(a.level)).slice(0, most);
}

/** The dead one, as the person they are to whoever carries on: closest of anybody, dead, at the depth the fall says, and tied to the fall so a reach for them is a reach for the player's own character. Pure. */
export function theOneWhoFell(dead, { bond = 6, fallKey = null, worldDay = null } = {}) {
  const ds = dead?.deathState || {};
  return { id: `pc-${dead.id}`, name: dead.name, role: said(dead.background) ? `the one you walked with, ${dead.background}` : "the one you walked with", description: said(dead.form) || said(dead.appearance) || said(dead.bio?.appearance) || "",
    ...(dead.form || dead.appearance ? { appearance: said(dead.appearance) || said(dead.form) } : {}), gender: dead.gender || null, pronouns: dead.pronouns || null, sex: dead.sex || null, age: dead.age ?? null, domains: dead.domains || null, level: num(dead.level, 1),
    image: dead.portrait || null, relationship: Math.max(1, Math.min(10, num(bond, 6))), met: Math.max(10, Math.min(80, Math.round(num(dead.actionCount, 40) / 2))), status: "dead", playedLevel: num(dead.level, 1), playerCharacter: { id: dead.id, fallKey },
    deathState: { diedDay: ds.diedDay ?? worldDay, bodyStatus: ds.bodyStatus || "intact", cause: ds.cause || null, sealed: !!ds.sealed, under: ds.under || 1, fellAt: ds.fellAt || null }, firstMet: { day: 1, worldDay: null }, knownFacts: [], history: [], lastSeen: { locationId: dead.currentLocationId || null, day: dead.clock?.day ?? null } };
}

const CARRY = ["name", "role", "title", "fullName", "trueName", "nameRevealed", "aliases", "description", "appearance", "gender", "pronouns", "sex", "age", "people", "peopleSource", "domains", "domainsSource", "tier", "level", "image", "imagePinned", "abilities", "ownCrafts", "skillsObserved", "playedLevel", "statusNote", "status"];
/** The people they both know, as whoever carries on knows them: those who walked together at half of what they were to the dead one, the rest of the people met most as faces they have seen. ⛔ What anybody
 *  privately thinks of the dead one (their mind, their regard, what they were told) stays in that story. Pure. → `{ registry, company }` */
export function whoTheyKnow(dead, selfId, { most = 16 } = {}) {
  const reg = dead?.npcRegistry || {}, walked = new Set([...arr(dead?.company).filter(e => !e.leftDay).map(e => String(e.npcId)), ...arr(dead?.companions).map(c => String(c?.id || c))]); walked.delete(String(selfId));
  const of = (id, close) => { const n = reg[id], o = { id }; for (const k of CARRY) if (n[k] !== undefined) o[k] = JSON.parse(JSON.stringify(n[k]));
    return { ...o, met: close ? Math.max(4, Math.round(num(n.met, 1) / 2)) : 1, relationship: close ? Math.round(num(n.relationship) / 2) : 0, firstMet: { locationId: n.firstMet?.locationId || null, day: 1, worldDay: n.firstMet?.worldDay ?? null }, lastSeen: n.lastSeen || null, knownFacts: close ? arr(n.knownFacts).slice(-4) : [], history: [] }; };
  const ids = Object.keys(reg).filter(id => id !== String(selfId) && reg[id]?.name && !reg[id].playerCharacter), near = ids.filter(id => walked.has(id)), far = ids.filter(id => !walked.has(id) && num(reg[id].met) >= 3).sort((a, b) => num(reg[b].met) - num(reg[a].met)).slice(0, Math.max(0, most - near.length));
  return { registry: Object.fromEntries([...near.map(id => [id, of(id, true)]), ...far.map(id => [id, of(id, false)])]),
    company: arr(dead?.company).filter(e => !e.leftDay && String(e.npcId) !== String(selfId)).map(e => ({ npcId: e.npcId, name: e.name || reg[e.npcId]?.name || e.npcId, roles: arr(e.roles), joinedDay: num(dead.clock?.day, 1) })),
    companions: arr(dead?.companions).map(c => String(c?.id || c)).filter(id => id !== String(selfId)) };
}

/** ⛔ THE CHARACTER. `person`: their whole record. `sheet`: `sheetFor`'s reading of it. `skills`: `battleSkillsFor`'s. `gear`: `npcGear`'s. Everything a character's birth adds besides (training, purse, sense of
 *  place) is the app's, as it is for any other. Pure. */
export function characterFrom(person, { dead, id, playerKey, sheet, skills = [], gear = [], catalog = {}, look = null, voice = null } = {}) {
  const ranks = new Map(); for (const a of arr(person.abilities)) if (catalog[a.abilityId || a]) ranks.set(a.abilityId || a, Math.max(1, Math.min(3, num(a.level, 1)))); for (const s of arr(skills)) if (s.id && catalog[s.id]) ranks.set(s.id, Math.max(ranks.get(s.id) || 1, Math.min(3, num(s.rank, 1))));
  const mine = Object.fromEntries(Object.entries(person.ownCrafts || {}).filter(([k]) => arr(person.abilities).some(a => a.abilityId === k))), hp = Math.max(1, num(sheet.maxHealth ?? sheet.health, 30)), en = Math.max(1, num(sheet.maxEnergy ?? sheet.energy, 60));
  return { schemaVersion: 1, id, playerKey, name: person.name, origin: null, nativeTradition: person.domains?.primary || null, background: null, level: Math.max(1, num(sheet.level, 1)), xp: 0,
    attributes: { ...(sheet.attributes || {}) }, subAttributes: { ...(sheet.subAttributes || {}) }, skills: {}, abilities: [...ranks].map(([abilityId, level]) => ({ abilityId, level })), ...(Object.keys(mine).length ? { customAbilities: mine } : {}),
    alignment: {}, attunement: 1, maxHealth: hp, health: hp, maxEnergy: en, energy: en, inventory: arr(gear).map(g => ({ ...g })), deeds: [], relationships: {}, chronicle: [],
    currentLocationId: dead?.currentLocationId || null, startingLocation: dead?.currentLocationId || null, activeScene: null, clock: JSON.parse(JSON.stringify(dead?.clock || { day: 1, hour: 8 })), companions: [], companionNames: {}, companionGenders: {}, quests: [], npcRegistry: {}, placeMemory: {},
    domains: person.domains?.primary ? JSON.parse(JSON.stringify(person.domains)) : null, schools: {}, form: said(look) || said(person.appearance) || said(person.description) || undefined, sex: person.sex || undefined, gender: person.gender || undefined, pronouns: person.pronouns || undefined, age: person.age ?? undefined,
    portrait: person.image || undefined, ...(person.image ? { portraitPinned: true } : {}), bio: { story: smartClamp([said(person.role), said(person.description), said(person.persona)].filter(Boolean).join(". "), 900), motivation: `To bring ${dead?.name || "them"} back.`, ...(said(voice) ? { personality: smartClamp(said(voice), 400) } : {}) },
    knownPlaces: arr(dead?.knownPlaces).slice(-40), regionsKnown: JSON.parse(JSON.stringify(dead?.regionsKnown || {})), carriedFrom: { characterId: dead?.id || null, name: dead?.name || null, personId: person.id, day: dead?.clock?.day ?? null } };
}

/** The points somebody of their level has earned and not yet spent: a person's record keeps their crafts, never their points. Pure. */
export const pointsUnspent = (c, { perLevel = 1 } = {}) => Math.max(0, Math.round(num(c?.level, 1) * num(perLevel, 1)) - arr(c?.abilities).reduce((s, a) => s + num(a.level, 1), 0));

/** The quest they have from the first moment. */
export const questToBringBack = (dead, place, { at = null } = {}) => ({ id: `bring-back-${dead.id}`, title: `Bring ${dead.name} back`.slice(0, 80), summary: `${dead.name} is in the dark, and the body lies at ${place || "the place it happened"}. Somebody has to go in after them: one who knows the way down, at your side, or you, if you can learn it. The longer it takes, the deeper they are.`,
  giver: null, giverEntityId: null, locationId: dead.currentLocationId || null, locationEntityId: null, status: "active", progress: [], aliases: [], startedBeat: 0, startedAt: at, forCharacter: dead.id });

/* ═════ THE WAY IN ═════ */
/** ⛔ THE REACH NEEDS A WAY IN, when it is a player's own character who fell: one of the crafts that walk into the dark (`rules.death.ways`), in the hands of whoever carries on or of somebody who is with them.
 *  `people`: `[{ id, name, crafts: { id: rank }, primary, level }]`, who is here. Nobody without one can try, and it costs nothing to be told so. Pure. → `{ ok, by, name, craft, rank }` or `{ ok: false, why }`. */
export function wayIn(character, people = [], { catalog = {}, rules = {} } = {}) {
  const ways = arr(rules?.death?.ways).filter(id => catalog[id]), out = [];
  for (const w of ways) {
    const own = arr(character?.abilities).find(a => a.abilityId === w); if (own) out.push({ ok: true, by: null, name: character.name, craft: w, rank: Math.max(1, Math.min(3, num(own.level, 1))) });
    for (const p of arr(people)) {
      const has = num(p.crafts?.[w]), born = p.primary && p.primary === catalog[w].tradition && num(p.level, 1) >= num(catalog[w].levelReq, 1);
      if (has || born) out.push({ ok: true, by: p.id, name: p.name, craft: w, rank: Math.max(1, Math.min(3, has || 1 + Math.floor((num(p.level, 1) - num(catalog[w].levelReq, 1)) / 10))) });
    }
  }
  if (out.length) return out.sort((a, b) => b.rank - a.rank)[0];
  const peoples = [...new Set(ways.map(w => catalog[w].tradition))];
  return { ok: false, why: `there is no way in: nobody here knows how to walk into the dark. The crafts that do are ${ways.map(w => catalog[w].name).join(", ")}, and the people who carry them are the ${peoples.join(", the ")}` };
}
/** What the storyteller is told of the quest: where the one who fell lies, how deep, who else is on the way, whether anybody here knows the way in, and how to ask for the reach. Null when they aren't carrying on for anybody still down there. Pure. */
export function carryOnForGM(character, { course = null, way = null, place = null, nextSaid = "" } = {}) {
  const c = character?.carriedFrom; if (!c?.characterId || !course) return null;
  const npc = `pc-${c.characterId}`, me = character.name;
  if (course.state === "back") return `${c.name}, whom ${me} carried on for, is ALIVE again. They are a person in this story like any other now.`;
  if (course.state === "sealed" || course.state === "refused") return `${c.name} is ${course.state === "refused" ? "past coming back, by their own word" : "SEALED: no craft reaches them"}. Only something mythical could change that. ${me} knows it.`;
  return [`${me} carries on after ${c.name}, who is dead (npcId "${npc}") and in ${["the threshold", "the near dark", "the deep dark"][course.depth]}. The body lies at ${place || "the place they fell"}. ${nextSaid}`.trim(),
    way?.ok ? `THE WAY IN: ${way.by ? `${way.name} is here and can walk that road` : `${me} can walk that road`} (craft "${way.craft}"). When they reach for ${c.name}, at the body, emit deathOps {"op":"retrieve","npcId":"${npc}","abilityId":"${way.craft}"}. ⛔ The engine rolls it, and a failure sinks ${c.name} deeper. Never say how it comes out before it is rolled.`
      : `NOBODY HERE KNOWS THE WAY IN, so a reach is refused. Let the story lead toward somebody who does: an Ashwarden, a Rootkin, one of the Numinous, or a place such people keep. They have reasons of their own, and a price.`].join("\n");
}

/* ═════ AFTERWARDS ═════ */
/** ⛔ PLAYED, AND STILL THEMSELVES: when somebody has been played as a character, the person in the other story has grown as much. Their level is never less than they were played to, and what they learned is theirs.
 *  `entry`: the person's record there. `as`: the character. Changes `entry`; → true when anything changed. */
export function playedBack(entry, as, { day = null } = {}) {
  if (!entry || !as) return false; let moved = false;
  if (num(as.level, 1) > num(entry.playedLevel)) { entry.playedLevel = num(as.level, 1); moved = true; }
  const list = entry.abilities = arr(entry.abilities);
  for (const a of arr(as.abilities)) { const had = list.find(x => (x.abilityId || x) === a.abilityId); if (!had) { list.push({ abilityId: a.abilityId, level: num(a.level, 1), gainedDay: day }); moved = true; } else if (typeof had === "object" && num(had.level, 1) < num(a.level, 1)) { had.level = num(a.level, 1); moved = true; } }
  for (const [k, v] of Object.entries(as.customAbilities || {})) if (arr(as.abilities).some(a => a.abilityId === k) && !entry.ownCrafts?.[k]) { entry.ownCrafts = { ...(entry.ownCrafts || {}), [k]: v }; moved = true; }
  return moved;
}
/** The other side of one who carried on, in `me`'s story: the person id the other is there, or null. Pure. */
export const otherSide = (me, other) => (other?.carriedFrom?.characterId && other.carriedFrom.characterId === me?.id ? other.carriedFrom.personId : me?.carriedFrom?.characterId && me.carriedFrom.characterId === other?.id ? `pc-${other.id}` : null);
