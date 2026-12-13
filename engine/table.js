// table.js — THE SHARED TABLE (CCODE-774; Aevi's P42, `po/SPEC_aevi_shared_table.md`; Erik 2026-12-12: "a shared screen represents a shared story").
// While a party is together the SCENE FILE owns what the party shares: who is here, what has been said, and the talk between the players. Where they are and what hour it is were already the scene's (`partytime.js`); this does not keep a second clock.
//
// ⛔ EVERY WRITE IS A PURE FUNCTION OF THE SCENE IT IS GIVEN, run again on the winner when two land at once (`party.pushSceneWithMerge`). So each one must be
// safe to run twice, and must say no by handing the scene back unchanged.
// ⛔ `table.chat` IS BETWEEN THE PLAYERS. Nothing that builds a prompt may read it (§462 holds that by reading the source).
import { namesMatch, smartClamp, normName } from "./namematch.js";
import { leaderOf } from "./party.js";
import { sameThing, basisOf, speakerName } from "./claims.js";
import { RATING_ORDER, RATING_LEVEL } from "./playerprofile.js";

export const TABLE_CAPS = { chat: 60, line: 240, cast: 24, facts: 40 };
const arr = (x) => (Array.isArray(x) ? x : []), num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
const said = (s, n) => smartClamp(String(s ?? "").replace(/\s+/g, " ").trim(), n);
const members = (scene) => arr(scene?.party);
const isMember = (scene, id) => members(scene).some(m => m.characterId === id);
const nameOf = (scene, id) => members(scene).find(m => m.characterId === id)?.name || "someone";

/** The table of a scene, whole, whatever an older scene file is missing, and with whatever a newer game put there. Pure. */
export function tableOf(scene) {
  const t = scene?.table || {};
  return { ...t, v: 1, cast: t.cast || {}, facts: arr(t.facts), chat: arr(t.chat) };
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
  return withTable(scene, { cast });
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
