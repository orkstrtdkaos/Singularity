/* Singularity — engine/ends.js
 *
 * CCODE-823 (SPEC_aevi_agent_architecture §19): WHAT WAS TO COME COMES OUT AS THE RECORD SHOWS IT.
 * "When that clock runs out, it needs to be assessed: either she was there or she wasn't. Once it's assessed, it becomes a fact." (Erik, 2026-12-14)
 *
 * A promise whose hour had gone by was asked about three turns running and then let go, kept or broken by a flag or by nobody. Maren went down at first light with Carol beside her, and the promise to do it, filed a day late,
 * would have counted against her the morning after. The story had it written down all along. So when an hour has passed, or what a thing waited on is told, one small call reads the record and says how it came out.
 *
 * ⛔ IT HAS TO SHOW IT. The answer names a line of the record and copies words out of it, and code looks them up. No line, no answer: then the GM is asked, as before.
 * ⛔ KEPT CLOSES AT ONCE; BROKEN IS PUT TO THE GM FIRST. Saying somebody broke their word is the story's to say. The GM has the record's line beside the question, and if it still says nothing, the record stands.
 * ⛔ CLOSED ISN'T GONE. It leaves what the GM is told and stays on the save, with the day and how.
 */
import { callClaude, parseLooseJSON } from "./claude.js";
import { smartClamp } from "./namematch.js";
import { truthsOf, stems } from "./truth.js";
import { stateOf, stillToCome, COMING } from "./tocome.js";
import { sameThing, shownFacts } from "./claims.js";

/** `ask`: how many are read at once. `lines`: how much of the record, the nearest first. `looks`: how often one is read again for a thing it waits on. `due`: hours a thing has, once what it waited for has come. `plan`: days a plan with no hour runs. */
export const ENDS = { ask: 4, lines: 28, looks: 6, due: 24, plan: 4, wait: 30000, log: 24, days: 40 };

const arr = x => (Array.isArray(x) ? x : []);
const flat = s => String(s || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[*_]/g, "").replace(/\s+/g, " ").trim();
const bare = s => flat(s).replace(/^["'.,;:!? …-]+|["'.,;:!? …-]+$/g, "");
const line = (s, n = 220) => smartClamp(String(s || "").replace(/\s+/g, " ").trim(), n);

// ── A PLAN WITH NO HOUR ──
const PLAN = /(?:^|[,;.]\s+|\band )(?:the )?[\p{L}'’-]+(?: [\p{Lu}][\p{L}'’-]+){0,3}(?: \([^)]*\))? (?:(?:still |now |aloud )?(?:intends?|means|plans?|aims)|(?:has |have )?(?:promised|pledged|swor(?:e|n)|vowed|undertaken|agreed|offered|decided|resolved)(?: [\p{Lu}][\p{L}'’-]+){0,3}) (?:aloud )?(?:to|that (?:she|he|they) (?:will|would))\s+(?!be\b|travel\b|serve\b|keep\b|remain\b|stay\b)\p{Ll}+/u;
/** THE GM WRITES DOWN WHAT SOMEBODY MEANS TO DO, AND GIVES NO HOUR: it is a fact that they mean to, and it doesn't stay one for ever. The last day it runs, or null for anything that isn't a plan. Pure. */
export const planTill = f => (f && f.day != null && !f.pinned && !f.ended && !f.basis && !f.will && !f.was && PLAN.test(String(f.text || "")) ? f.day + ENDS.plan : null);
/** The plans still on the GM's list whose days have gone by. Pure. */
const plansDone = (character, day) => shownFacts(character).filter(f => !f.over && planTill(f) != null && day > planTill(f));

// ── WHAT HAS COME TO ITS END ──
const WAITS = /\b(?:when|once|if|as soon as|unless|until|till|after|the (?:day|moment|hour) (?:that )?)\b/i;
/** How much of what it waits for is in these words: every name in it, and half of the rest (all of it, where it is only a word or two). */
// ⛔ CCODE-900 (Aevi's P126/F327): …but never the character's own name ("when Maren returns"): every telling calls them "you", so it could never be found
function spokenOf(due, told, me = new Set()) {
  const want = stems(String(due || "").replace(WAITS, " "), me); if (!want.length) return false;
  const have = new Set(stems(told)), names = (String(due || "").replace(/^\s*\S+/, "").match(/\p{Lu}[\p{L}'’-]{2,}/gu) || []).flatMap(n => stems(n)).filter(n => !me.has(n));
  return names.every(n => have.has(n)) && want.filter(w => have.has(w)).length >= (want.length < 3 ? want.length : Math.ceil(want.length / 2));
}
/** ⛔ CCODE-900 (Aevi's P126/F327) — …OR THE TELLING HAS ITS PEOPLE AND ITS THING. "Corvane is keeping the loose pre-hall sheet until Maren returns from the seam… and tells him what she
 *  found": she came back to his desk, told him, and left with the sheet, and no beat said "returns from the high seam". A thing that waits is read again on a beat that names everybody it is
 *  between (the character is "you" in every telling, so always there) and the thing itself: two of its own words that aren't its condition's, or all of them when it has fewer. Pure. */
function peopleAndThing(e, told, me = new Set()) {
  const have = new Set(stems(told)), others = [e.owes, e.to].filter(p => p && p.id !== "you" && p.name);
  if (!others.length || !others.every(p => stems(String(p.name).split(/\s+/)[0]).some(w => have.has(w)))) return false;
  const not = new Set([...me, ...others.flatMap(p => stems(p.name)), ...stems(String(e.due || "").replace(WAITS, " "))]), thing = stems(e.text, not);
  return thing.length > 0 && thing.filter(w => have.has(w)).length >= Math.min(2, thing.length);
}
/** EVERYTHING THAT WANTS READING NOW: an hour that went by (once when it has, and once more before it is let go), a plan whose days are up, and a thing that waits on something this telling speaks of. `[{ e | f, why }]`, the oldest first. Pure. */
export function atAnEnd(character, now, { told = "", day = null } = {}) {
  const out = [], me = new Set(stems(character?.name || ""));
  for (const e of stillToCome(character)) {
    if (e.fixed || e.untrue) continue;   // those come as they were seen, and never
    const s = stateOf(e, now), nag = Number(e.nag) || 0, looks = Number(e.looks) || 0;
    if (s === "past" && (nag === 1 || nag === COMING.nags)) out.push({ e, why: "clock" });
    else if (s === "waits" && told && looks < ENDS.looks && (spokenOf(e.due, told, me) || peopleAndThing(e, told, me))) out.push({ e, why: "trigger" });   // CCODE-900
  }
  if (day != null) for (const f of plansDone(character, day)) out.push({ f, why: "plan" });
  return out.slice(0, ENDS.ask);
}

/** THE RECORD THEY ARE HELD AGAINST: the story's own lines since it was said, what is so, and what passed with the people in it, the nearest first and then in order. ⛔ Never the line that only says it was promised, and
 *  nothing the character doesn't know, unless the thing itself is hidden from them. `rows`: the tellings, as story.js keeps them. Pure. */
export function recordOfEnds(character, items, { rows = [], locationId = null, placeName = id => id } = {}) {
  const text = x => (x.e || x.f).text, since = Math.min(...items.map(x => (x.e || x.f).day ?? 0)), hidden = items.some(x => x.e?.hidden);
  const about = new Set(items.flatMap(x => stems([text(x), x.e?.due, x.e?.at, x.e?.owes?.name, x.e?.to?.name].filter(Boolean).join(" "), new Set(stems(character?.name || "")))));
  const tells = arr(rows).filter(r => (r.day == null || r.day >= since) && (r.summary || r.player)).slice(-16).map((r, i, all) => ({ day: r.day ?? null, at: null, text: line([r.player && `${character?.name || "The character"} chose: ${line(r.player, 140)}`, r.summary].filter(Boolean).join(" → "), 420), n: 1 + i / all.length }));
  const truths = truthsOf(character, { locationId, placeName }).filter(t => (hidden || !t.secret) && (t.day == null || t.day >= since - 1) && !items.some(x => sameThing(t.text, text(x)))).map(t => ({ day: t.day, at: t.at, text: t.text, n: 0 }));
  const paid = items.filter(x => x.e?.owed && x.e.to?.id && !character?.worldState?.debts?.[x.e.to.id]).map(x => ({ day: null, at: null, text: `The ${x.e.owed.amount} ${x.e.owed.currency} that ${x.e.owes?.id === "you" ? character?.name || "the character" : x.e.owes?.name || "somebody"} owed to ${x.e.to.name} isn't owed any more: it was settled.`, n: 1 }));
  const score = l => l.n + stems(l.text).filter(w => about.has(w)).length, all = [...tells, ...paid, ...truths], seen = new Set();
  return all.map(l => ({ ...l, score: score(l) })).filter(l => l.score >= 1 && !seen.has(bare(l.text)) && seen.add(bare(l.text))).sort((a, b) => b.score - a.score).slice(0, ENDS.lines).sort((a, b) => (a.day ?? -1) - (b.day ?? -1)).map(({ day, at, text: t }) => ({ day, at, text: t }));
}

const who = p => p?.name || null;
/** The question. Pure. */
export function endsAsk(character, items, record, { now = 0, told = "" } = {}) {
  const you = character?.name || "the character", today = Math.floor(now / 24);
  const system = `You read the record of a story and say how some things came out. Somebody promised them, planned them or set them going. You change nothing and you add nothing: what isn't in the record, you don't know.
For each one, "came" is:
"yes": the record shows that it was done, or that it happened. It counts when it is plainly the same thing, done in deed if not in every word, and when it was done EARLIER than the hour written here: these hours are sometimes filed a day late.
"no": the record shows that it wasn't: whoever it was on was somewhere else through all of that hour, or refused, or lost what it needed, or somebody says they never came and nothing speaks against it.
"now": only for one that WAITS on something. The record shows that what it waits on has happened, and the thing itself hasn't yet.
"not shown": the record doesn't settle it. This is the answer whenever you would have to guess. That nobody speaks of it is not a "no".
For "yes", "no" and "now" you must show it: the number of ONE line of the record, and words copied exactly out of that line. A line that only says it was promised or planned shows nothing.
"how" says how it came out, in one plain sentence of at most 20 words, as a thing that has happened, with the day if the line has it.
Reply with one JSON object and nothing else: {"ends": [{"n": 1, "came": "yes", "line": 4, "words": "words copied from line 4", "how": "…"}, {"n": 2, "came": "not shown"}]}`;
  const item = ({ e, f }, i) => {
    if (f) return `${i + 1}. ${f.text} (a plan, written down on day ${f.day})`;
    const s = stateOf(e, now), side = [who(e.owes) && `it was on ${e.owes.id === "you" ? you : who(e.owes)}`, who(e.to) && `owed to ${e.to.id === "you" ? you : who(e.to)}`, e.at && `at ${e.at}`].filter(Boolean).join(", ");
    return `${i + 1}. ${e.text} (written down on day ${e.day ?? "?"}${s === "waits" ? `; it WAITS on this: ${e.due}` : `; its hour was "${e.due}"${e.d != null ? `, filed as day ${e.d}` : ""}, and that has gone by`}${side ? `; ${side}` : ""})`;
  };
  const user = [`IT IS NOW day ${today}.`, `\nWHAT WAS TO COME:\n${items.map(item).join("\n")}`, `\nTHE RECORD:\n${record.map((l, i) => `${i + 1}. ${l.day != null ? `(day ${l.day}) ` : ""}${l.text}`).join("\n")}`,
    told && items.some(x => x.why === "trigger") ? `\n${record.length + 1}. (day ${today}, just told) ${line(told, 2400)}` : ""].filter(Boolean).join("\n");
  return { system, user };
}

const AHEAD = /\b(?:promis|swor|vow|pledg|agree|intend|plan|would|will|means? to)\w*\b/i;
const CAME = { yes: "kept", kept: "kept", happened: "kept", done: "kept", no: "broken", broken: "broken", now: "now", "not shown": null, unknown: null, open: null };
/** The answer, held against the record: `[{ came: kept | broken | now, words, how, of }]`, one for each thing, null where the record doesn't show it. `dropped` says what wasn't taken. Null when there is no answer in it. Pure. */
export function readEnds(raw, items, record, { told = "" } = {}) {
  let o = raw; if (typeof raw === "string") { try { o = parseLooseJSON(raw); } catch { return null; } }
  if (!Array.isArray(o?.ends)) return null;
  const out = items.map(() => null), dropped = [], lines = [...record, ...(told ? [{ day: null, text: line(told, 2400) }] : [])];
  for (const x of o.ends) {
    const i = Number(x?.n) - 1, it = items[i], came = CAME[flat(x?.came)] ?? null; if (!it || out[i] || !came) continue;
    const words = line(x.words, 200), has = y => !!y && flat(y.text).includes(bare(words)), said = lines[Number(x.line) - 1], l = has(said) ? said : bare(words).split(" ").length >= 3 && lines.filter(has).length === 1 ? lines.find(has) : said;   // the words are exact and the number is not: they are in one line only, so that is the one
    const no = why => dropped.push({ text: line((it.e || it.f).text, 120), came, why });
    if (!l) { no("it named no line of the record"); continue; }
    if (bare(words).split(" ").length < 3 || !flat(l.text).includes(bare(words))) { no("those words aren't in that line"); continue; }
    if (came === "now" && it.why !== "trigger") { no("it wasn't waiting on anything"); continue; }
    if (sameThing(l.text, (it.e || it.f).text) && AHEAD.test(l.text) && !/\bas \p{L}+ (?:had )?(?:promised|said|sworn)\b|\bkept\b/iu.test(l.text)) { no("that line only says it was promised"); continue; }
    out[i] = { came, words, how: line(x.how || words, 200), of: l.day ?? null };
  }
  return { ends: out, dropped };
}

/** What was read is written down. Changes the character; returns what each came to, for the log. */
export function closeEnds(character, items, ends, { now = 0, day = null } = {}) {
  const log = [];
  items.forEach((it, i) => {
    const r = ends[i], e = it.e, f = it.f;
    if (e && !arr(character.toCome).includes(e)) return;   // joined with another, or struck, meanwhile
    if (f) { if (f.over || f.ended) return; f.over = { day, came: r?.came === "now" ? "gone by" : r?.came || "gone by", ...(r?.how ? { how: r.how } : {}) }; log.push({ text: f.text, came: f.over.came, how: f.over.how || null, words: r?.words || null }); return; }
    if (e.came) return;   // the GM has said so meanwhile, and its word stands
    if (it.why === "trigger") e.looks = (Number(e.looks) || 0) + 1;
    if (!r) return;   // ⛔ what an earlier look showed still stands
    if (r.came === "now") { Object.assign(e, { from: now, till: now + ENDS.due, d: Math.floor(now / 24), sprung: { day, how: r.how } }); delete e.by; delete e.part; }
    else if (r.came === "broken") e.shows = { how: r.how, words: r.words, ...(r.of != null ? { of: r.of } : {}) };
    else {
      Object.assign(e, { came: "kept", on: { day: r.of ?? day, how: r.how, read: r.words } }); delete e.nag; delete e.shows; delete e.looks;
      for (const t of shownFacts(character)) if (!t.over && sameThing(t.text, e.text)) t.over = { day: r.of ?? day, came: "kept", how: r.how };   // the fact that said it was promised goes with it
    }
    log.push({ text: e.text, came: r.came, how: r.how, words: r.words });
  });
  return log;
}

/** Ask. Nobody waits for it, and a question that isn't answered leaves everything as it was. */
export async function askEnds(character, items, record, { now = 0, told = "" } = {}, { call = callClaude, wait = ENDS.wait, clock = () => Date.now() } = {}) {
  const at = clock(); let meta = null, timer = null;
  const done = x => ({ ms: clock() - at, read: meta?.usage ? (meta.usage.input_tokens || 0) + (meta.usage.cache_creation_input_tokens || 0) + (meta.usage.cache_read_input_tokens || 0) : 0, wrote: meta?.usage?.output_tokens || 0, ...x });
  try {
    const { system, user } = endsAsk(character, items, record, { now, told });
    const raw = await Promise.race([call([{ role: "user", content: user }], { task: "how-it-ended", system, onMeta: m => { meta = m; } }), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`no answer in ${Math.round(wait / 1000)} seconds`)), wait); })]);
    const r = readEnds(raw, items, record, { told: items.some(x => x.why === "trigger") ? told : "" });
    return r ? done(r) : done({ ends: items.map(() => null), dropped: [], error: "the answer had no list in it" });
  } catch (err) { return done({ ends: items.map(() => null), dropped: [], error: smartClamp(String(err?.message || err), 160) }); } finally { clearTimeout(timer); }
}

/** The log, on the save, for Machine and the test report. Returns it. */
export function noteEnds(log, r, closed, { day = null, asked = 1, at = new Date().toISOString() } = {}) {
  const l = Object.assign(log || {}, { since: at, asked: 0, failed: 0, things: 0, kept: 0, broken: 0, now: 0, quiet: 0, dropped: 0, ms: 0, read: 0, wrote: 0, log: [], ...log });
  l.asked++; l.ms += r.ms || 0; l.read += r.read || 0; l.wrote += r.wrote || 0; if (r.error) { l.failed++; l.error = r.error; return l; }
  l.things += asked; l.dropped += arr(r.dropped).length; l.quiet += asked - closed.filter(c => c.came !== "gone by").length;
  for (const c of closed) if (l[c.came] !== undefined) l[c.came]++;
  l.log = [...l.log, ...closed.map(c => ({ day, ...c })), ...arr(r.dropped).map(d => ({ day, text: d.text, came: "not taken", how: d.why }))].slice(-ENDS.log);
  return l;
}
/** ⛔ WHAT THE CHARACTER DOESN'T KNOW OF IS ASKED ABOUT BY ITSELF: what is said of one that is hidden would be on the page beside one that isn't. Pure. */
export const apart = items => [items.filter(x => !x.e?.hidden), items.filter(x => x.e?.hidden)].filter(l => l.length);
/** What is open at this hour, by kind, and what has closed. Pure. */
export function openCount(character, now) {
  const open = stillToCome(character), by = {}; for (const e of open) { const s = stateOf(e, now); by[s] = (by[s] || 0) + 1; }
  return { open: open.length, ...by, plans: shownFacts(character).filter(f => !f.over && planTill(f) != null).length, closed: arr(character?.toCome).length - open.length + shownFacts(character).filter(f => f.over).length };
}
/** …kept for each of the last days, with how many lines the GM was told of them. Returns the log. */
export const noteOpen = (log, day, count) => Object.assign(log || {}, { days: [...arr(log?.days).filter(d => d.day !== day), { day, ...count }].slice(-ENDS.days) });
