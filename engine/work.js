// engine/work.js — paid work: the terms are on record, and they are paid (CCODE-1161; the one list §15, session (a)).
//
// ⛔ ERIK, 2026-12-18: "people need more opportunities to make money. everyone put how they do that in there character... so they should get approached with jobs so they get money and the game should remember to pay them
// for services rendered."
//
// BEFORE: nothing said who would pay the character, what for, or when. In 1,532 turns money moved twelve times. Work done and never paid looked like nothing at all.
// NOW a piece of work agreed is a record (`character.paidWork`): who pays, for what, how much, and when. ⛔ THE STORYTELLER SAYS ONLY THAT IT IS DONE, half done or spoiled; the engine pays, from the terms, once. What isn't paid
// there and then is OWED TO THEM, with who and since when. They can pay late, short or never, and that is a story; they can't be forgotten. What was paid is kept on whoever paid it, as what the character pays is (`keepPaid`).
//
// ⚠️ PURE, but for the money: the app hands in `pay`, which puts it in the purse and says what it came to. Days are the character's own.

import { smartClamp } from "./namematch.js";
import { moneyNamed, moneyLabel } from "./money.js";
import { keepPaid } from "./facts.js";

const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const num = (v, d = null) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const say = (v, most = 120) => smartClamp(String(v || "").replace(/\s+/g, " ").trim().replace(/[.]+$/, ""), most);
const plain = (v) => String(v || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const words = (v) => new Set(plain(v).split(" ").filter(w => w.length > 3));
const alike = (a, b) => { const A = words(a), B = words(b); if (!A.size || !B.size) return plain(a) === plain(b); let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.min(A.size, B.size) >= 0.5; };
export const WORK = { kept: 40, told: 6, ask: 8 };   // how many stay on the save · how many the storyteller is told of each kind · beats before it is asked whether a piece is done

/** Agreed and not done. Pure. */
export const workOpen = (character) => arr(character?.paidWork).filter(w => w.status === "agreed");
/** Done, and not paid, or not all of it. Pure. */
export const owedToYou = (character) => arr(character?.paidWork).filter(w => w.status === "owed");
/** What it pays, in words: "6 Feeling Coast scrip", "a bed and a meal". A sum with no money named is a value, said as the place says it (`price`). Pure. */
export function paySaid(w, { price = (n) => `${n} crystal`, amount = null } = {}) { const n = amount ?? w.left ?? w.amount; return !(num(n, 0) > 0) ? w.kind || "nothing" : `${w.currency ? moneyLabel(n, w.currency, w.regionId || null) : price(n)}${w.kind && amount == null ? `, and ${w.kind}` : ""}`; }

/** The piece these words mean: by its id, by who pays, by what it is; the only one there is when nothing says. Pure. */
function pieceNamed(list, op, who) {
  const id = String(op?.id || ""); if (id) { const hit = list.find(w => w.id === id); if (hit) return hit; }
  const of = who ? list.filter(w => (who.id && w.byId === who.id) || plain(w.by) === plain(who.name)) : list, what = op?.what ? of.filter(w => alike(w.what, op.what)) : of;
  return what.length === 1 ? what[0] : of.length === 1 ? of[0] : what.at(-1) || (list.length === 1 && !op?.by && !op?.what ? list[0] : null);
}

/** ⛔ THE STORYTELLER'S WORD ON WORK, AND WHAT THE ENGINE DOES WITH IT. `whoIs(name)` → `{ id, name }` for somebody on record. `pay(w, amount)` → `{ ok, said }`: it puts the money in the purse. Changes the character.
 *  → `{ said: [lines under the telling], paid: [{ id, byId, amount, currency }], refused: [why, for the storyteller] }` */
export function applyWorkOps(character, ops = [], { day = null, beat = null, regionId = null, whoIs = () => null, pay = () => ({ ok: false }), price, home = null } = {}) {
  const out = { said: [], paid: [], refused: [] }, list = character.paidWork = arr(character.paidWork), sum = (w, amount) => paySaid(w, { ...(price ? { price } : {}), ...(amount != null ? { amount } : {}) });
  const settle = (w, amount) => {
    const money = num(amount, 0) > 0; const got = money ? pay(w, amount) : { ok: true, said: null };
    if (!got?.ok) { out.refused.push(`${w.id}: ${got?.why || "the money could not be paid"}`); return false; }
    const how = [got.said || (money ? sum(w, amount) : null), !w.kindGiven && w.kind].filter(Boolean).join(", and "); if (w.kind) w.kindGiven = true;
    out.paid.push({ id: w.id, byId: w.byId || null, amount: money ? amount : 0, currency: w.currency || null });
    if (how) { out.said.push(`${w.by} paid you ${how} for ${w.what}`); keepPaid(character, { got: true, id: w.byId || null, name: w.by, me: character.name, paid: how, what: w.what, day }); }
    return true;
  };
  for (const op of arr(ops).slice(0, 4)) {
    const kind = plain(op.op).replace(/ /g, "_"), named = say(op.by || op.from, 60), who = named ? whoIs(named) || { id: null, name: named } : null;
    if (kind === "agree" || kind === "offer_taken" || kind === "take") {
      const what = say(op.what), n = num(op.amount, 0), inKind = say(op.kind, 80); if (!what || !who) { out.refused.push(`"agree" needs "by", who pays, and "what", the work`); continue; }
      if (!(n > 0) && !inKind) { out.refused.push(`"agree" for "${what}" says no pay: give "amount", or "kind" when it is a bed, a meal or a favour. If nothing was said of pay, send nothing`); continue; }
      const same = workOpen(character).find(w => ((who.id && w.byId === who.id) || plain(w.by) === plain(who.name)) && alike(w.what, what));
      const terms = { ...(n > 0 ? { amount: n } : {}), ...(op.currency && n > 0 ? { currency: plain(op.currency), regionId: op.regionId || regionId || null } : {}), ...(inKind ? { kind: inKind } : {}), when: /^(?:now|first|up_front|advance)/.test(plain(op.when).replace(/ /g, "_")) ? "now" : /week/.test(plain(op.when)) ? "week" : "done" };
      if (same) { for (const k of ["amount", "currency", "regionId", "kind"]) delete same[k]; Object.assign(same, terms); out.said.push(`${same.by} will pay you ${sum(same)} for ${same.what}`); continue; }
      const w = { id: `work-${list.reduce((m, x) => Math.max(m, num(/^work-(\d+)$/.exec(x.id || "")?.[1], 0)), 0) + 1}`, by: who.name, ...(who.id ? { byId: who.id } : {}), what, ...terms, day, ...(beat != null ? { beat } : {}), status: "agreed" };
      list.push(w); out.said.push(`Agreed: ${w.what}, for ${w.by}. ${sum(w)}${w.when === "now" ? ", paid now" : w.when === "week" ? " a week" : " when it's done"}`);
      if (w.when === "now" && settle(w, w.amount)) w.paidDay = day;
      continue;
    }
    if (kind === "done" || kind === "finished") {
      const w = pieceNamed(workOpen(character), op, who); if (!w) { out.refused.push(`"done": ${op.id || named || op.what || "nothing"} is no work of theirs that is agreed and open. Use an id from PAID WORK, or "agree" first`); continue; }
      const how = /half|part/.test(plain(op.how)) ? "half" : /spoil|ruin|fail|botch/.test(plain(op.how)) ? "spoiled" : "whole", due = Math.round((num(w.amount, 0) * (how === "half" ? 0.5 : 1)) * 100) / 100;
      Object.assign(w, { how, doneDay: day });
      if (how === "spoiled") { w.status = "spoiled"; out.said.push(`The work for ${w.by} is spoiled, and nothing is paid for it`); continue; }
      if (w.paidDay != null && w.when === "now") { w.status = "paid"; continue; }
      const late = op.pays === false || /^(?:false|no|later|not)/i.test(String(op.pays ?? ""));
      if (late || !settle(w, due)) { Object.assign(w, { status: "owed", left: due, since: day, ...(op.why ? { why: say(op.why) } : {}) }); out.said.push(`${w.by} owes you ${sum(w)} for ${w.what}`); continue; }
      Object.assign(w, w.when === "week" ? { status: "agreed", lastPaid: day, beat } : { status: "paid", paidDay: day }); continue;
    }
    if (["pays", "pay", "paid"].includes(kind)) {
      const w = pieceNamed(owedToYou(character), op, who); if (!w) { out.refused.push(`"pays": nobody called ${named || op.id || "that"} owes them for work`); continue; }
      const left = num(w.left, num(w.amount, 0)), some = num(op.amount), n = some != null && some > 0 && some < left ? some : left; if (!settle(w, n)) continue;
      w.left = Math.round((left - n) * 100) / 100; if (w.left > 0.004) out.said.push(`${w.by} still owes you ${sum(w)}`); else { w.status = "paid"; w.paidDay = day; delete w.left; }
      continue;
    }
    if (["gift", "kindness", "free"].includes(kind)) {   // CCODE-1162: a service thanked and not paid for: a kindness, and remembered as one
      const what = say(op.what); if (!what || !who) { out.refused.push(`"gift" needs "by", who it was done for, and "what"`); continue; }
      list.push({ id: `work-${list.reduce((m, x) => Math.max(m, num(/^work-(\d+)$/.exec(x.id || "")?.[1], 0)), 0) + 1}`, by: who.name, ...(who.id ? { byId: who.id } : {}), what, day, status: "given" }); out.said.push(`Done for ${who.name}, as a kindness: ${what}`); continue;
    }
    if (kind === "declined") continue;   // CCODE-1162: a no to somebody who came is the approach's to count
    if (["forgive", "waive", "let_go"].includes(kind)) { const w = pieceNamed(owedToYou(character), op, who); if (w) letGo(w, day) && out.said.push(`You let ${w.by} off what was owed for ${w.what}`); continue; }
    if (["refuse", "refuses", "wont"].includes(kind)) { const w = pieceNamed(owedToYou(character), op, who); if (w) { w.refused = { day, ...(op.why ? { why: say(op.why) } : {}) }; out.said.push(`${w.by} won't pay what is owed for ${w.what}`); } continue; }
    out.refused.push(`"${op.op}" is no word for work: agree, done, pays, forgive, refuse, gift, declined`);
  }
  character.paidWork = trimmed(list); return out;
}
const trimmed = (list) => { const live = list.filter(w => ["agreed", "owed"].includes(w.status)), past = list.filter(w => !["agreed", "owed"].includes(w.status)); return list.filter(w => live.includes(w) || past.slice(-Math.max(0, WORK.kept - live.length)).includes(w)); };
/** Waved away: a kindness, and remembered as one. Changes the record. */
export function letGo(w, day = null) { if (!w || w.status !== "owed") return false; w.status = "let go"; w.letGoDay = day; return true; }

/** ⛔ THE SAME MONEY TWICE. A reply that says a piece is done often sends the coin as well: what the engine has just paid is taken out of the turn's own money. `paid`: what `applyWorkOps` settled. Pure → the ops that stand. */
export function withoutTheSamePay(exchangeOps = [], paid = []) {
  const left = arr(paid).filter(p => p.amount > 0).map(p => ({ ...p }));
  return arr(exchangeOps).filter(o => { if (o?.op !== "receive") return true; const i = left.findIndex(p => Math.abs(num(o.amount, 0) - p.amount) < 0.005 && (!o.currency || !p.currency || plain(o.currency) === p.currency)); if (i < 0) return true; left.splice(i, 1); return false; });
}
/** …and the other way about: they were handed exactly what somebody owes or had agreed, and nobody said which piece it was. Changes the record; → it, or null. */
export function paidByHand(character, { amount = 0, currency = null, byId = null, day = null } = {}) {
  const fits = (w) => Math.abs(num(w.left, num(w.amount, 0)) - num(amount, 0)) < 0.005 && (w.currency || null) === (currency || null) && (!byId || !w.byId || w.byId === byId), hit = [...owedToYou(character), ...workOpen(character)].filter(fits);
  if (hit.length !== 1 || !(num(amount, 0) > 0)) return null; const w = hit[0]; Object.assign(w, { status: "paid", paidDay: day }); delete w.left;
  keepPaid(character, { got: true, id: w.byId || null, name: w.by, me: character.name, paid: paySaid(w, { amount }), what: w.what, day }); return w;
}

/** What the storyteller is told. Null with neither. Pure. */
export function workForGM(character, { beat = null, price } = {}) {
  const open = workOpen(character), owed = owedToYou(character); if (!open.length && !owed.length) return null; const me = character?.name || "the character", p = price ? { price } : {};
  const old = (w) => beat != null && w.beat != null && beat - w.beat >= WORK.ask;
  return [open.length ? `AGREED, AND NOT DONE YET:\n${open.slice(-WORK.told).map(w => `- ${w.id}: ${w.what}, for ${w.by}${w.byId ? ` (${w.byId})` : ""}. ${w.when === "now" ? `Paid already, ${paySaid(w, p)}` : `${paySaid(w, p)}${w.when === "week" ? " each week" : " when it's done"}`}.${old(w) ? " ⛔ Agreed some time ago: if a telling has finished it, say so now." : ""}`).join("\n")}` : "",
    owed.length ? `DONE, AND NOT PAID:\n${owed.slice(-WORK.told).map(w => `- ${w.id}: ${w.by}${w.byId ? ` (${w.byId})` : ""} owes ${me} ${paySaid(w, p)} for ${w.what}, since day ${w.since ?? "?"}${w.refused ? `, and has said they won't pay${w.refused.why ? `: ${w.refused.why}` : ""}` : w.why ? `: ${w.why}` : ""}.`).join("\n")}\nWhoever owes it knows it, and it shows when they meet: they pay, or put it off, or look away.` : "",
    `When a telling finishes a piece, send workOps {"op":"done","id":"…","how":"whole|half|spoiled"}, once, and tell them paying exactly that sum. The engine puts it in the purse, so send no exchangeOps for it. If they don't pay there and then, "pays": false, with "why".`].filter(Boolean).join("\n\n");
}

const OFFERS = /\b(?:pay|pays|paying|wage|worth|for (?:it|the|your|a|an|each|every)|if you|when (?:it|you)|a day|offer|offers|in it for you)\b/i, COSTS = /\b(?:costs?|price|buy|sell|owe[sd]?|fee|charges?|fare|you(?:['’]ll)? (?:pay|give|owe|hand|put|set|count))\b/i;
const TAKES_IT = /^\s*(?:["“'‘]?\s*)?(?:i\s+)?(?:agree|accept|take (?:the|that|it|this|his|her|their|him|them)|shake|say yes|tell (?:him|her|them) yes|nod|start|begin|get to work|set to)\b|\b(?:i['’]?ll (?:do|take|draw|mend|fix|carry|read|make|see to|find|bring|write|guard|look)|deal|you['’]?ve got (?:a deal|me|yourself)|count me in|consider it done)\b/i;
/** ⛔ WORK TAKEN ON AND NOT ON RECORD: somebody named a sum they would pay, the act says yes, and no "agree" came. → `{ words, amount, currency }`, to be asked about on the next turn, or null. `before`: the telling they answered. Pure. */
export function workTold({ act = "", before = "", narration = "", workOps = [], character = null } = {}) {
  if (arr(workOps).length || !TAKES_IT.test(String(act || ""))) return null;
  for (const s of [...String(before || "").split(/(?<=[.!?…]["”']?)\s+/), ...String(narration || "").split(/(?<=[.!?…]["”']?)\s+/)].reverse()) {
    const sum = moneyNamed(s)[0]; if (!sum || !(sum.amount > 0) || !/\byou\b/i.test(s) || !OFFERS.test(s) || COSTS.test(s)) continue;
    if (arr(character?.paidWork).some(w => ["agreed", "owed", "paid"].includes(w.status) && Math.abs(num(w.amount, 0) - sum.amount) < 0.005)) return null;
    return { words: smartClamp(s.trim(), 200), amount: sum.amount, ...(sum.currency ? { currency: sum.currency } : {}) };
  }
  return null;
}
/** …and what the storyteller is asked, once. Pure. */
export const workToldForGM = (w) => (!w?.words ? null : `THEY SAID YES TO PAID WORK, AND IT IS ON NO RECORD: “${w.words}” If it was agreed, send "workOps": [{"op":"agree","by":"who pays","what":"the work, named as a thing (a pump mended)","amount":${w.amount}${w.currency ? `,"currency":"${w.currency}"` : ""},"when":"done"}] in this reply, or they will never be paid for it. If it wasn't, send nothing.`);
