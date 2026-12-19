// engine/madecrafts.js — a craft the game made, waiting for a yes, and then in the book for everybody (CCODE-1173; the one list §11 (d)).
//
// ⛔ ERIK, 2026-12-18 07:30: every skill the game makes waits for his yes before it spreads. And of Cevaine: "the intent was to tie what she does to skills the game has or that are new ACTUAL skills."
//
// BEFORE: when somebody in the story did real work no craft in the book covers, a whole craft was written for them (CCODE-847, CCODE-1151): its people, what it does and can't, three ranks. It stayed on that one person, in
// that one save. Nobody else could ever be taught it, and Erik never saw it.
// NOW each goes on ONE LIST in the one world (`world/crafts/made.json`), as it is, with who was doing what when it was written. It waits. Erik reads it on the Author page, and says yes or no.
// Yes puts it in the book of every game: its people's, at the first tier, learnt as any craft of theirs is. No leaves it where it was: theirs, and nobody else's.
//
// ⚠️ PURE. It never makes a people, never changes a craft the book has, and never takes one away from whoever it was written for.

import { namesMatch } from "./namematch.js";
import { slugify } from "./quests.js";
import { howAlike } from "./nextstory.js";
import { isWholeCraft } from "./npcsheet.js";

export const CRAFTS_FILE = "world/crafts/made.json";
const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const plain = (id) => String(id || "").replace(/^own-/, "");
/** `rules.create.crafts`: "off" sends nothing to the list, and puts nothing from it in the book. */
export const craftsShared = (rules = {}) => String(rules?.create?.crafts || "live") !== "off";
const words = (c) => [c?.name, c?.description, ...arr(c?.tree).map(t => t.grants)].join(" ");
/** The craft as the book would have it: an id of its own, and nothing of the person's it was written for. Pure. */
export function forBook(craft) {
  const { observedAs, gainedDay, askedAgain, taughtBy, practised, ...def } = craft; return { ...def, id: `made_${slugify(plain(craft.id || craft.name)).replace(/-/g, "_")}`, levelReq: Math.max(1, Number(def.levelReq) || 1), tier: 1, madeInPlay: true };
}
/** The nearest craft the book already has, when it is near enough to be worth saying so to whoever judges: `{ id, name }`, or null. Pure. */
export function nearestInBook(craft, catalog = {}) {
  let best = null; for (const ab of Object.values(catalog || {})) { if (!ab?.name || ab.madeInPlay) continue; const n = howAlike(words(craft), words(ab)) + (ab.tradition === craft.tradition ? 0.05 : 0); if (!best || n > best.n) best = { n, ab }; }
  return best && best.n >= 0.3 ? { id: best.ab.id, name: best.ab.name } : null;
}
/** ⛔ WHAT THIS GAME HAS TO OFFER: every whole craft written for somebody in it, of a real people, that the book doesn't have by name and the list doesn't have yet. Braids have their own book, and what a companion teaches is theirs.
 *  Pure → `{ [id]: row }`. */
export function craftsToOffer(character, { catalog = {}, traditions = [], list = {}, worldDay = null, at = null, key = null } = {}) {
  const real = new Set(traditions), out = {}, by = { key, name: character?.name || null };
  const offer = (craft, of) => {
    if (!isWholeCraft(craft) || !real.has(craft.tradition) || !craft.description) return; const def = forBook(craft); if (list[def.id] || out[def.id] || catalog[def.id]) return;
    if (Object.values(catalog).some(ab => ab?.name && String(ab.name).toLowerCase() === String(def.name).toLowerCase())) return; const like = nearestInBook(def, catalog);
    out[def.id] = { def, of, seen: arr([].concat(craft.observedAs || [])).slice(0, 3), by, day: worldDay, at, status: "waiting", ...(like ? { like } : {}) };
  };
  for (const [id, n] of Object.entries(character?.npcRegistry || {})) for (const c of Object.values(n?.ownCrafts && typeof n.ownCrafts === "object" ? n.ownCrafts : {})) offer(c, { kind: "person", id, name: n.name || null, role: n.role || null });
  for (const c of Object.values(character?.customAbilities || {})) if (c?.id && !/^braid_/.test(c.id) && !c.components && !c.minted && !c.companionId && !/combination/i.test(String(c.nativeOrCombination || ""))) offer(c, { kind: "player", id: character.id, name: character.name });
  return out;
}
/** Two games' lists made one: a craft once judged stays judged, the last word on it standing; one on the list is never written over. Pure. */
export function mergeCrafts(mine = {}, theirs = {}) {
  const out = { ...(theirs || {}) }; for (const [id, m] of Object.entries(mine || {})) { const t = out[id]; if (!t) { out[id] = m; continue; } if (m.status !== "waiting" && (t.status === "waiting" || String(m.judgedAt || "") > String(t.judgedAt || ""))) out[id] = { ...t, def: m.def || t.def, status: m.status, judgedBy: m.judgedBy || null, judgedAt: m.judgedAt || null }; } return out;
}
/** A yes, or a no; with a yes, whose work it is may be put right. Pure → the row. */
export const judgeCraft = (row, { yes = false, tradition = null, by = null, at = null } = {}) => ({ ...row, ...(yes && tradition ? { def: { ...row.def, tradition } } : {}), status: yes ? "yes" : "no", judgedBy: by, judgedAt: at });
/** What is still waiting, the oldest first. Pure. */
export const craftsWaiting = (list = {}) => Object.values(list || {}).filter(r => r?.def && r.status === "waiting").sort((a, b) => String(a.at || "").localeCompare(String(b.at || "")));
/** ⛔ INTO THE BOOK: every craft with a yes joins the catalogue, once, and never in place of one that is there. One whose yes was taken back goes out of it again. Changes `catalog`. → how many are new to it. */
export function intoTheBook(list = {}, catalog = {}) {
  let n = 0; for (const [id, r] of Object.entries(list || {})) { if (r?.status === "yes" && isWholeCraft(r.def)) { if (!catalog[id]) { catalog[id] = { ...r.def, id, madeInPlay: true }; n++; } } else if (catalog[id]?.madeInPlay) delete catalog[id]; } return n;
}
/** The news of one that has gone into the book, once in each game. Changes `told`. Pure otherwise. */
export function craftsNews(list = {}, told = {}, { peopleName = (id) => id, max = 2 } = {}) {
  const out = []; for (const [id, r] of Object.entries(list || {})) { if (r?.status !== "yes" || told[id] || out.length >= max) continue; told[id] = true; out.push({ text: `${r.def.name} can be learnt now. ${r.of?.name ? `${r.of.name} was the first seen doing it` : "It was first seen in play"}, and it is ${peopleName(r.def.tradition)} work.`, section: "world" }); } return out;
}
