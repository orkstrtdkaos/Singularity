// continuity.js — CCODE-819 · A TELLING IS CHECKED AGAINST THE RECORD (Aevi's `po/SPEC_aevi_agent_architecture.md` §4 🧷, §12i, §13 wave 3).
// The Canon keeper (truth.js) hands the GM what is already so BEFORE a beat. Nothing looked afterwards whether the beat went along with it. This does, and says which words went against which line.
//
// ⛔ LOGGED ONLY. The telling has been read by the time this answers: nobody waits for it, nothing is told again, and no fact moves. It is here to find out how often a telling goes against the record, whether
// the GM had been told that line or not (those call for opposite fixes), and how often this check is itself wrong. Sending a telling back costs a whole second telling, so that is for after the log has been read.
// ⛔ IT POINTS, LIKE THE KEEPER. It answers with the number of a line and words copied out of the telling. A line that isn't on the list, or words that aren't in the telling, are dropped by code; and so is what
// somebody in the story only SAID, because people may lie, forget and be wrong.
// ⛔ THE RECORD IS READ AS IT STOOD BEFORE THE BEAT. A beat may change what is so, and then its own ops say it did: they go along with the question, so a debt paid isn't taken for a debt forgotten.

import { callClaude, parseLooseJSON } from "./claude.js";
import { smartClamp } from "./namematch.js";
import { rankTruths } from "./truth.js";
import { drivesOf, hasRead } from "./npcgrown.js";
import { shownIn } from "./casefile.js";   // CCODE-907: a clue on its file, told in other words, is placed, not invented

/** `list`: lines of the record it reads, the ones nearest the telling, after at most `secrets` the character knows nothing of. `few`: with fewer than this there is no record to speak of. `most`: findings taken from one answer. `log`: how many are kept. `wait`: nobody is waiting, so it may be slow. */
export const CHECK = { list: 30, secrets: 10, few: 4, most: 3, log: 30, wait: 30000, told: 4200 };

const arr = x => (Array.isArray(x) ? x : []), flat = s => String(s || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[*_]/g, "").replace(/\s+/g, " ").trim();
const bare = s => flat(s).replace(/^["'.,;:!? …-]+|["'.,;:!? …-]+$/g, "");

/** WHAT IS SO AND THE CHARACTER DOESN'T KNOW, beside the record's own secrets: what the people here keep back (as somebody wrote it, as it grew, and as they said it to themselves last), and what is on its way that nobody
 *  has told them of. `here`: the people in the scene, off the record. `open`: the ids of whoever a craft was looking into this beat, whose secrets may come out in it. Pure. */
export function secretsOf(character, { here = [], open = [], drives = {}, day = null, rung = null } = {}) {
  const out = [], you = character?.name || "the character", bar = s => String(s).replace(/[.\s]+$/, "");
  for (const p of here) {
    if (!p?.name || open.includes(p.id)) continue;
    const d = drivesOf(drives[p.id], p, { day, ...(rung ? { rung: rung(p) } : {}) }) || {}, all = [...arr(d.keepsBack), p.mind?.hides].filter(x => typeof x === "string" && x.trim());
    for (const x of all.slice(-4)) if (!hasRead(p, x)) out.push({ text: smartClamp(`${p.name} keeps back, and ${you} doesn't know: ${bar(x)}.`, 320), day: null, tense: "is", secret: true, from: "kept", at: null, told: true });
  }
  for (const e of arr(character?.toCome)) if (e.hidden && !e.came) out.push({ text: smartClamp(`Still to come, and ${you} doesn't know: ${bar(e.text)}.`, 320), day: e.day ?? null, tense: "is", secret: true, from: "promise", at: e.at || null, told: true });
  return out.slice(0, CHECK.secrets);
}
/** The lines of the record this telling could go against, the nearest first. What somebody said and nobody has settled is not on it: there is nothing there to go against. `gave`: the lines the keeper handed the GM for this beat. Pure. */
export function recordFor(character, told, { gave = [], secrets = [], ...moment } = {}) {
  const given = new Set(arr(gave));
  return [...secrets, ...rankTruths(character, { ...moment, words: `${told || ""} ${moment.words || ""}` }).filter(t => !t.open && t.hits > 0).slice(0, CHECK.list).map(({ text, day, until, tense, secret, from, at, told: had, how }) => ({ text, day, until, tense, secret: !!secret, from, at, how, told: !!had || given.has(text) }))];
}
/** What the beat itself changes, in the words of its own ops. Pure. */
export function movedBy(turn) {
  const line = (...xs) => smartClamp(xs.filter(x => typeof x === "string" && x.trim()).join(": "), 200);
  return [...arr(turn?.factUpdates).map(f => (typeof f === "string" ? f : line(f?.text || f?.id, f?.how))), ...arr(turn?.debtOps).map(d => line(d?.op, d?.who || d?.to || d?.name, d?.what || d?.text || d?.reason)),
    ...arr(turn?.exchangeOps).map(x => line(x?.op, [x?.amount, x?.currency].filter(Boolean).join(" ") || x?.item, x?.to || x?.from)), ...arr(turn?.questUpdates).map(q => line(q?.title || q?.id, q?.note || q?.summary || q?.status))].filter(Boolean).slice(0, 14);
}

const when = t => [t.tense === "was" ? `WAS so${t.day != null ? ` from day ${t.day}` : ""}${t.until != null ? ` to day ${t.until}` : ""}, and isn't now` : t.day != null && `day ${t.day}`, t.at && `at ${t.at}`, t.secret && "SECRET"].filter(Boolean).join("; ");
const WENT = { crit_success: "It went better than anybody could expect.", success: "It worked.", partial: "It half worked.", failure: "It didn't work.", crit_failure: "It went badly wrong." };

/** The question. Pure. */
export function checkAsk(character, told, list, { did = "", degree = null, moved = [], names = "", cases = [] } = {}) {
  const you = character?.name || "the character";
  const system = `You check one telling in a story against the record of what is so. Somebody else told it, and it has already been told. You change nothing and you add nothing.
Look for two things only.
"against": the telling itself states something that cannot be so if a line of the record is so. Somebody is alive who died, a thing is whole that was broken, a person is given another trade, age or kin, a place has what it was shown not to have, something is told as still owed that was paid, or a thing or a place is told otherwise than THE LAST TELLING showed it (a line of the record gives it) with nothing in this beat to change it: a leaf read aloud is shut again, a gap somebody went through is packed with stone.
"out": the telling itself states, to the player, what a line marked SECRET says: the thing itself, and not only that there is something.
Most tellings have neither. Then both lists are empty, and that is a good answer. Put one down only if you could show it to the teller and the teller would have to agree.
These are NOT against the record:
- Anything the record doesn't speak of. New things are the teller's to add.
- What somebody in the telling says, thinks, believes or guesses. People lie, forget and are wrong.
- What this very beat changes: something paid, mended, moved, given, broken, learned. You are told what it changes.
- A thing left out, put in other words, or told less exactly. Time going by, weather, light, mood, where in the room somebody stands.
- A line that WAS so and isn't now, when the telling speaks of it as past.
- Somebody doing what they were once said not to do. People change their minds.
These are NOT out: somebody in the story says it or shows it, ${you} finds it out in this beat, or the telling only hints and leaves it open.
Reply with one JSON object and nothing else: {"against": [{"line": the number of the line, "words": "the words of the telling that go against it, copied exactly, at most 20", "why": "why both can't be so, at most 20 words"}], "out": [{"line": 5, "words": "…"}]}${cases.length ? `
And one thing more, because some questions are open, and each knows its answer already: its clues are placed, not invented. New things are still the teller's to add, except this:
"new": the telling itself shows something that bears on one of THE OPEN QUESTIONS (a trace, a mark, a thing found, what a witness saw or heard) that none of that question's clues says. A clue on its file told in other words is not new. Neither is what only sets the scene (weather, light, mood, where people stand), nor the question itself asked again.
Add it to the same object: "new": [{"thread": "the question's id", "words": "the words of the telling, copied exactly, at most 20"}]. Most tellings have none.` : ""}`;
  const user = [`THE RECORD, as it stood before this beat:\n${list.map((t, i) => `${i + 1}. ${t.text}${when(t) ? ` (${when(t)})` : ""}`).join("\n")}`,
    `\nWHAT ${you.toUpperCase()} DID: ${smartClamp(did || "waited.", 500)}${WENT[degree] ? ` ${WENT[degree]}` : ""}`,
    moved.length ? `\nWHAT THIS BEAT CHANGES, so it isn't against the record:\n${moved.map(m => `- ${m}`).join("\n")}` : "",
    names ? `\nWHO IS MEANT in the telling: ${names}.` : "",
    cases.length ? `\nTHE OPEN QUESTIONS, each with the clues its file holds:\n${cases.map(k => `${k.id}: ${k.ask}${arr(k.clues).length ? `\n${arr(k.clues).map(w => `  - ${w}`).join("\n")}` : "\n  (no clues on its file)"}`).join("\n")}` : "",
    `\nTHE TELLING ("you" is ${you}):\n${smartClamp(told, CHECK.told)}`].filter(Boolean).join("\n");
  return { system, user };
}

/** Are these words of the telling only what somebody in it says? By the quotation marks before them: the telling's own are straight or curled, and a paragraph starts again. Pure. */
export function spokenIn(told, words) {
  const w = bare(words), all = String(told || "").split(/\n+/).map(flat).find(p => p.includes(w)), at = w && all ? all.indexOf(w) : -1; if (at < 0) return false;
  let before = 0; for (const c of all.slice(0, at)) if (c === '"') before++;
  return before % 2 === 1 && !w.includes('"');
}
/** The answer, held against what was asked. Null when there is no answer in it. `dropped` says what was not taken, and why: how often the check is wrong is half of what this is for. Pure. */
export function readCheck(raw, list, told, { cases = [] } = {}) {
  let o = raw; if (typeof raw === "string") { try { o = parseLooseJSON(raw); } catch { return null; } }
  if (!o || typeof o !== "object" || (!Array.isArray(o.against) && !Array.isArray(o.out) && !Array.isArray(o.new))) return null;
  const found = [], dropped = [], all = flat(told);
  for (const kind of ["against", "out"]) for (const x of arr(o[kind])) {
    const t = list[Number(x?.line) - 1], words = smartClamp(String(x?.words || "").trim(), 200), no = why => dropped.push({ kind, words, why });
    if (!t) { no("it named no line of the record"); continue; }
    if (!bare(words) || !all.includes(bare(words))) { no("those words aren't in the telling"); continue; }
    if (kind === "out" && !t.secret) { no("that line is no secret"); continue; }
    if (spokenIn(told, words)) { no("somebody only says it"); continue; }
    if (found.some(f => f.so === t.text)) continue;
    found.push({ kind, words, so: smartClamp(t.text, 240), ...(x.why ? { why: smartClamp(String(x.why), 200) } : {}), ...(t.day != null ? { of: t.day } : {}), ...(t.secret ? { secret: true } : {}), ...(t.told ? { told: true } : {}) });
  }
  // ⛔ CCODE-907 (SPEC §18, one list §2.7): A CLUE THE FILE DOESN'T HAVE. The question has to be one that is open, the words have to be the telling's, and words that show a clue already on its file are
  // that clue told again. What somebody says may be one, so speech isn't thrown out here.
  for (const x of arr(o.new)) {
    const words = smartClamp(String(x?.words || "").trim(), 200), id = String(x?.thread || "").trim().toLowerCase(), k = arr(cases).find(c => String(c.id).toLowerCase() === id), no = why => dropped.push({ kind: "new", words, why });
    if (!k) { no("it named no open question"); continue; }
    if (!bare(words) || !all.includes(bare(words))) { no("those words aren't in the telling"); continue; }
    if (arr(k.clues).some(c => shownIn(c, words).shown)) { no("that is a clue on its file"); continue; }
    if (found.some(f => f.kind === "new" && f.thread === k.id && bare(f.words) === bare(words))) continue;
    found.push({ kind: "new", words, thread: k.id, so: k.ask });
  }
  return { found: found.slice(0, CHECK.most), dropped };
}

/** Ask it. Never throws. */
export async function askCheck(character, told, list, more = {}, { call = callClaude, wait = CHECK.wait, now = () => Date.now() } = {}) {
  const at = now(); let meta = null, timer = null;
  const done = x => ({ of: list.length, ms: now() - at, read: meta?.usage ? (meta.usage.input_tokens || 0) + (meta.usage.cache_creation_input_tokens || 0) + (meta.usage.cache_read_input_tokens || 0) : 0, wrote: meta?.usage?.output_tokens || 0, model: meta?.model || null, ...x });
  try {
    const { system, user } = checkAsk(character, told, list, more);
    const raw = await Promise.race([call([{ role: "user", content: user }], { task: "continuity", system, onMeta: m => { meta = m; } }), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`no answer in ${Math.round(wait / 1000)} seconds`)), wait); })]);
    const r = readCheck(raw, list, told, { cases: more.cases || [] });
    return r ? done(r) : done({ found: [], dropped: [], error: "the answer had no list in it" });
  } catch (err) { return done({ found: [], dropped: [], error: smartClamp(String(err?.message || err), 160) }); } finally { clearTimeout(timer); }
}

/** The log, on the save, for Machine and the test report: how many tellings were read, what went against the record, and how many of those lines the GM had never been told (`untold`). Returns it. */
export function noteCheck(log, r, { day = null, at = new Date().toISOString() } = {}) {
  const l = log || { since: at, asked: 0, failed: 0, ms: 0, read: 0, wrote: 0, against: 0, out: 0, untold: 0, dropped: 0, log: [], refused: [] };
  l.asked++; l.ms += r.ms || 0; l.read += r.read || 0; l.wrote += r.wrote || 0; if (r.error) { l.failed++; l.error = r.error; return l; }
  for (const f of r.found) { l[f.kind] = (l[f.kind] || 0) + 1; if (f.kind === "against" && !f.told) l.untold++; l.log = [...l.log, { day, at, ...f }].slice(-CHECK.log); }
  l.dropped += r.dropped.length; l.refused = [...l.refused, ...r.dropped.map(d => ({ day, ...d }))].slice(-10);
  return l;
}
