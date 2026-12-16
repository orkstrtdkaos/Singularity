/* Singularity — engine/casefile.js
 *
 * CCODE-824 (SPEC_aevi_agent_architecture §18, §18a): AN OPEN QUESTION KNOWS ITS OWN ANSWER.
 * "If there even is a big mystery, then that needs to be determined ahead of time and be what you're working on. Right now it just seems like it's just coming up with stuff." (Erik, 2026-12-14)
 *
 * Vell followed a cut rope for thirty turns: the felt, the print, the knot, the singer, the cuff, the hut, a wiped row, a name. Each clue was made up on the turn it was found, and none of them led anywhere, because nobody knew where it led.
 * The GM goes on writing freely. It lists what it has left open every turn (`scene.threads`), and the list was read back once and thrown away with the scene. Now each question on it is caught: one small call decides what lies behind it,
 * once, and writes it down where only the GM sees it. After that the story works towards something.
 *
 * ⛔ THE ANSWER FITS WHAT WAS TOLD. It is written after the telling that opened the question, so it is handed everything already said of it, and may go against none of it.
 * ⛔ TWO CLOCKS (CCODE-828, §19b). Tellings pace the question in front of them: a beat is a telling that still lists it. The world's days run for one nobody is working on.
 * ⛔ IT BELONGS TO THE PLACE IT OPENED IN AND TO THE PEOPLE IN ITS ANSWER. Walk away, and it stays with them. Come back, and it is still there, or the world has gone on without you.
 * ⛔ NOT EVERYTHING IS THE PLOT, AND ONE ACT IS ONE MYSTERY (CCODE-841). Seven of Vell's seven led to the same two quests, though the call was told each time that the last three all had, and four of them were one deed asked about four ways, with four answers. Counted here, and not only asked for: `leanOf`, `coversAsk`, `foldSame`; and one that says it is its own while it is about the same thing counts with the plot (`partOf`, CCODE-842).
 * ⛔ IT ENDS, and not always with the answer: found, gone cold, overtaken, come out by itself, or worked out by somebody else. Its file says which, from what the world would do. "Everything in the game should probably have some sort of temporal attribute" (Erik).
 */
import { callClaude, parseLooseJSON } from "./claude.js";
import { smartClamp } from "./namematch.js";
import { stems, rankTruths } from "./truth.js";
import { playedByOthers } from "./partybond.js";

/** `own` and `back`: how many tellings a question has, by itself and when it leads to something bigger. `nags`: how often the GM is asked to end it. `wait`: the days one is left lying before it is let go. `told`: how many files the GM is shown. `days` and `daysBack`: how long the world leaves one alone when its file doesn't say. `again`: the tellings one has that is taken up after it went cold. `heard`: how often the GM is handed news of one before it counts as told. */
export const CASE = { own: 6, back: 12, nags: 3, wait: 7, days: 3, daysBack: 12, again: 3, heard: 3, cold: 20, run: 2, ask: 5, full: 2, told: 4, aside: 2, lines: 30, tries: 3, kept: 40, log: 30, wait_ms: 60000 };   // ask: how many questions one call sees. full: how many of them it writes a file for

const arr = x => (Array.isArray(x) ? x : []);
const line = (s, n = 220) => smartClamp(String(s || "").replace(/\s+/g, " ").trim(), n);
const bare = s => String(s || "").replace(/[.\s]+$/, "");
const textOf = t => line(typeof t === "string" ? t : t?.text || t?.what || "", 200);
const sameName = (a, b) => { const x = bareName(a), y = bareName(b); return !!x && (x === y || x.split(" ").every(w => y.split(" ").includes(w)) || y.split(" ").every(w => x.split(" ").includes(w))); };
const bareName = s => String(s || "").toLowerCase().replace(/[^\p{L}\s'’-]/gu, " ").replace(/\s+/g, " ").trim();
const youOf = c => c?.name || "the character";

// ── ONE QUESTION, HOWEVER IT IS WORDED ──
const nameStems = character => new Set([character?.name, ...Object.values(character?.npcRegistry || {}).map(p => p?.name)].filter(Boolean).flatMap(n => stems(n)));
/** The GM words it afresh every turn: "who retied the tuck and sawed the line", "who sawed the line". The smaller one is mostly in the other, and by more than somebody's name. Pure. */
export function sameAsk(a, b, names = new Set()) {
  const x = new Set(stems(a)), y = new Set(stems(b)), [s, l] = x.size <= y.size ? [x, y] : [y, x], both = [...s].filter(k => l.has(k));
  if (!s.size) return false;
  const plain = [...s].filter(k => !names.has(k));
  if (both.length >= Math.min(2, s.size) && both.length / s.size >= 0.6 && (!plain.length || both.some(k => !names.has(k)))) return true;
  // CCODE-842 (Aevi's F238): "Carol's binding and the hoop both stop one cord short of closing" is "the net-mender's silence and her hoop stopped one cord short of closing". Four things the same beyond names, and nobody in one who is somebody else in the other
  const [p, q] = [x, y].map(z => new Set([...z].filter(k => !names.has(k)))), alike = [...p].filter(k => q.has(k)).length, [m, n] = [x, y].map(z => [...z].filter(k => names.has(k)));
  return alike >= 4 && alike / Math.min(p.size, q.size) >= 0.55 && (!m.length || !n.length || m.some(k => n.includes(k)));
}
/** It is asked about already: what would answer it is another one's answer, or one of its clues ("what Berrin's second tally holds" was the first clue of the one before). By more than names, and by most of its words. Pure. */
export function coversAsk(r, ask, names = new Set()) {
  const want = [...new Set(stems(ask))].filter(k => !names.has(k)); if (want.length < 3) return false;
  return [r?.answer, ...arr(r?.clues).map(c => c.what)].some(t => { const has = new Set(stems(t)), n = want.filter(k => has.has(k)).length; return n >= 3 && n / want.length >= 0.7; });
}
/** Two answers that say the same thing. Pure. */
export function sameAnswer(a, b, names = new Set()) {
  const [x, y] = [a, b].map(t => new Set(stems(t).filter(k => !names.has(k)))), small = x.size <= y.size ? x : y, big = small === x ? y : x;
  return small.size >= 8 && [...small].filter(k => big.has(k)).length / small.size >= 0.6;
}
/** ⛔ CCODE-842: "its own" is what the answer says, and not what it is called. Maren's last four were all filed as their own, and every one was about the held thing that her quest is. The one leading to something bigger that this answer is about too, by what they share beyond names; null when it is about something else. (In two saves, separate stories shared at most 15 in 100 of their words, and one story told twice 27 or more.) Pure. */
export function partOf(answer, files, names = new Set(), quests = null) {
  const x = new Set(stems(answer).filter(k => !names.has(k))), share = r => { const y = new Set(stems(r.answer).filter(k => !names.has(k))), n = [...x].filter(k => y.has(k)).length; return n >= 8 ? n / Math.min(x.size, y.size) : 0; };
  return arr(files).filter(isBigger).filter(r => liveBack(r, quests)).map(r => [r, share(r)]).filter(([, s]) => s >= 0.25).sort((a, b) => b[1] - a[1])[0]?.[0] || null;   // ⛔ CCODE-883: never a story that is over
}
export const openCases = character => arr(character?.caseFiles).filter(r => r.is === "mystery" && !r.over && r.cold == null);
/** …and those whose trail went cold. They stay where they were left. Pure. */
export const coldCases = character => arr(character?.caseFiles).filter(r => r.is === "mystery" && !r.over && r.cold != null);
/** It leads to something bigger than the people in front of them. Pure. */
export const isBigger = r => ["quest", "arc"].includes(r?.back?.kind);
/** ⛔ CCODE-883 (Aevi's P113/F307: "every new question in Maren's town is tied to her finished quest and ended one telling later") — WHAT IT LEADS TO IS
 *  STILL GOING ON. A quest that is over is nothing a question can be part of any more. With no `quests` to go by, it is taken as going on, as before. Pure. */
export const liveBack = (r, quests = null) => !(r?.back?.kind === "quest" && Array.isArray(quests) && !quests.some(q => q?.id === r.back.id && q?.status === "active"));
/** …and one whose story is over runs as its own small one: at least `CASE.again` tellings more, then it ends as those do. Pure. */
const asOwn = r => ({ ...r, back: null, beats: Math.min(r?.beats || 0, CASE.own - CASE.again) });
/** The stories that are over, for the call: a quest not going on any more, and who it turned on: the people its questions' answers named most, by
 *  their first name ("Ysenkar", "Ysenkar Vael" and "Ysenkar Tidewell" are one), in at least three of them and at least half as often as the most.
 *  ⚠️ Not everyone they named: on Maren's save that is the whole town, and Corvane's ledgers are where her next door is. Pure. */
const OVER = new Set(["completed", "failed", "resolved", "ended", "abandoned"]);
export const storiesOver = character => arr(character?.quests).filter(q => q?.title && q.kind !== "journey" && OVER.has(q.status)).map(q => {
  const n = new Map();
  for (const r of arr(character?.caseFiles).filter(r => [r.back, r.was].some(b => b?.kind === "quest" && b.id === q.id))) for (const who of new Set(arr(r.by).filter(x => typeof x === "string" && x.length < 60).map(x => x.trim().split(/[\s,(]/)[0]).filter(w => /^\p{Lu}\p{L}{2,}$/u.test(w) && !/^(?:The|An?|Some|One|Each)$/.test(w)))) n.set(who, (n.get(who) || 0) + 1);
  const top = Math.max(0, ...n.values());
  return { id: q.id, name: q.title, status: q.status, people: [...n].filter(([, k]) => k >= 3 && k * 2 >= top).sort((a, b) => b[1] - a[1]).map(([w]) => w).slice(0, 3) };
});
export const budgetOf = r => (isBigger(r) ? CASE.back : CASE.own);
/** HOW IT CAN END. `found`: they see it, or are told. The rest is the world's doing, and `cold` is no end: a later clue takes it up again. */
export const ENDWAYS = { found: "found", cold: "the trail went cold", overtaken: "overtaken by events", obvious: "came out by itself", somebody: "somebody else worked it out" };
/** What the world does with it while nobody is working on it, and after how many days. A file from before there was one goes cold. Pure. */
export const awayWay = r => ({ how: "cold", ...(r?.left || {}), days: r?.left?.days || (r?.left ? (isBigger(r) ? CASE.daysBack : CASE.days) : CASE.wait) });
/** It belongs here: it opened in this place, or somebody in its answer is in front of them. Pure. */
export const heldHere = (r, { at = null, people = [] } = {}) => (!!at && r?.at === at) || arr(r?.by).some(n => arr(people).some(p => sameName(n, p)));
/** How it came out, or null while it is open. Pure. */
export const endedBy = r => r?.over?.by || (r?.cold != null ? "cold" : null);
export const leftOf = r => Math.max(0, budgetOf(r) - (r?.beats || 0));
/** It has run its course: its beats are gone, or what it led to is over. Pure. */
// ⛔ CCODE-883: it was also spent the moment what it led to was over, so every question that `partOf` tied to a finished quest was closed one telling
// after it opened (Maren's m54, m57, m59, m60). Now a story that is over lets its questions go on as their own.
export const spent = (r, { quests = null } = {}) => r?.is === "mystery" && !r.over && leftOf(liveBack(r, quests) ? r : asOwn(r)) <= 0;
/** ⛔ CCODE-883 — WHEN THE STORY IT LED TO IS OVER: the file lets go of it (`was` keeps what it was), and runs as its own small one. Run after every
 *  telling, so a save from before is put right at its next one. Changes the character; returns the ones let go of their story. */
export function unhook(character, { quests = null } = {}) {
  if (!Array.isArray(quests)) return [];
  const out = [];
  for (const r of arr(character?.caseFiles)) {
    if (r.is !== "mystery" || r.over || !r.back || liveBack(r, quests)) continue;
    const own = asOwn(r); r.was = { ...r.back }; delete r.back; r.beats = own.beats; out.push(r);
  }
  return out;
}

/** AFTER A TELLING: what it left open is held against what is on file. One that is still there has spent a beat. One that isn't waits. One nobody has come back to for days is let go, and so is one the GM was asked to end and didn't.
 *  `at` and `room`: where they stand, which is where a new one belongs. `people`: who is there. One that went cold on an earlier day and is asked about again has a few tellings more, and this time it is found.
 *  Changes the character; returns `{fresh, strike, closed, lines}`: the questions with no file yet, the ones on the list that are over (so they come off it), what ended now, and what was settled without asking anybody, for the log. `own`: the companions' names. */
export function keepOpen(character, threads, { day = null, quests = null, at = null, room = null, people = [], regionOf = null, own = [] } = {}) {
  unhook(character, { quests });   // CCODE-883: a story that is over first lets its questions go
  const you = youOf(character), lines = foldSame(character, { own, quests }), files = character.caseFiles || (character.caseFiles = []), names = nameStems(character), strike = [], closed = [], seen = new Set(), asked = closingNow(character, { quests });
  for (const r of untoldCases(character, { at, people, day, regionOf })) r.heard++;   // the telling that just landed had it in front of it
  for (const t of arr(threads)) {
    const ask = textOf(t); if (!ask) continue;
    const as = f => files.find(r => f(r) && r.asks.some(a => sameAsk(a, ask, names))), row = as(r => !r.over && r.cold == null) || as(r => !r.over) || as(r => r.over), plain = plainlyOwed(ask) || askedOfThem(ask, you), choice = !plain && choiceAsk(ask, you), part = row || plain ? null : openCases(character).find(r => coversAsk(r, ask, names));
    if (part) { part.asks = [...part.asks, ask].slice(-8); seen.add(part); lines.push({ id: null, ask, is: "same", to: part.id }); continue; }   // it never had a file of its own: the log says so, and not that a file is the same as itself
    if (row?.over || (row?.cold != null && !(day > row.cold))) { strike.push(t); continue; }   // the day it goes cold, it stays cold
    if (row?.cold != null) takeUp(row);
    if (row) { if (!row.at && at) row.at = at; if (!row.asks.includes(ask)) row.asks = [...row.asks, ask].slice(-8); row.ask = ask; seen.add(row); continue; }
    character._caseNo = Math.max(character._caseNo || 0, ...files.map(r => Number(String(r.id).slice(1)) || 0)) + 1;   // a number is never given twice: the log goes by it
    const made = { id: `m${character._caseNo}`, ask, asks: [ask], day, beats: 0, ...(at ? { at } : {}), ...(at && room ? { room } : {}), ...(plain ? { is: "owed" } : choice ? { is: "mood" } : {}) }; files.push(made); seen.add(made); if (made.is) lines.push({ id: made.id, ask, is: made.is });
  }
  if (asked && !asked.over && !seen.has(asked)) seen.add(asked), asked.gone = true;   // the GM was asked to end it, and left it off the list without saying so: it ended
  const end = (r, by) => { r.on = false; if (r.ending === "cold") r.cold = day ?? 0; else r.over = { day, by }; closed.push(r); };
  for (const r of files) {
    if (r.over) continue;
    r.on = seen.has(r);
    if (r.gone) { delete r.gone; end(r, "told"); continue; }
    if (r.on) { r.seen = day; if (r.is === "mystery") r.beats++; if (r === asked && (r.nag = (r.nag || 0) + 1) >= CASE.nags) end(r, "let go"); }
  }
  for (const r of coldCases(character).sort((a, b) => b.cold - a.cold).slice(CASE.cold)) r.over = { day, by: "left" };
  // a question that went before it had a file needs none, and what was never a mystery is remembered only while it is about
  character.caseFiles = files.filter(r => r.over || r.is === "mystery" || r.on || (r.is && day != null && r.seen != null && day - r.seen < CASE.wait));
  const over = character.caseFiles.filter(r => r.over); if (over.length > CASE.kept) { const drop = new Set(over.slice(0, over.length - CASE.kept)); character.caseFiles = character.caseFiles.filter(r => !drop.has(r)); }
  return { fresh: freshCases(character), strike, closed, lines };
}
/** WHAT IS ON FILE, PUT RIGHT (CCODE-841), for files written before there was a rule: a promise is no mystery; a companion is nobody's hidden stranger, so that one is looked into again; one whose answer another holds goes into the older; what somebody has asked of the character is no mystery, and one that is about the plot says so (CCODE-842). ⛔ One that has had a clue found stays as it was told. Changes the character; returns a line for each. */
export function foldSame(character, { own = [], quests = null } = {}) {
  const names = nameStems(character), lines = [], you = youOf(character), bare = (r, is) => { for (const k of ["answer", "by", "why", "back", "clues", "herring", "really", "end", "ending", "endWho", "left", "since", "filed", "is"]) delete r[k]; r.beats = 0; if (is) r.is = is; }, told = r => arr(r.clues).some(c => c.found != null);
  for (const r of openCases(character)) {
    if (told(r)) continue;
    if (plainlyOwed(r.ask) || arr(r.asks).every(a => plainlyOwed(a) || askedOfThem(a, you))) { bare(r, "owed"); lines.push({ id: r.id, ask: r.ask, is: "owed" }); continue; }
    if (arr(r.asks).length && arr(r.asks).every(a => choiceAsk(a, you))) { bare(r, "mood"); lines.push({ id: r.id, ask: r.ask, is: "mood" }); continue; }   // CCODE-929
    if (arr(r.by).some(n => own.some(o => sameName(o, n)))) { bare(r); continue; }
    const older = openCases(character).find(o => o !== r && (o.filed ?? 0) < (r.filed ?? 0) && (coversAsk(o, r.ask, names) || sameAnswer(o.answer, r.answer, names) || arr(o.asks).some(a => arr(r.asks).some(b => sameAsk(a, b, names)))));
    if (!older) { const p = isBigger(r) ? null : partOf(r.answer, openCases(character).filter(o => o !== r), names, quests); if (p) r.back = { ...p.back }; continue; }
    older.asks = [...new Set([...older.asks, ...r.asks])].slice(-8); older.on = older.on || r.on; older.seen = Math.max(older.seen ?? 0, r.seen ?? 0); older.beats = Math.min(older.beats || 0, r.beats || 0);
    character.caseFiles = character.caseFiles.filter(x => x !== r); lines.push({ id: r.id, ask: r.ask, is: "same", to: older.id });
  }
  return lines;
}
/** One that had gone cold is open again: a few tellings more, and no second time does it come to nothing. */
function takeUp(r) { delete r.cold; delete r.ending; delete r.endWho; delete r.heard; delete r.nag; r.again = (r.again || 0) + 1; r.beats = Math.max(0, budgetOf(r) - CASE.again); }
/** ⛔ THE WORLD'S CLOCK. One that nobody has worked on for as long as its file gives it ends the world's way. Run before a telling, so that whoever comes back finds it so. Changes the character; returns the ones that moved. */
export function worldMoves(character, { day = null } = {}) {
  if (day == null) return [];
  return openCases(character).filter(r => {
    const w = awayWay(r), due = (r.seen ?? r.since ?? day) + w.days; if (day < due) return false;
    r.on = false; r.heard = 0; if (w.how === "cold") { r.cold = due; if (w.what) r.coldHow = w.what; } else r.over = { day: due, by: w.how, ...(w.what ? { how: w.what } : {}), ...(w.who ? { who: w.who } : {}) };
    return true;
  });
}
/** What the world did with one while they were away, that they haven't met yet: in the place it belongs to, or with the people in it; and what everybody knows, or somebody found out, anywhere in that country. Pure. */
export function untoldCases(character, { at = null, people = [], day = null, regionOf = null } = {}) {
  const near = r => !!regionOf && !!r.at && !!at && regionOf(r.at) != null && regionOf(r.at) === regionOf(at) && ["obvious", "somebody"].includes(r.over?.by) && day != null && day > r.over.day;
  return arr(character?.caseFiles).filter(r => r.heard != null && r.heard < CASE.heard && (heldHere(r, { at, people }) || near(r))).slice(-CASE.told);
}
/** The questions the scene has open that nobody has looked into yet. Pure. */
export const freshCases = character => arr(character?.caseFiles).filter(r => r.on && !r.is && !r.over).slice(0, CASE.ask);

// ── WHAT IT COULD LEAD TO ──
/** WHAT IS ACTING ON THEM NOW: their quests, with what is so behind each; what is brewing in this country; their own story; what the people around them are after. `quests` are the GM's own view of them. Pure. */
export function actingOn(character, { quests = [], regionId = null, wants = [] } = {}) {
  const live = arr(quests).filter(q => q?.status === "active" && q.kind !== "journey" && q.title), you = youOf(character), out = [];
  for (const q of live.slice(0, 5)) { const s = q.stages?.[q.stageIndex || 0]; out.push({ kind: "quest", id: q.id, name: q.title, text: [line(q.premise || q.summary, 260), s?.objective && `Now: ${line(s.objective, 160)}`, q.stakes && `At stake: ${line(q.stakes, 240)}`].filter(Boolean).join(" ") }); }
  const own = character?.personalArc; if (own?.name && !arr(character?.quests).some(q => q.id === own.id)) out.push({ kind: "arc", id: own.id, name: own.name, mine: true, text: line(own.premise, 260) });
  for (const a of Object.values(character?.worldState?.latentArcs || {}).filter(a => a?.fate === "growing" && (!regionId || a.regionId === regionId)).slice(0, 2)) out.push({ kind: "arc", id: a.id, name: line(a.premise, 70), text: line(`${a.premise} It comes of this: ${a.cause}`, 260) });
  for (const w of arr(wants).filter(w => w?.name && w.want).slice(0, 4)) out.push({ kind: "want", id: w.id || w.name, who: w.name, name: `what ${w.name} wants`, text: line(`${w.name} wants this${w.hidden ? `, and ${you} doesn't know` : ""}: ${w.want}`, 220) });
  return out;
}
/** How many of the last few led to something bigger, (`may`) how many of the next may, so that of any three in a row at most two do, and (`short`) how many of the last three don't end with the answer. Pure. */
export function leanOf(character) { const l = arr(character?.caseFiles).filter(r => r.is === "mystery").sort((a, b) => (a.filed ?? 0) - (b.filed ?? 0)), last = l.slice(-3), run = CASE.run; let tail = 0; while (tail < run && l.length > tail && isBigger(l[l.length - 1 - tail])) tail++; return { may: run - tail, of: l.length, back: l.filter(isBigger).length, run: last.length === 3 && last.every(isBigger), short: last.length === 3 ? last.filter(r => r.ending).length : null }; }

/** Everything on record that bears on these questions, the GM's own lines too: the file may go against none of it. Pure. */
export function recordOfCase(character, rows, { secrets = [], locationId = null, placeName = id => id } = {}) {
  const words = rows.map(r => r.asks.join(" . ")).join(" . "), seen = new Set();
  return [...arr(secrets), ...rankTruths(character, { words, locationId, placeName }).filter(t => t.hits > 0 || t.day != null).slice(0, CASE.lines)].filter(t => t?.text && !seen.has(t.text) && seen.add(t.text)).slice(0, CASE.lines + 6).sort((a, b) => (a.day ?? -1) - (b.day ?? -1)).map(t => ({ day: t.day ?? null, text: line(t.text, 300), secret: !!t.secret }));
}
/** The question. `beats`: the tellings so far, the story's own rows. Pure. */
export function caseAsk(character, rows, acting, record, { beats = [], day = null, place = "", lean = leanOf(character), open = openCases(character), ratingLine = "", company = [] } = {}) {
  const you = youOf(character), known = open.filter(r => !rows.includes(r)), others = playedByOthers(character), over = storiesOver(character);
  // ⛔ CCODE-927 (Aevi's P79, again on 12-16): told to write out "at most TWO" of five, the cheap model wrote four or five, at about 700 tokens a file, and was cut off at 3,200. Which two is decided here, and the others are put where they can only be named
  const now = rows.slice(0, CASE.full), rest = rows.slice(CASE.full), many = { 1: "ONE", 2: "TWO", 3: "THREE" }[now.length] || now.length;
  const system = `You keep the answers in a story that is made up as it is told. It is told to ${you}. The storyteller has left something open, and nobody has decided what lies behind it. You decide, now and once. From here on the storyteller works from what you write, and ${you} never sees it.
For each open question, "is" is one of these:
"mystery": something happened, or somebody did or hides something, and there is an answer to find.
"owed": something promised, arranged, or still to be done. Money, a payment, a debt, or a thing lent or still to be handed over is always this. So is what somebody has asked ${you}, or wants from ${you} first: it has been said, and nothing lies behind it to find. That is kept elsewhere. Write nothing more for it.
"mood": a feeling, a look, a danger in the air, or a choice somebody hasn't made, ${you}'s own above all. So is a line with nothing in it to find out: where a road or a track goes, or what somebody means to do next. Write nothing more for it.
"same": the answer to another one here, or to one that has a file already, answers this one too. Say which in "as": its number, or its id. Use it whenever one act lies behind both: one good answer is better than three.
${rest.length ? `⛔ THERE IS ROOM FOR ${many} FILES AND NO MORE. Write out in full only the questions under DECIDE NOW, those that are mysteries. Every question under ALSO OPEN gets one short line and nothing else: "same" with "as" when an answer you write now, or a file already there, answers it too; "owed" or "mood" when it is that; "later" when it is a mystery of its own. You will be asked about those after the next telling, with these answers in front of you. ⛔ Never write one of them out, however much it seems to matter: there is no room, and an answer that runs over is cut off and lost.` : `Put a question that another one's answer covers down as "same".`}
For a mystery:
- "to": where it leads. The number of ONE of the things acting on ${you}, when its answer is honestly a part of that thing's answer. Try the quests first, each of them: could this have been done because of that, or by somebody who is in it? Then what is brewing in the country. What a person wants comes last, and only if they aren't the one who did this. Null when it is its own: something small and ordinary, soon over. As a rule about two in three lead to something bigger, because a story is better for it; never every one, and not everybody is part of the plot.${lean.of ? ` So far ${lean.back} of ${lean.of} have.` : ""} Never bend what was told to make it lead there.${lean.may >= 2 ? "" : `\n⛔ ${lean.may ? "The last one led to something bigger. Of those you write out now, at most ONE may, and every other is ITS OWN" : "The last ones all led to something bigger. Of those you write out now, NONE may: every one is ITS OWN"}: "to" is null, and somebody ordinary did it for a reason of their own, a debt, a quarrel, a fear, a mistake, a kindness. Nobody stands behind them, and the answer doesn't speak of any of the things acting on ${you}, or of what the files already there are about. Write out the questions that can honestly be that. One that can't is "same" as a file that answers it, or "later".`}
- "answer": what happened and who did it. At most 45 words, plain. Its first sentence answers the question as it is asked, at the time of day it asks about. Use people who are in the story already, wherever one of them will do. ⛔ A question about a place, a mark or a thing ${you} has only now come to is answered from what is there and who is there, unless the tellings themselves join it to something you are told of. A story that is OVER is not one of those things: whoever it turned on comes into a new answer only when the tellings bring them into this very question. ⛔ It must fit EVERY line of the record and of the tellings. What somebody only said may be a mistake or a lie, and then your answer has to say why they said it.
- "because": why they did it: what they gain, fear or owe. One sentence, at most 30 words. A deed with no reason is no answer.
- "by": the names of those who did it and of those who keep it hidden, as the record spells them, at most three. Empty if nobody did.
- "why": why it leads where it leads, or why it is its own. One line, at most 30 words. Name nobody in it who isn't in the question, in your answer or in the thing it leads to.
- "clues": three to five things still to be found, never more, in the order that brings the answer nearer. "what" is something ${you} could see, hear or be told, and "where" is the place, the thing or the person it is with: near enough to reach. "what" is at most 25 words, and "where" at most 10. None of them has been told yet, and each points at your answer. The last one settles it. ⛔ Each is written as what is there, never as what it means or proves, and never as a question ("whether it shows…" gives your answer away).
- "herring": one thing already told or close by that points the wrong way: only how it seems, as ${you} would take it, in at most 30 words. Null if there is none.
- "really": what that thing really is, in at most 30 words. The storyteller hears it only once every clue is in.
- "end": what becomes of it when ${you} has worked on it for a while and not found the answer, from what the world would do. "how" is one of: "found" (${you} gets the answer after all: somebody owns up, it is overheard, it turns up), "cold" (nobody finds out now, and the trail stops there), "overtaken" (something happens that makes it matter no more), "obvious" (it comes out by itself, in front of everybody), "somebody" (another person works it out, and "who" is their name, from the record). "what" is how, in one sentence of at most 40 words. It leaves ${you} facing what it leads to, or free to go on. Most are "found".${lean.short >= 2 ? ` The last ones came to nothing much, so this one is "found" unless it plainly can't be.` : lean.short === 0 ? " The last three were all found, so another way may suit this one." : ""}
- "left": the same, for when ${you} goes away and nobody works on it: "cold", "overtaken", "obvious" or "somebody", with "what", "who", and "days": after how many days, from 2 to 30. A small thing is over in two to four. Something big people work at takes ten or more. The world doesn't wait for ${you}.${company.length ? `\n⛔ ${company.map(c => c.name).join(", ")}: ${company.length > 1 ? "they go" : "goes"} with ${you}, who knows them. No answer makes a stranger of one of them, or puts one somewhere else.${company.some(c => c.own) ? ` ${company.filter(c => c.own).map(c => c.name).join(", ")} ${company.filter(c => c.own).length > 1 ? "have" : "has"} no part in any answer, and never in "by".` : ""}` : ""}${others.length ? `\n⛔ ${others.join(", ")}: played by other people, who decide what they do. Never put one of them in an answer, a clue, "by", "end" or "left", and never as the one who works it out.` : ""}${ratingLine ? `\n${String(ratingLine).replace(/^#+\s*/, "").replace(/\s+/g, " ").trim()}` : ""}
Reply with one JSON object and nothing else: one entry for each numbered question, in its order, and none for anything that isn't numbered there (not the files already there, nor what is acting on ${you}). No words before it or after it. Like this: {"cases": [${[`{"n": 1, "is": "mystery", "to": 2, "answer": "…", "because": "…", "by": ["…"], "why": "…", "clues": [{"what": "…", "where": "…"}], "herring": "…", "really": "…", "end": {"how": "found", "what": "…", "who": null}, "left": {"how": "somebody", "what": "…", "who": "…", "days": 4}}`, `{"n": 2, "is": "same", "as": 1}`, `{"n": 3, "is": "mood"}`, `{"n": 4, "is": "later"}`].slice(0, Math.min(Math.max(rows.length, 1), 4)).join(", ")}]}`;
  const told = arr(beats).filter(b => b?.summary || b?.narration), full = new Set(told.filter(b => b.narration).slice(-3)), asked = (r, i) => `${i + 1}. ${r.ask}${r.asks.length > 1 ? ` (before that: ${r.asks.filter(a => a !== r.ask).slice(-2).join("; ")})` : ""}`;
  const user = [`${day != null ? `IT IS day ${day}. ` : ""}${place ? `${you} is here: ${line(place, 300)}` : ""}`,
    rest.length ? `\nDECIDE NOW, as the storyteller wrote them down:\n${now.map(asked).join("\n")}\nALSO OPEN, to be decided after the next telling. A short line each, and never written out:\n${rest.map((r, i) => asked(r, i + now.length)).join("\n")}` : `\nTHE OPEN QUESTIONS, as the storyteller wrote them down:\n${rows.map(asked).join("\n")}`,
    company.length ? `\nWHO GOES WITH ${you.toUpperCase()}: ${company.map(c => `${c.name}${c.what ? `, ${c.what}` : ""}`).join("; ")}.` : "",
    known.length ? `\nTHESE HAVE A FILE ALREADY:\n${known.slice(-6).map(r => `${r.id}. ${r.ask} ANSWER: ${r.answer}${r.was ? ` (that was part of ${r.was.name}, which is over)` : ""}`).join("\n")}` : "",
    // ⛔ CCODE-883 (Aevi's P118: "two of three new questions are answered with Ysenkar, whose story is over")
    over.length ? `\nTHESE STORIES ARE OVER, and nothing new leads to them:\n${over.map(s => `- ${s.name} (${s.status})${s.people.length ? `. It turned on ${s.people.join(" and ")}` : ""}`).join("\n")}` : "",
    `\nWHAT IS ACTING ON ${you.toUpperCase()} NOW:\n${acting.length ? acting.map((a, i) => `${i + 1}. ${a.kind === "quest" ? "A quest, " : a.mine ? `${you}'s own story, ` : a.kind === "arc" ? "In this country: " : ""}${a.kind === "arc" && !a.mine ? a.text : `${a.name}: ${a.text}`}`).join("\n") : "Nothing."}`,
    record.length ? `\nTHE RECORD:\n${record.map(l => `- ${l.day != null ? `(day ${l.day}) ` : ""}${l.text}${l.secret ? ` (${you} doesn't know)` : ""}`).join("\n")}` : "",
    told.length ? `\nTHE TELLINGS SO FAR, the last one last:\n${told.slice(-14).map(b => `- ${b.day != null ? `(day ${b.day}) ` : ""}${b.player ? `${you} chose: ${line(b.player, 160)} → ` : ""}${full.has(b) ? line(b.narration, 1500) : line(b.summary || b.narration, 320)}`).join("\n")}` : ""].filter(Boolean).join("\n");
  return { system, user };
}

// ── WHAT COMES BACK ──
/** ⛔ CCODE-832 (Aevi's F229): "the two scrip and the cord owed to Pell at first light" was filed as a mood and left alone. Something plainly owed is owed, whatever the answer calls it. Pure. */
export const owedPlainly = ask => /\b(?:ow(?:e|es|ed|ing)|debts?|unpaid|repay|pay(?:ment|able)?|lent|loaned|borrowed|scrip|coins?)\b/i.test(String(ask || ""));
/** ⛔ CCODE-841: "Vell has promised to return to Ansel's door before naming him" had an answer, four clues and a culprit. Something said as a thing to be done is kept with the promises, and nobody is asked. One put as a question is a question, whatever is owed in it. Pure. */
export const plainlyOwed = ask => { const s = String(ask || "").trim(); return !/^(?:who|whom|whose|what|why|where|how|whether|which|when|if)\b|\?\s*$/i.test(s) && /\b(?:owed|owes|owing|unpaid|repay|still to be paid|lent|loaned|borrowed|promis(?:e|es|ed) (?:[\p{L}'’-]+ ){0,3}?(?:to|that)|agreed to|swore to|vow(?:s|ed)? to)\b/iu.test(s); };
/** ⛔ CCODE-842: "Sol Tidewell wants to know what else Maren has drawn before she opens the old counts" was given an answer, four clues and a culprit. What somebody asks of the character has been said out loud: it waits for them, and nothing is hidden in it. One put as a question is a question, and so is what somebody ELSE won't say. Pure. */
export const askedOfThem = (ask, you = null) => {
  const s = String(ask || "").trim(), them = String(you || "").split(/\s+/).filter(w => w.length > 2 && /^\p{Lu}/u.test(w)).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  if (/^(?:who|whom|whose|what|why|where|how|whether|which|when|if)\b|\?\s*$/i.test(s)) return false;
  if (/\bwill (?:want|need|expect)\b|\b(?:will not|won['’]t|will only) .*\b(?:until|unless|if|once|before)\b/i.test(s)) return true;
  return !!them && (new RegExp(`\\b(?:${them}) (?:has(?: still)? not|hasn['’]t|has (?:yet|still) to|still has(?: not|n['’]t)?)(?: yet)?(?: to)? (?:answer|tell|told|sa(?:y|id)|show|given?|repl)`, "u").test(s) || (/\bwants? to (?:know|see|hear|be (?:told|shown))\b/i.test(s) && new RegExp(`\\b(?:${them})\\b`, "u").test(s)));
};
/** ⛔ CCODE-929 (Aevi's P160/F385) — WHAT SOMEBODY WILL DO IS NOBODY'S SECRET YET. "What Ysenkar will do once she has heard it", "whether Ysenkar will turn around", "whether Maren asks a second question or keeps
 *  her word", "what Maren carries back to Sol": four files with answers and clues, all four told in the scene they were opened in, and the last two hers to decide. The call is told that a choice nobody has made is a
 *  mood; here it is one, whatever it says. Two ways: a question about what anybody will do ("will", "means to"; not "who will", and not the "will" of a "who"), and one about what the character does. A "why" and
 *  a "who" are questions still: somebody may hide a reason, or a hand. Pure. */
const WILL = /^(?:whether|if|what|which|where|how|when)\b(?:\s+[\p{L}'’-]+){0,8}?\s+(?<!\b(?:who|that|which)\s+)(?:will|shall|is going to|are going to|means? to|intends? to|plans? to|[\p{L}]+['’]ll)\b/iu;
const ACTS = "asks|tells|says|does|gives|chooses|picks|decides|keeps|goes|leaves|stays|returns|answers|offers|shows|lets|makes|sends|writes|accepts|refuses|follows|trusts|opens|names|crosses|turns|walks|waits|signs|swears|admits|reports|speaks|agrees|tries|spends";
export const choiceAsk = (ask, you = null) => {
  const s = String(ask || "").trim(); if (WILL.test(s)) return true;
  const names = ["you", ...String(you || "").split(/\s+/).filter(w => w.length > 2 && /^\p{Lu}/u.test(w))].map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  return new RegExp(`^(?:whether|if|what|which|where|how)\\s+(?:to\\s+\\p{L}|(?:[\\p{L}'’-]+\\s+){0,6}?(?:${names})\\s+(?:(?:${ACTS})\\b|(?:carries|brings|takes)(?=\\s+(?:back|home|away|along|with|to|from)\\b|\\s*[:;,?.!]|\\s*$)))`, "iu").test(s);
};
/** ⛔ …and the reason for another question named somebody who wasn't there. Is anybody of `people` in `said` who is nowhere in `from`? Pure. */
export function strangerIn(said, from, people = []) {
  const has = (s, w) => new RegExp(`(?<![\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u").test(String(s || "")), words = n => String(n || "").split(/\s+/).filter(w => w.length > 2 && /^\p{Lu}/u.test(w) && !/^(?:The|Old|Of|And)$/.test(w));
  return people.find(n => words(n).some(w => has(said, w)) && !words(n).some(w => has(from, w))) || null;
}
const ISNT = { owed: "owed", promise: "owed", arranged: "owed", mood: "mood", feeling: "mood", choice: "mood" };
/** ⛔ CCODE-826 (Aevi's F228): what was finished in an answer that was cut off. Five files didn't fit in the room there was, the JSON never closed, and all of it was thrown away, the good files too. Reads whole entries of the list and stops at the one that breaks off. Pure. */
export function closedFiles(raw) { const { out } = scanCases(raw); return out.length ? { cases: out } : null; }
/** The whole entries of the list, and where the list itself closed (-1 when it never did). Pure. */
function scanCases(raw) {
  const s = String(raw || ""), from = s.indexOf("[", Math.max(0, s.indexOf('"cases"'))), out = []; if (from < 0 || !s.includes('"cases"')) return { out, from: -1, end: -1 };
  let i = from + 1, closed = false;
  for (let deep = 0, at = -1, quoted = false; i < s.length; i++) {
    const ch = s[i]; if (quoted) { if (ch === "\\") i++; else if (ch === '"') quoted = false; continue; }
    if (ch === '"') quoted = true;
    else if (ch === "{" || ch === "[") { if (!deep++) at = i; }
    else if (ch === "}" || ch === "]") { if (!deep) { closed = true; break; } if (!--deep) { try { out.push(JSON.parse(s.slice(at, i + 1))); } catch { /* not one of ours */ } } }
  }
  return { out, from, end: closed ? i : -1 };
}
/** ⛔ CCODE-927 (P79): WHAT AN ANSWER WAS MADE OF, for the log and the test report, and ⛔ never a word of it: how many questions it was asked, how long it ran, what came before the list and after it,
 *  and each entry's number, kind, length and clues. A file runs to about 2,500 characters as it is kept, so an answer twice the room it needed says where the rest went. Pure. */
export function shapeOf(raw, asked = 0) {
  const s = String(raw || ""), { out, from, end } = scanCases(s), open = s.indexOf("{");
  return { asked, chars: s.length, before: open < 0 ? s.length : s.slice(0, open).replace(/```(?:json)?/g, "").trim().length, after: end < 0 ? null : s.slice(end + 1).replace(/^\s*\}/, "").replace(/```/g, "").trim().length, closed: end >= 0,
    entries: out.map(x => ({ n: x?.n ?? null, is: typeof x?.is === "string" ? x.is.slice(0, 12) : null, chars: JSON.stringify(x).length, ...(Array.isArray(x?.clues) ? { clues: x.clues.length } : {}) })).slice(0, 12) };
}
const WAY = [[/^found|^finds? out|owned? up/, "found"], [/some(?:body|one)|other person|another/, "somebody"], [/cold|not found|never|lost|unsolved/, "cold"], [/overtaken|moot|event/, "overtaken"], [/obvious|public|itself|known/, "obvious"]];
/** One way for it to end, as the file gives it: a sentence, or `{how, what, who, days}`. `away`: while they are gone, when nothing is found by them. Somebody who works it out has a name, and isn't the character. Pure. */
export function readWay(x, { away = false, you = null } = {}) {
  const o = typeof x === "string" ? { what: x } : x; if (!o || typeof o !== "object") return null;
  const what = typeof o.what === "string" ? line(o.what, 280) : "", said = String(o.how || "").toLowerCase(), who = typeof o.who === "string" && !/^(?:null|none|nobody|no one|unknown)?$/i.test(o.who.trim()) && !sameName(o.who, you) ? line(o.who, 80) : null;
  let how = WAY.find(([re]) => re.test(said))?.[1] || (away ? "cold" : "found"); if (!what && !said) return null;
  if (how === "somebody" && !who) how = "obvious"; if (away && how === "found") how = "obvious";
  const days = Number(o.days); return { how, ...(what ? { what } : {}), ...(how === "somebody" ? { who } : {}), ...(away && Number.isFinite(days) && days > 0 ? { days: Math.min(30, Math.max(2, Math.round(days))) } : {}) };
}
/** The answer, one for each question, null where there is nothing that can be used. Pure. */
export function readCases(raw, rows, acting, { you = null, others = [], people = [], own = [] } = {}) {
  // CCODE-828: another player's character does what that player says. A file that has one of them as the doer is no file, and an ending or a clue that needs one of them is left out
  const theirs = s => others.some(n => new RegExp(`(?<![\\p{L}])${(n.split(" ").find(w => w.length > 3) || n).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u").test(String(s || "")));
  let o = raw; if (typeof raw === "string") { try { o = parseLooseJSON(raw); } catch { o = closedFiles(raw); } }
  if (!Array.isArray(o?.cases)) return null;
  const out = rows.map(() => null);
  for (const x of o.cases) {
    const i = Number(x?.n) - 1, is = String(x?.is || "").toLowerCase().trim(); if (!rows[i] || out[i]) continue;
    if (ISNT[is]) { out[i] = { is: ISNT[is] === "mood" && rows[i].asks.some(owedPlainly) ? "owed" : ISNT[is] }; continue; }
    if (is === "same") { const as = /^m\d+$/i.test(String(x.as || "").trim()) ? String(x.as).trim().toLowerCase() : rows[Number(x.as) - 1] && Number(x.as) - 1 !== i ? Number(x.as) - 1 : null; if (as !== null) out[i] = { is: "same", as }; continue; }
    const what = line(x.answer, 380), because = typeof x.because === "string" ? line(x.because, 220) : "", answer = because && !what.includes(because) ? `${bare(what)}. ${because}` : what, clues = arr(x.clues).map(c => (typeof c === "string" ? { what: line(c, 200) } : { what: line(c?.what, 200), ...(c?.where ? { where: line(c.where, 120) } : {}) })).filter(c => c.what && !theirs(`${c.what} ${c.where || ""}`)).slice(0, 5);
    if (arr(rows[i].asks).length && arr(rows[i].asks).every(a => choiceAsk(a, you))) { out[i] = { is: "mood" }; continue; }   // CCODE-929: what somebody will do is no mystery, whatever it was called
    if (answer.split(" ").length < 5 || clues.length < 2 || [].concat(x.by || []).some(n => theirs(n) || own.some(o => sameName(o, n)))) continue;   // CCODE-841: nor is a companion the one who hides it
    
    const at = acting[Number(x.to) - 1] || null, by = [].concat(x.by || []).filter(n => typeof n === "string" && n.trim() && !/^(?:null|none|nobody|no one)$/i.test(n.trim())).map(n => line(n, 80)).slice(0, 3), to = at?.kind === "want" && by.some(n => sameName(at.who, n)) ? null : at, s = (k, n) => (typeof x[k] === "string" && x[k].trim() && !/^(?:null|none|nothing)\.?$/i.test(x[k].trim()) ? { [k]: line(x[k], n) } : {});
    // whoever did it doesn't work it out: they own up, and it is out
    const ownsUp = w => (!w || theirs(`${w.what || ""} ${w.who || ""}`) ? null : w.how === "somebody" && by.some(n => sameName(n, w.who)) ? { ...w, how: "obvious", who: undefined } : w), ends = ownsUp(readWay(x.end, { you })), left = ownsUp(readWay(x.left, { away: true, you }));
    out[i] = { is: "mystery", answer, clues, ...(to ? { back: { kind: to.kind, id: to.id, name: to.name } } : {}), ...(strangerIn(x.why, [rows[i].ask, ...rows[i].asks, answer, ...by, at?.name, at?.text, ...clues.map(c => `${c.what} ${c.where || ""}`)].join(" . "), people) ? {} : s("why", 220)), ...(theirs(x.herring) ? {} : herringOf(s("herring", 240).herring, theirs(x.really) ? "" : s("really", 240).really)), ...(ends?.what ? { end: ends.what } : {}), ...(ends && ends.how !== "found" ? { ending: ends.how, ...(ends.who ? { endWho: ends.who } : {}) } : {}), ...(left ? { left } : {}), ...(by.length ? { by } : {}) };
  }
  return out;
}
/** …and put on file. Its beats begin now: it isn't blamed for the tellings before anybody knew. Changes the character; returns a line for each, for the log. */
export function fileCases(character, rows, cases, { day = null, quests = null } = {}) {
  // a question is only held against itself when nothing at all came back: with two files written out, the others are waiting their turn
  const files = arr(character.caseFiles), lines = [], none = !arr(cases).some(Boolean), miss = r => { r.tries = (r.tries || 0) + 1; if (r.tries >= CASE.tries) r.is = "mood"; };
  const names = nameStems(character); let n = files.reduce((m, r) => Math.max(m, r.filed || 0), 0), may = leanOf(character).may;
  rows.forEach((r, i) => {
    const c = cases?.[i]; if (!files.includes(r) || r.is || r.over || c?.is === "same") return;
    if (!c) { if (none) miss(r); return; }
    if (c.is !== "mystery") { r.is = c.is; lines.push({ id: r.id, ask: r.ask, is: c.is }); return; }
    if (!answersIt(r.ask, c.answer) && !r.again) { r.again = 1; lines.push({ id: r.id, ask: r.ask, is: "again" }); return; }   // CCODE-893: an answer to another question is asked for once more
    const t = openCases(character).find(o => sameAnswer(o.answer, c.answer, names)); if (t) { cases[i] = { is: "same", as: t.id }; return; }
    const p = isBigger(c) ? null : partOf(c.answer, openCases(character), names, quests); if (p) c.back = { ...p.back };   // CCODE-842 · CCODE-883: and never a story that is over
    // ⛔ CCODE-841: one more than may lead to the plot is sent back, once. If it comes back the same it plainly does, and it stays: a lean, and not a wall
    if (isBigger(c) && may <= 0 && !r.bent) { r.bent = 1; lines.push({ id: r.id, ask: r.ask, is: "bent", to: c.back.name }); return; }
    may = isBigger(c) ? may - 1 : CASE.run; delete r.bent;
    Object.assign(r, c, { beats: 0, since: day, filed: ++n }); delete r.tries; delete r.again; lines.push({ id: r.id, ask: r.ask, is: "mystery", to: r.back?.name || null, ...(isBigger(r) ? { bigger: true } : {}), why: r.why || null });
  });
  rows.forEach((r, i) => {
    const c = cases?.[i]; if (c?.is !== "same" || !files.includes(r) || r.is || r.over) return;
    const t = typeof c.as === "string" ? files.find(x => x.id === c.as) : rows[c.as];
    if (t && t !== r && !t.is && !t.over && rows.includes(t)) return;   // CCODE-927: "the same as" one that is waiting its turn waits with it, and nothing is held against it
    if (!t || t === r || t.over || t.is !== "mystery") { miss(r); return; }
    t.asks = [...new Set([...t.asks, ...r.asks])].slice(-8); t.on = t.on || r.on; t.seen = Math.max(t.seen ?? 0, r.seen ?? 0); character.caseFiles = character.caseFiles.filter(x => x !== r); lines.push({ id: r.id, ask: r.ask, is: "same", to: t.id });
  });
  return lines;
}

// ── WHAT THE GM IS TOLD ──
const clueLine = (r, found) => r.clues.map((c, i) => [c, i + 1]).filter(([c]) => !!c.found === found).map(([c, n]) => `${n}) ${bare(found ? c.what : seenOnly(c.what))}${c.where ? ` [${bare(c.where)}]` : ""}`).join("; ");
/** ⛔ CCODE-853 (the one list §1.4; spec §18: "the keeper can hand the GM the parts the player has earned") — A GM THAT HOLDS THE ANSWER LEAKS IT. The GM is
 *  given what it needs to place the clues: what is still to be found and where, what has been, what points the wrong way, where it leads. The answer itself is
 *  earned when every clue has been found, or comes out with the case's own end (`closeForGM`). Pure. */
const earned = r => !(r.clues || []).some(c => !c.found);
const answerLine = (r, head = "  THE ANSWER, which every clue found now shows") => earned(r) && r.answer ? `${head}: ${r.answer}` : null;
/** The one that ends in this telling, if any: the first whose beats are gone and that the scene still has open. Pure. */
export const closingNow = (character, { quests = null } = {}) => openCases(character).find(r => r.on && spent(r, { quests })) || null;
/** WHAT LIES BEHIND THE OPEN QUESTIONS, for the GM alone. The scene's own first, with the ones that belong here (`at`, `people`); then a line each for ones left lying elsewhere, and for those whose trail went cold here. Null when there are none. Pure. */
export function casesForGM(character, { quests = null, aside = null, at = null, people = [] } = {}) {
  const ends = closingNow(character, { quests }), open = openCases(character).filter(r => r !== ends), held = r => heldHere(r, { at, people }), on = open.filter(r => r.on), back = open.filter(r => !r.on && held(r)), here = [...on, ...back].slice(0, CASE.told), away = open.filter(r => !r.on && !held(r)).slice(-CASE.aside), cold = coldCases(character).filter(r => held(r) && !(r.heard < CASE.heard)).slice(-CASE.aside); if (!here.length && !away.length && !cold.length) return null;
  return [aside && `⛔ ${aside}`, ...here.map(r => [`- ${r.id} · ${r.on ? "" : `left ${r.at === at ? "here" : "open"}${r.seen != null ? ` on day ${r.seen}` : ""}, and nobody has found out since · `}"${r.ask}" · ${r.back ? `it leads to: ${r.back.name}` : "it is its own, and small"} · ${leftOf(r) === 1 ? "one telling" : `${leftOf(r)} tellings`} left`, answerLine(r), clueLine(r, false) && `  STILL TO BE FOUND: ${clueLine(r, false)}`, clueLine(r, true) && `  FOUND: ${clueLine(r, true)}`, r.herring && `  POINTS THE WRONG WAY: ${earned(r) ? `${r.herring}${r.really ? ` What it really is: ${r.really}` : ""}` : seemingOf(r.herring)}`].filter(Boolean).join("\n")),
    ...away.map(r => `- ${r.id} · left lying: "${r.ask}".${answerLine(r, " THE ANSWER, which every clue found shows") || ""}`),
    ...cold.map(r => `- ${r.id} · cold since day ${r.cold}: "${r.ask}". Nobody has the answer, and you don't make one up.${clueLine(r, false) ? ` WHAT WOULD OPEN IT AGAIN, if they look there: ${clueLine(r, false)}` : ""}`)].filter(Boolean).join("\n");
}
/** WHAT BECAME OF WHAT THEY LEFT: the world's own ends, to be met once. Null when there are none. Pure. */
export function caseNewsForGM(character, { at = null, people = [], day = null, regionOf = null, placeName = id => id } = {}) {
  const you = youOf(character), rows = untoldCases(character, { at, people, day, regionOf }); if (!rows.length) return null;
  const say = { cold: r => `THE TRAIL IS COLD since day ${r.cold}. ${r.coldHow || "There is nothing more to see where it was left."} ⛔ Nobody has the answer, and you don't tell it.${clueLine(r, false) ? ` If ${you} looks again, one of these opens it: ${clueLine(r, false)}` : ""}`,
    overtaken: r => `OVERTAKEN on day ${r.over.day}: ${r.over.how || "it matters no more."} ${you} finds it so. The answer needn't be told: ${r.answer}`,
    obvious: r => `IT CAME OUT BY ITSELF on day ${r.over.day}: ${r.over.how || r.answer} Everybody here knows, and somebody says it in passing. THE ANSWER: ${r.answer}`,
    somebody: r => `${String(r.over.who || "somebody").toUpperCase()} WORKED IT OUT on day ${r.over.day}. ${r.over.how || ""} ${you} hears it as news or rumour, from somebody with a name. THE ANSWER: ${r.answer}` };
  return rows.map(r => `- ${r.id} · "${r.ask}"${r.at ? `, left at ${[r.room, placeName(r.at)].filter(Boolean).join(", ")}` : ""}${r.seen != null ? ` on day ${r.seen}` : ""}. ${say[endedBy(r)]?.(r) || ""}`).join("\n");
}
/** …and the one whose time is up. Pure. */
export function closeForGM(character, { quests = null, way = null } = {}) {
  const r = closingNow(character, { quests }); if (!r) return null;
  const you = youOf(character), does = { cold: `Let the trail stop in this telling, as the world's doing. ⛔ Don't tell the answer, and don't let ${you} think there is more to be had here today. Then emit threadOps "closed" with id "${r.id}"`,
    overtaken: `In this telling something happens that makes it matter no more. The answer may be told or not. Then emit threadOps "answered" with id "${r.id}" and "how"`, obvious: `In this telling it comes out by itself, in front of everybody. Then emit threadOps "answered" with id "${r.id}" and "how"`,
    somebody: `In this telling ${you} hears that ${r.endWho || "somebody else"} has worked it out, and what it was, from somebody with a name. Then emit threadOps "answered" with id "${r.id}" and "how"` }[r.ending] || `Bring it out in this telling, so that nobody has to guess: found, overheard, or owned up to. Then emit threadOps "answered" with id "${r.id}" and "how"`;
  return `${r.id} · "${r.ask}"\n${r.ending === "cold" ? "" : `THE ANSWER: ${r.answer}\n`}${r.end ? `HOW IT ${r.ending === "cold" ? "STOPS" : "COMES OUT"}, if nothing better offers: ${r.end}\n` : ""}${does}, leave it off the scene's \`threads\`, and open no new question in its place.${way ? ` One of the choices goes back to ${way.title}${way.objective ? `: ${bare(way.objective)}` : ""}.` : ""}`;
}
/** What the check after a telling holds as the GM's alone. Not the one that is meant to come out; one that goes cold isn't. Pure. */
export const caseSecrets = (character, { quests = null, but = [] } = {}) => { const ends = closingNow(character, { quests }); return openCases(character).filter(r => r.on && (r !== ends || r.ending === "cold") && !but.includes(r.id)).slice(0, 3).map(r => ({ text: line(`What lies behind "${r.ask}", and ${youOf(character)} doesn't know: ${bare(r.answer)}.`, 420), day: r.since ?? null, tense: "is", secret: true, from: "case", at: null, told: true })); };
/** CCODE-838: the open questions with this person in the answer, where the question leads to a quest or an arc: they had a hand in what the character is looking into. Pure. */
export const behindWhat = (character, person) => openCases(character).filter(r => isBigger(r) && person?.name && arr(r.by).some(n => sameName(n, person.name)));   // CCODE-838: whose hand is in what the character is looking into, where that leads to a quest or an arc
/** What this person did or keeps hidden, as their own mind is told it. Pure. */
export const caseOf = (character, person) => [...openCases(character), ...coldCases(character)].filter(r => person?.name && arr(r.by).some(n => sameName(n, person.name))).slice(-2).map(r => r.answer);

// ── WHAT THE TELLING DID WITH IT ──
/** A clue was shown, or the answer came out. ⛔ A clue that isn't on the file is refused, and the GM hears why: it can be told, and it proves nothing. Changes the character; returns `{note}` or `{refused}`. */
export function settleCase(character, u, { day = null, told = null } = {}) {
  const op = String(u?.op || "").toLowerCase(), id = String(u?.id || "").trim().toLowerCase(), r = arr(character?.caseFiles).find(x => x.id === id && x.is === "mystery") || null;
  if (!r) return { refused: `threadOps "${op || "?"}" named no question that has a file${id ? ` (there is no ${line(id, 12)})` : ""}. Use an id from WHAT LIES BEHIND THE OPEN QUESTIONS, or send nothing.` };
  const untold = r.heard != null && r.heard < CASE.heard, ends = /^(?:answered|answer|solved|closed?|resolved?)$/.test(op);
  if (untold && ends && (r.over || /^close/.test(op))) { r.heard = CASE.heard; return { note: `they have heard what became of it: ${r.ask}` }; }
  if (r.over) return { note: `that is answered already: ${r.ask}` };
  if (ends && r.ending === "cold" && /^close/.test(op) && r.cold == null) { r.cold = day ?? 0; if (r.end) r.coldHow = r.end; r.on = false; return { note: `gone cold: ${r.ask}`, closed: r }; }
  if (ends) { delete r.cold; r.over = { day, by: "told", how: line(u.how || r.end || r.answer, 240) }; r.on = false; return { note: `answered: ${r.ask}`, closed: r }; }
  if (op !== "clue") return { refused: `threadOps has "clue", "answered" and "closed", and not "${line(op, 20)}".` };
  const c = r.clues[Number(u.clue) - 1]; if (!c) return { refused: `${r.id} has clues 1 to ${r.clues.length}, and what you told isn't one of them. It stays in the telling and proves nothing. Next time show one that is on the file.` };
  if (c.found != null) return { note: `found already: ${c.what}` };
  const seen = typeof told === "string" && told.trim() ? shownIn(c.what, told) : { shown: true };   // CCODE-887
  if (!seen.shown) return { unshown: true, refused: `${r.id} clue ${Number(u.clue)} is still to be found: ${seen.denied ? `the telling said it wasn't so ("${line(seen.said, 140).replace(/^["“]+|["”]+$/g, "")}")` : "the telling didn't show it"}. It is found when a telling shows it as it is, and not before.` };
  if (r.cold != null) takeUp(r), r.on = true;
  c.found = day ?? 0; return { note: `found: ${c.what}`, clue: c };
}
/** ⛔ CCODE-887 (Aevi's P108/F296) — A CLUE IS FOUND WHEN THE TELLING SHOWS IT. m45's "a second voice at the sill… also counting" was marked found on day 5 by the telling in which Sol says "That isn't a voice": the
 *  storyteller's word was the whole of it. Now its words have to be in the telling: at least two of them, or all it has if fewer (a name doesn't count, nor a small word), and none of them said not to be so wherever it comes. A clue
 *  written as "whether…" is shown by an answer either way. `{shown, denied, said}`. Pure. */
const NOT_WORD = /^(?:not|no|never|nothing|none|nobody|neither|nor|without|isn['’]t|wasn['’]t|aren['’]t|weren['’]t|doesn['’]t|didn['’]t|don['’]t|can['’]t|cannot|couldn['’]t|won['’]t|hasn['’]t|hadn['’]t|haven['’]t)$/i;
const SMALL_WORDS = new Set("whether what which where when while with without from into onto upon about that this these those there their theirs them they have been being were does done would could should will some more most much many each every other same just very even like such here your yours only also still then than again before after under over once ever never across along something someone anything".split(" "));
const wordsOf = s => String(s || "").split(/[^\p{L}'’-]+/u).filter(Boolean), lowOf = w => w.replace(/['’]s$/i, "").replace(/['’]/g, "").toLowerCase(), notBefore = (ws, i) => ws.slice(Math.max(0, i - 3), i).some(p => NOT_WORD.test(p));
const keysOf = s => { const ws = wordsOf(s); return [...new Set(ws.map((w, i) => { const x = w.replace(/['’]s$/i, ""); return x.length < 4 || SMALL_WORDS.has(lowOf(x)) || /^\p{Lu}/u.test(x) || notBefore(ws, i) ? null : lowOf(x).slice(0, 5); }).filter(Boolean))]; };
export function shownIn(clue, told) {
  const keys = keysOf(clue), either = /\b(?:whether|if)\b|\?\s*$/i.test(String(clue || "")); if (!keys.length) return { shown: true };
  const seen = new Map(); let said = null;   // each of its words: true while every time it is told it is said not to be so
  for (const sen of String(told || "").split(/(?<=[.!?]["”’']?)\s+|\n+/)) {
    const ws = wordsOf(sen);
    ws.forEach((w, i) => { const lo = lowOf(w), k = lo.length >= 4 && keys.find(k => lo.startsWith(k)); if (!k) return; const no = notBefore(ws, i); if (no && !said) said = sen.trim(); seen.set(k, (seen.get(k) ?? true) && no); });
  }
  const yes = [...seen.values()].filter(no => either || !no).length, no = either ? 0 : [...seen.values()].filter(Boolean).length, denied = no > 0;
  return { shown: !denied && yes >= Math.min(2, keys.length), denied, said: denied ? said : null };
}
/** ⛔ CCODE-893 (Aevi's P105/F293) — THE ANSWER IS TO THE QUESTION ASKED. m43, "what crosses the channel after dusk", was answered with Ysenkar's crossing at dawn, years back. An answer that speaks of another time of
 *  day than the one asked and not of that one is sent back once; if it comes back so again, it stands (as CCODE-841's lean does). Words aren't held to: "whose boots" is answered by a name. Pure. */
const TIMES_OF_DAY = [/\b(?:dusk|evening|twilight|sunset|sundown|nightfall|night|nights|tonight|after dark|midnight|moonrise)\b/i, /\b(?:dawn|morning|sunrise|daybreak|first light|daylight)\b/i, /\b(?:noon|midday|afternoon)\b/i];
export function answersIt(ask, answer) {
  const a = String(ask || ""), s = String(answer || ""), at = TIMES_OF_DAY.findIndex(t => t.test(a));
  return !(at >= 0 && !TIMES_OF_DAY[at].test(s) && TIMES_OF_DAY.some((t, i) => i !== at && t.test(s)));
}
/** ⛔ CCODE-886 (Aevi's P107/F295) — WHAT POINTS THE WRONG WAY, AND NOT WHAT IT REALLY IS. CCODE-853 took THE ANSWER out of what the storyteller is told, and the herring brought it back: all nine of Maren's
 *  ("…reads as injury and care, but it teaches Maren the language of incomplete closure"). A file written now keeps the two apart (`herring`, `really`); one written before is cut where it turns to the truth.
 *  Until every clue is in, the storyteller hears only how it seems. Pure. */
const TRUTH_STARTS = /^(?:the truth|in truth|in fact|truly|really|what (?:it|they|this|that) really|what matters|it is|it was|it['’]s|they are|they were|they do|they did|that is|this is|she (?:is|was|holds|knows)|he (?:is|was|holds|knows)|not\b|neither\b|instead\b)/i;
const TRUTH_TURN = /\s*(?:[,;:]\s*|\s*[—–]\s*|\s+-\s+)(?:but|yet|when|whereas|while|though)\s+(?:it|its|they|he|she|this|that|the|in|what)\b|\s*[—–]\s*(?:but\b|really\b|in fact\b|instead\b|(?:it|they|he|she) (?:is|are|was|were)\b)|\s*\b(?:really|truly|in truth|in fact|instead)\b/i;
export function seemingOf(text) {
  const s = String(text || "").trim(), kept = []; if (!s) return "";
  for (const sen of s.split(/(?<=[.!?]["”’']?)\s+(?=["“]?\p{Lu})/u)) { if (kept.length && TRUTH_STARTS.test(sen.trim().replace(/^["“]/, ""))) break; kept.push(sen); }
  let out = kept.join(" "); const m = TRUTH_TURN.exec(out); if (m && m.index > 12) out = out.slice(0, m.index);
  return out.replace(/[\s,;:—–-]+$/, "").replace(/([^.!?"”’'])$/, "$1.");
}
/** …and one the storyteller sent whole is parted here. */
const herringOf = (h, really = "") => { if (!h) return {}; const seems = seemingOf(h); return { herring: seems, ...(really ? { really } : seems.length < h.length - 8 ? { really: h } : {}) }; };
/** A clue still to be found is what is there; "—meaning it was bound to stay one cord short" is the answer. Pure. */
export const seenOnly = w => String(w || "").replace(/\s*(?:[,;]|[—–])\s*(?:meaning|which means|which shows|showing that|proving|which proves|that proves)\b[^.;]*/gi, "");
/** THE WAY BACK: the quest an answered question led to, or the one they were on. Pure. */
export function wayBack(quests, r = null) {
  const live = arr(quests).filter(q => q?.status === "active" && q.kind !== "journey" && q.title), q = live.find(q => r?.back?.kind === "quest" && q.id === r.back.id) || [...live].filter(q => arr(q.progress).length).sort((a, b) => String(b.startedAt || "").localeCompare(String(a.startedAt || "")))[0] || live[0]; if (!q) return null;
  return { id: q.id, title: q.title, objective: q.stages?.[q.stageIndex || 0]?.objective || null };
}
/** Whether any of these choices goes there. Pure. */
export function offersWay(choices, way) { if (!way) return true; const want = new Set(stems(`${way.title} ${way.objective || ""}`)); return arr(choices).some(c => stems(`${c?.label || ""} ${c?.why || ""}`).filter(k => want.has(k)).length >= Math.min(2, want.size)); }

// ── ASKING ──
/** Nobody waits for it, and a question with no answer yet is simply asked again after the next telling. */
export async function askCases(character, rows, acting, record, ask = {}, { call = callClaude, wait = CASE.wait_ms, clock = () => Date.now() } = {}) {
  const at = clock(); let meta = null, timer = null;
  const done = x => ({ ms: clock() - at, read: meta?.usage ? (meta.usage.input_tokens || 0) + (meta.usage.cache_creation_input_tokens || 0) + (meta.usage.cache_read_input_tokens || 0) : 0, wrote: meta?.usage?.output_tokens || 0, ...(meta?.stop_reason === "max_tokens" ? { cut: true } : {}), ...x });
  try {
    const { system, user } = caseAsk(character, rows, acting, record, ask);
    const raw = await Promise.race([call([{ role: "user", content: user }], { task: "case-file", system, onMeta: m => { meta = m; } }), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`no answer in ${Math.round(wait / 1000)} seconds`)), wait); })]), shape = shapeOf(raw, rows.length);
    const cases = readCases(raw, rows, acting, { you: character?.name, others: playedByOthers(character), people: Object.values(character?.npcRegistry || {}).map(p => p?.name).filter(Boolean), own: arr(ask.company).filter(c => c.own).map(c => c.name) }); if (cases) return done({ cases, shape });
    return done({ cases: rows.map(() => null), shape, error: meta?.stop_reason === "max_tokens" ? `the answer was cut off at ${meta.usage?.output_tokens || "its"} tokens, with no file finished` : "the answer had no files in it" });   // it was asked and paid for, so it counts as a try (a call that never came back doesn't)
  } catch (err) { return done({ cases: null, error: smartClamp(String(err?.message || err), 160) }); } finally { clearTimeout(timer); }
}
// ── WHAT THE SCENE ANSWERED ──
/* ⛔ CCODE-929 (Aevi's P160/F385): "Still open here" at Wellspring was four questions Session 64 had answered. The storyteller tells the answer and takes the question off its list without saying so, and a question
 * off the list waits, as it should: most of them are only resting. So when a scene ends, the questions open at that place that haven't been held against the tellings yet are, once. One small call, on the case
 * file's own model and row at the door, and nobody waits for it; an answer counts only with words copied out of a telling, as "how it ended" does. One the tellings don't settle stays open, and is not asked again. */
const flatT = s => String(s || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[*_]/g, "").replace(/\s+/g, " ").trim(), bareT = s => flatT(s).replace(/^["'.,;:!? …-]+|["'.,;:!? …-]+$/g, "");
const toldText = t => line(t?.narration, 1500);
/** Which questions to hold against `told` (the tellings, the last one last): open at `at`, not held yet, and opened no earlier than the first of those tellings, so that what answered it is in front of the call. The newest few. Pure. */
export function toldCandidates(character, { at = null, told = [] } = {}) {
  const t = arr(told).filter(x => x?.narration), days = t.map(x => x.day).filter(d => d != null);
  if (!at || !t.length) return [];
  const from = days.length ? Math.min(...days) : null;
  return openCases(character).filter(r => r.at === at && r.held == null && (from == null || (r.day ?? from) >= from)).slice(-CASE.ask);
}
export function toldAsk(character, rows, told, { day = null } = {}) {
  const you = youOf(character);
  const system = `You read a story as it was told to ${you}, and say whether it has answered some questions it left open. You change nothing and you add nothing.
For each question, "came" is:
"answered": a telling answers it as it is asked: what happened, what it was, or what somebody chose or did. For a choice, the telling has to show it made: somebody saying they will, or might, answers nothing.
"open": the tellings don't settle it. This is the answer whenever you would have to guess.
For "answered" you must show it: the number of ONE telling, and words copied exactly out of it, at least four in a row. "how" is the answer, in one plain sentence of at most 20 words.
Reply with one JSON object and nothing else: {"told": [{"n": 1, "came": "answered", "line": 3, "words": "words copied out of telling 3", "how": "…"}, {"n": 2, "came": "open"}]}`;
  const user = [`${day != null ? `IT IS day ${day}.\n` : ""}THE QUESTIONS:\n${rows.map((r, i) => `${i + 1}. ${r.ask}${r.day != null ? ` (first asked on day ${r.day})` : ""}`).join("\n")}`,
    `\nTHE TELLINGS, the last one last:\n${told.map((t, i) => `${i + 1}. ${t.day != null ? `(day ${t.day}) ` : ""}${t.player ? `${you} chose: ${line(t.player, 160)} → ` : ""}${toldText(t)}`).join("\n")}`].join("\n");
  return { system, user };
}
/** The answer, held against the tellings: one `{words, how, of}` for each question the tellings answered, null for the rest. `dropped` says what wasn't taken. Null when there is no answer in it. Pure. */
export function readTold(raw, rows, told) {
  let o = raw; if (typeof raw === "string") { try { o = parseLooseJSON(raw); } catch { return null; } }
  if (!Array.isArray(o?.told)) return null;
  const out = rows.map(() => null), dropped = [], texts = told.map(t => flatT(toldText(t)));
  for (const x of o.told) {
    const i = Number(x?.n) - 1; if (!rows[i] || out[i] || !/^answer/i.test(String(x?.came || "").trim())) continue;
    const words = bareT(x.words), n = Number(x.line) - 1, has = j => !!texts[j] && texts[j].includes(words), all = texts.map((_, j) => j).filter(has);
    const j = words.split(" ").length < 4 ? -1 : has(n) ? n : all.length === 1 ? all[0] : -1;   // the words are exact and the number is not: they are in one telling only, so that is the one
    if (j < 0) { dropped.push({ id: rows[i].id, why: words.split(" ").length < 4 ? "too few words to show it" : "those words aren't in a telling" }); continue; }
    out[i] = { words: line(x.words, 240), how: line(x.how || x.words, 200), of: told[j].day ?? null };
  }
  return { told: out, dropped };
}
/** What was read is written down: each one asked is held, once, and one a telling answered is over, told. Changes the character; returns the ones that closed. */
export function closeTold(character, rows, told, { day = null } = {}) {
  const closed = [];
  rows.forEach((r, i) => {
    if (!arr(character?.caseFiles).includes(r)) return;
    r.held = day ?? 0;
    const t = told?.[i]; if (!t || r.over) return;
    delete r.cold; delete r.heard; r.on = false; r.over = { day: t.of ?? day, by: "told", how: t.how, read: t.words }; closed.push(r);
  });
  return closed;
}
/** Ask. Nobody waits for it, and one that isn't answered leaves everything as it was, to be asked when the next scene ends. */
export async function askTold(character, rows, told, { day = null } = {}, { call = callClaude, wait = CASE.wait_ms, clock = () => Date.now() } = {}) {
  const at = clock(); let meta = null, timer = null;
  const done = x => ({ ms: clock() - at, read: meta?.usage ? (meta.usage.input_tokens || 0) + (meta.usage.cache_creation_input_tokens || 0) + (meta.usage.cache_read_input_tokens || 0) : 0, wrote: meta?.usage?.output_tokens || 0, ...(meta?.stop_reason === "max_tokens" ? { cut: true } : {}), ...x });
  try {
    const { system, user } = toldAsk(character, rows, told, { day });
    const raw = await Promise.race([call([{ role: "user", content: user }], { task: "case-file", system, maxTokens: 200 + 120 * rows.length, onMeta: m => { meta = m; } }), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`no answer in ${Math.round(wait / 1000)} seconds`)), wait); })]);
    const r = readTold(raw, rows, told);
    return r ? done(r) : done({ told: null, dropped: [], error: meta?.stop_reason === "max_tokens" ? "the answer was cut off" : "the answer had no list in it" });
  } catch (err) { return done({ told: null, dropped: [], error: smartClamp(String(err?.message || err), 160) }); } finally { clearTimeout(timer); }
}
/** …and its log, beside the case files' own: how often a scene's questions were held, how many the tellings had answered, and what it cost. Returns it. */
export function noteTold(log, r, closed, { day = null, asked = 0, at = new Date().toISOString() } = {}) {
  const l = noteCases(log, { closed, day }), s = l.scenes = { asked: 0, questions: 0, answered: 0, dropped: 0, failed: 0, ms: 0, read: 0, wrote: 0, ...l.scenes };
  s.asked++; s.questions += asked; s.answered += closed.length; s.dropped += arr(r?.dropped).length; s.ms += r?.ms || 0; s.read += r?.read || 0; s.wrote += r?.wrote || 0;
  if (r?.error) { s.failed++; s.error = r.error; s.errorAt = at; } else delete s.error;
  return l;
}

/** The log, on the save, for Machine and the test report. ⛔ It says where each one leads and why, and never its answer. Returns it. */
export function noteCases(log, { r = null, lines = [], closed = [], clues = 0, loose = 0, day = null, at = new Date().toISOString() } = {}) {
  const l = Object.assign(log || {}, { since: at, asked: 0, failed: 0, cut: 0, mystery: 0, back: 0, owed: 0, mood: 0, same: 0, bent: 0, clues: 0, loose: 0, answered: 0, letGo: 0, left: 0, cold: 0, moved: 0, ms: 0, read: 0, wrote: 0, log: [], ...log });
  if (r) { l.asked++; l.ms += r.ms || 0; l.read += r.read || 0; l.wrote += r.wrote || 0; if (r.cut) l.cut++; if (r.shape) l.shapes = [...arr(l.shapes), { at, day, wrote: r.wrote || 0, ms: r.ms || 0, ...(r.cut ? { cut: true } : {}), ...r.shape }].slice(-6); if (r.error) { l.failed++; l.error = r.error; l.errors = [...(l.errors || []), { at, day, error: r.error }].slice(-5); } else delete l.error; }
  for (const x of lines) { l[x.is]++; if (x.bigger) l.back++; }
  l.clues += clues; l.loose += loose;
  for (const c of closed) l[{ told: "answered", left: "left", cold: "cold", overtaken: "moved", obvious: "moved", somebody: "moved" }[endedBy(c)] || "letGo"]++;
  l.log = [...l.log, ...lines.map(x => ({ day, ...x })), ...closed.map(c => ({ day, id: c.id, ask: c.ask, is: "over", by: endedBy(c), beats: c.beats }))].slice(-CASE.log);
  return l;
}
