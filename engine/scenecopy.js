// scenecopy.js — THE SCENE'S OWN STORED PROMPT (CCODE-950; Aevi's `po/SPEC_party_cost.md` §3; Erik, 2026-12-16: "yes, build both and proceed with the rest")
// A party round was told from one game's whole prompt, so a round told by another game wrote 118,000 characters to the store again, and the telling knew
// one of them deeply and the others by a sheet. The scene keeps one copy instead, in a file beside the scene file, and every game sends it as it is:
//   block 1, the place (the place's tier and the few rules nobody owns), and block 2, who each of them is as the scene opened, under their own name,
//   with the party's people and facts and how to tell it. What has changed since is said at full price, built from the scene file and this one, so
//   every game says it the same way.
// ⛔ OFF until Recall (§3.3b) writes what each of them brings: `rules.party.sceneCopy`. Everything here is pure; the reads and writes are app.js's.
import { tableOf, tableForGM, TABLE_CAPS } from "./table.js";
import { sectionChanges, RETAKE } from "./slots.js";
import { smartClamp } from "./namematch.js";

const arr = (x) => (Array.isArray(x) ? x : []);
const members = (scene) => arr(scene?.party);
const headOf = (text) => String(text || "").trimStart().split("\n")[0].replace(/^#+\s*/, "").trim();
const under = (s) => String(s || "").replace(/^#{2,5} /gm, "» ");   // a heading of their own game's must not read as the next person

export const HELD_V = 1;
/** Beside the scene, in the shared repo, and a file of its own: every table write uploads the whole scene file, and this changes about once a scene. */
export const heldPath = (sceneId) => `world/scenes/${sceneId}.held.json`;
/** ⛔ ONE COPY FOR EACH PLACE THE PARTY STANDS IN. A party that has split into strands (strands.js) keeps one scene file, and each strand its own table and place:
 *  one copy for the file would be taken again by each strand in turn. So the file keeps a copy for each place and room, the last few. Pure. */
export const placeKey = (scene) => { const p = scene?.place || {}, id = p.locationId || scene?.locationId || ""; return id ? `${id}${p.room ? `|${p.room}` : ""}` : null; };
export const COPIES_KEPT = 4;
/** The copy the file holds for this place, or null. Pure. */
export const copyIn = (file, where) => { const c = file?.copies?.[where]; return c && c.v === HELD_V && c.table ? c : null; };

/** Which sections of a game's prompt are the place, the same whoever tells: the place's tier, the rules every character shares, and the content ceiling,
 *  which a party's games already set at the strictest of them. */
const SHARED_HEADS = ["WHAT MAKES A QUEST", "RECOVERY GUIDE"], SHARED_KEYS = ["traditionVocab", "repairPanelDetail", "ratingDetail"];
/** ⛔ WHO ONE OF THEM IS, as their own game has it, most needed first, each with the most it may take of the seat: the sheet as a choice carries it, what they carry,
 *  their companion, their quests, their money, who follows them, their schools, and then the law for their crafts in whatever room is left. A deep character's law
 *  runs to 35,000 characters (measured on a save, 12-16), and taken in the prompt's own order it left no room for the sheet. The law for the craft in use comes
 *  with each choice all the same. */
const SEAT_PLAN = [["character", 2600], ["inventoryDetail", 1500], ["carriedDetail", 600], ["companionsDetail", 1200], ["structuredQuestsDetail", 1400], ["questsDetail", 700], ["moneyDetail", 400], ["commandDetail", 600], ["schoolsDetail", 600], ["abilityLawDetail", Infinity]];
/** What of their history may bear on this place (§3.3), most telling first: what happened here before, the people they know, what they hold as so and were told,
 *  what they owe and are owed, their codex, how they stand. Each takes whole entries up to its share. */
const BRINGS_PLAN = [["placeMemoryDetail", 1500], ["npcRegistryDetail", 2600], ["factsDetail", 1200], ["claimsDetail", 700], ["debtsDetail", 500], ["heldDetail", 400], ["codexDetail", 800], ["standingDetail", 500]];
/** Whole entries, as it is: it is about this place already. */
const WHOLE_KEYS = ["placeMemoryDetail"];
const SEAT_KEYS = SEAT_PLAN.map(([k]) => k), BRINGS_KEYS = BRINGS_PLAN.map(([k]) => k);

/** Block 1: the sections of the copy-taker's prompt that are nobody's own. `sections` is `gm.sectionsOf(ctx)`. Pure. */
export function placeOf(sections) {
  return arr(sections).filter(s => s.tier === 1 || s.tier === 3 || SHARED_HEADS.some(h => headOf(s.text).startsWith(h)) || SHARED_KEYS.includes(s.key)).map(s => s.text).join("\n\n");
}

/** The entries of a section: a line that starts one, with the lines under it that go on with it. Pure. */
export function entriesOf(lines) {
  const out = [];
  for (const l of lines) { if (out.length && /^\s+\S/.test(l) && !/^\s*[-•·*]/.test(l)) out[out.length - 1].push(l); else out.push([l]); }
  return out;
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The words a line is looked for by: each name whole, and its first word when that is a name of its own. */
function keysOf(names) {
  const out = new Set();
  for (const n of arr(names).map(x => String(x || "").trim()).filter(Boolean)) { if (n.length >= 3) out.add(n); const f = n.split(/\s+/)[0]; if (f.length >= 4 && f !== n) out.add(f); }
  return [...out].map(k => new RegExp(`(?<![\\p{L}\\p{N}])${esc(k)}(?![\\p{L}\\p{N}])`, "iu"));
}

/** A section's heading and as many of the given entries as fit in `room`, whole; the first one clamped when not even it fits. "" when none. Pure. */
function packed(head, entries, room) {
  const out = [];
  let size = head.length + 1;
  for (const e of entries) { const t = e.join("\n"); if (size + t.length + 1 > room) { if (!out.length && room - size > 200) out.push(smartClamp(t, room - size)); break; } out.push(t); size += t.length + 1; }
  return out.length ? `${head}\n${out.join("\n")}` : "";
}
/** The sections of `plan`, in its order, each up to its share and all of them up to `cap`; `pick` says which entries of a section go. Pure. */
function byPlan(sections, plan, cap, pick = (s, e) => e) {
  const out = [];
  let left = cap;
  for (const [key, share] of plan) {
    for (const s of arr(sections).filter(x => x.key === key)) {
      if (left < 200) break;
      const [h, ...lines] = String(s.text).split("\n"), text = packed(under(h), pick(s, entriesOf(lines).filter(e => e.join("").trim())), Math.min(share, left));
      if (text) { out.push(text); left -= text.length + 2; }
    }
  }
  return out.join("\n\n");
}

/** ⛔ WHAT THEY BRING TO THIS PLACE (§3.3, the filter Recall stands in front of): each entry of their people, facts, claims and codex that names this place or
 *  anybody in it, and what happened here before, whole. Nothing is added and nothing is reworded. `names`: this place's names and the people's. Pure. */
export function bringsFrom(sections, names) {
  const keys = keysOf(names), hits = (e) => keys.some(k => k.test(e.join("\n")));
  return byPlan(sections, BRINGS_PLAN, TABLE_CAPS.brings, (s, entries) => (WHOLE_KEYS.includes(s.key) ? entries : entries.filter(hits)));
}

/** ⛔ ONE OF THEM, AS THEIR OWN GAME KNOWS THEM, posted at their seat and again when it has changed: the sheet and what they bring here. `short` is the sheet
 *  their choices carry (`round.sheetPart`), kept so what changes after the copy can be told against it. Pure. */
export function seatPost(sections, { name = "", names = [], at = null, build = null, where = null, short = "", round = null } = {}) {
  const sheet = byPlan(sections, SEAT_PLAN, TABLE_CAPS.seat);
  return { v: HELD_V, name, at, build, where, by: "filter", sheet, brings: bringsFrom(sections, names), short: String(short || ""), slow: slowOf(sections), ...(round != null ? { round } : {}) };
}
/** The parts of a seat that change no more than once a scene (what they carry, their money, companions, crafts, debts), as one short fingerprint: a
 *  change in it is a change a copy should have. "" when the sections don't say how often they change. Pure. */
export function slowOf(sections) {
  const keys = [...SEAT_KEYS, ...BRINGS_KEYS], text = arr(sections).filter(s => keys.includes(s.key) && s.changes && s.changes !== "turn").map(s => `${s.key}\n${s.text}`).join("\n\n");
  if (!text) return "";
  let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}
/** ⛔ CCODE-987 (Q49: Aevi counted 12 writes to the held file in three rounds of three): A SEAT IS POSTED AGAIN WHEN A COPY WOULD READ IT DIFFERENTLY.
 *  Seven of its parts change every turn (the sheet, both quest lists, this place's memory, the people, facts, claims, the codex), so "only when it changed"
 *  was every choice. A seat is read only when a copy is taken, so it goes again when they move, when their build or Recall's lines change, when a slow
 *  part changes, and otherwise once every `SEAT.every` rounds: a copy retaken for drift has them at most that many rounds behind, and the teller's own
 *  seat is always its fresh one. → why it is due, or null. Pure. */
export const SEAT = { every: 4 };
export function seatDue(posted, seat, { round = 0 } = {}) {
  if (!seat) return null;
  if (!posted) return "new";
  if (posted.where !== seat.where) return "moved";
  if (posted.build !== seat.build) return "build";
  if (posted.by !== seat.by || (seat.by === "recall" && posted.brings !== seat.brings)) return "recall";
  if ((posted.slow || "") !== (seat.slow || "")) return "changed";
  if (sameSeat(posted, seat)) return null;
  return Number(round) - Number(posted.round ?? -Infinity) >= SEAT.every ? "behind" : null;
}
/** The same seat, as far as anybody reading it could tell. */
export const sameSeat = (a, b) => !!a && !!b && a.where === b.where && a.sheet === b.sheet && a.brings === b.brings && a.short === b.short;

/** One of them under their name in block 2. A member with no seat yet is known by the sheet their last choice carried, as before this. */
function seatBlock(scene, m, seats) {
  const s = seats[m.characterId], fallback = tableOf(scene).sheets[m.characterId];
  if (!s && !fallback) return `### ${m.name}\nTheir own game has not said who they are yet: go by what they do, and what the others see of them.`;
  return `### ${m.name} — WHO THEY ARE (theirs alone)\n${s ? s.sheet : under(fallback)}${s?.brings ? `\n\nWHAT ${m.name.toUpperCase()} BRINGS TO THIS PLACE, out of their own story (theirs alone until they say or do it):\n${s.brings}` : ""}`;
}
const WHO_HEAD = (names) => `## WHO EACH OF THEM IS, AS THIS SCENE OPENED (${names.join(", ")})
What stands under each name is THAT ONE'S ALONE, as their own game knows them: the others do not know it, and nothing of it may be shown outside that one's private part until they say or do it. The place and its people belong to all of them.`;

/** ⛔ THE COPY, taken by whoever tells first: block 1 the place, block 2 who each of them is, the party's people and facts as they stood, and how to tell it.
 *  `howTo` is `round.storedHowTo(scene)`. `stood` is what the changes are told against later. Pure. */
export function takeCopy(scene, { place = "", seats = {}, howTo = "", by = null, at = null, build = null, where = null } = {}) {
  const who = members(scene), t = tableOf(scene), table = tableForGM(scene) || "";
  const block2 = [WHO_HEAD(who.map(m => m.name)), ...who.map(m => seatBlock(scene, m, seats)), table, howTo].filter(Boolean).join("\n\n");
  return { v: HELD_V, at, by, build, where, for: who.map(m => m.characterId), place: String(place || ""), table: block2,
    stood: { table, sheets: Object.fromEntries(who.map(m => [m.characterId, seats[m.characterId]?.short || t.sheets[m.characterId] || ""])) } };
}

export const SINCE_COPY_HEAD = "## SINCE THIS SCENE BEGAN (what stands above is as it was when the scene began. This is what has changed since, as it now reads. Where they disagree, this wins)";
/** ⛔ WHAT HAS CHANGED SINCE THE COPY (§3.4), from the scene file and the seats, so any game builds the same one: the party's people and facts, each one's sheet
 *  (what they carry, their bars, their quests), whoever came after it with who they are, and whoever has gone. Pure. */
export function sinceCopy(scene, copy, seats = {}) {
  if (!copy) return "";
  const who = members(scene), t = tableOf(scene), out = [], lines = (was, now) => (was === now ? [] : sectionChanges(was || "", now || ""));
  const people = lines(copy.stood?.table, tableForGM(scene) || "");
  if (people.length) out.push(`### The party's people and facts\n${people.map(l => (/^\s*[-•·*]/.test(l) ? l.trim() : `- ${l.trim()}`)).join("\n")}`);
  for (const m of who) {
    if (!arr(copy.for).includes(m.characterId)) {
      const s = seats[m.characterId], sheet = s?.sheet || under(t.sheets[m.characterId] || "");
      out.push(`### ${m.name} — CAME AFTER THE SCENE BEGAN, AND THIS IS WHO THEY ARE (theirs alone)\n${sheet || "Their own game has not said yet: go by what they do."}${s?.brings ? `\n\nWHAT ${m.name.toUpperCase()} BRINGS TO THIS PLACE (theirs alone until they say or do it):\n${s.brings}` : ""}`);
      continue;
    }
    const now = t.sheets[m.characterId], c = now ? lines(copy.stood?.sheets?.[m.characterId], now) : [];
    if (c.length) out.push(`### ${m.name} (theirs alone)\n${c.map(l => (/^\s*[-•·*]/.test(l) ? l.trim() : `- ${l.trim()}`)).join("\n")}`);
  }
  for (const id of arr(copy.for)) if (!who.some(m => m.characterId === id)) out.push(`### Somebody who was here has left the party: what stood under their name above no longer holds, and they are not in this round.`);
  return out.length ? `${SINCE_COPY_HEAD}\n${out.join("\n")}` : "";
}

/** "2.40.6" against "2.40.5": 1, -1 or 0. A build nobody wrote down is the oldest. */
export function byBuild(a, b) {
  const p = (v) => String(v || "0").split(".").map(n => parseInt(n, 10) || 0);
  const x = p(a), y = p(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0) ? 1 : -1;
  return 0;
}

/** ⛔ WHETHER THE COPY IS TAKEN AGAIN, and why: there is none; the party has gone somewhere else; somebody it was taken for has left; what has changed outgrew a
 *  quarter of it (and never under 4,000 characters, as solo scenes go: `RETAKE`); or it was made by another build. A game OLDER than the copy's builds its
 *  own and writes nothing ("older"), so two builds never take turns writing over each other. → null while it holds. Pure. */
export function retakeWhy(copy, { where = null, build = null, ids = [], since = "" } = {}) {
  if (!copy || copy.v !== HELD_V || !copy.table) return "none";
  const b = byBuild(build, copy.build);
  if (b < 0) return "older";
  if (b > 0) return "build";
  if (copy.where !== where) return "moved";
  if (arr(copy.for).some(id => !ids.includes(id))) return "left";
  if (String(since).length > Math.max(RETAKE.floor, RETAKE.share * copy.table.length)) return "drift";
  return null;
}

/** The held file with my seat in it, or null when it already says the same. For `pushMergedFile`, against the file as it now is. Pure. */
export function withSeat(remote, sceneId, characterId, seat) {
  const base = remote && typeof remote === "object" ? remote : { v: HELD_V, sceneId, seats: {}, copies: {} };
  if (sameSeat(base.seats?.[characterId], seat)) return null;
  return { ...base, seats: { ...(base.seats || {}), [characterId]: seat } };
}
/** ⛔ THE COPY, WRITTEN ONCE: only over the one this game read (`was`, null for none). If somebody else's write got there first, theirs stands, and `won`
 *  says so. → { file, won }: `file` null when nothing is to be written. Pure. */
export function withCopy(remote, sceneId, copy, was = null) {
  const base = remote && typeof remote === "object" ? remote : { v: HELD_V, sceneId, seats: {}, copies: {} };
  const there = copyIn(base, copy.where);
  if (there && there.at !== (was?.at ?? null)) return { file: null, won: there };
  const copies = Object.entries({ ...(base.copies || {}), [copy.where]: copy }).sort((a, b) => String(b[1]?.at || "").localeCompare(String(a[1]?.at || ""))).slice(0, COPIES_KEPT);
  return { file: { ...base, copies: Object.fromEntries(copies) }, won: null };
}
