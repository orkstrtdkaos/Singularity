// worldengine.js — CCODE-1139 · ONE OFFSTAGE WORLD ENGINE, build (a): THE ARCS. Erik, 12-18: "there needs to be only 1 offstage world engine and it's effects. the players can add to
// that, but their own game doesn't control and run it... every month have the result take effect... that way it's not changing too fast and players have a chance to really push
// forward or back. They should get a heads up somewhere on what the current net effect will have on them and what they might do to push it back."
//
// Every save ran its own offstage world: some 75 figures pushed the arcs in each game, each game rolled its own, and only the players' pushes were shared. So one arc stood at its first
// stage in some games and its last in others. Now an arc has ONE state, in `world/arcs/world.json`. A daily job (scripts/world_engine.mjs, run by GitHub) counts the offstage world's
// lean once for everybody; a player's push goes into the month's count as it happens, with who and why; and at the month's turn the arc moves one stage at most.
//
// ⛔ A GAME READS THE STATE AND ADDS PUSHES. It never moves an arc. ⛔ PLAYERS OUTWEIGH THE OFFSTAGE WORLD: all the figures together count for at most 1 in a month; a quest's ending
// counts 1 to 3. What is left over after a turn carries into the next month, so a slow lean tells in the end and one push is never wasted.
// The starting stages are rooted in what the most-played saves did (`arc.world` in greater_arcs.json; po/PLAN_ccode_one_world_engine.md). The figures' fights, deaths and births are build
// (b), the powers (c): each game still runs those. `rules.worldEngine` "off" is the game before this. Pure: the job and the sync do the reading and writing.

import { dayDraw } from "./powerminds.js";

export const ARCS_FILE = "world/arcs/world.json";
export const ENGINE = { turnDays: 30, off: 1, swing: 0.4, carry: 0.9, push: 3, historyKept: 12, warnDays: 7 };
export const engineOn = (rules = {}) => rules?.worldEngine === "live";
const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const num = (x, d = 0) => (Number.isFinite(Number(x)) && x !== null && x !== "" ? Number(x) : d);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const r2 = (x) => Math.round(x * 100) / 100;
/** The day of the next turn after a day: every 30th world day. Pure. */
export const nextTurn = (day) => (Math.floor(num(day) / ENGINE.turnDays) + 1) * ENGINE.turnDays;
const fresh = (arc) => ({ stage: num(arc?.world?.stage, num(arc?.currentStage, 1)), since: arc?.world?.since ?? null, carry: 0, off: 0, pushes: [], history: [] });

/** The world's arcs as the content starts them: each where what has been played has brought it. Pure. */
export function seedArcs(arcs = [], day = 0) { return { schemaVersion: 1, region: "valley", lastDay: num(day), turn: nextTurn(day), arcs: Object.fromEntries(arr(arcs).map(a => [a.id, fresh(a)])) }; }
/** The shared state, whole: an arc written since the file was made gets its place in it. Pure. */
export function wholeState(state, arcs = [], day = 0) {
  const s = state?.arcs && typeof state.arcs === "object" ? { ...state, arcs: { ...state.arcs } } : seedArcs(arcs, day);
  for (const a of arr(arcs)) s.arcs[a.id] = { ...fresh(a), ...(s.arcs[a.id] || {}) };
  return { ...s, lastDay: num(s.lastDay, num(day)), turn: num(s.turn, nextTurn(day)) };
}

/** Which way the offstage world leans on an arc, from -1 to 1: each living figure's care for it, by its weight; a wounded one counts half, one stopped or dead not at all. Null when nobody offstage
 *  cares about it: then only players move it. Pure. */
export function leanOf(arcId, roster = [], { affinities = (f) => arr(f?.arcAffinities || [f?.arcAffinity]), sign = (d) => Math.sign(num(d)), statusOf = () => null } = {}) {
  let net = 0, all = 0;
  for (const f of arr(roster)) {
    const st = statusOf(f.id), part = st === "dead" || st === "stopped" ? 0 : st === "wounded" ? 0.5 : 1;
    for (const a of affinities(f)) if (a?.arcId === arcId && part) { const w = Math.max(1, num(a.weight, 1)) * part; net += sign(a.dir) * w; all += w; }
  }
  return all ? net / all : null;
}
/** One day of it: the lean, and a swing that holds for the month and is the same wherever it is worked out; nothing where nobody leans. Pure. */
export function offstageDay(arcId, day, lean) { if (lean == null) return 0; const month = Math.floor((num(day) - 1) / ENGINE.turnDays); return (clamp(lean, -1, 1) + (dayDraw(`arc|${arcId}`, month) - 0.5) * 2 * ENGINE.swing) / ENGINE.turnDays; }

const pushed = (a) => arr(a?.pushes).reduce((n, p) => n + num(p.amount), 0);
/** The month's count as it stands: carried over, the offstage world's, and the players'. Pure. */
export const countOf = (a) => num(a?.carry) + clamp(num(a?.off), -ENGINE.off, ENGINE.off) + pushed(a);
const stepOf = (count) => (count >= 1 ? 1 : count <= -1 ? -1 : 0);

/** ⛔ THE TURN: one stage at most, the way the count leans; the rest carries; the month begins again. Changes nothing; returns the arc as it is after. Pure. */
export function turnArc(a, total, day) {
  const count = countOf(a), want = stepOf(count), to = clamp(num(a.stage, 1) + want, 1, total), moved = to - num(a.stage, 1);
  const rest = clamp(count - moved, to === 1 ? 0 : -ENGINE.carry, to === total ? 0 : ENGINE.carry);   // weight against an arc that can go no lower isn't saved up against whoever pushes it next
  const line = { day, from: a.stage, to, count: r2(count), ids: arr(a.pushes).map(p => p.id), by: arr(a.pushes).map(p => ({ name: p.name, amount: p.amount, why: p.why })) };
  return { ...a, stage: to, since: moved ? day : a.since, carry: r2(rest), off: 0, pushes: [], history: moved || line.by.length ? [...arr(a.history), line].slice(-ENGINE.historyKept) : arr(a.history) };
}
/** ⛔ THE ENGINE'S OWN WORK: every day since it last ran, counted once, and each turn it passes made. A day already counted is never counted again, so it can be run as often as it likes. Pure. */
export function runDays(state, { arcs = [], leans = {}, today = 0 } = {}) {
  const s = wholeState(state, arcs, today), turned = [];
  for (let d = s.lastDay + 1; d <= num(today); d++) {
    for (const a of arr(arcs)) {
      let x = s.arcs[a.id]; const total = arr(a.stages).length || 1;
      x = { ...x, off: num(x.off) + offstageDay(a.id, d, leans[a.id] ?? null) };
      if (d >= s.turn) { const was = x.stage; x = turnArc(x, total, d); if (x.stage !== was) turned.push({ arcId: a.id, from: was, to: x.stage, day: d }); }
      s.arcs[a.id] = { ...x, off: Math.round(x.off * 1e4) / 1e4 };
    }
    if (d >= s.turn) s.turn = nextTurn(d);
    s.lastDay = d;
  }
  return { state: s, turned };
}

/** ⛔ A GAME'S PART: pushes added to the month's count, each once (by its id). An author's word sets a stage outright. Pure. */
export function addPushes(state, pushes = [], arcs = [], day = 0) {
  const s = wholeState(state, arcs, day);
  for (const p of arr(pushes)) {
    const a = s.arcs[p.arcId], def = arr(arcs).find(x => x.id === p.arcId); if (!a || !def) continue;
    if ([...arr(a.pushes), ...arr(a.history)].some(x => x.id === p.id || arr(x.ids).includes(p.id))) continue;   // sent twice is counted once, even after a turn
    if (p.set != null) { const to = clamp(Math.round(num(p.set, a.stage)), 1, arr(def.stages).length || 1); s.arcs[p.arcId] = { ...a, stage: to, since: p.day ?? a.since, history: [...arr(a.history), { id: p.id, day: p.day ?? null, from: a.stage, to, by: [{ name: p.name, why: p.why || "the author's word" }] }].slice(-ENGINE.historyKept) }; continue; }
    const amount = r2(clamp(num(p.amount), -ENGINE.push, ENGINE.push)); if (!amount) continue;
    s.arcs[p.arcId] = { ...a, pushes: [...arr(a.pushes), { id: p.id, by: p.by, name: p.name, amount, day: p.day ?? null, why: p.why || null }] };
  }
  return s;
}
/** What this character has pushed since it was last sent: the difference on each arc, with what did it. `ws.arcSent` remembers; the first time, what was pushed before the engine is already in
 *  the stages the world starts from, and isn't sent again. Pure. */
export function newPushes(character, { day = null, titleOf = () => null } = {}) {
  const ws = character?.worldState || {}, first = !ws.arcSent, out = [], sent = { ...(ws.arcSent || {}) };
  for (const [arcId, st] of Object.entries(ws.arcStages || {})) {
    if (st?.setTo != null) { out.push({ id: `${character.id}|${arcId}|set|${st.setTo}|${day}`, arcId, by: character.id, name: character.name, set: st.setTo, day, why: "the author's word" }); continue; }
    const now = num(st?.push), was = first ? now : num(sent[arcId]);
    if (Math.abs(now - was) >= 0.01) out.push({ id: `${character.id}|${arcId}|${r2(now)}|${st.sinceDay ?? day}`, arcId, by: character.id, name: character.name, amount: r2(now - was), day, why: titleOf(st) || null });
    sent[arcId] = now;
  }
  return { pushes: out, sent };
}
/** An arc's one stage, as this save last read it; before it has ever read it, where the content starts it. Null for an arc that isn't one of the world's. Pure. */
export function worldStageOf(arcs = [], ws = {}, arcId) {
  const def = arr(arcs).find(a => a.id === arcId); if (!def) return null;
  return clamp(num(ws?.worldArcs?.arcs?.[arcId]?.stage, fresh(def).stage), 1, arr(def.stages).length || 1);
}

/** ⛔ WHERE IT IS GOING: the count if the month runs on as it has, what that does at the turn, and who has pushed. `days` is how many are left. Pure. */
export function forecast(arc, ws = {}, { day = 0, me = null } = {}) {
  const s = ws?.worldArcs, a = s?.arcs?.[arc?.id] || fresh(arc), turn = num(s?.turn, nextTurn(day)), total = arr(arc?.stages).length || 1;
  const left = Math.max(0, turn - num(day)), ran = Math.max(1, num(s?.lastDay, day) - (turn - ENGINE.turnDays)), whole = clamp(num(a.off) / ran * ENGINE.turnDays, -ENGINE.off, ENGINE.off);
  const off = s ? (ran >= 3 ? whole : num(a.off)) : 0, count = num(a.carry) + off + pushed(a), step = stepOf(count), to = clamp(num(a.stage, 1) + step, 1, total);
  return { stage: num(a.stage, 1), to, step: to - num(a.stage, 1), count: r2(count), leaning: count > 0.25 ? 1 : count < -0.25 ? -1 : 0, offstage: off > 0.15 ? 1 : off < -0.15 ? -1 : 0, turn, days: left,
    short: step || !count ? 0 : r2(1 - Math.abs(count)), players: arr(a.pushes).map(p => ({ name: p.name, mine: !!me && p.by === me, way: Math.sign(p.amount), why: p.why, strong: Math.abs(p.amount) >= 2 })), history: arr(a.history) };
}

/** What a stage's effects mean for ONE character: their own crafts, the roads, the trade. `{ key, text }`, so two stages can be set side by side. Pure. */
function forMe(effects = [], { mine = {}, crosses = false, traditionName = (t) => t } = {}) {
  const out = new Map(), pct = (m) => Math.round(Math.abs(m - 1) * 100);
  for (const e of arr(effects)) {
    if (e.kind === "craftCost") for (const t of arr(e.match?.traditions || ["*"])) {
      const n = t === "*" ? Object.values(mine).reduce((x, y) => x + y, 0) : t === "__crossDomain__" ? (crosses ? 1 : 0) : num(mine[t]); if (!n || num(e.mult, 1) === 1) continue;
      const what = t === "*" ? "every craft of yours" : t === "__crossDomain__" ? "the crafts you have from other peoples" : `your ${n === 1 ? "" : `${n} `}${traditionName(t)} craft${n === 1 ? "" : "s"}`;
      out.set(`craft|${t}`, { what, mult: num(e.mult, 1), say: (m) => `${what} ${n === 1 && t !== "*" && t !== "__crossDomain__" ? "costs" : t === "*" ? "costs" : "cost"} ${pct(m)}% ${m > 1 ? "more" : "less"} to use` });
    }
    if (e.kind === "travelCost" && num(e.mult, 1) !== 1) out.set("roads", { what: "the roads", mult: num(e.mult, 1), say: (m) => `the roads take ${pct(m)}% ${m > 1 ? "longer" : "less time"}` });
    if (e.kind === "priceShift") out.set(`price|${e.goods}`, { what: String(e.goods).replace(/_/g, " "), mult: 1 + num(e.demandDelta), say: () => `the price of ${String(e.goods).replace(/_/g, " ")} goes ${num(e.demandDelta) > 0 ? "up" : "down"}` });
  }
  return out;
}
/** ⛔ WHAT THE TURN WOULD CHANGE FOR THEM, in plain words: what begins, what ends, what gets stronger or weaker. Empty when nothing of theirs is touched. Pure. */
export function changesForMe(arc, from, to, ctx = {}) {
  const at = (n) => forMe(arr(arc?.stages).find(s => s.stage === n)?.effects, ctx), a = at(from), b = at(to), out = [];
  for (const [k, x] of b) { const was = a.get(k); if (!was) out.push(`${x.say(x.mult)}.`); else if (was.mult !== x.mult) out.push(`${x.say(x.mult)}, instead of ${was.say(was.mult).replace(/^.*?(\d+% \w+(?: time)?).*$/, "$1")}.`); }
  for (const [k, x] of a) if (!b.has(k)) out.push(k.startsWith("price") ? `the price of ${x.what} goes back to usual.` : k === "roads" ? "the roads go back to their usual time." : `${x.what} go${x.what.startsWith("your ") && /craft$/.test(x.what) ? "es" : ""} back to the usual cost.`);
  return out.map(t => t.charAt(0).toUpperCase() + t.slice(1));
}
/** ⛔ AN ENDING THAT HOLDS AN ARC ("the pull is checked here": written from a stage to the same one) is weight against it in the month's count. Pure. */
export const holdsIt = (e) => !Number.isFinite(Number(e?.push ?? NaN)) && e?.from != null && e?.to != null && Number(e.from) === Number(e.to);
/** Which way an ending moves an arc: 1, -1 or 0. Pure. */
export function wayOf(e) { return holdsIt(e) ? -1 : Number.isFinite(Number(e?.push)) && e.push !== null && e.push !== undefined ? Math.sign(Number(e.push)) : Number.isFinite(Number(e?.from)) && Number.isFinite(Number(e?.to)) ? Math.sign(Number(e.to) - Number(e.from)) : 0; }
/** ⛔ WHAT THEY MIGHT DO ABOUT IT. The quests whose endings move this arc: one they are on is named; one they haven't met is only word of work at a place, because a quest is met through its
 *  door (one list §12). An arc somebody's hunger feeds is pushed back through whatever feeds it, named once they have found it. Pure. */
export function leversFor(arc, { quests = [], log = [], done = {}, placeName = (id) => id, keyOf = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-"), feeder = null } = {}) {
  const on = [], word = [], at = new Map(), SAY = { "either way": "push it on or hold it back", on: "push it on", back: "hold it back" };
  for (const q of arr(quests)) {
    const ways = new Set(arr(q.outcomes).flatMap(o => arr(o.effects)).filter(e => (e.type === "arc_stage") && e.arcId === arc?.id).map(wayOf)); if (![...ways].some(Boolean)) continue;
    const way = ways.has(1) && ways.has(-1) ? "either way" : ways.has(1) ? "on" : "back", mine = arr(log).find(x => keyOf(x.id) === keyOf(q.id));
    if (mine) { if (["active", "available"].includes(mine.status)) on.push(`You're on it: "${q.name || q.title}" could ${SAY[way]}.`); continue; }
    if (done?.[keyOf(q.id)]) continue;
    const where = q.locationId || arr(q.stages)[0]?.locationId; if (where) at.set(way, [...new Set([...(at.get(way) || []), placeName(where)])]);
  }
  for (const [way, places] of at) word.push(`There's word of work at ${places.slice(0, 3).join(", ").replace(/, ([^,]*)$/, " and $1")} that could ${SAY[way]}.`);
  if (arc?.sovereignGM) word.push(feeder ? `${feeder} feeds this. Weakening them pushes it back.` : "Something feeds this. Finding what would show you how to push it back.");
  return [...on, ...new Set(word)].slice(0, 4);
}

/** ⛔ THE HEADS-UP FOR ONE ARC, in plain words and never a number of stages (SNG-642: a stage is a reading): `now` where it stands and how it came to, `ahead` what the turn will do, `who` is
 *  pushing it this month, `forYou` what that would change for them, `couldDo` what they might do. `ctx` is what `changesForMe` and `leversFor` need. Pure. */
export function headsUp(arc, ws = {}, { day = 0, me = null, ...ctx } = {}) {
  const f = forecast(arc, ws, { day, me }), name = (n) => arr(arc?.stages).find(s => s.stage === n)?.name || "", days = f.days <= 0 ? "today" : f.days === 1 ? "tomorrow" : `in ${f.days} days`;
  const way = f.step || f.leaning, next = f.step ? f.to : clamp(f.stage + (way || 1), 1, arr(arc?.stages).length || 1);
  const ahead = f.step ? `The month turns ${days}. As things stand, it ${f.step > 0 ? "moves on" : "is pushed back"} to "${name(f.to)}".`
    : f.leaning ? `The month turns ${days}. It leans ${f.leaning > 0 ? "toward moving on" : "toward being pushed back"}, but not enough to move yet. What's left over carries into next month.`
    : `The month turns ${days}. It isn't set to move.`;
  const who = [...f.players.map(p => `${p.mine ? "You" : p.name} pushed it ${p.way > 0 ? "on" : "back"}${p.strong ? ", hard" : ""}${p.why ? ` (${p.why})` : ""}.`), ...(f.offstage ? [`The wider world leans ${f.offstage > 0 ? "with it" : "against it"}.`] : [])];
  const roots = [...arr(arc?.world?.roots).map(r => ({ day: r.day, text: `${r.who ? `${r.who} ` : ""}${r.what}` })), ...f.history.filter(h => h.from !== h.to).map(h => ({ day: h.day, text: `it ${h.to > h.from ? "moved on" : "was pushed back"} to "${name(h.to)}"${arr(h.by).length ? `, after ${[...new Set(h.by.map(b => b.name).filter(Boolean))].slice(0, 3).join(" and ")}` : ""}` }))].slice(-5);
  const forYou = way && next !== f.stage ? changesForMe(arc, f.stage, next, ctx) : [];
  return { ...f, name: arc?.name, nextName: name(next), ahead, who, roots, forYou, sure: !!f.step, couldDo: leversFor(arc, ctx) };
}
/** The one line of news a week before a turn that would change something of theirs: said once for each turn. Marks `ws.arcWarned`. → the line, or null. */
export function warningFor(h, arcId, ws) {
  if (!h?.step || h.days > ENGINE.warnDays || !h.forYou.length) return null;
  const said = ws.arcWarned = ws.arcWarned && typeof ws.arcWarned === "object" ? ws.arcWarned : {}; if (said[arcId] === h.turn) return null;
  said[arcId] = h.turn;
  return `${h.name} ${h.step > 0 ? "will move on" : "will be pushed back"} to "${h.nextName}" ${h.days <= 0 ? "today" : h.days === 1 ? "tomorrow" : `in ${h.days} days`}, unless somebody changes it. ${h.forYou.slice(0, 2).join(" ")} The World tab says what might be done.`;
}
