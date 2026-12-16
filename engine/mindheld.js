// mindheld.js — CCODE-808 · A MIND THAT ISN'T ITS OWN (Aevi's `po/SPEC_aevi_agent_architecture.md`, §15). Erik, 2026-12-13: "There are probably skills and monsters that can muddle the mind, or even
// control it… disabling the free entry and having 3 choices that all comply with a given command is one hell of a game impact and would be really fun."
//
// If the choices are the character's own thinking (choosing.js), a craft that gets into their thinking shows in the choices. Three depths, one condition (`conditions.js`), on a player and on anybody else alike:
//   muddled    the chances are gone from the choices, and one of them rests on something that isn't so
//   swayed     a feeling that isn't theirs sets how the list leans, and going against it takes a roll first
//   commanded  nothing to type in, and exactly three choices that all obey: to the letter, grudgingly, or with a twist the one who gave the order didn't think to forbid
// (The fourth, ridden, is not built: the spec leaves it for last, at a table that has asked for it.)
//
// ⛔ THE GM NEVER DECIDES THAT IT TAKES HOLD. The telling stops as it reaches for them; the die is the engine's, and so is every one after it.
// ⛔ NOBODY REACHES INTO A MIND WHO CAN'T. Only a craft or a creature with `mind` written on it sways or commands. Anything else a telling comes up with can muddle, weakly, and no more.
// ⛔ ONLY THE CHARACTER'S ACT IS TAKEN. Ask the GM, the sheet, feedback and leaving the game never ask this file anything.

import { authoredFlag, applyCondition, clearOnHeal } from "./conditions.js";
import { smartClamp } from "./namematch.js";

const arr = x => (Array.isArray(x) ? x.filter(Boolean) : []);
const num = (v, d = 0) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : d);
const say = (s, n = 160) => smartClamp(String(s || "").replace(/\s+/g, " ").trim(), n);
const plain = s => String(s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const quoted = s => say(s).replace(/^["“”']+|["“”']+$/g, "").replace(/[.\s]+$/, "");
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const MIND = "mind";
export const DEPTHS = ["", "muddled", "swayed", "commanded"];
const DOES = { muddle: 1, sway: 2, command: 3 };
export const MIND_LASTS = ["", "this scene", "a day", "some days", "until it's broken"];
/** What each feeling does to the way they go at things, and which way is against it: 1, the bold way; −1, the careful one; 0, only what the GM marked. */
export const FEELINGS = { fear: { stance: "cautious", against: 1 }, awe: { stance: "cautious", against: 1 }, calm: { stance: "cautious", against: 1 }, grief: { stance: "cautious", against: 1 }, longing: { stance: "balanced", against: 0 }, rage: { stance: "aggressive", against: -1 } };
const AGAINST = 0.5;
const feelingOf = f => (Object.hasOwn(FEELINGS, plain(f)) ? plain(f) : "fear");

/** The numbers, whatever the rules file leaves out. */
export const MIND_RULES = { depth: { muddle: 10, sway: 0, command: -10 }, perTier: 4, perLevel: 2, levelCap: 20, perWard: 8, wardCap: 32, help: 15, over: 30, crit: 5, unseen: 5, bond: 4, bondCap: 40, vow: 20, against: 10, theirBase: 45, weight: { muddle: 1, sway: 2, command: 3 }, creatureLevel: { riffraff: 1, notable: 5, leader: 10, heroic: 16, epic: 22, legendary: 28, mythic: 35 }, creatureTier: { riffraff: 1, notable: 2, leader: 3, heroic: 4, epic: 5, legendary: 5, mythic: 5 } };
const rulesOf = rules => { const r = rules?.mind || {}; return { ...MIND_RULES, ...r, depth: { ...MIND_RULES.depth, ...r.depth }, weight: { ...MIND_RULES.weight, ...r.weight }, creatureLevel: { ...MIND_RULES.creatureLevel, ...r.creatureLevel }, creatureTier: { ...MIND_RULES.creatureTier, ...r.creatureTier } }; };

// ── WHAT A CRAFT OR A CREATURE CAN DO ──
/** The `mind` field, made sure of, or null: `{does, feeling?, reach, lasts, holds}`. A craft's is read by rank, the highest first; a creature carries it on itself. Pure. */
export function mindOf(thing, rank = 1) {
  const m = thing?.mind || authoredFlag(thing, MIND, rank);
  if (!m || typeof m !== "object" || !DOES[m.does]) return null;
  return { does: m.does, ...(m.does === "sway" || m.feeling ? { feeling: feelingOf(m.feeling) } : {}), reach: m.reach || "one person", lasts: Math.max(1, MIND_LASTS.indexOf(m.lasts)), holds: Math.max(1, Math.round(num(m.holds, 1))) };
}
/** Whether a craft keeps its holder's own mind their own. It counts by rank, and is never cast. Pure. */
export const wardsMind = (craft, rank = 1) => { const m = authoredFlag(craft, MIND, rank); return !!m && typeof m === "object" && m.resists === true; };
const wardsIn = (held, catalog) => arr(held).map(a => ({ craft: catalog?.[a.abilityId || a.id], rank: Math.max(1, num(a.level ?? a.rank, 1)) })).filter(x => x.craft && wardsMind(x.craft, x.rank));

// ── WHO IS HELD ──
/** What holds the player's character, or null. Pure. */
export const mindHold = character => arr(character?.conditions).find(c => c.id === MIND && DEPTHS.indexOf(c.depth) > 0) || null;
/** Everybody else who is held. Pure. */
export const heldPeople = character => Object.values(character?.npcRegistry || {}).filter(n => n?.held && DEPTHS.indexOf(n.held.depth) > 0);
/** Whose act it is: true while somebody else's word is. Pure. */
export const isCommanded = character => mindHold(character)?.depth === "commanded";
/** The stance a feeling that isn't theirs has put them in, or null. Pure. */
export const swayStance = character => { const h = mindHold(character); return h?.depth === "swayed" ? FEELINGS[h.feeling]?.stance || null : null; };
/** Why they can't do that, when they are under a command; null when they can. ⛔ Somebody who doesn't know it is told nothing but the tell. Pure. */
export const NOTHING_ELSE = "Nothing else comes to mind.";
const cap = (s) => String(s || "").replace(/^[a-z]/, l => l.toUpperCase());   // "the kelpie" begins a line now and then
export function cantBecause(character) { const h = mindHold(character); return h?.depth !== "commanded" ? null : h.told === false ? NOTHING_ELSE : `${cap(h.by)}’s word has hold of you. You can only choose how you obey it.`; }

// ── THE DIE ──
/** How likely they are to keep their own mind, part by part, as every other chance in the game is shown. `who`: `{level, insight, crafts}`; `pull`: `{does, tier, level}`; `more`: further parts. ⛔ Their wards count by rank without
 *  being cast. Pure. */
export function ownMindChance(who, pull, { rules = {}, catalog = {}, more = [] } = {}) {
  const R = rulesOf(rules), d = rules.d100 || {}, parts = [], add = (label, value) => { const v = Math.round(num(value)); if (v) parts.push({ label, value: v }); };
  const ladder = rules.subAttributeLadder?.rollCumulative, ins = Math.round(num(who?.insight, 0));
  add(ins ? `insight ${ins}` : "their will", ins ? num(ladder?.[String(clamp(ins, 1, 20))], ins * 10) : R.theirBase);
  const wards = wardsIn(who?.crafts, catalog); let room = R.wardCap;
  for (const w of wards.sort((a, b) => b.rank - a.rank)) { const v = Math.min(room, w.rank * R.perWard); room -= v; add(`${w.craft.name} (rank ${w.rank}, always on)`, v); }
  add({ muddle: "only to cloud it", sway: "to fill it with a feeling", command: "a command" }[pull.does], R.depth[pull.does]);
  add(`${pull.craft || "what reaches for it"} (tier ${pull.tier || 1})`, -(Math.max(1, num(pull.tier, 1)) - 1) * R.perTier);
  add("how strong they are beside you", clamp((num(who?.level, 1) - num(pull.level, 1)) * R.perLevel, -R.levelCap, R.levelCap));
  for (const m of arr(more)) add(m.label, m.value);
  const total = parts.reduce((t, p) => t + p.value, 0), chance = clamp(total, num(d.floorChance, 5), num(d.ceilingChance, 95));
  return { chance, parts, total: chance, ...(chance !== total ? { clampedFrom: total } : {}) };
}
/** One roll of it. At or under the chance, they keep their own mind. Pure but for the die. */
function tossFor(c, { rules = {}, rng = Math.random } = {}) {
  const R = rulesOf(rules), roll = 1 + Math.floor(rng() * 100), kept = roll <= c.chance;
  return { roll, chance: c.chance, kept, crit: kept && roll <= Math.max(1, Math.min(R.crit, c.chance)), unseen: !kept && roll > 100 - R.unseen, breakdown: { components: c.parts, total: c.total, ...(c.clampedFrom != null ? { clampedFrom: c.clampedFrom } : {}) } };
}
/** What pulls at them, out of the hold itself. */
const pullOf = h => ({ does: Object.keys(DOES)[DEPTHS.indexOf(h.depth) - 1] || "muddle", craft: h.craft, tier: h.tier, level: h.level });

/** The roll at the start of a turn, for whoever is held. One step looser when they keep their own mind, free on a crit, and past the craft's own number of turns it comes at an edge that grows. ⛔ So nobody is held for
 *  an evening, and how long is the craft's to say. Changes the hold; returns the roll, or null when nothing holds them. */
function strainAt(hold, who, { rules = {}, catalog = {}, rng = Math.random } = {}) {
  const R = rulesOf(rules); hold.turns = num(hold.turns) + 1; delete hold.tried;
  const past = hold.turns - num(hold.holds, 1), more = [past > 0 ? { label: `it has held ${hold.turns - 1} turns running`, value: past * R.over } : null, hold.help ? { label: `${hold.help.by || "somebody"} beside you`, value: R.help } : null];
  const was = hold.depth, pull = pullOf(hold), r = tossFor(ownMindChance(who, pull, { rules, catalog, more }), { rules, rng }); delete hold.help;
  if (r.kept) hold.depth = r.crit ? "" : DEPTHS[DEPTHS.indexOf(was) - 1]; if (hold.depth === "swayed" && !hold.feeling) hold.feeling = "fear";
  return { kind: "strain", ...r, was, now: hold.depth || null, by: hold.by, craft: hold.craft, told: hold.told !== false };
}

// ── THE RECORD OF IT (§15c: that one commands another is so, and what was done under it has the command as its cause) ──
const recordOf = (character, hold) => (hold?.fact ? arr(character?.establishedFacts).find(f => f.id === hold.fact) : null);
/** ⛔ ONLY A COMMAND IS WRITTEN DOWN: a fright passes, and nobody has to answer for it. `unknown` while the one it happened to doesn't know. */
function writeIt(character, hold, { to, day = null, place = null } = {}) {
  const facts = character.establishedFacts = arr(character.establishedFacts), n = facts.reduce((m, f) => Math.max(m, num(/^will-(\d+)$/.exec(f.id || "")?.[1])), 0) + 1;
  hold.fact = `will-${n}`;
  facts.push({ id: hold.fact, text: say(`${hold.by} had ${to} under a command${hold.craft ? ` by ${hold.craft}` : ""}: “${hold.words}”`, 300), day, subjectId: null, by: hold.by, to, ...(place ? { at: place } : {}), will: true, ...(hold.told === false ? { unknown: true } : {}) });
}
function endRecord(character, hold, { day = null, how = "" } = {}) { const f = recordOf(character, hold); if (f && !f.ended) { f.ended = { day, ...(how ? { how: say(how, 200) } : {}) }; delete f.unknown; } }
/** What was done while it held, kept on the record of the command. `undone` is what it destroyed for good, when the die went against them. */
export function doneUnder(character, hold, what, { day = null, undoes = "" } = {}) { const f = recordOf(character, hold); if (f && what) f.under = [...arr(f.under), { day, what: say(what, 160), ...(undoes ? { undoes: say(undoes, 120) } : {}) }].slice(-8); }
/** The same, for any line that tells a fact. */
export const underLine = f => (arr(f?.under).length ? ` Done under it, and not by their own will: ${f.under.map(u => `${u.day != null ? `day ${u.day}, ` : ""}${u.what}${u.undoes ? ` (${u.undoes})` : ""}`).join("; ")}.` : "") + (f?.unknown ? ` ⛔ ${f.to} doesn't know it.` : "");

// ── HOW IT ENDS ──
/** Whether what holds them has run out: by the day, by the scene, or because whoever did it is dead. Null while it goes on; otherwise how it ended. */
const runOut = (h, { day = null, scene = null, dead = () => false } = {}) => (h.byId && dead(h.byId) ? `${h.by} is dead` : h.until != null && day != null && day > h.until ? "it ran its time" : h.lasts === 1 && h.scene != null && scene != null && h.scene !== scene ? "it didn't reach past that place" : null);
function letGo(character, hold, how, ctx) { endRecord(character, hold, { day: ctx.day, how }); if (mindHold(character) === hold || arr(character.conditions).includes(hold)) clearOnHeal(character, MIND); }

/** ⛔ THE START OF A TURN. What has run out ends, and everybody still held rolls for their own mind: the player's character, and whoever of the others is held (nobody sees theirs). Changes `character`. Returns `{you, others}`,
 *  each with what it was and what it is now. `people(entry)` gives `{level, crafts}`. */
export function mindsAtTurnStart(character, { you = {}, people = () => ({}), ...ctx } = {}) {
  const out = { you: null, others: [] }, h = mindHold(character);
  for (const f of arr(character?.establishedFacts)) if (f.will && !f.ended && f.id !== h?.fact && !heldPeople(character).some(n => n.held.fact === f.id)) f.ended = { day: ctx.day ?? null, how: "it let go" };   // a night's sleep or a mend took it
  if (h) {
    const how = runOut(h, ctx);
    if (how) { out.you = { kind: "end", was: h.depth, now: null, how, by: h.by, craft: h.craft, told: h.told !== false, words: h.words, feeling: h.feeling }; letGo(character, h, how, ctx); }
    else { out.you = { ...strainAt(h, you, ctx), words: h.words, feeling: h.feeling }; if (!h.depth) letGo(character, h, `${character?.name || "They"} broke free`, ctx); else if (out.you.was === "commanded" && h.depth !== "commanded") { endRecord(character, h, { day: ctx.day, how: `${character?.name || "They"} broke the command` }); h.told = true; } }
  }
  for (const n of heldPeople(character)) {
    const hold = n.held, how = runOut(hold, ctx), r = how ? { kind: "end", was: hold.depth, now: null, how } : strainAt(hold, people(n) || {}, ctx);
    if (!how && r.was === "commanded" && r.now !== "commanded") endRecord(character, hold, { day: ctx.day, how: `${n.name} broke the command` });
    if (how || !hold.depth) { endRecord(character, hold, { day: ctx.day, how: how || `${n.name} broke free` }); delete n.held; }
    out.others.push({ ...r, id: n.id, name: n.name, by: hold.by, words: hold.words, feeling: hold.feeling });
  }
  return out;
}

// ── IT REACHES FOR SOMEBODY ──
/** What the craft they rolled can do to somebody's mind, when it was won. Null when it has no such thing. Pure. */
export function mindMade(character, { resolution = null, catalog = {} } = {}) {
  if (!resolution?.degree || resolution.gambit) return null;
  const a = resolution.action || {}, ids = [...new Set([...arr(resolution.crafts).map(c => c?.id), a.abilityId, ...arr(a.comboAbilities)].filter(Boolean))];
  const all = ids.map(id => { const rank = num(arr(character?.abilities).find(x => x.abilityId === id)?.level, 1), m = mindOf(catalog[id], rank); return m ? { id, craft: catalog[id].name || id, tier: num(catalog[id].tier, 1), rank, ...m } : null; }).filter(Boolean).sort((p, q) => DOES[q.does] - DOES[p.does]);
  return all[0] ? { ...all[0], won: resolution.degree === "success" || resolution.degree === "crit_success", crit: resolution.degree === "crit_success" } : null;
}

const newHold = (src, u, does, { day = null, scene = null } = {}) => ({
  id: MIND, kind: MIND, depth: DEPTHS[DOES[does]], by: src.name, ...(src.id ? { byId: src.id } : {}), craft: src.craft || "", tier: src.tier || 1, level: src.level || 1, holds: src.holds, lasts: src.lasts, turns: 0,
  ...(does === "command" ? { words: quoted(u.words) } : {}), ...(does === "muddle" ? {} : { feeling: feelingOf(u.feeling || src.feeling) }), ...(does === "muddle" && u.untrue ? { untrue: say(u.untrue) } : {}),
  ...(src.lasts === 2 && day != null ? { until: day + 1 } : src.lasts === 3 && day != null ? { until: day + 3 } : {}), ...(src.lasts === 1 && scene != null ? { scene } : {}), ...(src.lasts === 4 ? { persistUntilHealed: true } : {}), sinceDay: day, ...(src.player ? { player: true } : {})
});

/** The GM's `mindOps`, judged. `sources(words, craft)` says who that is and what they can do: `{id, name, level, mind: {…}|null, craft, tier, player?}`, or null for nobody. Changes `character`. Returns
 *  `{you, choices, notes, trespass}`: the roll as the page shows it, the three to choose from if it took hold, and what a craft of the player's own cost them with whoever it was used on. */
export function applyMindOps(character, ops = [], { you = {}, people = () => ({}), sources = () => null, made = null, rules = {}, catalog = {}, day = null, scene = null, place = null, inFight = false, rng = Math.random, log = () => {} } = {}) {
  const out = { you: null, choices: null, notes: [], trespass: [] }, name = character?.name || "you", reg = character?.npcRegistry || {};
  const personOf = t => { const k = plain(t); return k ? Object.values(reg).find(n => n && (plain(n.id) === k || plain(n.name) === k || plain(String(n.name).split(/\s+/)[0]) === k)) || null : null; }, isYou = t => !t || ["you", plain(name), plain(String(name).split(/\s+/)[0]), plain(character?.id)].includes(plain(t));
  for (const u of arr(ops).slice(0, 4)) {
    const op = plain(u.op || "hold"), mine = isYou(u.target), person = mine ? null : personOf(u.target), hold = mine ? mindHold(character) : person?.held || null;
    if (op === "help" || op === "free") { if (hold) { hold.help = { by: say(u.by, 60) || "somebody" }; out.notes.push(`${hold.help.by} helps ${mine ? name : person.name}: an edge on the next roll`); } continue; }
    if (op === "end") {
      if (!hold) continue;
      const how = say(u.why || u.how, 160) || "it was over"; endRecord(character, hold, { day, how });
      if (mine) { out.you = { kind: "end", was: hold.depth, now: null, how, by: hold.by, craft: hold.craft, told: hold.told !== false }; clearOnHeal(character, MIND); } else delete person.held;
      out.notes.push(`ended for ${mine ? name : person.name}: ${how}`); continue;
    }
    if (op === "did") { if (hold && u.what) doneUnder(character, hold, u.what, { day, undoes: u.undoes }); continue; }
    if (op !== "hold" || !DOES[u.does] || (!mine && !person) || inFight) { log(`mindOps: nothing done with ${JSON.stringify(u).slice(0, 120)}`); continue; }
    // ── the player's own craft, on somebody else ──
    const byYou = !mine && isYou(u.by || "you");
    if (byYou) {
      if (!made?.won || made.used) { log(`mindOps: ${name} won no craft that reaches into a mind this turn`); continue; }
      made.used = true;
      const who = people(person) || {}, gap = num(who.level, 1) - num(you.level, 1), does = Object.keys(DOES)[Math.min(DOES[u.does], DOES[made.does]) - 1 - (gap >= rulesOf(rules).levelCap / 2 && !made.crit ? 1 : 0)] || null;
      if (!does) { out.notes.push(`${person.name} is too strong for ${made.craft}: it clouds them for a breath and is gone`); continue; }
      if (does === "command" && !quoted(u.words)) { log("mindOps: a command with no words in it"); continue; }
      person.held = newHold({ name, id: character.id || null, craft: made.craft, tier: made.tier, level: num(you.level, 1), holds: made.holds, lasts: made.lasts, feeling: made.feeling }, u, does, { day, scene }); person.held.told = !made.crit;
      if (does === "command") writeIt(character, person.held, { to: person.name, day, place });
      const weight = num(rulesOf(rules).weight[does], 1) + (made.tier >= 4 ? 1 : 0);
      out.notes.push(`${person.name} is ${person.held.depth}`); out.trespass.push({ id: person.id, name: person.name, does, craft: made.craft, weight, noticed: !made.crit });   // ⛔ against their will is a trespass, and only a crit goes unfelt
      continue;
    }
    // ── somebody else's, on anybody ──
    const src = sources(u.by, u.craft); if (src?.self) continue;
    if (hold?.depth === "commanded" && hold.byId && src?.id === hold.byId && u.does === "command" && quoted(u.words)) { hold.words = quoted(u.words); const f = recordOf(character, hold); if (f) f.text = say(`${f.text}, and then “${hold.words}”`, 300); out.notes.push("a new order, by the same voice"); if (mine) out.choices = arr(u.choices); continue; }
    const can = src?.mind || null, does = can ? Object.keys(DOES)[Math.min(DOES[u.does], DOES[can.does]) - 1] : "muddle"; if (does !== u.does) log(`mindOps: ${src?.name || u.by || "nobody known"} can't ${u.does}; it was taken as ${does}`);
    if (hold && DEPTHS.indexOf(hold.depth) >= DOES[does]) continue;   // they are held as deep already
    if (does === "command" && !quoted(u.words)) { log("mindOps: a command with no words in it"); continue; }
    const from = { name: src?.name || say(u.by, 60) || "something", id: src?.id || null, craft: can ? src.craft : "", tier: can ? src.tier : 1, level: can ? src.level : 1, holds: can ? can.holds : 1, lasts: can ? can.lasts : 1, feeling: can?.feeling, player: !!src?.player };
    const who = mine ? you : people(person) || {}, r = tossFor(ownMindChance(who, { does, craft: from.craft, tier: from.tier, level: from.level }, { rules, catalog }), { rules, rng });
    if (mine) out.you = { kind: "reach", ...r, does, by: from.name, craft: from.craft, was: hold?.depth || null, now: r.kept ? hold?.depth || null : DEPTHS[DOES[does]], told: !r.unseen, words: quoted(u.words), feeling: does === "muddle" ? null : feelingOf(u.feeling || from.feeling) };
    if (r.kept) { out.notes.push(`${from.name} reached for ${mine ? name : person.name}, and it didn't take`); continue; }
    const next = newHold(from, u, does, { day, scene }); next.told = !r.unseen;
    if (hold) { endRecord(character, hold, { day, how: "a stronger one took its place" }); if (mine) clearOnHeal(character, MIND); }
    if (mine) { applyCondition(character, next, { day }); out.choices = arr(u.choices); } else person.held = next;
    if (does === "command") writeIt(character, mine ? mindHold(character) : person.held, { to: mine ? name : person.name, day, place });
    out.notes.push(`${mine ? name : person.name} is ${DEPTHS[DOES[does]]} by ${from.name}`);
  }
  return out;
}

// ── THE CHOICES ──
export const WAYS = { letter: "To the letter", grudging: "Grudgingly", twist: "With a twist" };
/** ⛔ CCODE-809 (Aevi's F199): the list written here said "Do the one thing that seems right", with nothing to do in it. What was commanded is in the hold, so every one of the three names it. One who doesn't know it isn't their
 *  own idea has it as their own idea: the thing itself, and never a word of being told. */
const asAct = words => { const s = String(words || "").replace(/\s+/g, " ").trim().replace(/^(?:now,? )?(?:you (?:will|must|shall|are to|are going to)|thou shalt) /i, "").replace(/[.!…]+$/, ""); return s && s.length <= 110 ? s[0].toUpperCase() + s.slice(1) : ""; };
const OWN_WAYS = h => {
  const act = asAct(h.words), mk = (label, attribute, subAttribute) => ({ label, attribute, subAttribute }), three = (a, b, c) => ({ letter: mk(a, "practical", "wits"), grudging: mk(b, "mental", "reason"), twist: mk(c, "mental", "insight") });
  // "Give me the ledger" is the other one's way of putting it; as a thing they thought of themselves it is "Give Aske the ledger". Where that can't be turned round, nothing is said of it
  const own = /\b(?:I|mine|myself|we|us|our)\b/i.test(act) ? "" : act.replace(/\bme\b/gi, h.by || "them").replace(/\bmy\b/gi, h.by ? `${h.by}’s` : "their");
  if (h.told === false) return own ? three(own, `${own}, but take your time over it`, `${own}, in a way nobody here will expect`) : three("Do the one thing that seems right", "Do it, but take your time over it", "Do it, in a way nobody here will expect");
  return act ? three(`Do as you were told: “${act}”`, `“${act}”: obey it slowly, and give nothing that wasn’t asked for`, `“${act}”: obey the words, and look for what they didn’t forbid`) : three("Do as you were told, every word of it", "Obey, slowly, and give nothing that wasn’t asked for", "Obey the words, and look for what they didn’t forbid");
};
/** ⛔ EXACTLY THREE, AND EVERY ONE OBEYS: one of each way, whatever came back. A way that is missing is written here; a fourth is dropped. Returns the new list. Pure. */
export function obeying(hold, choices = []) {
  const left = arr(choices).filter(c => String(c.label || "").trim()).map(c => ({ ...c })), out = {};
  for (const w of Object.keys(WAYS)) { const i = left.findIndex(c => plain(c.how) === w); if (i >= 0) out[w] = left.splice(i, 1)[0]; }
  for (const w of Object.keys(WAYS)) if (!out[w]) { const i = left.findIndex(c => !Object.hasOwn(WAYS, plain(c.how))); out[w] = i >= 0 ? left.splice(i, 1)[0] : { ...OWN_WAYS(hold)[w], axes: {}, difficulty: "normal", intentTags: ["obey"], abilityId: null }; }
  return Object.keys(WAYS).map(w => { const { from, says, encounterId, emergenceId, toPartner, ...c } = out[w]; return { ...c, how: w, obeys: true, ...(c.undoes ? { undoes: say(c.undoes, 120) } : {}) }; });   // nobody else's idea, and nothing to run off into
}
/** The list as the hold leaves it. Changes `turn`. */
export function choicesHeld(character, turn) {
  const h = mindHold(character); if (!turn) return h;
  if (h?.depth === "commanded") turn.choices = obeying(h, turn.choices);
  // ⛔ CCODE-924: `against` is two things. A swayed mind's mark is true or false (`goesAgainst`); CCODE-915's is the name or id of somebody here who is
  // in the way. Taking the field off whole took every person named against a choice off with it, in every turn with nobody's mind held.
  else for (const c of arr(turn.choices)) { delete c.obeys; delete c.how; if (h?.depth !== "swayed" && typeof c.against === "boolean") delete c.against; if (h?.depth !== "commanded") delete c.undoes; }
  return h;
}
/** Whether this goes against the feeling that has them: by the GM's own mark, or because it is as bold (or as careful) as the feeling won't have. `bold` is `choosing.boldness`. Pure. */
export function goesAgainst(character, choice, bold = 0) { const h = mindHold(character); if (h?.depth !== "swayed" || !choice) return false; const way = FEELINGS[h.feeling]?.against || 0; return choice.against === true || (!!way && bold * way >= AGAINST); }

/** The roll for going against it, once a turn. Changes the hold; returns the roll. */
export function tryAgainst(character, { you = {}, ...ctx } = {}) {
  const h = mindHold(character); if (!h) return null; if (h.tried) return { kind: "against", already: true, kept: false, feeling: h.feeling };
  const r = tossFor(ownMindChance(you, pullOf(h), { ...ctx, more: [{ label: "for one act", value: rulesOf(ctx.rules).against }] }), ctx); if (!r.kept) h.tried = true;
  return { kind: "against", ...r, feeling: h.feeling, by: h.by, told: true };
}
/** ⛔ AN ACT THAT CAN'T BE TAKEN BACK IS DECIDED BY THE DICE (Erik, 12-13: "that's why opposed rolls exist and why some villains are so scary"): what holds them against their own will, with an edge for what it would destroy.
 *  Kept, it isn't done and the hold is a step looser. Lost, it is done, and the record says by whose will. Changes `character`. */
export function tryToRefuse(character, choice, { you = {}, bond = 0, vow = false, withName = "", day = null, ...ctx } = {}) {
  const h = mindHold(character); if (!h || !choice?.undoes) return null;
  const R = rulesOf(ctx.rules), more = [{ label: withName ? `what ${withName} is to you` : "what it would destroy", value: Math.min(R.bondCap, Math.abs(num(bond)) * R.bond) }, vow ? { label: "a vow", value: R.vow } : null];
  const r = tossFor(ownMindChance(you, pullOf(h), { ...ctx, more }), ctx), was = h.depth;
  if (!r.kept) { doneUnder(character, h, choice.label, { day, undoes: choice.undoes }); return { kind: "undo", ...r, was, now: was, by: h.by, craft: h.craft, told: h.told !== false, undoes: choice.undoes }; }
  h.depth = r.crit ? "" : DEPTHS[DEPTHS.indexOf(was) - 1]; if (h.depth === "swayed" && !h.feeling) h.feeling = "fear"; endRecord(character, h, { day, how: `${character?.name || "They"} would not do it` });
  if (!h.depth) clearOnHeal(character, MIND); else h.told = true;
  return { kind: "undo", ...r, was, now: h.depth || null, by: h.by, craft: h.craft, told: true, undoes: choice.undoes };
}

// ── WHAT THE PLAYER READS ──
const HAS = { muddled: "Your head is full of fog.", swayed: { fear: "Fear has hold of you.", awe: "You are in awe, and it isn’t yours to put down.", calm: "A calm that isn’t yours lies over everything.", grief: "A grief that isn’t yours has hold of you.", longing: "You want it, and the wanting isn’t yours.", rage: "Rage has hold of you." } };
/** The line above the choices: whose will it is, and what they can do about it. Null when nothing holds them, or when they are commanded and don't know it. Pure. */
export function holdBanner(character) {
  const h = mindHold(character); if (!h) return null; const whose = h.told === false ? "" : h.by;
  if (h.depth === "commanded") return h.told === false ? null : { depth: h.depth, title: `${cap(h.by)}’s word has hold of you`, words: h.words ? `“${h.words}”` : "", text: "You can’t do anything else. How you obey is still yours. Each turn you strain against it." };
  if (h.depth === "swayed") return { depth: h.depth, title: HAS.swayed[h.feeling] || HAS.swayed.fear, words: "", text: `${whose ? `It comes from ${whose}. ` : "You couldn’t say where it comes from. "}Your choices lean its way, and going against it takes a roll first.` };
  return { depth: h.depth, title: HAS.muddled, words: "", text: `${whose ? `${cap(whose)} did this. ` : ""}You can’t tell how hard anything is, and something you’re sure of may not be so.` };
}
/** What a roll says in words, for the line that shows it. Null for one they have no way of knowing about. Pure. */
export function rollSays(r) {
  if (!r || r.told === false) return null; const what = r.craft || (r.by ? `what ${r.by} did` : "it");
  if (r.kind === "end") return r.was ? `${r.was === "commanded" ? `${cap(r.by)}’s word no longer holds you` : r.was === "swayed" ? `The ${r.feeling || "feeling"} is gone` : "Your head clears"}: ${r.how}` : null;
  if (r.kind === "against") return r.already ? `You have tried to go against the ${r.feeling} once already this turn` : r.kept ? `You go against the ${r.feeling}` : `You try to go against the ${r.feeling}, and can’t`;
  if (r.kind === "undo") return !r.kept ? `You try not to, and it is done` : r.now ? `You will not do it, and the hold on you slips` : `You will not do it, and you are free`;
  if (r.kind === "reach") return `${cap(r.by)} reaches into your mind: ${r.kept ? "you keep it your own" : { muddled: "it clouds", swayed: `the ${r.feeling} takes you`, commanded: "you are held" }[r.now]}`;
  return `You strain against ${what}: ${!r.kept ? "it holds" : r.now ? `it loosens, and you are only ${r.now}` : "you are free"}`;
}

// ── WHAT THE GM IS TOLD ──
const WAYS_TOLD = `\`choices\` is EXACTLY THREE, and every one of them obeys it. Three ways of obeying: {"how": "letter"}, to the letter; {"how": "grudging"}, slowly, giving no more than was asked; {"how": "twist"}, obeying the words and using what they didn't think to forbid. The twist is where the player still plays: make it clever, and let it really help them. Nothing on the list refuses, stalls for ever or runs.`;
const UNDOES_TOLD = `A choice that would destroy something for good (somebody they love killed, a vow broken, a hold given away) also carries "undoes": what it would destroy, in a few words, and "undoesWho": the id of the person it would be lost with, or null. Offer one only where the command asks for it: the engine rolls for it apart, their own will and what it would destroy against what holds them.`;
const LINES_HOLD = `All of it stays within the CONTENT CEILING above, as everything does, and the two floors it names don't move. ⛔ Intimacy that isn't freely chosen is never on the page, at any rating: the telling carries the dread of it, what it costs and what follows, and cuts away.`;
const wordsOf = h => (h.words ? `: "${h.words}"` : ""), byWhom = h => `${h.by}${h.craft ? ` (${h.craft})` : ""}`;

/** The whole block, or null when nobody is held, nobody here could do it, and nothing was rolled that would. `can`: who here has such a craft, `[{id, name, craft, craftId, does, feeling}]`. `turn`: what
 *  `mindsAtTurnStart` gave back. Pure. */
export function mindsHeldForGM(character, { turn = null, made = null, can = [], undone = null, players = [] } = {}) {
  const h = mindHold(character), name = character?.name || "The character", you = turn?.you, out = [];
  if (you && !h) out.push(`${name.toUpperCase()} IS FREE AGAIN, and nothing holds their mind now (${you.was}, by ${you.by}, until this moment${you.kind === "end" ? `: ${you.how}` : ", and they broke it themselves"}). Tell the moment it lets go.${you.told === false ? ` They never knew: now they do, or begin to. What they did was not their own idea.` : ""} \`choices\` are their own again.`);
  if (h) {
    const went = you?.kind === "strain" ? ` They have just strained against it: ${you.kept ? `it loosened, from ${you.was} to ${h.depth}` : "it holds"}.` : "", unknown = h.told === false ? ` ⛔ THEY DON'T KNOW IT IS SOMEBODY ELSE'S DOING. Nothing you write says so or hints that they suspect: it all seems their own idea.` : "", under = recordOf(character, h)?.under;
    if (h.depth === "commanded") out.push(`⛔ ${name.toUpperCase()} IS UNDER A COMMAND, by ${byWhom(h)}${wordsOf(h)}.${went}${unknown} Their body and their voice do as it says, whatever they think of it; tell what that is like from inside. ${WAYS_TOLD} ${UNDOES_TOLD}${arr(under).length ? ` Done under it so far: ${under.map(u => u.what).join("; ")}.` : ""} Never write them breaking it: the engine rolls for that, every turn. If ${h.by} gives them another order, send "mindOps": [{"op": "hold", "target": "you", "by": "${h.byId || h.by}", "does": "command", "words": "the new one"}]: the same voice needs no new roll, and \`choices\` obey the new one.`);
    if (h.depth === "swayed") out.push(`⛔ ${name.toUpperCase()} IS FULL OF ${h.feeling.toUpperCase()}, put there by ${byWhom(h)}.${went}${unknown} It is the strongest thing in them this turn: tell it from inside. \`choices\` are what ${h.feeling} would have them do, and the first is its own. One at most goes against it, marked "against": true. Never write them calming or coming to themselves: the engine rolls for that.`);
    if (h.depth === "muddled") out.push(`⛔ ${name.toUpperCase()} CAN'T THINK STRAIGHT, because of ${byWhom(h)}.${went}${unknown} Tell things as they come to a head full of fog${h.untrue ? `, and they are sure of something that isn't so: ${h.untrue}` : ""}. The labels of \`choices\` are vague, as somebody puts it who can't see what they'd win or how hard it is. One of them, and only one, rests on something that isn't so and that ${name} believes: mark it "untrue": what isn't so. ⛔ Never let the telling say which one.`);
    out.push(`Somebody there who steadies them, or names aloud what is being done to them, gives their next roll an edge: "mindOps": [{"op": "help", "target": "you", "by": "who"}]. When the story itself ends it (whoever did it is dead, or it can't reach them any more): {"op": "end", "target": "you", "why": "how"}.`);
  }
  if (undone) out.push(`⛔ THEY TRIED NOT TO, AND COULDN'T STOP THEMSELVES: ${undone}. It is done in this beat, by their own hand and not by their will. Their roll says how it goes, never whether.`);
  for (const n of heldPeople(character)) {
    const x = n.held, r = arr(turn?.others).find(o => o.id === n.id);
    out.push(`${n.name} [${n.id}] is ${x.depth === "commanded" ? `under ${x.by === character?.name ? `${name}'s` : `${x.by}'s`} command${wordsOf(x)}. They do it, in their own way: to the letter, grudgingly, or with a twist nobody forbade. They don't refuse it. What they do under it that matters goes on the record: "mindOps": [{"op": "did", "target": "${n.id}", "what": "what they did"}]` : x.depth === "swayed" ? `full of ${x.feeling}, put there by ${x.by}: it is the strongest thing in them` : `not thinking straight, because of ${x.by}: something they are sure of isn't so`}.${x.told === false ? " They don't know it is anybody's doing." : " They know whose doing it is."}${r?.kind === "strain" ? (r.kept ? ` It loosened just now: they were ${r.was}.` : " They strained against it just now, and it holds.") : ""}`);
  }
  for (const o of arr(turn?.others).filter(o => !o.now)) out.push(`${o.name} [${o.id}] has their own mind back (they were ${o.was}, by ${o.by}${o.how ? `: ${o.how}` : ""}). They know, or soon will, what was done to them.`);
  if (made?.won) out.push(`${made.craft.toUpperCase()} LANDED, and it can ${made.does} somebody. If ${name} used it on somebody's mind in this beat, send "mindOps": [{"op": "hold", "target": "their id", "by": "you", "does": "${made.does}"${made.does === "command" ? `, "words": "the command, as ${name} said it"` : made.does === "sway" ? `, "feeling": "${made.feeling}"` : ""}}], and tell them taken by it. ${made.crit ? "They don't feel it done to them." : "They feel it done to them, and it is a trespass: they won't forget whose it was."} It lasts no longer than "${MIND_LASTS[made.lasts]}". Used for anything else (to read somebody, to look frightening, on a door), it needs no op.${arr(players).length ? ` If it was turned on another player's character (${players.join(", ")}), the op goes under THEIR name: {"op": "hold", "target": "you", "by": "${name}", "craft": "${made.id}", "does": "${made.does}", "words": "…", "choices": [their three]}, told up to the moment it reaches them: their own game rolls whether it takes.` : ""}`);
  const free = arr(can).filter(c => h?.depth !== "commanded" || c.id !== h.byId);   // whoever has them already has been told of
  if (free.length) out.push(`WHO HERE CAN REACH INTO A MIND: ${free.map(c => `${c.name} [${c.id}], by ${c.craft}${c.craftId ? ` [${c.craftId}]` : ""}: can ${c.does}${c.feeling && c.does === "sway" ? ` (${c.feeling})` : ""}`).join("; ")}. Only when they would, in this beat, and mean it. ⛔ TELL IT UP TO THE MOMENT IT REACHES FOR ${name.toUpperCase()}, AND STOP THERE: whether it takes hold is the engine's die, rolled after your telling and shown under it. Send "mindOps": [{"op": "hold", "target": "you", "by": "their id", "craft": "its id", "does": "muddle|sway|command", "words": "the command, as it is spoken", "feeling": "fear|rage|longing|awe|grief|calm", "untrue": "for a muddle, what they'd be sure of that isn't so", "choices": […]}]. The usual \`choices\` are for when they keep their own mind; the ones inside the op are for when they don't${free.some(c => c.does === "command") ? h?.depth === "commanded" ? ", and for a command they are as above." : `. For a command: ${WAYS_TOLD.replace("`choices` is", "they are")} ${UNDOES_TOLD}` : "."}`);
  if (!out.length) return null;
  return `${out.join("\n\n")}\n\n${LINES_HOLD}`;
}

/** CCODE-830: A HELD MIND, ON THAT PERSON'S PAGE: `{title, lines}`, or null. What the player did to them is always there. What somebody else did is there only when it was felt, since a hold nobody feels is nobody's to know. Pure. */
const FOR = { 1: () => "It lasts while this scene does.", 2: h => (h.until != null ? `It lasts until day ${h.until}.` : "It lasts a day."), 3: h => (h.until != null ? `It lasts until day ${h.until}.` : "It lasts some days."), 4: () => "It lasts until somebody breaks it." };
export function heldShown(character, person) {
  const h = person?.held, deep = DEPTHS.indexOf(h?.depth); if (!h || deep < 1) return null;
  const yours = !!h.by && (h.byId ? h.byId === character?.id : h.by === character?.name); if (!yours && h.told === false) return null;
  const who = person.name || "They", whose = yours ? "Your" : `${cap(h.by)}’s`, under = arr(recordOf(character, h)?.under);
  return {
    title: deep === 3 ? "Under a command" : deep === 2 ? `${cap(h.feeling)} that isn’t their own` : "A mind that isn’t clear",
    lines: [
      deep === 3 && h.words ? `${yours ? "You" : cap(h.by)} said: “${h.words}” ${who} can’t refuse it, and can still choose how to obey.` : deep === 2 ? `${cap(h.feeling)} has hold of ${who}, stronger than anything else they want.` : `${who} can’t think straight.${yours && h.untrue ? ` They are sure of this, and it isn’t so: ${String(h.untrue).replace(/[.\s]+$/, "")}.` : ""}`,
      `${[`${whose} doing`, h.craft && `by ${h.craft}`, h.sinceDay != null && `since day ${h.sinceDay}`].filter(Boolean).join(", ")}. ${FOR[h.lasts]?.(h) || ""} They fight it, so it can slip on any turn.`.replace(/\s+/g, " "),
      yours ? (h.told === false ? `${who} doesn’t know. It seems to them their own idea.` : `${who} knows it is you.`) : null,
      under.length ? `Done under it: ${under.map(u => `${u.day != null ? `day ${u.day}, ` : ""}${u.what}`).join("; ")}.` : null,
    ].filter(Boolean),
  };
}

/** What somebody who is held is told of themselves, when their own mind is asked (npcmind.js). Null when nothing holds them. Pure. */
export function heldForMind(person) {
  const h = person?.held; if (!h || DEPTHS.indexOf(h.depth) < 1) return null; const whose = h.told === false ? "" : ` It is ${h.by}'s doing, and you know it.`;
  if (h.depth === "commanded") return `⛔ YOU ARE UNDER A COMMAND${wordsOf(h)}.${whose} You can't refuse it, put it off for good or run from it: what you do now obeys it. How is yours: to the letter, grudgingly and slowly, or by the words and not by what was meant.${h.told === false ? " It seems to you your own idea." : ""}`;
  if (h.depth === "swayed") return `⛔ ${h.feeling.toUpperCase()} HAS HOLD OF YOU, stronger than anything else you want right now.${whose || " You couldn't say why."} What you want and do now comes out of it.`;
  return `⛔ YOU CAN'T THINK STRAIGHT.${whose} ${h.untrue ? `You are sure of this, though nobody has shown it to you: ${h.untrue}` : "One thing you are sure of isn't so, and you don't know which"}.`;
}
