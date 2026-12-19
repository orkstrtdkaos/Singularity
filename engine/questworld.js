// engine/questworld.js — one quest, one record, in the one world (CCODE-1170; the one list §12 (f)).
//
// ⛔ ERIK, 2026-12-18: "Quests that some players are on are actually part of the world, and other players hear about that. So it's not like they can restart that quest. It's not a fixed thing. It's an opportunity for plot to
// develop in the game, through players."
//
// BEFORE: a written quest was copied whole into each character's log. Four of the family's characters had taken up "What the Water Remembers"; two had finished it, each their own way, and the other two were still at its first part.
// NOW the world keeps one record of each (`world/quests/valley.json`): who is on it, which part it has reached and who brought it there, and how it ended. ⛔ Somebody who takes it up comes into it AS IT STANDS. Two can be on it at
// once, and what one does has happened for the other. Finished is finished, for everybody. A quest can say that only one may hold it at a time (`oneAtATime`), or only one ever (`unique`, with the reason in the world).
// ⚠️ A quest somebody had in their log before there was a record stays theirs, as it was: it neither jumps ahead nor is closed under them (`QUESTS_SINCE`).
//
// ⚠️ PURE. A character's own story is nobody else's, and is never written here. Only characters' names are.

import { slugify, isRealQuest, structuredQuestRecord } from "./quests.js";
import { smartClamp } from "./namematch.js";

export const QUESTS_FILE = "world/quests/valley.json", QUESTS_SINCE = "2026-12-19T00:00:00.000Z";
const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const num = (v, d = 0) => (v == null || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const list = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
/** `rules.quests.oneRecord`: "off" is a copy for each, as before. */
export const oneRecord = (rules = {}) => String(rules?.quests?.oneRecord || "live") !== "off";
export const whoseQuest = (c) => `${c?.playerKey || "anon"}:${c?.id || "char"}`;
/** Is this quest the world's: written, and nobody's own story? Pure. */
export const worldsOwn = (def) => !!def && isRealQuest(def) && !def.boundToCharacter && !def.boundToPlayer && !/_personal_arc$/.test(String(def.arcId || ""));
const ENDED = ["resolved", "completed", "failed"];
/** Taken up before there was a record: theirs alone. */
export const before = (q) => !q?.startedAt || q.startedAt < QUESTS_SINCE;

/** WHAT THIS CHARACTER'S GAME KNOWS of the written quests it is on, for the one record. Pure → `{ [questId]: entry }`. */
export function questsMine(character, defs = [], { at = null, worldDay = null } = {}) {
  const out = {}, key = whoseQuest(character), byId = new Map(arr(defs).filter(worldsOwn).map(d => [slugify(d.id), d]));
  for (const q of arr(character?.quests)) {
    const def = byId.get(q.id); if (!def || !q.structured) continue; const old = before(q), ended = ENDED.includes(q.status) && !!(q.outcomeId || q.outcomeName), over = ENDED.includes(q.status), stage = Math.max(0, Math.min(num(q.stageIndex), arr(def.stages).length)), who = character.name || "somebody";
    out[q.id] = { id: q.id, name: def.name, on: { [key]: { name: who, stage, status: !over ? "on" : ended ? "done" : "left", at, ...(q.startedWorldDay != null ? { since: q.startedWorldDay } : {}), ...(old ? { own: true } : {}) } },
      stage: old ? 0 : stage, stagesBy: old ? {} : Object.fromEntries(arr(def.stages).slice(0, stage).map(s => [s.id, { by: key, name: who, day: worldDay }])),
      // an ending from before there was a record is the world's too: nobody begins that quest again. Those who had it in their log already keep it
      finished: ended && !q.closedBy ? { outcome: q.outcomeId || null, name: q.outcomeName || null, by: key, byName: who, day: q.resolvedWorldDay ?? worldDay, at: q.resolvedAt || at } : null };
  }
  return out;
}
const earlier = (a, b) => (!a ? b : !b ? a : String(a.at || "~") <= String(b.at || "~") ? a : b);
/** Two games' records made one: everybody on it, the furthest part, whoever first brought it to each, and the first ending. Pure. */
export function mergeQuests(mine = {}, theirs = {}) {
  const out = { ...(theirs || {}) };
  for (const [id, m] of Object.entries(mine || {})) {
    const t = out[id]; if (!t) { out[id] = m; continue; } const on = { ...(t.on || {}) }; for (const [k, x] of Object.entries(m.on || {})) on[k] = on[k] && String(on[k].at || "") > String(x.at || "") ? on[k] : { ...on[k], ...x };
    out[id] = { id, name: m.name || t.name, on, stage: Math.max(num(t.stage), num(m.stage)), stagesBy: { ...(m.stagesBy || {}), ...(t.stagesBy || {}) }, finished: earlier(t.finished, m.finished), ...(t.ripples || m.ripples ? { ripples: t.ripples || m.ripples } : {}) };   // CCODE-1172: the first ripples written stand
  }
  return out;
}
/** Two records that say the same, whatever order they were written in. Pure. */
export const sameQuests = (a, b) => { const k = (x) => JSON.stringify(Object.entries(x || {}).sort(([p], [q]) => (p < q ? -1 : 1)).map(([id, r]) => [id, num(r.stage), r.finished?.by || null, Object.entries(r.on || {}).sort(([p], [q]) => (p < q ? -1 : 1)).map(([c, o]) => [c, o.stage, o.status])])); return k(a) === k(b); };

/** ⛔ HOW A QUEST STANDS, to somebody who isn't on it: `{ state: "free" | "shared" | "held" | "taken" | "over", stage, who, why? }`. Pure. */
export function questStanding(def, world = {}, { key = null } = {}) {
  const r = world?.[slugify(def?.id || "")]; if (!r || !worldsOwn(def)) return { state: "free", stage: 0, who: [] };
  const others = Object.entries(r.on || {}).filter(([k, o]) => k !== key && !o.own), now = others.filter(([, o]) => o.status === "on").map(([, o]) => o.name), ever = others.map(([, o]) => o.name);
  if (r.finished && r.finished.by !== key) return { state: "over", stage: num(r.stage), who: [r.finished.byName], how: r.finished.name || null, day: r.finished.day ?? null, why: `it is over: ${r.finished.byName} saw it through${r.finished.name ? ` (${r.finished.name})` : ""}` };
  if (def.unique && ever.length) return { state: "taken", stage: num(r.stage), who: ever, why: String(def.unique?.reason || def.unique === true ? def.unique?.reason || `there is only one of it, and ${ever[0]} has it` : def.unique) };
  if (def.oneAtATime && now.length) return { state: "held", stage: num(r.stage), who: now, why: `${list(now)} ${now.length === 1 ? "has" : "have"} taken it up, and it is only for one at a time` };
  return { state: now.length || num(r.stage) > 0 ? "shared" : "free", stage: num(r.stage), who: now };
}
/** ⛔ COMING INTO IT AS IT STANDS: a quest just begun is brought to the part the world has reached, with what happened before they came, and by whom. Changes the quest. → how many parts were behind it already. */
export function comeInto(q, def, world = {}, { key = null } = {}) {
  const r = world?.[slugify(def?.id || "")]; if (!q || !r || before(q)) return 0; const total = arr(def.stages).length, to = Math.min(num(r.stage), total - 1), from = num(q.stageIndex); if (to <= from) return 0;
  const told = []; for (const s of arr(def.stages).slice(from, to)) { const by = r.stagesBy?.[s.id]; if (!arr(q.completedStages).includes(s.id)) q.completedStages = [...arr(q.completedStages), s.id]; if (!by || by.by !== key) told.push(`${by?.name ? `${by.name} had been here before you` : "Already so"}: ${String(s.change || s.objective || s.title || "").replace(/^(?:codex|world|standing|item)s?:\s*/i, "")}`); }
  q.stageIndex = to; q.progress = [...arr(q.progress), ...told.map(t => smartClamp(t, 400))].slice(-12); q.cameInAt = from === 0 ? to : q.cameInAt ?? null; return to - from;
}
/** ⛔ WHAT OTHERS HAVE DONE SINCE, on the quests this character is on: brought further, or over. Their own from before the record are left alone. Changes the character's quests. → `[{ id, name, kind: "on" | "over", said }]`. */
export function followWorld(character, defs = [], world = {}, { nowISO = null } = {}) {
  const out = [], key = whoseQuest(character), byId = new Map(arr(defs).filter(worldsOwn).map(d => [slugify(d.id), d]));
  for (const q of arr(character?.quests)) {
    const def = byId.get(q.id), r = def ? world?.[q.id] : null; if (!r || q.status !== "active" || before(q)) continue;
    if (r.finished && r.finished.by !== key) { q.status = "completed"; q.closedBy = { name: r.finished.byName, day: r.finished.day ?? null }; q.outcomeName = r.finished.name || null; q.awaitingResolution = false; q.endedAt = nowISO; const said = `${r.finished.byName} saw ${def.name} through${r.finished.name ? `: ${r.finished.name}` : ""}. It's over, for everybody.`; q.progress = [...arr(q.progress), said].slice(-12); out.push({ id: q.id, name: def.name, kind: "over", said }); continue; }
    const was = num(q.stageIndex), n = comeInto(q, def, world, { key }); if (n) { const who = [...new Set(arr(def.stages).slice(was, was + n).map(s => r.stagesBy?.[s.id]).filter(b => b && b.by !== key).map(b => b.name))]; out.push({ id: q.id, name: def.name, kind: "on", said: `${who.length ? list(who) : "Somebody"} brought ${def.name} further while you were elsewhere. It stands now at: ${def.stages[q.stageIndex]?.objective || def.stages[q.stageIndex]?.title || "its end"}` }); }
  }
  return out;
}
/** Who else is on the quests this character has, for the storyteller. Null when nobody is. Pure. */
export function othersOnIt(character, defs = [], world = {}) {
  const key = whoseQuest(character), me = character?.name || "the character", lines = arr(character?.quests).filter(q => q.status === "active" && q.structured && !before(q)).map(q => { const def = arr(defs).find(d => slugify(d.id) === q.id), r = world?.[q.id]; if (!worldsOwn(def) || !r) return null; const on = Object.entries(r.on || {}).filter(([k, o]) => k !== key && !o.own && o.status === "on").map(([, o]) => o.name), did = [...new Set(Object.values(r.stagesBy || {}).filter(b => b.by !== key).map(b => b.name))]; return on.length || did.length ? `- ${def.name}: ${on.length ? `${list(on)} ${on.length === 1 ? "is" : "are"} on this too, somewhere, about their own part of it.` : ""}${did.length ? ` ${list(did)} brought it as far as it had come; people here remember them, and may take ${me} for one of theirs.` : ""}` : null; }).filter(Boolean);
  return lines.length ? `OTHERS IN THIS SAME WORLD, ON THE SAME MATTER (other players' characters: never decide what they do, only what is said of them):\n${lines.join("\n")}` : null;
}
/** The news of it, once in each game: somebody took one up, or saw it through. `told` is the game's own list. Changes `told`. */
export function questsNews(world = {}, told = {}, { selfKey = null, defs = [], max = 2 } = {}) {
  const out = []; for (const r of Object.values(world || {})) {
    const def = arr(defs).find(d => slugify(d.id) === r.id); if (!worldsOwn(def)) continue;
    if (r.finished) { const k = `${r.id}#over`; if (!told[k]) { told[k] = true; if (r.finished.by !== selfKey) out.push({ text: `${r.finished.byName} saw ${def.name} through${r.finished.name ? `: ${r.finished.name}` : ""}.`, section: "world" }); } continue; }
    for (const [key, o] of Object.entries(r.on || {})) { if (o.own || o.status !== "on") continue; const k = `${r.id}@${key}`; if (told[k]) continue; told[k] = true; if (key !== selfKey) out.push({ text: `${o.name} has taken up ${def.name}.`, section: "world" }); }
  }
  return out.slice(0, max);
}
