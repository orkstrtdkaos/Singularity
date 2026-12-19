// engine/picturestack.js — a person has a stack of pictures, not one, and a stack for each form they take (CCODE-1153).
//
// ⛔ ERIK, 2026-12-18: "individuals and their images... these will stack and that's good. The game will have a canon photo but those people favorite can be
// shared as well... and their pics can form stacks so you can see them in more than one photo. This is especially important for the dragons and things
// with multiple forms." (The one list, after §14.)
//
// THE ORDER OF A STACK: the world's look (canon, approved) on top, then the pictures players have shared as favourites, the most liked first. A favourite
// never replaces the world's look. Every form has a stack of its own. Favourites are in one shared file (`world/pictures/stacks.json`), and each row says
// the rating it was drawn at: a viewer is handed only rows at theirs or milder.
//
// WHAT A FORM IS. A record says how they look in each (`shapeLook`, Aevi's field). Somebody who takes a shape at a bond (`shapeAt`) starts in their first
// look (`appearance`) and the rest come with the bond. Somebody who simply has two shapes (a dragon who is also a young man) lists both, and the first
// listed is the one they are met in. A great power's two arrivals (`forms`, sovereign.js) are forms as well. The first form has no name of its own in an
// id or a picture's seed, so every picture that stood before this still stands; any other is `<id>@<form>`.
//
// ⚠️ PURE. No fetch, no storage, no page: app.js reads, writes and shows.

import { levelSaid, isGeneratedImage } from "./art.js";
import { normName } from "./namematch.js";

export const STACKS_FILE = "world/pictures/stacks.json";
const said = (v) => (typeof v === "string" ? v.trim() : "");
const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);

/** The id of somebody in a form: the first form is the id itself. */
export const inForm = (id, form = "") => (form ? `${id}@${form}` : String(id || ""));
/** → [id, form]; a form of "" is the first. */
export const formOf = (key) => { const s = String(key || ""), i = s.lastIndexOf("@"); return i > 0 ? [s.slice(0, i), s.slice(i + 1)] : [s, ""]; };

const PLAIN = { coherent: "a shape gathered from motes", physical: "full form", diminished: "diminished", final: "final form" };
/** Every form somebody has, the one they are met in first: `[{ id, name, look }]`. `id` is "" for the first. Empty for the many who have only one. Pure. */
export function formsOf(rec) {
  if (!rec || typeof rec !== "object") return [];
  const looks = Object.entries(rec.shapeLook && typeof rec.shapeLook === "object" ? rec.shapeLook : {}).filter(([k, v]) => !k.startsWith("_") && said(v));
  const called = (k) => said(rec.shapeNames?.[k]) || PLAIN[k] || k.replace(/_/g, " ");
  if (looks.length && rec.shapeAt) return [{ id: "", name: called("first") === "first" ? "as first met" : called("first"), look: said(rec.appearance) || null }, ...looks.map(([k, v]) => ({ id: k, name: called(k), look: said(v) }))];
  if (looks.length > 1) return looks.map(([k, v], i) => ({ id: i ? k : "", key: k, name: called(k), look: said(v) }));
  const f = rec.forms, arrives = ["diminished", "final"].filter(k => f && typeof f === "object" && f[k] && typeof f[k] === "object");
  if (arrives.length) return [{ id: "", name: "as they are told of", look: said(rec.look) || said(rec.appearance) || null }, ...arrives.map(k => ({ id: k, name: PLAIN[k], look: said(f[k].look) || null }))];
  return [];
}

/** Which form they are in now, as its id ("" for the first). `shape`: what the story last said they were in (their own record's `shape`). `held`: how far a shape that
 *  comes with a bond has come (`"coherent"`, `"physical"` or null). `stage`: a great power's arrival (`"diminished"`, `"final"` or null). Pure. */
export function formNow(rec, { shape = null, held = null, stage = null } = {}) {
  const all = formsOf(rec); if (!all.length) return "";
  const is = (k) => all.find(f => k && (normName(f.id) === normName(k) || normName(f.key || "") === normName(k) || normName(f.name) === normName(k)));
  return (rec.shapeAt ? is(held) : rec.forms && !rec.shapeLook ? is(stage) : is(shape))?.id || "";
}

/** Is this form a person's body? A look that speaks of no person isn't: it is drawn as a creature, with no count of heads and no clothes. Pure. */
export const personForm = (f) => /\b(?:m[ae]n|wom[ae]n|person|people|human|girl|boy|youth|lady|gentleman)\b/i.test(`${f?.name || ""} ${f?.look || ""}`);
/** A record as it is drawn in one of its forms: that form's look, whole (CCODE-1152), and no role, which is written of the first. Pure. */
export const drawnAs = (rec, f) => (f?.look ? { ...rec, appearance: f.look, look: f.look, wholeLook: true, beast: !personForm(f), role: undefined } : rec);

/** The forms this character may be shown: the one they are in, every one before it for a shape that comes by stages, and those met before (`met`). ⛔ A form nobody has
 *  met yet isn't shown, named or counted. Pure. */
export function formsShown(rec, { now = "", met = [] } = {}) {
  const all = formsOf(rec), at = Math.max(0, all.findIndex(f => f.id === now)), staged = !!rec?.shapeAt || (!!rec?.forms && !rec?.shapeLook), was = new Set(arr(met).map(String));
  return all.filter((f, i) => i === at || (staged && i < at) || was.has(f.id || "first") || (f.id === "" && !staged && was.size && was.has("first")));
}
/** The character sees somebody in a form: it is met from now on. Changes `entry`; → true when it was new. */
export function meetForm(entry, form = "") {
  if (!entry) return false;
  const k = form || "first"; if (arr(entry.formsMet).includes(k)) return false;
  entry.formsMet = [...arr(entry.formsMet), k]; return true;
}

/** The rating a shared picture is filed at. Its own words say it up to PG-13; above that nothing is added to the words, so it is the rating of whoever shares it, and never less than R. Pure. */
export function ratingToFile(url, level) {
  const own = levelSaid(url); if (own != null) return own;
  const l = Number(level); return Number.isFinite(l) && l >= 3 ? Math.min(4, Math.floor(l)) : 4;
}
/** A picture that may be shared: one this game's own service drew. Nothing else is put in the file, or shown out of it. */
export const mayShare = (url) => /^https:\/\//.test(String(url || "")) && isGeneratedImage(url);

const rowsOf = (stacks, key) => arr(stacks?.[key]);
const bare = (url) => String(url || "").split("#")[0];
/** Share a picture as a favourite, or like one somebody else shared. → the stacks with it in (a new object); the same stacks when it may not be shared. Pure. */
export function shareFavourite(stacks = {}, key, { url, by, from = null, level = 4, day = null } = {}) {
  if (!key || !by || !mayShare(url)) return stacks || {};
  const rows = rowsOf(stacks, key), had = rows.find(r => bare(r.url) === bare(url));
  if (had) return arr(had.by).includes(by) ? stacks : { ...stacks, [key]: rows.map(r => (r === had ? { ...r, by: [...arr(r.by), by] } : r)) };
  return { ...stacks, [key]: [...rows, { url, level: ratingToFile(url, level), by: [by], from: said(from) || null, day: Number.isFinite(Number(day)) && day != null ? Number(day) : null }] };
}
/** Take your like back. A picture nobody likes any more leaves the file. Pure. */
export function takeBack(stacks = {}, key, { url, by } = {}) {
  const rows = rowsOf(stacks, key).map(r => (bare(r.url) === bare(url) ? { ...r, by: arr(r.by).filter(x => x !== by) } : r)).filter(r => arr(r.by).length), out = { ...(stacks || {}) };
  if (rows.length) out[key] = rows; else delete out[key];
  return out;
}
/** Has this player shared or liked this picture? */
export const likesIt = (stacks, key, url, by) => rowsOf(stacks, key).some(r => bare(r.url) === bare(url) && arr(r.by).includes(by));

/** ⛔ ONE FORM'S STACK, as this viewer may see it: the world's look first, then the favourites, the most liked first and then the oldest; each once. Never a favourite above the
 *  viewer's rating, nor one this game didn't draw. Pure. → `[{ url, what: "canon" | "favourite", from, by }]` */
export function stackOf(stacks, key, { canon = null, level = 0 } = {}) {
  const top = Number.isFinite(Number(level)) ? Number(level) : 0, seen = new Set(), out = [];
  const add = (r) => { if (seen.has(bare(r.url))) return; seen.add(bare(r.url)); out.push(r); };
  if (said(canon)) add({ url: said(canon), what: "canon", from: null, by: [] });
  const ok = rowsOf(stacks, key).filter(r => mayShare(r.url) && Number.isFinite(Number(r.level)) && Math.max(Number(r.level), levelSaid(r.url) ?? 0) <= top);
  for (const r of [...ok].sort((a, b) => arr(b.by).length - arr(a.by).length || (a.day ?? 0) - (b.day ?? 0))) add({ url: r.url, what: "favourite", from: r.from || null, by: arr(r.by) });
  return out;
}

/** What the storyteller is told of somebody here who has more than one shape, and how to say that they changed. `people`: `[{ name, rec, now }]`. Only those whose shape is theirs to
 *  change: a shape that comes with a bond, or with an arc, is told elsewhere. Pure. → the lines, or null. */
export function shapesForGM(people = []) {
  const lines = arr(people).filter(p => p?.rec && !p.rec.shapeAt && p.rec.shapeLook).map(p => ({ ...p, all: formsOf(p.rec) })).filter(p => p.all.length > 1).map(p => {
    const now = p.all.find(f => f.id === (p.now || "")) || p.all[0];
    return `- ${p.name} is in this shape now: ${now.name} (${now.look}). Also theirs: ${p.all.filter(f => f !== now).map(f => `${f.name} (${f.look})`).join("; ")}. If they change in this telling, put "shape": ${p.all.map(f => `"${f.key}"`).join(" or ")} on their npcUpdates line, for the shape they end it in.`;
  });
  return lines.length ? lines.join("\n") : null;
}
/** A shape the storyteller named, as the record's own word for it; null for one they haven't got. Pure. */
export function shapeSaid(rec, word) { const f = formsOf(rec).find(x => word && x.key && (normName(x.key) === normName(word) || normName(x.name) === normName(word))); return f?.key || null; }
