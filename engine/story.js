// engine/story.js — THE STORY SCROLLS BACK (CCODE-778, Aevi's SPEC_aevi_story_scrollback).
// ⛔ ERIK: "i hate that i can't see the previous turns at all." The page showed one telling, and everything before it was gone from the screen, though the save
// still held it. A row of the story is one telling: what I did, how it went, and the words themselves; or what another player did while I was looking at mine.
// The newest dozen keep their words. Older ones keep the line that sums them up, and a scene that ends leaves the GM's memory (the chronicle has it) without
// leaving the page: its rows stay in the story until a dozen newer tellings have pushed them out. Nothing here draws; everything here is pure.
// CCODE-790: the story is read DOWN from the game, newest first. It stood above the telling, and opening it pushed the game off the screen.
import { smartClamp } from "./namematch.js";

export const STORY = { keep: 12, open: 0, tidy: 6, words: 4000, only: 1200 };
const arr = (x) => (Array.isArray(x) ? x : []);
export const wordsOf = (r) => r?.narration || r?.told || "";
const start = (t) => String(t || "").replace(/\s+/g, " ").trim().slice(0, 160).trim();   // prose-cap-ok: compared, never shown
/** Is this row the telling on the page? Its first words are: notes get added to the end of one after it is kept. */
export const isTelling = (r, text) => !!start(text) && start(wordsOf(r)) === start(text);

/** A telling of my own, as it is kept. `player` is what the player did or typed. */
export function ownRow(turn, { did = null, degree = null, at = null, day = null } = {}) {
  return { player: did || null, summary: turn.sceneSummary, narration: smartClamp(String(turn.narration || ""), STORY.words), ...(degree && degree !== "auto" ? { degree } : {}), ...(at ? { at } : {}), ...(day ? { day } : {}), ...(turn.names?.length ? { names: turn.names } : {}) };   // CCODE-822: who the names in it are
}
/** Another player's turn, as their story told it. The GM reads the summary; the words are theirs, told to their own "you", and are for the page. */
export function partnerRow(beat, { day = null } = {}) {
  return { by: beat.by, name: beat.name, player: null, label: beat.label || null, summary: `${beat.name}: ${beat.summary}`, ...(beat.told ? { told: smartClamp(String(beat.told), STORY.words) } : {}),
    ...(beat.degree && beat.degree !== "auto" ? { degree: beat.degree } : {}), at: beat.at || null, ...(day ? { day } : {}), new: true };
}
/** What the party did that was nobody's turn: a night, a road, a new place. At the table it is read with the round, and nothing has to point at it. */
export const wentRow = (text, at = null, { quiet = false, day = null } = {}) => ({ summary: text, went: true, at, ...(day ? { day } : {}), ...(quiet ? {} : { new: true }) });

/** Only the newest keep their words, so a save grows by a known amount. */
export function keepWords(rows, keep = STORY.keep) {
  let left = keep;
  const out = arr(rows).slice();
  for (let i = out.length - 1; i >= 0; i--) if (wordsOf(out[i]) && --left < 0) { const { narration, told, only, names, ...rest } = out[i]; out[i] = rest; }
  return out;
}
/** The scenes before this one: as many of their newest tellings as this scene leaves room for. */
export function keepBefore(before, turns, keep = STORY.keep) {
  let left = keep - arr(turns).filter(wordsOf).length;
  const rows = arr(before);
  let from = rows.length;
  while (from > 0 && left > 0) { from--; if (wordsOf(rows[from])) left--; }
  return rows.slice(from);
}
/** A scene is over: its rows join the ones before it, and the last of them says where it ended. */
/** CCODE-796 (Aevi's F178): `cut` says the ENGINE closed it, by its length, and nobody went anywhere. The GM's memory runs on over a cut (`scenesSoFar`), where after a real ending it starts anew. */
export function closeStory(before, turns, { place = null, keep = STORY.keep, cut = false } = {}) {
  const rows = arr(turns);
  if (!rows.length) return keepBefore(before, [], keep);
  return keepBefore([...arr(before), ...rows.map((r, i) => (i === rows.length - 1 ? { ...r, over: place || true, ...(cut ? { cut: true } : {}) } : r))], [], keep);
}
/** What has been told in this scene, newest last, for whoever has to go on from it: its own beats, and, when the engine cut the scene in the middle, the ones from before the cut. At most `n`. Pure. */
export function scenesSoFar(before, turns, n = 6) {
  const own = arr(turns), was = arr(before), cut = own.length < n && was.at(-1)?.cut;
  if (!cut) return own.slice(-n);
  const from = was.slice(0, -1).findLastIndex(r => r.over && !r.cut);   // a real ending is as far back as it goes
  return [...was.slice(from + 1), ...own].slice(-n);
}

/** What came before the telling on the page, and what has happened since it. `now` is that telling's text; with none (the next is being told) everything
 *  came before, and so it did for a telling that is in no row (somebody has stepped out in front of you). */
export function storyRows({ before = [], turns = [], now = null } = {}) {
  const all = [...arr(before), ...arr(turns)];
  if (now) for (let i = all.length - 1; i >= 0; i--) if (!all[i].by && isTelling(all[i], now)) return { above: all.slice(0, i), since: all.slice(i + 1), over: all[i].over || null };
  return { above: all, since: [], over: null };
}
/** The first sentence of a telling, for the one line it is while it is folded. Pure. */
export function firstLine(r, max = 180) {
  const t = String(wordsOf(r) || (r?.by ? String(r.summary || "").replace(`${r.name}: `, "") : "")).replace(/[*_#`]+/g, "").replace(/\s+/g, " ").trim(), m = /^.{12,}?[.!?…]["”’')\]]*(?=\s|$)/u.exec(t);
  return smartClamp(m ? m[0] : t, max);
}
/** ⛔ ERIK, 2026-12-13: "The running story so far pushes the entire game down... it should be part of the main reading screen... likely oldest at the bottom. Keeping it tidy."
 *  The story as it stands under the game: newest first, the oldest last, a day at a time, and the older days of a long story folded to one line each (not what was told before a
 *  telling kept its day: nobody can say how old that is). What has lost its words comes last of all. `back: false` leaves only what has happened since the telling on the page. Pure. */
export function storyColumn({ meanwhile = [], ...args }, { tidy = STORY.tidy, back = true } = {}) {
  const { above, since } = storyRows(args), all = back ? [...above, ...since] : [...since];
  // CCODE-792: what the rest of the party did while it was elsewhere stands where it happened in my own story, under the day my story had got to
  for (const m of arr(meanwhile)) { const i = all.findIndex(r => r.at && String(r.at) > String(m.at)), to = i < 0 ? all.length : i; all.splice(to, 0, { ...m, day: all[to - 1]?.day ?? all[to]?.day ?? m.day }); }
  // CCODE-795 (Aevi's F174): a telling from before they kept their day can be no earlier than Day 1, so under a Day 1 it is Day 1
  for (let i = all.length - 1, next = null; i >= 0; i--) { if (all[i].day) next = all[i].day; else if (next === 1) all[i] = { ...all[i], day: 1 }; }
  const told = all.findIndex(wordsOf), from = told >= 0 ? told : all.length - since.length;
  const days = [], rows = all.slice(from).reverse();
  for (const r of rows) { const day = r.day ?? null, last = days[days.length - 1]; if (last?.day === day) last.rows.push(r); else days.push({ day, rows: [r] }); }
  return { days: days.map((d, i) => ({ ...d, beats: d.rows.filter(r => !r.went && !r.meanwhile).length, folded: i > 0 && !!d.day && rows.length > tidy })), older: all.slice(0, from).reverse(), count: all.length };
}
/** ⛔ CCODE-792 — MEANWHILE (Aevi's addendum 7d): what the others did apart from me, kept beside my story and never in it. `sceneTurns` is the GM's memory of the scene, and a player
 *  reading of a friend's adventure does not make their character know it. So these rows are a list of their own (`character.meanwhile`), no prompt reads it, and they point at
 *  nothing: no banner, only a quiet mark until they have been on the screen. The oldest go with the story they stood in. Pure. */
export function keepMeanwhile(had, fresh = [], { day = null, since = "", keep = 24, words = 6 } = {}) {
  const key = (r) => `${r.by}|${r.at}`, seen = new Set(arr(had).map(key)), rows = [...arr(had), ...arr(fresh).filter(r => !seen.has(key(r))).map(r => ({ ...r, meanwhile: true, ...(day ? { day } : {}), new: true }))]
    .filter(r => !since || String(r.at) >= String(since)).sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-keep);
  return rows.map((r, i) => { if (!r.told || i >= rows.length - words) return r; const { told, ...rest } = r; return rest; });
}
/** CCODE-781 (Aevi's F131): the choices on the page were written before the others' last tellings, so they say so. Null when nothing has been told since. Pure. */
export function offeredBefore(rows) {
  const who = [...new Set((rows || []).filter(r => r?.by).map(r => String(r.name || "").split(" ")[0]).filter(Boolean))];
  return who.length ? `These were offered before what ${who.length > 1 ? `${who.slice(0, -1).join(", ")} and ${who[who.length - 1]}` : who[0]} did since. Read that first, just below, or write your own.` : null;
}
/** Who did what the player has not read yet, said in a few words. */
export function unreadLine(rows) {
  const fresh = arr(rows).filter(r => r?.new), who = [...new Set(fresh.filter(r => r.by).map(r => r.name))], n = fresh.filter(r => r.by).length;
  if (!fresh.length) return null;
  return n ? `${who.join(" and ")} acted: ${n === 1 ? "one turn" : `${n} turns`} to read` : fresh[fresh.length - 1].summary;
}
