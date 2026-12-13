// strands.js — SPLIT UP, STAY A PARTY (CCODE-792; Aevi's `po/SPEC_aevi_shared_table.md`, addendum 7).
// ⛔ ERIK, 2026-12-13: "limited autonomy to explore and act in an area without waiting on anyone who isn't in the same exact area. This allows players to break up while
// staying in the same party and do separate fights and challenges while everyone gets to read about their friends' adventures. They can even go help out if needed."
//
// A STRAND is the members standing in the same exact place: one location, one room. The party file (`world/scenes/<id>.json`) holds every strand. Each strand has its own
// place, clock, table, beats and fight; the party keeps one roster, one leader, one talk between the players, and one list of what each strand has been doing.
//
// ⛑ HOW IT STAYS SIMPLE: everything that reads or writes a party scene (`table.js`, `round.js`, `partytime.js`, `party.js`, the page) is given a VIEW, a scene that holds one strand
// and looks exactly like a party of that size. `inStrand` lends a write its view and folds the result back. A party that is together has no strands, its view is the scene itself,
// and nothing here runs. So a strand of two waits only on its two, a strand of one plays its own turns, and neither `table.js` nor the page had to learn to count strands.
//
// ⛔ EVERY FUNCTION IS PURE AND SAFE TO RUN TWICE, like every write of the scene: two that land at once are run again on the winner.
import { leaderOf, CAPS } from "./party.js";
import { tableOf, unseat, joinTables, withoutTalk, withTalkOf } from "./table.js";
import { partyHours, placeWords, shortName, cleanPlace } from "./partytime.js";
import { ADVANCE } from "./worldtime.js";
import { smartClamp, normName } from "./namematch.js";
import { walkingDays } from "./worldmap.js";

export const STRANDS = { hours: 6, meanwhile: 24, words: 6, told: 3000, walkDays: 0.5 };
const arr = (x) => (Array.isArray(x) ? x : []), obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {}), num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0), r2 = (x) => Math.round(x * 100) / 100;
const MAIN = "", OWN = ["place", "locationId", "communityId", "settlementId", "time", "table", "beats", "turn", "encounter", "encounters", "placed"];
const members = (scene) => arr(scene?.party), nameOf = (scene, id) => members(scene).find(m => m.characterId === id)?.name || "someone";
/** How long a told round took: what it says of itself, or an ordinary beat (`applyTurn` counts it the same way). */
const roundHours = (row) => { const w = obj(row?.world), h = w.timeOps?.hoursPassed; return h != null && Number.isFinite(Number(h)) ? Math.max(0.25, Number(h)) : w.sceneEnded ? ADVANCE.sceneEnd : ADVANCE.beat; };
const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0] || "");

// ═══ WHO STANDS WITH WHOM ═══
export const isSplit = (scene) => Object.keys(obj(scene?.strands)).length > 0;
const keyOf = (scene, id) => Object.entries(obj(scene?.strands)).find(([, s]) => arr(s.ids).includes(id))?.[0] || MAIN;
const idsOf = (scene, key) => members(scene).map(m => m.characterId).filter(id => keyOf(scene, id) === key);
/** Who makes the calls that are one strand's own: the party's leader where they are, else whoever was given it there, else whoever has been in the party longest. */
function leadOf(scene, key) {
  const ids = idsOf(scene, key), all = leaderOf(scene), mine = key ? scene.strands[key].lead : scene.strandLead;
  return ids.includes(all) ? all : ids.includes(mine) ? mine : ids[0] || null;
}
const keysOf = (scene) => [MAIN, ...Object.keys(obj(scene?.strands))];
const part = (scene, key) => (key ? scene.strands[key] : scene);
const put = (scene, key, patch) => (key ? { ...scene, strands: { ...scene.strands, [key]: { ...scene.strands[key], ...patch } } } : { ...scene, ...patch });
const bare = withoutTalk;   // the talk is the party's, not a strand's (and `table.js` is the only file that reads it, §462)

/** ⛔ ONE STRAND AS A SCENE OF ITS OWN: who is there, where and when, and their table. Somebody not in the party sees the leader's. A party that is together is its own view. Pure. */
export function viewOf(scene, id) {
  if (!isSplit(scene)) return scene;
  const key = keyOf(scene, members(scene).some(m => m.characterId === id) ? id : leaderOf(scene)), ids = idsOf(scene, key), { strands, meanwhile, strandLead, ...out } = scene;
  if (key) for (const k of OWN) { if (strands[key][k] !== undefined) out[k] = strands[key][k]; else delete out[k]; }
  return { ...out, party: scene.party.filter(m => ids.includes(m.characterId)), leader: leadOf(scene, key), beats: arr(out.beats), table: withTalkOf(out.table, scene.table), strand: key || "main" };
}
/** A write of one strand, as a write of the party's file. `write` is given the view of whoever is writing, and may hand it back to say no. Pure when `write` is. */
export const inStrand = (id, write) => (scene) => {
  const view = viewOf(scene, id), next = write(view);
  return next === view ? scene : settleStrands(foldIn(scene, id, view, next));
};
function foldIn(scene, id, view, next) {
  if (!isSplit(scene)) return next;
  const key = keyOf(scene, members(scene).some(m => m.characterId === id) ? id : leaderOf(scene)), was = new Set(members(view).map(m => m.characterId)), fresh = members(next).filter(m => !members(scene).some(x => x.characterId === m.characterId));
  if (fresh.length && scene.party.length + fresh.length > CAPS.party) return scene;   // the party is as big as it may be, wherever its people stand
  let out = { ...scene };
  for (const k of Object.keys(next)) if (!OWN.includes(k) && !["party", "leader", "strand", "closedAt"].includes(k)) out[k] = next[k];
  out.party = [...scene.party.map(m => (was.has(m.characterId) ? members(next).find(x => x.characterId === m.characterId) : m)).filter(Boolean), ...fresh];
  if (next.leader !== view.leader) { if (view.leader === leaderOf(scene)) { if (next.leader) out.leader = next.leader; else delete out.leader; } else if (key) out = put(out, key, { lead: next.leader || null }); else out.strandLead = next.leader || null; }
  const own = {}, moved = !samePlace(view.place, next.place);
  for (const k of OWN) if (next[k] !== undefined || part(scene, key)[k] !== undefined) own[k] = next[k];
  if (moved) { out.moves = num(scene.moves) + 1; own.placed = out.moves; if (key) own.from = placeWords(view.place); }
  if (key) { own.table = bare(next.table); own.ids = [...arr(scene.strands[key].ids), ...fresh.map(m => m.characterId)]; out.table = withTalkOf(scene.table, next.table); }
  return tellOthers(put(out, key, own), key, view, next);
}

/** ⛔ The hour of one group, with the rounds told there that its leader's game has not counted yet: whoever walks in as a round lands must not be given that round's hours twice. */
const hourOf = (scene, key) => { const p = part(scene, key), ids = idsOf(scene, key), h = partyHours(p), t = tableOf(p); return h == null ? null : r2(h + t.rounds.filter(r => ids.includes(r.lead) && !r.apart?.[r.lead] && num(t.took[r.lead]) < r.n).reduce((a, r) => a + roundHours(r), 0)); };

// ═══ PLACES ═══
/** A room by any of the ways it is written; the open part of a place, whatever it is called, is the place itself. */
const roomKey = (p) => { const bareName = (s) => normName(s).replace(/^(the|a|an) /, ""), r = bareName(p?.room || ""), n = bareName(p?.name || ""); return r && r !== n ? r : ""; };
export const samePlace = (a, b) => (a?.locationId || null) === (b?.locationId || null) && roomKey(a) === roomKey(b);
/** ⛔ "ONE STEP AWAY" IS NOT A SHORT WALK HERE. Measured 2026-12-13 over the 183 placed locations: half of all `connections` are more than sixteen days' walk, and Harmonic
 *  Heights' nearest is forty-seven. So the area is what the addendum wants of it ("walking minutes, not days"): the same place, the same town, or a short walk. Pure. */
export function nearBy(a, b, locations = {}) {
  if (!a?.locationId || !b?.locationId) return false;
  if (a.locationId === b.locationId || (a.settlementId && a.settlementId === b.settlementId)) return true;
  const x = locations[a.locationId] || a.record, y = locations[b.locationId] || b.record, days = x && y ? walkingDays(x, y) : null;
  return days != null ? days <= STRANDS.walkDays : [[x, b], [y, a]].some(([from, to]) => from?.parentId === to.locationId || arr(from?.connections).includes(to.locationId));
}
/** How long it takes to walk from one to the other, in hours: a few minutes inside one place, at most half a day's walk anywhere in the area. Pure. */
export function walkHours(a, b, locations = {}) {
  if (a?.locationId === b?.locationId) return samePlace(a, b) ? 0 : 0.25;
  const x = locations[a?.locationId] || a?.record, y = locations[b?.locationId] || b?.record, days = x && y ? walkingDays(x, y) : null;
  return days == null ? 0.5 : Math.min(6, Math.max(0.25, r2(days * 10)));
}
/** Where going to `dest` would take somebody out of reach of the rest of a party that is spread out: the place the party is spread around, or null. Pure. */
export function leavesTheOthers(scene, id, dest, locations = {}) {
  if (!isSplit(scene) || !members(scene).some(m => m.characterId === id)) return null;
  const mine = keyOf(scene, id), lead = keyOf(scene, leaderOf(scene)), from = mine === lead ? keysOf(scene).filter(k => k !== mine && idsOf(scene, k).length) : [lead];
  return from.some(k => part(scene, k).place && !nearBy(part(scene, k).place, dest, locations)) ? part(scene, lead).place?.name || "this place" : null;
}

// ═══ GOING OFF, AND MEETING ═══
/** ⛔ SOMEBODY GOES THEIR OWN WAY and stays in the party: their own place, their own clock from this hour, and a table of one with their own people at it. Alone already, they walk.
 *  Nobody goes in the middle of a round: not once they have chosen, and not while it is told. `hours` is the walk. Pure. */
export function stepApart(scene, id, { place, hours = 0 }) {
  const view = viewOf(scene, id), key = keyOf(scene, id), now = partyHours(view), me = members(view).find(m => m.characterId === id);
  if (!me || !place?.locationId || now == null || samePlace(view.place, place)) return scene;
  const to = cleanPlace(place);
  if (view.party.length < 2) return walkTogether(scene, id, { place: to, hours });
  const t = tableOf(view), n = num(scene.moves) + 1, mine = `s${n}`;
  if (t.telling || (t.locks[id] && !t.locks[id].called)) return scene;
  const left = tableOf(unseat(view, id)), { [id]: receipt, ...encounters } = obj(view.encounters), only = (o) => (obj(o)[id] === undefined ? {} : { [id]: o[id] });
  const goes = { ids: [id], lead: id, place: to, locationId: to.locationId, communityId: to.communityId, settlementId: to.settlementId, time: { id: mine, start: r2(now + hours), spent: {}, rests: {} }, beats: [], turn: id, encounters: receipt ? { [id]: receipt } : {}, placed: n, from: placeWords(view.place),
    table: bare({ ...tableOf({}), round: t.round, took: only(t.took), sheets: only(t.sheets), facts: t.facts.filter(f => arr(f.knownTo).includes(id)), rounds: t.rounds.filter(r => arr(r.for).includes(id) && num(t.took[id]) < r.n),
      cast: Object.fromEntries(Object.entries(t.cast).filter(([, c]) => c.with === id).map(([k, c]) => [k, { ...c, toward: only(c.toward) }])) }) };
  const others = view.party.filter(m => m.characterId !== id);
  left.facts = left.facts.filter(f => !arr(f.knownTo).length || f.knownTo.some(k => k !== id));   // what they alone knew goes with them
  if (others.length > 1) left.events = [...left.events, { by: others[0].characterId, text: `${me.name} has gone off alone, to ${placeWords(to)}, and is not here any more. Still of the party.`, at: `apart-${n}` }].slice(-6);
  let out = put({ ...scene, moves: n }, key, { table: key ? bare(left) : left, encounters, ...(view.turn === id ? { turn: others[0].characterId } : {}) });
  if (key) out = put(out, key, { ids: arr(scene.strands[key].ids).filter(x => x !== id) });
  return settleStrands({ ...out, strands: { ...obj(out.strands), [mine]: goes } });
}
/** Everybody in this one's strand goes to a place close by, between one round and the next. Pure. */
export function walkTogether(scene, id, { place, hours = 0 }) {
  return inStrand(id, v => { const to = place?.locationId ? cleanPlace(place) : null; return !to || partyHours(v) == null || samePlace(v.place, to) || busy(v.table) || (v.party.length > 1 && Object.keys(obj(v.encounters)).length) ? v
    : { ...v, place: to, locationId: to.locationId, communityId: to.communityId, settlementId: to.settlementId, time: { ...v.time, spent: { ...v.time.spent, [`walk:${num(scene.moves) + 1}`]: r2(hours) } } }; })(scene);
}
/** …to where somebody else of the party is, alone or (`together`) with everyone who is with them. They are in it from that strand's next round. Pure. */
export function walkTo(scene, id, toId, { hours = 0, together = false } = {}) {
  const there = members(scene).some(m => m.characterId === toId) ? part(scene, keyOf(scene, toId)).place : null;
  return there && keyOf(scene, id) !== keyOf(scene, toId) ? (together ? walkTogether : stepApart)(scene, id, { place: there, hours }) : scene;
}

/** ⛔ A ROUND IN WHICH SOMEBODY'S OWN CHOICE TOOK THEM AWAY (`apart`, which the GM names and the teller's game has put a place to): they go as it lands, in the same write. The hours of
 *  the round were the leader's to count; when it is the leader who goes, both sides have them here instead. Pure, and once: a round that had landed already parts nobody. */
export function landApart(scene, by, n) {
  const view = viewOf(scene, by), row = tableOf(view).rounds.find(r => r.n === n && r.apart), h = row ? roundHours(row) : 0, leads = row && row.apart[row.lead];
  if (!row) return scene;
  let s = scene;
  if (leads) { const key = keyOf(s, row.lead), time = part(s, key).time; s = put(s, key, { time: { ...time, spent: { ...time.spent, [`round:${n}`]: r2(h) } } }); }
  for (const [id, a] of Object.entries(row.apart)) if (arr(row.for).includes(id)) { const hours = num(a.hours) + (leads ? 0 : h); s = a.to ? walkTo(s, id, a.to, { hours }) : stepApart(s, id, { place: a.place, hours }); }
  return s;
}
/** The write that puts a round down, and parts whoever it took away. Run again on a file that has it already, it does nothing. Pure when `write` is. */
export const tellAndPart = (by, n, write) => (scene) => { const view = viewOf(scene, by), next = write(view); return next === view ? scene : settleStrands(landApart(foldIn(scene, by, view, next), by, n)); };

const busy = (table) => { const t = tableOf({ table }); return !!t.telling || Object.values(t.locks).some(l => !l.called); };
/** ⛔ TWO STRANDS IN ONE PLACE ARE ONE, at the next round and not in the middle of one: while anybody on either side has chosen and it is not told yet, whoever came waits. This runs
 *  after every write, so the write that ends the round is the one that brings them in. And a strand nobody is in is gone. Pure. */
export function settleStrands(scene, { force = null } = {}) {
  if (!isSplit(scene)) return scene;
  let s = scene;
  const here = new Set(members(s).map(m => m.characterId)), kept = Object.fromEntries(Object.entries(s.strands).map(([k, r]) => [k, arr(r.ids).every(id => here.has(id)) ? r : { ...r, ids: r.ids.filter(id => here.has(id)) }]).filter(([, r]) => r.ids.length));
  if (Object.keys(kept).length !== Object.keys(s.strands).length || Object.entries(kept).some(([k, r]) => r !== s.strands[k])) s = { ...s, strands: kept };
  if (!members(s).length) { const { strands, strandLead, ...rest } = s; return { ...rest, closedAt: rest.updatedAt }; }
  if (!idsOf(s, MAIN).length) {   // everybody the file began with has gone: one of the others is what it holds now
    const up = keyOf(s, leaderOf(s)), { [up]: r, ...rest } = s.strands, own = Object.fromEntries(OWN.map(k => [k, r[k]]).filter(([, v]) => v !== undefined));
    s = { ...s, encounter: undefined, ...own, table: withTalkOf(r.table, s.table), strandLead: r.lead || null, strands: rest };
    if (s.encounter === undefined) { const { encounter, ...w } = s; s = w; }
  }
  for (let met = true; met;) {
    met = false;
    const keys = keysOf(s);
    for (let i = 0; i < keys.length && !met; i++) for (let j = i + 1; j < keys.length && !met; j++) {
      const a = part(s, keys[i]), b = part(s, keys[j]);
      if (!a.place || !samePlace(a.place, b.place)) continue;
      if ((busy(a.table) || busy(b.table)) && !(force && [keys[i], keys[j]].includes(force.key))) continue;
      s = num(a.placed) <= num(b.placed) ? meet(s, keys[i], keys[j]) : meet(s, keys[j], keys[i]); met = true;
    }
  }
  if (isSplit(s)) return s;
  const { strands, strandLead, placed, ...whole } = s;
  return { ...whole, leader: leaderOf(s) };
}
/** ⛔ ERIK, 2026-12-12: "We have to unify the time and place when people's stories meet." The later hour is both of theirs: whoever was there first keeps their table and their clock, and
 *  when the ones who come are later it runs on for them (`met:` in `spent`, which every one of their games counts like anybody's hours). Pure. */
function meet(scene, hostKey, cameKey) {
  const host = part(scene, hostKey), came = part(scene, cameKey), hostIds = idsOf(scene, hostKey), cameIds = idsOf(scene, cameKey), names = (ids) => list(ids.map(id => nameOf(scene, id))), n = num(scene.moves) + 1;
  const later = r2(num(hourOf(scene, cameKey)) - num(hourOf(scene, hostKey))), time = later > 0 ? { ...host.time, spent: { ...host.time?.spent, [`met:${n}`]: later } } : host.time;
  const lead = leadOf(scene, hostKey), table = joinTables(host.table, came.table), last = hostIds.length === 1 ? [...arr(host.beats)].reverse().find(b => b.by === hostIds[0] && b.told) : null, all = [...hostIds, ...cameIds], leads = all.includes(leaderOf(scene)) ? leaderOf(scene) : lead;
  table.events = [...table.events, ...(last && leads !== hostIds[0] ? [{ by: cameIds[0], at: `stood-${n}`, text: `WHERE IT STANDS HERE, as it was last told to ${last.name} alone, as "you": ${smartClamp(last.told, 1500)}` }] : []),
    { by: cameIds[0], at: `met-${n}`, now: true, text: `${names(cameIds)} ${cameIds.length > 1 ? "come" : "comes"} to where ${names(hostIds)} ${hostIds.length > 1 ? "are" : "is"}${came.from ? `, from ${came.from}` : ""}, and ${cameIds.length > 1 ? "are" : "is"} with them from now on. Tell the arrival, and the state of things they walk into.` }].slice(-6);
  const one = { ...Object.fromEntries(OWN.map(k => [k, host[k]]).filter(([, v]) => v !== undefined)), time, table, encounters: { ...host.encounters, ...came.encounters }, ...(host.encounter || came.encounter ? { encounter: host.encounter || came.encounter } : {}) };
  const into = !hostKey || !cameKey ? MAIN : hostKey, strands = { ...scene.strands }; delete strands[hostKey]; delete strands[cameKey];
  if (into) strands[into] = { ...scene.strands[into], ...one, table: bare(table), ids: all, lead };
  const came1 = scene.party.map(m => { if (!all.includes(m.characterId) || m.trouble?.why !== "call") return m; const { trouble, ...rest } = m; return rest; });   // somebody came: the call is answered
  const out = { ...scene, moves: n, strands, ...(came1.some((m, i) => m !== scene.party[i]) ? { party: came1 } : {}) };
  return into ? out : { ...out, ...one, table: withTalkOf(table, scene.table), strandLead: lead };
}
/** Who is standing where I am and is not with me yet, because their round is still going: their names, or null. Pure. */
export function waitingToJoin(scene, id) {
  if (!isSplit(scene)) return null;
  const key = keyOf(scene, id), mine = part(scene, key), k = keysOf(scene).find(x => x !== key && idsOf(scene, x).length && mine.place && samePlace(part(scene, x).place, mine.place));
  return k === undefined ? null : { ids: idsOf(scene, k), names: list(idsOf(scene, k).map(x => nameOf(scene, x))), first: num(mine.placed) > num(part(scene, k).placed) };
}
/** Into the round as it stands, when the wait has been long: what is chosen stays chosen, and it waits for whoever came as well. Not while it is being told. Pure. */
export function comeInNow(scene, id, { at }) {
  const key = keyOf(scene, id), w = waitingToJoin(scene, id), other = w ? keyOf(scene, w.ids[0]) : null, live = (k) => { const g = tableOf(part(scene, k)).telling; return g && Date.parse(at) - Date.parse(g.at) < 180000; };
  return !w || live(key) || live(other) ? scene : settleStrands(scene, { force: { key } });
}

// ═══ THE CLOCKS ═══
/** How many hours this one's strand is ahead of the slowest of the others. Pure. */
export function hoursAhead(scene, id) {
  if (!isSplit(scene) || !members(scene).some(m => m.characterId === id)) return 0;
  const key = keyOf(scene, id), others = keysOf(scene).filter(k => k !== key && idsOf(scene, k).length).map(k => hourOf(scene, k)).filter(h => h != null), mine = hourOf(scene, key);
  return others.length && mine != null ? Math.max(0, r2(mine - Math.min(...others))) : 0;
}

// ═══ MEANWHILE ═══
/** ⛔ WHAT A STRAND HAS BEEN TOLD, THE OTHERS MAY READ, as a line and the whole of it (7d). It is for the players: `meanwhile` is in no view, and nothing that builds a prompt may read it, so
 *  reading it does not make a character know it (§476). Pure. */
function tellOthers(scene, key, view, next) {
  const at = placeWords(next.place || view.place), who = members(next).map(m => m.characterId), rows = [
    ...arr(next.table?.rounds).filter(r => !arr(view.table?.rounds).some(x => x.n === r.n && x.at === r.at)).map(r => ({ at: r.at, by: r.lead, who: arr(r.for), names: list(arr(r.for).map(id => shortName(nameOf(scene, id)))), line: r.summary, told: r.shared })),
    ...arr(next.beats).filter(b => !b.unheard && !arr(view.beats).some(x => x.by === b.by && x.at === b.at)).map(b => ({ at: b.at, by: b.by, who, names: shortName(b.name), line: b.summary, ...(b.label && b.label !== "acted" ? { did: b.label } : {}), ...(b.told ? { told: b.told, you: true } : {}) }))]
    .filter(r => r.at && !arr(scene.meanwhile).some(x => x.by === r.by && x.at === r.at));
  if (!rows.length) return scene;
  const all = [...arr(scene.meanwhile), ...rows.map(r => ({ ...r, where: at, line: smartClamp(String(r.line || ""), 240), ...(r.told ? { told: smartClamp(String(r.told), STRANDS.told) } : {}) }))].sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-STRANDS.meanwhile);
  return { ...scene, meanwhile: all.map((r, i) => { if (!r.told || i >= all.length - STRANDS.words) return r; const { told, ...rest } = r; return rest; }) };
}
/** What the others have done apart from this one since `seen`, oldest first. Pure. */
export const meanwhileSince = (scene, id, seen = "") => arr(scene?.meanwhile).filter(r => !arr(r.who).includes(id) && String(r.at) > String(seen || ""));

// ═══ A FRIEND IN TROUBLE ═══
/** What one member's own game says of them, when the others ought to hear of it at once; null when it is over. `why` is hurt, losing, or call. Pure. */
export function setTrouble(scene, id, trouble) {
  const had = members(scene).find(m => m.characterId === id); if (!had) return scene;
  if (!trouble ? !had.trouble : had.trouble?.why === trouble.why && had.trouble?.words === trouble.words) return scene;
  return { ...scene, party: scene.party.map(m => { if (m.characterId !== id) return m; const { trouble: was, ...rest } = m; return trouble ? { ...rest, trouble: { why: trouble.why, at: trouble.at, ...(trouble.words ? { words: smartClamp(String(trouble.words), 160) } : {}) } } : rest; }) };
}
/** The strands this one is not in: who, where, how far along their day is, and who of them is in trouble. Pure. */
export function elsewhere(scene, id) {
  if (!isSplit(scene) || !members(scene).some(m => m.characterId === id)) return [];
  const key = keyOf(scene, id);
  return keysOf(scene).filter(k => k !== key && idsOf(scene, k).length).map(k => { const p = part(scene, k), ids = idsOf(scene, k), away = tableOf(p).awayPlayed;
    return { ids, names: ids.map(x => nameOf(scene, x)), lead: leadOf(scene, k), place: p.place || null, hours: hourOf(scene, k), fights: ids.filter(x => obj(p.encounters)[x]), away: ids.filter(x => away[x]), trouble: ids.map(x => members(scene).find(m => m.characterId === x)).filter(m => m?.trouble).map(m => ({ id: m.characterId, name: m.name, ...m.trouble })) }; });
}

/** What the GM of one strand is told of the others: that they exist, where they are, and that they are not here. Nothing of what they have been doing. Pure. */
export function strandsForGM(scene, id) {
  const away = elsewhere(scene, id), v = viewOf(scene, id), me = list(members(v).map(m => m.name)), many = members(v).length > 1;
  if (!away.length) return null;
  const rows = away.map(s => `- ${list(s.names)}: at ${placeWords(s.place) || "another place close by"}.`).join("\n"), others = list(away.flatMap(s => s.names));
  return `## THE PARTY HAS SPLIT UP FOR NOW\n${me} ${many ? "are" : "is"} here. The rest of the party ${away.flatMap(s => s.names).length > 1 ? "are" : "is"} somewhere else close by, with ${away.length > 1 ? "stories" : "a story"} of their own:\n${rows}\n`
    + `⛔ Other people are playing ${others}. They are NOT in this scene: do not bring them in, do not speak for them, and do not say or hint how they fare. ${me} ${many ? "know" : "knows"} of them only what was shared before they parted, or what reaches ${many ? "them" : "this place"} in the story: a messenger, a signal, a noise.\n`
    + `Nobody leaves this area while the party is spread over it: no road out, no gate ("moveTo" stays close by).\n`
    + (many ? `When one of them goes to one of those people, by their own choice, put it in \`apart\` with "to".` : `If ${me} goes to one of them in this beat, by the player's own choice, end the beat as ${me} gets there and before they speak, and add "goesTo": "${away[0].names[0]}" (whoever it is). Their meeting is told next, to all of them.`);
}
