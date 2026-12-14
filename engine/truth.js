// truth.js — CCODE-798 · THE CANON KEEPER (Aevi's `po/SPEC_aevi_agent_architecture.md` §12). Erik, 2026-12-13: "I'm ok with the gm generating but the Canon keeper needs to list the appropriate
// truths that are relevant. That package comes back like the others and gets synthesized."
// So the GM goes on writing what happens. The keeper holds what is ALREADY so, all of it, and before a turn is told it hands over the few things that bear on this moment.
//
// ⛔ WHY IT IS NEEDED. The save forgets nothing and the GM is told a slice of it: the newest forty facts, the last sixteen lines of the story, the last few things about each person, and the notes of the
// place they are standing in. Measured 2026-12-13: 39 of Vell's 79 facts that are so had stopped reaching the GM, and 26 of Silas's 66. A truth the GM isn't told is one it can contradict.
// ⛔ THE KEEPER POINTS, IT NEVER WRITES. It is shown a numbered list and answers with numbers. What reaches the GM is the record's own words, so it cannot make anything up.
// ⛔ NO ANSWER IS NOT NO LIST. Code reads the whole record first and makes the short list; when nobody was asked, or the call failed or was slow, code's own pick goes instead, and that one costs nothing.
// Nothing here is saved: the record is read off what the save already keeps, every time.

import { callClaude, parseLooseJSON } from "./claude.js";
import { smartClamp } from "./namematch.js";
import { basisOf, speakerName, claimsTold } from "./claims.js";
import { factsTold } from "./facts.js";
import { comingTruths } from "./tocome.js";

/** How much of each list the GM is sent every turn by the blocks that own them, here so the keeper knows what they leave out: lines of the story, and facts and moments of a person who is here / elsewhere. */
export const TOLD = { story: 16, facts: { here: 6, away: 3 }, moments: { here: 4, away: 2 } };
/** `list`: how many the keeper reads. `most`: how many it may hand over. `free`: how many code hands over by itself. `few`: with no more than this, there is nothing to choose between. `over`: how many it may say have ended, at once. `wait`: never longer. */
export const KEEPER = { list: 48, most: 10, free: 6, few: 8, over: 2, wait: 8000, chars: 320 };

const plain = s => String(s || "").toLowerCase().replace(/[’']s\b/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const COMMON = new Set("that this with from have been were they them their there then than what when where which while would could should about into onto only over under after before back down still like said says told tell tells your yours will does done doing know knows knew make made take took come came goes went going look looks looked more most some such very just also each other another because through between against being here want wants asked asks give gave gives having upon himself herself themselves itself something anything nothing somebody anybody nobody".split(" "));
/** A word down to what it shares with its own plural and past, so "lashings" finds "lashing". */
const stem = w => { let s = w; for (const end of ["ings", "ing", "ers", "ies", "ed", "es", "s"]) if (s.length - end.length >= 4 && s.endsWith(end)) { s = s.slice(0, -end.length); break; } return s.slice(0, 9); };
export const stems = (s, not = null) => [...new Set(plain(s).split(" ").filter(w => w.length >= 4 && !COMMON.has(w)).map(stem))].filter(w => !not?.has(w));
const same = (a, b) => { const x = plain(a), y = plain(b); return !!x && !!y && (x === y || x.startsWith(`${y} `) || y.startsWith(`${x} `) || x.endsWith(` ${y}`) || y.endsWith(` ${x}`)); };

// ── THE RECORD ──
/** "[d6] Studied the print." → its day, and the line without it. */
const dated = s => { const m = /^\s*\[d(\d+)\]\s*/.exec(String(s)); return { day: m ? Number(m[1]) : null, text: String(s).slice(m ? m[0].length : 0).trim() }; };

/** EVERYTHING THAT IS SO, out of one save: what was shown, what was and isn't any more, what somebody said and whether it holds, what is known of each person and what passed with them, what was found at
 *  each place, and the story's own lines. `tense` is `is` or `was`. `secret`: the GM's alone. `told`: another block says it this turn already. Pure: nothing is kept, and nothing is changed. */
export function truthsOf(character, { here = [], locationId = null, placeName = id => id } = {}) {
  const you = character?.name || "the character", out = [], add = (t) => { if (t.text) out.push({ tense: "is", day: null, at: null, about: [], told: false, secret: false, pinned: false, ...t, text: smartClamp(t.text, KEEPER.chars) }); };
  const facts = character?.establishedFacts || [], sent = factsTold(character), claims = claimsTold(character), nameIs = id => character?.npcRegistry?.[id]?.name || null;
  for (const f of facts) {
    const base = { day: f.day ?? null, at: f.at || null, about: [nameIs(f.subjectId), f.by, f.to].filter(Boolean), from: "fact" }, kind = basisOf(f);
    if (kind === "shown") add({ ...base, text: f.over && f.over.came !== "gone by" ? `${String(f.text).replace(/[.\s]+$/, "")}. ${f.over.came === "kept" ? "That was done" : "That was never done"}${f.over.how ? `: ${f.over.how}` : "."}` : f.text, pinned: !!f.pinned, told: f.ended ? sent.past.includes(f) || !!f.ended.now : sent.now.includes(f), ...(f.ended ? { tense: "was", until: f.ended.day ?? null, how: f.ended.how || null } : {}) });
    else if (kind === "held") { if (f.status === "open") add({ ...base, from: "held", told: true, text: `${you} has it believed that "${f.text}" It isn't so.` }); }
    else if (f.saidBy !== "you") {
      const who = speakerName(character, f), word = `${who} said: "${f.text}"`, b = { ...base, from: "word", about: [who, ...base.about], told: claims.includes(f) };
      if (f.status === "refuted") add({ ...b, text: `${word} It wasn't so${f.how ? `: ${f.how}` : "."}` });
      else if (f.status === "exposed") add({ ...b, text: `${word} That was seen through${f.how ? `: ${f.how}` : "."}` });
      else if (f.truth === "true" || f.truth === "false") add({ ...b, secret: true, text: `${word} ${f.truth === "true" ? "It is so, and no beat has shown it." : f.speakerBelieves === false ? "It isn't so, and they know it." : "It isn't so, and they don't know that."}` });
      else add({ ...b, open: true, text: `${word} Nobody has shown whether it is so.` });
    }
  }
  for (const t of comingTruths(character)) add({ ...t, from: "promise" });   // CCODE-811: what was promised or arranged, and how it came out
  for (const p of Object.values(character?.npcRegistry || {})) {
    if (!p?.name) continue;
    const near = here.some(n => same(n, p.name)) ? "here" : "away", tail = (xs, n) => (xs || []).map((x, i, all) => ({ ...dated(x), told: i >= all.length - n }));
    for (const x of p.readIn || []) if (!x.shape) add({ from: "read", day: x.day ?? null, about: [p.name], told: true, text: `${you} read in ${p.name}, by ${x.by}, what they ${{ wants: "want", feels: "felt", refuses: "won't have", hides: "keep back" }[x.of] || x.of}: ${x.text}` });   // CCODE-817
    for (const x of tail(p.knownFacts, TOLD.facts[near])) add({ ...x, from: "person", about: [p.name], text: `About ${p.name}: ${x.text}` });
    for (const x of tail(p.history, TOLD.moments[near])) add({ ...x, from: "moment", about: [p.name], text: `${p.name}: ${x.text}` });
  }
  for (const [id, p] of Object.entries(character?.placeMemory || {})) for (const n of p?.notes || []) { const x = dated(n); add({ ...x, from: "place", at: placeName(id) || id, told: id === locationId }); }
  (character?.chronicle || []).forEach((line, i, all) => add({ from: "story", text: typeof line === "string" ? line : line?.text || line?.summary || "", told: i >= all.length - TOLD.story }));
  return out;
}

// ── THE SHORT LIST ──
/** What this moment is about, as words with a weight: what the player says or does most of all, then who it is done to, the open ends, the things here, and the last telling least. The character's own name is in
 *  everything, so it says nothing. */
function bearings(character, { words = "", target = "", here = [], threads = [], objects = [], place = "", last = "" } = {}) {
  const me = new Set(stems(character?.name || "")), w = new Map(), put = (s, n) => { for (const k of stems(s, me)) w.set(k, Math.max(w.get(k) || 0, n)); };
  put(last, 0.6); put(place, 0.8); put(objects.join(" . "), 1.2); put(here.join(" . "), 1.5); put(threads.map(t => (typeof t === "string" ? t : t?.text || t?.what || "")).join(" . "), 1.8); put(target, 4); put(words, 4);
  return { w, strong: new Set(stems(`${words} ${target}`, me)) };
}
/** Two lines that say one thing: the same find is a fact, a note of the place and a line in somebody's history. ⛔ The names in them don't count, and nearly every other word has to agree: "Vell paid Hessa her
 *  afternoon's coin, aloud" and "Vell told Hessa, aloud, that her afternoon's coin is owed" share six words of eight, and dropping one for the other hides exactly what the keeper is there to see. */
const twice = (a, b, names) => { const own = k => k.filter(x => !names.has(x)), x = own(a), y = own(b), [s, l] = x.length < y.length ? [x, y] : [y, x]; if (s.length < 4) return false; const set = new Set(l); return s.filter(k => set.has(k)).length / s.length >= 0.85; };

/** The whole record, the ones nearest this moment first, each said once. `score` is for comparing them with each other and with nothing else. Pure. */
export function rankTruths(character, moment = {}) {
  const all = truthsOf(character, moment).map(t => ({ ...t, k: stems(t.text) })), { w, strong } = bearings(character, moment), df = new Map();
  for (const t of all) for (const k of t.k) df.set(k, (df.get(k) || 0) + 1);
  const rare = k => Math.log(1 + all.length / (df.get(k) || 1));
  all.forEach((t, i) => {
    const hits = t.k.filter(k => w.has(k));
    t.hits = hits.filter(k => strong.has(k)).length;
    t.score = hits.reduce((n, k) => n + w.get(k) * rare(k), 0) / Math.sqrt(6 + t.k.length) + (t.pinned ? 0.5 : 0) + (i / Math.max(1, all.length)) * 0.2;
  });
  const out = [], names = new Set(stems([character?.name, ...Object.values(character?.npcRegistry || {}).map(p => p?.name)].filter(Boolean).join(" ")));
  for (const t of [...all].sort((a, b) => b.score - a.score)) {
    const said = out.find(o => twice(o.k, t.k, names));
    if (!said) out.push(t); else if (t.told) said.told = true;   // told once under another heading is told
  }
  return out;
}
/** What the keeper is shown: the nearest, in the order things happened, so a truth and what ended it are read one after the other. Pure. */
export const shortList = (character, moment = {}) => rankTruths(character, moment).slice(0, KEEPER.list).sort((a, b) => (a.day ?? -1) - (b.day ?? -1));
/** Code's own pick, for when nobody was asked or no answer came: the nearest few that the player's own words reach. ⛔ It only matches words ("the name he's been CARRYING, and WAIT" once found a man who WAITS
 *  with a seal he won't CARRY), so it goes out when the keeper can't, and never in its place. Pure. */
export function pickTruths(character, moment = {}) {
  const near = rankTruths(character, moment), top = near[0]?.score || 0, need = near.some(t => t.hits >= 2) ? 2 : 1;
  return near.filter(t => t.hits >= need && t.score >= top * 0.45).slice(0, KEEPER.free);
}

// ── THE KEEPER ──
const stamp = t => [t.tense === "was" ? `WAS so${t.day != null ? ` from day ${t.day}` : ""}${t.until != null ? ` to day ${t.until}` : ""}, and isn't now${t.how ? `: ${t.how}` : ""}` : t.day != null && `day ${t.day}`, t.at && `at ${t.at}`].filter(Boolean).join("; ");
const line = t => `${t.text}${stamp(t) ? ` (${stamp(t)})` : ""}`;
const WENT = { crit_success: "It works, better than anybody could expect.", success: "It works.", partial: "It half works.", failure: "It doesn't work.", crit_failure: "It goes badly wrong." };

/** The question. Pure. */
export function keeperAsk(character, moment, list) {
  const you = character?.name || "the character", has = (label, v) => (v ? `${label}: ${v}` : null);
  const system = `You keep the record of what is so in a story. Somebody else tells the story. You add nothing to the record and you change nothing in it: you choose what the teller needs to have in front of them for the next moment.
You are given that moment, and a numbered list of things that are so. Answer with the numbers of the ones that bear on it.
- Choose what the telling could get wrong, or ought to use: who did a thing and how, what was found, promised, hidden, broken or given away, what somebody here knows or has done before, what this thing or this place has already been shown to be.
- A shared word is not enough. Ask of each: if the teller had forgotten this, could the next moment go against it, or miss what makes it matter?
- The one that matters most comes first. ${KEEPER.most} at the most. Three that matter are better than ten. If none do, answer with an empty list.
- "over": pairs, [old, new], where the old line is still written as so and a newer line on this list shows plainly that it has ended, been settled or been undone (a debt, and the day it was paid). Only when you are sure. Most of the time there are none.
Reply with one JSON object and nothing else: {"bears": [12, 3], "over": []}`;
  const user = [`THE MOMENT. ${you}: ${smartClamp(moment.words || "waits.", 700)}`, has("How that goes", WENT[moment.degree]), has("Where", moment.place), has("Who is here", (moment.here || []).join(", ")),
    has("What is still open", (moment.threads || []).map(t => (typeof t === "string" ? t : t?.text || t?.what || "")).filter(Boolean).slice(0, 6).join(" / ")), has("What was just told", smartClamp(moment.last || "", 900)),
    `\nWHAT IS SO:\n${list.map((t, i) => `${i + 1}. ${line(t)}`).join("\n")}`].filter(Boolean).join("\n");
  return { system, user };
}
/** Its answer: only numbers that were on the list, each once. `over` is the facts it says have ended, each with the line that shows it: never one older than itself, and never two in a circle. Null when there is
 *  no answer in it, which is not the same as "none of them". Pure. */
export function readKeeper(raw, list) {
  let o = raw; if (typeof raw === "string") { try { o = parseLooseJSON(raw); } catch { return null; } }
  if (!Array.isArray(o?.bears)) return null;
  const on = n => Number.isInteger(n) && n >= 1 && n <= list.length, over = [];
  for (const p of Array.isArray(o.over) ? o.over : []) {
    const [a, b] = (Array.isArray(p) ? p : []).map(Number), old = on(a) && list[a - 1], by = on(b) && list[b - 1];
    if (old && by && a !== b && old.from === "fact" && old.tense === "is" && !old.pinned && by.tense === "is" && !by.secret && (by.day ?? Infinity) >= (old.day ?? 0) && !over.some(x => x.old === old || x.old === by)) over.push({ old, by });
  }
  return { truths: [...new Set(o.bears.map(Number))].filter(on).filter(n => !over.some(x => x.old === list[n - 1])).slice(0, KEEPER.most).map(n => list[n - 1]), over: over.slice(0, KEEPER.over) };
}
/** Ask it. Never throws and never holds a turn longer than `wait`. `truths` always comes back: the keeper's choice, or code's own pick with `error` saying why. */
export async function askKeeper(character, moment = {}, { call = callClaude, wait = KEEPER.wait, now = () => Date.now() } = {}) {
  const at = now(), list = shortList(character, moment); let meta = null, timer = null;
  const done = more => ({ asked: true, of: list.length, ms: now() - at, read: meta?.usage ? (meta.usage.input_tokens || 0) + (meta.usage.cache_creation_input_tokens || 0) + (meta.usage.cache_read_input_tokens || 0) : 0, wrote: meta?.usage?.output_tokens || 0, model: meta?.model || null, ...more });
  if (list.length <= KEEPER.few) return { ...done({ truths: pickTruths(character, moment) }), asked: false };
  try {
    const { system, user } = keeperAsk(character, moment, list);
    const raw = await Promise.race([call([{ role: "user", content: user }], { task: "canon-keeper", system, onMeta: m => { meta = m; } }), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`no answer in ${Math.round(wait / 1000)} seconds`)), wait); })]);
    const said = readKeeper(raw, list);
    return said ? done(said) : done({ truths: pickTruths(character, moment), error: "the answer had no list in it" });
  } catch (err) { return done({ truths: pickTruths(character, moment), error: smartClamp(String(err?.message || err), 160) }); } finally { clearTimeout(timer); }
}

/** What the GM is handed. `secrets: false` is Ask GM, where the player is the one listening. Null when there is nothing to say. Pure. */
export function truthsForGM(truths, { secrets = true, over = [] } = {}) {
  const say = (truths || []).filter(t => secrets || !t.secret);
  return [say.length ? `${say.map(t => `- ${line(t)}${t.secret ? " ⛔ YOURS ALONE: never state it. Let people and things behave as it makes them." : ""}`).join("\n")}\n`
    + `Each of these is already so, from before this moment, and nothing you tell goes against one. Use the ones the moment calls for, in your own words, and don't recite them. They are the ground under the beat and not the beat: tell it as fully as you would without them. Somebody who wasn't there, and hasn't been told, doesn't know. One changes only if this very beat changes it, and then it is a factUpdates "change".` : null,
    // the record puts itself right the way it always has, by the GM's own op: the keeper only says where to look
    ...over.map(x => `⚠️ STILL WRITTEN DOWN AS SO, AND IT LOOKS OVER: "${x.old.text}" But: "${x.by.text}"${x.by.day != null ? ` (day ${x.by.day})` : ""} If it has ended, say so in this reply: factUpdates "resolve", with "text" the first line in its own words, and "how". If it hasn't, leave it.`)].filter(Boolean).join("\n") || null;
}

/** The trial's own record, on the save, for the dev report: how often, how long, what it cost, how many it handed over, how many of those the GM would not have been told, and what it said was over. Changes `log` and returns it. */
export function noteKeeper(log, r, at = new Date().toISOString()) {
  const l = log || { since: at, asked: 0, failed: 0, ms: 0, read: 0, wrote: 0, gave: 0, untold: 0, over: 0, last: [] };
  l.asked++; l.ms += r.ms || 0; l.read += r.read || 0; l.wrote += r.wrote || 0; if (r.error) l.failed++;
  l.gave += r.truths.length; l.untold += r.truths.filter(t => !t.told).length; l.over += r.over?.length || 0;
  l.last = [...l.last, { at, ms: r.ms, of: r.of, ...(r.error ? { error: r.error } : {}), gave: r.truths.map(t => ({ text: smartClamp(t.text, 120), ...(t.told ? {} : { untold: true }) })), ...(r.over?.length ? { over: r.over.map(x => [smartClamp(x.old.text, 120), smartClamp(x.by.text, 120)]) } : {}) }].slice(-6);
  return l;
}
