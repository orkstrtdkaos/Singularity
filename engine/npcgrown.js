// npcgrown.js — CCODE-795 · A PERSON'S SHEET GROWS BY ITSELF (Aevi's `po/SPEC_aevi_agent_architecture.md`, §10).
// Erik, 2026-12-13: "Those character sheets have to be auto updating... I can't give a sayso, the system we built must."
// What somebody's mind says they want, fear, won't stand for or keep back (`npcmind.js`) is written on their sheet beside what was authored, and their mind reads it from there the next time.
//
// ⛔ EVIDENCE, NOT ASSERTION. One answer from one mind writes nothing. A line is written when the telling showed it, or when they have named it on two separate turns.
// ⛔ JOINED, NEVER OVERWRITTEN. The authored lines are read from content and this file cannot reach them. A grown line that is replaced stays, with what replaced it; one that is taken off stays too, so it isn't written again.
// ⛑ DETAIL FOLLOWS WEIGHT (Erik: "the amount of detail should increase" as somebody becomes a legend). How many lines are live, and how long one lasts unsaid, is set by who they are. Falling a rung hides lines and loses none.

/** kind → the field a sheet keeps it under. */
export const KINDS = { wants: "wants", fears: "fears", refuses: "pushesBackWhen", hides: "keepsBack" };
/** How many lines of each are live, how many known facts their mind is shown, and how many days a line lasts unsaid. */
export const RUNGS = {
  passing: { wants: 1, fears: 1, refuses: 0, hides: 1, facts: 3, days: 10 },
  known: { wants: 2, fears: 2, refuses: 1, hides: 2, facts: 6, days: 30 },
  significant: { wants: 3, fears: 3, refuses: 2, hides: 3, facts: 10, days: 60 },
  close: { wants: 4, fears: 4, refuses: 3, hides: 4, facts: 16, days: 120 },
  legend: { wants: 6, fears: 5, refuses: 4, hides: 6, facts: 24, days: Infinity },
};
const UNSAID = 10, HEARD = 4, KEPT = 24, LOG = 80;
const arr = (x) => (Array.isArray(x) ? x : []);

/** Which rung somebody stands on: their rank in the world, or what they are in this story, whichever is higher. `tier` is their sheet's own. Pure. */
export function rungOf(entry, { tier = null, withYou = false } = {}) {
  const t = String(tier || entry?.tier || "").toLowerCase();
  if (/^(?:epic|legendary|mythic)$/.test(t)) return "legend";
  if (t === "heroic" || withYou) return "close";
  if (t === "leader" || (entry?.bondType && entry.bondType !== "platonic") || arr(entry?.creditedQuests).length || entry?.questState || Math.abs(Number(entry?.relationship) || 0) >= 6) return "significant";
  return Number(entry?.met) >= 2 || t === "notable" ? "known" : "passing";
}

const plain = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const SMALL = new Set("the and who his her you not are was has had for how why out any all its our own did does may can will would could should that this with from have what when whether them they their your want wants know into about being been keep keeps but one some than then there here she him learn find".split(" "));
const gist = (s) => new Set(plain(s).split(" ").filter(w => w.length > 2 && !SMALL.has(w)).map(w => w.replace(/(?:ing|ed|es|s)$/, "").replace(/(.)\1$/, "$1")));
/** Two ways of saying one thing. Pure. */
export const alike = (a, b) => { const x = gist(a), y = gist(b), both = [...x].filter(w => y.has(w)).length; return plain(a) === plain(b) || (both >= 2 && both / Math.min(x.size, y.size) >= 0.5); };

/** The lines of one kind their mind still has: not replaced, not taken off, not faded; the freshest first, as many as their rung holds. `day` null fades nothing by age. Pure. */
export function liveGrown(entry, kind, { day = null, rung = null } = {}) {
  const r = RUNGS[rung || rungOf(entry)], lines = arr(entry?.grown?.[kind]);
  return lines.filter(l => l && !l.over && !l.off && !((Number(l.idle) || 0) >= UNSAID && r.days !== Infinity) && !(day != null && l.seen != null && day - l.seen > r.days))
    .sort((a, b) => (Number(b.seen) || 0) - (Number(a.seen) || 0)).slice(0, r[kind]);
}
/** What they wanted once, for somebody whose life is worth the telling. Pure. */
export const onceWanted = (entry, n = 3) => arr(entry?.grown?.wants).filter(l => l.over && !l.off).slice(-n).map(l => l.text);

/** What drives somebody: what was written for them, else what play put on their record, and beside either the lines that grew. ⛔ `keepsBack` is for their own mind: the GM's line about them does not
 *  print it. Null when there is nothing. Pure. */
export function drivesOf(authored, entry, at = {}) {
  const own = entry?.interiority && Object.keys(entry.interiority).length ? entry.interiority : null, base = authored || own;
  const grown = Object.entries(KINDS).map(([k, field]) => [field, liveGrown(entry, k, at).map(l => l.text)]).filter(([, l]) => l.length);
  return grown.length ? { ...(base || {}), ...Object.fromEntries(grown.map(([f, l]) => [f, [...arr(base?.[f]), ...l]])) } : base || null;
}

/** THE TURN IS LIVED, AND THEIR MIND WRITES BACK. `shown` is what the telling bore out, `wrong` what it went against (the GM's word for both). Changes `entry`; returns what was written, for the log. */
export function growFrom(entry, mind, { shown = [], wrong = [], day = null, drives = null, rung = null } = {}) {
  if (!entry || !mind) return [];
  const g = entry.grown = entry.grown || {}, heard = entry.mindHeard = entry.mindHeard || {}, base = drives || entry.interiority || {}, out = [];
  for (const [kind, field] of Object.entries(KINDS)) {
    const text = String(mind[kind] || "").trim(), lines = arr(g[kind]);
    const same = text && lines.find(l => alike(l.text, text));
    for (const l of lines) if (!l.over && !l.off && l !== same) l.idle = (Number(l.idle) || 0) + 1;
    if (!text) continue;
    if (wrong.includes(kind)) { heard[kind] = arr(heard[kind]).filter(h => !alike(h.text, text)); continue; }
    if (same && !same.off && !same.over) { same.seen = day; same.idle = 0; same.times = (same.times || 1) + 1; continue; }
    if (same?.off) continue;   // taken off by hand: it stays off
    if (arr(base[field]).some(t => alike(t, text))) continue;   // it was written for them already
    const before = arr(heard[kind]).find(h => alike(h.text, text)), why = shown.includes(kind) ? "shown" : before ? "twice" : null;
    if (!why) { heard[kind] = [...arr(heard[kind]), { text, day }].slice(-HEARD); continue; }
    heard[kind] = arr(heard[kind]).filter(h => h !== before);
    const line = { id: `${kind}-${day ?? 0}-${lines.length}-${plain(text).slice(0, 32).replace(/ /g, "-")}`, text, day, seen: day, idle: 0, times: before ? 2 : 1, why };
    const old = kind === "wants" && mind.instead ? lines.find(l => !l.over && !l.off && alike(l.text, mind.instead)) : null;
    if (old) old.over = line.id;
    const all = [...lines, line];
    while (all.length > KEPT) { const dead = all.findIndex(l => l.over || (l.idle || 0) >= UNSAID), i = dead < 0 ? all.findIndex(l => !l.off) : dead; all.splice(Math.max(0, i), 1); }
    g[kind] = all;
    out.push({ kind, op: old ? "replaced" : "added", id: line.id, text, why, ...(old ? { was: old.text } : {}) });
  }
  for (const k of Object.keys(heard)) if (!arr(heard[k]).length) delete heard[k];
  if (!Object.keys(heard).length) delete entry.mindHeard;
  if (!Object.keys(g).length) delete entry.grown;
  return out;
}

/** Everything that grew, kind by kind, and for a line their mind hasn't got now, why (`state`). Pure. */
export function growthOf(entry, at = {}) {
  return Object.keys(KINDS).flatMap(kind => {
    const live = new Set(liveGrown(entry, kind, at).map(l => l.id)), lines = arr(entry?.grown?.[kind]);
    return lines.map(l => ({ ...l, kind, state: l.off ? "taken off" : l.over ? `now: ${lines.find(o => o.id === l.over)?.text || "something else"}` : live.has(l.id) ? null : "not on their mind now" }));
  });
}

/** Take a line off somebody's sheet, or put it back. It stays on the record either way, so the same thing isn't written again behind your back. Changes `entry`; returns the line, or null. */
export function setGrown(entry, id, on) {
  const kind = Object.keys(KINDS).find(k => arr(entry?.grown?.[k]).some(l => l.id === id));
  if (!kind) return null;
  const line = entry.grown[kind].find(l => l.id === id);
  if (on) { delete line.off; line.idle = 0; } else line.off = true;
  return { ...line, kind };
}

/** Every change to every sheet, so anybody can see what was written, why, and when. Changes `character`. */
export function logSheet(character, entry, changes, { day = null, at = new Date().toISOString() } = {}) {
  if (!changes.length) return;
  character.sheetChanges = [...arr(character.sheetChanges), ...changes.map(c => ({ at, day, npcId: entry.id, who: entry.name, ...c }))].slice(-LOG);
}
