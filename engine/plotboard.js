// ═══ ⛔ CCODE-991 — THE PLOT AGENT'S BOARD (spec §33.1 and §33.6 issue 3; Q12 step 1) ═══
// Erik 12-16 08:33: "we need a Narrative/Plot Agent... something that keeps tabs on the story, the arcs, the big powers, the area, and keeps things moving and
// fresh... there are small plot points and the larger Arcs." For each character, a short list of what's in play, built in code from records that already exist:
// the arcs in reach and the plot points, each with where it stands and how many beats since it last moved. Small points name the larger one they feed, or say
// *local*. Read-only in this step: nothing acts on it yet (movement and swirl are step 2).
//
// ⛔ LINKS COME FROM RECORDS, NEVER A GUESS (§33.6 issue 3): a quest's `arcId`, a case file's `back`, a tradition. A wrong link would aim a push at the wrong arc.
// ⛔ ARCS IN REACH. Proximity decides (`docs/ARCS.md`: there is no spine). `arcReachesRegion` says yes to every arc with no `regions`, and today none of the ten
// greater arcs carries one, so by region alone all ten would sit on every board. An arc is in reach here when its reach names this region, or a record ties it
// to the character: a quest or a case file feeds it, the character has pushed it, or they know one of its hinge people. A latent arc that has surfaced in their
// region is in reach; so is their own arc, and each tradition arc they're on.
import { arcReachesRegion } from "./arceffects.js";
import { openCases, leftOf } from "./casefile.js";
import { practicedTraditions, traditionArcBeat } from "./quests.js";

export const BOARD = { group: 3, most: 14 };
const arr = (x) => (Array.isArray(x) ? x : []);
const OVER = new Set(["completed", "resolved", "failed", "abandoned", "declined", "expired", "closed"]);
const keyOf = (kind, id) => `${kind}:${id}`;
const plain = (s) => String(s || "").replace(/\s+/g, " ").trim();
const nameKey = (n) => plain(n).toLowerCase();

/** The open stories this character is in: not over, not a journey. Pure. */
export const openQuests = (character) => arr(character?.quests).filter((q) => q && q.id && !OVER.has(String(q.status || "").toLowerCase()) && q.kind !== "journey");

/** ⛔ The board's entries. `stageOf(arcId)` reads a greater arc's stage (worldtick's `arcStageNow`); `regionId` is where the character stands. Each entry:
 *  `{ key, kind: "arc" | "quest" | "thread" | "group", name, stands, feeds, sig, size? }`. `feeds` is the key of what it feeds, or null for *local*. `sig` changes
 *  exactly when the entry moves, so the beats since it moved can be counted. Pure. */
export function boardEntries(character, { content = {}, regionId = null, stageOf = () => null, traditions = null } = {}) {
  const out = [], quests = openQuests(character), cases = openCases(character), ws = character?.worldState || {};
  const personal = character?.personalArc || null, personalQuest = personal ? quests.find((q) => q.id === personal.id || (personal.arcId && q.arcId === personal.arcId)) : null;
  // what ties an arc to this character, from the records alone
  const tied = new Set([...quests.map((q) => q.arcId), ...cases.filter((r) => r.back?.kind === "arc").map((r) => r.back.id)].filter(Boolean));
  for (const [id, s] of Object.entries(ws.arcStages || {})) if (Number(s?.push) && Number(s.push) !== 0) tied.add(id);
  const known = new Set(Object.keys(character?.npcRegistry || {}));
  const hinged = (a) => arr(a?.hingeNpcs).some((h) => known.has(typeof h === "string" ? h : h?.id || h?.npcId));
  for (const a of content?.greaterArcs || []) {
    if (!a?.id) continue;
    const scoped = arr(a.regions).length > 0;
    if (!((scoped && arcReachesRegion(a, regionId)) || tied.has(a.id) || hinged(a))) continue;
    const st = Number(stageOf(a.id)) || Number(a.currentStage) || 1, total = arr(a.stages).length || st, def = arr(a.stages).find((s) => s?.stage === st) || null;
    out.push({ key: keyOf("arc", a.id), kind: "arc", name: plain(a.name || a.id), stands: `stage ${st} of ${total}${def?.name ? `, ${plain(def.name)}` : ""}`, feeds: null, sig: `s${st}` });
  }
  for (const l of arr(ws.latentArcs)) {
    if (!l?.id || !l.surfaced || l.fate || (regionId && l.regionId && l.regionId !== regionId)) continue;
    out.push({ key: keyOf("arc", l.id), kind: "arc", name: plain(l.name || l.premise || l.id).slice(0, 80), stands: `surfaced${Number.isFinite(Number(l.pressure)) ? `, pressure ${Math.round(Number(l.pressure) * 10) / 10}` : ""}`, feeds: null, sig: `p${Math.round((Number(l.pressure) || 0) * 10)}` });
  }
  if (personalQuest) {
    const n = arr(personalQuest.stages).length, at = Number(personalQuest.stageIndex) || 0;
    out.push({ key: keyOf("arc", personal.arcId || personal.id), kind: "arc", name: plain(personal.name || personalQuest.title), stands: `their own arc, stage ${Math.min(n || at + 1, at + 1)} of ${n || "?"}`, feeds: null, sig: `q${at}|${arr(personalQuest.completedStages).length}`, own: true, questId: personalQuest.id });
  }
  const tArcs = content?.traditionArcs || {};   // tradition arcs carry no name of their own: they go by their tradition
  for (const t of traditions || (Object.keys(tArcs).length ? [...practicedTraditions(character, content)] : [])) {
    const a = tArcs[t]; if (!a) continue;
    const b = traditionArcBeat(a, character); if (!b || b.beat === "complete") continue;
    out.push({ key: keyOf("tradition", t), kind: "arc", name: plain(a.name || `The ${content?.traditions?.[t]?.name || t} tradition`), stands: `${b.beat}${b.def?.name ? `, ${plain(b.def.name)}` : ""}`, feeds: null, sig: b.beat });
  }
  const onBoard = new Set(out.map((e) => e.key));
  for (const q of quests) {
    if (personalQuest && q.id === personalQuest.id) continue;
    const n = arr(q.stages).length, at = Number(q.stageIndex) || 0, stage = arr(q.stages)[at];
    const feeds = q.arcId && onBoard.has(keyOf("arc", q.arcId)) ? keyOf("arc", q.arcId) : null;
    out.push({ key: keyOf("quest", q.id), kind: "quest", name: plain(q.title || q.name || q.id), stands: n ? `stage ${Math.min(n, at + 1)} of ${n}${stage?.name || stage?.title ? `, ${plain(stage.name || stage.title)}` : ""}` : plain(q.status || "open"), feeds, sig: `q${at}|${arr(q.completedStages).length}|${arr(q.progress).length}` });
    onBoard.add(keyOf("quest", q.id));
  }
  // ⛔ THREADS. One fed by something on the board names it; three or more local ones that share a person show as one entry (§33.6 issue 3: "Ysenkar: 8 open
  // questions, local"). Grouping changes no link: it gives a push something to aim at.
  const found = (r) => arr(r.clues).filter((c) => c?.found).length;
  const backKey = (r) => (r.back?.kind && r.back?.id ? keyOf(r.back.kind === "quest" ? "quest" : "arc", r.back.id) : null);
  const local = cases.filter((r) => !(backKey(r) && onBoard.has(backKey(r))));
  const byPerson = new Map();
  for (const r of local) for (const n of new Set(arr(r.by).map(nameKey).filter(Boolean))) byPerson.set(n, [...(byPerson.get(n) || []), r]);
  const grouped = new Set();
  for (const [n, rs] of [...byPerson.entries()].sort((x, y) => y[1].length - x[1].length)) {
    const free = rs.filter((r) => !grouped.has(r));
    if (free.length < BOARD.group) continue;
    free.forEach((r) => grouped.add(r));
    const who = arr(free[0].by).find((b) => nameKey(b) === n) || n;
    out.push({ key: keyOf("group", n), kind: "group", name: plain(who), stands: `${free.length} open questions, local`, feeds: null, size: free.length, sig: `g${free.length}|${free.reduce((s, r) => s + found(r), 0)}`, ids: free.map((r) => r.id) });
  }
  for (const r of cases) {
    if (grouped.has(r)) continue;
    const k = backKey(r), feeds = k && onBoard.has(k) ? k : null, all = arr(r.clues).length;
    out.push({ key: keyOf("thread", r.id), kind: "thread", name: plain(r.ask).slice(0, 120), stands: `${found(r)} of ${all} clues, ${leftOf(r)} beats left`, feeds, sig: `c${found(r)}` });
  }
  return out;
}

/** ⛔ Beats since each entry last moved. The board keeps, per entry, its `sig` and the beat it last changed (`character.plotBoard`); a new entry has just
 *  moved. One beat is one telling. Entries no longer on the board are dropped. Mutates `character.plotBoard`; → the entries with `since`. */
export function trackBoard(character, entries, { beat = null } = {}) {
  const pb = character.plotBoard || (character.plotBoard = { beat: 0, seen: {} });
  const b = beat ?? pb.beat, seen = {};
  const out = entries.map((e) => {
    const was = pb.seen?.[e.key];
    const at = was && was.sig === e.sig ? was.at : b;
    seen[e.key] = { sig: e.sig, at };
    return { ...e, since: Math.max(0, b - at) };
  });
  pb.seen = seen; pb.beat = b;
  return out;
}
/** The same, for a reader that only looks (the Machine tab): beats since each moved, as the board last saw it; a new entry reads 0. Pure. */
export function boardNow(character, entries) {
  const pb = character?.plotBoard || {}, b = Number(pb.beat) || 0;
  return entries.map((e) => { const was = pb.seen?.[e.key]; return { ...e, since: was && was.sig === e.sig ? Math.max(0, b - (Number(was.at) || 0)) : 0 }; });
}
/** One telling has passed. Mutates; → the new beat. */
export const nextBeat = (character) => { const pb = character.plotBoard || (character.plotBoard = { beat: 0, seen: {} }); pb.beat = (Number(pb.beat) || 0) + 1; return pb.beat; };

/** The board in a few lines, for the Machine tab and the storyteller's later use: each entry, where it stands, what it feeds, beats since it moved. Pure. */
export function boardLines(entries, { most = BOARD.most } = {}) {
  const name = new Map(entries.map((e) => [e.key, e.name]));
  return entries.slice(0, most).map((e) => `${e.kind === "arc" ? "◆" : e.kind === "group" ? "◇" : "·"} ${e.name}: ${e.stands}${e.kind === "arc" || e.kind === "group" ? "" : `; ${e.feeds ? `feeds ${name.get(e.feeds) || e.feeds}` : "local"}`}; ${e.since === 0 ? "moved this beat" : `${e.since} beat${e.since === 1 ? "" : "s"} since it moved`}`);
}
