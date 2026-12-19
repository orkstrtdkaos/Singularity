// engine/trade.js — what they do for a living, and who comes to them with work (CCODE-1162; the one list §15, sessions (b), (c) and (e)).
//
// ⛔ ERIK, 2026-12-18: "people need more opportunities to make money. everyone put how they do that in there character... so they should get approached with jobs so they get money."
//
// BEFORE: the living was asked for at creation, shown to the storyteller, and nothing checked that it ever brought any work. In 1,532 turns a job was offered 0 times.
// NOW each character has a TRADE, read once from what they wrote: what they do for pay, which of their crafts it uses, who needs it, and what a small, a usual and a big piece of it is. And the ENGINE decides when somebody comes
// (never a list, never in the middle of anything), who it is, how big the work and what it pays; the storyteller gives them a need of their own and a reason to come now. The terms are kept and paid by work.js.
//
// ⚠️ PURE: the app makes the one call, and hands in the dice. Days are the character's own, and a day alone is no measure: one player lives a week in an evening. So it is a day AND so many beats, whichever is later.

import { smartClamp } from "./namematch.js";
import { liveryAt } from "./pace.js";

const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const num = (v, d = 0) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const say = (v, most = 140) => smartClamp(String(v || "").replace(/\s+/g, " ").trim().replace(/[.]+$/, ""), most);
const round = (n) => Math.max(0.25, Math.round(n * 4) / 4);

export const WORK_DEFAULTS = Object.freeze({ approach: "live", perDay: 2, perLevel: 0.05, perRank: 0.25, days: { small: 0.5, usual: 1, big: 3 }, everyDays: 1, everyBeats: 12, poorUnder: 3, poorBeats: 7, openingBeats: 3, mostOpen: 2, noAfter: 3, restDays: 4 });
/** The dials in force: `rules.work` over the defaults. Pure. */
export const workRules = (rules = {}) => ({ ...WORK_DEFAULTS, ...(rules?.work || {}), days: { ...WORK_DEFAULTS.days, ...(rules?.work?.days || {}) } });

/* ═════ THE TRADE ═════ */
/** THE ASK. `held`: `[{ id, name }]`, the crafts they have. `background`: `{ name, description }`. Pure → `{ system, user }`. */
export function tradeAsk(character, { held = [], background = null, living = null } = {}) {
  const b = character?.bio || {}, text = say(living ?? b.livelihood, 500);
  return { system: `You read how a character in a fantasy world makes a living, and say it plainly so the game can bring them work that fits. Keep to what they wrote. Where they wrote nothing, work it out from their background and their crafts, modestly. Invent no names, places or events.
Reply with ONLY JSON: {"does":"what they do for pay, as a thing done, under 14 words (mending pumps and harness for farms)","crafts":["up to 4 ids from THEIR CRAFTS that this work really uses; none if none fit"],"who":["three kinds of people who need it, each a few words"],"small":"a small piece of it, an hour or two","usual":"a usual day's piece","big":"a big piece, some days","takes":"coin|kind|nothing","kind":"only when they take no coin: what they are given instead (a bed and a meal)"}
Each piece is a concrete thing somebody needs done (a seized pump; a ledger that won't add up). "takes" is "kind" when they say they don't deal in money, "nothing" only when they say they take no pay at all.`,
    user: [`WHAT THEY WROTE: ${text || "nothing"}`, background?.name ? `BACKGROUND: ${background.name}. ${say(background.description, 260)}` : "", b.story ? `THEIR STORY: ${say(b.story, 400)}` : "", `THEIR CRAFTS: ${arr(held).slice(0, 40).map(c => `${c.id} (${c.name})`).join(", ") || "none"}`].filter(Boolean).join("\n") };
}
/** What came back, kept to what they hold; null when it says nothing. Pure. */
export function readTrade(raw, { held = [], by = "read" } = {}) {
  const r = raw && typeof raw === "object" ? raw : {}, does = say(r.does, 110); if (!does) return null; const ids = new Set(arr(held).map(c => c.id)), takes = ["coin", "kind", "nothing"].includes(r.takes) ? r.takes : "coin";
  return { does, crafts: arr(r.crafts).map(String).filter(id => ids.has(id)).slice(0, 4), who: arr(r.who).map(w => say(w, 60)).filter(Boolean).slice(0, 3), ...Object.fromEntries(["small", "usual", "big"].map(k => [k, say(r[k], 110)]).filter(([, v]) => v)), takes, ...(takes === "kind" ? { kind: say(r.kind, 80) || "a bed and a meal" } : {}), by };
}
/** Without the call: their own words, or their background. Pure. */
export function plainTrade(character, { background = null, living = null } = {}) { const t = say(living ?? character?.bio?.livelihood, 110) || say(background?.name, 60); return t ? { does: t, crafts: [], who: [], takes: "coin", by: "words" } : null; }
/** The trade in a line, for the sheet. Pure. */
export const tradeSaid = (t) => (!t?.does ? "" : `${t.does.charAt(0).toUpperCase()}${t.does.slice(1)}${t.takes === "kind" ? `, for ${t.kind}` : t.takes === "nothing" ? ", for no pay" : ""}`);

/* ═════ SOMEBODY COMES ═════ */
/** What a piece of their trade pays, in crystal: an ordinary day at the dial, more with level and with the rank of the best craft it uses, by how big it is. Pure. */
export function pieceWorth(character, size = "usual", rules = {}) {
  const R = workRules(rules), ranks = arr(character?.abilities).filter(a => !character?.trade?.crafts?.length || character.trade.crafts.includes(a.abilityId)).map(a => num(a.level, 1)), rank = character?.trade?.crafts?.length ? Math.max(1, ...ranks) : 1;
  return round(R.perDay * num(R.days[size], 1) * (1 + R.perLevel * (Math.max(1, num(character?.level, 1)) - 1)) * (1 + R.perRank * (rank - 1)));
}
/** ⛔ IS IT TIME FOR SOMEBODY TO COME? Settled country, nothing else going on, nobody waiting already, and long enough since the last by their own days AND by beats. Sooner when the purse is low; seldom after three noes running.
 *  `now`: `{ day, beat, sceneBeats, location, purse, busy }`. Pure → `{ due, why }`. */
export function approachDue(character, now = {}, rules = {}) {
  const R = workRules(rules), A = character?.approach || {}, no = (why) => ({ due: false, why }), poor = num(now.purse, 99) < R.poorUnder, open = arr(character?.paidWork).filter(w => w.status === "agreed").length;
  if (R.approach !== "live") return no("off"); if (!character?.trade?.does) return no("no trade"); if (character.trade.takes === "nothing") return no("takes no pay");
  if (now.busy) return no("busy"); if (character.status === "dead" || character.journey?.underway) return no("away"); if (!liveryAt(now.location, rules)) return no("nobody lives here");
  if (A.pending) return no("somebody is coming"); if (open >= R.mostOpen) return no("work enough"); if (num(now.sceneBeats) < R.openingBeats) return no("the scene has just begun");
  const rest = num(A.noes) >= R.noAfter && !poor; if (A.day != null) { const days = num(now.day) - num(A.day), beats = num(now.beat) - num(A.beat); if (beats < (poor ? R.poorBeats : R.everyBeats)) return no("too soon, by beats"); if (days < (rest ? R.restDays : poor ? 0 : R.everyDays)) return no("too soon, by days"); }
  return { due: true, why: poor ? "the purse is low" : "it is time" };
}
/** WHO: somebody they have met who lives or was last seen here, isn't with them and has nothing against them; or somebody of this place they haven't met. Never the one who came last. `rng` handed in. Pure → `{ id, name, role }` or null for a stranger. */
export function whoComes(character, { placeId = null, withThem = [], rng = Math.random } = {}) {
  const off = new Set([...arr(withThem).map(String), ...arr(character?.companions).map(c => String(c?.id || c)), String(character?.approach?.byId || "")]), known = Object.entries(character?.npcRegistry || {}).filter(([id, n]) => n?.name && !off.has(id) && !off.has(String(n.id)) && !n.playerCharacter && !/^dead|gone/i.test(n.status || "") && n.isMinor !== true && !(num(n.age, 30) < 16)
    && num(n.relationship) >= 0 && (n.homeLocation === placeId || n.lastSeen?.locationId === placeId));
  if (!known.length || rng() < 0.5) return null; const [id, n] = known[Math.floor(rng() * known.length) % known.length]; return { id, name: n.name, role: say(n.role, 80) };
}
/** The last piece seen through, and for whom: the next one has heard of it. Pure. */
export const lastDone = (character) => arr(character?.paidWork).filter(w => w.status === "paid" && w.how !== "half").at(-1) || null;
/** ⛔ SOMEBODY IS COMING. Changes the character: `approach` holds who, how big and what it pays, until a telling has brought them. → it. */
export function bringWork(character, { day = 0, beat = 0, placeId = null, withThem = [], rules = {}, rng = Math.random } = {}) {
  const who = whoComes(character, { placeId, withThem, rng }), n = rng(), size = n < 0.35 ? "small" : n < 0.85 ? "usual" : "big", heard = lastDone(character), t = character.trade;
  character.approach = { noes: num(character.approach?.noes), day, beat, pending: true, size, ...(who ? { byId: who.id, by: who.name } : {}), ...(t.takes === "kind" ? { kind: t.kind } : { worth: pieceWorth(character, size, rules) }), ...(heard ? { heard: { by: heard.by, what: heard.what } } : {}) };
  return character.approach;
}
/** What the storyteller is given, for the telling that brings them. Null when nobody is coming. Pure. */
export function approachForGM(character, { price = (n) => `${n} crystal`, placeName = null } = {}) {
  const A = character?.approach, t = character?.trade; if (!A?.pending || !t?.does) return null; const me = character.name || "the character", example = t[A.size] || t.usual || t.does, who = A.by ? `${A.by} (${A.byId}), whom they know,` : `somebody of ${placeName || "this place"} they have never met`;
  return `${me} makes a living by this: ${t.does}. In this telling, where it fits naturally, ${who} comes to them with work of that kind: a ${A.size === "usual" ? "day's" : A.size} piece, of the order of "${example}", but their own and not that one again.
- Give them a real need, theirs and nobody else's, and a reason to come today.${t.who?.length ? ` People who need this: ${t.who.join("; ")}.` : ""}${A.heard ? ` They have heard of ${me} from ${A.heard.by}, for ${A.heard.what}.` : ""}${A.by ? "" : " A new person is met and named like any other."}
- They say what they offer, aloud, before anything is answered: ${A.kind ? `${A.kind}; ${me} takes no coin` : price(A.worth)}.
- Let the player answer. One choice takes the work, one turns it down. On a yes, send workOps "agree" with those terms; on a no, workOps {"op":"declined"}, and it isn't asked again.
- It is a piece of work, not a quest: no mystery, no doom. Taken, it is played in a beat or a few, on ${me}'s own crafts and dice, and then it is "done".`;
}
/** A telling has gone by with somebody in it who came for work. Changes the character. */
export function approachTold(character) { const A = character?.approach; if (A?.pending) { delete A.pending; A.told = true; } return A || null; }
/** …and how it was answered: a yes starts the count of noes again. Changes the character. */
export function approachAnswered(character, yes) { const A = character?.approach; if (!A?.told || A.answered) return false; A.answered = yes ? "yes" : "no"; A.noes = yes ? 0 : num(A.noes) + 1; return true; }

/* ═════ SERVICES RENDERED, WITH NO PRICE NAMED ═════ */
const SERVES = new Set(["heal", "mend", "restore", "make", "transform", "ward", "shield", "reveal", "track", "command", "summon"]);
/** ⛔ (e): a piece of their trade done for somebody, or somebody healed or something mended for them, and nothing said of money. Once for a person in a day. `craft`: the craft's own record. Pure → `{ id, name, what }` or null. */
export function servedUnpaid(character, { resolution = null, craft = null, target = null, withThem = [], workOps = [], exchangeOps = [], debtOps = [], day = 0 } = {}) {
  if (!target?.name || !craft || !/success/.test(String(resolution?.degree || "")) || arr(workOps).length || arr(exchangeOps).length || arr(debtOps).length) return null;
  if (arr(withThem).map(String).includes(String(target.id)) || target.playerCharacter) return null; const mine = arr(character?.trade?.crafts).includes(craft.id), kindly = arr(craft.functions).some(f => ["heal", "mend", "restore"].includes(f)); if (!mine && !kindly) return null; if (mine && !kindly && !arr(craft.functions).some(f => SERVES.has(f))) return null;
  if (arr(character?.paidWork).some(w => ["agreed", "owed"].includes(w.status) && w.byId === target.id)) return null; if ((character?.askedOfPay || {})[target.id] === day) return null;
  return { id: target.id, name: target.name, what: say(craft.name, 60) };
}
/** …and what the storyteller is asked, once. Pure. */
export const servedForGM = (s, me = "the character") => (!s?.name ? null : `LAST BEAT ${me} DID ${s.name} A SERVICE (${s.what}), AND NOTHING WAS SAID OF PAY. Settle it now, in passing and in character: ${s.name} pays (workOps "agree" and "done" together), or owes it (the same, with "pays": false), or thanks them and that is all (workOps {"op":"gift","by":"${s.name}","what":"what was done"}). Somebody with nothing is never charged.`);
