// npcgrown.js — CCODE-795, 800 · A PERSON'S SHEET GROWS BY ITSELF (Aevi's `po/SPEC_aevi_agent_architecture.md`, §10 and §12e).
// Erik, 2026-12-13: "Those character sheets have to be auto updating... I can't give a sayso, the system we built must."
// What somebody's mind says they want, fear, won't stand for or keep back (`npcmind.js`) is written on their sheet beside what was authored, and their mind reads it from there the next time.
//
// ⛔ PEOPLE CHANGE BECAUSE SOMETHING HAPPENED TO THEM (CCODE-800, Aevi's §12e). A line is written when their mind says something lasting has altered and names the happening that did it, out of the ones it
// was told; or once, as a first reading, for somebody who has nothing written yet. What they want in a given minute is not a line. It was: a line went on when the telling "showed" it, and the telling is
// written from the mind's own answer, so it nearly always did. In five turns one hauler got thirteen lines, "to see my words land in that book before I say another syllable" among what he wanted in life.
// Saying a thing twice isn't a cause either. Lines from that rule stay on the record and are not on anybody's mind, unless somebody keeps one by hand.
// ⛔ JOINED, NEVER OVERWRITTEN. The authored lines are read from content and this file cannot reach them. A grown line that is replaced stays, with what replaced it; one that is taken off stays too, so it isn't written again.
// ⛑ DETAIL FOLLOWS WEIGHT (Erik: "the amount of detail should increase" as somebody becomes a legend). How many lines are live, and how long one lasts unsaid, is set by who they are. Falling a rung hides lines and loses none.

/** kind → the field a sheet keeps it under. */
export const KINDS = { wants: "wants", fears: "fears", refuses: "pushesBackWhen", hides: "keepsBack" };
/** How many lines of each are live, how many known facts their mind is shown, and how many days a line lasts unsaid. */
export const RUNGS = {
  passing: { wants: 1, fears: 1, refuses: 0, hides: 1, facts: 3, days: 10, readings: 0 },
  known: { wants: 2, fears: 2, refuses: 1, hides: 2, facts: 6, days: 30, readings: 1 },
  significant: { wants: 3, fears: 3, refuses: 2, hides: 3, facts: 10, days: 60, readings: 2 },
  close: { wants: 4, fears: 4, refuses: 3, hides: 4, facts: 16, days: 120, readings: 3 },
  legend: { wants: 6, fears: 5, refuses: 4, hides: 6, facts: 24, days: Infinity, readings: 4 },   // `readings`: CCODE-1112 (Q57), what they make of the character
};
const UNSAID = 10, KEPT = 24, LOG = 80, OLD_RULE = new Set(["shown", "twice"]), LASTS = new Set(["first", "read"]);   // CCODE-817: "read", a line the GM had to settle because a craft looked and nobody had written it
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
/* ═════ ⛔ CCODE-1112 (Aevi's Q57; Erik, 12-17 12:44: "every mind builds it's mental model of the world... What you actually did gets filtered through their mental model of
 *  you") — WHAT THEY MAKE OF THE CHARACTER. A reading is theirs: what they take something the character did to mean, made in their own mind's pass from their own view and
 *  never from the record's truth. `true` is null until something in their sight settles it, and it never goes into anybody's packet. `foundational` 0–3 is how much of who they
 *  are leans on it (3: their love, their faith in the character, their reason to stay). Normal learning is quiet: a reading bends. One that much of them leans on BREAKS, and
 *  that is a jolt (grief, denial, anger, clinging or leaving, by their temper); denial keeps it for now, marked, and it can break again. A broken one is kept and doesn't count. ═════ */
export const REACTIONS = ["grief", "denial", "anger", "clinging", "leaving"];
/** Strain a break puts on them, by how much of them leaned on it (CCODE-983's `strainBy`). */
export const READ_STRAIN = { 2: 1, 3: 2 };
const READ_KEPT = 12;
/** The readings they hold, freshest last, as many as their rung keeps: the ones their mind is shown, numbered R1… in this order. Pure. */
export function readingsHeld(entry, rung = null) {
  const cap = RUNGS[rung || rungOf(entry)]?.readings || 0;
  return cap ? arr(entry?.readings).filter(r => r?.reads && r.state !== "broken").slice(-cap) : [];
}
/** What their mind said about the character, kept: a new reading where there is room, and one shown them that held, bent or broke. A change must give the number of what
 *  they saw that did it (CCODE-800). Changes `entry`; returns `{ made, bent, broke, jolt }`, `jolt` being `{ reading, how, strain }` when one much of them leaned on broke. */
export function keepReading(entry, mind, { day = null, rung = null } = {}) {
  const out = { made: null, bent: null, broke: null, jolt: null };
  if (!entry || !mind) return out;
  const r0 = rung || rungOf(entry), cap = RUNGS[r0]?.readings || 0; if (!cap) return out;
  const shown = readingsHeld(entry, r0), all = entry.readings = arr(entry.readings), when = Number.isFinite(Number(day)) ? Number(day) : null;
  const c = mind.reading, r = c?.id ? all.find(x => x?.id === c.id) : null, why = c?.because?.text || "";
  if (r && why && c.now !== "holds") {
    const f = Number(r.foundational) || 0, to = String(c.to || "").trim();
    if (c.now === "bends" || (c.now === "breaks" && f <= 1 && to)) {   // normal learning: it changes, quietly, with the thing that changed it
      if (to && !alike(to, r.reads)) { r.changes = [...arr(r.changes), { was: r.reads, day: when, because: why }].slice(-4); r.reads = to; r.true = null; r.since = when; out.bent = r; }
    } else if (c.now === "breaks" && f <= 1) { r.state = "broken"; r.true = false; r.brokeDay = when; r.brokeBy = why; out.broke = r; }
    else if (c.now === "breaks") {   // ⛔ much of them leaned on it: it hurts, and it isn't a quiet edit
      const how = REACTIONS.includes(c.how) ? c.how : "grief";
      if (how === "denial") { r.state = "denied"; r.deniedDay = when; r.denied = (Number(r.denied) || 0) + 1; r.deniedBy = why; }
      else { r.state = "broken"; r.true = false; r.brokeDay = when; r.brokeBy = why; r.how = how; out.broke = r; }
      out.jolt = { reading: r, how, strain: READ_STRAIN[Math.min(3, f)] || 0 };
    }
  }
  const n = mind.reads;
  if (n?.of && n?.reads && n.because?.text && readingsHeld(entry, r0).length < cap && !shown.some(x => alike(x.reads, n.reads) || (alike(x.of, n.of) && x.reads === n.reads))) {
    const id = `rd${(Number(entry.readingsMade) || 0) + 1}`; entry.readingsMade = (Number(entry.readingsMade) || 0) + 1;
    out.made = { id, of: n.of, reads: n.reads, true: null, foundational: Math.max(0, Math.min(3, Math.round(Number(n.foundational) || 0))), since: when, from: n.because.text };
    all.push(out.made);
  }
  const live = all.filter(x => x?.state !== "broken"), gone = all.filter(x => x?.state === "broken").slice(-Math.max(0, READ_KEPT - live.length));
  entry.readings = all.filter(x => live.includes(x) || gone.includes(x));
  return out;
}
export const alike = (a, b) => { const x = gist(a), y = gist(b), both = [...x].filter(w => y.has(w)).length; return plain(a) === plain(b) || (both >= 2 && both / Math.min(x.size, y.size) >= 0.5); };

/** The lines of one kind their mind still has: not replaced, not taken off, not faded; the freshest first, as many as their rung holds. `day` null fades nothing by age. Pure. */
export function liveGrown(entry, kind, { day = null, rung = null } = {}) {
  const r = RUNGS[rung || rungOf(entry)], lines = arr(entry?.grown?.[kind]);
  return lines.filter(l => l && !l.over && !l.off && !OLD_RULE.has(l.why) && (LASTS.has(l.why) || (!((Number(l.idle) || 0) >= UNSAID && r.days !== Infinity) && !(day != null && l.seen != null && day - l.seen > r.days))))
    .sort((a, b) => (Number(b.seen) || 0) - (Number(a.seen) || 0)).slice(0, r[kind]);
}
/** What they wanted once, for somebody whose life is worth the telling. Pure. */
export const onceWanted = (entry, n = 3) => arr(entry?.grown?.wants).filter(l => l.over && !l.off && !OLD_RULE.has(l.why)).slice(-n).map(l => l.text);

/** What drives somebody: what was written for them, else what play put on their record, and beside either the lines that grew. ⛔ `keepsBack` is for their own mind: the GM's line about them does not
 *  print it. Null when there is nothing. Pure. */
export function drivesOf(authored, entry, at = {}) {
  const own = entry?.interiority && Object.keys(entry.interiority).length ? entry.interiority : null, base = authored || own;
  // what they refuse has its own heading: "you push back when: to carry blame for another man" says the opposite of what they said
  const grown = Object.entries(KINDS).map(([k, field]) => [k === "refuses" ? k : field, liveGrown(entry, k, at).map(l => l.text)]).filter(([, l]) => l.length);
  return grown.length ? { ...(base || {}), ...Object.fromEntries(grown.map(([f, l]) => [f, [...arr(base?.[f]), ...l]])) } : base || null;
}

/** Is there anything written of who they are: for them, by play, or by an earlier reading? Somebody with nothing gets one first reading. Pure. */
export const hasInside = (entry, authored = null) => [authored, entry?.interiority].some(d => d && Object.values(d).some(v => (Array.isArray(v) ? v.length : v))) || Object.keys(KINDS).some(k => arr(entry?.grown?.[k]).some(l => !OLD_RULE.has(l.why) && l.why !== "read"));

/** THE TURN IS LIVED, AND THEIR MIND WRITES BACK. `mind.first` is a first reading, and counts once; `mind.change` is one lasting thing that altered, with `because`, the happening it came of. What they
 *  wanted in the moment only keeps alive a line that says the same. Changes `entry`; returns what was `wrote`, for the log, and why a change was `refused`. */
export function growFrom(entry, mind, { day = null, drives = null } = {}) {
  if (!entry || !mind) return { wrote: [], refused: "" };
  const g = entry.grown = entry.grown || {}, base = drives || entry.interiority || {}, wrote = [], c = mind.change, theirs = hasInside(entry, drives);
  delete entry.mindHeard;   // what the old rule waited to hear twice
  for (const kind of Object.keys(KINDS)) for (const l of arr(g[kind])) {
    if (l.over || l.off) continue;
    if ([mind[kind], c?.kind === kind && c.text].some(t => t && alike(t, l.text))) { l.seen = day; l.idle = 0; l.times = (l.times || 1) + 1; } else l.idle = (Number(l.idle) || 0) + 1;
  }
  /** One line on the sheet. Returns why not, or nothing. */
  const write = (kind, text, why, { was = "", because = null } = {}) => {
    const lines = arr(g[kind]), open = lines.filter(l => !l.over && (l.off || !OLD_RULE.has(l.why)));
    // the line it takes the place of may read like it: a secret half out is still about the same thing
    const old = was ? open.find(l => !l.off && alike(l.text, was)) : null, same = open.find(l => (l === old ? plain(l.text) === plain(text) : alike(l.text, text)));
    if (same) return same.off ? "somebody took that off their sheet" : "it is on their sheet already";
    if (arr(base[KINDS[kind]]).some(t => alike(t, text))) return "it was written for them already";
    if (because && lines.some(l => l.key === because.key)) return "that has changed them once already";
    if (old && because?.ago != null && day != null && old.day != null && because.ago > day - old.day) return "it happened before the line it would take the place of";
    const line = { id: `${kind}-${day ?? 0}-${lines.length}-${plain(text).slice(0, 32).replace(/ /g, "-")}`, text, day, seen: day, idle: 0, times: 1, why, ...(because ? { because: because.text, key: because.key } : {}) };
    if (old) old.over = line.id;
    const all = [...lines, line];
    while (all.length > KEPT) { const dead = all.findIndex(l => l.over || OLD_RULE.has(l.why) || (l.idle || 0) >= UNSAID), i = dead < 0 ? all.findIndex(l => !l.off) : dead; all.splice(Math.max(0, i), 1); }
    g[kind] = all;
    wrote.push({ kind, op: old ? "replaced" : "added", id: line.id, text, why, ...(because ? { because: because.text } : {}), ...(old ? { was: old.text } : {}) });
    return "";
  };
  let refused = "";
  if (mind.first) { if (theirs) refused = "they had been read once already"; else for (const [kind, text] of Object.entries(mind.first)) if (KINDS[kind] && text) write(kind, text, "first"); }
  else if (c) refused = !c.because ? "they gave nothing that had happened to them" : write(c.kind, c.text, "because", c);
  if (!Object.keys(g).length) delete entry.grown;
  return { wrote, refused };
}

/** Everything that grew, kind by kind, and for a line their mind hasn't got now, why (`state`). Pure. */
export function growthOf(entry, at = {}) {
  return Object.keys(KINDS).flatMap(kind => {
    const live = new Set(liveGrown(entry, kind, at).map(l => l.id)), lines = arr(entry?.grown?.[kind]);
    return lines.map(l => ({ ...l, kind, ...(OLD_RULE.has(l.why) && !l.off ? { old: true } : {}), state: l.off ? "taken off" : OLD_RULE.has(l.why) ? "from the old rule, and not on their mind" : l.over ? `now: ${lines.find(o => o.id === l.over)?.text || "something else"}` : live.has(l.id) ? null : "not on their mind now" }));
  });
}

/** CCODE-817: what the character has read in them by craft (`reading.js` writes it, as `readIn`). Whether this is one of those things, and whether they know it was read. Null when not. Pure. */
export function hasRead(entry, text) { const k = arr(entry?.readIn).find(x => x && !x.shape && alike(x.text, text)); return k ? { day: k.day ?? null, felt: !!(k.felt || k.given) } : null; }
/** The player's own list of it, newest first. Pure. */
export const readList = entry => arr(entry?.readIn).filter(Boolean).reverse();
/** For the GM's line about somebody on later turns, so that nobody plays as a secret what the character already knows. Pure. */
export const readLine = (n, you = "the character") => { const k = arr(n?.readIn).filter(Boolean).slice(-4); return k.length ? ` ${you.toUpperCase()} HAS READ IN THEM: ${k.map(x => `${{ wants: "wants", feels: "felt", refuses: "won't have", hides: x.shape ? "keeps something back" : "keeps back" }[x.of] || x.of}: ${String(x.text).replace(/[.\s]+$/, "")}${x.day != null ? ` (day ${x.day}${x.given ? ", and they allowed it" : x.felt ? ", and they felt it" : ", and they don't know it"})` : ""}`).join("; ")}.` : ""; };

/** CCODE-838: something the game itself did to how somebody stands with the character, outside a telling (their word cost them, an errand went wrong, their mind was reached into). Moved, and said why, in the same log `regard.js` writes. Changes `entry`; returns by how much. */
// ⛔ AEVI P143 (F354): a felt look was written with no scene and no beat, so the weighing of the same beat found nothing against it and cooled them again. `scene` and `turn`
//  are the regard door's own (`regardAt`), so "one beat cuts them once" and "one scene cools them once" both see it
export function movedBecause(entry, delta, why, { day = null, scene = "", turn = null } = {}) {
  if (!entry) return 0;
  const was = Number(entry.relationship) || 0, now = Math.max(-10, Math.min(10, was + (Number(delta) || 0))); entry.relationship = now; if (now === was) return 0;
  (entry.regard = entry.regard || {}).log = [...arr(entry.regard.log), { day, scene: String(scene || ""), ...(turn != null ? { turn } : {}), did: now > was ? "served" : "crossed", by: now - was, how: String(why || ""), want: "", from: "record" }].slice(-24);   // CCODE-960: the regard log keeps 24 (`REGARD.log`)
  return now - was;
}
/** Take a line off somebody's sheet, or put it back. It stays on the record either way, so the same thing isn't written again behind your back. Changes `entry`; returns the line, or null. */
export function setGrown(entry, id, on) {
  const kind = Object.keys(KINDS).find(k => arr(entry?.grown?.[k]).some(l => l.id === id));
  if (!kind) return null;
  const line = entry.grown[kind].find(l => l.id === id);
  if (on) { delete line.off; line.idle = 0; if (OLD_RULE.has(line.why)) line.why = "kept"; } else line.off = true;
  return { ...line, kind };
}

/** Every change to every sheet, so anybody can see what was written, why, and when. Changes `character`. */
export function logSheet(character, entry, changes, { day = null, at = new Date().toISOString() } = {}) {
  if (!changes.length) return;
  character.sheetChanges = [...arr(character.sheetChanges), ...changes.map(c => ({ at, day, npcId: entry.id, who: entry.name, ...c }))].slice(-LOG);
}
