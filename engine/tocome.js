// tocome.js — CCODE-811 · WHAT IS STILL TO COME (Aevi's `po/SPEC_aevi_agent_architecture.md` §12b, the tense `will`). "It's certain to come, with a when (a day, or a condition)… pending: it comes unless someone stops it, which is what
// play is."
// ⛔ WHY. A promise was filed among the things that had happened, and nothing ever came due but an authored quest. Measured 2026-12-13: 68 of the 447 facts on every save are about something ahead ("summoning the clerk to this
// counter alone at first light tomorrow", "he will speak the stay's ending after midday today"), and the day came and went with nobody told.
//
// So a line that looks ahead is kept here, with the hour it falls on: who owes it, to whom, where. The clock is the character's own.
// ⛔ THE GM SAYS WHEN IN PLAIN WORDS, AND CODE READS THE HOUR. Words it can't place on the clock ("when the tide turns") are kept as the thing it waits for.
// ⛔ IT COMES. Once written, a thing to come only leaves by being kept, broken, stopped or moved, each with how. One whose hour has gone by is put to the GM until it says which, and not for ever: after `nags` turns it is down as gone by.
// ⛔ CCODE-823 (§19): …unless the record shows how it came out (engine/ends.js), which is asked first. Kept closes it at once; not kept is put beside the question, and stands when the GM says nothing else.
// ⛔ WHAT THE CHARACTER DOESN'T KNOW IS COMING IS MARKED `hidden`, and no page of theirs shows it.
// CCODE-813 (§12f): …but for the part a craft that sees ahead has shown them (`seen`, engine/foresee.js). One it followed to its end is `fixed` and can't come out otherwise. One it showed them falsely is `untrue`: they have it as any other,
// the GM knows, and when its hour is past nothing has come.

import { smartClamp } from "./namematch.js";
import { sawIt } from "./witness.js";
import { seatOf } from "./npcs.js";
import { sameThing } from "./claims.js";
import { moneyNamed } from "./money.js";

/** `told`: how many the GM is handed. `lately`: for how many days it is reminded how one came out. `nags`: how many turns it is asked about one that has gone by. `near`: hours within which one is close. */
export const COMING = { told: 7, lately: 2, nags: 3, near: 24, mind: 4 };

const arr = x => (Array.isArray(x) ? x.filter(Boolean) : []);
const plain = s => String(s || "").toLowerCase().replace(/[’]/g, "'").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const say = (s, n) => smartClamp(String(s || "").replace(/\s+/g, " ").trim(), n);
const bare = s => String(s || "").replace(/[.\s]+$/, "");

// ── WHEN ──
/** Parts of a day, as the hours they run from and to. The ones past 24 run into the next day. The first that fits is the one meant, so "midnight" comes before "night". */
const PARTS = [
  [/\b(?:first light|dawn|daybreak|day break|sun ?up|sunrise|cock ?crow|grey light)\b/, 6, 8, "first light"], [/\bmid ?night\b/, 24, 25, "midnight"], [/\b(?:noon|mid ?day)\b/, 12, 14, "midday"], [/\bmorning\b/, 6, 12, "morning"], [/\bafternoon\b/, 14, 18, "afternoon"],
  // CCODE-972 (Aevi's P167): "until the light goes" is the evening's first hour, as "first light" is the morning's
  [/\b(?:dusk|sun ?down|sunset|twilight|evening|supper|lamp ?lighting|lamp ?light|last light|(?:the )?light (?:goes|went|is gone|s gone|fails|failed|fades|faded|going)|lose the light|loses the light|lost the light|losing the light)\b/, 18, 21, "evening"], [/\b(?:tonight|night ?fall|night|grey ?dark|full dark|dark)\b/, 20, 29, "night"],
];
const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fourteen: 14, "a couple of": 2, "a few": 3, "half an": 0.5 };
const COUNT = "(\\d+(?:\\.\\d+)?|half an|a couple of|a few|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fourteen)";
const SPAN = new RegExp(`\\b(?:in|within|after|for|inside)?\\s*${COUNT}\\s+(?:more\\s+)?(hour|day|night|week|month)s?\\b`), DAY = /\bday (\d+)\b/;
const HOURS = { hour: 1, day: 24, night: 24, week: 168, month: 720 };
/** The hour a clock reading is at, counted from day nought. */
export const hoursAt = c => (Number(c?.day) || 0) * 24 + (Number(c?.hour) || 0);

/** WHEN SOMEBODY'S WORDS FALL, as hours on the same count: `{from, till}`, with `d` the day it is on and `part` the part of it, and `by` when it is a limit and not a meeting. Null when the words name no hour ("when the tide
 *  turns", "on the third night"), or one that has gone. Pure. */
export function whenIs(words, now) {
  const w = plain(words); if (!w || !Number.isFinite(now)) return null;
  if (/^(?:when|once|if|as soon as|unless|whenever|the moment)\b/.test(w) && !/^(?:when|once|as soon as) (?:the |it s |it is )?(?:sun|dark|night|dawn|day|light|evening|morning)\b(?: \w+){0,2}$/.test(w)) return null;
  if (/\b(?:second|third|fourth|fifth|last|next but one) (?:night|day|morning|evening|dawn)\b/.test(w)) return null;
  const day = Math.floor(now / 24), hour = now - day * 24, part = PARTS.find(([re]) => re.test(w)), span = SPAN.exec(w), named = DAY.exec(w);
  const limit = /\b(?:by|before|within|inside|no later than|until|till)\b/.test(w), before = /\bbefore\b/.test(w), pm = part ? part[0].exec(w) : null;
  // ⛔ CCODE-848 (Aevi's F253): "after" steps over a part of the day only when it is said of that part ("after midday"). With "after" anywhere in the words, Motet's "after the last bell tonight" was put down for first light, five
  // hours gone, and the GM was told so. What comes after something else ("the last bell") is in the part named; and "after dark" is the dark itself.
  const after = !!pm && !span && /\bafter (?:the |a )?$/.test(w.slice(0, pm.index)) && !/^(?:dark|night ?fall|grey ?dark|full dark)$/.test(pm[0]);
  if (/\bwithin the hour\b/.test(w)) return { from: now, till: now + 1, by: true };
  const n = span ? (Number(span[1]) || NUM[span[1]] || 1) : 0, unit = span?.[2];
  if (span && unit === "hour") { const at = now + n; return limit ? { from: now, till: at, by: true } : { from: at - 0.25, till: at + Math.max(1, n / 4) }; }
  // ⛔ CCODE-815 (Aevi's F207): nobody awake at two in the morning calls the coming dawn "today". Until it is light, "tomorrow" is the day about to break; "first light tomorrow", said at eleven at night, was filed a day late whenever the turn ran past midnight
  const small = hour < 5, said = /\bday after tomorrow\b/.test(w) ? (small ? 1 : 2) : /\btomorrow\b/.test(w) ? (small ? 0 : 1) : span ? Math.round(n * HOURS[unit] / 24) : named ? Number(named[1]) - day : /\bnext week\b/.test(w) ? 7 : /\b(?:today|tonight|this (?:morning|afternoon|evening|night))\b/.test(w) ? 0 : null;
  if (said === null && !part) return null;
  const on = off => {
    const base = (day + off) * 24, [, a, b, name] = part || [null, 6, 24, null], rest = { d: day + off, ...(name ? { part: after ? partAt(b) : name } : {}) };
    return limit ? { from: now, till: part ? base + (before ? a : a + 1) : base + 24, by: true, ...rest } : after && part ? { from: base + b, till: base + Math.max(24, b + 4), ...rest } : { from: base + a, till: base + b, ...rest };
  };
  // "at dawn", said at noon, is the next one; "tonight", said in the small hours, is this night
  const tries = said === null ? [0, 1] : said === 0 && small && part?.[3] === "night" && !/\btomorrow\b/.test(w) ? [-1] : said < 0 ? [] : [said];
  return tries.map(on).find(x => x.till > now && (said !== null || limit || x.from > now - 0.01 || x.till - now >= 2)) || null;
}
/** ⛔ CCODE-977 (Aevi's P174, F411): A CHOICE THAT BREAKS THEIR WORD SAYS SO. "The rest of it is Verity's", and two lines on the first choice offered was to tell Wenna
 *  what Verity had answered, at 95 in a hundred, unmarked, while the record held Maren's promise to carry the word "without saying what Verity answered". Offered as
 *  that, it's fair. A choice that tells, says, shares or shows what one of the character's own open promises keeps back (its words after "without saying", "not to
 *  tell", "in confidence"…), at least two of them, or all if fewer. Somebody else's secret nobody asked them to keep is nothing. → `{ to, line }` or null. Pure. */
const KEEPS_BACK = /\b(?:without (?:saying|telling|naming|showing|mentioning|revealing)|(?:not|never) to (?:tell|say|speak of|mention|show|name|reveal|repeat)|keep(?:s|ing)? (?:it|this|that) (?:secret|quiet|to (?:yourself|herself|himself|themselves))|in confidence)\b/i;
const TELLS = /\b(?:tell|tells|telling|say|says|saying|share|shares|sharing|reveal|reveals|explain|explains|let \w+ know|pass on|passes on|repeat|repeats|confess|confide|confides|admit|show|shows|give away|spill|answer for)\b/;
const KEEP_STOP = new Set(["what", "that", "this", "where", "when", "which", "with", "from", "they", "them", "their", "will", "would", "about", "have", "been", "were", "there", "here", "herself", "himself", "themselves", "yourself"]);
export function breaksWord(choice, character) {
  const label = plain([choice?.label, choice?.exactWords].filter(Boolean).join(" "));
  if (!label || !TELLS.test(label) || /\?\s*$/.test(String(choice?.label || "").trim())) return null;
  const me = new Set(plain(character?.name).split(" ")), has = (w) => ` ${label} `.includes(` ${w} `);
  const own = [...arr(character?.establishedFacts).filter(f => f && !f.ended && !f.changed && f.basis !== "said" && !f.saidBy).map(f => f.text),
    ...arr(character?.toCome).filter(e => e && !e.came && !e.kept && !e.broken && e.owes?.id === "you").map(e => e.text)];
  for (const t of own) {
    const raw = String(t || ""), m = KEEPS_BACK.exec(raw); if (!m) continue;
    const kept = plain(raw.slice(m.index + m[0].length).split(/[;.]/)[0]).split(" ").filter(w => w.length > 3 && !KEEP_STOP.has(w) && !me.has(w));
    if (!kept.length || kept.filter(has).length < Math.min(2, kept.length)) continue;
    const to = (/\b(?:promised|swore to|gave (?:her|his|their) word to|told)\s+([A-Z][\w'’-]+)/.exec(raw) || [])[1] || null;
    return { to, line: to ? `this breaks your word to ${to}` : "this breaks your word" };
  }
  return null;
}

/** ⛔ CCODE-848 (Aevi's F256) — A WAIT TO A NAMED HOUR ENDS AT THAT HOUR. "Through the day until the last bell", chosen at ten, was given six hours and stopped in the afternoon, and the same wait was offered again.
 *  `words`: the act, or why the hours passed. The hour is read from the words ("until dusk"), or from a thing to come that names it ("after the last bell tonight"). Only a wait of the character's own: "ask her to stay until
 *  morning" moves no clock. → the hour it ends, on the same count as `now`, or null. Pure. */
const WAITS = /\b(?:wait|waits|waited|waiting|rest|rests|rested|resting|sit|sits|sat|sitting|stay|stays|stayed|staying|bide|bides|biding|linger|lingers|lingering|remain|remains|remained|keep watch|keeps watch|kept watch|watch|watches|watched|sleep|sleeps|slept|doze|dozes|dozed|idle|pass the|passes the|spend the|spends the|spent the|through the (?:day|afternoon|evening|night|morning))\b/;
const NOT_MINE = /\b(?:ask|asks|asked|asking|tell|tells|told|telling|beg|begs|begged|have|has|had|let|lets|get|gets|got|make|makes|made|order|orders|ordered|bid|bids|urge|urges|urged|want|wants|wanted|need|needs|needed)\s+(?:\w+\s+){0,3}?to\s+$|\b(?:let|lets|make|makes|have|has)\s+\w+\s+$/;
// ⛔ AEVI P148 (F365): "I ask him whether we can sleep dry near him until first light" is a question; it spent the night (timeOps 0.5 h became 8) and nobody had slept
const ASKS_IF = /\b(?:ask|asks|asked|asking|wonder|wonders|wondered|see)\s+(?:\w+\s+){0,3}?(?:whether|if)\b|\b(?:can|could|may|might|shall)\s+(?:we|i|you|they|he|she)\b/;
/** ⛔ CCODE-972 (Aevi's P167, F394): "I copy until the light goes", chosen at dawn, left the clock at afternoon: copying isn't waiting, so the hour it named was never read.
 *  Any act of their own runs to a part of the day it names ("until dusk", "till dark", "until the light goes"), unless it is said to or of somebody else, asked, or
 *  remembered. A named bell or a thing to come still needs a wait. "Dark", bare, is the day's end, the evening's first hour. */
const DAYS_END = /^(?:dark|it s dark|it is dark|it gets dark|it grows dark|darkness|nightfall|night falls)$/;
// ⛔ CCODE-1105 (Aevi's P104, F290): "Keep the watch to first light, then walk back up the east stair" was no wait: only "until" and "till" were read. "To", "through to"
//  and "into" are read too, but only when what follows is a part of the day and nothing else, so "watch to the far bank" moves no clock.
const PART_SAID = /^(?:first light|dawn|daybreak|day break|sun ?up|sunrise|grey light|mid ?night|noon|mid ?day|morning|afternoon|dusk|sun ?down|sunset|twilight|evening|night ?fall|nightfall|full dark|night|dark)$/;
const cutOf = (rest) => rest.split(/ (?:and|then|so|while|before|when|with) /)[0].trim();
function untilIn(w) {
  const m = /\b(?:until|till|til|up to)\s+(?:the\s+)?(.+)$/.exec(w); if (m) return m;
  for (const t of w.matchAll(/\b(?:through to|through till|to|into)\s+(?:the\s+)?/g)) { const rest = w.slice(t.index + t[0].length); if (PART_SAID.test(cutOf(rest))) return Object.assign([t[0] + rest, rest], { index: t.index }); }
  return null;
}
/** The sentences of an act, with what is said aloud kept whole. Pure. */
function ownSentences(words) {
  const out = []; let at = 0, open = false; const t = String(words || "");
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === "“") open = true; else if (c === "”") open = false; else if (c === '"') open = !open; if (!open && /[.!;\n]/.test(c) && /^["”’')]*\s/.test(t.slice(i + 1))) { out.push(t.slice(at, i + 1)); at = i + 1; } }
  out.push(t.slice(at)); return out.map(x => x.trim()).filter(Boolean);
}
/** ⛔ CCODE-1166 (Aevi's P178, F423): "I ask if there's net that wants mending. Then I sit and mend it until the light goes." was no wait: the asking in the first sentence cancelled the hour in the second. Each sentence answers for itself. */
export function waitsUntil(words, now, coming = []) {
  const all = ownSentences(words); if (all.length < 2 || /\?\s*["'”’]?\s*$/.test(String(words || ""))) return waitIn(words, now, coming);
  for (const s of all) { const h = waitIn(s, now, coming); if (h != null) return h; } return null;
}
function waitIn(words, now, coming = []) {
  const w = plain(words), m = untilIn(w); if (!m || !Number.isFinite(now)) return null;
  const lead = w.slice(0, m.index), verb = [...lead.matchAll(new RegExp(WAITS.source, "g"))].at(-1);
  const cut = cutOf(m[1]), what = DAYS_END.test(cut) ? "dusk" : cut;
  const anyOwn = !verb && !!lead.trim() && !NOT_MINE.test(lead) && !ASKS_IF.test(lead) && !NOT_NOW.test(lead) && !/\?/.test(String(words || "")) && !!whenIs(what, now)?.part;
  if (!anyOwn && (!verb || NOT_MINE.test(lead.slice(0, verb.index)) || ASKS_IF.test(lead.slice(0, verb.index)))) return null;
  const ok = h => h != null && h > now + 0.01 && h - now <= 24; if (!what) return null;
  const at = whenIs(what, now); if (at && !at.by && ok(at.from)) return at.from;
  if (at && !at.by && at.part && !/\b(?:today|tonight|this)\b/.test(what) && ok(at.from + 24)) return at.from + 24;   // "until morning", said in the day, is tomorrow's
  const keys = what.split(" ").filter(x => x.length > 2 && !/^(?:the|tonight|today|tomorrow|this|that|comes|come|falls|rings|rung|sounds|again|has|have|is)$/.test(x)); if (!keys.length) return null;
  const e = arr(coming).filter(x => x && !x.came && x.from != null && ok(x.from)).find(x => { const d = ` ${plain(x.due)} `; return keys.every(k => d.includes(` ${k} `)); });
  return e ? e.from : null;
}
/** ⛔ CCODE-849 (Aevi's F256, Session 46) — AN ACT THAT SAYS WHEN IT IS DONE IS DONE THEN. "Go up the hillside at first light with Sol and Marrow", chosen in the small
 *  hours, left the header at "Day 4, deep night" while the telling climbed in grey light; the hour the act names is when it happens, so the clock gets there. Only a part of
 *  the day said as WHEN ("at first light", "come dusk", "tomorrow morning", "in the evening"), not one talked about ("ask about the morning bells"), not somebody else's
 *  act ("ask Sol to meet me at first light"), not what has been ("what happened at dawn"), not a question, and not a part already here. → the hour, or null. Pure. */
const SAID_AT = /\b(?:at|come|this|tomorrow|in the)\s+(?:the\s+)?(first light|dawn|daybreak|day break|sun ?up|sunrise|grey light|mid ?night|noon|mid ?day|morning|afternoon|dusk|sun ?down|sunset|twilight|evening|night ?fall|nightfall|full dark|night)\b/;
const NOT_NOW = /\b(?:ask|asks|asked|asking|tell|tells|told|beg|begs|let|lets|have|has|had|order|orders|urge|urges|bid|bids|send|sends|promise|promises|promised|agree|agrees|agreed|plan|plans|planned|say|says|said|remember|remembers|recall|recalls|was|were|did|happened|saw|ago|yesterday|last)\b/;
export function doneAt(words, now) {
  const raw = String(words || ""), w = plain(raw), m = SAID_AT.exec(w); if (!m || !Number.isFinite(now) || /\?\s*["'”’]?\s*$/.test(raw) || NOT_NOW.test(w.slice(0, m.index))) return null;
  if (!/^(?:|with|and|then|to|for|before|after|so|while|when|once|on|tomorrow|today|again|or|but|if)$/.test(w.slice(m.index + m[0].length).trim().split(" ")[0])) return null;   // "in the morning dew" is a thing, not an hour
  const said = /\btomorrow\b/.test(w) && !/^tomorrow\b/.test(m[0]) ? `tomorrow ${m[0]}` : m[0], at = whenIs(said, now), ok = h => h != null && h > now + 0.01 && h - now <= 24;
  if (!at || at.by || (at.part && partAt(now) === at.part)) return null;
  if (ok(at.from)) return at.from;
  return at.part && !/\b(?:today|tonight|this)\b/.test(said) && ok(at.from + 24) ? at.from + 24 : null;
}
/** …AND WHAT THE CHARACTER SAID THEY WOULD DO, THEY HAVE DONE. "◷ At first light: Maren announced she will go up the hillside" stood over both tellings after she had
 *  climbed it. Their own plan, due by now, whose own words (not names, not the hour, not the saying of it) are all in the act, is kept. Changes the character. → what was kept. */
const SAYING = /^(?:announced|announces|announce|says|said|will|would|shall|going|plans|planned|intends|intended|means|meant|promised|promises|tomorrow|tonight|today|first|light|dawn|morning|evening|night|midday|noon|dusk|afternoon|again|back|with|from|into|onto|that|this|there|then|they|them|their|she|he|her|his)$/;
// ⛔ CCODE-1105 (Aevi's P94, F256): "Maren announced she will go up the hillside where she came in, at first light, with the stone gap drawn right, to test whether the shut
//  way answers it" was never kept by "Go up the hillside at first light with Sol and Marrow": every word of the why had to be in the act. Only the plan's main clause is
//  read, up to its first "where", "with", "to see", "to test" or "so that"; a plan to MEET somebody there still needs the meeting.
const mainClause = (text) => { const p = plain(text), i = p.search(/ (?:where|with|to see|to test|so that) /); return i > 0 ? p.slice(0, i) : p; };
export function keptByDoing(character, words, now, { day = null } = {}) {
  const act = ` ${plain(words)} `, me = plain(character?.name).split(" ").filter(Boolean), kept = []; if (!act.trim() || !Number.isFinite(now)) return kept;
  for (const e of stillToCome(character)) {
    if (e.owes?.id !== "you" || e.fixed || e.from == null || now < e.from - 1 || now > e.till + 24) continue;
    const own = mainClause(e.text).split(" ").filter(x => x.length > 3 && !SAYING.test(x) && !me.includes(x)); if (!own.length || !own.some(x => x.length > 4)) continue;
    if (!own.every(x => act.includes(` ${x} `))) continue;
    Object.assign(e, { came: "kept", on: { day, how: "they did it" } }); delete e.nag; kept.push(e);
  }
  return kept;
}
const partAt = h => { const x = h % 24; return x < 5 ? "night" : x < 8 ? "first light" : x < 12 ? "morning" : x < 14 ? "midday" : x < 18 ? "afternoon" : x < 20 ? "evening" : "night"; };
const IN = { "first light": "at first light", midnight: "at midnight", midday: "at midday", morning: "in the morning", afternoon: "in the afternoon", evening: "in the evening", night: "at night" };
const BY = { "first light": "by first light", midnight: "by midnight", midday: "by midday", morning: "by morning", afternoon: "by the afternoon", evening: "by evening", night: "by nightfall" };
/** The other way: how a person would say it now. Pure. */
export function sayWhen(e, now) {
  if (e.from == null) return bare(e.due);
  const day = Math.floor(now / 24), off = (e.d ?? Math.floor((e.by ? e.till : e.from) / 24)) - day, at = e.by ? e.till : e.from;
  if (stateOf(e, now) === "past") { const gone = day - Math.floor((e.till - 0.01) / 24); return gone <= 0 ? "earlier today" : gone === 1 ? "yesterday" : `${gone} days ago`; }
  if (!e.by && now >= e.from) return "now";
  if (e.d == null) return at - now <= 0.75 ? "within the hour" : `${e.by ? "within" : "in"} ${hoursSaid(at - now)}`;
  if (!e.part) return off <= 0 ? (e.by ? "by the end of today" : "today") : off === 1 ? (e.by ? "by the end of tomorrow" : "tomorrow") : `${e.by ? "within" : "in"} ${off} days`;
  if (off >= 2) return `in ${off} days, ${(e.by ? BY : IN)[e.part]}`;
  if (e.by) return `${BY[e.part]}${off === 1 && hourOf(now) >= 5 && !/^(?:first light|morning|midnight)$/.test(e.part) ? " tomorrow" : ""}`;
  if (/^(?:first light|midday|midnight)$/.test(e.part)) return `${IN[e.part]}${off === 1 ? " tomorrow" : ""}`;
  return off === 1 ? `tomorrow ${e.part}` : e.part === "night" ? "tonight" : `this ${e.part}`;
}
const hourOf = now => now - Math.floor(now / 24) * 24;
const hoursSaid = n => (Math.round(n) <= 1 ? "an hour" : `${Math.round(n)} hours`);
/** Where it stands against the clock: `past` (its hour has gone by), `due` (now), `soon`, `later`, or `waits` (for something, not for an hour). Pure. */
export function stateOf(e, now) {
  if (e.from == null) return "waits";
  if (now > e.till) return "past";
  if (e.by ? e.till - now <= 4 : now >= e.from) return "due";
  return (e.by ? e.till : e.from) - now <= COMING.near ? "soon" : "later";
}

// ── KEEPING IT ──
const people = character => Object.entries(character?.npcRegistry || {}).map(([id, p]) => ({ ...p, id: p?.id || id })).filter(p => p.name);
const isYou = (character, n) => { const p = plain(n), me = plain(character?.name); return !!p && (/^(?:you|me|the character|the player)$/.test(p) || p === me || me.split(" ")[0] === p); };
/** Everything that hasn't come out yet. Pure. */
export const stillToCome = character => arr(character?.toCome).filter(e => !e.came);
/** Whether an op looks ahead: it says when, and it is a thing being put on record. Pure. */
export const looksAhead = (u, ctx = {}) => { const op = String(u?.op || "add").toLowerCase(), due = say(u?.due, 120); return !ctx.ask && !!due && (op === "add" || op === "claim" || op === "coming") && !!String(u.text || "").trim() && !goneBy(due, ctx.now); };
/** "This morning", said in the evening: that is a thing that happened, and the GM has put the hour of it in the wrong field. */
const goneBy = (due, now) => /^(?:now|at once|immediately|already|done|none|never|no)$/i.test(due) || Number.isFinite(now) && !whenIs(due, now) && (/\b(?:yesterday|ago|earlier|last (?:night|evening|week))\b/i.test(due) || /\b(?:today|this (?:morning|afternoon|evening)|day \d+)\b/i.test(due)) && !/\b(?:when|once|if|as soon as|unless|until|after)\b/i.test(due);
/** The one an op means: by its id, or by its own words. Pure. */
export function comingNamed(character, u, pool = stillToCome(character)) {
  const id = plain(u?.id).replace(/ /g, "-"); if (/^due-\d+$/.test(id)) return arr(character?.toCome).find(e => e.id === id) || null;
  const t = String(u?.text || "").trim(); if (!t) return null;
  return pool.find(e => plain(e.text) === plain(t)) || pool.find(e => sameThing(e.text, t)) || null;
}
/** Whether an op is about one of these, so it never reaches the facts. Pure. */
export const aboutComing = (character, u) => /^due-\d+$/i.test(String(u?.id || "").trim()) || String(u?.op || "").toLowerCase() === "came";

/** Two sides of one promise: the same person by id, or by name while there is no record of them. */
const sameWho = (a, b) => (!a && !b) || (!!a && !!b && (a.id && b.id ? a.id === b.id : plain(a.name) === plain(b.name)));
const DEAL_FILLER = /^(?:that|this|with|will|would|when|then|than|they|them|their|from|into|have|been|being|before|after|along|tomorrow|today|tonight|morning|evening|night|noon|midday|dawn|dusk|first|light|hour|hours|days|promised|promises|promise|agreed|owes|owed|says|said|return|more|some|what|which|where|there|here|aloud)$/;
/** The words a promise is about, without who, when or the promising. */
const about = e => { const who = new Set([e.owes?.name, e.to?.name, e.said?.name, e.at].flatMap(n => plain(n).split(" "))); return new Set(plain(String(e.text || "").replace(/['’]s\b/g, "")).split(" ").filter(w => w.length > 3 && !who.has(w) && !DEAL_FILLER.test(w)).map(w => w.replace(/(?:ing|ed|es|s)$/, "").slice(0, 7))); };
/** ⛔ CCODE-821 (Aevi's F223) — NEW TERMS ON AN OLD PROMISE ARE THE SAME PROMISE. "A scrip's worth of new cord tomorrow" became "two scrip at first light tomorrow, along with a scrip's worth of new cord", and both stood. The same two people, hours that meet, and half of
 *  what the shorter one is about is in the other. Two things promised to one person for one day stay two. Pure. */
export function sameDeal(a, b) {
  if (!a || !b || a === b || a.came || b.came || a.fixed || b.fixed || a.untrue || b.untrue || !!a.hidden !== !!b.hidden || !a.owes || !a.to || !sameWho(a.owes, b.owes) || !sameWho(a.to, b.to)) return false;
  if (a.from == null || b.from == null ? plain(a.due) !== plain(b.due) : a.from >= b.till || b.from >= a.till) return false;
  const x = about(a), y = about(b), [small, big] = x.size <= y.size ? [x, y] : [y, x], shared = [...small].filter(w => big.has(w)).length;
  return shared >= 3 && shared / small.size >= 0.5;
}
/** The older row takes the newer one's words, and its hour where that says it more closely. */
function takeTerms(old, now, day) {
  old.moved = [...arr(old.moved), { day: day ?? null, from: old.due, how: `new terms: before, ${bare(old.text)}`.slice(0, 220) }].slice(-4);   // prose-cap-ok: a note of what it was
  old.text = now.text;
  if (now.from != null && (old.from == null || now.till - now.from <= old.till - old.from)) { old.due = now.due; for (const k of ["from", "till", "by", "d", "part"]) { delete old[k]; if (now[k] !== undefined) old[k] = now[k]; } }
  old.saw = [...new Set([...arr(old.saw), ...arr(now.saw)])]; if (!old.at && now.at) old.at = now.at; if (now.empty) old.empty = true; if (now.owed) old.owed = now.owed; delete old.nag;
  return old;
}
/** …and two that were written apart before this are made one. Changes the character; returns the ones that took new terms. */
export function oneOfEach(character, { day = null } = {}) {
  const out = [];
  for (const e of stillToCome(character)) { if (!arr(character.toCome).includes(e)) continue; for (const later of stillToCome(character).filter(x => x !== e && Number(x.id.slice(4)) > Number(e.id.slice(4)) && sameDeal(e, x))) { takeTerms(e, later, day); character.toCome = character.toCome.filter(x => x !== later); out.push(e); } }
  return out;
}
/** ⛔ CCODE-821 (F221): a promise made to somebody before they had a record has their name and no id, so it is on nobody's page. Once they are on record it is theirs. Changes the character; returns how many it found. */
export function knowThem(character) {
  const reg = people(character); let found = 0;
  for (const e of arr(character?.toCome)) for (const side of ["owes", "said", "to"]) {
    const p = e[side]; if (!p || p.id || !p.name) continue;
    const who = reg.find(r => [r.name, r.fullName, ...arr(r.aliases)].some(n => n && plain(n) === plain(p.name))) || (/^\p{Lu}[\p{L}'’-]+(?: (?:of |the |de )?\p{Lu}[\p{L}'’-]+)*$/u.test(p.name) && !/['’]s /.test(p.name) ? seatOf(p.name, reg) : null); if (!who) continue;
    e[side] = { id: who.id, name: who.name }; found++; if (!(e.hidden && side === "to")) e.saw = [...new Set([...arr(e.saw), who.id])];
  }
  return found;
}
/** ⛔ CCODE-821 (Aevi's F222 / P76) — MONEY PROMISED IS MONEY OWED. "I'll pay you the two at first light", "call it good for now": it was filed here, where the GM is told money never goes, and the debts knew nothing of it. The character's own open promises
 *  that name a sum and somebody on record, and haven't been made a debt yet: `[{entry, holderId, amount, currency, reason, was}]`, `was` being the sum it stood at before its terms changed. ⛑ "A scrip's worth of cord" is cord. Pure. */
export function moneyPromised(character) {
  return stillToCome(character).filter(e => !e.hidden && !e.untrue && e.owes?.id === "you" && e.to?.id && /\b(?:owes?|owed|pay|pays|paid|payable|payment|repay|settle|coin|scrip|crystals?)\b/i.test(e.text)).flatMap(e => {
    const clause = String(e.text).split(/(?<=[;.])\s+|,? in (?:return|exchange) for\b/)[0], sum = /\b(?:owes?|owed|pay|pays|paid|payable|payment|repay|give|bring|hand|settle)\b/i.test(clause) ? moneyNamed(clause)[0] : null; if (!sum) return [];
    if (e.owed && e.owed.amount === sum.amount && (!sum.currency || sum.currency === "coin" || sum.currency === e.owed.currency)) return [];   // it is a debt already
    const what = /\bfor ((?!two\b|an?\b \w+ (?:crystal|scrip))[^,.;]+?)(?=,|[.;]|$| payable\b| at (?:first|dawn|dusk|noon)| tomorrow| by )/i.exec(clause)?.[1];
    return [{ entry: e, holderId: e.to.id, amount: sum.amount, currency: sum.currency, reason: say(what || clause, 160), ...(e.owed ? { was: e.owed } : {}) }];
  });
}

/** One more thing to come. The same one said again is the same one, and takes a new hour only from "change". Changes the character; returns a note. */
/** ⛔ CCODE-960 (§30b): A THREAT IS NOT A PROMISE. The GM marks one ("threat": true); a word that says so marks it too. A threat carried out never counts as a word kept (`fromTheRecord`). Pure. */
const THREAT = /\b(?:threat(?:en(?:s|ed|ing)?)?|or else|or (?:I|we)(?:'ll| will) (?:kill|hurt|burn|break|end|ruin|take|come for))\b/i;
export const isThreat = (u, text = u?.text) => u?.threat === true || /^true$/i.test(String(u?.threat ?? "")) || THREAT.test(String(text || ""));
// ⛔ CCODE-1105 (Aevi's P106, F294): "sees one more crossing after dusk, if any" was filed as a thing the ferryman owed. What only may happen is somebody's word, owed by nobody.
const MAYBE = /\b(?:if any|if there (?:is|are) any|may|might|maybe|perhaps|possibly)\b/i;
/** …and "at first light tomorrow" stood under "At first light · day 5" on day 5. Once its day has come, "tomorrow" goes from the words. Pure. */
export function onTheDay(text, d, today) {
  const t = String(text || ""); if (d == null || today == null || today < d || !/\btomorrow\b/i.test(t)) return t;
  const out = t.replace(/(^|[\s,;(])tomorrow(?:'s)?\b,?/gi, "$1").replace(/\s+([,.;:!?)])/g, "$1").replace(/\(\s*\)/g, "").replace(/\s{2,}/g, " ").replace(/^[\s,;]+/, "").trim();
  return out ? out.charAt(0).toUpperCase() === t.trim().charAt(0) ? out : out.charAt(0).toUpperCase() + out.slice(1) : t;
}
/** ⛔ CCODE-1159 (Aevi's P184, F434): WHOM IT IS OWED TO IS SOMEBODY. "She will saddle at first light", to the grey mare, stood as a promise over two tellings: a plan made to nobody goes quietly once its hour is past,
 *  and a horse made it a debt. Somebody on record counts, and somebody with a name; a thing or a beast called by what it is doesn't. Pure. */
const towards = (p) => (p && (p.id || /^\p{Lu}/u.test(String(p.name).replace(/^(?:the|a|an|my|your|his|her|their|our)\s+/i, ""))) ? p : null);
const AHEAD = /\b(?:will|shall|won't|'ll|going to|means? to|plans? to|intends? to|must|has to|have to|is to|are to|due)\b/i, DONE = /\b(?:was|were|had|did|\w{3,}ed|fed|went|came|took|gave|told|said|sat|slept|ate|left|made|set|put|brought|kept)\b/i;
/** An account of what has been done with something still to come at the end of it: only what is still to come. Pure. */
export function comingHalf(text) {
  const parts = String(text || "").split(/(?<=[.;])\s+|\s+[—–]\s+/).filter(Boolean), at = parts.findIndex(p => AHEAD.test(p));
  return at > 0 && parts.slice(0, at).every(p => DONE.test(p) && !AHEAD.test(p)) ? parts.slice(at).join(" ").replace(/^(?:and|then|so|now)\s+/i, "").replace(/^\p{Ll}/u, c => c.toUpperCase()) : String(text || "");
}
export function addComing(character, u, ctx = {}) {
  const list = character.toCome || (character.toCome = []), text = comingHalf(say(u.text, 300)), due = say(u.due, 120), reg = people(character), at = whenIs(due, ctx.now), had = comingNamed(character, { text });
  const who = n => { const t = typeof n === "string" ? say(n, 80) : ""; return !t ? null : isYou(character, t) ? { id: "you", name: character.name } : (p => (p ? { id: p.id, name: p.name } : { id: null, name: t }))(reg.find(p => p.id === t) || seatOf(t, reg)); };
  if (had) return { note: `already to come: ${had.text}` };
  const named = who(u.by), maybe = MAYBE.test(`${text} ${due}`), by = maybe ? null : named, said = who(u.saidBy) || (maybe ? named : null), to = towards(who(u.to)), hidden = u.hidden === true || /^true$/i.test(String(u.hidden || ""));   // CCODE-1105: what may happen is owed by nobody
  const saw = hidden && u.seenBy === undefined ? [] : sawIt(character, u, ctx.present || []) || [];
  const e = { id: `due-${list.reduce((n, x) => Math.max(n, Number(String(x.id).slice(4)) || 0), 0) + 1}`, text, due, day: ctx.day ?? null, ...(at || {}), ...(by ? { owes: by } : {}), ...(said && !(by && (said.id ? said.id === by.id : plain(said.name) === plain(by.name))) ? { said } : {}), ...(to ? { to } : {}), ...(typeof u.at === "string" && u.at.trim() ? { at: say(u.at, 80) } : {}),
    saw: [...new Set([...saw, ...[by, said, to].map(p => p?.id).filter(id => id && id !== "you" && !(hidden && id === to?.id))])], ...(hidden ? { hidden: true } : {}), ...(u.speakerBelieves === false || /^false$/i.test(String(u.speakerBelieves ?? "")) ? { empty: true } : {}), ...(isThreat(u, text) ? { threat: true } : {}) };
  const before = stillToCome(character).find(x => sameDeal(x, e)); if (before) { takeTerms(before, e, ctx.day); return { note: `new terms: ${before.text} (${before.due})`, entry: before }; }   // CCODE-821
  list.push(e);
  return { note: `to come, ${due}: ${text}`, entry: e };
}
const cap = s => s.replace(/^[a-z]/, l => l.toUpperCase()), byWhom = e => arr(e.seen?.by).join(" and ") || "a craft", lastly = e => arr(e.seen?.by).at(-1) || "the craft";
const fixedSaid = e => `${e.id} is fixed: ${lastly(e)} followed it to its end, and it comes as it was seen. ${e.empty ? "The word given is not kept" : "It isn't stopped or moved"}, whatever anybody does.`;
const CAME = { kept: "kept", came: "kept", happened: "kept", true: "kept", broken: "broken", missed: "broken", false: "broken", stopped: "stopped", averted: "stopped", cancelled: "stopped", released: "stopped" };
/** It came, or it didn't, or it was moved to another hour. Changes the character; returns a note, or `{refused}` for the GM's next turn. */
export function settleComing(character, u, ctx = {}) {
  const op = String(u.op || "").toLowerCase(), e = comingNamed(character, u), how = say(u.how, 220);
  if (!e) return { refused: `"${op}" did not say which thing to come${u.id ? `: there is no ${say(u.id, 20)}` : ""}. Give its id from WHAT IS STILL TO COME.` };
  if (e.came) return { note: `that has come out already: ${e.text}` };
  if (e.untrue && !ctx.ask) return { refused: `${e.id} was never coming: ${lastly(e)} showed it falsely. Send nothing for it. When its hour is past, nothing has come, and the list says so by itself.` };
  if (ctx.ask) { if (op !== "resolve") return { note: "what is to come is settled in play, not here" }; character.toCome = character.toCome.filter(x => x !== e); return { note: "taken off what is to come" }; }
  if (op === "change" || (u.due && op !== "came" && op !== "resolve")) {
    if (e.fixed) return { refused: fixedSaid(e) };
    const due = say(u.due || "", 120), now = say(u.now || "", 300); if (!due && !now) return { refused: `"change" on ${e.id} needs "due", the new time, or "now", what is to come instead.` };
    if (!how) return { refused: `"change" on ${e.id} needs "how": what was done, or agreed, that moved it.` };
    e.moved = [...arr(e.moved), { day: ctx.day ?? null, from: e.due, how }].slice(-4);
    if (now) e.text = now;
    if (due) { e.due = due; for (const k of ["from", "till", "by", "d", "part"]) delete e[k]; Object.assign(e, whenIs(due, ctx.now) || {}); }
    delete e.nag; delete e.shows; delete e.looks; delete e.sprung; return { note: `moved: ${e.text} (${e.due})` };
  }
  const came = op === "resolve" ? "stopped" : CAME[plain(u.kept ?? "kept")] || "kept";
  if (e.fixed && came !== (e.empty ? "broken" : "kept")) return { refused: fixedSaid(e) };
  if (!how && came !== "kept") return { refused: `${e.id} can't be ${came} without "how": who or what saw to that.` };
  Object.assign(e, { came, on: { day: ctx.day ?? null, ...(how ? { how } : {}) } }); delete e.nag; delete e.shows; delete e.looks;
  const seen = sawIt(character, u, ctx.present || []); if (seen) e.on.saw = seen;
  if (e.hidden && (u.hidden === false || (came !== "stopped" && u.seenBy === undefined))) delete e.hidden;   // it has landed in front of everybody
  return { note: `${came}: ${e.text}` };
}
/** Once the hour has moved on at the end of a turn: counts the turns the GM has been asked about one that went by, and lets it go at last. ⛔ Nobody is said to have broken anything: nobody knows. Changes the character; returns the ones let go. */
export function comingTick(character, now, { day = null } = {}) {
  const gone = [];
  for (const e of stillToCome(character)) {
    if (stateOf(e, now) !== "past") { delete e.nag; continue; }
    // ⛔ CCODE-1105 (Aevi's P94): the character's own plan for a part of the day, promised to nobody, goes quietly once its hour is past, whatever was done. It was asked
    //  about three turns over, and "◷ Now" stood over the tellings that followed.
    if (e.owes?.id === "you" && e.part && !e.to && !e.fixed && !e.shows) { e.came = "gone by"; e.on = { day }; delete e.nag; gone.push(e); continue; }
    if (e.untrue) { e.came = "never"; e.on = { day, how: `what ${lastly(e)} showed was false` }; gone.push(e); continue; }   // CCODE-813
    e.nag = (Number(e.nag) || 0) + 1;
    if (e.nag > COMING.nags) { const s = e.fixed ? null : e.shows; e.came = e.fixed ? (e.empty ? "broken" : "kept") : s ? "broken" : "gone by"; e.on = { day: s ? Math.max(s.of ?? 0, e.d ?? day ?? 0) : day, ...(e.fixed ? { how: `as ${lastly(e)} showed it` } : s ? { how: s.how, read: s.words } : {}) }; delete e.nag; delete e.shows; gone.push(e); }   // CCODE-823: the GM was told what the record shows, and said nothing else
  }
  return gone;
}

// ── WHO IS TOLD ──
const RANK = { past: 0, due: 1, soon: 2, waits: 3, later: 4 };
const nearest = (list, now) => [...list].sort((a, b) => RANK[stateOf(a, now)] - RANK[stateOf(b, now)] || (a.by ? a.till : a.from ?? 0) - (b.by ? b.till : b.from ?? 0));
const named = (character, p) => (p?.id === "you" ? character?.name || "the character" : character?.npcRegistry?.[p?.id]?.name || p?.name || null);
const whose = (character, e) => [e.said && `${named(character, e.said)} says so`, e.owes && `owed by ${named(character, e.owes)}`, e.to && `to ${named(character, e.to)}`, e.at && `at ${e.at}`].filter(Boolean).join(", ");

/** CCODE-813: what a craft has shown the character of it, in so many words for the GM. */
const seenSaid = (character, e) => { const s = e.seen, parts = [s.what && e.hidden !== true && "what it is", s.when ? "its hour" : s.near && "how far off it is, roughly", s.where && "where", s.holds === true ? "that it holds" : s.holds === false && "that it won't hold"].filter(Boolean); return parts.length && !e.untrue ? ` (${byWhom(e)} ${arr(s.by).length > 1 ? "have" : "has"} shown ${character?.name || "the character"} ${parts.join(", ")})` : ""; };
/** ⛔ WHAT IS STILL TO COME, for the GM: what has gone by unsettled first, then what is due, then the nearest. Null when nothing is. `secrets: false` is for Ask GM, where the player is the one listening. Pure. */
export function comingForGM(character, now, { secrets = true } = {}) {
  const ok = e => secrets || !e.hidden, open = nearest(stillToCome(character).filter(ok), now), shown = open.slice(0, COMING.told), day = Math.floor(now / 24), lately = arr(character?.toCome).filter(e => ok(e) && e.came && e.came !== "gone by" && e.on?.day != null && day - e.on.day <= COMING.lately).slice(-3);
  if (!shown.length && !lately.length) return null;
  const mark = { past: "⛔ GONE BY", due: "⛔ DUE", soon: "SOON", later: "LATER", waits: "WAITS" };
  const line = e => { const s = stateOf(e, now), w = whose(character, e); return `- ${e.id} · ${mark[s]}${s === "waits" ? ` (${bare(e.due)})` : ` (${sayWhen(e, now)})`}: ${bare(e.text)}${w ? ` [${w}]` : ""}${e.sprung && s === "due" ? ` (it waited on this, and it has come: ${bare(e.sprung.how)})` : ""}${e.shows && s === "past" ? ` (⛔ the record shows it wasn't kept: ${bare(e.shows.how)})` : ""}${e.hidden ? ` (GM only: ${character?.name || "the character"} doesn't know)` : ""}${e.empty && secrets ? " (GM only: whoever said it doesn't mean to)" : ""}${e.fixed ? " (FIXED: it comes as it was seen, whatever anybody does)" : ""}${e.untrue && secrets ? ` (GM only: ⛔ NOTHING IS COMING. ${cap(lastly(e))} showed this falsely, and ${character?.name || "the character"} believes it)` : ""}${e.seen && secrets ? seenSaid(character, e) : ""}`; };
  const past = shown.some(e => stateOf(e, now) === "past" && !e.untrue), due = shown.some(e => stateOf(e, now) === "due");
  return [...shown.map(line), open.length > shown.length ? `- (…and ${open.length - shown.length} more, further off)` : null,
    ...lately.map(e => `- ${e.came === "stopped" ? "CAME TO NOTHING" : e.came === "never" ? "NEVER CAME" : e.came.toUpperCase()} on day ${e.on.day}: ${bare(e.text)}${e.on.how ? `. ${bare(e.on.how)}` : ""}`),
    past && secrets ? "GONE BY: its hour has passed and nobody has said what became of it. Decide that now, from who they are and where everybody was (where the record shows it, that is how it came out), and send \"came\" with its id: kept, broken or stopped, and how. If the character wasn't there to see it, they find out later, and not from you in this telling." : null,
    due && secrets ? "DUE: it is happening, or plainly not happening, while this beat goes on. If the character is where it falls, it comes into the telling." : null].filter(Boolean).join("\n");
}
/** What this person knows is coming, as they would say it to themselves; and what was promised them lately and never came. ⛔ Never the hidden part of it, unless it is their own doing. Pure. */
export function comingFor(character, person, now) {
  const id = person?.id, you = character?.name || "the traveler", mine = e => (e.owes || e.said)?.id === id, know = e => arr(e.saw).includes(id);
  const ahead = nearest(stillToCome(character).filter(know), now).slice(0, COMING.mind).map(e => `${mine(e) ? "You said you would: " : e.owes?.id === "you" && e.to?.id === id ? `${you} promised you: ` : ""}${bare(e.text)} (${stateOf(e, now) === "past" ? `that was for ${sayWhen(e, now)}` : sayWhen(e, now)})${mine(e) && e.empty ? ". You don't mean to" : ""}`);
  const let_down = arr(character?.toCome).filter(e => e.came === "broken" && e.owes?.id !== id && e.to?.id === id).slice(-2).map(e => `${named(character, e.owes) || "Somebody"} promised you, and didn't keep it: ${bare(e.text)}${arr(e.on?.saw).includes(id) && e.on.how ? `. ${bare(e.on.how)}` : ""}`);
  return [...ahead, ...let_down];
}
/** How many promises between the character and this person were kept and broken, each way. Null when none has come out. Pure. */
export function wordKept(character, id) {
  const out = { you: { kept: 0, broken: 0 }, them: { kept: 0, broken: 0 } };
  for (const e of arr(character?.toCome)) { const side = e.owes?.id === "you" && e.to?.id === id ? "you" : e.owes?.id === id ? "them" : null; if (side && !e.hidden && (e.came === "kept" || e.came === "broken")) out[side][e.came]++; }
  return out.you.kept + out.you.broken + out.them.kept + out.them.broken ? out : null;
}
/** How far off it is, roughly. Pure. */
export const farOff = (e, now) => { if (e.from == null) return "no telling when"; const h = (e.by ? e.till : e.from) - now; return h <= 4 ? "very near" : h < 24 ? "some hours off" : h < 24 * 7 ? "some days off" : "a long way off"; };
/** The player's own page of it: what they know is coming, the nearest first, and how the last ones came out. Pure. */
export function comingShown(character, now) {
  const row = e => ({ id: e.id, text: e.text, with: [e.owes?.id, e.to?.id].filter(x => x && x !== "you"), ...(e.d != null ? { d: e.d } : {}), when: sayWhen(e, now), state: stateOf(e, now), from: e.owes && e.owes.id !== "you" ? named(character, e.owes) : null, said: e.said ? named(character, e.said) : null, yours: e.owes?.id === "you", to: e.to && e.to.id !== "you" ? named(character, e.to) : null, at: e.at || null, day: e.day, ...(arr(e.seen?.by).length ? { by: byWhom(e) } : {}), ...(e.seen && e.seen.holds !== undefined ? { holds: e.seen.holds } : {}), ...(e.fixed ? { fixed: true } : {}) });
  // ⛔ CCODE-813: of one they don't know of, what the craft showed and not a word more: "Something, in eleven days, at the mill"
  const glimpse = e => ({ id: e.id, text: "Something is coming", with: [], ...(e.seen.when && e.d != null ? { d: e.d } : {}), when: e.seen.when ? sayWhen(e, now) : e.seen.near ? farOff(e, now) : "no telling when", state: e.seen.when ? stateOf(e, now) : "glimpsed", from: null, said: null, yours: false, to: null, at: e.seen.where ? e.at || null : null, day: e.day, by: byWhom(e), ...(e.seen.holds !== undefined ? { holds: e.seen.holds } : {}) });
  const open = nearest(stillToCome(character).filter(e => !e.hidden || e.seen), now);
  return { open: [...open.filter(e => !e.hidden || e.seen.when), ...open.filter(e => e.hidden && !e.seen.when)].map(e => (e.hidden ? glimpse(e) : row(e))), done: arr(character?.toCome).filter(e => e.came && !e.hidden).reverse().map(e => ({ ...row(e), came: e.came, on: e.on?.day ?? null, how: e.on?.how || null })) };
}
const ODD = { has: "have", is: "are", was: "were", does: "do", goes: "go", hasn: "haven", isn: "aren", wasn: "weren", doesn: "don" };
const yourVerb = v => ODD[v] || (/(?:ch|sh|ss|x|z|o)es$/.test(v) ? v.slice(0, -2) : /[^aeiou]ies$/.test(v) ? `${v.slice(0, -3)}y` : /[^su]s$/.test(v) && !/^(?:always|perhaps|besides|sometimes|yes|its|his|hers|ours|as)$/.test(v) ? v.slice(0, -1) : v);
/** How the player has said they are spoken of: on their sheet, or in their own words for themselves ("a lean woman in her thirties"). "" when they haven't said. */
const spokenOf = c => plain(c?.pronouns).split(" ")[0] || { she: "she", her: "she", he: "he", his: "he", him: "he", they: "they", their: "they" }[(/\b(she|her|he|his|him|they|their)\b/i.exec(c?.form || "")?.[1] || "").toLowerCase()] || "";
const THEIRS = { she: "she|her|hers|herself", he: "he|him|his|himself", they: "they|them|their|theirs|themselves|themself" };
/** ⛔ CCODE-830: THE RECORD, SAID TO THE ONE IT IS ABOUT. It is written of them ("Maren promised Carol she would return"), since a mind and a table read it too; on the player's own list it is "You promised Carol you would return".
 *  ⛔ Only when it can be turned whole: where a "she" is left that might be them or might be somebody else, the line stays as the record has it. Half turned, it would say something that isn't so. Pure. */
export function saidToYou(text, character) {
  const was = String(text || ""), full = String(character?.name || "").trim(), first = full.split(/\s+/)[0] || "";
  if (first.length < 3 || !was.includes(first)) return was;
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), me = full === first ? esc(first) : `(?:${esc(full)}|${esc(first)})`, mine = THEIRS[spokenOf(character)] || Object.values(THEIRS).join("|");
  if (new RegExp(`(?<!\\p{L})${me} (?!I\\b${full === first ? "" : `|${esc(full.slice(first.length).trim())}`})\\p{Lu}`, "u").test(was)) return was;   // "Maren Coldwater" in Maren Tollaway's list is somebody else
  const open = "(^|[.!?;:,]\\s+|\\b(?:and|but|that|when|if|because|until|before|after|so|while|once|though|unless|what|where)\\s+)";
  let t = was.replace(new RegExp(`(?<!\\p{L})${me}(?:'s|’s)(?!\\p{L})`, "gu"), "your")
    .replace(new RegExp(`${open}${me}(\\s+(?:always|never|still|also|now|then|only|already|both|\\p{Ll}+ly))?\\s+(\\p{Ll}+)`, "gu"), (_, a, how = "", v) => `${a}you${how || ""} ${yourVerb(v)}`)
    .replace(new RegExp(`(?<!\\p{L})${me}(?!\\p{L})`, "gu"), "you");
  // "You promised Carol Lyall (that) she would": whoever gives their word, gives it of themselves
  t = t.replace(/\b(you (?:have )?(?:promised|told|assured|swore to|agreed with|pledged to|vowed to)(?: (?:the |a )?(?:\p{Lu}[\p{L}’'-]*|\p{Ll}+)){1,4}?(?: that)?) (?:she|he|they) (would|will|had|has|have|was|were|is|are|could|can)\b/iu, (_, a, v) => `${a} you ${yourVerb(v)}`);
  if (new RegExp(`(?<!\\p{L})(?:${mine})(?!\\p{L})`, "iu").test(t)) return was;
  return t.replace(/(^|[.!?]\s+)(you)/g, (_, a) => `${a}You`);
}
/** ⛔ AEVI P132 (F335): "Maren will return to the sill at first light tomorrow… then go after Ysenkar… That was kept" went to the storyteller, and a choice came back "you mean
 *  to go after Ysenkar at first light", four days after she was found. A thing that came out is told as what was meant then: its future half ("then…") left off, "will" as "would". Pure. */
export const asItWas = text => bare(String(text || "").replace(/\s*(?:[,;:]|\.{3}|…|—|-)?\s*(?:and\s+)?(?:then|after that|afterwards|and later|before going)\b[\s\S]*$/i, "")
  .replace(/\bwill\b/gi, "would").replace(/\bshall\b/gi, "would").replace(/(\p{L})['’]ll\b/gu, "$1 would").replace(/\btomorrow\b/gi, "the next day").replace(/\btonight\b/gi, "that night"));
/** What the Canon keeper may hand over of it (truth.js): how the older ones came out, with the day. Pure. */
export const comingTruths = character => arr(character?.toCome).filter(e => e.came && e.came !== "gone by").map(e => ({ day: e.on?.day ?? e.day ?? null, at: e.at || null, about: [named(character, e.owes), named(character, e.to)].filter(Boolean), secret: !!e.hidden, text: e.came === "never" ? `It never came: ${asItWas(e.text)}. What ${lastly(e)} showed was false.` : `${asItWas(e.text)}. That was ${e.came === "stopped" ? "stopped" : e.came}${e.on?.day != null ? `, day ${e.on.day}` : ""}${e.on?.how ? `: ${bare(e.on.how)}` : ""}.` }));

/** ⛔ THE GM FORGETS THE FIELD. A line put on record as a fact that binds somebody to an hour ("has sworn to be at the gate by nightfall") is a fact, and something to come. Both halves have to be there: somebody bound by their own word or an
 *  order, and an hour that can be read. Returns the words of the hour, or null. Pure. */
const BOUND = /\b(?:promis(?:ed|es)|pledged|sw(?:ore|orn)|vow(?:ed|s)|agreed to|committed to|undert(?:ook|aken)|will (?!not\b|be so\b)|shall\b|is (?:due|to be|to come|expected|summoned|sent for)|are (?:due|to be|to come|to meet|expected)|summon(?:ed|ing)|challenge|arranged|expects?)\b/i;
const HOUR = /\b(?:(?:by|before|at|until|after|from|on) )?(?:the )?(?:first light|dawn|daybreak|morning|noon|midday|afternoon|dusk|sundown|sunset|evening|nightfall|midnight)(?: (?:tomorrow|today|on day \d+))\b|\b(?:(?:by|before|at|after) )?(?:first light|dawn|daybreak|sundown|sunset|nightfall|midnight|noon|midday)\b|\b(?:by|before) (?:the )?(?:morning|evening|tonight|tomorrow(?: (?:morning|night|evening))?)\b|\btomorrow(?: (?:at|by) (?:first light|dawn|noon|midday|dusk|sundown|nightfall)| morning| night| evening| afternoon)?\b|\b(?:in|within) (?:\d+|a|an|one|two|three|four|five|six|seven|ten|a few|a couple of) (?:hours?|days?|nights?|weeks?)\b/i;
export function hourWithin(text, now) {
  for (const t of String(text || "").split(/(?<=[.!?;])\s+|\s+—\s+/)) {   // both in one sentence: "completed at dawn… it will clear on its own schedule" is nothing to come
    const m = HOUR.exec(t); if (m && BOUND.test(t) && !/\b(?:every|each|any|always|last|used to|since|ago)\b/i.test(t) && whenIs(m[0], now)) return m[0].trim();
  }
  return null;
}
