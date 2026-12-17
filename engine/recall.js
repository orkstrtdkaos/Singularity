// recall.js — RECALL: EACH PLAYER'S OWN STORY, HELD BY THEIR OWN GAME, FOR THE PARTY'S TELLING (CCODE-951; Aevi's `po/SPEC_party_cost.md` §3.3b)
// Erik, 12-16 18:58: "it seems like we could think through how to make this equally deep using the agent approach." With the scene's own copy (scenecopy.js), the
// storyteller of a party round never reads anybody's whole history. Each player's own game holds theirs instead, in a small stored prompt on Haiku, and answers for it:
//   job 1, at the seat: what from their story bears on this place, these people and this party (it is what they bring, in place of the filter's lines);
//   job 2, with each choice: what the storyteller must know from their past to tell this one act right, or nothing;
//   job 3, after each round: whether the telling went against their record. That one is continuity.js's check, run for the round (app.js `checkRound`).
// ⛔ IT POINTS AT ITS RECORD. Every entry it holds is numbered, and every line it gives names the entry it comes from. A line whose entry isn't there, or that shares no
//  name or word with it, is dropped and counted: it can't add a thing to anybody's history. ⛔ NOTHING WAITS ON IT. The filter stands in until it answers, a choice
//  goes to the table without it, and a round is never held for it.
import { callClaude, parseLooseJSON } from "./claude.js";
import { smartClamp } from "./namematch.js";
import { entriesOf } from "./scenecopy.js";

/** `history`: the most of their record it holds. `brief`/`recall`: lines and characters each job may give. `line`: one line. `told`: the last telling it is shown. */
export const RECALL = { history: 64000, briefLines: 24, recallLines: 3, line: 320, brief: 6000, recall: 600, told: 2400, wait: 25000 };

const arr = (x) => (Array.isArray(x) ? x : []);
const headOf = (text) => String(text || "").trimStart().split("\n")[0].replace(/^#+\s*/, "").trim();

/** ⛔ THEIR RECORD, NUMBERED: every entry of their own tier (the people they know, what they hold as so, what they were told, their codex, chronicle, quests, what
 *  they carry and their companion), in the order their own game writes it, each with a number to be pointed at. Up to `RECALL.history`: an entry that would not
 *  fit is left out whole, so it can't be pointed at either. → { text, entries: [{ n, text, head }] }. Pure. */
export function historyOf(sections, { most = RECALL.history } = {}) {
  const entries = [], parts = [];
  let size = 0;
  for (const s of arr(sections).filter(x => x.tier === 4)) {
    const [h, ...lines] = String(s.text).split("\n"), out = [];
    for (const e of entriesOf(lines)) {
      const body = e.join("\n").replace(/^\s+/, ""); if (!body.trim()) continue;
      const line = `[${entries.length + 1}] ${body}`;
      if (size + line.length + h.length + 2 > most) break;
      entries.push({ n: entries.length + 1, text: body, head: headOf(h) }); out.push(line); size += line.length + 1;
    }
    if (out.length) { parts.push(`${h}\n${out.join("\n")}`); size += h.length + 2; }
  }
  return { text: parts.join("\n\n"), entries };
}

const STOP = new Set(["their", "there", "about", "which", "would", "could", "should", "other", "these", "those", "where", "after", "before", "still", "being", "never", "always", "something", "somebody", "anybody", "nobody", "everything", "because", "while", "under", "again", "first", "since"]);
const wordsOf = (s) => new Set((String(s).toLowerCase().match(/\p{L}{5,}/gu) || []).filter(w => !STOP.has(w)));
const namesOf = (s) => new Set((String(s).match(/(?<![\p{L}])\p{Lu}[\p{L}'’-]{2,}/gu) || []).map(w => w.toLowerCase()));
/** Does the line say something of the entry it names: a name, or a word of five letters or more, that both have. Pure. */
export function sharesWith(line, entry) {
  const w = wordsOf(entry), n = namesOf(entry);
  for (const x of wordsOf(line)) if (w.has(x)) return true;
  for (const x of namesOf(line)) if (n.has(x) || w.has(x)) return true;
  return false;
}

/** What it is told it is, and what it may do. `name`: whose record. In the stored block, ahead of the record. Pure. */
export const recallRules = (name) => `You hold one player's story in a party game: ${name}'s own record, below, each entry numbered. Another model tells the party's story to all of them, and never reads this record. You answer it for ${name}.
You only point. Every line you give names the entry it comes from, by its number, and says only what that entry says: shorter, in the third person, and by name. You never add a thing the record doesn't hold, never guess, and never say what anybody should do.
Most of the record has no bearing on any one moment. Leave it out. An empty list is a good answer.
Reply with one JSON object and nothing else: {"lines": [{"from": the entry's number, "text": "at most 40 words"}]}`;

/** ⛔ JOB 1, AT THE SEAT: what from their story bears on this place, these people and this party. Pure. */
export function briefAsk(name, { place = "", party = [], people = [], told = "" } = {}) {
  return `THE PARTY IS NOW AT ${place || "a place the record may not name"}, together: ${arr(party).join(", ") || name}. THE PEOPLE OF THIS SCENE: ${arr(people).join(", ") || "nobody named yet"}.${told ? `\nWHAT WAS LAST TOLD THERE:\n${smartClamp(told, RECALL.told)}` : ""}
What from ${name}'s record bears on this place, these people, or the others of the party? A person here ${name} knows and how they stand, a promise or a debt, what ${name} holds as so about them or this place, a quest that touches here, something that happened here before. Reach as far as the record does: a promise made elsewhere to somebody standing here counts.
At most ${RECALL.briefLines} lines, the ones that matter most first.`;
}
/** ⛔ JOB 2, WITH A CHOICE: what the storyteller must know from their past to tell this one act right. Pure. */
export function recallAsk(name, { choice = "", told = "" } = {}) {
  return `${name} CHOOSES NOW: ${smartClamp(String(choice || "to wait and watch"), 400)}.${told ? `\nTHE LAST TELLING:\n${smartClamp(told, RECALL.told)}` : ""}
What must the storyteller know from ${name}'s record to tell this one act right: who the person they act on is to them, what was promised or owed, what they know that bears on it? Most choices need nothing, and then the list is empty.
At most ${RECALL.recallLines} lines.`;
}

/** ⛔ THE ANSWER, HELD AGAINST THE RECORD: a line is kept only when the entry it names is there and it shares a name or a word with it. `dropped` says what was not
 *  taken and why, so a Recall that invents shows up as a number. → { lines, dropped } or null when there is no list in it. Pure. */
export function readRecall(raw, entries, { most = RECALL.briefLines } = {}) {
  let o = raw; if (typeof raw === "string") { try { o = parseLooseJSON(raw); } catch { return null; } }
  if (!o || typeof o !== "object" || !Array.isArray(o.lines)) return null;
  const byN = new Map(arr(entries).map(e => [e.n, e])), lines = [], dropped = [];
  for (const x of o.lines) {
    const n = Number(x?.from), text = smartClamp(String(x?.text || "").replace(/\s+/g, " ").trim(), RECALL.line), e = byN.get(n), no = (why) => dropped.push({ from: x?.from ?? null, why });
    if (!text) { no("it said nothing"); continue; }
    if (!e) { no("it named no entry of the record"); continue; }
    if (!sharesWith(text, e.text)) { no("it shares nothing with the entry it names"); continue; }
    if (lines.some(l => l.text === text)) continue;
    if (lines.length >= most) { no("more lines than were asked for"); continue; }
    lines.push({ n, text });
  }
  return { lines, dropped };
}
/** The lines, as the storyteller reads them. Pure. */
export const linesText = (lines, cap) => smartClamp(arr(lines).map(l => `- ${l.text}`).join("\n"), cap);

/** ⛔ ASK IT: one job, against their record held in a stored block of its own. Never throws, and gives up after `wait`. → { text, lines, dropped, error, ms }. */
export async function askRecall(job, { name, history, ask }, { call = callClaude, wait = RECALL.wait, now = () => Date.now() } = {}) {
  const at = now(), most = job === "brief" ? RECALL.briefLines : RECALL.recallLines, cap = job === "brief" ? RECALL.brief : RECALL.recall;
  let timer = null;
  const done = (x) => ({ job, ms: now() - at, text: "", lines: [], dropped: [], ...x });
  if (!history?.entries?.length) return done({ error: "their record has nothing in it" });
  try {
    const raw = await Promise.race([call([{ role: "user", content: ask }], { task: "party-recall", systemBlocks: [{ text: recallRules(name) }, { text: history.text }] }),
      new Promise((_, no) => { timer = setTimeout(() => no(new Error(`no answer in ${Math.round(wait / 1000)} seconds`)), wait); })]);
    const r = readRecall(raw, history.entries, { most });
    return r ? done({ ...r, text: linesText(r.lines, cap) }) : done({ error: "the answer had no list in it" });
  } catch (err) { return done({ error: smartClamp(String(err?.message || err), 160) }); } finally { clearTimeout(timer); }
}

/** The count on the save, for Machine: how often it was asked, how many lines it gave that were kept and dropped, and how often it gave nothing it could use. Returns it. Pure. */
export function noteRecall(log, r) {
  const l = log && typeof log === "object" ? log : { asked: 0, kept: 0, dropped: 0, failed: 0, why: {} };
  const why = { ...(l.why || {}) };
  for (const d of arr(r?.dropped)) why[d.why] = (why[d.why] || 0) + 1;
  return { asked: (l.asked || 0) + 1, kept: (l.kept || 0) + arr(r?.lines).length, dropped: (l.dropped || 0) + arr(r?.dropped).length, failed: (l.failed || 0) + (r?.error ? 1 : 0), why };
}
