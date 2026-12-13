// table.js — THE SHARED TABLE (CCODE-774; Aevi's P42, `po/SPEC_aevi_shared_table.md`; Erik 2026-12-12: "a shared screen represents a shared story").
// While a party is together the SCENE FILE owns what the party shares: who is here, what has been said, and the talk between the players. Where they are and what hour it is were already the scene's (`partytime.js`); this does not keep a second clock.
//
// ⛔ EVERY WRITE IS A PURE FUNCTION OF THE SCENE IT IS GIVEN, run again on the winner when two land at once (`party.pushSceneWithMerge`). So each one must be
// safe to run twice, and must say no by handing the scene back unchanged.
// ⛔ `table.chat` IS BETWEEN THE PLAYERS. Nothing that builds a prompt may read it (§462 holds that by reading the source).
import { namesMatch, smartClamp, normName } from "./namematch.js";
import { leaderOf, RESOLVE_ORDER } from "./party.js";
import { sameThing, basisOf, speakerName } from "./claims.js";
import { RATING_ORDER, RATING_LEVEL } from "./playerprofile.js";

export const TABLE_CAPS = { chat: 60, line: 240, cast: 24, facts: 40, rounds: 8, own: 6000, sheet: 2600 };
const arr = (x) => (Array.isArray(x) ? x : []), num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
const said = (s, n) => smartClamp(String(s ?? "").replace(/\s+/g, " ").trim(), n);
const members = (scene) => arr(scene?.party);
const isMember = (scene, id) => members(scene).some(m => m.characterId === id);
const nameOf = (scene, id) => members(scene).find(m => m.characterId === id)?.name || "someone";

/** The table of a scene, whole, whatever an older scene file is missing, and with whatever a newer game put there. Pure. */
export function tableOf(scene) {
  const t = scene?.table || {};
  return { ...t, v: 1, cast: t.cast || {}, facts: arr(t.facts), chat: arr(t.chat), round: Math.max(1, num(t.round)), locks: t.locks || {}, held: t.held || {}, telling: t.telling || null, failed: t.failed || null, events: arr(t.events), rounds: arr(t.rounds), took: t.took || {}, sheets: t.sheets || {} };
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

/** What this player's story holds about these people and this place: what it has shown, and what was claimed and how that stands. Nothing that is being kept
 *  from them, and no lie of their own. Pure. */
export function factsOf(character, { names = [], limit = 10 } = {}) {
  const about = [...new Set(names.flatMap(n => String(n || "").split(/[^\p{L}'’-]+/u)).filter(w => w.length >= 4 && /^\p{Lu}/u.test(w)))].map(w => new RegExp(`(?<!\\p{L})${w.replace(/[.*+?^${}()|[\]\\-]/g, "\\$&")}(?!\\p{L})`, "u"));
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
/** Somebody leaves: their people go with them, and nobody's standing with them is kept. Pure. */
export function unseat(scene, characterId) {
  if (!scene?.table) return scene;
  const t = tableOf(scene), cast = {}, drop = (o) => { const n = { ...o }; delete n[characterId]; return n; };
  for (const c of Object.values(t.cast)) if (c.with !== characterId) cast[c.id] = { ...c, toward: drop(c.toward || {}) };
  return withTable(scene, { cast, locks: drop(t.locks), held: drop(t.held), took: drop(t.took), sheets: drop(t.sheets), ...(t.telling?.by === characterId ? { telling: null } : {}),
    ...(members(scene).filter(m => m.characterId !== characterId).length < 2 ? { locks: {}, held: {}, events: [], telling: null, failed: null } : {}) });   // one player is not a table, and what they had chosen there is theirs to choose again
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
export function waitingOn(scene) { const l = tableOf(scene).locks; return members(scene).filter(m => !l[m.characterId]).map(m => m.characterId); }

/** ⛔ CHOOSING LOCKS. What was rolled is in the lock, so it is never rolled again, and a choice stands until it is told. One place-holder can be changed for a real
 *  choice: "is in a fight of their own", when the fight ends in time. Nothing locks into a round that is being told. Pure. */
export function lockAction(scene, characterId, lock, { round, at }) {
  const t = tableOf(scene), had = t.locks[characterId];
  if (!isMember(scene, characterId) || round !== t.round || (had && !(had.called === "fight" && !lock?.called)) || !late(t, at)) return scene;
  const row = { by: characterId, name: nameOf(scene, characterId), label: said(lock?.label, 160), degree: lock?.degree || null, family: lock?.family || null, at, ...(lock?.called ? { called: lock.called } : {}),
    ...(lock?.words ? { words: said(lock.words, 600) } : {}), ...(lock?.own ? { own: smartClamp(String(lock.own), TABLE_CAPS.own) } : {}) };
  return withTable(scene, { locks: { ...t.locks, [characterId]: row }, failed: null, ...(lock?.sheet ? { sheets: { ...t.sheets, [characterId]: smartClamp(String(lock.sheet), TABLE_CAPS.sheet) } } : {}) }, at);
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
  if (choice === "wait") return withTable(scene, { held: { ...t.held, [characterId]: num(t.held[characterId]) + 1 } }, at);
  return choice === "guard" || choice === "gm" ? lockAction(scene, characterId, { called: choice, family: choice === "guard" ? "PROTECT" : null, label: choice === "gm" ? "is played by the GM this round" : "holds back and keeps watch" }, { round, at }) : scene;
}
/** Something that happens to the party and is nobody's choice. `now` is a thing the whole table needs told at once (somebody arrives, the road ends, the night is
 *  over); without it, it waits for the next round. Pure. */
export function postEvent(scene, { by, text, at, now = false }) {
  const t = tableOf(scene), line = smartClamp(String(text || "").trim(), 1600);
  return !line || !isMember(scene, by) || t.events.some(e => e.by === by && e.at === at) ? scene : withTable(scene, { events: [...t.events, { by, text: line, at, ...(now ? { now: true } : {}) }].slice(-6), ...(now ? { failed: null } : {}) }, at);
}
/** Is there a round to tell? Everybody has chosen, and at least one of them did it themselves; or something has happened that cannot wait. Pure. */
export function needsTelling(scene) {
  const t = tableOf(scene), locks = Object.values(t.locks);
  return members(scene).length > 1 && !t.failed && ((!waitingOn(scene).length && locks.some(l => !l.called)) || t.events.some(e => e.now));
}
/** ⛔ ONE GM CALL FOR A ROUND. Every client may ask to tell it, under the same compare-and-swap as a lock, and only the one whose name is on it calls. A teller who
 *  vanished is out of time after three minutes, and after three of those it stops and says so: a round that cannot be told must not be paid for all night. Pure. */
export function claimTelling(scene, { by, at, round }) {
  const t = tableOf(scene), tries = (t.telling?.round === round ? num(t.telling.tries) : 0) + 1;
  if (round !== t.round || !isMember(scene, by) || !needsTelling(scene) || !late(t, at)) return scene;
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
  const kept = Object.fromEntries(Object.entries(t.locks).filter(([id, l]) => was.locks[id] !== l.at)), did = {};
  for (const [id, l] of Object.entries(t.locks)) if (!kept[id]) did[id] = { label: l.label, degree: l.degree || null, at: l.at, ...(l.called ? { called: l.called } : {}) };
  const row = { n: round, at, by, lead: leaderOf(scene), shared: result.shared, summary: result.summary || "", private: result.private || {}, choices: result.choices || {}, ops: result.ops || {}, world: result.world || {}, people: arr(result.people), facts: arr(result.facts), did, for: members(scene).map(m => m.characterId) };
  return trimRounds(withTable(castRound(scene, result, at), { round: round + 1, locks: kept, held: {}, telling: null, failed: null, before: null, events: t.events.filter(e => !was.events.includes(e.at)), rounds: [...t.rounds, row] }, at));
}
/** What each has taken into their own save need not be kept for them. The telling itself stays, and the newest round whole, for whoever opens the page next. Pure. */
function trimRounds(scene) {
  const t = tableOf(scene), only = (o, ids) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => ids.includes(k)));
  const rounds = t.rounds.slice(-TABLE_CAPS.rounds).map((r, i, all) => {
    const ids = arr(r.for).filter(id => isMember(scene, id) && num(t.took[id]) < r.n), last = i === all.length - 1;
    return last ? { ...r, ops: only(r.ops, ids) } : { ...r, private: only(r.private, ids), choices: only(r.choices, ids), ops: only(r.ops, ids), ...(ids.length ? {} : { world: {}, people: [], facts: [] }) };
  });
  return withTable(scene, { rounds });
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
