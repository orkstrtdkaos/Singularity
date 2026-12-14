// witness.js — CCODE-810 · WHO SAW IT (Aevi's `po/SPEC_aevi_agent_architecture.md`, §12b and §12d). "An entry goes into the view of each witness, and into nobody else's."
// The record says what is so. Until now it didn't say who was there for it, so everybody in a scene could speak of anything in it: a man who walked up an hour later knew what the knife had shown.
// Every new line now keeps who saw it (`saw`), who heard it said (`heard`, for somebody's word), who saw it end (`ended.saw`), and who has been told since (`told`), as the ids of people on record.
//
// ⛔ CODE SAYS WHO WAS THERE, AND THE GM NAMES ONLY THE EXCEPTIONS. Whoever the scene lists was there. When a thing was done behind a back, found alone or read by a craft, the op has `seenBy`.
// ⛔ A LINE WITH NO `saw` IS FROM BEFORE THIS, OR FROM OUTSIDE PLAY. Nobody knows who saw it, and nothing is concluded from that: it is in nobody's view and on nobody's list of things they don't know.
// ⛔ A VIEW CAN BE WRONG. Somebody who saw a thing and wasn't there when it ended goes on knowing it as it was.

import { basisOf } from "./claims.js";
import { seatOf } from "./npcs.js";

const arr = x => (Array.isArray(x) ? x.filter(Boolean) : []);
const plain = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** The people on record who are in these listings of a scene (`names`, as the scene has them), and whoever travels along (`beside`: {id, name}). Each once. Pure. */
export function presentOf(character, names = [], beside = []) {
  const reg = Object.entries(character?.npcRegistry || {}).map(([id, p]) => ({ ...p, id: p?.id || id })).filter(p => p.name && !/^dead/i.test(p.status || "")), out = new Map();
  for (const n of names) { const p = seatOf(n, reg); if (p) out.set(p.id, p); }
  for (const b of arr(beside)) if (b.id && !out.has(b.id)) out.set(b.id, reg.find(p => p.id === b.id) || b);
  return [...out.values()].map(p => ({ id: p.id, name: p.name, aliases: arr(p.aliases) }));
}

/** Every line as it stands now, to be read again after an op has run. */
export const asItStood = character => new Map(arr(character?.establishedFacts).map(f => [f, { ended: f.ended, status: f.status, basis: f.basis }]));
/** What an op began, ended or settled, marked with who was there for it. `stood` is how every line was before it (`asItStood`). ⛔ What a craft of the character's own finds in somebody's words is the character's alone until it is
 *  said aloud, unless the craft is one that makes the truth stand in front of everybody. Changes the lines. */
export function whoWasThere(character, stood, u, ctx = {}) {
  const ids = sawIt(character, u, ctx.present); if (!ids) return;
  const alone = f => String(u?.op || "").toLowerCase() === "expose" && u.seenBy === undefined && ctx.reading?.reach?.[f.id] !== "stand";
  for (const f of arr(character?.establishedFacts)) {
    const was = stood.get(f), held = basisOf(f) === "held" || f.saidBy === "you"; if (held) continue;
    if (!was) { if (f.saidBy) f.heard = ids.filter(i => i !== f.saidBy); if (!f.saidBy || f.status !== "open") f.saw = alone(f) ? [] : ids; continue; }
    if (f.ended && f.ended !== was.ended) f.ended.saw = ids;
    if (f.saidBy && f.status !== was.status && f.status !== "open") f.saw = alone(f) ? [] : ids;
  }
}

const NOBODY = /^(?:nobody|no one|none|only (?:the )?(?:character|player|you)|you|me|the character|the player)$/i, ALL = /^(?:everybody|everyone|all|all of them|the whole room)$/i;
/** Who saw what this op says, as ids. `present` is who was there; the op's own `seenBy` is the exception, and may name somebody the scene doesn't list (a face at a window). Null when nobody kept count. Pure. */
export function sawIt(character, u, present) {
  if (!Array.isArray(present)) return null;
  const said = u?.seenBy === undefined || u?.seenBy === null || u?.seenBy === "" ? null : [].concat(u.seenBy).map(n => String(n?.name || n || "").trim()).filter(Boolean);
  const reg = Object.entries(character?.npcRegistry || {}).map(([id, p]) => ({ ...p, id: p?.id || id })).filter(p => p.name), me = plain(character?.name), mine = n => plain(n) === me || me.split(" ").includes(plain(n));
  const did = typeof u?.by === "string" && u.by.trim() && !mine(u.by) && !/^(?:unknown|unnamed|somebody|someone|nobody|not known)\b/i.test(u.by.trim()) ? seatOf(u.by, reg)?.id : null, withDoer = ids => [...new Set(did ? [...ids, did] : ids)];   // whoever did it knows it
  if (!said || said.some(n => ALL.test(n))) return withDoer(present.map(p => p.id));
  const one = n => present.find(p => p.id === n) || seatOf(n, present) || reg.find(p => p.id === n) || seatOf(n, reg);
  return withDoer(said.filter(n => !NOBODY.test(n) && !mine(n)).map(one).filter(Boolean).map(p => p.id));
}
/** Somebody who wasn't there has heard of it since. Changes `fact`; returns the ids it was news to. */
export function nowTold(fact, ids) {
  const word = basisOf(fact) === "said", news = arr(ids).filter(i => !arr(fact.saw).includes(i) && !arr(fact.told).includes(i) && !(word && arr(fact.heard).includes(i)));
  if (news.length) fact.told = [...arr(fact.told), ...news];
  return news;
}

const bare = s => String(s || "").replace(/[.\s]+$/, "");
/** ONE LINE OF THE RECORD AS THIS PERSON HAS IT, or null when they don't have it at all. `as` is "saw", "heard" or "told"; `old` marks one that has ended without their knowing. Pure. */
export function asTheyKnow(f, id) {
  if (!f?.text || basisOf(f) === "held" || f.saidBy === "you" || f.saidBy === id) return null;   // a lie made to hold has its believers on it, and somebody's own word is theirs already
  const saw = arr(f.saw).includes(id), told = arr(f.told).includes(id), heard = arr(f.heard).includes(id), word = f.saidBy && (basisOf(f) === "said" || !saw);
  if (f.hidden && !told) return null;
  if (word) return heard || told || saw ? { text: `${f.saidByName || "Somebody"} said: "${f.text}"${saw && f.status === "refuted" ? ` It wasn't so${f.how ? `: ${bare(f.how)}` : ""}.` : ""}`, as: heard ? "heard" : saw ? "saw" : "told" } : null;
  if (!saw && !told) return null;
  if (!f.ended) return { text: f.text, as: saw ? "saw" : "told" };
  if (!arr(f.ended.saw).includes(id)) return { text: f.text, as: saw ? "saw" : "told", ...(Array.isArray(f.ended.saw) ? { old: true } : {}) };
  return f.ended.now ? null : { text: `${bare(f.text)}. That is over now${f.ended.how ? `: ${bare(f.ended.how)}` : ""}.`, as: "saw" };   // what took its place is a line of its own
}
/** WHAT SOMEBODY KNOWS OF IT ALL, oldest first: at most `most` lines, what is about them before the rest, and the newest of those. `skip(text)` leaves out what they are told elsewhere. Pure. */
export function theirView(character, person, { most = 6, skip = null } = {}) {
  const mine = [plain(person?.name), ...arr(person?.aliases).map(plain)].filter(Boolean), about = f => f.pinned || f.subjectId === person?.id || [f.by, f.to].some(x => x && mine.includes(plain(x)));
  return arr(character?.establishedFacts).map((f, i) => ({ f, i, known: asTheyKnow(f, person?.id) })).filter(x => x.known && !skip?.(x.f.text))
    .sort((a, b) => about(b.f) - about(a.f) || b.i - a.i).slice(0, most).sort((a, b) => a.i - b.i).map(({ f, known }) => ({ ...known, day: f.day ?? null, at: f.at || null }));
}

/** How many of the newest things it looks at, and how many it says. */
const LOOKS = 30, SAYS = 7;
/** ⛔ WHAT SOMEBODY HERE DOESN'T KNOW, for the GM: the newest things somebody present wasn't there for and hasn't been told, put together by who it is. `also`: the words of what the Canon keeper handed over for this
 *  moment, however old. Null when they all know it all. Pure. */
export function notSeenForGM(character, here = [], { also = [] } = {}) {
  if (!here.length) return null;
  const you = character?.name || "the character", out = new Map(), handed = new Set(also.map(plain)), all = arr(character?.establishedFacts), asked = all.slice(0, -LOOKS).filter(f => handed.has(plain(f.text))); let n = 0;   // an old one the Canon keeper has just handed over counts as new
  for (const f of [...asked, ...all.slice(-LOOKS).reverse()]) {
    if (n >= SAYS) break;
    if (f.ended || f.hidden || f.pinned || basisOf(f) === "held" || f.saidBy === "you" || !(Array.isArray(f.saw) || Array.isArray(f.heard))) continue;
    const not = here.filter(p => p.id !== f.subjectId && p.id !== f.saidBy && !asTheyKnow(f, p.id)); if (!not.length) continue;
    const who = not.length === here.length ? `nobody here but ${you} knows` : `${not.map(p => p.name).join(" and ")} ${not.length > 1 ? "don't" : "doesn't"} know`;
    out.set(who, [...(out.get(who) || []), `“${f.saidBy && basisOf(f) === "said" ? `${f.saidByName || "Somebody"} said: ` : ""}${bare(f.text)}”`]); n++;
  }
  return out.size ? [...out].map(([who, what]) => `- ${who}: ${what.join("; ")}`).join("\n") : null;
}
