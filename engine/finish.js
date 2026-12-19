// ═══ ⛔ CCODE-995 — A FINISH LANDS, SIZED FROM THE RECORD (spec §33.3, §33.7; Q12 step 5) ═══
// Erik 12-16: "when you accomplish something it's felt"; 12:45: "if you finish something, maybe we set a medium impact threshold, it should show you a picture
// and indicate things the journey took and the payoff. I agree completely on not needing one for every question answered."
// ⛔ THE SIZE IS READ FROM WHAT CLOSED, NEVER GUESSED:
//   large:  an ending that closed or turned an arc; a structured quest's decision taken; a great figure beaten;
//   medium: a real quest ended (`isRealQuest`); a named foe beaten (somebody on record);
//   small:  a promise the character made, kept; a debt paid off; an errand, or a made-up quest with one stage.
//   A question answered is never a finish: it's movement.
// ⛔ A SMALL FINISH GETS ONE GOOD SENTENCE AND ONE CHANGED THING. Medium and up get the full telling, a Chronicle line, a picture and the finish card.
// ⛔ THE CARD IS READ FROM RECORDS, NEVER WRITTEN FRESH. What it took: days and beats since it was taken up, coin and goods paid on the way (the board's
// ledger of each beat's `exchangeOps`, `debtOps` and `inventoryRemove`), health lost (the board sees it fall), who was crossed on the way (regard logs), what
// was given up (the endings a choice closed). What it paid: the ending's effects as applied, in the same words as the decision's lines, all of them but a secret.
// The picture's brief is the same two halves: the cost in the body, the payoff in the scene.
import { isRealQuest, outcomeAvailability } from "./quests.js";
import { effectLine } from "./endinglines.js";

export const FINISH = { ledger: 60, weights: 12, landed: 40, crossed: 4, lines: 6 };
const ARCS = new Set(["arc", "arc_stage", "world_arc"]);
const arr = (v) => (Array.isArray(v) ? v : []);
const num = (v) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
const plain = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

/** How big this finish is, or null when it isn't one. Pure.
 *  `kind`: quest | foe | promise | debt | thread. */
export function finishSize({ kind = "quest", quest = null, applied = [], great = false, named = false } = {}) {
  if (kind === "thread") return null;
  if (kind === "promise" || kind === "debt") return "small";
  if (kind === "emergency") return "medium";   // CCODE-996: an emergency handled
  if (kind === "foe") return great ? "large" : named ? "medium" : null;
  if (!quest) return null;
  if (arr(applied).some((a) => ARCS.has(a?.type))) return "large";
  if (quest.structured && arr(quest.outcomes).length && arr(quest.stages).length > 1) return "large";
  return isRealQuest(quest) ? "medium" : "small";
}
export const pictured = (size) => size === "medium" || size === "large";

/** What one beat paid, from its own records: coin by currency (shards when none is named), and goods gone. Pure. */
export function beatPaid(turn, { food = null } = {}) {
  const coin = {}, add = (n, cur) => { if (n > 0) coin[cur || "shards"] = (coin[cur || "shards"] || 0) + n; };
  for (const o of arr(turn?.exchangeOps)) { if (o?.op === "pay") add(num(o.amount) || 0, o.currency); else if (o?.op === "buy") add(num(o.price) || 0, o.currency); }
  for (const o of arr(turn?.debtOps)) if (o?.op === "settle") add(num(o.amount) || 0, o.currency);
  const goods = arr(turn?.characterDeltas?.inventoryRemove).map((x) => plain(typeof x === "string" ? x : x?.name)).filter((x) => x && !food?.(x));   // a meal eaten is no price paid
  return { coin, goods };
}
/** ⛔ Keep this beat's cost on the board: what was paid, and the health that fell since the beat before. Changes `character.plotBoard`. */
export function noteCost(character, turn, { beat = null, now = Date.now(), food = null } = {}) {
  const pb = character.plotBoard = character.plotBoard || {}, { coin, goods } = beatPaid(turn, { food });
  const hp = num(character.health); let hurt = 0;
  if (hp != null) { if (num(pb.hp) != null && pb.hp > hp) hurt = pb.hp - hp; pb.hp = hp; }
  if (!Object.keys(coin).length && !goods.length && !hurt) return null;
  const row = { at: beat ?? pb.beat ?? 0, t: now, ...(Object.keys(coin).length ? { coin } : {}), ...(goods.length ? { goods } : {}), ...(hurt ? { hurt } : {}) };
  pb.ledger = [...arr(pb.ledger), row].slice(-FINISH.ledger);
  return row;
}

/** When this quest was taken up: a time, and a board beat when the board saw it come. Pure. */
function startOf(character, quest) {
  // ⛔ CCODE-1159 (Aevi's P190, F444): THE DAYS WERE ALWAYS 0. The day it ended is the character's own clock's and the day it began was the world's, 160 days ahead. Both are the character's now (`startedDay`), and a story from before that says
  //  no days at all. Their own story is on the board under its arc
  const t = Date.parse(quest?.startedAt || "") || null, seen = character?.plotBoard?.seen || {}, on = seen[`quest:${quest?.id}`] || (quest?.arcId ? seen[`arc:${quest.arcId}`] : null) || seen[`arc:${quest?.id}`];
  return { t, beat: num(on?.from), day: num(quest?.startedDay) };
}
/** ⛔ The finish card: what it took and what it paid, read from records. Pure.
 *  → { took: { days, beats, coin, goods, hurt, crossed, gaveUp }, paid: [line…] } */
export function finishCard(character, quest, { outcome = null, applied = null, day = null, content = {}, note = null } = {}) {
  const pb = character?.plotBoard || {}, s = startOf(character, quest);
  const since = (r) => (s.t != null && num(r.t) != null ? r.t >= s.t : s.beat != null ? num(r.at) >= s.beat : false);
  const rows = arr(pb.ledger).filter(since), coin = {}, goods = [];
  let hurt = 0;
  for (const r of rows) { for (const [c, n] of Object.entries(r.coin || {})) coin[c] = (coin[c] || 0) + n; goods.push(...arr(r.goods)); hurt += num(r.hurt) || 0; }
  const crossed = [];
  for (const p of Object.values(character?.npcRegistry || {})) {
    const hit = arr(p?.regard?.log).some((l) => l?.did === "crossed" && num(l.by) < 0 && (s.day != null && num(l.day) != null ? l.day >= s.day : false));
    if (hit && p.name) crossed.push(plain(p.name));
  }
  let gaveUp = [];
  try { gaveUp = outcomeAvailability(quest).closed.filter((o) => o.shut === "chose" && o.id !== outcome?.id).map((o) => `${plain(o.name)} (${plain(o.why)})`); } catch { /* an unstructured quest has none */ }
  const took = { days: s.day != null && num(day) != null ? Math.max(0, day - s.day) : null, beats: s.beat != null && num(pb.beat) != null ? Math.max(0, pb.beat - s.beat) : null,
    coin, goods: [...new Set(goods)], hurt, crossed: crossed.slice(0, FINISH.crossed), gaveUp };
  // What it paid: each effect the ending carries that was applied, in the decision's words, a secret never. `applied` is the engine's own list of what landed.
  const left = {}; for (const a of arr(applied)) left[a?.type] = (left[a?.type] || 0) + 1;
  const paid = [];
  for (const e of arr(outcome?.effects)) {
    if (applied && !(left[e?.type] > 0)) continue;
    if (applied) left[e.type]--;
    const l = effectLine(e, { content, character, quest }); if (l) paid.push(l.text);
  }
  if (!paid.length && note) paid.push(plain(note));
  return { took, paid: paid.slice(0, FINISH.lines) };
}
/** The card's "what it took" half, as short phrases. Pure. */
export function tookSaid(took = {}) {
  const out = [], coin = Object.entries(took.coin || {}).map(([c, n]) => `${Math.round(n)} ${c}`);
  if (took.days != null || took.beats != null) out.push([took.days != null ? `${took.days} day${took.days === 1 ? "" : "s"}` : null, took.beats != null ? `${took.beats} beat${took.beats === 1 ? "" : "s"}` : null].filter(Boolean).join(", "));
  if (coin.length) out.push(`${coin.join(", ")} paid`);
  if (arr(took.goods).length) out.push(`gone: ${took.goods.slice(0, 4).join(", ")}`);
  if (took.hurt) out.push(`${Math.round(took.hurt)} health lost`);
  if (arr(took.crossed).length) out.push(`crossed: ${took.crossed.join(", ")}`);
  if (arr(took.gaveUp).length) out.push(`given up: ${took.gaveUp.join("; ")}`);
  return out.filter(Boolean);
}
/** ⛔ The picture's brief: the cost in the body, the payoff in the scene. Pure. */
export function finishBrief(card, { who = "the character", title = "", ending = "" } = {}) {
  const t = card?.took || {}, body = [t.hurt ? "hurt and tired" : "tired", arr(t.goods).length ? `without ${t.goods.slice(0, 2).join(" or ")}` : null].filter(Boolean).join(", ");
  const scene = arr(card?.paid).slice(0, 2).join("; ");
  return plain(`${who}, ${body}, at the end of ${title || "it"}${ending ? `, as ${ending}` : ""}. ${scene ? `Around them: ${scene}.` : ""}`);
}

/** ⛔ The storyteller's slot for a finish, by its size. Pure. */
export function finishSlot(f) {
  if (!f) return "";
  if (!pictured(f.size)) return `${f.what}. A small finish: give it one good sentence and one changed thing, and go on. No parade.`;
  const took = tookSaid(f.card?.took), paid = arr(f.card?.paid);
  return [`${f.what}. A ${f.size} finish: tell it whole. What was done, what it cost${took.length ? ` (${took.join("; ")})` : ""}, what changed${paid.length ? ` (${paid.join("; ")})` : ""}, and who saw.`,
    f.size === "large" ? "The world answers within a beat: news of it reaches people, and those it touched act on it." : null,
    f.quest ? `The choices after it open what's next. None of them is more of "${f.quest}" itself.` : "The choices after it open what's next, not more of the same."].filter(Boolean).join(" ");
}

const STOP = new Set(["the", "and", "with", "from", "into", "your", "their", "them", "that", "this", "what", "where", "when", "about", "back", "before", "after", "again", "find", "take", "make", "have", "will"]);
const words = (s) => new Set((String(s || "").toLowerCase().match(/[\p{L}\p{N}']+/gu) || []).map((w) => w.replace(/'s$/, "")).filter((w) => w.length > 3 && !STOP.has(w)));
/** ⛔ The choices after a finish don't repeat the quest's own actions: a choice that shares two words with one of its stages, or carries its whole title,
 *  goes; two are always left. Pure. */
export function notMoreOfIt(choices, quest) {
  const list = arr(choices); if (!quest || list.length <= 2) return list;
  const stages = arr(quest.stages).map((s) => words(s?.objective || s?.name || "")).filter((w) => w.size), title = words(quest.title || quest.name || "");
  const overlap = (c) => { const w = words(c?.label || c?.text || ""); let most = 0;
    for (const s of stages) { let n = 0; for (const x of s) if (w.has(x)) n++; most = Math.max(most, n); }
    return title.size && [...title].every((x) => w.has(x)) ? 9 : most; };
  const scored = list.map((c, i) => ({ c, i, o: overlap(c) })), keep = scored.filter((x) => x.o < 2);
  const out = keep.length >= 2 ? keep : [...scored].sort((a, b) => a.o - b.o || a.i - b.i).slice(0, 2).sort((a, b) => a.i - b.i);
  return out.map((x) => x.c);
}

const RANK = { small: 1, medium: 2, large: 3 };
/** ⛔ Land a finish: kept on the board until a telling has shown it (its picture and card) and told it (the slot), written in the Chronicle when it's medium
 *  or more (unless the engine wrote one). A finish lands once, and a bigger one still waiting isn't pushed aside by a smaller. Changes `character`.
 *  → the finish, or null. */
export function landFinish(character, f, { beat = null, day = null, chronicled = false } = {}) {
  if (!f?.size || !f.key) return null;
  const pb = character.plotBoard = character.plotBoard || {};
  if (arr(pb.landed).includes(f.key)) return null;
  pb.landed = [...arr(pb.landed), f.key].slice(-FINISH.landed);
  const out = { ...f, at: beat ?? pb.beat ?? 0, day, told: false, shown: false }, wait = pb.finish;
  if (!(wait && !(wait.told && wait.shown) && RANK[wait.size] > RANK[f.size])) pb.finish = out;
  if (pictured(f.size) && !chronicled) (character.chronicle = character.chronicle || []).push(plain(`${f.what}.${arr(f.card?.paid).length ? ` ${f.card.paid.slice(0, 2).join("; ")}.` : ""}`));
  return out;
}
/** Each beat's weight, kept for the Machine tab: ordinary, or a finish by size. Changes `character.plotBoard`. */
export function noteWeight(character, w, { beat = null } = {}) {
  const pb = character.plotBoard = character.plotBoard || {};
  pb.weights = [...arr(pb.weights), { at: beat ?? pb.beat ?? 0, w }].slice(-FINISH.weights);
  return w;
}
/** A Chronicle entry in words: the engine's resolution records are objects. Pure. */
export const chronicleText = (e) => (typeof e === "string" ? e : e && typeof e === "object" ? plain([e.title && e.outcome ? `${e.title}: ${e.outcome}.` : e.title || "", e.summary || e.text || ""].filter(Boolean).join(" ")) : "");
