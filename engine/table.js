// table.js — THE SHARED TABLE (CCODE-774; Aevi's P42, `po/SPEC_aevi_shared_table.md`; Erik 2026-12-12: "a shared screen represents a shared story").
// While a party is together the SCENE FILE owns what the party shares: who is here, what has been said, and the talk between the players. Where they are and what hour it is were already the scene's (`partytime.js`); this does not keep a second clock.
//
// ⛔ EVERY WRITE IS A PURE FUNCTION OF THE SCENE IT IS GIVEN, run again on the winner when two land at once (`party.pushSceneWithMerge`). So each one must be
// safe to run twice, and must say no by handing the scene back unchanged.
// ⛔ `table.chat` IS BETWEEN THE PLAYERS. Nothing that builds a prompt may read it (§462 holds that by reading the source).
import { namesMatch, smartClamp, normName } from "./namematch.js";
import { leaderOf, setLeader, RESOLVE_ORDER } from "./party.js";
import { DEFAULT_TAG_FAMILIES, HARM_BY_DEFAULT_TAGS } from "./combatants.js";
import { sameThing, basisOf, speakerName } from "./claims.js";
import { RATING_ORDER, RATING_LEVEL } from "./playerprofile.js";

export const TABLE_CAPS = { chat: 60, line: 240, cast: 24, facts: 40, rounds: 8, waiting: 24, own: 6000, sheet: 2600, brings: 6000, seat: 9000, recall: 600, amends: 8 };   // CCODE-950: `brings` and `seat` are the scene copy's (scenecopy.js) · CCODE-951: `recall` and `amends` are Recall's (recall.js)
const arr = (x) => (Array.isArray(x) ? x : []), num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
const said = (s, n) => smartClamp(String(s ?? "").replace(/\s+/g, " ").trim(), n);
const members = (scene) => arr(scene?.party);
const isMember = (scene, id) => members(scene).some(m => m.characterId === id);
const nameOf = (scene, id) => members(scene).find(m => m.characterId === id)?.name || "someone";

/** The table of a scene, whole, whatever an older scene file is missing, and with whatever a newer game put there. Pure. */
export function tableOf(scene) {
  const t = scene?.table || {};
  return { ...t, v: 1, cast: t.cast || {}, facts: arr(t.facts), chat: arr(t.chat), round: Math.max(1, num(t.round)), locks: t.locks || {}, held: t.held || {}, telling: t.telling || null, failed: t.failed || null, events: arr(t.events), rounds: arr(t.rounds), took: t.took || {}, sheets: t.sheets || {}, awayPlayed: t.awayPlayed || {}, here: t.here || {}, amends: arr(t.amends) };
}
const withTable = (scene, patch, at = null) => ({ ...scene, table: { ...tableOf(scene), ...patch }, ...(at && String(at) > String(scene.updatedAt || "") ? { updatedAt: at } : {}) });

/** ⛔ WHAT IS TOLD TO A PARTY IS TOLD TO ALL OF IT, so it goes by the strictest of them. Each member's own ceiling is written by their own game; one that has
 *  not said yet counts as PG-13, which is what a new profile has. Alone, it is yours. Pure. */
export function rateMember(scene, characterId, rating) { return members(scene).some(m => m.characterId === characterId && m.rating !== rating) ? { ...scene, party: scene.party.map(m => (m.characterId === characterId ? { ...m, rating } : m)) } : scene; }
export function partyCeiling(scene, characterId, mine = "PG-13") {
  return RATING_ORDER[Math.min(...[mine, ...members(scene).filter(m => m.characterId !== characterId).map(m => m.rating)].map(r => RATING_LEVEL[r] ?? RATING_LEVEL["PG-13"]))];
}

// ═══ THE TALK BETWEEN THE PLAYERS ═══
/** One line of it. Known by who and when, so a write that lands twice is one line; kept in the order it was said, the newest sixty. Pure. */
export function postChat(scene, { by, name, text, at }) {
  const t = tableOf(scene), line = said(text, TABLE_CAPS.line);
  if (!line || !isMember(scene, by) || t.chat.some(c => c.by === by && c.at === at)) return scene;
  return withTable(scene, { chat: [...t.chat, { by, name: said(name || nameOf(scene, by), 40), text: line, at }].sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-TABLE_CAPS.chat) }, at);
}
/** CCODE-792: the talk is the party's and not one group's: a group's table is kept without it, and shown with it. Only this file reads it. Pure. */
export const withoutTalk = (table) => { const { chat, ...rest } = table && typeof table === "object" ? table : {}; return rest; };
export const withTalkOf = (table, whose) => ({ ...(table && typeof table === "object" ? table : {}), chat: arr(whose?.chat) });
/** Lines by somebody else since the one I last saw. Pure. */
export function chatSince(scene, me, seenAt = "") { return tableOf(scene).chat.filter(c => c.by !== me && String(c.at) > String(seenAt || "")); }

// ═══ ONE CAST: ONE CORVIN (Aevi's F122) ═══
const goesBy = (p) => [p?.name, ...arr(p?.aka)].filter(Boolean);
const samePerson = (a, b) => goesBy(a).some(x => goesBy(b).some(y => namesMatch(x, y)));
const exactly = (a, b) => goesBy(a).some(x => goesBy(b).some(y => normName(x) === normName(y)));

/** Who this player's own story brings to this table: everybody walking with them, everybody standing here, whoever the table has already that they know too,
 *  and whoever they last saw at this place. Each as a short record another player's GM can use. Pure. */
export function peopleOf(character, { present = [], withMe = [], cast = [], hereId = null, npcs = {} } = {}) {
  const reg = Object.values(character?.npcRegistry || {}), out = [], mine = withMe.filter(Boolean);
  const add = (name, state = null, along = false) => {
    if (!name || out.length >= 16 || (character?.name && namesMatch(character.name, name))) return;
    const r = reg.find(x => normName(x.name) === normName(name)) || reg.find(x => samePerson({ name: x.name, aka: x.aliases }, { name })) || null, authored = r ? npcs[r.id] : null;
    const rec = { name: r?.name || name, aka: [...new Set([name, ...arr(r?.aliases)].filter(n => n && normName(n) !== normName(r?.name || name)))].slice(0, 3),
      title: said(r?.title || authored?.title, 60) || null, role: said(r?.role || authored?.role, 120) || null, about: said(r?.description || authored?.description, 200) || null,
      seen: said(String(arr(r?.history).slice(-1)[0] ?? "").replace(/^\[d\d+\]\s*/, ""), 200) || null, r: num(r?.relationship), state: said(state, 120) || null, ...(along ? { along: true } : {}) };
    const had = out.find(x => exactly(x, rec));
    if (had) { if (along) had.along = true; return; }
    out.push(rec);
  };
  for (const n of mine) add(n, null, true);
  for (const p of arr(present)) { const n = typeof p === "string" ? p : p?.name; add(n, p?.state, mine.some(m => namesMatch(m, n))); }
  for (const c of arr(cast)) { const r = reg.find(x => exactly({ name: x.name, aka: x.aliases }, c)) || reg.find(x => samePerson({ name: x.name, aka: x.aliases }, c)); if (r) add(r.name); }
  const day = num(character?.clock?.day);
  for (const r of reg) if (hereId && r.lastSeen?.locationId === hereId && day - num(r.lastSeen?.day) <= 2) add(r.name);
  return out;
}

/** ⛔ Seat one player's people at the table. Somebody both stories know is ONE record: the leader's account of them, the fuller of their names, and each
 *  player's own standing with them, because Corvin can like Vell and distrust Halvard. Pure and safe to run again. */
export function seatPeople(scene, characterId, people = [], at = null) {
  if (!isMember(scene, characterId) || !people.length) return scene;
  const leads = leaderOf(scene) === characterId, cast = { ...tableOf(scene).cast }, used = new Set();
  for (const p of people) {
    if (!p?.name || members(scene).some(m => namesMatch(m.name, p.name))) continue;   // a player's character is nobody's cast
    const alike = Object.values(cast).filter(c => !used.has(c.id) && samePerson(c, p)), one = alike.find(c => exactly(c, p)) || (alike.length === 1 ? alike[0] : null);
    const toward = { r: num(p.r), ...(p.seen ? { seen: p.seen } : {}) };
    if (one) {
      const fuller = normName(p.name).length > normName(one.name).length ? p.name : one.name;
      const aka = [...new Set([...goesBy(one), ...goesBy(p)].filter(n => normName(n) !== normName(fuller)))].slice(0, 4), mine = leads || one.from === characterId;
      cast[one.id] = { ...one, name: fuller, aka, title: (mine && p.title) || one.title || p.title || null, role: (mine && p.role) || one.role || p.role || null, about: (mine && p.about) || one.about || p.about || null,
        ...(p.state && (leads || !one.state) ? { state: p.state } : {}), ...(p.along ? { with: characterId } : {}), from: leads ? characterId : one.from, toward: { ...one.toward, [characterId]: toward }, at: at || one.at || null };
      used.add(one.id);
    } else {
      let id = normName(p.name).replace(/ /g, "-").slice(0, 48) || `person-${Object.keys(cast).length + 1}`;   // prose-cap-ok: an id
      while (cast[id]) id += "-2";
      cast[id] = { id, name: p.name, aka: arr(p.aka).slice(0, 4), title: p.title || null, role: p.role || null, about: p.about || null, ...(p.state ? { state: p.state } : {}), ...(p.along ? { with: characterId } : {}), from: characterId, toward: { [characterId]: toward }, at };
      used.add(id);
    }
  }
  const all = Object.values(cast), over = all.length - TABLE_CAPS.cast;
  if (over > 0) for (const c of all.filter(c => !c.with).sort((a, b) => String(a.at || "").localeCompare(String(b.at || ""))).slice(0, over)) delete cast[c.id];
  return withTable(scene, { cast });
}

/** ⛔ WHAT A STORY BRINGS TO THE TABLE IS EXTRA; THE CHOICE IT TRAVELS WITH IS NOT. Every write of the scene carries the player's people and facts along, so when one name
 *  could not be read (F129: "Tuning-warden"), the write was refused whole, every seven seconds, and three people waited on a choice already made. The scene goes as it was,
 *  without them, and the fault is said in the console. */
export function withExtras(scene, add) {
  try { return add(scene) || scene; } catch (err) { console.error("[table] left out what this story brings to the table:", err?.message || err); return scene; }
}

/** What this player's story holds about these people and this place: what it has shown, and what was claimed and how that stands. Nothing that is being kept
 *  from them, and no lie of their own. Pure. */
export function factsOf(character, { names = [], limit = 10 } = {}) {
  // ⛔ Playtest S16: a hyphen is never escaped here. Under the "u" flag "\-" outside a class is an invalid escape, so one hyphenated name ("Tuning-warden") threw and every scene push failed; a bare "-" is already literal.
  const about = [...new Set(names.flatMap(n => String(n || "").split(/[^\p{L}'’-]+/u)).filter(w => w.length >= 4 && /^\p{Lu}/u.test(w)))].map(w => new RegExp(`(?<!\\p{L})${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "u"));
  return arr(character?.establishedFacts).filter(f => f?.text && !f.ended && !f.hidden && basisOf(f) !== "held" && !(basisOf(f) === "said" && f.saidBy === "you") && about.some(w => w.test(f.text) || (basisOf(f) === "said" && w.test(speakerName(character, f)))))
    .slice(-limit).map(f => ({ text: said(f.text, 260), basis: basisOf(f), ...(basisOf(f) === "said" ? { saidBy: said(speakerName(character, f), 60), status: f.status || "open" } : {}) }));
}
/** Seat them: one line known to both is one line known to both, and a claim that has fallen on one side has fallen for the party. Pure. */
export function seatFacts(scene, characterId, facts = [], at = null) {
  if (!isMember(scene, characterId) || !facts.length) return scene;
  const list = [...tableOf(scene).facts];
  for (const f of facts) {
    const i = list.findIndex(x => sameThing(x.text, f.text));
    if (i < 0) { list.push({ ...f, knownTo: [characterId], at }); continue; }
    const x = list[i], settled = [f, x].find(y => y.status && y.status !== "open");
    list[i] = { ...x, knownTo: [...new Set([...arr(x.knownTo), characterId])], ...(settled ? { status: settled.status } : {}) };
  }
  return withTable(scene, { facts: list.slice(-TABLE_CAPS.facts) });
}
/** ⛔ CCODE-951: WHAT RECALL FOUND IN MY STORY for the choice I locked, under that lock, while it is still that lock and the round has not been told. Pure. */
export function withRecall(scene, characterId, at, text) {
  const t = tableOf(scene), l = t.locks[characterId];
  if (!l || l.at !== at || !String(text || "").trim()) return scene;
  return withTable(scene, { locks: { ...t.locks, [characterId]: { ...l, recall: smartClamp(String(text).trim(), TABLE_CAPS.recall) } } });
}
/** ⛔ CCODE-951: WHAT THE LAST TELLING GOT WRONG by one of their own records (Recall's third job, continuity.js's check), for the round after it: `n` is the
 *  round it was in. Each one's list for a round replaces what they said of it before. Pure. */
export function postAmends(scene, characterId, n, list, at) {
  const t = tableOf(scene), add = arr(list).map(x => ({ by: characterId, n, at, words: said(x.words, 200), so: said(x.so, 240) })).filter(x => x.words && x.so);
  if (!add.length) return scene;
  return withTable(scene, { amends: [...t.amends.filter(a => !(a.by === characterId && a.n === n)), ...add].slice(-TABLE_CAPS.amends) }, at);
}

/** Somebody leaves: their people go with them, and nobody's standing with them is kept. Pure. */
export function unseat(scene, characterId) {
  if (!scene?.table) return scene;
  const t = tableOf(scene), cast = {}, drop = (o) => { const n = { ...o }; delete n[characterId]; return n; };
  for (const c of Object.values(t.cast)) if (c.with !== characterId) cast[c.id] = { ...c, toward: drop(c.toward || {}) };
  return withTable(scene, { cast, locks: drop(t.locks), held: drop(t.held), took: drop(t.took), sheets: drop(t.sheets), awayPlayed: drop(t.awayPlayed), here: drop(t.here), ...(t.telling?.by === characterId ? { telling: null } : {}),
    ...(members(scene).filter(m => m.characterId !== characterId).length < 2 ? { locks: {}, held: {}, events: [], telling: null, failed: null, awayPlayed: {}, passed: null } : {}) });   // one player is not a table, and what they had chosen there is theirs to choose again
}

/** CCODE-792: two groups of one party come together. The table of whoever was there goes on, with the people, the record and the untaken rounds of whoever came; a person both
 *  have met is one person, and what one group learned is still marked as known to them. Rounds go on from the higher number, so nobody is told that they have had the next one. Pure. */
export function joinTables(here, came) {
  const a = tableOf({ table: here }), b = tableOf({ table: came }), cast = { ...a.cast }, facts = [...a.facts], fights = (locks) => Object.fromEntries(Object.entries(locks).filter(([, l]) => l.called === "fight"));
  for (const c of Object.values(b.cast)) {
    const alike = Object.values(cast).filter(x => samePerson(x, c)), one = alike.find(x => exactly(x, c)) || (alike.length === 1 ? alike[0] : null);
    if (!one) { let id = c.id; while (cast[id]) id += "-2"; cast[id] = { ...c, id }; continue; }
    const fuller = normName(c.name).length > normName(one.name).length ? c.name : one.name;
    cast[one.id] = { ...one, name: fuller, aka: [...new Set([...goesBy(one), ...goesBy(c)].filter(n => normName(n) !== normName(fuller)))].slice(0, 4), title: one.title || c.title || null, role: one.role || c.role || null, about: one.about || c.about || null, ...(one.with || c.with ? { with: one.with || c.with } : {}), toward: { ...one.toward, ...c.toward } };
  }
  for (const f of b.facts) {
    const i = facts.findIndex(x => sameThing(x.text, f.text)), x = facts[i];
    if (i < 0) { facts.push(f); continue; }
    const settled = [f, x].find(y => y.status && y.status !== "open");
    facts[i] = { ...x, knownTo: [...new Set([...arr(x.knownTo), ...arr(f.knownTo)])], ...(settled ? { status: settled.status } : {}) };
  }
  return { ...a, cast, facts: facts.slice(-TABLE_CAPS.facts), round: Math.max(a.round, b.round), locks: { ...a.locks, ...fights(b.locks) }, held: {}, events: [...a.events, ...b.events].slice(-6),
    rounds: [...b.rounds.filter(r => arr(r.for).some(id => num(b.took[id]) < r.n) && !a.rounds.some(x => x.n === r.n && x.at === r.at)), ...a.rounds], took: { ...b.took, ...a.took }, sheets: { ...a.sheets, ...b.sheets }, awayPlayed: { ...a.awayPlayed, ...b.awayPlayed }, here: { ...a.here, ...b.here } };
}

const feel = (r) => (r >= 6 ? "trusts them" : r >= 2 ? "warm" : r <= -6 ? "an enemy" : r <= -2 ? "cold" : "neither warm nor cold");
/** The party's one cast and one record, for whoever is telling. `chat` is not in it and may never be. Null when there is nobody to tell of. Pure. */
export function tableForGM(scene) {
  const t = tableOf(scene), people = Object.values(t.cast), short = (id) => nameOf(scene, id).split(" ")[0];
  if (members(scene).length < 2 || !(people.length || t.facts.length)) return null;
  const rows = people.sort((a, b) => !!b.with - !!a.with || String(b.at || "").localeCompare(String(a.at || ""))).slice(0, 16).map(c => {
    const toward = Object.entries(c.toward || {}).filter(([id]) => isMember(scene, id));
    return `- ${c.name}${c.title && !c.name.includes(c.title) ? `, ${c.title}` : ""}${c.aka?.length ? ` (also called ${c.aka.join(", ")})` : ""}${c.with ? ` — here with ${short(c.with)}` : ""}${c.role || c.about ? `: ${c.role || c.about}` : ""}.`
      + toward.filter(([id, w]) => w.seen || num(w.r) || id !== c.with).map(([id, w]) => ` Toward ${short(id)}: ${feel(num(w.r))}${w.seen ? `; last, ${w.seen.replace(/\.$/, "")}` : ""}.`).join("");
  });
  const facts = t.facts.slice(-16).map(f => `- ${f.text}${f.basis === "said" ? ` [${f.saidBy || "somebody"} says so; ${f.status === "open" ? "not settled" : f.status}]` : ""}${arr(f.knownTo).length < members(scene).length ? ` (known to ${arr(f.knownTo).map(short).join(", ")})` : ""}`);
  return `## THE PARTY SHARES ONE STORY, AND THESE ARE ITS PEOPLE\nThey were met by different players, and each of them is ONE person. Where anything else here tells one of them differently, this is how it is.\n${rows.join("\n")}`
    + (facts.length ? `\nWhat the party's stories hold about them and this place:\n${facts.join("\n")}\nWhat is marked as known to one of them, the others do not know until it is said or shown in front of them.` : "");
}

// ═══ A ROUND: EVERYBODY CHOOSES, AND IT IS TOLD ONCE (CCODE-776; Aevi's S2 and S3) ═══
// ⛔ LIVE, 12-12: two players in one scene had two GMs, and got two rooms, two hours and two Corvins. One round, one call, one telling.
const TELLING_MS = 180000, TRIES = 3;
const late = (t, at) => !t.telling || t.telling.round !== t.round || Date.parse(at) - Date.parse(t.telling.at) >= TELLING_MS;
/** Where the leader's story stood when the others came to it: the first round is told from there, and after that the rounds tell it themselves. Pure. */
export function openTable(scene, leaderId, text) {
  const t = tableOf(scene), line = smartClamp(String(text || "").trim(), 2400);
  return !line || t.rounds.length || leaderOf(scene) !== leaderId || t.before?.text === line ? scene : withTable(scene, { before: { name: nameOf(scene, leaderId), text: line } });
}
/** Is somebody asking the GM for this round at this moment? Pure. */
export const beingTold = (scene, at = new Date().toISOString()) => !late(tableOf(scene), at);
export const hasLocked = (scene, characterId) => !!tableOf(scene).locks[characterId];
/** Who the party is still waiting on. Pure. */
export function waitingOn(scene) { const { locks: l, awayPlayed: a } = tableOf(scene); return members(scene).filter(m => !l[m.characterId] && !a[m.characterId]).map(m => m.characterId); }

/** ⛔ CHOOSING LOCKS. What was rolled is in the lock, so it is never rolled again, and a choice stands until it is told. One place-holder can be changed for a real
 *  choice: "is in a fight of their own", when the fight ends in time. Nothing locks into a round that is being told. Pure. */
export function lockAction(scene, characterId, lock, { round, at }) {
  const t = tableOf(scene), had = t.locks[characterId];
  if (!isMember(scene, characterId) || round !== t.round || (had && !(had.called === "fight" && !lock?.called)) || !late(t, at)) return scene;
  const row = { by: characterId, name: nameOf(scene, characterId), label: said(lock?.label, 160), degree: lock?.degree || null, family: lock?.family || null, at, ...(lock?.called ? { called: lock.called } : {}),
    ...(lock?.words ? { words: said(lock.words, 600) } : {}), ...(lock?.own ? { own: smartClamp(String(lock.own), TABLE_CAPS.own) } : {}), ...(lock?.recall ? { recall: smartClamp(String(lock.recall), TABLE_CAPS.recall) } : {}), ...(lock?.roll ? { roll: lock.roll } : {}), ...(lock?.joined ? { joined: lock.joined } : {}), ...(lock?.uses?.id ? { uses: lock.uses } : {}),
    ...(HOWS.includes(lock?.how) && (lock.how === "hold" || (lock.with !== characterId && isMember(scene, lock.with))) ? { how: lock.how, ...(lock.how === "hold" ? {} : { with: lock.with }), ...(lock.how === "join" && lock.craft?.id ? { craft: lock.craft, die: num(lock.die), known: num(lock.known) } : {}) } : {}) };
  const { [characterId]: _, ...away } = t.awayPlayed;   // choosing for yourself is being back
  return withTable(scene, { locks: { ...t.locks, [characterId]: row }, failed: null, ...(lock?.called ? {} : { awayPlayed: away }), ...(lock?.sheet ? { sheets: { ...t.sheets, [characterId]: smartClamp(String(lock.sheet), TABLE_CAPS.sheet) } } : {}) }, at);
}
/** The fight is over: the place-holder goes, and the choice is theirs again. Pure. */
export function backFromFight(scene, characterId, at) {
  const t = tableOf(scene), { [characterId]: l, ...rest } = t.locks;
  return l?.called === "fight" && late(t, at) ? withTable(scene, { locks: rest }, at) : scene;
}
/** ⛔ The leader decides whether the party goes on without somebody, never what they do: wait (counted), hold back, or let the GM play them. Pure. */
export function callStraggler(scene, leaderId, characterId, choice, { round, at }) {
  const t = tableOf(scene);
  if (leaderOf(scene) !== leaderId || round !== t.round || t.locks[characterId] || characterId === leaderId || !isMember(scene, characterId)) return scene;
  if (choice === "wait") return withTable(scene, { held: { ...t.held, [characterId]: num(t.held[characterId]) + 1 }, heldAt: at }, at);
  if (choice === "gm") return playAway(scene, characterId, { by: "leader", at });
  return choice === "guard" ? lockAction(scene, characterId, { called: "guard", family: "PROTECT", label: "holds back and keeps watch" }, { round, at }) : scene;
}

// ═══ AWAY FROM THE TABLE (CCODE-777; Aevi's addendum 4) ═══
// ERIK, 2026-12-12: "if a party has a player afk... they become gm played just like a powerful companion npc."
/** ⛔ The GM plays somebody until they choose for themselves again: because the leader said so, because they did before stepping away, or because a round waited
 *  long enough on them alone. Somebody has to be left who is playing. One who led hands it on: the hour and the road are the leader's to carry. Pure. */
export function playAway(scene, characterId, { by, at }) {
  const t = tableOf(scene), here = members(scene).filter(m => m.characterId !== characterId && !t.awayPlayed[m.characterId]);
  if (!isMember(scene, characterId) || t.awayPlayed[characterId] || !here.length) return scene;
  const next = withTable(scene, { awayPlayed: { ...t.awayPlayed, [characterId]: { since: at, by } } }, at);
  if (leaderOf(scene) !== characterId) return next;
  const first = here.map(m => t.locks[m.characterId]).filter(l => l && !l.called).sort((a, b) => String(a.at).localeCompare(String(b.at)))[0], to = first?.by || here[0].characterId;   // whoever chose first this round, or else has been here longest
  return setLeader(withTable(next, { passed: { from: characterId, to } }), to, at);
}
/** Back, and playing. It does not bring the lead back with it (CCODE-771). Pure. */
export function backFromAway(scene, characterId, at = null) { const t = tableOf(scene), { [characterId]: was, ...awayPlayed } = t.awayPlayed; return was ? withTable(scene, { awayPlayed, ...(at ? { here: { ...t.here, [characterId]: at } } : {}) }, at) : scene; }
/** "I'm still here": the round goes on waiting for them, from now. Pure. */
export function stillHere(scene, characterId, at) {
  const t = tableOf(scene);
  return !isMember(scene, characterId) || t.awayPlayed[characterId] || String(t.here[characterId] || "") >= String(at) ? scene : withTable(scene, { here: { ...t.here, [characterId]: at } }, at);
}
/** When the table last had a sign of this member: a choice, a line in the chat (that there was one, never what it said), a want, or "I'm still here". Pure. */
export function heardFrom(scene, characterId) {
  const t = tableOf(scene);
  return [t.locks[characterId]?.at, t.here[characterId], scene?.intents?.[characterId]?.at, ...t.chat.filter(c => c.by === characterId).map(c => c.at)].filter(Boolean).map(String).sort().pop() || "";
}
/** How many minutes the round has waited on somebody who has not chosen; null when it is not waiting on them, or when nobody has chosen yet, because a table
 *  nobody is at is asleep and not stalled. It counts from the last choice made, and starts again at any sign of them and at the leader's "wait for them". Pure. */
export function waitedOn(scene, characterId, at) {
  const t = tableOf(scene), locks = Object.values(t.locks);
  if (!waitingOn(scene).includes(characterId) || !locks.some(l => !l.called)) return null;
  const since = [...locks.map(l => l.at), ...Object.values(t.awayPlayed).map(a => a.since), t.heldAt, heardFrom(scene, characterId)].filter(Boolean).map(String).sort().pop();
  return Math.max(0, (Date.parse(at) - Date.parse(since)) / 60000);
}
/** ⛔ ERIK, 2026-12-13: "I'm ok with the away timer and if the leader is away it will switch to an active player." EVERYBODY the round still waits on, once it has waited this
 *  long on each of them, or nobody. (Until CCODE-786 it was only ever the last one missing, so two who had gone to bed held the third all evening.) While any of them is
 *  about, the round is theirs to finish choosing in and nobody is taken. Pure. */
export function overdue(scene, { at, minutes }) {
  const t = tableOf(scene), who = waitingOn(scene);
  return num(minutes) > 0 && !t.telling && !t.failed && who.every(id => (waitedOn(scene, id, at) ?? -1) >= num(minutes)) ? who : [];
}
/** Whose act the GM's hand takes them into this round: the leader's, when the leader has one of their own; otherwise whoever chose one first. Pure. */
export function followedBy(scene) {
  const own = Object.values(tableOf(scene).locks).filter(l => !l.called && !l.how).sort((a, b) => String(a.at).localeCompare(String(b.at)));
  return (own.find(l => l.by === leaderOf(scene)) || own[0])?.by || null;
}

// ═══ GOING WITH SOMEBODY (CCODE-777; Aevi's addendum 3) ═══
// ERIK, 2026-12-12: "We want the ability to take turns, but also to intentionally go with someone else - that allows for blocking and for joint skills."
// ⛔ NO NUMBER HERE IS NEW: a helper is what a companion is (`companionBonus`, its cap with it), and a joint is two crafts in one action (`noveltyOf`).
const HOWS = ["back", "join", "cover", "hold"];
const familiesOf = (lock) => { const tags = arr(lock?.roll?.tags).map(x => String(x).toLowerCase()); return new Set([String(lock?.family || "").toUpperCase(), ...arr(lock?.roll?.families), ...Object.entries(DEFAULT_TAG_FAMILIES).filter(([, list]) => list.some(x => tags.includes(x))).map(([f]) => f), ...(HARM_BY_DEFAULT_TAGS.some(x => tags.includes(x)) ? ["HARM"] : [])].filter(Boolean)); };
/** Everybody who is with this member on what they do this round, the GM's hand included: `[{ id, name, how, fits, craft }]`. Pure. */
export function besides(scene, characterId) {
  const t = tableOf(scene), lock = t.locks[characterId], wants = familiesOf(lock), lead = Object.keys(t.awayPlayed).length ? followedBy(scene) : null;
  return members(scene).filter(m => m.characterId !== characterId).map(m => {
    const l = t.locks[m.characterId], how = l ? (l.with === characterId ? l.how : null) : t.awayPlayed[m.characterId] && lead === characterId ? "back" : null;
    return how && { id: m.characterId, name: m.name, how, fits: arr(m.does).some(f => wants.has(String(f).toUpperCase())), ...(l?.craft ? { craft: l.craft } : {}) };
  }).filter(Boolean);
}
/** ⛔ WHOSE CRAFT IS IN THIS ACT WITH THEIRS (CCODE-783; Aevi's F132). Joined before they chose, it was in the roll. Chosen first, the act stays open until the round is told:
 *  the first craft put into it is part of it, and a pair the two have found before counts as it would have. ⛔ Whether a NEW pair finds something is the JOINER'S die, thrown as
 *  they join and not shown: a strong success already on the table must not be a reason to ask for a craft. One craft an act; an act with none has nothing to join. Pure. */
export function jointOn(scene, characterId) {
  const locks = tableOf(scene).locks, l = locks[characterId];
  if (l?.joined) return { ...l.joined, late: false };
  if (!l?.uses?.id || l.called || l.how) return null;
  const j = Object.values(locks).filter(x => x.how === "join" && x.with === characterId && x.craft?.id && x.craft.id !== l.uses.id).sort((a, b) => String(a.at).localeCompare(String(b.at)))[0];
  return j ? { by: j.by, name: j.name, craft: j.craft, mine: l.uses, fresh: !num(j.known), late: true, die: num(j.die), known: num(j.known) } : null;
}
/** ⛔ WHAT THE OTHERS DO TO A ROLL ALREADY MADE: the same die, read against a better chance. It can only help, and a critical stands as it fell. Null when nobody is
 *  with them or nothing was rolled. Whoever joins after the roll is a pair of hands as well: the roll did not have them in it. Pure. */
export function helpOn(scene, characterId) {
  const l = tableOf(scene).locks[characterId], r = l?.roll, by = r ? besides(scene, characterId) : [];
  if (!by.length) return null;
  const hands = by.filter(b => b.fits && b.how !== "cover" && b.id !== l.joined?.by), plus = Math.min(Math.max(0, num(r.room)), num(r.per) * hands.length), solo = num(r.solo), j = jointOn(scene, characterId), pair = j?.late ? j.known : 0;
  const chance = Math.max(num(r.lo), Math.min(num(r.hi), num(r.raw) + plus + solo + pair)), read = !["partial", "failure"].includes(l.degree) ? l.degree : r.d <= chance ? "success" : r.d <= chance + num(r.band) ? "partial" : l.degree;
  const found = !!(j?.late && j.fresh && ["success", "crit_success"].includes(read) && j.die > 0 && j.die <= num(r.crit)), degree = found ? "crit_success" : read;
  return { by: by.map(b => ({ name: b.name, how: b.how })), hands: hands.map(b => b.name), plus, solo, chance, degree, was: l.degree, ...(pair ? { pair } : {}), ...(found ? { found } : {}) };
}
/** Something that happens to the party and is nobody's choice. `now` is a thing the whole table needs told at once (somebody arrives, the road ends, the night is
 *  over); without it, it waits for the next round. ✅ CCODE-947: `arrival` marks the opening a newcomer's game asks for before any round is told (with `now`), and
 *  `came` the line one posts who sits down after (without it). Pure. */
export function postEvent(scene, { by, text, at, now = false, arrival = false, came = false }) {
  const t = tableOf(scene), line = smartClamp(String(text || "").trim(), 1600);
  return !line || !isMember(scene, by) || t.events.some(e => e.by === by && e.at === at) ? scene : withTable(scene, { events: [...t.events, { by, text: line, at, ...(now ? { now: true } : {}), ...(now && arrival ? { arrival: true } : {}), ...(!now && came ? { came: true } : {}) }].slice(-6), ...(now ? { failed: null } : {}) }, at);
}
/** Is there a round to tell? Everybody has chosen, and at least one of them did it themselves; or something has happened that cannot wait.
 *  ✅ CCODE-947: an arrival is something that cannot wait only while nobody has a choice in; once somebody has, it is told with the round they are all choosing for. Pure. */
export function needsTelling(scene) {
  const t = tableOf(scene), locks = Object.values(t.locks), chosen = locks.some(l => !l.called);
  return members(scene).length > 1 && !t.failed && ((!waitingOn(scene).length && chosen) || t.events.some(e => e.now && !(e.arrival && chosen)));
}
/* ✅ CCODE-947 — ARRIVALS (Aevi's `po/SPEC_party_cost.md` §4, rewritten after CCode's review; ERIK, 2026-12-16: "proceed with your builds").
 * Each game that opened a party's scene before any round was told asked for it to be told at once. So Usnea's arrival fired a round while Vell was typing, and a
 * third player joining a minute later fired another. Now that opening is marked `arrival`; it is claimed only once nobody has joined for the quiet
 * (`rules.party.arrivalQuietSeconds`), and only while nobody has chosen (`needsTelling`). Somebody who sits down after the first round posts a line that waits for the
 * next one (`cameNow`), so the story says they came. The ends of roads and the mornings keep their tell-now as they were. */
export const ARRIVAL_QUIET_S = 15;
/** Is the door still open: has somebody arrived, before any round was told, less than the quiet ago? Pure. */
export function doorOpen(scene, at, quiet = ARRIVAL_QUIET_S) {
  const last = tableOf(scene).events.filter(e => e.arrival).map(e => Date.parse(e.at)).filter(Number.isFinite).sort((a, b) => a - b).pop();
  return last != null && Date.parse(at) - last < Math.max(0, Number(quiet) || 0) * 1000;
}
/** Has this member just sat down at a table whose story is under way: rounds told, none of them for them, and no line yet that they came? Pure. */
export function cameNow(scene, characterId) {
  const t = tableOf(scene);
  return isMember(scene, characterId) && t.rounds.length > 0 && !t.rounds.some(r => arr(r.for).includes(characterId)) && !t.events.some(e => e.by === characterId && e.came);
}
/* ✅ CCODE-946 — ONE GAME TELLS A SCENE (Aevi's `po/SPEC_party_cost.md` §2; ERIK, 2026-12-16: "yes, build one teller per scene now").
 * Whichever game claimed first told the round, and it builds the prompt from its own character's history, so a change of teller stored the whole prompt again:
 * 117,804 characters in Aevi's run, about 19¢ a round of three. With three games polling, a change was the usual case. Now the round belongs first to the game
 * that told this scene's last round, or before any to the leader's, while that character is seated and not played as away. Anybody else may claim it only once
 * it has been ready for the grace (`rules.party.tellerGraceSeconds`). A game that has gone is waited on once, and whoever tells is the preferred teller from then
 * on. The three-minute takeover of a teller who claimed and vanished is as it was. */
export const TELLER_GRACE_S = 20;
/** Whose game should tell the round: the last round's teller, else the leader, while seated and not played as away; null when neither. Pure. */
export function preferredTeller(scene) {
  const t = tableOf(scene), ok = (id) => !!id && isMember(scene, id) && !t.awayPlayed[id], last = lastRound(scene)?.by, lead = leaderOf(scene);
  return ok(last) ? last : ok(lead) ? lead : null;
}
/** When the round became ready to tell: the latest choice, tell-now event, or member played as away. Not `updatedAt`, which a line of chat moves. Pure. */
export function readySince(scene) {
  const t = tableOf(scene);
  return [...Object.values(t.locks).map(l => l?.at), ...t.events.filter(e => e.now).map(e => e.at), ...Object.values(t.awayPlayed).map(a => a?.since)].filter(Boolean).map(String).sort().pop() || "";
}
/** May this game claim the round now? The preferred teller at once, and so anybody when nobody is preferred; everybody else once it has waited the grace. Pure. */
export function mayClaim(scene, by, at, grace = TELLER_GRACE_S) {
  const p = preferredTeller(scene), since = Date.parse(readySince(scene));
  return !p || p === by || !Number.isFinite(since) || Date.parse(at) - since >= Math.max(0, Number(grace) || 0) * 1000;
}
/** ⛔ ONE GM CALL FOR A ROUND. Every client may ask to tell it, under the same compare-and-swap as a lock, and only the one whose name is on it calls. A teller who
 *  vanished is out of time after three minutes, and after three of those it stops and says so: a round that cannot be told must not be paid for all night.
 *  ✅ CCODE-946: and it is the preferred teller's first (`mayClaim`). Pure. */
export function claimTelling(scene, { by, at, round, grace = TELLER_GRACE_S, quiet = ARRIVAL_QUIET_S }) {
  const t = tableOf(scene), tries = (t.telling?.round === round ? num(t.telling.tries) : 0) + 1;
  if (round !== t.round || !isMember(scene, by) || !needsTelling(scene) || !late(t, at) || !mayClaim(scene, by, at, grace) || doorOpen(scene, at, quiet)) return scene;   // ✅ CCODE-947: and not while the door is open
  if (tries > TRIES) return withTable(scene, { telling: null, failed: { by, at, why: `asked ${TRIES} times and nothing came back` } }, at);
  return withTable(scene, { telling: { by, at, round, tries } }, at);
}
export const isTeller = (scene, { by, at, round }) => { const g = tableOf(scene).telling; return !!g && g.by === by && g.at === at && g.round === round; };
/** The call failed: the choices stand, and everybody is told so. Pure. */
export function failRound(scene, { round, by, at, why }) { return isTeller(scene, { by, at, round }) ? withTable(scene, { telling: null, failed: { by, at, why: said(why, 160) } }) : scene; }
/** Somebody asks again. Pure. */
export function askAgain(scene, { round }) { const t = tableOf(scene); return t.round === round && t.failed ? withTable(scene, { failed: null, telling: null }) : scene; }

/** Aevi's order inside a round, when it matters who is first: protect, know, harm, restore, and everything else as it was locked. Pure. */
export function tellingOrder(scene) {
  const rank = (l) => { const i = RESOLVE_ORDER.indexOf(String(l.family || "").toUpperCase()); return i < 0 ? RESOLVE_ORDER.length : i; };
  return Object.values(tableOf(scene).locks).sort((a, b) => rank(a) - rank(b) || String(a.at).localeCompare(String(b.at)));
}

/** ⛔ THE TELLING LANDS: ONCE. A result for a round that has moved on is dropped, whoever made it. `told` is what the GM was shown: a choice or an event that came in
 *  after it stays, for the next. Pure. */
export function resolveRound(scene, { round, by, at, result, told = null }) {
  const t = tableOf(scene);
  if (round !== t.round || !result?.shared) return scene;
  const was = told || { locks: Object.fromEntries(Object.entries(t.locks).map(([id, l]) => [id, l.at])), events: t.events.map(e => e.at) };
  const kept = Object.fromEntries(Object.entries(t.locks).filter(([id, l]) => was.locks[id] !== l.at)), did = {}, joints = {};
  for (const [id, l] of Object.entries(t.locks)) if (!kept[id]) { const h = helpOn(scene, id), j = jointOn(scene, id); joints[id] = j; did[id] = { label: l.label, degree: h?.degree || l.degree || null, at: l.at, ...(l.uses?.id && !l.how ? { used: l.uses } : {}), ...(l.called ? { called: l.called } : {}), ...(l.how ? { how: l.how, with: l.with || null } : {}), ...(j ? { joined: j.by, joinedTo: j.mine?.id, ...(j.fresh ? { fresh: true } : {}), ...(j.late ? { joinedWith: j.craft.id } : {}) } : {}), ...(h ? { helped: h } : {}) }; }
  for (const id of Object.keys(t.awayPlayed)) if (!did[id] && !kept[id] && isMember(scene, id)) did[id] = { label: "was away, and the GM played them", away: true, how: "back", with: followedBy(scene) };
  const ops = { ...(result.ops || {}) };
  for (const [id, l] of Object.entries(t.locks)) if (did[id] && joints[id] && ops[id]?.discovery !== undefined) { const { discovery, ...rest } = ops[id]; ops[id] = rest; }   // a pair's find is both of theirs, and neither one's craft
  for (const [id, j] of Object.entries(joints)) if (j?.fresh && (j.late ? did[id].helped?.found : did[id].degree === "crit_success") && did[j.by]) {
    const d = result.ops?.[id]?.discovery || {}, found = { name: said(d.name, 60) || said(`${j.mine?.name || "One craft"} with ${j.craft?.name || "another"}`, 60), description: said(d.description, 300), ids: [j.mine?.id, j.craft?.id].filter(Boolean), names: [j.mine?.name, j.craft?.name].filter(Boolean) };
    if (found.ids.length === 2) { did[id].found = { ...found, with: nameOf(scene, j.by) }; did[j.by].found = { ...found, with: nameOf(scene, id) }; }
  }
  for (const [id, n] of Object.entries(result.took || {})) if (did[id]) did[id].took = n;
  const row = { n: round, at, by, lead: leaderOf(scene), ...(arr(result.names).length ? { names: result.names } : {}), shared: result.shared, summary: result.summary || "", private: result.private || {}, choices: result.choices || {}, ops, world: result.world || {}, people: arr(result.people), facts: arr(result.facts), did, ...(t.passed && leaderOf(scene) === t.passed.to && isMember(scene, t.passed.from) ? { passed: { ...t.passed, away: !!t.awayPlayed[t.passed.from] } } : {}), ...(Object.keys(result.apart || {}).length ? { apart: result.apart } : {}), for: members(scene).map(m => m.characterId) };
  return trimRounds(withTable(castRound(scene, result, at), { round: round + 1, locks: kept, held: {}, telling: null, failed: null, before: null, passed: null, events: t.events.filter(e => !was.events.includes(e.at)), rounds: [...t.rounds, row] }, at));
}
/** What each has taken into their own save need not be kept for them. The telling itself stays, and the newest round whole, for whoever opens the page next. Pure. */
function trimRounds(scene) {
  const t = tableOf(scene), only = (o, ids) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => ids.includes(k)));
  const untaken = (r) => arr(r.for).filter(id => isMember(scene, id) && num(t.took[id]) < r.n);
  // somebody the GM played for a long evening has all of it to live when they come back: what it did to them, and a line of what it was
  const old = t.rounds.slice(0, -TABLE_CAPS.rounds).filter(r => untaken(r).length).slice(-TABLE_CAPS.waiting).map(r => { const ids = untaken(r); return { ...r, shared: r.summary || smartClamp(r.shared, 300), private: {}, choices: {}, ops: only(r.ops, ids), did: only(r.did, ids), for: ids, facts: [],
    people: arr(r.people).map(p => ({ op: p.op, name: p.name, ...(p.title ? { title: p.title } : {}), toward: p.toward })), brief: true }; });
  const rounds = t.rounds.slice(-TABLE_CAPS.rounds).map((r, i, all) => {
    const ids = arr(r.for).filter(id => isMember(scene, id) && num(t.took[id]) < r.n), last = i === all.length - 1;
    return last ? { ...r, ops: only(r.ops, ids) } : { ...r, private: only(r.private, ids), choices: only(r.choices, ids), ops: only(r.ops, ids), ...(ids.length ? {} : { world: {}, people: [], facts: [] }) };
  });
  return withTable(scene, { rounds: [...old, ...rounds] });
}
export function tookRound(scene, characterId, n) { const t = tableOf(scene); return num(t.took[characterId]) >= n || !isMember(scene, characterId) ? scene : trimRounds(withTable(scene, { took: { ...t.took, [characterId]: n } })); }
/** The rounds this member has not lived yet, oldest first. Pure. */
export function roundsToTake(scene, characterId, took = 0) { return tableOf(scene).rounds.filter(r => r.n > num(took) && arr(r.for).includes(characterId)); }
export const lastRound = (scene) => tableOf(scene).rounds.slice(-1)[0] || null;

/** What the telling did to the party's people and its record. Pure. */
function castRound(scene, result, at) {
  const t = tableOf(scene), cast = { ...t.cast }, who = (n) => members(scene).find(m => m.characterId === n || namesMatch(m.name, String(n)))?.characterId || null;
  for (const u of arr(result.people)) {
    if (!u?.name || who(u.name)) continue;
    const alike = Object.values(cast).filter(c => samePerson(c, u)), one = alike.find(c => exactly(c, u)) || (alike.length === 1 ? alike[0] : null);
    const id = one?.id || normName(u.name).replace(/ /g, "-").slice(0, 48);   // prose-cap-ok: an id
    if (!id) continue;
    const toward = { ...(one?.toward || {}) };
    for (const [k, w] of Object.entries(u.toward || {})) { const m = who(k); if (!m) continue; const was = toward[m] || { r: 0 };
      toward[m] = { ...was, r: Math.max(-10, Math.min(10, num(was.r) + Math.max(-2, Math.min(2, num(w?.delta ?? w))))), ...(w?.note ? { seen: said(w.note, 200) } : {}) }; }
    const longer = !one || normName(u.name).length > normName(one.name).length;
    cast[id] = { ...(one || { id, from: null }), name: longer ? said(u.name, 80) : one.name, aka: [...new Set([...(one ? goesBy(one) : []), u.name].filter(n => normName(n) !== normName(longer ? u.name : one.name)))].slice(0, 4),
      title: said(u.title, 60) || one?.title || null, role: said(u.role, 120) || one?.role || null, about: one?.about || said(u.description, 200) || null, ...(u.state ? { state: said(u.state, 120) } : {}), toward, at };
  }
  const facts = [...t.facts], all = members(scene).map(m => m.characterId);
  for (const f of arr(result.facts)) {
    const claim = f.op === "claim", settled = { confirm: "confirmed", refute: "refuted", expose: "exposed" }[f.op] || null, text = said(f?.now || f?.text, 260), old = facts.findIndex(x => sameThing(x.text, f?.text || ""));
    if (f.op === "resolve") { if (old >= 0) facts.splice(old, 1); continue; }
    if (settled) { if (old >= 0) facts[old] = { ...facts[old], status: settled, at }; continue; }
    if (!text || !["add", "change", "claim"].includes(f.op || "add")) continue;
    const knows = arr(f.knownTo).map(who).filter(Boolean), knownTo = knows.length ? knows : all;
    const row = { text, basis: claim ? "said" : "shown", ...(claim ? { saidBy: said(f.saidBy, 60), status: "open" } : {}), at };
    if (old >= 0) facts[old] = { ...row, knownTo: [...new Set([...arr(facts[old].knownTo), ...knownTo])] }; else facts.push({ ...row, knownTo });
  }
  return withTable(scene, { cast, facts: facts.slice(-TABLE_CAPS.facts) });
}

/** ⛔ WHAT GOES HOME (S5). Every round has already put its own changes in each player's save as it landed; what is left for the leaving is what no one round says:
 *  somebody met here whom their story never got, the fuller name the party has for somebody it has, and what was shown or said while they were here. `holds` is
 *  what the save has: `{ people: [{ id, name, aka, title }], facts: [text] }`. Pure. */
export function digestTable(scene, characterId, holds = {}) {
  const t = tableOf(scene), mine = arr(holds.people), known = (c) => mine.find(p => samePerson(p, c)), people = [];
  for (const c of Object.values(t.cast)) {
    const toward = c.toward?.[characterId], had = known(c), more = had && normName(had.name).split(" ").every(w => normName(c.name).split(" ").includes(w)) && normName(c.name) !== normName(had.name);
    if (had ? !more && !(c.title && !had.title) : !toward) continue;   // somebody else's, whom this player never met; or nothing to add
    people.push({ ...(had ? { id: had.id, ...(more ? { fuller: true } : {}) } : {}), name: c.name, title: c.title || null, role: c.role || null, about: c.about || null, r: had ? 0 : num(toward?.r), seen: toward?.seen || null });
  }
  const facts = t.facts.filter(f => arr(f.knownTo).includes(characterId) && f.at && !arr(holds.facts).some(x => sameThing(x, f.text))).map(f => ({ text: f.text, saidBy: f.saidBy || null, status: f.status || null, basis: f.basis }));
  return { people: people.slice(0, 12), facts: facts.slice(0, 12) };
}
