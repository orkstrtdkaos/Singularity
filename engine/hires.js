// engine/hires.js — a hired horse is a horse you have, with terms (CCODE-1160).
//
// ⛔ ERIK, 2026-12-18 (Aevi's P192): "a hired horse is still a horse a character has, with a promise to return it at the destination, or back to the place of hire... or to continue to rack up a bill until you owe what the
// horse is worth."
//
// BEFORE: a hire was somebody's offer to carry you once. It stood only in the place it was made, carried any number of riders, had no price and no promise, and was gone the moment a road ended, with nobody told.
// NOW it is a record of its own (`character.hires`): the animal by what it is called, whose it is, where it was taken, what was paid and to what day. It rides with the character until it is given back, and carries one rider, or two
// at half the pace. ⛔ THREE WAYS IT ENDS: handed in at a yard that takes it; brought back to where it was hired; or kept, and then the bill runs by the day past what was paid, and stops at what the animal is worth. Pay that, and it is yours.
//
// ⚠️ PURE: the days are the character's own clock's, the prices are the dials' (`rules.journey.pace.hire`), and the app moves the money.

import { paceRules, liveryAt, hireCost } from "./pace.js";

const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const num = (v, d = null) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const said = (v, most = 80) => String(v || "").replace(/\s+/g, " ").trim().slice(0, most);
const round = (n) => Math.round(n * 100) / 100;
/** "the grey mare", from however it was written: "a grey mare with a white blaze you hired of Hesper" → "the grey mare with a white blaze". */
const theBeast = (v) => { const t = said(v).replace(/\s+(?:you |that )?(?:hired|lent|borrowed)\b.*$/i, "").replace(/^(?:a|an|the|your|my|her|his|their)\s+/i, "").trim(); return t ? `the ${/^\p{Lu}\p{Ll}/u.test(t) && !/\s/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1)}` : ""; };
const plain = (v) => String(v || "").toLowerCase().replace(/^(?:the|a|an)\s+/, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Every animal that is with them now and isn't theirs. Pure. */
export const hiresOut = (character) => arr(character?.hires).filter(h => h.status === "out");
/** How many riders what they have hired or been lent will carry: one each. Pure. */
export const hiredMounts = (character) => hiresOut(character).reduce((n, h) => n + Math.max(1, num(h.count, 1)), 0);
/** The one meant by these words, or the only one there is; null when it can't be told. Pure. */
export function hireNamed(character, words = "") {
  const list = hiresOut(character), w = plain(words); if (!w) return list.length === 1 ? list[0] : null;
  return list.find(h => h.id === words) || list.find(h => plain(h.what) === w) || list.find(h => plain(h.by).split(" ").some(x => x.length > 2 && w.split(" ").includes(x))) || list.find(h => w.split(" ").some(x => x.length > 3 && plain(h.what).split(" ").includes(x))) || (list.length === 1 ? list[0] : null);
}

/** What was paid, in crystal; when nobody can say, what a hire of that many days costs. */
const valueOr = (value, k, days, rules) => { const v = num(value); return round(v != null && v > 0 ? v : hireCost(k, num(days, paceRules(rules).hire.days), rules)); };
/** ⛔ TAKEN. `what`: the animal, as the story calls it. `by`: who it is of, and their id when they are on record. `paid`: what was paid, in words, or null. `price`: it is a hire, though nothing has been paid yet. `days`: how many the
 *  money covers. Nothing paid and no price is a loan: no bill, and the promise to bring it back. Changes the character; → the record. */
export function takeHire(character, { what = "", by = "", byId = null, placeId = null, placeName = null, day = 0, days = null, paid = null, value = null, price = false, count = 1, rules = {} } = {}) {
  const H = paceRules(rules).hire, list = character.hires = arr(character.hires), n = list.reduce((m, h) => Math.max(m, num(/^hire-(\d+)$/.exec(h.id || "")?.[1], 0)), 0) + 1;
  const terms = paid || price ? "hired" : "lent", k = Math.max(1, Math.round(num(count, 1)));
  const h = { id: `hire-${n}`, what: theBeast(what) || (k > 1 ? `the ${k} hired horses` : terms === "lent" ? "the borrowed horse" : "the hired horse"), count: k, terms, by: said(by, 60) || "the yard", ...(byId ? { byId } : {}), placeId, placeName: placeName || null, day,
    ...(terms === "hired" ? { paid: paid ? said(paid, 60) : null, paidTo: day + (paid ? Math.max(1, Math.ceil(num(days, H.days))) : 0), given: paid ? valueOr(value, k, days, rules) : 0, perDay: round(H.perDay * k), worth: round(H.buy * k) } : {}), status: "out", asked: placeId };
  character.hires = [...list, h].slice(-20); return h;
}
/** Money has settled to whoever it is of: a hire not paid for yet is paid from that day, for `days`, and a loan paid for is a hire. Changes the record; → it, or null when nothing of theirs waits on money. */
export function hirePaid(character, { byId = null, by = "", paid = "", value = null, day = 0, days = null, rules = {} } = {}) {
  const H = paceRules(rules).hire, h = hiresOut(character).filter(x => !x.paid && ((byId && x.byId === byId) || (by && x.by.toLowerCase() === String(by).toLowerCase()))).at(-1); if (!h) return null;
  const k = Math.max(1, num(h.count, 1)); Object.assign(h, { terms: "hired", paid: said(paid, 60), paidTo: num(day, 0) + Math.max(1, Math.ceil(num(days, H.days))), given: valueOr(value, k, days, rules), perDay: round(H.perDay * k), worth: round(H.buy * k) }); return h;
}
/** ⛔ What is left of its worth: what has been paid on it already counts (Erik, 12-18: "yes to both"). Pure. */
export const leftOfIt = (h) => round(Math.max(0, num(h?.worth, 0) - num(h?.given, 0)));
/** What is owed on it on this day: nothing for a loan, nothing while what was paid lasts, then so much a day, and never more than is left of its worth. Pure. */
export function hireOwed(h, day) { return h?.terms !== "hired" ? 0 : round(Math.min(leftOfIt(h), Math.max(0, num(day, 0) - num(h.paidTo, 0)) * num(h.perDay, 0))); }
export const atItsWorth = (h, day) => h?.terms === "hired" && num(h.worth, 0) > 0 && hireOwed(h, day) >= leftOfIt(h);
/** Where it can be given back: the place it was taken, or any yard that keeps horses, for a hire; a loan goes home. Pure. → "home" | "yard" | null */
export function takenBackAt(h, location, rules = {}) { return !h || !location ? null : h.placeId && h.placeId === location.id ? "home" : h.terms === "hired" && liveryAt(location, rules) ? "yard" : null; }

/** Given back. The app has taken what was owed, or written it down. Changes the record; → it. */
export function handBack(h, { day = null, placeName = null } = {}) { h.status = "given back"; h.ended = { day, ...(placeName ? { at: placeName } : {}) }; return h; }
/** Paid for outright: it is theirs, and goes in the pack as a thing of their own. Changes the record; → the item. */
export function makeTheirs(h, { day = null } = {}) {
  h.status = "yours"; h.ended = { day }; const name = h.what.replace(/^the\s+/, ""), k = Math.max(1, num(h.count, 1));
  return { name: k > 1 ? "Riding horse" : name.charAt(0).toUpperCase() + name.slice(1), kind: "misc", qty: k, description: `Yours, once ${h.by}'s. It carries one rider, about four times as far in a day as walking.` };
}
/** Lost or killed: what is left of its worth is owed at once (Erik, 12-18). A loan's whole worth is owed: it was somebody's. Changes the record; → what is owed. */
export function loseHire(h, { day = null, how = "", rules = {} } = {}) { const worth = h.terms === "hired" ? leftOfIt(h) : round(paceRules(rules).hire.buy * Math.max(1, num(h.count, 1))); h.status = "lost"; h.ended = { day, ...(how ? { how: said(how, 120) } : {}) }; return worth; }

const RIDERS = "One rider, or two at half the pace";
/** The terms in a line, for the card, the pack and the storyteller. `price`: a value in words. Pure. */
export function termsSaid(h, day, { price = (n) => `${n} crystal` } = {}) {
  const home = h.placeName || "where it was taken", more = Math.max(1, num(h.count, 1)) > 1, owed = hireOwed(h, day), left = num(h.paidTo, 0) - num(day, 0), it = more ? "they are" : "it is";
  if (h.terms === "lent") return `${h.by}'s, lent. ${RIDERS}. To be brought back to ${home}.`;
  const back = `Back to ${home}, or handed in at a yard on the way.`;
  if (atItsWorth(h, day)) return `${h.by}'s, hired. You owe ${price(owed)}, the rest of what ${it} worth, and the bill has stopped. Pay it and ${it} yours.`;
  return `${h.by}'s, hired. ${RIDERS}. ${back} ${owed > 0 ? `${price(owed)} owed so far, ${price(h.perDay)} more each day, up to ${price(leftOfIt(h))}; pay that, and ${it} yours.` : h.paid ? `Paid to day ${h.paidTo}${left > 0 ? "" : ", which is today"}; after that ${price(h.perDay)} a day, up to ${price(leftOfIt(h))}, and then ${it} yours.` : `Nothing paid yet: ${price(h.perDay)} a day, up to ${price(leftOfIt(h))}.`}`;
}
/** What the storyteller is told of every animal that is with them and isn't theirs. Null with none. Pure. */
export function hiresForGM(character, day, { location = null, rules = {}, price } = {}) {
  const list = hiresOut(character); if (!list.length) return null;
  return [...list.map(h => { const at = takenBackAt(h, location, rules); return `- ${h.what} (${h.id}), with ${character?.name || "the character"} since day ${h.day}. ${termsSaid(h, day, price ? { price } : {})}${at ? ` It can be given back ${at === "home" ? "here, where it was taken" : "at the yard here"}.` : ""}`; }),
    `${list.length > 1 ? "They are" : "It is"} ridden, stabled and fed like any beast of theirs, and stays with them when a road ends. ⛔ The terms are settled: never ask again for what is paid, and never let it go home by itself. When it is given back, emit passageOps {"op":"return","what":"its name"}; if it is lost or killed, {"op":"lost","what":"its name","how":"what happened"}. The engine settles the money.`].join("\n");
}
