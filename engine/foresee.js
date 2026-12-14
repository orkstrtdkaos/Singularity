// foresee.js — CCODE-813 · SEEING WHAT IS TO COME (Aevi's `po/SPEC_aevi_agent_architecture.md` §12f): "FORESEE reads `will`… a crit reads the entry plainly; a success its shape and its when; a partial that something is coming and
// roughly where; a failure nothing; a crit failure a false future the player believes… Nothing is invented to satisfy a foreseeing. If no `will` entry touches the question, the craft says the way is open."
//
// ⛔ WHAT A CRAFT SEES IS WHAT ITS OWN SHEET PROMISES, by rank: `canon.reads.will` on the craft. 44 crafts carry the `foresee` function for a dozen different reasons (Wasted Moment sees a blow forming, Read Burn where a fire goes), and
// only the ones whose text reads what is to come read this list, each in its own way:
//   hour   when, and never what: "the stores last eleven days" (Kept Count, Hour-Sense)
//   holds  whether a plan, a promise or a thing will hold, and where it gives (Chaos-Sense, Fault-Sense, Pattern-Sense, True Account)
//   shape  that something comes, roughly when and from where (Planted Years, at first)
//   event  what comes, and when (Planted Years after that; Hourcraft at rank 3)
//   whole  one thing to its very end, and from then on it can't be otherwise (Long Foreseeing)
// ⛔ WHAT IS SHOWN IS BINDING. Code marks on the line itself exactly what was given away, and the player's page shows that and no more. Where the GM has to settle an hour nobody had settled (how long the stores last), it goes on the list, and comes.

import { smartClamp } from "./namematch.js";
import { stillToCome, stateOf, sayWhen, farOff } from "./tocome.js";

export const SEES = ["hour", "holds", "shape", "event", "whole"];   // the one that sees least first
const arr = x => (Array.isArray(x) ? x.filter(Boolean) : []);
const plain = s => String(s || "").toLowerCase().replace(/[’]/g, "'").replace(/'s\b|s'(?=\s|$)/g, m => (m === "'s" ? "" : "s")).replace(/[^\p{L}\p{N}']+/gu, " ").trim();   // "Dray's promise" is about Dray
const SMALL = new Set("that this with from what when will have been they them their there then than into over your about before after until while which where would could should these those some more most very just only also back down here come comes coming time long know tell said says ask asks use read look take make does going happen happens next thing things still".split(" "));
const words = s => new Set(plain(s).split(" ").filter(w => w.length > 3 && !SMALL.has(w)));
const bare = s => String(s || "").replace(/[.\s]+$/, "");
const nameIs = (a, b) => { const p = s => plain(s).replace(/^(?:the|your|their|his|her|my) /, ""); return !!p(a) && p(a) === p(b); };

/** What this craft sees of what is to come at this rank, or null. A braid sees what the best of the crafts it was braided from does. Pure. */
export function seesAhead(id, rank = 9, catalog = {}) {
  const at = c => { const w = c?.canon?.reads?.will, r = w && Object.keys(w).map(Number).filter(n => n <= rank).sort((a, b) => b - a)[0]; return r ? { sees: w[r], only: c.canon.only || null, ground: c.canon.ground === true } : null; };
  if (!/^braid_/.test(id || "") || catalog[id]?.canon) return at(catalog[id]);
  return Object.keys(catalog).filter(k => catalog[k]?.canon?.reads?.will && `${id}_`.includes(`_${k}_`)).map(k => at(catalog[k])).filter(Boolean).sort((a, b) => SEES.indexOf(b.sees) - SEES.indexOf(a.sees))[0] || null;
}

const WON = new Set(["success", "crit_success"]);
/** A person's own names, as single words; or, for one known only by a description ("The Store-Keeper's Second"), nothing. ⛔ On a true save the second kind made "the" the name of somebody. */
const properOf = n => (/^(?:the|an?)\b/i.test(String(n || "").trim()) ? [] : (String(n || "").match(/[\p{L}\p{N}]+/gu) || []).filter(w => /^\p{Lu}/u.test(w) && w.length > 2 && !/^(?:the|and)$/i.test(w)).map(w => w.toLowerCase()));
/** How surely this person is named in these words: nought when they aren't, 2 by one name of theirs or by the whole of a description, and more for each other name. ⛔ "Edda Orrin" is Edda before she is another Orrin. */
export const namedIn = (said, name) => { const p = properOf(name), all = plain(name).split(" ").filter(w => w && !/^(?:the|an?|of|and)$/.test(w)), n = p.filter(w => said.has(w)).length; return p.length ? n && n + 1 : all.length > 0 && all.every(w => said.has(w)) ? 2 : 0; };
/** Words that ask for an hour. ⛔ Hour-Sense also says how old a wound is, and that is nothing to come. */
const HOW_LONG = /\bhow (?:long|soon|much (?:longer|time)|many (?:more )?(?:hours|days|nights|weeks))\b(?! (?:ago|since|has|have|had|was|were|did))|\bwhen (?:will|does|do|is|are|can)\b|\b(?:remaining|(?:runs?|running) (?:out|dry)|time left|left (?:to|before|until)|until|due|the count of|arrives?|gets? here)\b/i;
const LONG_AGO = /\bhow (?:long|many (?:hours|days|nights|weeks)) (?:ago|since|has|have|had|was|were|did)\b|\bhow old\b|\bthe age of\b/i;
/** Words that ask about whatever is coming, and not about one thing. */
const WHATEVER = /\b(?:what(?:ever)?|anything|something)(?:['’]s| is| will| else)? (?:is |that is |that's )?(?:coming|to come|ahead|going to|waits?|happens?|comes)\b|\b(?:the future|lies ahead|is coming (?:here|for|to)|(?:see|look|looks|read|remember)s? (?:ahead|forward)|foresee|everything (?:that is )?running|who comes|who (?:will|is going to) come)\b/i;
/** Words that ask whether it will hold. */
const WILL_IT = /\b(?:will|does|would|can|if|whether)\b[^.?!]{0,60}\b(?:holds?|last|stands?|keeps?|fails?|gives?(?: way)?|breaks?|comes? apart|falls? (?:through|apart)|works?|delivers?)\b|\b(?:weak (?:point|place|spot)|fault[- ]line|loose thread|where (?:it|this|that|the \w+) (?:gives|breaks|fails|is failing))\b/i;

/** Somebody's word, given to the character or in front of them, which may hold or not. ⛔ Anything else on its way is not sound or unsound: it may be the very thing that breaks what they asked about. */
const isWord = e => !e.hidden && !!(e.owes || e.said), isOwn = e => e.owes?.id === "you", A_WORD = /\b(?:promises?|word|oath|vow|meeting|agreement|deal|bargain|pledge)\b/i;

/** THIS BEAT'S ROLL, READ AS A LOOK AT WHAT IS TO COME: which craft, how it sees, and which things it was turned on. Null when no craft of the kind was rolled, or it was turned on something else.
 *  `now`: the hour, as tocome.js counts it. `here`: names of the place they are in, for a craft that reads only the ground it stands on. `clocks`: what the engine itself is counting (clocksFor), as entries. Pure. */
export function foreseeingFor(character, { resolution = null, catalog = {}, words: said = "", now = null, here = [], clocks = [] } = {}) {
  if (!resolution?.degree || resolution.degree === "auto" || resolution.gambit || !Number.isFinite(now)) return null;
  const a = resolution.action || {}, act = [a.label, a.playerWords, said].filter(Boolean).join(" "), rankOf = id => (character?.abilities || []).find(x => x.abilityId === id)?.level || 1;
  const best = [...new Set([...(resolution.crafts || []).map(c => c?.id), a.abilityId, ...(a.comboAbilities || [])].filter(Boolean))].map(id => ({ id, rank: rankOf(id), ...(seesAhead(id, rankOf(id), catalog) || {}) })).filter(x => x.sees).sort((p, q) => SEES.indexOf(q.sees) - SEES.indexOf(p.sees))[0];
  if (!best) return null;
  const spoken = words(act), all = new Set(plain(act).split(" ")), folk = character?.npcRegistry || {}, nameOf = p => (p?.id === "you" ? null : folk[p?.id]?.name || p?.name || null);
  const isNamed = n => namedIn(all, n), nameWords = new Set(Object.values(folk).flatMap(n => properOf(n?.name))), meant = Object.values(folk).map(n => n?.name).filter(n => n && isNamed(n)), about = e => { const t = new Set(plain(e.text).split(" ")); return Math.max(0, ...meant.map(n => Math.min(isNamed(n), namedIn(t, n)))); };
  const whatever = WHATEVER.test(act), place = best.sees === "holds" || whatever ? 2 : 1;
  // two things in common with what they asked: two of its words, or whoever it is about (a name counts for both), or one word and the place. Asked what comes to a place, or whether a plan for it holds, the place is enough
  const touch = e => [...words(e.text)].filter(w => spoken.has(w) && !nameWords.has(w)).length + Math.max(about(e), ...[e.owes, e.said, e.to].map(nameOf).map(n => (n ? isNamed(n) : 0))) + ([...words(e.at || "")].some(w => spoken.has(w)) ? place : 0);
  const stood = new Set(here.flatMap(h => [...words(h)])), elsewhere = e => best.ground && e.at && !nameIs(e.at, "here") && ![...words(e.at)].some(w => stood.has(w));
  const most = { hour: best.rank >= 3 ? 6 : best.rank === 2 ? 3 : 1, holds: best.rank >= 3 ? 2 : 1, shape: 1, event: best.rank >= 3 ? 3 : 2, whole: 1 }[best.sees];
  const open = [...stillToCome(character), ...(best.sees === "hour" ? clocks : [])].filter(e => stateOf(e, now) !== "past" && !elsewhere(e)), soonest = (p, q) => (p.from ?? 1e9) - (q.from ?? 1e9), news = (p, q) => (whatever ? !!q.hidden - !!p.hidden : 0);   // "what is coming?" asks first for what they don't know of
  const hits = open.map(e => ({ e, n: touch(e) })).filter(x => x.n >= 2).sort((p, q) => q.n - p.n || news(p.e, q.e) || soonest(p.e, q.e)).map(x => x.e);
  const whose = A_WORD.test(act) && !meant.length ? open.filter(isWord).sort(soonest).slice(0, 1) : [];   // "will his promise hold?", with nobody named
  const list = (hits.length ? hits : whose.length ? whose : whatever ? [...open].sort((p, q) => news(p, q) || soonest(p, q)) : []).slice(0, most);
  if (best.sees === "hour" && !whatever && !HOW_LONG.test(act) && (!list.length || LONG_AGO.test(act))) return null;   // Hour-Sense on an old wound
  if (best.sees === "holds" && !WILL_IT.test(act)) return null;                                // Fault-Sense on a wall, to put a shoulder to it
  const craft = catalog[best.id] || {}, rung = arr(craft.tree).filter(r => r.rank <= best.rank).pop() || null;
  return { craft: craft.name || best.id, id: best.id, sees: best.sees, only: best.only || null, degree: resolution.degree, won: WON.has(resolution.degree), ids: list.filter(e => !e.clock).map(e => e.id), clocks: list.filter(e => e.clock), grants: rung?.grants || craft.description || "", cannot: rung?.cannot || "" };
}

/** What one line gives away to this roll: its words, its hour, its place, whether it holds. Null when nothing. ⛔ The GM is told by the same table. Pure. */
function givesAway(r, e) {
  if (r.degree === "partial") return r.sees === "hour" ? { near: true } : r.sees === "holds" ? null : { where: true };
  if (!r.won) return null;
  const crit = r.degree === "crit_success", wont = e.empty ? { holds: false } : {}, all = { what: true, when: true, where: true, ...wont };
  return { hour: { when: true }, holds: isOwn(e) ? null : isWord(e) ? { holds: !e.empty } : { near: true, ...(crit ? { what: true } : {}) }, shape: crit ? all : { when: true, where: true }, event: all, whole: all }[r.sees];
}
const clockSaid = (e, now) => { const h = Math.round((e.by ? e.till : e.from) - now), d = Math.floor((e.by ? e.till : e.from) / 24); return h < 48 ? `${Math.max(h, 0)} hour${h === 1 ? "" : "s"} from now` : `${Math.round(h / 24)} days from now, on day ${d}`; };

/** What the roll gives the narrator, this beat only. Null when it gives nothing to say. Pure. */
export function foreseeingForGM(character, r, now) {
  if (!r) return null;
  const list = [...r.ids.map(id => stillToCome(character).find(e => e.id === id)).filter(Boolean), ...arr(r.clocks)], you = character?.name || "the character";
  const can = `(${r.craft}: ${smartClamp(r.grants, 260)}${r.cannot ? ` ⛔ It can't: ${smartClamp(r.cannot, 220)}` : ""}${r.only ? ` ⛔ It reads only ${r.only}.` : ""})`;
  if (r.degree === "failure") return `${r.craft} did not land. It shows ${you} nothing of what is coming: not a hint, not a feeling. Say so plainly.`;
  if (r.degree === "crit_failure") return [`${r.craft} SHOWED ${you.toUpperCase()} SOMETHING THAT ISN'T COMING, and nothing about it feels false to them ${can}. Tell it as this craft would tell a true one, clear and particular, and don't let the telling wink. It must touch what they asked, and must not be anything that is on its way.`,
    `Put it down as the craft's word, so it isn't taken for true on a later turn: {"op":"claim","saidBy":"${r.craft}","text":"what it showed, in one plain line","due":"when","truth":"false","speakerBelieves":true}.`].join("\n");
  const where = e => (e.at ? `at ${e.at}` : "no place is set for it"), waits = e => stateOf(e, now) === "waits";
  const hour = e => (waits(e) ? `it has no hour, it hangs on this: “${bare(e.due)}”. Give it as an "unless" or a "when", never as a time` : e.d == null || /^in \d+ days$/.test(sayWhen(e, now)) ? clockSaid(e, now) : `${sayWhen(e, now)}, ${clockSaid(e, now)}`), it = e => `- [${e.clock ? "the engine's clock" : e.id}]${e.hidden ? ` (${you} didn't know of this)` : ""} ${bare(e.text)}`;
  if (r.degree === "partial") {
    if (r.sees === "holds") return list.length ? `${r.craft} caught a strain in it and not where ${can}. Show ONE honest sign that sits oddly, or sits well, and leave what it means to the player:\n${list.map(e => `${it(e)} → ${isWord(e) ? (e.empty ? "it won't hold" : "it holds") : "this is on its way, and bears on it"}`).join("\n")}` : `${r.craft} caught nothing it could be sure of. Say so: not sound, not failing, only unread.`;
    return list.length ? `${r.craft} half landed ${can}. ${r.sees === "hour" ? "Give how far off it is, roughly, and not the count" : "Show that something is coming, and roughly where, and no more: not what it is, and not when"}:\n${list.map(e => `${it(e)} → ${r.sees === "hour" ? farOff(e, now) : where(e)}`).join("\n")}` : `${r.craft} half landed, on nothing that is on its way. Show that nothing near stirs, and that the craft can't be surer than that.`;
  }
  const crit = r.degree === "crit_success", wont = `IT WILL NOT HAPPEN: whoever gave their word doesn't mean it. Show the hour coming, ${crit || r.sees === "whole" ? "nobody there, and why" : "and nobody there"}`;
  const give = e => {
    if (e.untrue) return `⛔ NOTHING COMES OF THIS. What ${arr(e.seen?.by).at(-1) || "the other craft"} showed was false, and ${r.craft} finds the way empty there. Show that: ${you} was wrong to trust it.`;
    if (r.sees === "hour") return `SAY THE HOUR, EXACTLY: ${hour(e)}.${e.hidden ? " ⛔ Not what it is. Something falls then, and the craft can't say what." : " ⛔ Not how it will go."}`;
    if (r.sees === "holds" && isOwn(e)) return `THAT ONE IS ${you}'S OWN, to keep or to break. Show whether anything on its way stands against it, and leave the rest with the player.`;
    if (r.sees === "holds" && !isWord(e)) return `THIS IS ON ITS WAY, AND IT BEARS ON WHAT THEY ASKED. If it would break that, it won't hold: show where it gives, and how near the thing is (${farOff(e, now)})${crit ? ", and what it is" : e.hidden ? ". ⛔ Not what it is" : ""}. If it wouldn't, say that it is sound.`;
    if (r.sees === "holds") return e.empty ? `IT WON'T HOLD${crit ? ": whoever gave their word doesn't mean it. Show that too" : ", and the craft can't say why. Show where it gives"}.` : `IT HOLDS, as far as anything now on its way goes. Show that it is sound.`;
    if (r.sees === "shape") return crit ? `SHOW IT PLAINLY: ${e.empty ? wont : `what it is, ${hour(e)}, ${where(e)}`}.` : `SHOW ITS SHAPE, AND NOT WHAT IT IS: trouble or quiet, many or few, from which side; ${hour(e)}; ${where(e)}.`;
    if (r.sees === "whole" && isOwn(e)) return `FOLLOW IT TO ITS END, AS IT GOES IF ${you.toUpperCase()} KEEPS IT: ${hour(e)}, how it goes, and what comes of it. It is still theirs to keep or to break.`;
    if (r.sees === "whole") return `FOLLOW IT TO ITS END: ${e.empty ? `${wont}; ${hour(e)}` : `what it is, ${hour(e)}, how it goes`}, and what comes of it. From now on it can't be otherwise, and ${you} is bound to it.`;
    return e.empty ? `${wont}: ${hour(e)}.` : `SHOW IT: what it is, ${hour(e)}, ${where(e)}.${crit ? " And what brings it." : " ⛔ Not why."}`;
  };
  const put = (text, due) => `{"op":"add","saidBy":"${r.craft}","text":"${text}","due":"${due}"}`;
  const none = r.sees === "hour" ? `Nothing on the list is what they asked about. If it is a thing already running in this story (stores, a tide, a fever, somebody's road here), it has an end: settle the hour now, say it exactly, and put it down, so it comes: ${put("what ends or arrives then", "in so many hours or days")}. If it isn't running yet, there is no count, and the craft says so.`
    : r.sees === "holds" ? `Nothing on the list was named. If they plainly mean one of the lines in WHAT IS STILL TO COME, answer from what that line says. If something in this prompt is already set to break it, show where it gives. Otherwise it is sound: say so, as an answer worth having, and invent no flaw.`
    : `⛔ NOTHING ON ITS WAY TOUCHES WHAT THEY ASKED. If something in this prompt is already certain to come and does (a quest's next step, the story's next stage, what somebody has decided to do), show that, and put it down, so it comes: ${put("what comes", "when")}. Otherwise THE WAY IS OPEN: say that plainly, as an answer worth having, and invent nothing.`;
  return [`${r.craft} LANDED. The player has earned an answer: give it THIS beat, in words that can't be missed, as this craft gives it ${can}`, ...(list.length ? list.map(e => `${it(e)}\n  → ${give(e)}`) : [none]), list.length ? "The list keeps what was shown by itself: send nothing for these now." : null].filter(Boolean).join("\n");
}

/** ONCE THE BEAT IS TOLD: what the craft gave away goes on each line it was turned on, and on any line the GM put down as the craft's own word. ⛔ A craft that failed badly showed something false, whatever the GM wrote beside it.
 *  `had`: the ids that were there before this beat; `sent`: the ops of it. Changes the character; returns what the GM is to be told, if it left the false one out. */
export function settleForeseeing(character, r, { day = null, had = [], sent = [] } = {}) {
  if (!r) return null;
  const fresh = stillToCome(character).filter(e => !had.includes(e.id) && nameIs(e.said?.name, r.craft));
  for (const e of fresh) { delete e.said; for (const k of ["owes", "to"]) if (!e[k]?.id) delete e[k]; e.seen = { by: [r.craft], day }; }   // a craft isn't somebody who says so, and oil isn't owed "by the terrace"
  if (r.degree === "crit_failure") {
    for (const e of fresh) { Object.assign(e, { untrue: true, saw: [] }); delete e.hidden; delete e.empty; delete e.owes; }
    return fresh.length || arr(sent).some(u => nameIs(u.saidBy, r.craft)) ? null : `${r.craft} showed ${character?.name || "the character"} something that isn't coming, and the list has nothing of it. Nothing it showed is true. Put it down now: {"op":"claim","saidBy":"${r.craft}","text":"what it showed","due":"when","truth":"false","speakerBelieves":true}.`;
  }
  for (const e of [...stillToCome(character).filter(x => r.ids.includes(x.id)), ...fresh]) {
    const s = givesAway(r, e); if (!s) continue;
    if (e.untrue) { if (r.won) { e.came = "never"; e.on = { day, how: `${r.craft} found nothing there` }; } continue; }
    if (fresh.includes(e) && !s.what && r.sees === "shape") e.hidden = true;   // the GM had to write down what it is, and the craft only showed its shape
    // ⛔ only what is new to them, with the name of the craft that showed it: Kept Count, saying an hour they knew, is not what showed that the promise won't hold
    const had = { ...(e.hidden ? {} : { what: true, when: true, where: true, near: true }), ...(e.seen || {}) }, fresher = Object.entries(s).filter(([k, v]) => had[k] !== v && !(k === "near" && had.when));
    if (fresher.length) e.seen = { ...(e.seen || {}), ...Object.fromEntries(fresher), by: [...new Set([...arr(e.seen?.by), r.craft])], day };
    else if (!e.hidden && r.sees === "whole") e.seen = { ...(e.seen || {}), by: [...new Set([...arr(e.seen?.by), r.craft])], day };
    if (r.sees === "whole" && r.won && !isOwn(e)) e.fixed = true;   // ⛔ never the player's own promise: what they do is theirs
    if (e.hidden && e.seen.what) delete e.hidden;
  }
  return null;
}

/** WHAT THE ENGINE ITSELF IS COUNTING, as lines a craft that says the hour can read: who is out on a job and when they are back, and a quest that runs out. `nowDay`: the world's day, which quests run on. Pure. */
export function clocksFor({ now, jobs = [], quests = [], nowDay = null } = {}) {
  const at = h => ({ from: h, till: h + 1 });
  return [...arr(jobs).filter(j => Number.isFinite(j.backAtHours) && j.backAtHours > now).map(j => ({ clock: true, text: `${arr(j.who).join(" and ") || "The others"} back from ${j.label ? `“${j.label}”` : "the job they are out on"}`, at: j.at || null, ...at(j.backAtHours) })),
    ...arr(quests).filter(q => Number.isFinite(q.day) && Number.isFinite(nowDay) && q.day > nowDay).map(q => ({ clock: true, text: `the time runs out for ${q.title}`, ...at(now + (q.day - nowDay) * 24) }))];
}
