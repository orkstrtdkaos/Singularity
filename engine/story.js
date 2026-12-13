// engine/story.js — THE STORY SCROLLS BACK (CCODE-778, Aevi's SPEC_aevi_story_scrollback).
// ⛔ ERIK: "i hate that i can't see the previous turns at all." The page showed one telling, and everything before it was gone from the screen, though the save
// still held it. A row of the story is one telling: what I did, how it went, and the words themselves; or what another player did while I was looking at mine.
// The newest dozen keep their words. Older ones keep the line that sums them up, and a scene that ends leaves the GM's memory (the chronicle has it) without
// leaving the page: its rows stand above the next scene's until a dozen newer tellings have pushed them out. Nothing here draws; everything here is pure.
import { smartClamp } from "./namematch.js";

export const STORY = { keep: 12, open: 3, words: 4000, only: 1200 };
const arr = (x) => (Array.isArray(x) ? x : []);
export const wordsOf = (r) => r?.narration || r?.told || "";
const start = (t) => String(t || "").replace(/\s+/g, " ").trim().slice(0, 160).trim();   // prose-cap-ok: compared, never shown
/** Is this row the telling on the page? Its first words are: notes get added to the end of one after it is kept. */
export const isTelling = (r, text) => !!start(text) && start(wordsOf(r)) === start(text);

/** A telling of my own, as it is kept. `player` is what the player did or typed. */
export function ownRow(turn, { did = null, degree = null, at = null } = {}) {
  return { player: did || null, summary: turn.sceneSummary, narration: smartClamp(String(turn.narration || ""), STORY.words), ...(degree && degree !== "auto" ? { degree } : {}), ...(at ? { at } : {}) };
}
/** Another player's turn, as their story told it. The GM reads the summary; the words are theirs, told to their own "you", and are for the page. */
export function partnerRow(beat) {
  return { by: beat.by, name: beat.name, player: null, label: beat.label || null, summary: `${beat.name}: ${beat.summary}`, ...(beat.told ? { told: smartClamp(String(beat.told), STORY.words) } : {}),
    ...(beat.degree && beat.degree !== "auto" ? { degree: beat.degree } : {}), at: beat.at || null, new: true };
}
/** What the party did that was nobody's turn: a night, a road, a new place. At the table it is read with the round, and nothing has to point at it. */
export const wentRow = (text, at = null, { quiet = false } = {}) => ({ summary: text, went: true, at, ...(quiet ? {} : { new: true }) });

/** Only the newest keep their words, so a save grows by a known amount. */
export function keepWords(rows, keep = STORY.keep) {
  let left = keep;
  const out = arr(rows).slice();
  for (let i = out.length - 1; i >= 0; i--) if (wordsOf(out[i]) && --left < 0) { const { narration, told, only, ...rest } = out[i]; out[i] = rest; }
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
export function closeStory(before, turns, { place = null, keep = STORY.keep } = {}) {
  const rows = arr(turns);
  if (!rows.length) return keepBefore(before, [], keep);
  return keepBefore([...arr(before), ...rows.map((r, i) => (i === rows.length - 1 ? { ...r, over: place || true } : r))], [], keep);
}

/** What stands above the telling on the page, and what has happened since it. `now` is that telling's text; with none (the next is being told) everything is
 *  above, and a telling that is in no row (somebody has stepped out in front of you) has everything above it too. */
export function storyRows({ before = [], turns = [], now = null } = {}) {
  const all = [...arr(before), ...arr(turns)];
  if (now) for (let i = all.length - 1; i >= 0; i--) if (!all[i].by && isTelling(all[i], now)) return { above: all.slice(0, i), since: all.slice(i + 1), over: all[i].over || null };
  return { above: all, since: [], over: null };
}
/** CCODE-781 (Aevi's F131): the choices on the page were written before the others' last tellings, so they say so. Null when nothing has been told since. Pure. */
export function offeredBefore(rows) {
  const who = [...new Set((rows || []).filter(r => r?.by).map(r => String(r.name || "").split(" ")[0]).filter(Boolean))];
  return who.length ? `These were offered before what ${who.length > 1 ? `${who.slice(0, -1).join(", ")} and ${who[who.length - 1]}` : who[0]} did since. Read that first, or write your own.` : null;
}
/** Who did what the player has not read yet, said in a few words. */
export function unreadLine(rows) {
  const fresh = arr(rows).filter(r => r?.new), who = [...new Set(fresh.filter(r => r.by).map(r => r.name))], n = fresh.filter(r => r.by).length;
  if (!fresh.length) return null;
  return n ? `${who.join(" and ")} acted: ${n === 1 ? "one turn" : `${n} turns`} to read` : fresh[fresh.length - 1].summary;
}
