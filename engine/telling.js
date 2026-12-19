// telling.js — CCODE-809 · A TELLING READ BACK BY THE ENGINE, for two things a narrator can't see itself do (Aevi's F202 and F203, live play, 2026-12-13).
//
// ⛔ MONEY TOLD AND NEVER MOVED. The player chose "Hand Aske the half-crystal now, in front of the crew", the telling counted it into his palm, the chronicle says he was paid, and the purse stood at 3 crystal: the GM wrote
// the beat and no `exchangeOps`. (A half IS a thing the purse holds; nothing had asked it to.) So an act that names a sum is put to the GM with the op beside it, and when the act and the telling both say it was paid and
// nothing came to move it, the engine does. Where only the telling says so, the GM is asked about it once, the turn after: a sentence alone never spends anybody's money.
//
// ⛔ THE SAME COMPARISON, TURN AFTER TURN. "The way you would name a fee to a clerk", then "…settle a fee across a registry counter", then "…ask a clerk what he knew of the man at the next desk": six tellings running. The last
// tellings are in front of the GM as the way this story sounds, so one good line becomes a habit. The ones already used are named, with the frame they share.

import { moneyNamed } from "./money.js";

const arr = x => (Array.isArray(x) ? x.filter(Boolean) : []);
const tidy = s => String(s || "").replace(/\s+/g, " ").trim();
/** What is told, with everything anybody SAYS taken out: "I'll give you three crystal" hasn't been given. */
const unspoken = s => tidy(String(s || "").replace(/“[^”]*”|"[^"]*"/g, " … "));
const sentences = s => tidy(s).split(/(?<=[.!?…])\s+/).filter(Boolean);
/** A sentence without its comparisons: "you count it out, the way you would settle a fee" is a thing done, and the "would" is not about it. */
const plainly = s => FRAMES.reduce((t, [, , re]) => t.replace(re, " "), s);

// ── MONEY ──
const GIVES = "hand|give|pay|count|toss|slide|press|drop|put|place|lay|set|slip|flip|pass|tip|leave|spend";
const GIVE_ACT = new RegExp(`(?:^|[,.;:]\\s*|\\b(?:and|then)\\s+)(?:i\\s+)?(?:\\w+ly\\s+)?(?:${GIVES})\\b([^.;!?]*)`, "gi");
const GIVE_TOLD = new RegExp(`\\byou\\b[^.!?…]{0,60}\\b(?:${GIVES})\\b([^.!?…]*)`, "i");
/** …to somebody: a sum counted out on a table in the dark is nobody's pay. */
const TO_THEM = /\b(?:into|in|across to|over to) (?:his|her|their|\p{Lu}[\p{L}-]*['’]s?) (?:\w+ )?(?:hand|hands|palm|purse)\b|\byou (?:pay|give|hand|tip) (?:him|her|them|the [\p{L}-]+|\p{Lu}[\p{L}-]*) /u;
const TAKES = /\b(?:takes|pockets|accepts|palms|closes (?:his|her|their) (?:hand|fingers|fist) (?:on|over|around))\b([^.!?…]*)/i;
const NOT_DONE = /\b(?:don['’]t|do not|won['’]t|would|could|might|offer|promise|if|unless|until|before|almost|instead|owe|later|tomorrow)\b/i;
const MONEY_IT = "(?:it|them|(?:the|your|that) (?:[\\w]+[ -])?(?:coins?|crystals?|money|shards?|marks|sum|fee))";
const SENT_BACK = new RegExp(`\\b(?:push|slide|hand|give|press|hold|wave|shove|toss)(?:s|es)? ${MONEY_IT} (?:straight |right )?(?:back|away|off)\\b|\\b(?:won['’]t|will not|doesn['’]t|does not|refuses to) (?:take|touch|accept|have) (?:${MONEY_IT}|any)\\b`, "i");
const same = (a, b) => !!a && !!b && a.currency === b.currency && Math.abs(a.amount - b.amount) < 0.005;
const GIVES_IT_BACK = new RegExp(`\\b(?:${GIVES}|return)\\b[^.;!?]*\\b(?:back|the (?:one|two|three|four|five|six|seven|eight|nine|ten|money|coins?|fee|pay))\\b`, "i");
/** The sum an act hands over, or null: "Hand Aske the half-crystal now", "pay the ferryman two crystal", "find him, and give him three old coin". Not an offer, a promise or a question. Pure. */
export function sumHandedOver(act) {
  const s = unspoken(act); if (!s || /^\(/.test(s) || /^(?:offer|promise|ask|refuse|threaten|pretend)\b/i.test(s)) return null;
  for (const m of s.matchAll(GIVE_ACT)) { const sum = NOT_DONE.test(m[1].split(/[,;]/)[0]) ? null : moneyNamed(m[1])[0]; if (sum) return { amount: sum.amount, currency: sum.currency }; }
  return null;
}
/** Who it goes to: the first of `people` whose name is in the act. Pure. */
const paidTo = (act, people) => { const s = ` ${tidy(act).toLowerCase()} `; return arr(people).map(p => p?.name || p).find(n => typeof n === "string" && n && new RegExp(`\\b${n.split(/\s+/)[0].toLowerCase().replace(/[^\p{L}\p{N}]/gu, "\\$&")}\\b`, "u").test(s)) || null; };
/** Does the telling say this sum was handed over by the player? Pure. */
function toldPaid(narration, sum) {
  const list = sentences(unspoken(narration)).map(plainly); if (list.some(x => SENT_BACK.test(x))) return null;
  return list.find(x => { const m = (GIVE_TOLD.exec(x) || TAKES.exec(x)); return m && !NOT_DONE.test(x) && moneyNamed(x).some(n => same(n, sum)); }) || null;
}
/** ⛔ WHAT TO DO ABOUT MONEY THE TELLING MOVED. `ops`: the turn's own (any that touch money, and it is the GM's word that stands). `before`: what moved the beat before, so a fee paid when it was agreed isn't paid again when
 *  it is told. `pack`: their things, because "the crystal" may be one of them. `settle`: an op for the purse. `ask`: something to ask the GM about next turn. Null when there is nothing in it. Pure. */
export function moneyTold({ act = "", narration = "", exchangeOps = [], debtOps = [], before = [], people = [], pack = [] } = {}) {
  if (arr(exchangeOps).length || arr(debtOps).length) return null;
  const isThing = sum => arr(pack).some(i => new RegExp(`\\b${sum.currency || "shard"}s?\\b`, "i").test(`${i.name || i} ${i.customName || ""}`)), paid = sum => arr(before).some(r => r.ok !== false && /^(?:pay|buy)$/.test(r.op || "") && same({ amount: Number(r.amount), currency: r.currency || null }, sum));
  const named = sumHandedOver(act), to = named ? paidTo(act, people) : null;
  if (named) {
    if (paid(named) || isThing(named)) return null;
    const line = toldPaid(narration, named), op = { op: "pay", amount: named.amount, ...(named.currency ? { currency: named.currency } : {}), ...(to ? { to } : {}) };
    return line ? { settle: op } : SENT_BACK.test(unspoken(narration)) ? null : { ask: { ...op, words: tidy(act).slice(0, 160) } };   // prose-cap-ok: quoted back to the GM for one turn
  }
  for (const was of sentences(unspoken(narration))) {
    const x = plainly(was);
    if (NOT_DONE.test(x) || SENT_BACK.test(x)) continue;
    const out = GIVE_TOLD.test(x) && TO_THEM.test(x), into = /\b(?:into|in|across to|over to) your (?:hand|hands|palm|purse)\b|\b(?:hands|gives|pays|tosses|passes|slides|counts) (?:it |them )?(?:to |out to )?you\b/i.test(x), sum = out || into ? moneyNamed(x)[0] : null;
    if (!sum || isThing(sum) || paid(sum)) continue;
    if (out && GIVES_IT_BACK.test(unspoken(act)) && !NOT_DONE.test(unspoken(act))) { const p = paidTo(act, people) || paidTo(x, people); return { settle: { op: "pay", amount: sum.amount, ...(sum.currency ? { currency: sum.currency } : {}), ...(p ? { to: p } : {}) } }; }   // ⛔ CCODE-1166 (P162 (b)): "give back the four he's just given me" names no money; the telling does, and both hand it over
    return { ask: { op: into ? "receive" : "pay", amount: sum.amount, ...(sum.currency ? { currency: sum.currency } : {}), words: was.slice(0, 160) } };   // prose-cap-ok: the same
  }
  return null;
}
/** ⛔ CCODE-812 (Aevi's F205) · A TELLING THAT STOPS BEFORE THE MONEY. Maren went down to the shed to pay the bonesetter, and the telling ended as a woman in a stained apron looked up. The GM's own summary has the scrip set down and taken, and its
 *  op paid it: the purse moved for something nobody read. The one before it was Vell's, where Ilse "is already moving" and three crystals arrive. Of the last 129 tellings those were the two, both one short paragraph, both with money, both
 *  ending where somebody was about to speak. ⛑ Only for a telling that short, and only where no sentence of it hands anything over: a long one that says it in its own way is the GM's word, and stands. The op it never told, or null. Pure. */
const SHORT = 700, MONEY = /\b(?:coins?|crystals?|shards?|scrip|marks?|money|purse|fee|price|sum|pay|pays|paid)\b/i, TO_YOU = /\b(?:in|into|across to|over to) your (?:\w+ )?(?:hand|hands|palm|purse|side)\b|\b(?:hands|gives|pays|tosses|passes|slides|counts|pushes) (?:\w+ ){0,4}?(?:to |out to |across to |toward )?you\b|\byou (?:take|pocket|accept|gather|close your (?:hand|fingers))\b/i;
export function stoppedShort({ narration = "", exchangeOps = [] } = {}) {
  const t = String(narration || "").trim(), op = arr(exchangeOps).find(o => /^(?:pay|buy|receive|sell)$/.test(o.op || "") && Number(o.amount) > 0);
  if (!op || !t || t.length > SHORT || /\n\s*\n/.test(t)) return null;
  const out = /^(?:pay|buy)$/.test(op.op), done = sentences(unspoken(t)).map(plainly).some(x => !NOT_DONE.test(x) && MONEY.test(x) && (out ? GIVE_TOLD.test(x) || TAKES.test(x) || /\byou pay\b/i.test(x) : TO_YOU.test(x)));
  return done ? null : op;
}
const opSaid = o => `${/^(?:pay|buy)$/.test(o.op) ? "pays" : "is paid"} ${o.amount} ${o.currency || "shards"}${o.to ? ` to ${o.to}` : ""}`;
/** What is asked for, once: the rest of it. Pure. */
export function askForTheRest(turn, op) {
  const last = sentences(turn?.narration).slice(-1)[0] || "";
  return `Your telling stops too soon. Its last words are “${last.slice(-200)}”, and your own summary and ops say more happened after that: ${turn?.sceneSummary ? `“${turn.sceneSummary}”, and ` : ""}the player ${opSaid(op)}. The player reads only the telling. Write the rest of it now, from the next sentence on: what was said and what was done, up to the moment your choices begin. Same voice, same rules, one to three paragraphs. Repeat none of what is already told, and change nothing in the ops or the choices. Reply with the prose alone: no JSON, no heading.`;   // prose-cap-ok: the model's own last sentence, shown back to it
}
/** The telling with the rest of it put on, or null when what came back isn't a telling. Pure. */
export function withTheRest(narration, more) {
  const was = String(narration || "").trim(), s = String(more || "").trim().replace(/^```\w*\s*|\s*```$/g, "").trim();
  if (s.length < 40 || /^[[{]/.test(s)) return null;
  return s.startsWith(was.slice(0, 60)) ? (s.length > was.length + 40 ? s : null) : `${was}\n\n${s}`;
}

/** What the GM is told about it: the sum in the act before it, and the sum the last telling left hanging. Null when there is neither. Pure. */
export function moneyToldForGM({ act = "", last = null, people = [] } = {}) {
  const sum = sumHandedOver(act), to = sum ? paidTo(act, people) : null, opOf = o => JSON.stringify({ op: o.op || "pay", amount: o.amount, ...(o.currency ? { currency: o.currency } : {}), ...(o.to ? { to: o.to } : {}) }), out = [];
  if (sum) out.push(`THIS ACT HANDS OVER MONEY. If it changes hands in your telling, the same reply carries "exchangeOps": [${opOf({ ...sum, to })}]. Halves and quarters of a crystal, and half coins, are sums like any other.`);
  if (last?.short) out.push(`YOUR LAST TELLING STOPPED BEFORE THE MONEY MOVED, AND THE PURSE HASN'T. The player read as far as “${last.upTo}” and never read this: “${last.words}” Tell it now, before anything else, and send "exchangeOps": [${opOf(last)}] with it.`);
  else if (last?.words && !(sum && same(sum, last))) out.push(`THE LAST BEAT TOLD MONEY CHANGING HANDS AND THE PURSE NEVER MOVED: “${last.words}” If it did change hands, send "exchangeOps": [${opOf(last)}] now and don't tell it a second time. If it didn't, leave it out, and don't write as if it had.`);
  return out.length ? out.join("\n") : null;
}

// ── COMPARISONS ──
/** The frames a comparison comes in, each with how it is named to the GM, and in how many of the last tellings it is a habit. ⚠️ Read back over 779 tellings: "as if" and "like a" are how anybody writes, and only every telling
 *  running is too much of them; "the way you would" is a frame, and the second time it shows. */
const FRAMES = [
  ["the way you would …", 2, /\b(?:the way|(?:just |much |exactly )?as(?: \w+)? as|as) you(?:['’]d| would| might)\b[^.;:!?]*/gi],
  ["the way somebody else does …", 3, /\b(?:the way|as) (?:an?|some|any|most|old|people|men|women|folk)\b(?: \w+){0,3} (?:does|do|would|might|will)\b[^.;:!?]*/gi],
  ["as if …", 4, /\bas (?:if|though)\b[^.;:!?]*/gi],
  ["like a …", 4, /\blike an? [^.;:,!?]*/gi],
];
/** The comparisons in one telling, each with its frame. Pure. */
export function comparisonsIn(text) {
  const s = unspoken(text), out = [];
  for (const [frame, , re] of FRAMES) for (const m of s.matchAll(re)) out.push({ frame, words: tidy(m[0]).replace(/,.*$/, "") });
  return out;
}
/** How many tellings back a frame is remembered. */
export const LOOK_BACK = 4;
/** The frames the last few tellings keep coming back to, and what was said with them. Empty when there are none. Pure. */
export function framesOverused(tellings) {
  const last = arr(tellings).slice(-LOOK_BACK).map(comparisonsIn);
  return FRAMES.map(([frame, habit]) => ({ frame, habit, in: last.filter(l => l.some(c => c.frame === frame)).length, words: last.flat().filter(c => c.frame === frame).map(c => c.words) })).filter(f => f.in >= f.habit);
}
/** The same, as the GM is told it. Null when the telling is free of it. Pure. */
export function framesForGM(tellings) {
  const worn = framesOverused(tellings); if (!worn.length) return null;
  return `${worn.map(f => `"${f.frame}" has been in ${f.in} of the last ${Math.min(LOOK_BACK, arr(tellings).length)} tellings: ${f.words.slice(-4).map(w => `“${w.length > 90 ? `${w.slice(0, 90).replace(/\s+\S*$/, "")}…` : w}”`).join(", ")}.`).join("\n")}\n⛔ Not once in this telling: not ${worn.length > 1 ? "those frames" : "that frame"}, and nothing else out of the same trade or the same room. Most things need no comparison. Say what is done and what is there; if one is truly needed, make it of something that is in this scene.`;   // prose-cap-ok: a quotation in the prompt
}
// ── THE SAME SENTENCE ──
/** ⛔ CCODE-1151 (Erik, playing Splarf: "several turns seemed to repeat larger portions of the previous turn") — WHAT THE LAST TELLINGS HAVE SAID TWICE, WORD FOR WORD. "The fire is a low red bed at your feet", "her thumb moves once against your
 *  knuckles", and a whole line of hers given again the turn after. The rule against it names no words, and a storyteller that repeats itself doesn't know that it does. So the engine reads the last tellings and quotes it. What anybody SAYS is left
 *  out: somebody may have a saying. Longest first. Pure. */
export const SAID_TWICE = { look: 5, words: 6, most: 6 };
export function saidAgain(tellings, { look = SAID_TWICE.look, words = SAID_TWICE.words, most = SAID_TWICE.most } = {}) {
  const lines = arr(tellings).slice(-look).map(t => sentences(unspoken(t)).map(s => s.toLowerCase().match(/[\p{L}\p{N}'’-]+/gu) || [])), seen = new Map();
  lines.forEach((ss, at) => { for (const w of ss) for (let i = 0; i + words <= w.length; i++) { const k = w.slice(i, i + words).join(" "); (seen.get(k) || seen.set(k, new Set()).get(k)).add(at); } });
  const twice = (w, i) => (seen.get(w.slice(i, i + words).join(" "))?.size || 0) >= 2, out = [];
  for (const ss of [...lines].reverse()) for (const w of ss) for (let i = 0; i + words <= w.length; i++) {
    if (!twice(w, i)) continue;
    let j = i + 1; while (j + words <= w.length && twice(w, j)) j++;
    const p = w.slice(i, j + words - 1).join(" "); if (!out.some(q => q.includes(p) || p.includes(q))) out.push(p); i = j + words - 2;
  }
  return out.sort((a, b) => b.length - a.length).slice(0, most);
}
/** The same, as the GM is told it. Null when nothing has been said twice. Pure. */
export function saidAgainForGM(tellings) {
  const l = saidAgain(tellings); if (!l.length) return null;
  return `ALREADY SAID TWICE, word for word, in the last few tellings: ${l.map(p => `“${p.length > 130 ? `${p.slice(0, 130).replace(/\s+\S*$/, "")}…` : p}”`).join(", ")}.\n⛔ Say none of it again, in those words or near them. Where a thing is still as it was, leave it out: the player remembers. Give the space to what is new.`;   // prose-cap-ok: a quotation in the prompt
}
/** ⛔ CCODE-825 (§22) · THE WORDS ONLY THIS GAME HAS, as the GM uses them: which were in a telling, and which of those stood with no plain word to say what they are. `list`: rules/house_words.json. Pure. */
export function houseWordsIn(narration, list) {
  const t = String(narration || "").replace(/\s+/g, " "), said = arr(list).filter(w => w.told && new RegExp(w.find, "i").test(t));
  return { said: said.map(w => w.word), bare: said.filter(w => !new RegExp(w.with, "i").test(t)).map(w => w.word) };
}
/** …counted, for the test report. A word explained a few tellings ago needs no explaining again, so what counts is one that has not been in `before` either. Changes `character`. */
export function noteHouseWords(character, before, narration, list) {
  if (!narration || !arr(list).length) return null;
  const now = houseWordsIn(narration, list), lately = new Set(arr(before).flatMap(b => houseWordsIn(b, list).said)), log = character._wordsTold || { tellings: 0, said: 0, bare: 0, words: {} }, bare = now.bare.filter(w => !lately.has(w)), words = { ...log.words };
  for (const w of bare) words[w] = (words[w] || 0) + 1;
  return character._wordsTold = { tellings: log.tellings + 1, said: log.said + now.said.length, bare: log.bare + bare.length, words };
}
/** Whether a telling did it again, for the test report: how many were told with the warning in front of them, and how many had the frame anyway. Changes `character`. */
export function noteFrames(character, before, narration) {
  const worn = new Set(framesOverused(before).map(f => f.frame)); if (!worn.size || !narration) return null;
  const again = comparisonsIn(narration).filter(c => worn.has(c.frame)), log = character._framesTold || { warned: 0, again: 0, last: [] };
  return character._framesTold = { warned: log.warned + 1, again: log.again + (again.length ? 1 : 0), last: [...log.last, ...again.map(c => c.words.slice(0, 120))].slice(-6) };   // prose-cap-ok: a log
}
