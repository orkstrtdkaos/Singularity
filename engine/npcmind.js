// npcmind.js — CCODE-793, 795 · A MIND FOR THE PEOPLE SPOKEN TO (Aevi's `po/SPEC_aevi_agent_architecture.md`, layer 3). Erik, 2026-12-13, after the first real one: "WAY better to have thinking."
// Before the GM tells a turn, the person being spoken to is asked, by themselves, what they want in this moment, what they would do and say, and what they
// keep back. The GM is handed the answer and tells the turn as ever: one voice, and the dice still decide.
//
// ⛔ THEY ARE TOLD ONLY WHAT THEY COULD KNOW. The GM's context is full of things that are for the GM alone (who is truly lying, where the seats stand, what waits
// down the road), and a mind that is handed a secret says it. So the packet is built here from the person's own record, their own word, what they have been told,
// and the beats they were in. Nothing is copied over from the GM's context.
// ⛔ WHO THINKS IS WHOEVER THE TURN TOUCHES (Erik: "the agents will determine who needs to think that round"): the ones spoken to, the one the act is turned on, and anybody here whose standing has
// moved since they last thought. They are asked at the same time, so three take no longer than one. It is on in developer play only, and with it off a turn is sent exactly as it was.
// ⛑ CCODE-818 · MORE THINKING, FOR EVERYONE (§16; Erik, 12-13 22:37: "This sounds like an argument for more thinking in general"). THE SCENE DECIDES HOW MANY PEOPLE THINK, AND NOT THE CHARACTER. Wick looked at
// Aske's boots for six turns and nothing ever said why, because nobody had spoken to Wick. So everybody the last telling showed doing something is asked too: a look, a step or a held breath is enough. Two kinds:
// in full, for whoever the turn turns on (`full` of them at the most), and SHORT, for the edges of the scene (`short` of them): what they want and the one thing they do about it, on the cheap model, never on a sheet.
// ⛑ A MIND REMEMBERS. What somebody wanted and kept back last time is handed to them next time, or the same man hides one thing at noon and another at dusk. And their sheet grows from it, by rule and
// not by anybody's leave (`npcgrown.js`). ⛔ CCODE-800 (Aevi's §12e): what they want in this minute is for the telling, and never goes on their sheet. What lasts changes when something that HAPPENED TO
// THEM changed it, so everything in their packet that happened is numbered, and a change has to give the number.

import { callClaude, parseLooseJSON } from "./claude.js";
import { smartClamp, namesTold, tooLike } from "./namematch.js";
import { temperOf } from "./npcs.js";
import { KINDS, RUNGS, rungOf, drivesOf, hasInside, growFrom, onceWanted, hasRead, readingsHeld, keepReading, REACTIONS } from "./npcgrown.js";   // CCODE-1112: readings
import { heldForMind } from "./mindheld.js"; // CCODE-808
import { theirView } from "./witness.js"; // CCODE-810
import { seatOf, describedNow } from "./npcs.js";
import { sameThing } from "./claims.js";
import { comingFor } from "./tocome.js"; // CCODE-811
import { caseOf } from "./casefile.js"; // CCODE-824
import { fearNow, fearLevel, dutyNow, dutyWhat, holdsOf, pullNow, PULL, strainBy } from "./regard.js";   // ⛔ CCODE-981 (§30b), CCODE-982 (§30c2), CCODE-983 (§30c3)
/** How a fight with them ended, as they would say it (CCODE-814). */
export const ENDED = { opponent_fell: "they put you down", opponent_yielded: "you gave way to them", yielded: "they gave way to you", fled: "they broke away from you", player_overcome: "you beat them", incapacitated: "you put them down", stalemate: "neither of you could finish it" };

/** `full` and `short`: how many of each a turn may ask, the same for every character. `shortWait`: somebody at the edge never holds up the turn. `shortBeats`: how much of the scene they are read. */
export const MIND = { met: 2, stayed: 2, beats: 3, wait: 15000, words: 220, full: 2, short: 4, shortWait: 8000, shortBeats: 2, newest: 1600 };   // `newest`: how much of the last telling they are read, in characters. It was 700, and the end of it is where people are left standing

const plain = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** A word that is half the people in the valley is not a name. */
const TITLES = new Set("keeper master mistress sister brother captain warden elder lady lord mother father uncle aunt young from with the old healer smith guard".split(" "));
const called = p => [p?.name, ...(p?.aliases || [])].map(plain).filter(Boolean);
const parts = p => [...new Set(called(p).flatMap(n => n.split(" ")))].filter(w => w.length >= 4 && !TITLES.has(w));
/** ⛔ CCODE-800: a first name is theirs before it is anybody's family name. With a "Corv Dray" on record beside Dray Pell, "Dray" was a name two people shared, so it was nobody's, and Dray was put to the
 *  question face to face without being asked what he wanted (Aevi, 12-13). */
const firstOf = p => new Set(called(p).map(n => n.split(" ").find(w => w.length >= 4 && !TITLES.has(w))).filter(Boolean));
/** Where in these words somebody is named: by any name they go by, by their first name, or by another part of one nobody else here shares. -1 when they aren't. */
const namedAt = (p, text, rest = []) => { const at = spotsOf(p, text, rest).at; return at.length ? Math.min(...at) : -1; };
/** Everywhere they are named in it, and the words as they were searched. */
function spotsOf(p, text, rest = []) {
  const t = rest.flatMap(called).filter(n => n.includes(" ")).reduce((s, n) => s.replaceAll(` ${n} `, ` ${"·".repeat(n.length)} `), ` ${plain(text)} `), shared = new Set(rest.flatMap(parts)), first = firstOf(p), firsts = new Set(rest.flatMap(o => [...firstOf(o)]));
  const at = [...called(p), ...parts(p).filter(w => !shared.has(w) || (first.has(w) && !firsts.has(w)))].flatMap(n => { const all = []; for (let i = t.indexOf(` ${n} `); i >= 0; i = t.indexOf(` ${n} `, i + 1)) all.push(i); return all; });
  return { t, at };
}
const AFTER = new Set("to at of from beside behind with by for near past toward towards between about on over under like than against without onto before after around upon into".split(" "));
/** DOES THE TELLING SHOW THEM DOING ANYTHING (CCODE-818)? Named outside what anybody says, and not only as the end of somebody else's act ("to Hessa", "beside Dray"). A look counts, and so does a held breath. Pure. */
export function actsIn(p, text, rest = []) {
  const { t, at } = spotsOf(p, String(text || "").replace(/["“][^"”\n]*(?:["”]|\n|$)/g, " . "), rest);
  return at.some(i => !AFTER.has(t.slice(0, i).trim().split(" ").pop()));
}

/** Have they been part of this story? Somebody met once at a stall has no mind of their own yet. */
export const matters = (p, drives = null) => !!p && !p.heardOf && !/^(?:dead|gone)/i.test(p.status || "") &&
  (Number(p.met) >= MIND.met || Math.abs(Number(p.relationship) || 0) >= 2 || !!(p.bondType && p.bondType !== "platonic") || !!p.creditedQuests?.length || !!p.questState || !!drives);

/** They are all spoken to at once. */
const ALL = /\b(?:every(?:one|body)|all of (?:you|them)|both of (?:you|them)|(?:you|them) both|you (?:all|two)|the two of (?:you|them)|the (?:whole )?room)\b/i;

/** Has anything moved for them since they last thought? Somebody who never has isn't waiting to. */
const moved = (p) => !!p.mind && ((Number(p.relationship) || 0) !== (Number(p.mind.rel) || 0) || (p.statusNote || "") !== (p.mind.note || ""));

/** WHO THE TURN IS ABOUT, and who is at the edge of it. Of the people here who matter: the ones the player's words name, in the order they name them; when everybody is spoken to, the ones it matters to most; else the only one here, when the
 *  last telling was with them. Then the one the act is turned on (`target`), and whoever's standing has moved since they last thought. `here` is the scene's own list of names. `not` is whoever is
 *  played by somebody, `walking` whoever travels with the character (they have a place of their own in the telling, so they are only ever asked in short, when it showed them doing something, and last), `threads` the scene's open ends, `turns` the tellings so far. Pure.
 *  Returns `on`, whoever the turn is turned on; `stirred`, whoever's standing has moved; and CCODE-818: `edge`, everybody else the player's words name or the last telling showed doing something, the ones nobody has ever asked first.
 *  ⛔ CCODE-810 (the spec's §12): SOMEBODY JUST MET, AND STILL HERE, HAS ONE TOO, when it is them who are spoken to. Two tellings with them in it is enough to be somebody. And one the scene names who has no
 *  record yet is asked all the same (`fresh`): Tobiah Orrin stood in front of Halvard for eight turns, was asked three questions, and was nobody to this. */
function weigh(character, { here = [], words = "", last = "", not = [], walking = [], drives = {}, target = "", threads = [], turns = [] } = {}) {
  const out = new Set([...not, ...walking].map(plain)), names = here.map(plain), everyone = Object.entries(character?.npcRegistry || {}).map(([id, p]) => ({ ...p, id: p?.id || id })).filter(p => p.name);
  const reg = everyone.filter(p => !called(p).some(n => out.has(n))), free = here.filter(h => !out.has(plain(h)) && !seatOf(h, [...not, ...walking].map(n => ({ name: n }))) && plain(h) !== plain(character?.name));   // a listing that is somebody else's seat is nobody's here
  const seats = new Map(free.map(h => [h, seatOf(h, everyone)?.id || null])), taken = new Set(seats.values());
  const fresh = free.filter(h => !seats.get(h) && /^\p{Lu}[\p{L}'’-]+(?: \p{Lu}[\p{L}'’-]+){0,2}$/u.test(String(h).trim()) && !/^(?:the|an?)\s/i.test(h)).map(h => ({ id: plain(h).replace(/ /g, "-"), name: String(h).trim(), fresh: true }));
  const present = [...reg.filter(p => taken.has(p.id) || called(p).some(n => names.some(h => h === n || h.startsWith(`${n} `) || n.startsWith(`${h} `) || n.endsWith(` ${h}`)))), ...fresh];
  const stayed = p => !/^(?:dead|gone)/i.test(p.status || "") && turns.filter(t => t?.narration && namedAt(p, t.narration) >= 0).length >= MIND.stayed;
  // CCODE-796 (Aevi, on Corv): somebody met once has no mind of their own, and the one a mystery turns on has usually been met once. One the scene's own loose ends name is somebody it turns on.
  const loose = [].concat(threads || []).map(t => (typeof t === "string" ? t : t?.text || t?.what || "")).join(" . ");
  const able = present.filter(p => matters(p, drivesOf(drives[p.id], p) || (loose && namedAt(p, loose, present.filter(o => o !== p)) >= 0)));
  const beside = everyone.filter(p => !present.includes(p) && called(p).some(n => out.has(n))), others = (p) => [...present, ...beside].filter(o => o !== p), here2 = p => able.includes(p) || stayed(p), at = present.filter(here2).map(p => ({ p, i: namedAt(p, words, others(p)) })).filter(x => x.i >= 0).sort((a, b) => a.i - b.i).map(x => x.p);
  const known = present.filter(p => !p.fresh), only = known.length === 1 ? known[0] : !known.length && fresh.length === 1 ? fresh[0] : null;
  const elsewhere = !at.length && present.some(p => namedAt(p, words, others(p)) >= 0);   // they are talking to somebody the story has made nothing of yet
  const spoken = at.length ? at : elsewhere ? []
    : ALL.test(words) ? [...able].sort((a, b) => Math.abs(Number(b.relationship) || 0) - Math.abs(Number(a.relationship) || 0) || (Number(b.met) || 0) - (Number(a.met) || 0))
      : only && here2(only) && namedAt(only, last) >= 0 ? [only] : [];
  const played = new Set(not.map(plain)), mates = beside.filter(p => !called(p).some(n => played.has(n)) && !/^(?:dead|gone)/i.test(p.status || "") && actsIn(p, last, others(p)));
  const alive = present.filter(p => !/^(?:dead|gone)/i.test(p.status || "")), does = alive.filter(p => actsIn(p, last, others(p))).map(p => ({ p, i: namedAt(p, last, others(p)) })).sort((a, b) => a.i - b.i).map(x => x.p);   // in the order the telling came to them
  // ⛔ CCODE-1151 (Erik, playing Splarf: "some of the mind stuff for Cevaine seems off") — WHO TRAVELS WITH THEM HAS A WHOLE MIND WHEN IT IS THEM THE TURN IS ABOUT. They were only ever asked in short, whatever was said to
  //  them: in 41 turns, most of them alone with her and talking to her, Cevaine was asked 35 times in short and never once in full, while a thing in the roots had eight. Named in the words, the one the act is turned on, spoken
  //  to with everybody, or the only other person there when the last telling was with them.
  const along = beside.filter(p => walking.some(w => called(p).includes(plain(w))) && !played.has(plain(p.name)) && !/^(?:dead|gone)/i.test(p.status || "") && matters(p, drivesOf(drives[p.id], p)));
  const toThem = along.map(p => ({ p, i: namedAt(p, words, others(p)) })).filter(x => x.i >= 0 || (target && namedAt(x.p, target, others(x.p)) >= 0));
  const alone = !present.length && !toThem.length && along.length === 1 && namedAt(along[0], last) >= 0 ? along : [];
  const order = p => { const i = namedAt(p, words, others(p)); return i < 0 ? 1e6 : i; }, all = ALL.test(words) && !toThem.length ? along : [];
  const on = [...new Set([...spoken, ...present.filter(p => target && namedAt(p, target, others(p)) >= 0 && here2(p))])];
  return { on: toThem.length ? [...on, ...toThem.map(x => x.p)].sort((a, b) => order(a) - order(b)) : [...on, ...alone, ...all], stirred: able.filter(moved),
    edge: [...new Set([...alive.filter(p => namedAt(p, words, others(p)) >= 0), ...does.filter(p => !p.mind), ...does, ...mates])] };
}
/** ⛔ CCODE-1151 (Erik, playing Splarf) — WHAT SOMEBODY BESIDE YOU THINKS IS ASKED, NOT WON. "Ask Cevaine what she thinks we should do" was rolled, and failed, so the telling gave her nothing to say. A plain question about their own mind, put to
 *  somebody who travels with the character and is at least warm to them, takes no dice: they have a mind, and it answers as it likes. What they keep back still wants a roll that wins it, and so does work, knowledge or a favour. Pure. */
const THEIR_MIND = /^(?:quietly |softly |gently )?ask (.{2,60}?) (?:quietly |softly |gently |again |plainly )*(?:what (?:she|he|they|it) (?:thinks?|feels?|felt|thought|wants?|wanted|heard|saw|sees|would do|makes? of)\b|how (?:she|he|they|it)(?:['’]s| is| are| feels?| felt)\b|(?:if|whether) (?:she|he|they|it)(?:['’]s| is| are) (?:all right|alright|okay|ok|well|hurt|tired|cold|hungry|afraid|scared|ready)\b|what we should\b)/i;
export function asksTheirMind(character, words, { walking = [] } = {}) {
  const m = THEIR_MIND.exec(String(words || "").trim()); if (!m) return null;
  return Object.entries(character?.npcRegistry || {}).map(([id, p]) => ({ ...p, id: p?.id || id })).find(p => p.name && walking.some(w => called(p).includes(plain(w))) && (Number(p.relationship) || 0) >= 2 && namedAt(p, m[1]) >= 0) || null;
}
/** WHO THINKS THIS TURN, and how much: `{full, short}`. In full, whoever it is turned on, and with room left whoever's standing has moved since they were last asked in full. Short, everybody else who has a part in it. Pure. */
export function whoThinks(character, o = {}) {
  const { on, stirred, edge } = weigh(character, o), full = [...new Set([...on, ...stirred.filter(p => p.mind?.wants)])].slice(0, MIND.full);
  return { full, short: [...new Set([...on, ...edge, ...stirred])].filter(p => !full.includes(p)).slice(0, MIND.short) };
}
/** Everybody the turn is about, the nearest first, whatever there is room for. Pure. */
export const whoseMinds = (character, o = {}) => { const { on, stirred } = weigh(character, o); return [...new Set([...on, ...stirred])]; };
/** The first of them, or null. Pure. */
export const whoIsAddressed = (character, o) => whoseMinds(character, o)[0] || null;

/** What they have said themselves, and whether THEY know it isn't so. The GM's own verdict is passed on only where it is also theirs. */
const theirWord = (f) => `"${f.text}"${f.speakerBelieves === true ? " (You believe it.)" : f.speakerBelieves === false || (f.speakerBelieves === undefined && f.truth === "false" && f.status !== "open") ? " (You know that isn't so.)" : f.truth === "true" ? " (It is so.)" : ""}${
  f.status === "refuted" || f.status === "exposed" ? " They have found out that it wasn't so." : ""}`;

/** A note that says they don't know something tells them there is something to know ("still unaware of what Corv has told Vell"). It is the GM's. */
const NOT_THEIRS = /\bunaware\b|\bout of (?:his|her|their) (?:hearing|sight)\b|\bwithout (?:his|her|their) knowing\b/i;
/** One happening, whichever way it is told of: the same act is "now" on one turn and "what has just happened" on the next. */
const keyOf = s => plain(s).slice(0, 80);

/** EVERYTHING THEY KNOW: `text`, as lines, and `things`, the happenings in it by number, each with how many days `ago` it was (null when nobody wrote the day down). `turns`: the beats of this scene, as
 *  the game keeps them. `today` is the player's own day, which the record's days are in. ⛔ A beat they were not in is left out, and so is what was told to the player alone. CCODE-810: and of the record, what
 *  they saw, heard said or have been told, as they have it: a thing that ended behind their back is still so to them. Pure. */
export function whatTheyKnow(character, person, { drives = null, personality = null, dialWords = null, place = null, when = null, turns = [], day = null, today = null, now = null, rung = rungOf(person), beats: many = MIND.beats, readings: readOn = false, world = [], lately = [] } = {}) {
  const things = [], since = d => (d != null && today != null && Number.isFinite(Number(d)) ? Math.max(0, today - Number(d)) : null);
  const thing = (shown, { text = shown, ago = null } = {}) => { const t = { n: things.length + 1, text: smartClamp(String(text).replace(/\s+/g, " ").trim(), 200), key: keyOf(text), ago }; things.push(t); return `(${t.n}) ${shown}`; };
  const you = character?.name || "the traveler", said = (character?.establishedFacts || []).filter(Boolean), d = drivesOf(drives, person, { day, rung }) || {}, was = person.mind || {}, much = RUNGS[rung];
  const list = (label, xs, n, len = 180) => { const l = (xs || []).filter(Boolean).slice(-n).map(x => `- ${smartClamp(String(x), len)}`); return l.length ? `${label}\n${l.join("\n")}` : null; };
  const own = said.filter(f => f.basis === "said" && f.saidBy === person.id).slice(-6);
  const toldThem = said.filter(f => f.basis === "held" && f.status === "open" && (f.heldBy || []).some(h => called(person).includes(plain(h)))).slice(-4);
  const theirs = theirView(character, person, { most: much.facts, skip: t => NOT_THEIRS.test(t) || [...(person.knownFacts || []).slice(-much.facts), person.statusNote].some(k => k && sameThing(String(k), t)) });
  const temper = temperOf(personality || person.personality || null, { words: dialWords });
  const rel = Number(person.relationship) || 0;
  const beats = turns.filter(t => t && typeof t === "object" && t.narration && namedAt(person, `${t.narration} ${t.player || ""}`) >= 0).slice(-many);
  // ✅ CCODE-942 (Erik, 12-16: "do the caching minds... the mind might become more plentiful, so every little bit helps"). Who they are comes first and holds from one beat to
  //  the next; what has happened, and what they were last thinking, comes after it and moves every beat. `held` goes beside the mind's rules, where it is cached with them; `text` is
  //  the two together, word for word as before.
  const heldLines = [
    `YOU: ${person.name}${person.title ? `, ${person.title}` : ""}${person.role ? `. ${smartClamp(person.role, 120)}` : ""}${person.pronouns ? ` (${person.pronouns})` : ""}. ${smartClamp(describedNow(person), 400)}`,
    person.trueName && person.nameUnknown ? `Your real name is ${person.trueName}. ${you} doesn't know it.` : null,
    temper ? `Your temper: ${temper}.` : null,
    heldForMind(person),   // CCODE-808: somebody else's will, before any of their own
    d.driveSummary ? `What drives you: ${smartClamp(d.driveSummary, 300)}` : null,
    list("What you want in life:", d.wants, 3 + much.wants), list("What you fear:", d.fears, 3 + much.fears), list("You push back when:", d.pushesBackWhen, 3), list("What you refuse, whoever asks it:", d.refuses, much.refuses), list(`What you keep to yourself, and ${you} doesn't know:`, d.keepsBack, 3 + much.hides),
    list(`What you know lies behind it all, and ${you} hasn't found out:`, caseOf(character, person), 2, 420),   // CCODE-824: whoever did it knows what they did
    rung === "legend" ? list("What you wanted once, and don't any more:", onceWanted(person), 3) : null,
  ], restLines = [
    was.wants ? `THE LAST TIME ${you} spoke with you, you wanted: ${smartClamp(was.wants, 200)}.${was.hides ? ` You kept back: ${smartClamp(was.hides, 200)}.` : ""} That still holds, unless what has happened since has changed it.` : null,
    was.lately ? `A LITTLE WHILE AGO, with nobody speaking to you, this was on your mind: ${smartClamp(was.lately, 260)} You have had that thought: don't have it over again. Either something has changed since, or your mind is on something else of your own.` : null,   // CCODE-818; CCODE-1151: handed back as it was, it came back as it was, fifteen times
    person.statusNote ? `How things stand with you: ${smartClamp(person.statusNote, 240)}` : null,
    // ⛔ CCODE-981 (§30b): fear, told to them as their own. It is not trust, and they know it
    fearNow(person, day) ? `You are ${fearLevel(fearNow(person, day))} ${you}${person.regard?.fear?.of ? `, because of ${person.regard.fear.of}` : ""}. That is fear, not trust: you comply or step aside, and you may wait for your chance.` : null,
    // ⛔ CCODE-982 (§30c2): duty, told to them as their own. It holds whatever they think of the character
    dutyNow(character, person) ? `You are ${dutyWhat(character, person, you)}, ${dutyNow(character, person).n >= 7 ? "and you mean it" : dutyNow(character, person).n >= 4 ? "and you hold to it" : "though it wears thin"}${dutyNow(character, person).owed ? ", and your wages are owed" : ""}. You do the work and tell ${you} the truth even when you don't like it.` : null,
    // ⛔ CCODE-984 (§30c): their pull, told to them as their own. It buys nothing
    pullNow(person, day) >= PULL.show ? `You are drawn to ${you}. It changes how you look at them, and what it would cost you to be against them; not what you want, what you keep back, or whose side you are on.` : null,
    // ⛔ CCODE-983 (§30c3): wearing thin, told to them as their own
    holdsOf(character, person, day).over && !person.regard?.strain?.left ? `You are wearing thin with ${you}${(person.regard?.strain?.why || []).length ? `: ${person.regard.strain.why.join("; ")}` : ""}. ${holdsOf(character, person, day).signs >= 2 ? "You have had enough, and you mean to go." : "It shows, and you haven't decided yet."}` : null,
    // ⛔ CCODE-980 (§33.8 step 0, items 2 and 3): what a quest's ending made of them, told to them as their own
    person.questState ? `Where the end of a quest left you: ${smartClamp(String(person.questState), 60)}${person.questNote ? ` (${smartClamp(String(person.questNote), 200)})` : ""}.` : null,
    person.ally ? `You stood with ${you} to the end of something that mattered${person.allyNote ? `: ${smartClamp(String(person.allyNote), 200)}` : ""}.` : null,
    list("What you know and have lived through:", person.knownFacts, much.facts), list(`What has passed between you and ${you}:`, (person.history || []).filter(h => h && !NOT_THEIRS.test(h)).slice(-5).map(h => { const [, d, what] = /^\[d(\d+)\]\s*([^]*)$/.exec(h) || [null, null, h]; return thing(h, { text: what, ago: since(d) }); }), 5, 250),
    list("What you have seen, heard or been told, and take to be so:", theirs.map(v => { const ago = since(v.day); return thing(`${v.text}${v.as === "told" ? " (You weren't there: you were told.)" : ""}${ago ? ` (${ago === 1 ? "yesterday" : `${ago} days ago`})` : ""}`, { text: v.text, ago }); }), much.facts, 380),
    now != null ? list("What is still to come, as far as you know, and what was promised you:", comingFor(character, person, now).map(t => thing(t)), 6, 380) : null,   // CCODE-811
    // ⛔ CCODE-1112 (Q57): what they make of the character, as theirs. Never whether it is true
    readOn ? list(`WHAT YOU MAKE OF ${you.toUpperCase()} (your own reading of them, from where you stand; it may be wrong):`, readingsHeld(person, rung).map((r, i) => `R${i + 1}. ${r.of}: you take it that ${String(r.reads).replace(/^(?:that\s+)/i, "")}${/[.!?]$/.test(r.reads) ? "" : "."}${Number(r.foundational) >= 2 ? " Much of you leans on this." : ""}${r.state === "denied" ? " (Something went against it, and you wouldn't see it.)" : ""}`), 4, 400) : null,
    `How you stand with ${you}: ${rel >= 6 ? "you trust them" : rel >= 2 ? "you are warm to them" : rel <= -6 ? "you are their enemy" : rel <= -2 ? "you are cool to them" : "you have no strong feeling either way"}.${person.bondType && person.bondType !== "platonic" ? ` There is something ${person.bondType} between you.` : ""}`,
    list(`What you have told ${you}:`, own.map(f => thing(theirWord(f), { text: f.text, ago: since(f.day) })), 6, 370), list(`What ${you} has told you, and you take it to be so:`, toldThem.map(f => thing(f.text, { ago: since(f.day) })), 4, 310),
    list(`You have fought ${you}:`, (character?.fought?.[person.id] || []).map(f => { const ago = since(f.day), said = `${f.place ? `At ${f.place}, ` : ""}${ENDED[f.how] || "it ended"}.${f.wanted ? ` You had wanted: ${f.wanted}${/[.!?]$/.test(f.wanted) ? "" : "."}` : ""}${f.hurtBy ? ` What told against you most: ${f.hurtBy}.` : ""}${f.worked ? ` What worked best for you: ${f.worked}.` : ""}`; return thing(`${said.replace(/^./, c => c.toUpperCase())}${ago ? ` (${ago === 1 ? "yesterday" : `${ago} days ago`})` : ""}`, { text: said, ago }); }), 3, 420),   // CCODE-814
    // CCODE-1140: what they have been about themselves, which used to be told to the player as world news
    (lately || []).length ? `WHAT YOU HAVE BEEN ABOUT LATELY, with nobody watching:\n${lately.slice(0, 3).map(l => `- ${l.text}${l.ago ? ` (${l.ago === 1 ? "yesterday" : `${l.ago} days ago`})` : ""}`).join("\n")}` : null,
    // ⛔ CCODE-1138 (one list §13): what is true in the world now, as people where they live have heard it. Their own sheet may have been written before it
    (world || []).length ? `WHAT IS SO IN THE WORLD NOW, as everybody where you live has heard it. It is newer than anything else written here: where they differ, this is how it is. It needn't come up.\n${world.map(l => `- ${l}`).join("\n")}` : null,
    place ? `WHERE: ${String(place).replace(/[.\s]+(?=,|$)/g, "")}${when ? `, ${when}` : ""}.` : null,
    beats.length ? `WHAT HAS JUST HAPPENED IN FRONT OF YOU (written to ${you}, who is "you" in it; ${person.name} in it is YOU, and those are your hands and your breath; what ${you} thinks or notices there, you can't see):\n${beats.map((t, i) => thing(`${t.player ? `${you}: "${smartClamp(t.player, 240)}"\n` : ""}${smartClamp(t.narration, i === beats.length - 1 ? MIND.newest : 700)}`, { text: t.player || t.narration, ago: 0 })).join("\n---\n")}` : null,
  ];
  const held = heldLines.filter(Boolean).join("\n"), rest = restLines.filter(Boolean).join("\n"), text = [held, rest].filter(Boolean).join("\n");
  return { text, held, rest, things, thing, readings: readOn ? readingsHeld(person, rung) : [] };
}

/** How it went, in words a person in the scene could see. */
const WENT = { crit_success: "it works, better than anybody could expect", success: "it works", partial: "it half works", failure: "it doesn't work", crit_failure: "it goes badly wrong" };

/** The question. `words` is what the player does or says now; `degree` is the engine's roll, already made. Pure. */
export function mindAsk(character, person, { words = "", degree = null, ratingLine = "", reached = null, ...know } = {}) {
  const you = character?.name || "the traveler", first = !hasInside(person, know.drives), { held, rest, things, thing, readings: shown } = whatTheyKnow(character, person, { ...know, readings: true });
  const cap = RUNGS[know.rung || rungOf(person)]?.readings || 0;
  const system = `You are ${person.name}, one person in a story. You are not its narrator and you are nobody else.
Decide what YOU want in this moment, and what you would do about it.
- You know only what is written below. What isn't there, you don't know: say so to yourself, and never make up a place or an event. Somebody whose name isn't written below, you call by what they are to you ("my lead man"), never by a name.
- You have reasons of your own. You may agree, refuse, bargain, change the subject, ask for something, lie, or leave. Don't agree just to be agreeable, and don't be difficult just to be interesting.
- What ${you} is trying, and how it goes, is already decided. You decide how you take it, never what ${you} does, says or feels. What ${you} says aside to somebody else, or does behind your back, you don't hear or see: at most you notice that there was something.
- Keep every answer short: at most 30 words each. Plain words.${ratingLine ? `\n- ${String(ratingLine).replace(/^#+\s*/, "").replace(/\s+/g, " ").trim()}` : ""}
${first
    ? `- All of that is about this moment. Nobody has written down yet who you are under it. Say it once, in "underneath": what you want in life, what you fear, what you refuse, what you keep to yourself. Answer as you would have a year ago, before any of the numbered things below had happened: they are today, and who you are was there first. Name none of them, and nobody you only think of because of them; and no "tonight", no "I already have". It has to fit your work and your temper, and it stands from now on.`
    : `- All of that is about this moment. Under it is who you are, and that seldom changes. "changed" is only for when one of the numbered things below has altered something that lasts: what you want in life, what you fear, what you won't stand for, or what you keep to yourself. Give the number of the thing that did it. What will be over when this talk is over isn't one. Nearly always nothing has, and it is null.`}
Reply with one JSON object and nothing else:
{"wants": "what you want right now", "feels": "what you feel", "fears": "what you are afraid of here, or empty", "refuses": "what you won't do or allow here, or empty", "does": "what you do", "says": "what you might say, in your own words, or empty", "hides": "what you keep back from ${you}, or empty", ${first
    ? `"underneath": {"wants": "...", "fears": "...", "refuses": "...", "hides": "..."}`
    : `"changed": null, or {"what": "wants, fears, refuses or hides", "now": "how it is from now on", "was": "the line above that it takes the place of, or empty", "because": the number}`}}`;
  const user = `${rest ? `${rest}\n\n` : ""}NOW: ${thing(`${you} — ${smartClamp(words || "waits.", 700)}`, { text: words || "waits.", ago: 0 })}${WENT[degree] ? `\nHow that goes: ${WENT[degree]}.` : ""}${reached ? `\n${reached}` : ""}\n\nWhat do you want, and what do you do?${readingsAsk(you, shown, cap)}`;
  return { system: `${system}\n\n${held}`, user, things, shown };   // CCODE-942: who they are, cached with the rules
}

/** ⛔ CCODE-1112 (Q57): the two things their answer may carry about the character, asked after the moment and outside the cached rules, so nobody else's prompt changes.
 *  "reading": what something numbered did to one of the readings they hold. "reads": a new one, where their rung has room. Empty when their rung keeps none. Pure. */
function readingsAsk(you, shown = [], cap = 0) {
  if (!cap) return "";
  const lines = [];
  if (shown.length) lines.push(`- "reading": if something numbered above bears on one of your readings of ${you} (R1${shown.length > 1 ? `–R${shown.length}` : ""}), say what it did to it: it "holds", it "bends" (you were partly wrong: give in "to" how you see it now), or it "breaks" (it can't be so any more). One that much of you leans on doesn't quietly change: if it breaks, give in "how" how it takes you: grief, denial, anger, clinging or leaving. Give the number of the thing that did it. Nearly always it is null.`);
  if (shown.length < cap) lines.push(`- "reads": ${shown.length ? "if" : "you hold no reading of them yet. If"} something ${you} did, numbered above, made you take them to be a certain way, give ONE: what they did, what you take it to mean (your own guess, from where you stand, and it may be wrong), how much of you leans on it (0: hardly; 3: your love, your faith in them, your reason to stay), and its number. Otherwise null.`);
  return `\n\nAlso put these in your JSON:\n${lines.join("\n")}\n${[shown.length ? `"reading": null or {"n": 1, "now": "holds, bends or breaks", "to": "how you see it now, if it bends", "how": "if it breaks", "because": the number}` : null, shown.length < cap ? `"reads": null or {"of": "what ${you} did", "reads": "what you take it to mean", "foundational": 0, "because": the number}` : null].filter(Boolean).join(", ")}`;
}
/** What the last telling showed them doing, in its own sentences. `here`: the names of the others in the scene, so a namesake who is elsewhere takes nothing from them. Pure. */
export function shownDoing(character, person, last, here = null) {
  const rest = Object.entries(character?.npcRegistry || {}).filter(([id, p]) => p?.name && (p.id || id) !== person.id && (!here || called(p).some(n => here.some(h => plain(h) === n)))).map(([, p]) => p);
  return smartClamp(String(last || "").split(/(?<=[.!?…]["”]?)\s+/).filter(s => actsIn(person, s, rest)).slice(-3).join(" "), 420);
}
/** THE SHORT QUESTION (CCODE-818), for somebody at the edge of it. ⛔ The look they were given had a reason, and this is where it is found: in front of them, and never an event nobody wrote down. Pure. */
export function shortAsk(character, person, { words = "", degree = null, ratingLine = "", ...know } = {}) {
  const you = character?.name || "the traveler", { held, rest } = whatTheyKnow(character, person, { ...know, rung: "passing", beats: MIND.shortBeats, world: (know.world || []).slice(0, 1), lately: (know.lately || []).slice(0, 1) }), shown = shownDoing(character, person, [...(know.turns || [])].reverse().find(t => t?.narration)?.narration, know.here || null);
  const system = `You are ${person.name}, one person in a story, standing at the edge of what is going on. You are not its narrator and you are nobody else.
${shown ? "Say why you did what you were just shown doing, what YOU want right now, and the one small thing you do next." : "Say what YOU want right now, and the one small thing you do about it."}
${shown ? `- "why" is the reason under the look, the step or the silence: what you wonder, fear, hope or remember, or who you worry for. It is about you and not about the question everybody is busy with. ⛔ It is no new clue: if it turns on something you see, wonder about it, and don't say there is a mark or a thing there that nobody has described.
` : ""}- What you want is your own. If the whole room wants it, want something nearer to you.
- You know only what is written below. Never make up an event, a place or a person, and never say you know what nobody told you. Somebody whose name isn't written below, you call by what they are to you.
- What ${you} does, and how it goes, is already decided, and ${you} isn't yours to speak for. It isn't your moment: what you do is small, and doesn't take it over.
- Say "I" for yourself, and never your own name.
- At most 20 words each. Plain words.${ratingLine ? `\n- ${String(ratingLine).replace(/^#+\s*/, "").replace(/\s+/g, " ").trim()}` : ""}
Reply with one JSON object and nothing else: {${shown ? `"why": "the reason for what you were just shown doing", ` : ""}"wants": "what you want right now", "would": "the one small thing you do next, which somebody could see or hear"${shown ? `, "keep": true if you would not want ${you} to know the why, false if you wouldn't mind` : ""}}`;
  return { system: `${system}\n\n${held}`, user: `${[rest, shown ? `WHAT YOU WERE JUST SHOWN DOING: ${shown}` : ""].filter(Boolean).join("\n\n")}\n\nNOW: ${you} — ${smartClamp(words || "waits.", 500)}${WENT[degree] ? `\nHow that goes: ${WENT[degree]}.` : ""}\n\nWhat do you want, and what do you do?`, things: [] };
}
/** The short answer, bounded. Pure. */
export function readShort(raw) {
  const o = typeof raw === "string" ? parseLooseJSON(raw) : raw, t = k => { const x = typeof o?.[k] === "string" ? smartClamp(o[k].replace(/\s+/g, " ").trim(), MIND.words) : ""; return /^(?:nothing|none|no|empty|null|n\/a)\.?$/i.test(x) ? "" : x; };
  return t("wants") || t("why") ? { ...(t("why") ? { why: t("why"), ...(o.keep === true || /^(?:true|yes)$/i.test(String(o.keep || "")) ? { keep: true } : {}) } : {}), wants: t("wants"), does: t("would") || t("does") } : null;
}

/** ⛔ CCODE-830 (Berrin: "refuses to put my name under another man's erasure, except I already have, once, tonight"): WHAT STANDS FROM NOW ON SAYS NOTHING OF TODAY. The part of it that does is left out; the rest of the line is kept
 *  when there is enough of it to mean something. */
const TODAY = /\b(?:tonight|today|this (?:morning|evening|afternoon|night|hour|minute|very)|just now|right now|an hour ago|already (?:have|did|had|has)|(?:have|has|had) already|yesterday|last night|earlier)\b/i;
export function standing(line) {
  const s = String(line || "").trim(); if (!TODAY.test(s)) return s;
  const kept = s.split(/(\s*[,;:—–]\s+|(?<=[.!?])\s+)/).reduce((a, p, i, all) => (i % 2 || TODAY.test(p) || !/\s/.test(p.trim()) ? a : [...a, (a.length ? all[i - 1] : "") + p]), []).join("").replace(/[\s,;:—–]+(?:(?:except|but|and|though|although|even|unless)(?: that)?(?: (?:I|he|she|they))?)?$/i, "").trim();
  return kept.split(/\s+/).length >= 4 ? kept.replace(/^\p{Ll}/u, l => (/^\p{Lu}/u.test(s) ? l.toUpperCase() : l)) : "";
}
const KIND = { want: "wants", fear: "fears", refuse: "refuses", hide: "hides" };
/** Their answer, bounded. Null when there is no mind in it. `first` is who they are underneath, said once; `change` is one lasting thing that altered, with the happening they gave for it out of `things`
 *  (null when the number is nobody's). Pure. */
export function readMind(raw, { things = [], shown = [] } = {}) {
  const o = typeof raw === "string" ? parseLooseJSON(raw) : raw, t = (k, x = o) => (typeof x?.[k] === "string" ? smartClamp(x[k].replace(/\s+/g, " ").trim(), MIND.words) : "");
  const some = (k, x = o) => (/^(?:nothing|none|no|empty|null|n\/a)\.?$/i.test(t(k, x)) ? "" : t(k, x));
  const m = { wants: t("wants"), feels: t("feels"), fears: some("fears"), refuses: some("refuses"), does: t("does"), says: some("says"), hides: some("hides") };
  const first = Object.fromEntries(Object.keys(KINDS).map(k => [k, standing(some(k, o?.underneath || {}))]).filter(([, v]) => v)), c = o?.changed, kind = KIND[c?.what] || c?.what;
  if (Object.keys(first).length) m.first = first;
  else if (KINDS[kind] && some("now", c)) m.change = { kind, text: some("now", c), was: some("was", c), because: things.find(x => x.n === Number(c.because)) || null };
  // ⛔ CCODE-1112 (Q57): what they make of the character. `shown` is the readings their packet numbered R1…; `because` one of `things`
  const rd = o?.reads, rn = o?.reading, low = (s) => String(s || "").toLowerCase().replace(/[^a-z]/g, "");
  if (rd && typeof rd === "object" && some("of", rd) && some("reads", rd)) m.reads = { of: some("of", rd), reads: some("reads", rd), foundational: Math.max(0, Math.min(3, Math.round(Number(rd.foundational) || 0))), because: things.find(x => x.n === Number(rd.because)) || null };
  const was = rn && typeof rn === "object" ? shown[Number(String(rn.n).replace(/^R/i, "")) - 1] : null;
  if (was && ["holds", "bends", "breaks"].includes(low(rn.now))) m.reading = { id: was.id, was: { of: was.of, reads: was.reads, foundational: Number(was.foundational) || 0 }, now: low(rn.now), to: some("to", rn), how: REACTIONS.includes(low(rn.how)) ? low(rn.how) : "", because: things.find(x => x.n === Number(rn.because)) || null };
  return m.wants || m.does ? m : null;
}

/** ⛔ A MIND NEVER NAMES ANYBODY (Aevi's §9: "minds and the narrator ask for a name; they never coin one"). The first real one named a "Corv" in Corvin's story. A name it made up that a reader would
 *  mix up with somebody's is changed before the GM sees it, for the next of `offers` (`names.offerNames`). `given` is all it was told, `known` every name there is. Pure: the mind, and what was changed. */
export function keepNames(mind, { given = "", known = [], offers = [] } = {}) {
  if (!mind) return { mind, changed: [] };
  const own = Object.entries(mind).flatMap(([k, v]) => (typeof v === "string" ? [v] : k === "first" ? Object.values(v) : k === "reads" ? [v.of, v.reads] : k === "reading" ? [v.to] : [v.text]));   // CCODE-1112: a reading's own words   // what they were told by others is nobody's invention
  const had = ` ${plain(given)} `, text = own.filter(Boolean).join(" . "), left = [...offers];
  const changed = namesTold(text, given).map(n => n.name).filter(n => !had.includes(` ${plain(n)} `)).map(name => ({ name, like: tooLike(name, known) })).filter(n => n.like).map(n => ({ ...n, now: left.shift()?.given || "somebody" }));
  if (!changed.length) return { mind, changed };
  const swap = (v) => changed.reduce((t, n) => t.replace(new RegExp(`(?<!\\p{L})${n.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "gu"), n.now), v);
  return { mind: Object.fromEntries(Object.entries(mind).map(([k, v]) => [k, typeof v === "string" ? swap(v) : k === "first" ? Object.fromEntries(Object.entries(v).map(([x, y]) => [x, swap(y)])) : k === "reads" ? { ...v, of: swap(v.of), reads: swap(v.reads) } : k === "reading" ? { ...v, to: v.to ? swap(v.to) : v.to } : { ...v, text: swap(v.text) }])), changed };
}

/** What the GM is handed. ⛔ What they keep back is marked as that: without it the telling simply says the secret. Pure. */
export function mindForGM(person, mind) {
  if (!person || !mind) return null; const known = mind.hides ? hasRead(person, mind.hides) : null;   // CCODE-817
  return [`${person.name}, worked out apart, from only what they know:`,
    mind.wants && `- wants: ${mind.wants}`, mind.feels && `- feels: ${mind.feels}`, mind.fears && `- is afraid of: ${mind.fears}`, mind.refuses && `- won't have: ${mind.refuses}`, mind.does && `- would: ${mind.does}`, mind.says && `- might say: "${mind.says.replace(/^["“]|["”]$/g, "")}"`,
    // ⛔ CCODE-1112 (Q57): a reading much of them leaned on, broken in front of them, is a jolt in THIS beat, never a quiet edit
    mind.reading?.now === "breaks" && mind.reading.was.foundational >= 2 && (mind.reading.how === "denial"
      ? `- ⛔ what they believed of the character has just been gone against. In their own words: "${mind.reading.was.reads}"${mind.reading.because ? ` (and then: ${mind.reading.because.text})` : ""}. Much of who they are leans on it, and they refuse to see it. Show the refusal in this beat.`
      : `- ⛔ what they believed of the character has just broken. In their own words: "${mind.reading.was.reads}"${mind.reading.because ? ` (and then: ${mind.reading.because.text})` : ""}. Much of who they are leaned on it. It takes them as ${mind.reading.how || "grief"}: show it in this beat, plainly. It doesn't pass quietly.`),
    mind.hides && `- keeps back: ${mind.hides} ${known ? `(The character has read this in them already${known.day != null ? `, on day ${known.day}` : ""}${known.felt ? ", and they know it" : ", and they don't know that"}. It is out between those two and nobody else.)` : "⛔ NEVER state this. A sign of it may show, and only a roll that won it brings it out."}`,
    `Tell them from this, in your own words and voice. It is what they bring to the beat and not the whole of it: tell the beat as fully as you would without it. Where the roll, a rule or an established fact says otherwise, that stands. It is ${person.name}'s alone: it decides nothing for the character, and nobody else here knows it.`].filter(Boolean).join("\n");
}
/** ⛔ CCODE-1151: THE SAME THOUGHT OVER AGAIN IS NO NEWS. What somebody at the edge is thinking, held against what they thought last: the words that carry it, and how many of them are the same. The line isn't handed to the storyteller a second
 *  time, or it is told a second time: "her own want, the lattice's shape of it" was in five tellings running. What they do next is still theirs. Pure. */
const EMPTY = new Set("that this with from have been what when were will would could their there them they your yours mine into onto over than then want wants need needs know before after still only just because down back".split(" "));
const carries = (s) => new Set(String(s || "").toLowerCase().match(/\p{L}{4,}/gu)?.filter(w => !EMPTY.has(w)).map(w => w.slice(0, 6)) || []);
export function sameThought(person, mind) {
  const was = carries(person?.mind?.lately), now = carries([mind?.why, mind?.wants].filter(Boolean).join(" ")); if (was.size < 4 || now.size < 4) return false;
  return [...now].filter(w => was.has(w)).length / Math.min(was.size, now.size) >= SAME_THOUGHT;
}
export const SAME_THOUGHT = 0.5;
/** The ones at the edge, together, in a line each (CCODE-818). What they want is the reason for what they were shown doing, so it has to come out somewhere; and it is still not their scene. Null when there are none. Pure. */
export function edgesForGM(asked = []) {
  const end = s => String(s).replace(/[.\s]+$/, ""), all = asked.filter(a => a?.mind && a.short).map(a => (sameThought(a.person, a.mind) ? { ...a, again: true, mind: { does: a.mind.does } } : a)).filter(a => !a.again || a.mind.does), open = all.find(a => a.mind.why && !a.mind.keep);   // one a beat has its reason out, and no more than one: it isn't their scene
  const l = all.map(a => `- ${a.person.name}${a.mind.why ? `. Why they did what you last showed them doing: ${end(a.mind.why)}.${a.mind.keep ? " ⛔ They keep that back: a sign of it may show, and only a roll that won it brings it out." : a === open ? " They wouldn't mind that being known: let it out in this beat, plainly, in a few words of their own or somebody's asking." : ""} They want` : a.again ? "" : " wants"}${a.again ? ` is of the same mind as before, which has been told: don't tell it again.` : `: ${end(a.mind.wants) || "to be left out of it"}.`}${a.mind.does ? ` Would: ${end(a.mind.does)}.` : ""}`);
  return l.length ? `AT THE EDGE OF IT, each worked out apart, from only what they know:\n${l.join("\n")}\nThe beat stays with whoever it is about. Beyond that, give one or two of them a touch where there is room. A look nobody ever explains is worse than none. Each is theirs alone: it decides nothing for the character, and nobody else here knows it.` : null;
}
/** All of them, one after another, and the edges last. Null when nobody answered. Pure. */
export const mindsForGM = (asked = []) => [...asked.filter(a => a?.mind && !a.short).map(a => mindForGM(a.person, a.mind)), edgesForGM(asked)].filter(Boolean).join("\n\n") || null;

/** Ask them. Never throws, and never holds a turn longer than `wait`: whatever goes wrong, the turn is told without it and `error` says why. */
export async function askMind(character, person, ask = {}, { call = callClaude, short = false, wait = short ? MIND.shortWait : MIND.wait, now = () => Date.now() } = {}) {
  const at = now(); let meta = null, timer = null;
  const done = (more) => ({ id: person.id, who: person.name, ms: now() - at, read: meta?.usage ? (meta.usage.input_tokens || 0) + (meta.usage.cache_creation_input_tokens || 0) + (meta.usage.cache_read_input_tokens || 0) : 0, wrote: meta?.usage?.output_tokens || 0, model: meta?.model || null, ...(short ? { short: true } : {}), ...more });
  try {
    const { system, user, things, shown = [] } = (short ? shortAsk : mindAsk)(character, person, ask);
    const raw = await Promise.race([call([{ role: "user", content: user }], { task: short ? "mind-short" : "npc-mind", who: person.name, system, onMeta: m => { meta = m; } }), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`no answer in ${Math.round(wait / 1000)} seconds`)), wait); })]);
    const mind = short ? readShort(raw) : readMind(raw, { things, shown });
    return mind ? done(keepNames(mind, { given: user, known: ask.known || [], offers: ask.offers || [] })) : done({ mind: null, error: "the answer had no mind in it" });
  } catch (err) { return done({ mind: null, error: smartClamp(String(err?.message || err), 160) }); } finally { clearTimeout(timer); }
}

/** ASK EVERYBODY AT ONCE (CCODE-818): a crowded scene costs one wait, not several. `askOf(person, i)` gives what each is asked with. Returns `{asked, ms, slowest}`: the answers, how long it took for all of them, and
 *  how long the slowest one took. Never throws. */
export async function askThem(character, { full = [], short = [] } = {}, askOf = () => ({}), { now = () => Date.now(), ...how } = {}) {
  const at = now(), asked = await Promise.all([...full.map(p => [p, false]), ...short.map(p => [p, true])].map(async ([person, edge], i) => ({ person, ...(await askMind(character, person, askOf(person, i), { ...how, now, short: edge })) })));
  return { asked, ms: now() - at, slowest: Math.max(0, ...asked.map(a => a.ms || 0)) };
}

// ── WHAT STAYS WITH THEM ──
/** Once the turn is lived: they remember what they wanted and how things stood with them then, and their sheet grows by its own rules (`npcgrown.growFrom`). Changes `entry`; returns what was written
 *  on the sheet, and why a change they spoke of wasn't. */
export function rememberMind(entry, mind, { day = null, drives = null, short = false, rung = null } = {}) {
  if (!entry || !mind) return { wrote: [], refused: "" };
  if (short) { entry.mind = { ...(entry.mind || {}), lately: [mind.why, mind.wants].filter(Boolean).join(" ") || "", day, rel: Number(entry.relationship) || 0, note: entry.statusNote || "" }; return { wrote: [], refused: "" }; }   // CCODE-818: never on their sheet, and what they said in full stays
  const out = growFrom(entry, mind, { day, drives });
  entry.mind = { wants: mind.wants || "", hides: mind.hides || "", day, rel: Number(entry.relationship) || 0, note: entry.statusNote || "" };
  // ⛔ CCODE-1112 (Q57): what they make of the character, kept; a break much of them leaned on strains them, through the one path that decides whether they stay (CCODE-983)
  const read = keepReading(entry, mind, { day, rung }); if (read.jolt?.strain) strainBy(entry, read.jolt.strain, `what they believed of you broke: ${read.jolt.reading.reads}`, day);
  return { ...out, read };
}

/** The trial's own record, on the save, for the dev report: how often, how long, what it cost, the last few minds, and the last few turns told both ways with which one read better. Changes `log` and returns it. */
export function noteMind(log, r, at = new Date().toISOString()) {
  const l = log || { since: at, asked: 0, failed: 0, ms: 0, read: 0, wrote: 0, last: [], pairs: [], better: { with: 0, without: 0, same: 0 } };
  if (r.short) {   // CCODE-818: the short ones have a tally of their own, or the two kinds would hide each other's cost
    const s = l.short = l.short || { since: at, asked: 0, failed: 0, ms: 0, read: 0, wrote: 0, last: [] };
    s.asked++; s.ms += r.ms || 0; s.read += r.read || 0; s.wrote += r.wrote || 0; if (!r.mind) s.failed++;
    s.last = [...s.last, { at, who: r.who, ms: r.ms, ...(r.mind || { error: r.error }) }].slice(-12); return l;
  }
  l.asked++; l.ms += r.ms || 0; l.read += r.read || 0; l.wrote += r.wrote || 0;
  if (!r.mind) l.failed++;
  l.last = [...l.last, { at, who: r.who, ms: r.ms, ...(r.mind || { error: r.error }) }].slice(-10);
  return l;
}
/** A scene's thinking, all told (CCODE-818): how many were asked, how long the turn waited for them, and how long the slowest one alone took. Changes `log` and returns it. */
export function noteScene(log, { full = 0, short = 0, ms = 0, slowest = 0 }, at = new Date().toISOString()) {
  if (!log) return log; const s = log.scenes = log.scenes || { turns: 0, people: 0, ms: 0, over: 0, last: [] };
  s.turns++; s.people += full + short; s.ms += ms; s.over = Math.max(s.over, ms - slowest); s.last = [...s.last, { at, full, short, ms, slowest }].slice(-8); return log;
}
export function notePair(log, { who, mind, withIt, without }, at = new Date().toISOString()) {
  // CCODE-800: how long each was. The first two pairs ran shorter with the help than without, and the texts here are cut too short to show by how much.
  const long = s => String(s || "").split(/\s+/).filter(Boolean).length;
  log.pairs = [...(log.pairs || []), { at, who, mind, words: { with: long(withIt), without: long(without) }, with: smartClamp(withIt, 1500), without: smartClamp(without, 1500), better: null }].slice(-3);
  return log.pairs.at(-1);
}
export function noteBetter(log, pair, which) {
  if (!pair || !["with", "without", "same"].includes(which)) return false;
  log.better = log.better || { with: 0, without: 0, same: 0 };
  if (pair.better) log.better[pair.better]--;
  pair.better = which; log.better[which]++;
  return true;
}
