// npcmind.js — CCODE-793, 795 · A MIND FOR THE PEOPLE SPOKEN TO (Aevi's `po/SPEC_aevi_agent_architecture.md`, layer 3). Erik, 2026-12-13, after the first real one: "WAY better to have thinking."
// Before the GM tells a turn, the person being spoken to is asked, by themselves, what they want in this moment, what they would do and say, and what they
// keep back. The GM is handed the answer and tells the turn as ever: one voice, and the dice still decide.
//
// ⛔ THEY ARE TOLD ONLY WHAT THEY COULD KNOW. The GM's context is full of things that are for the GM alone (who is truly lying, where the seats stand, what waits
// down the road), and a mind that is handed a secret says it. So the packet is built here from the person's own record, their own word, what they have been told,
// and the beats they were in. Nothing is copied over from the GM's context.
// ⛔ WHO THINKS IS WHOEVER THE TURN TOUCHES (Erik: "the agents will determine who needs to think that round"): the ones spoken to, the one the act is turned on, and anybody here whose standing has
// moved since they last thought. They are asked at the same time, so three take no longer than one. A turn that touches nobody has no call. `most` is only a rail for a crowd, because each of them is a
// call on the owner's key. It is on in developer play only, and with it off a turn is sent exactly as it was.
// ⛑ A MIND REMEMBERS. What somebody wanted and kept back last time is handed to them next time, or the same man hides one thing at noon and another at dusk. And their sheet grows from it, by rule and
// not by anybody's leave: `npcgrown.js` says what counts as evidence.

import { callClaude, parseLooseJSON } from "./claude.js";
import { smartClamp, namesTold, tooLike } from "./namematch.js";
import { temperOf } from "./npcs.js";
import { KINDS, RUNGS, rungOf, drivesOf, growFrom, onceWanted } from "./npcgrown.js";

export const MIND = { met: 2, beats: 3, wait: 15000, words: 220, most: 4 };

const plain = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** A word that is half the people in the valley is not a name. */
const TITLES = new Set("keeper master mistress sister brother captain warden elder lady lord mother father uncle aunt young from with the old healer smith guard".split(" "));
const called = p => [p?.name, ...(p?.aliases || [])].map(plain).filter(Boolean);
const parts = p => [...new Set(called(p).flatMap(n => n.split(" ")))].filter(w => w.length >= 4 && !TITLES.has(w));
/** Where in these words somebody is named: by any name they go by, or by a part of one nobody else here shares. -1 when they aren't. */
const namedAt = (p, text, rest = []) => {
  const t = ` ${plain(text)} `, shared = new Set(rest.flatMap(parts));
  const at = [...called(p), ...parts(p).filter(w => !shared.has(w))].map(n => t.indexOf(` ${n} `)).filter(i => i >= 0);
  return at.length ? Math.min(...at) : -1;
};

/** Have they been part of this story? Somebody met once at a stall has no mind of their own yet. */
export const matters = (p, drives = null) => !!p && !p.heardOf && !/^(?:dead|gone)/i.test(p.status || "") &&
  (Number(p.met) >= MIND.met || Math.abs(Number(p.relationship) || 0) >= 2 || !!(p.bondType && p.bondType !== "platonic") || !!p.creditedQuests?.length || !!p.questState || !!drives);

/** They are all spoken to at once. */
const ALL = /\b(?:every(?:one|body)|all of (?:you|them)|both of (?:you|them)|(?:you|them) both|you (?:all|two)|the two of (?:you|them)|the (?:whole )?room)\b/i;

/** Has anything moved for them since they last thought? Somebody who never has isn't waiting to. */
const moved = (p) => !!p.mind && ((Number(p.relationship) || 0) !== (Number(p.mind.rel) || 0) || (p.statusNote || "") !== (p.mind.note || ""));

/** WHOSE MINDS. Of the people here who matter: the ones the player's words name, in the order they name them; when everybody is spoken to, the ones it matters to most; else the only one here, when the
 *  last telling was with them. Then the one the act is turned on (`target`), and whoever's standing has moved since they last thought. `here` is the scene's own list of names. `not` is whoever is
 *  played by somebody (or travels with them, and has a place of their own in the telling), `threads` the scene's open ends. At most `MIND.most`. Pure. */
export function whoseMinds(character, { here = [], words = "", last = "", not = [], drives = {}, target = "", threads = [] } = {}) {
  const out = new Set(not.map(plain)), names = here.map(plain);
  const reg = Object.entries(character?.npcRegistry || {}).map(([id, p]) => ({ ...p, id: p?.id || id })).filter(p => p.name && !called(p).some(n => out.has(n)));
  const present = reg.filter(p => called(p).some(n => names.some(h => h === n || h.startsWith(`${n} `) || n.startsWith(`${h} `) || n.endsWith(` ${h}`))));
  // CCODE-796 (Aevi, on Corv): somebody met once has no mind of their own, and the one a mystery turns on has usually been met once. One the scene's own loose ends name is somebody it turns on.
  const loose = [].concat(threads || []).map(t => (typeof t === "string" ? t : t?.text || t?.what || "")).join(" . ");
  const able = present.filter(p => matters(p, drivesOf(drives[p.id], p) || (loose && namedAt(p, loose, present.filter(o => o !== p)) >= 0)));
  const others = (p) => present.filter(o => o !== p), at = able.map(p => ({ p, i: namedAt(p, words, others(p)) })).filter(x => x.i >= 0).sort((a, b) => a.i - b.i).map(x => x.p);
  const elsewhere = !at.length && present.some(p => namedAt(p, words, others(p)) >= 0);   // they are talking to somebody the story has made nothing of yet
  const spoken = at.length ? at : elsewhere ? []
    : ALL.test(words) ? [...able].sort((a, b) => Math.abs(Number(b.relationship) || 0) - Math.abs(Number(a.relationship) || 0) || (Number(b.met) || 0) - (Number(a.met) || 0))
      : present.length === 1 && able.length === 1 && namedAt(able[0], last) >= 0 ? able : [];
  return [...new Set([...spoken, ...able.filter(p => target && namedAt(p, target, others(p)) >= 0), ...able.filter(moved)])].slice(0, MIND.most);
}
/** The first of them, or null. Pure. */
export const whoIsAddressed = (character, o) => whoseMinds(character, o)[0] || null;

/** What they have said themselves, and whether THEY know it isn't so. The GM's own verdict is passed on only where it is also theirs. */
const theirWord = (f) => `"${f.text}"${f.speakerBelieves === true ? " (You believe it.)" : f.speakerBelieves === false || (f.speakerBelieves === undefined && f.truth === "false" && f.status !== "open") ? " (You know that isn't so.)" : f.truth === "true" ? " (It is so.)" : ""}${
  f.status === "refuted" || f.status === "exposed" ? " They have found out that it wasn't so." : ""}`;

/** EVERYTHING THEY KNOW, as lines. `turns`: the beats of this scene, as the game keeps them. ⛔ A beat they were not in is left out, and so is what was told to the player alone. Pure. */
export function whatTheyKnow(character, person, { drives = null, personality = null, dialWords = null, place = null, when = null, turns = [], day = null, rung = rungOf(person) } = {}) {
  const you = character?.name || "the traveler", said = (character?.establishedFacts || []).filter(Boolean), d = drivesOf(drives, person, { day, rung }) || {}, was = person.mind || {}, much = RUNGS[rung];
  const list = (label, xs, n, len = 180) => { const l = (xs || []).filter(Boolean).slice(-n).map(x => `- ${smartClamp(String(x), len)}`); return l.length ? `${label}\n${l.join("\n")}` : null; };
  const own = said.filter(f => f.basis === "said" && f.saidBy === person.id).slice(-6);
  const toldThem = said.filter(f => f.basis === "held" && f.status === "open" && (f.heldBy || []).some(h => called(person).includes(plain(h)))).slice(-4);
  const temper = temperOf(personality || person.personality || null, { words: dialWords });
  const rel = Number(person.relationship) || 0;
  const beats = turns.filter(t => t && typeof t === "object" && t.narration && namedAt(person, `${t.narration} ${t.player || ""}`) >= 0).slice(-MIND.beats);
  return [
    `YOU: ${person.name}${person.title ? `, ${person.title}` : ""}${person.role ? `. ${smartClamp(person.role, 120)}` : ""}${person.pronouns ? ` (${person.pronouns})` : ""}. ${smartClamp(person.description || "", 400)}`,
    person.trueName && person.nameUnknown ? `Your real name is ${person.trueName}. ${you} doesn't know it.` : null,
    temper ? `Your temper: ${temper}.` : null,
    d.driveSummary ? `What drives you: ${smartClamp(d.driveSummary, 300)}` : null,
    list("What you want in life:", d.wants, 3 + much.wants), list("What you fear:", d.fears, 3 + much.fears), list("You push back when:", d.pushesBackWhen, 3 + much.refuses), list(`What you keep to yourself, and ${you} doesn't know:`, d.keepsBack, 3 + much.hides),
    rung === "legend" ? list("What you wanted once, and don't any more:", onceWanted(person), 3) : null,
    was.wants ? `THE LAST TIME ${you} spoke with you, you wanted: ${smartClamp(was.wants, 200)}.${was.hides ? ` You kept back: ${smartClamp(was.hides, 200)}.` : ""} That still holds, unless what has happened since has changed it.` : null,
    person.statusNote ? `How things stand with you: ${smartClamp(person.statusNote, 240)}` : null,
    list("What you know and have lived through:", person.knownFacts, much.facts), list(`What has passed between you and ${you}:`, person.history, 5, 240),
    `How you stand with ${you}: ${rel >= 6 ? "you trust them" : rel >= 2 ? "you are warm to them" : rel <= -6 ? "you are their enemy" : rel <= -2 ? "you are cool to them" : "you have no strong feeling either way"}.${person.bondType && person.bondType !== "platonic" ? ` There is something ${person.bondType} between you.` : ""}`,
    list(`What you have told ${you}:`, own.map(theirWord), 6, 360), list(`What ${you} has told you, and you take it to be so:`, toldThem.map(f => f.text), 4, 300),
    place ? `WHERE: ${place}${when ? `, ${when}` : ""}.` : null,
    beats.length ? `WHAT HAS JUST HAPPENED IN FRONT OF YOU (written to ${you}, who is "you" in it; what ${you} thinks or notices there, you can't see):\n${beats.map(t => `${t.player ? `${you}: "${smartClamp(t.player, 240)}"\n` : ""}${smartClamp(t.narration, 700)}`).join("\n---\n")}` : null,
  ].filter(Boolean).join("\n");
}

/** How it went, in words a person in the scene could see. */
const WENT = { crit_success: "it works, better than anybody could expect", success: "it works", partial: "it half works", failure: "it doesn't work", crit_failure: "it goes badly wrong" };

/** The question. `words` is what the player does or says now; `degree` is the engine's roll, already made. Pure. */
export function mindAsk(character, person, { words = "", degree = null, ratingLine = "", ...know } = {}) {
  const you = character?.name || "the traveler";
  const system = `You are ${person.name}, one person in a story. You are not its narrator and you are nobody else.
Decide what YOU want in this moment, and what you would do about it.
- You know only what is written below. What isn't there, you don't know: say so to yourself, and never make up a place or an event. Somebody whose name isn't written below, you call by what they are to you ("my lead man"), never by a name.
- You have reasons of your own. You may agree, refuse, bargain, change the subject, ask for something, lie, or leave. Don't agree just to be agreeable, and don't be difficult just to be interesting.
- What ${you} is trying, and how it goes, is already decided. You decide how you take it, never what ${you} does, says or feels.
- Keep every answer short: at most 30 words each. Plain words.${ratingLine ? `\n- ${String(ratingLine).replace(/^#+\s*/, "").replace(/\s+/g, " ").trim()}` : ""}
Reply with one JSON object and nothing else:
{"wants": "what you want right now", "instead": "the older want this takes the place of, if it does, or empty", "feels": "what you feel", "fears": "what you are afraid of here, or empty", "refuses": "what you won't do or allow here, or empty", "does": "what you do", "says": "what you might say, in your own words, or empty", "hides": "what you keep back from ${you}, or empty"}`;
  const user = `${whatTheyKnow(character, person, know)}\n\nNOW: ${you} — ${smartClamp(words || "waits.", 700)}${WENT[degree] ? `\nHow that goes: ${WENT[degree]}.` : ""}\n\nWhat do you want, and what do you do?`;
  return { system, user };
}

/** Their answer, bounded. Null when there is no mind in it. Pure. */
export function readMind(raw) {
  const o = typeof raw === "string" ? parseLooseJSON(raw) : raw, t = k => (typeof o?.[k] === "string" ? smartClamp(o[k].replace(/\s+/g, " ").trim(), MIND.words) : "");
  const some = (k) => (/^(?:nothing|none|no|empty|n\/a)\.?$/i.test(t(k)) ? "" : t(k));
  const m = { wants: t("wants"), instead: some("instead"), feels: t("feels"), fears: some("fears"), refuses: some("refuses"), does: t("does"), says: some("says"), hides: some("hides") };
  return m.wants || m.does ? m : null;
}

/** ⛔ A MIND NEVER NAMES ANYBODY (Aevi's §9: "minds and the narrator ask for a name; they never coin one"). The first real one named a "Corv" in Corvin's story. A name it made up that a reader would
 *  mix up with somebody's is changed before the GM sees it, for the next of `offers` (`names.offerNames`). `given` is all it was told, `known` every name there is. Pure: the mind, and what was changed. */
export function keepNames(mind, { given = "", known = [], offers = [] } = {}) {
  if (!mind) return { mind, changed: [] };
  const had = ` ${plain(given)} `, text = Object.values(mind).filter(Boolean).join(" . "), left = [...offers];
  const changed = namesTold(text, given).map(n => n.name).filter(n => !had.includes(` ${plain(n)} `)).map(name => ({ name, like: tooLike(name, known) })).filter(n => n.like).map(n => ({ ...n, now: left.shift()?.given || "somebody" }));
  if (!changed.length) return { mind, changed };
  const swap = (v) => changed.reduce((t, n) => t.replace(new RegExp(`(?<!\\p{L})${n.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "gu"), n.now), v);
  return { mind: Object.fromEntries(Object.entries(mind).map(([k, v]) => [k, swap(v)])), changed };
}

/** What the GM is handed. ⛔ What they keep back is marked as that: without it the telling simply says the secret. Pure. */
export function mindForGM(person, mind) {
  if (!person || !mind) return null;
  return [`${person.name}, worked out apart, from only what they know:`,
    mind.wants && `- wants: ${mind.wants}`, mind.feels && `- feels: ${mind.feels}`, mind.fears && `- is afraid of: ${mind.fears}`, mind.refuses && `- won't have: ${mind.refuses}`, mind.does && `- would: ${mind.does}`, mind.says && `- might say: "${mind.says.replace(/^["“]|["”]$/g, "")}"`,
    mind.hides && `- keeps back: ${mind.hides} ⛔ NEVER state this. A sign of it may show, and only a roll that won it brings it out.`,
    `Tell them from this, in your own words and voice. Where the roll, a rule or an established fact says otherwise, that stands. It is ${person.name}'s alone: it decides nothing for the character, and nobody else here knows it.`,
    `In their npcUpdates entry, say which of these your telling bore out or let a sign of show, and which it went against: "mindShown": ["wants", "fears", "refuses", "hides"], "mindWrong": ["wants"]. Only the ones that are so: it is how their sheet grows.`].filter(Boolean).join("\n");
}
/** All of them, one after another. Null when nobody answered. Pure. */
export const mindsForGM = (asked = []) => asked.filter(a => a?.mind).map(a => mindForGM(a.person, a.mind)).join("\n\n") || null;

/** Ask them. Never throws, and never holds a turn longer than `wait`: whatever goes wrong, the turn is told without it and `error` says why. */
export async function askMind(character, person, ask = {}, { call = callClaude, wait = MIND.wait, now = () => Date.now() } = {}) {
  const at = now(); let meta = null, timer = null;
  const done = (more) => ({ id: person.id, who: person.name, ms: now() - at, read: meta?.usage ? (meta.usage.input_tokens || 0) + (meta.usage.cache_creation_input_tokens || 0) + (meta.usage.cache_read_input_tokens || 0) : 0, wrote: meta?.usage?.output_tokens || 0, model: meta?.model || null, ...more });
  try {
    const { system, user } = mindAsk(character, person, ask);
    const raw = await Promise.race([call([{ role: "user", content: user }], { task: "npc-mind", system, onMeta: m => { meta = m; } }), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`no answer in ${Math.round(wait / 1000)} seconds`)), wait); })]);
    const mind = readMind(raw);
    return mind ? done(keepNames(mind, { given: user, known: ask.known || [], offers: ask.offers || [] })) : done({ mind: null, error: "the answer had no mind in it" });
  } catch (err) { return done({ mind: null, error: smartClamp(String(err?.message || err), 160) }); } finally { clearTimeout(timer); }
}

// ── WHAT STAYS WITH THEM ──
const SAID = { want: "wants", fear: "fears", refuse: "refuses", hide: "hides" };
/** What the GM says of it, for one person, out of the turn's own updates: what the telling bore out, and what it went against. Where it says both, it went against it. Pure. */
export function saidOf(turn, person) {
  const mine = (turn?.npcUpdates || []).filter(u => u && (plain(u.npcId) === plain(person?.id) || called(person).includes(plain(u.name))));
  const of = (key) => [...new Set(mine.flatMap(u => [].concat(u[key] || [])).map(x => SAID[x] || x))].filter(k => KINDS[k]);
  const wrong = of("mindWrong");
  return { wrong, shown: of("mindShown").filter(k => !wrong.includes(k)) };
}
/** Once the turn is lived: they remember what they wanted and how things stood with them then, and their sheet grows by its own rules (`npcgrown.growFrom`). Changes `entry`; returns what was written
 *  on the sheet. */
export function rememberMind(entry, mind, { said = {}, day = null, drives = null } = {}) {
  if (!entry || !mind) return [];
  const out = growFrom(entry, mind, { ...said, day, drives });
  entry.mind = { wants: mind.wants || "", hides: mind.hides || "", day, rel: Number(entry.relationship) || 0, note: entry.statusNote || "" };
  return out;
}

/** The trial's own record, on the save, for the dev report: how often, how long, what it cost, the last few minds, and the last few turns told both ways with which one read better. Changes `log` and returns it. */
export function noteMind(log, r, at = new Date().toISOString()) {
  const l = log || { since: at, asked: 0, failed: 0, ms: 0, read: 0, wrote: 0, last: [], pairs: [], better: { with: 0, without: 0, same: 0 } };
  l.asked++; l.ms += r.ms || 0; l.read += r.read || 0; l.wrote += r.wrote || 0;
  if (!r.mind) l.failed++;
  l.last = [...l.last, { at, who: r.who, ms: r.ms, ...(r.mind || { error: r.error }) }].slice(-10);
  return l;
}
export function notePair(log, { who, mind, withIt, without }, at = new Date().toISOString()) {
  log.pairs = [...(log.pairs || []), { at, who, mind, with: smartClamp(withIt, 1500), without: smartClamp(without, 1500), better: null }].slice(-3);
  return log.pairs.at(-1);
}
export function noteBetter(log, pair, which) {
  if (!pair || !["with", "without", "same"].includes(which)) return false;
  log.better = log.better || { with: 0, without: 0, same: 0 };
  if (pair.better) log.better[pair.better]--;
  pair.better = which; log.better[which]++;
  return true;
}
