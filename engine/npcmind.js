// npcmind.js — CCODE-793 · A MIND FOR ONE PERSON, AS A TRIAL (Aevi's `po/SPEC_aevi_agent_architecture.md`, layer 3; the one piece of it to try first).
// Before the GM tells a turn, the person being spoken to is asked, by themselves, what they want in this moment, what they would do and say, and what they
// keep back. The GM is handed the answer and tells the turn as ever: one voice, and the dice still decide.
//
// ⛔ THEY ARE TOLD ONLY WHAT THEY COULD KNOW. The GM's context is full of things that are for the GM alone (who is truly lying, where the seats stand, what waits
// down the road), and a mind that is handed a secret says it. So the packet is built here from the person's own record, their own word, what they have been told,
// and the beats they were in. Nothing is copied over from the GM's context.
// ⛔ ONE PERSON, AND ONLY WHEN THEY ARE ADDRESSED. Every ask is one more call on the owner's key and a few more seconds for the player. With nobody spoken to there is no call.
// It is off unless a developer turns it on in their own browser, and with it off a turn is sent exactly as it was.

import { callClaude, parseLooseJSON } from "./claude.js";
import { smartClamp } from "./namematch.js";
import { temperOf } from "./npcs.js";

export const MIND = { met: 2, beats: 3, wait: 15000, words: 220 };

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

/** WHOSE MIND. Of the people here who matter: the first one the player's words name; else the only one here, when the last telling was with them.
 *  `here` is the scene's own list of names. `not` is whoever is played by somebody (or travels with them, and has a place of their own in the telling). Null when nobody is addressed. Pure. */
export function whoIsAddressed(character, { here = [], words = "", last = "", not = [], drives = {} } = {}) {
  const out = new Set(not.map(plain)), names = here.map(plain);
  const reg = Object.entries(character?.npcRegistry || {}).map(([id, p]) => ({ ...p, id: p?.id || id })).filter(p => p.name && !called(p).some(n => out.has(n)));
  const present = reg.filter(p => called(p).some(n => names.some(h => h === n || h.startsWith(`${n} `) || n.startsWith(`${h} `) || n.endsWith(` ${h}`))));
  const able = present.filter(p => matters(p, drives[p.id] || (p.interiority && Object.keys(p.interiority).length ? p.interiority : null)));
  const at = able.map(p => ({ p, i: namedAt(p, words, present.filter(o => o !== p)) })).filter(x => x.i >= 0).sort((a, b) => a.i - b.i);
  if (at.length) return at[0].p;
  if (present.some(p => namedAt(p, words, present.filter(o => o !== p)) >= 0)) return null;   // they are talking to somebody else
  return present.length === 1 && able.length === 1 && namedAt(able[0], last) >= 0 ? able[0] : null;
}

/** What they have said themselves, and whether THEY know it isn't so. The GM's own verdict is passed on only where it is also theirs. */
const theirWord = (f) => `"${f.text}"${f.speakerBelieves === true ? " (You believe it.)" : f.speakerBelieves === false || (f.speakerBelieves === undefined && f.truth === "false" && f.status !== "open") ? " (You know that isn't so.)" : f.truth === "true" ? " (It is so.)" : ""}${
  f.status === "refuted" || f.status === "exposed" ? " They have found out that it wasn't so." : ""}`;

/** EVERYTHING THEY KNOW, as lines. `turns`: the beats of this scene, as the game keeps them. ⛔ A beat they were not in is left out, and so is what was told to the player alone. Pure. */
export function whatTheyKnow(character, person, { drives = null, personality = null, dialWords = null, place = null, when = null, turns = [] } = {}) {
  const you = character?.name || "the traveler", said = (character?.establishedFacts || []).filter(Boolean), d = drives || person.interiority || {};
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
    list("What you want in life:", d.wants, 3), list("What you fear:", d.fears, 3), list("You push back when:", d.pushesBackWhen, 3),
    person.statusNote ? `How things stand with you: ${smartClamp(person.statusNote, 240)}` : null,
    list("What you know and have lived through:", person.knownFacts, 6), list(`What has passed between you and ${you}:`, person.history, 5, 240),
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
- You know only what is written below. What isn't there, you don't know: say so to yourself, and never make up a name, a place or an event.
- You have reasons of your own. You may agree, refuse, bargain, change the subject, ask for something, lie, or leave. Don't agree just to be agreeable, and don't be difficult just to be interesting.
- What ${you} is trying, and how it goes, is already decided. You decide how you take it, never what ${you} does, says or feels.
- Keep every answer short: at most 30 words each. Plain words.${ratingLine ? `\n- ${String(ratingLine).replace(/^#+\s*/, "").replace(/\s+/g, " ").trim()}` : ""}
Reply with one JSON object and nothing else:
{"wants": "what you want right now", "feels": "what you feel", "does": "what you do", "says": "what you might say, in your own words, or empty", "hides": "what you keep back from ${you}, or empty"}`;
  const user = `${whatTheyKnow(character, person, know)}\n\nNOW: ${you} — ${smartClamp(words || "waits.", 700)}${WENT[degree] ? `\nHow that goes: ${WENT[degree]}.` : ""}\n\nWhat do you want, and what do you do?`;
  return { system, user };
}

/** Their answer, bounded. Null when there is no mind in it. Pure. */
export function readMind(raw) {
  const o = typeof raw === "string" ? parseLooseJSON(raw) : raw, t = k => (typeof o?.[k] === "string" ? smartClamp(o[k].replace(/\s+/g, " ").trim(), MIND.words) : "");
  const m = { wants: t("wants"), feels: t("feels"), does: t("does"), says: t("says"), hides: /^(?:nothing|none|no|empty|n\/a)\.?$/i.test(t("hides")) ? "" : t("hides") };
  return m.wants || m.does ? m : null;
}

/** What the GM is handed. ⛔ What they keep back is marked as that: without it the telling simply says the secret. Pure. */
export function mindForGM(person, mind) {
  if (!person || !mind) return null;
  return [`${person.name}, worked out apart, from only what they know:`,
    mind.wants && `- wants: ${mind.wants}`, mind.feels && `- feels: ${mind.feels}`, mind.does && `- would: ${mind.does}`, mind.says && `- might say: "${mind.says.replace(/^["“]|["”]$/g, "")}"`,
    mind.hides && `- keeps back: ${mind.hides} ⛔ NEVER state this. A sign of it may show, and only a roll that won it brings it out.`,
    `Tell them from this, in your own words and voice. Where the roll, a rule or an established fact says otherwise, that stands. It is ${person.name}'s alone: it decides nothing for the character, and nobody else here knows it.`].filter(Boolean).join("\n");
}

/** Ask them. Never throws, and never holds a turn longer than `wait`: whatever goes wrong, the turn is told without it and `error` says why. */
export async function askMind(character, person, ask = {}, { call = callClaude, wait = MIND.wait, now = () => Date.now() } = {}) {
  const at = now(); let meta = null, timer = null;
  const done = (more) => ({ id: person.id, who: person.name, ms: now() - at, read: meta?.usage ? (meta.usage.input_tokens || 0) + (meta.usage.cache_creation_input_tokens || 0) + (meta.usage.cache_read_input_tokens || 0) : 0, wrote: meta?.usage?.output_tokens || 0, model: meta?.model || null, ...more });
  try {
    const { system, user } = mindAsk(character, person, ask);
    const raw = await Promise.race([call([{ role: "user", content: user }], { task: "npc-mind", system, onMeta: m => { meta = m; } }), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`no answer in ${Math.round(wait / 1000)} seconds`)), wait); })]);
    const mind = readMind(raw);
    return mind ? done({ mind }) : done({ mind: null, error: "the answer had no mind in it" });
  } catch (err) { return done({ mind: null, error: smartClamp(String(err?.message || err), 160) }); } finally { clearTimeout(timer); }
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
