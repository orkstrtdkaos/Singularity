// engine/partybond.js — WHAT ONE PLAYER'S CHARACTER FEELS ABOUT ANOTHER'S.
//
// ⛔ SPEC_intent_heard_and_unheard §3 (Aevi, answering SPEC_party_mode_phase2 §3d, which I held open as a ruling):
// **being listened to is worth something, and being overruled costs nothing.** Aevi's own original proposal had the
// penalty half and she withdrew it:
//
//   ⚠️ "A player who is charged for being overruled stops stating intents, and the leader loses the briefing that makes
//      the leader model work at all." — same fact, opposite effect on whether the feature gets used.
//
// ⛑ SO THERE IS NO NEGATIVE CASE IN THIS FILE. Not a smaller positive; none. A function that lowered a party bond would
// be a rule about two friends at one table, and that is not ours to write.
//
// ⚑ AND IT IS ITS OWN THING, NOT `growBond` (Aevi's Q3). Three reasons, measured:
//   1. ⛔ `companionBonds` DRIVES ABILITY RANKS — `growBond` calls `syncStageTaughtRanks`, so `progression: "stage"`
//      crafts take their rank from the bond. A player character must never grant another player character ranks.
//   2. companion bonds carry romance stages and a departure model that mean nothing between two players' characters.
//   3. the append-only bond log (SNG-361) is keyed to companion sources; this has exactly one source.

import { normName, namesMatch } from "./namematch.js";
import { repointPersonId } from "./npcs.js";

const CAP = 10;                 // the same ceiling every bond in this game has
const HEARD_DEFAULT = 0.25;     // "small. A nudge" — the assist rate, not the encounter rate
const SCENES_KEPT = 12;         // enough to enforce once-per-scene without growing the save

export function ensurePartyBonds(character) {
  if (!character) return null;
  if (!character.partyBonds || typeof character.partyBonds !== "object") character.partyBonds = {};
  return character.partyBonds;
}

/** CCODE-828: who was at the table, kept by name, so that the story told to one player never decides what another player's character does. Changes the character. */
export function noteParty(character, party) {
  const others = (party || []).filter(m => m?.characterId && m.name && m.characterId !== character?.id); if (!character || !others.length) return;
  const bonds = ensurePartyBonds(character); for (const m of others) if (!bonds[m.characterId]) bonds[m.characterId] = { score: 0, name: m.name, heardIn: [] };
}
/** The names of the characters other people play, as far as this save knows them. A save from before they were kept has the line each shared scene left in the chronicle. Pure. */
export function playedByOthers(character) {
  const told = (character?.chronicle || []).map(x => /^With ([^.]{3,160})\. /.exec(typeof x === "string" ? x : x?.text || x?.summary || "")?.[1]).filter(Boolean).flatMap(s => s.split(" and ")).map(s => s.trim()).filter(n => /^\p{Lu}[\p{L}'’-]+(?: \p{Lu}[\p{L}'’-]+){0,3}$/u.test(n));
  const met = new Set(Object.values(character?.npcRegistry || {}).map(n => normName(n?.name))), names = [...Object.values(character?.partyBonds || {}).map(b => b?.name).filter(Boolean), ...told.filter(n => !met.has(normName(n)))];
  return [...new Set(names)].filter(n => normName(n) !== normName(character?.name));
}

/** PURE-ish (mutates the character, like every bond writer here). What this character feels toward another PLAYER's. */
export function partyBondOf(character, otherId) {
  const b = character?.partyBonds?.[otherId];
  return b ? { score: Number(b.score) || 0, name: b.name || otherId, heardIn: b.heardIn || [] } : { score: 0, name: otherId, heardIn: [] };
}

/** ⛔ THE ONE WRITER, AND IT ONLY GOES UP. The leader took their suggestion: a nudge between the two CHARACTERS,
 *  ⚑ once per scene per pair (Aevi: "small. A nudge, and one per scene per pair"), clamped, and it says what it did.
 *  ⚠️ Returns null when nothing moved — a second hearing in the same scene is not an error, it is simply not news. */
export function noteHeard(character, { by, name = null, sceneId = null, rules = null } = {}) {
  if (!character || !by || by === character.id) return null;
  const bonds = ensurePartyBonds(character);
  const prev = bonds[by] || { score: 0, name: name || by, heardIn: [] };
  const seen = Array.isArray(prev.heardIn) ? prev.heardIn : [];
  if (sceneId && seen.includes(sceneId)) return null;            // once per scene per pair
  const step = Number(rules?.party?.heardBond);
  const grow = Number.isFinite(step) ? step : HEARD_DEFAULT;
  const before = Number(prev.score) || 0;
  const after = Math.min(CAP, Math.round((before + grow) * 100) / 100);
  bonds[by] = {
    ...prev,   // CCODE-777: and whoever the story once took them for
    score: after,
    name: name || prev.name || by,
    heardIn: (sceneId ? [...seen, sceneId] : seen).slice(-SCENES_KEPT),
  };
  if (after === before) return null;
  return { by, name: bonds[by].name, from: before, to: after };
}

/** ⚑ §2 — THE INTENTS THAT WENT UNHEARD. PURE. The caller writes them as beats; nothing here moves a number, and
 *  nothing here is a debt. ⚠️ The person who stated it is excluded from `heard` by id OR by name, because the GM
 *  reports whoever it can name and a party is small enough that a name is unambiguous. */
export function unheardOf(intents = [], heard = []) {
  const said = new Set((heard || []).map(h => String(h || "").trim().toLowerCase()).filter(Boolean));
  return (intents || []).filter(i => i && !said.has(String(i.by).toLowerCase()) && !said.has(String(i.name || "").trim().toLowerCase()));
}

/** ⚑ THE BEAT ITSELF, in the ordered log, attributed to whoever wanted it. ⛔ It moves NO number — it is a THREAD:
 *  the GM may bring it back a scene later, which is the whole value of remembering instead of charging. */
export function unheardBeat(intent, at = new Date().toISOString()) {
  if (!intent?.by) return null;
  return {
    by: intent.by,
    name: intent.name || intent.by,
    label: "wanted otherwise",
    degree: null,
    // ⛔ AEVI 12-12: a want is typed as anything — a sentence ("Get the bundle into… touches it."), a noun phrase ("Life and community…
    // perhaps a woman to ride my branches") — so no "had wanted to …" frame fits them all ("had wanted to life and community", live).
    // A colon does: the want stands as the player typed it, trailing stops trimmed.
    summary: `${intent.name || intent.by} wanted something else: ${String(intent.text || "").trim().replace(/[.!?;:,\s]+$/, "")}. The party went another way.`,
    at,
    unheard: true,
  };
}

/* ── ONE PERSON, ONE RECORD, WHEN SOMEBODY ELSE PLAYS THEM (CCODE-777, Aevi's F127) ──
 * Vell's telling met Usnea Beard before it was told who that was, and wrote down a stranger with a made-up name. Usnea stood in Vell's Company twice: once as a
 * player, and once as somebody to ask along. A player's character is nobody's townsperson. The stranger's record is folded into the link between the two
 * characters, what was said by the stranger is said by the character, and the made-up name is remembered, so a telling that uses it again is understood. */

const namesOf = (r) => [r?.nameUnknown ? null : r?.name, r?.trueName, ...(Array.isArray(r?.aliases) ? r.aliases : [])].filter(n => typeof n === "string" && normName(n));
const called = (character, m) => [m.name, ...(Array.isArray(m.aka) ? m.aka : []), ...(character?.partyBonds?.[m.characterId]?.aka || [])].filter(Boolean);

/** The other player at this table whom a name means, or null. `exact` wants the whole of a name they go by: folding a record away asks for more than a first name. Pure. */
export function playerCalled(character, scene, names, { exact = false } = {}) {
  const said = [].concat(names || []).filter(n => typeof n === "string" && normName(n));
  return (scene?.party || []).find(m => m.characterId !== character?.id && m.name && called(character, m).some((n, i) => said.some(x => normName(x) === normName(n) || (!exact && !i && namesMatch(n, x))))) || null;
}
/* ⛔ ERIK 12-15 (CCODE-913): "Bryn in silas's save is a completely different person and an NPC." CCODE-912 took the start of a player's first name
 *  ("Bryn") to be that player, and Bryn Calowell, a messenger Silas met on day 18, would have lost what the telling said of him. A part of a name is
 *  never a player; their whole name, a word of it, or a name a tag tied to them by their id is. */

/** ⛔ CCODE-912 — A NAME THE TELLING TIED TO A PLAYER'S CHARACTER BY ITS ID IS THEIRS. Kept beside their name in this game (`partyBonds[id].aka`, the list
 *  `seatKnownAs` already shares with the table), so the next telling that says it plainly is understood too. Returns the name if it was new to them, else null. */
export function knownAsPlayer(character, id, said) {
  const word = String(said || "").trim();
  if (!id || id === character?.id || !word || word.length > 40) return null;
  const bonds = ensurePartyBonds(character), prev = bonds[id] || { score: 0, heardIn: [] };
  if ([prev.name, ...(prev.aka || [])].some(n => n && normName(n) === normName(word))) return null;
  // CCODE-913: a name somebody this character has met goes by is theirs, even if the telling once tied it to a player ("Bryn" is Bryn Calowell)
  if (Object.values(character?.npcRegistry || {}).some(r => namesOf(r).some(n => normName(n) === normName(word) || normName(n).split(" ").includes(normName(word))))) return null;
  bonds[id] = { ...prev, aka: [...(prev.aka || []), word].slice(-6) };
  return word;
}

/** ⛔ THE ONE WRITER: a townsperson's record that is really another player's character. The record leaves the registry, everything that pointed at it points at
 *  the character, and what it held stays on the link (`was`), because a wrong fold has to be possible to undo. No bond moves. Returns what was folded, or null. */
export function foldPlayer(character, npcId, member, { day = null } = {}) {
  const rec = character?.npcRegistry?.[npcId], id = member?.characterId;
  if (!rec || !id || id === character.id) return null;
  const bonds = ensurePartyBonds(character), prev = bonds[id] || { score: 0, heardIn: [] }, was = rec.name || npcId;
  delete character.npcRegistry[npcId];
  if (Array.isArray(character.company)) character.company = character.company.filter(m => m?.npcId !== npcId);
  repointPersonId(character, npcId, id);
  for (const f of character.establishedFacts || []) if (f?.saidBy === id) f.saidByName = member.name;
  const topic = character.codex?.topics?.[id];
  if (topic) topic.label = member.name;
  const aka = [...(prev.aka || []), ...namesOf(rec)].filter((n, i, all) => normName(n) !== normName(member.name) && all.findIndex(x => normName(x) === normName(n)) === i).slice(-6);
  bonds[id] = { ...prev, name: member.name, aka, was: [...(prev.was || []), { ...rec, id: npcId, foldedDay: day }].slice(-3) };
  return { npcId, was, name: member.name, characterId: id };
}

/** Every townsperson in my records who goes by another player's name, folded. Safe to run again; it finds nothing the second time. */
export function foldPlayers(character, scene, { day = null } = {}) {
  return Object.entries(character?.npcRegistry || {}).map(([npcId, r]) => { const m = playerCalled(character, scene, namesOf(r), { exact: true }); return m ? foldPlayer(character, npcId, m, { day }) : null; }).filter(Boolean);
}

/** A reply's people without the ones somebody else plays. A townsperson already known by exactly that name is themself. Pure. */
export function withoutPlayers(character, scene, updates = []) {
  const reg = Object.values(character?.npcRegistry || {}), known = (n) => reg.some(r => namesOf(r).some(x => normName(x) === normName(n)));
  return (updates || []).filter(u => { const n = [u?.name, u?.npcId].filter(x => typeof x === "string" && x); return !n.length || n.some(known) || !playerCalled(character, scene, n); });
}

/** The same at the shared table: what my story once called a player is written beside their name, the row it made among the party's people goes, and what that
 *  row said is said by them. Every game at the table then understands the name. Pure. */
export function seatKnownAs(scene, character) {
  const rows = (scene?.party || []).map(m => ({ m, aka: (character?.partyBonds?.[m.characterId]?.aka || []).filter(n => !(m.aka || []).some(x => normName(x) === normName(n))) })).filter(r => r.aka.length && r.m.characterId !== character.id);
  if (!rows.length) return scene;
  const party = scene.party.map(m => { const r = rows.find(x => x.m === m); return r ? { ...m, aka: [...(m.aka || []), ...r.aka].slice(-6) } : m; });
  if (!scene.table) return { ...scene, party };
  const who = (names) => party.find(m => (m.aka || []).some(a => names.some(n => n && normName(n) === normName(a))));
  return { ...scene, party, table: { ...scene.table,
    cast: Object.fromEntries(Object.entries(scene.table.cast || {}).filter(([, c]) => !who([c.name, ...(c.aka || [])]))),
    facts: (scene.table.facts || []).map(f => { const m = f.saidBy ? who([f.saidBy]) : null; return m ? { ...f, saidBy: m.name } : f; }) } };
}
