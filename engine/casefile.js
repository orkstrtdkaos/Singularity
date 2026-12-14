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
 * ⛔ A QUESTION RUNS OUT OF BEATS, NOT OF TIME. A beat is a telling that still lists it. Walk away from it, and it waits; after some days it is let go.
 * ⛔ IT ENDS. When its beats are gone the next telling brings the answer out, and the story goes back to what it came from.
 */
import { callClaude, parseLooseJSON } from "./claude.js";
import { smartClamp } from "./namematch.js";
import { stems, rankTruths } from "./truth.js";

/** `own` and `back`: how many tellings a question has, by itself and when it leads to something bigger. `nags`: how often the GM is asked to end it. `wait`: the days one is left lying before it is let go. `told`: how many files the GM is shown. */
export const CASE = { own: 6, back: 12, nags: 3, wait: 7, ask: 5, full: 2, told: 4, aside: 2, lines: 30, tries: 3, kept: 40, log: 30, wait_ms: 60000 };   // ask: how many questions one call sees. full: how many of them it writes a file for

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
  return both.length >= Math.min(2, s.size) && both.length / s.size >= 0.6 && (!plain.length || both.some(k => !names.has(k)));
}
export const openCases = character => arr(character?.caseFiles).filter(r => r.is === "mystery" && !r.over);
/** It leads to something bigger than the people in front of them. Pure. */
export const isBigger = r => ["quest", "arc"].includes(r?.back?.kind);
export const budgetOf = r => (isBigger(r) ? CASE.back : CASE.own);
export const leftOf = r => Math.max(0, budgetOf(r) - (r?.beats || 0));
/** It has run its course: its beats are gone, or what it led to is over. Pure. */
export const spent = (r, { quests = null } = {}) => r?.is === "mystery" && !r.over && (leftOf(r) <= 0 || (r.back?.kind === "quest" && Array.isArray(quests) && !quests.some(q => q.id === r.back.id && q.status === "active")));

/** AFTER A TELLING: what it left open is held against what is on file. One that is still there has spent a beat. One that isn't waits. One nobody has come back to for days is let go, and so is one the GM was asked to end and didn't.
 *  Changes the character; returns `{fresh, strike, closed}`: the questions with no file yet, the ones on the list that are over (so they come off it), and what was let go now. */
export function keepOpen(character, threads, { day = null, quests = null } = {}) {
  const files = character.caseFiles || (character.caseFiles = []), names = nameStems(character), strike = [], closed = [], seen = new Set(), asked = closingNow(character, { quests });
  for (const t of arr(threads)) {
    const ask = textOf(t); if (!ask) continue;
    const row = files.find(r => !r.over && r.asks.some(a => sameAsk(a, ask, names))) || files.find(r => r.over && r.asks.some(a => sameAsk(a, ask, names)));
    if (row?.over) { strike.push(t); continue; }
    if (row) { if (!row.asks.includes(ask)) row.asks = [...row.asks, ask].slice(-8); row.ask = ask; seen.add(row); continue; }
    character._caseNo = Math.max(character._caseNo || 0, ...files.map(r => Number(String(r.id).slice(1)) || 0)) + 1;   // a number is never given twice: the log goes by it
    const made = { id: `m${character._caseNo}`, ask, asks: [ask], day, beats: 0 }; files.push(made); seen.add(made);
  }
  if (asked && !asked.over && !seen.has(asked)) seen.add(asked), asked.gone = true;   // the GM was asked to end it, and left it off the list without saying so: it ended
  const end = (r, by) => { r.over = { day, by }; r.on = false; closed.push(r); };
  for (const r of files) {
    if (r.over) continue;
    r.on = seen.has(r);
    if (r.gone) { delete r.gone; end(r, "told"); continue; }
    if (r.on) { r.seen = day; if (r.is === "mystery") r.beats++; if (r === asked && (r.nag = (r.nag || 0) + 1) >= CASE.nags) end(r, "let go"); }
    else if (r.is === "mystery" && day != null && r.seen != null && day - r.seen >= CASE.wait) end(r, "left");
  }
  // a question that went before it had a file needs none, and what was never a mystery is remembered only while it is about
  character.caseFiles = files.filter(r => r.over || r.is === "mystery" || r.on || (r.is && day != null && r.seen != null && day - r.seen < CASE.wait));
  const over = character.caseFiles.filter(r => r.over); if (over.length > CASE.kept) { const drop = new Set(over.slice(0, over.length - CASE.kept)); character.caseFiles = character.caseFiles.filter(r => !drop.has(r)); }
  return { fresh: freshCases(character), strike, closed };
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
/** How many of the last few led to something bigger. Pure. */
export function leanOf(character) { const l = arr(character?.caseFiles).filter(r => r.is === "mystery").sort((a, b) => (a.filed ?? 0) - (b.filed ?? 0)), last = l.slice(-3); return { of: l.length, back: l.filter(isBigger).length, run: last.length === 3 && last.every(isBigger) }; }

/** Everything on record that bears on these questions, the GM's own lines too: the file may go against none of it. Pure. */
export function recordOfCase(character, rows, { secrets = [], locationId = null, placeName = id => id } = {}) {
  const words = rows.map(r => r.asks.join(" . ")).join(" . "), seen = new Set();
  return [...arr(secrets), ...rankTruths(character, { words, locationId, placeName }).filter(t => t.hits > 0 || t.day != null).slice(0, CASE.lines)].filter(t => t?.text && !seen.has(t.text) && seen.add(t.text)).slice(0, CASE.lines + 6).sort((a, b) => (a.day ?? -1) - (b.day ?? -1)).map(t => ({ day: t.day ?? null, text: line(t.text, 300), secret: !!t.secret }));
}
/** The question. `beats`: the tellings so far, the story's own rows. Pure. */
export function caseAsk(character, rows, acting, record, { beats = [], day = null, place = "", lean = leanOf(character), open = openCases(character), ratingLine = "" } = {}) {
  const you = youOf(character), known = open.filter(r => !rows.includes(r));
  const system = `You keep the answers in a story that is made up as it is told. It is told to ${you}. The storyteller has left something open, and nobody has decided what lies behind it. You decide, now and once. From here on the storyteller works from what you write, and ${you} never sees it.
For each open question, "is" is one of these:
"mystery": something happened, or somebody did or hides something, and there is an answer to find.
"owed": something promised, arranged, or still to be done. That is kept elsewhere. Write nothing more for it.
"mood": a feeling, a look, a danger in the air, or a choice somebody hasn't made. Write nothing more for it.
"same": the answer to another one here, or to one that has a file already, answers this one too. Say which in "as": its number, or its id. Use it whenever one act lies behind both: one good answer is better than three.
⛔ Write out at most ${CASE.full === 2 ? "TWO" : CASE.full} mysteries in full: the ones the others hang on. Put every other question that their answer covers down as "same". A mystery you have no room for is "later": you will be asked about it again, with these answers in front of you.
For a mystery:
- "to": where it leads. The number of ONE of the things acting on ${you}, when its answer is honestly a part of that thing's answer. Try the quests first, each of them: could this have been done because of that, or by somebody who is in it? Then what is brewing in the country. What a person wants comes last, and only if they aren't the one who did this. Null when it is its own: something small and ordinary, soon over. As a rule about two in three lead to something bigger, because a story is better for it; never every one, and not everybody is part of the plot.${lean.of ? ` So far ${lean.back} of ${lean.of} have.${lean.run ? " The last three all did, so this one is its own unless it plainly isn't." : ""}` : ""} Never bend what was told to make it lead there.
- "answer": what happened and who did it. At most 45 words, plain. Use people who are in the story already, wherever one of them will do. ⛔ It must fit EVERY line of the record and of the tellings. What somebody only said may be a mistake or a lie, and then your answer has to say why they said it.
- "because": why they did it: what they gain, fear or owe. One sentence. A deed with no reason is no answer.
- "by": the names of those who did it and of those who keep it hidden, as the record spells them, at most three. Empty if nobody did.
- "why": why it leads where it leads, or why it is its own. One line.
- "clues": three to five things still to be found, in the order that brings the answer nearer. "what" is something ${you} could see, hear or be told, and "where" is the place, the thing or the person it is with: near enough to reach. None of them has been told yet, and each points at your answer. The last one settles it.
- "herring": one thing already told or close by that points the wrong way, and what it really is. Null if there is none.
- "end": how the answer comes out if ${you} doesn't find it: somebody owns up, it is overheard, it turns up. One sentence. It leaves ${you} facing what it leads to, or free to go on.${ratingLine ? `\n${String(ratingLine).replace(/^#+\s*/, "").replace(/\s+/g, " ").trim()}` : ""}
Reply with one JSON object and nothing else: {"cases": [{"n": 1, "is": "mystery", "to": 2, "answer": "…", "because": "…", "by": ["…"], "why": "…", "clues": [{"what": "…", "where": "…"}], "herring": "…", "end": "…"}, {"n": 2, "is": "same", "as": 1}, {"n": 3, "is": "mood"}, {"n": 4, "is": "later"}]}`;
  const told = arr(beats).filter(b => b?.summary || b?.narration), full = new Set(told.filter(b => b.narration).slice(-3));
  const user = [`${day != null ? `IT IS day ${day}. ` : ""}${place ? `${you} is here: ${line(place, 300)}` : ""}`,
    `\nTHE OPEN QUESTIONS, as the storyteller wrote them down:\n${rows.map((r, i) => `${i + 1}. ${r.ask}${r.asks.length > 1 ? ` (before that: ${r.asks.filter(a => a !== r.ask).slice(-2).join("; ")})` : ""}`).join("\n")}`,
    known.length ? `\nTHESE HAVE A FILE ALREADY:\n${known.slice(-6).map(r => `${r.id}. ${r.ask} ANSWER: ${r.answer}`).join("\n")}` : "",
    `\nWHAT IS ACTING ON ${you.toUpperCase()} NOW:\n${acting.length ? acting.map((a, i) => `${i + 1}. ${a.kind === "quest" ? "A quest, " : a.mine ? `${you}'s own story, ` : a.kind === "arc" ? "In this country: " : ""}${a.kind === "arc" && !a.mine ? a.text : `${a.name}: ${a.text}`}`).join("\n") : "Nothing."}`,
    record.length ? `\nTHE RECORD:\n${record.map(l => `- ${l.day != null ? `(day ${l.day}) ` : ""}${l.text}${l.secret ? ` (${you} doesn't know)` : ""}`).join("\n")}` : "",
    told.length ? `\nTHE TELLINGS SO FAR, the last one last:\n${told.slice(-14).map(b => `- ${b.day != null ? `(day ${b.day}) ` : ""}${b.player ? `${you} chose: ${line(b.player, 160)} → ` : ""}${full.has(b) ? line(b.narration, 1500) : line(b.summary || b.narration, 320)}`).join("\n")}` : ""].filter(Boolean).join("\n");
  return { system, user };
}

// ── WHAT COMES BACK ──
const ISNT = { owed: "owed", promise: "owed", arranged: "owed", mood: "mood", feeling: "mood", choice: "mood" };
/** ⛔ CCODE-826 (Aevi's F228): what was finished in an answer that was cut off. Five files didn't fit in the room there was, the JSON never closed, and all of it was thrown away, the good files too. Reads whole entries of the list and stops at the one that breaks off. Pure. */
export function closedFiles(raw) {
  const s = String(raw || ""), from = s.indexOf("[", Math.max(0, s.indexOf('"cases"'))), out = []; if (from < 0 || !s.includes('"cases"')) return null;
  for (let i = from + 1, deep = 0, at = -1, quoted = false; i < s.length; i++) {
    const ch = s[i]; if (quoted) { if (ch === "\\") i++; else if (ch === '"') quoted = false; continue; }
    if (ch === '"') quoted = true;
    else if (ch === "{" || ch === "[") { if (!deep++) at = i; }
    else if (ch === "}" || ch === "]") { if (!deep) break; if (!--deep) { try { out.push(JSON.parse(s.slice(at, i + 1))); } catch { /* not one of ours */ } } }
  }
  return out.length ? { cases: out } : null;
}
/** The answer, one for each question, null where there is nothing that can be used. Pure. */
export function readCases(raw, rows, acting) {
  let o = raw; if (typeof raw === "string") { try { o = parseLooseJSON(raw); } catch { o = closedFiles(raw); } }
  if (!Array.isArray(o?.cases)) return null;
  const out = rows.map(() => null);
  for (const x of o.cases) {
    const i = Number(x?.n) - 1, is = String(x?.is || "").toLowerCase().trim(); if (!rows[i] || out[i]) continue;
    if (ISNT[is]) { out[i] = { is: ISNT[is] }; continue; }
    if (is === "same") { const as = /^m\d+$/i.test(String(x.as || "").trim()) ? String(x.as).trim().toLowerCase() : rows[Number(x.as) - 1] && Number(x.as) - 1 !== i ? Number(x.as) - 1 : null; if (as !== null) out[i] = { is: "same", as }; continue; }
    const what = line(x.answer, 380), because = typeof x.because === "string" ? line(x.because, 220) : "", answer = because && !what.includes(because) ? `${bare(what)}. ${because}` : what, clues = arr(x.clues).map(c => (typeof c === "string" ? { what: line(c, 200) } : { what: line(c?.what, 200), ...(c?.where ? { where: line(c.where, 120) } : {}) })).filter(c => c.what).slice(0, 5);
    if (answer.split(" ").length < 5 || clues.length < 2) continue;
    const at = acting[Number(x.to) - 1] || null, by = [].concat(x.by || []).filter(n => typeof n === "string" && n.trim() && !/^(?:null|none|nobody|no one)$/i.test(n.trim())).map(n => line(n, 80)).slice(0, 3), to = at?.kind === "want" && by.some(n => sameName(at.who, n)) ? null : at, s = (k, n) => (typeof x[k] === "string" && x[k].trim() && !/^(?:null|none|nothing)\.?$/i.test(x[k].trim()) ? { [k]: line(x[k], n) } : {});
    out[i] = { is: "mystery", answer, clues, ...(to ? { back: { kind: to.kind, id: to.id, name: to.name } } : {}), ...s("why", 220), ...s("herring", 240), ...s("end", 280), ...(by.length ? { by } : {}) };
  }
  return out;
}
/** …and put on file. Its beats begin now: it isn't blamed for the tellings before anybody knew. Changes the character; returns a line for each, for the log. */
export function fileCases(character, rows, cases, { day = null } = {}) {
  // a question is only held against itself when nothing at all came back: with two files written out, the others are waiting their turn
  const files = arr(character.caseFiles), lines = [], none = !arr(cases).some(Boolean), miss = r => { r.tries = (r.tries || 0) + 1; if (r.tries >= CASE.tries) r.is = "mood"; };
  let n = files.reduce((m, r) => Math.max(m, r.filed || 0), 0);
  rows.forEach((r, i) => {
    const c = cases?.[i]; if (!files.includes(r) || r.is || r.over || c?.is === "same") return;
    if (!c) { if (none) miss(r); return; }
    if (c.is !== "mystery") { r.is = c.is; lines.push({ id: r.id, ask: r.ask, is: c.is }); return; }
    Object.assign(r, c, { beats: 0, since: day, filed: ++n }); delete r.tries; lines.push({ id: r.id, ask: r.ask, is: "mystery", to: r.back?.name || null, ...(isBigger(r) ? { bigger: true } : {}), why: r.why || null });
  });
  rows.forEach((r, i) => {
    const c = cases?.[i]; if (c?.is !== "same" || !files.includes(r) || r.is || r.over) return;
    const t = typeof c.as === "string" ? files.find(x => x.id === c.as) : rows[c.as];
    if (!t || t === r || t.over || t.is !== "mystery") { miss(r); return; }
    t.asks = [...new Set([...t.asks, ...r.asks])].slice(-8); t.on = t.on || r.on; t.seen = Math.max(t.seen ?? 0, r.seen ?? 0); character.caseFiles = character.caseFiles.filter(x => x !== r); lines.push({ id: r.id, ask: r.ask, is: "same", to: t.id });
  });
  return lines;
}

// ── WHAT THE GM IS TOLD ──
const clueLine = (r, found) => r.clues.map((c, i) => [c, i + 1]).filter(([c]) => !!c.found === found).map(([c, n]) => `${n}) ${bare(c.what)}${c.where ? ` [${bare(c.where)}]` : ""}`).join("; ");
/** The one that ends in this telling, if any: the first whose beats are gone and that the scene still has open. Pure. */
export const closingNow = (character, { quests = null } = {}) => openCases(character).find(r => r.on && spent(r, { quests })) || null;
/** WHAT LIES BEHIND THE OPEN QUESTIONS, for the GM alone. The scene's own first, then a line each for ones left lying. Null when there are none. Pure. */
export function casesForGM(character, { quests = null, aside = null } = {}) {
  const ends = closingNow(character, { quests }), open = openCases(character).filter(r => r !== ends), here = open.filter(r => r.on).slice(0, CASE.told), away = open.filter(r => !r.on).slice(-CASE.aside); if (!here.length && !away.length) return null;
  return [aside && `⛔ ${aside}`, ...here.map(r => [`- ${r.id} · "${r.ask}" · ${r.back ? `it leads to: ${r.back.name}` : "it is its own, and small"} · ${leftOf(r) === 1 ? "one telling" : `${leftOf(r)} tellings`} left`, `  THE ANSWER: ${r.answer}`, clueLine(r, false) && `  STILL TO BE FOUND: ${clueLine(r, false)}`, clueLine(r, true) && `  FOUND: ${clueLine(r, true)}`, r.herring && `  POINTS THE WRONG WAY: ${r.herring}`].filter(Boolean).join("\n")),
    ...away.map(r => `- ${r.id} · left lying: "${r.ask}". THE ANSWER, if it comes up again: ${r.answer}`)].filter(Boolean).join("\n");
}
/** …and the one whose time is up. Pure. */
export function closeForGM(character, { quests = null, way = null } = {}) {
  const r = closingNow(character, { quests }); if (!r) return null;
  return `${r.id} · "${r.ask}"\nTHE ANSWER: ${r.answer}\n${r.end ? `HOW IT COMES OUT, if nothing better offers: ${r.end}\n` : ""}Bring it out in this telling, so that nobody has to guess: found, overheard, or owned up to. Then emit threadOps "answered" with id "${r.id}" and "how", leave it off the scene's \`threads\`, and open no new question in its place.${way ? ` One of the choices goes back to ${way.title}${way.objective ? `: ${bare(way.objective)}` : ""}.` : ""}`;
}
/** What the check after a telling holds as the GM's alone. Not the one that is meant to come out. Pure. */
export const caseSecrets = (character, { quests = null, but = [] } = {}) => { const ends = closingNow(character, { quests }); return openCases(character).filter(r => r.on && r !== ends && !but.includes(r.id)).slice(0, 3).map(r => ({ text: line(`What lies behind "${r.ask}", and ${youOf(character)} doesn't know: ${bare(r.answer)}.`, 420), day: r.since ?? null, tense: "is", secret: true, from: "case", at: null, told: true })); };
/** What this person did or keeps hidden, as their own mind is told it. Pure. */
export const caseOf = (character, person) => openCases(character).filter(r => person?.name && arr(r.by).some(n => sameName(n, person.name))).slice(-2).map(r => r.answer);

// ── WHAT THE TELLING DID WITH IT ──
/** A clue was shown, or the answer came out. ⛔ A clue that isn't on the file is refused, and the GM hears why: it can be told, and it proves nothing. Changes the character; returns `{note}` or `{refused}`. */
export function settleCase(character, u, { day = null } = {}) {
  const op = String(u?.op || "").toLowerCase(), id = String(u?.id || "").trim().toLowerCase(), r = arr(character?.caseFiles).find(x => x.id === id && x.is === "mystery") || null;
  if (!r) return { refused: `threadOps "${op || "?"}" named no question that has a file${id ? ` (there is no ${line(id, 12)})` : ""}. Use an id from WHAT LIES BEHIND THE OPEN QUESTIONS, or send nothing.` };
  if (r.over) return { note: `that is answered already: ${r.ask}` };
  if (/^(?:answered|answer|solved|closed?|resolved?)$/.test(op)) { r.over = { day, by: "told", how: line(u.how || r.end || r.answer, 240) }; r.on = false; return { note: `answered: ${r.ask}`, closed: r }; }
  if (op !== "clue") return { refused: `threadOps has "clue" and "answered", and not "${line(op, 20)}".` };
  const c = r.clues[Number(u.clue) - 1]; if (!c) return { refused: `${r.id} has clues 1 to ${r.clues.length}, and what you told isn't one of them. It stays in the telling and proves nothing. Next time show one that is on the file.` };
  if (c.found != null) return { note: `found already: ${c.what}` };
  c.found = day ?? 0; return { note: `found: ${c.what}`, clue: c };
}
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
    const raw = await Promise.race([call([{ role: "user", content: user }], { task: "case-file", system, onMeta: m => { meta = m; } }), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`no answer in ${Math.round(wait / 1000)} seconds`)), wait); })]);
    const cases = readCases(raw, rows, acting); if (cases) return done({ cases });
    return done({ cases: rows.map(() => null), error: meta?.stop_reason === "max_tokens" ? `the answer was cut off at ${meta.usage?.output_tokens || "its"} tokens, with no file finished` : "the answer had no files in it" });   // it was asked and paid for, so it counts as a try (a call that never came back doesn't)
  } catch (err) { return done({ cases: null, error: smartClamp(String(err?.message || err), 160) }); } finally { clearTimeout(timer); }
}
/** The log, on the save, for Machine and the test report. ⛔ It says where each one leads and why, and never its answer. Returns it. */
export function noteCases(log, { r = null, lines = [], closed = [], clues = 0, loose = 0, day = null, at = new Date().toISOString() } = {}) {
  const l = Object.assign(log || {}, { since: at, asked: 0, failed: 0, cut: 0, mystery: 0, back: 0, owed: 0, mood: 0, same: 0, clues: 0, loose: 0, answered: 0, letGo: 0, left: 0, ms: 0, read: 0, wrote: 0, log: [], ...log });
  if (r) { l.asked++; l.ms += r.ms || 0; l.read += r.read || 0; l.wrote += r.wrote || 0; if (r.cut) l.cut++; if (r.error) { l.failed++; l.error = r.error; } else delete l.error; }
  for (const x of lines) { l[x.is]++; if (x.bigger) l.back++; }
  l.clues += clues; l.loose += loose;
  for (const c of closed) l[c.over?.by === "told" ? "answered" : c.over?.by === "left" ? "left" : "letGo"]++;
  l.log = [...l.log, ...lines.map(x => ({ day, ...x })), ...closed.map(c => ({ day, id: c.id, ask: c.ask, is: "over", by: c.over?.by, beats: c.beats }))].slice(-CASE.log);
  return l;
}
