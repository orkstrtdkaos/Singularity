// offstage.js — CCODE-1142 · ONE OFFSTAGE WORLD ENGINE, build (b): THE FIGURES' LIVES. Erik, 12-18: "there needs to be only 1 offstage world engine and it's effects. the players can add
// to that, but their own game doesn't control and run it."
//
// Every game rolled its own fights, wounds, deaths, strikes, births, ranks and rescues for the same legends, and the shared file then picked between the stories. Now the daily job runs the
// SAME pass the games ran (`worldtick.advanceGeneratedOffscreen`), once, with dice fixed by the day, and keeps the result in `world/offstage/world.json`. A game reads it.
//
// ⛔ WHAT A GAME TELLS THE WORLD is four facts about its character, and nothing from the save besides: who travels with them, their bound nemesis, which of the world's figures they know, and
//  their level. So nobody's companion is sent into a melee or killed offstage, a nemesis is wounded and never killed (SNG-648), and somebody a player knows doesn't fall asleep.
// ⛔ WHAT THE WORLD TELLS A GAME is what everybody would hear, and what was aimed at this character alone: a knife or a crusade is planted in that game and no other.
// Deaths, wounds and new people go through the file they always did (`world/people/valley.json`), so a figure a PLAYER kills is dead for everybody, and the engine starts each day from it.
// Pure: the job and the sync do the reading and writing. `rules.worldFigures` "off" is each game rolling for itself.

export const OFFSTAGE_FILE = "world/offstage/world.json";   // the engine's: a game only reads it
export const PLAYERS_FILE = "world/offstage/players.json";   // the games': the engine only reads it
export const OFFSTAGE = { newsDays: 21, newsADay: 14, catchUp: 18, factsDays: 60, refreshDays: 14 };
export const figuresOn = (rules = {}) => rules?.worldEngine === "live" && String(rules?.worldFigures || "off") === "live";
const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const num = (x) => (x != null && x !== "" && Number.isFinite(Number(x)) ? Number(x) : null);
const copy = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

/** What the pass leaves that ISN'T the world's: its stand-in's own news and clock, and what other files hold. Everything else is kept from one day to the next, so a field the pass learns to keep
 *  tomorrow is kept here without anybody remembering to. */
export const NOT_KEPT = ["news", "unseenNews", "newsLog", "lately", "worldArcs", "arcStages", "eventStages", "questOutcomes", "spectrumDrift", "pendingStrikes", "powerMinds", "worldDeeds", "lastTickDay", "lastTickWorldDay", "offscreenBacklog", "offscreenCursor", "wantProgress", "wakes",
  "lastEpicOffscreenDay", "arcSent", "arcWarned"];
/** What a game shows or reads, and so takes. The rest is the engine's working. (Fates, people and thrones come by their own files.) */
export const SHOWN = ["figureCareer", "figureTier", "figureTitles", "figureDormant", "figureCares", "unavenged", "figureExposure", "crusades", "epicArcPushes", "arcContests", "arcCasualties", "arcVacancies", "arcStrikes", "arcBirths",
  "worldPowers", "arcRetrievals", "arcChallenges", "retrievalWanted", "neglectedLives", "personalBeats", "personalCoverage", "careShifts"];

/** The world's offstage, whole. Pure. */
export function wholeOffstage(state, day = 0) { const s = state && typeof state === "object" ? state : {}; return { schemaVersion: 1, region: "valley", ...s, lastDay: num(s.lastDay) ?? num(day) ?? 0, ws: s.ws || {}, news: arr(s.news), forYou: s.forYou || {} }; }
/** A day's dice: the same wherever and however often that day is run. Pure. */
export function dayDice(day) { let a = (Math.imul((num(day) || 0) + 1, 2654435761) ^ 0x9e3779b9) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** ⛔ A GAME'S FOUR FACTS. `bound`: the figures travelling with them; `roster`: the world's figures, so only those ids ever leave the save. Pure. */
export function factsOf(character, { bound = [], nemesis = null, roster = [], day = null } = {}) {
  if (!character?.id) return null;
  const ids = new Set(arr(roster).map(f => f.id)), reg = character.npcRegistry || {};
  return { name: character.name || "a traveler", level: num(character.level) || 1, day: num(day), dead: character.status === "dead" || undefined, with: [...new Set(arr(bound))].filter(id => ids.has(id)).sort(), nemesis: nemesis && ids.has(nemesis) ? nemesis : null,
    knows: Object.keys(reg).filter(id => ids.has(id)).sort().slice(0, 60) };
}
/** Whether the world should be told again: something in them changed, or it has been a while. Pure. */
export function factsStale(had, now) { if (!now) return false; if (!had) return true; const bare = ({ day, ...x }) => JSON.stringify(x); return bare(had) !== bare(now) || (num(now.day) ?? 0) - (num(had.day) ?? 0) >= OFFSTAGE.refreshDays; }
export function addFacts(doc, id, facts) { const d = doc && typeof doc === "object" ? doc : {}; return { schemaVersion: 1, region: "valley", ...d, players: { ...(d.players || {}), ...(facts ? { [id]: facts } : {}) } }; }

/** ⛔ HOW THE ENGINE SEES THE PLAYERS on a day: whom it may not harm, whom it may not let sleep, and who has pushed which arc this month (the strongest push is the one somebody may answer
 *  with a knife). `pushes`: each arc's, from the arcs' file. A player nobody has heard from in two months, or who is dead, is left alone. Pure. */
export function playersSeen(players, { day = 0, pushes = {} } = {}) {
  const live = Object.entries(players || {}).filter(([, p]) => p && !p.dead && (num(day) ?? 0) - (num(p.day) ?? 0) <= OFFSTAGE.factsDays), by = new Map(live), target = {};
  for (const [arcId, ps] of Object.entries(pushes || {})) {
    const sum = {}; for (const p of arr(ps)) sum[p.by] = (sum[p.by] || 0) + (num(p.amount) || 0);
    const best = Object.entries(sum).filter(([id, n]) => n && by.has(id)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]) || a[0].localeCompare(b[0]))[0];
    if (best) target[arcId] = { id: best[0], name: by.get(best[0]).name, level: by.get(best[0]).level, push: best[1] };
  }
  return { bound: new Set(live.flatMap(([, p]) => arr(p.with))), nemeses: new Set(live.map(([, p]) => p.nemesis).filter(Boolean)), known: [...new Set(live.flatMap(([, p]) => [...arr(p.knows), ...arr(p.with)]))], target };
}
/** The one who stands in for a character while the world's own day is run: it owns the world's figures and nothing else. Pure. */
export function worldActor(state, { seen, names = {}, worldArcs = null, day = 0 } = {}) {
  return { id: "world", name: "the world", npcRegistry: Object.fromEntries(arr(seen?.known).map(id => [id, { id, name: names[id] || id }])), quests: [], clock: { day: num(day) || 1 },
    powerState: copy(state?.ws?.worldPowers || {}), knowsEveryPower: true,
    worldState: { news: [], unseenNews: [], eventStages: {}, spectrumDrift: {}, ...copy(state?.ws || {}), ...(worldArcs ? { worldArcs } : {}), lastTickWorldDay: (num(day) || 1) - 1, lastTickDay: num(day), worldPowers: undefined,
      arcStages: Object.fromEntries(Object.entries(seen?.target || {}).map(([arcId, t]) => [arcId, { push: t.push }])) } };
}
/** ⛔ A DAY KEPT: what the pass left, its news for everybody, and what was aimed at one player, in their own tray. `stamp` makes a kept line of a raw one. Pure. */
export function keepDay(state, actor, { day = 0, news = [], seen = null, stamp = (n) => n } = {}) {
  const s = wholeOffstage(state, day), ws = {}; for (const [k, v] of Object.entries(actor.worldState)) if (!NOT_KEPT.includes(k) && v !== undefined) ws[k] = copy(v);
  if (actor.powerState && Object.keys(actor.powerState).length) ws.worldPowers = copy(actor.powerState);   // CCODE-1143: what each power has done offstage
  const all = arr(news).filter(n => n.text || typeof n === "string"), mine = (n) => n?.forPlayer, forYou = { ...s.forYou }, tray = (id) => (forYou[id] = { strikes: [...arr(forYou[id]?.strikes)], news: [...arr(forYou[id]?.news)] });
  for (const t of arr(actor.worldState.pendingStrikes)) { const who = seen?.target?.[t.arcId]?.id; if (who) tray(who).strikes.push({ ...t, id: `${day}|${t.arcId}|${t.sender}` }); }
  for (const n of all.filter(mine)) { const { forPlayer, ...rest } = n; if (forPlayer) tray(forPlayer).news.push({ ...stamp(rest), worldDay: day }); }
  for (const id of Object.keys(forYou)) forYou[id] = { strikes: forYou[id].strikes.filter(t => day - (num(t.worldDay) ?? day) <= OFFSTAGE.newsDays), news: forYou[id].news.filter(n => day - (num(n.worldDay) ?? day) <= OFFSTAGE.newsDays) };
  for (const id of Object.keys(forYou)) if (!forYou[id].strikes.length && !forYou[id].news.length) delete forYou[id];
  const said = all.filter(n => !mine(n)).map(n => ({ ...stamp(n), worldDay: day }));
  return { ...s, lastDay: day, ws, forYou, news: [...s.news.filter(n => day - (num(n.worldDay) ?? day) <= OFFSTAGE.newsDays), ...said.filter(n => !n.home).slice(0, OFFSTAGE.newsADay), ...said.filter(n => n.home)] };
}

/** ⛔ A GAME READS THE WORLD'S DAYS: what it shows is taken whole; the news since it last looked is returned (the newest of it, after a long while away); what was aimed at this character is
 *  planted here once. `hears(line)` leaves out what this character wouldn't hear (a power they have never heard of). The first time it reads, it takes the world as it is and is told nothing old. Changes `ws`; returns the lines to tell. */
export function takeOffstage(character, state, { hears = () => true } = {}) {
  const ws = character?.worldState; if (!ws || !state?.ws) return [];
  for (const k of SHOWN) if (state.ws[k] !== undefined) ws[k] = copy(state.ws[k]);
  const last = num(ws.offstageDay), took = new Set(arr(ws.offstageTook)), mine = state.forYou?.[character.id] || {}, out = [];
  if (last != null) { const since = arr(state.news).filter(n => (num(n.worldDay) ?? 0) > last); out.push(...since.filter(n => n.home).map(n => (hears(n) ? n : { ...n, tellNear: undefined })), ...since.filter(n => !n.home && hears(n)).slice(-OFFSTAGE.catchUp)); }
  for (const t of arr(mine.strikes)) if (!took.has(t.id)) { took.add(t.id); if (!arr(ws.pendingStrikes).some(x => x.id === t.id)) (ws.pendingStrikes ||= []).push(copy(t)); }
  for (const n of arr(mine.news)) { const id = `${n.worldDay}|${n.text}`; if (!took.has(id)) { took.add(id); out.push(copy(n)); } }
  ws.offstageDay = num(state.lastDay) ?? last; ws.offstageTook = [...took].slice(-40);
  return out;
}
