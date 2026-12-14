// reading.js — CCODE-817 · SEEING WHAT IS SO, AND WHAT WAS (Aevi's `po/SPEC_aevi_agent_architecture.md` §12f and §10): "REVEAL reads what is hidden in `was` and `is`… A person's secret, who really cut the rope. By degree: crit, the
// secret plainly; success, the secret, or its shape if it's deep; partial, that there is something kept back and roughly what it touches; failure, nothing; crit failure, a false reading the player believes."
//
// ⛔ WHAT A CRAFT SEES IS WHAT ITS OWN SHEET PROMISES, by rank, exactly as `foresee.js` has it: `canon.reads.is` (a person) and `canon.reads.was` (what happened). About 150 crafts carry the `reveal` function, and most of them find a
// door in the dark or a crack in a beam. Only the ones whose text reads somebody, or what happened somewhere, read this.
//   is    wants · feels · refuses · keeps (that something is kept back, and what it touches) · hides (the thing itself)
//   was   by what the past is left in: sound, feeling, fire, living, matter, wear, works, light, staged, hour (how long ago, and never what), whole
// ⛔ WHAT IS SHOWN IS BINDING, AND IT IS KEPT. It comes off what is already written of them (their own mind this turn, their sheet, whose word has hold of them, a promise they don't mean), and where nobody had written it the GM settles it
// once and it goes on their sheet (npcgrown.js). The player's page says what was read and by what; their own mind is told only if they felt it.
// ⛔ TAKEN AGAINST THEIR WILL IT IS A TRESPASS (§10): they may feel it, by the engine's die, and then it costs. Given, it is a confidence. An ordinary sharp eye (`quiet`) wrongs nobody.

import { smartClamp } from "./namematch.js";
import { namedIn } from "./foresee.js";
import { whoSaid, claimsOf } from "./claims.js";
import { drivesOf, alike, KINDS, RUNGS, rungOf } from "./npcgrown.js";
import { rankTruths, stems } from "./truth.js";
import { wardsMind } from "./mindheld.js";

export const READS_IN = ["wants", "feels", "refuses", "keeps", "hides"];
/** What the past is left in, as the GM is told it. */
export const LEFT_IN = {
  sound: "what was HEARD there: voices, footsteps, a door; how many, in what order, and no more words than the craft can hold",
  feeling: "what was FELT there, and in what order. Never who, never why",
  fire: "what HEAT did there: where it began, how hot, how long ago. Never who",
  living: "what the LIVING THINGS there sensed: who or what passed, which way, how long ago. They don't know why",
  matter: "what the STONE or the stuff of it took: its age, its strains, its repairs, the day it nearly broke. Never whose hand",
  wear: "what USE left on it: who handled it, how, for how long. It is inference, and an old hand can fake it",
  works: "what was done to the WORKS of it: what it was for, what somebody changed, every repair made in a hurry",
  light: "what LIGHT and warmth still hold: a hand on a latch, a body gone by, something moved or painted over. THAT it was, and not WHO",
  staged: "what was ADDED and what was MOVED: blood that was poured, a seal newer than its letter. What is truly hidden stays hidden",
  hour: "HOW LONG AGO, exactly. Never what it was",
  whole: "ALL OF IT, as it was: what happened, who did it, and why",
};
/** One chance of being felt, in parts. A first guess, all of it, and it says nothing of how hard the craft is to land. */
export const FELT = { base: 35, perLevel: 2, levelCap: 20, perTier: 3, perWard: 10, crit: -20, partial: 10, badly: 30, floor: 5, top: 90 };

const arr = x => (Array.isArray(x) ? x.filter(Boolean) : []);
const plain = s => String(s || "").toLowerCase().replace(/[’]/g, "'").replace(/'s\b|s'(?=\s|$)/g, m => (m === "'s" ? "" : "s")).replace(/[^\p{L}\p{N}']+/gu, " ").trim();
const bare = s => String(s || "").replace(/[.\s]+$/, "");
const WON = new Set(["success", "crit_success"]);
const STEPS = ["crit_failure", "failure", "partial", "success", "crit_success"];

/** What this craft sees of a person and of the past at this rank: `{is: [...], was, only, willing, quiet}`, or null. A braid sees what the crafts it was braided from do, together. Pure. */
export function seesInto(id, rank = 9, catalog = {}) {
  const top = w => { const r = w && Object.keys(w).map(Number).filter(n => n <= rank).sort((a, b) => b - a)[0]; return r ? w[r] : null; };
  const at = c => { const is = top(c?.canon?.reads?.is), was = top(c?.canon?.reads?.was); return is || was ? { is: arr(is), was: was || null, only: c.canon.only || null, willing: c.canon.willing === true, quiet: c.canon.quiet === true } : null; };
  if (!/^braid_/.test(id || "") || catalog[id]?.canon) return at(catalog[id]);
  const of = Object.keys(catalog).filter(k => catalog[k]?.canon?.reads && `${id}_`.includes(`_${k}_`)).map(k => at(catalog[k])).filter(Boolean);
  return of.length ? { is: READS_IN.filter(k => of.some(o => o.is.includes(k))), was: of.find(o => o.was)?.was || null, only: null, willing: of.every(o => o.willing), quiet: of.every(o => o.quiet) } : null;
}

/** Words that ask about what has been. ⛔ Stone-Read on a beam to see whether it holds, and Speaking Grove to ask a bramble to let go, ask nothing of it. */
const PAST = /\b(?:what(?:ever)? (?:happened|was|went on|(?:he|she|they|it|somebody|someone) (?:did|saw|left|took|touched))|who(?:ever)? (?:was|were|had|has|came|went|passed|walked|stood|touched|handled|held|made|did|left|took|set|cut|lit|opened|built|owned|used|last)|(?:has|have|had) (?:been|any(?:one|body|thing)|some(?:one|body|thing))|how (?:old|long ago|long (?:since|has|have|had))|ago|last (?:night|hour|day|week|hand|one)|before (?:us|me|we|i|now)|history|the past|story of (?:it|this|the)|remembers?|recalls?|memory|echo(?:es)?|still holds?|left (?:behind|here)|traces?|tracks?|trail|residue|began|started|tampered|forged|staged|moved|repairs?|mended|changed)\b/i;
/** …and that it is a place or a thing they ask it of; or that it is a person they look at, when nobody is named. ⛔ Verity on a ledger isn't turned on whoever is holding the lamp. */
const SPOT = /\b(?:room|place|here|hall|house|hut|cellar|ground|walls?|floor|yard|road|door|bench|table)\b/i, SOMEBODY = /\b(?:him|her|hers?|he|she|they|them|their|his|you|your|person|man|woman|somebody|someone|people|everybody|everyone)\b/i;
/** Words that only say it is the past they ask about, and nothing of which. */
const SAYS_PAST = new Set("happened happen room place here first last before night hour today craft sense memory feeling story tell look find read what which".split(" "));
/** Every use of this one looks back. */
const ALWAYS = new Set(["sound"]);
/** They asked first. */
const ASKS = /\b(?:may i|might i|let me|if you(?:['’]?ll)? (?:let|allow|will have)|with (?:your|his|her|their) (?:leave|permission|say-so|blessing)|(?:ask|asks|asking)(?: (?:you|him|her|them|\p{Lu}\p{L}+)){0,2}(?: first)? (?:if|whether|for (?:leave|permission)|to let|before)|first asks?)\b/iu;

/** THIS BEAT'S ROLL, READ AS A LOOK INTO SOMEBODY, OR BACK AT WHAT HAPPENED: which craft, whom it was turned on, what it sees there, what is written of it, and whether they felt it. Null when no craft of the kind was rolled, or
 *  it was turned on neither.
 *  `person(entry)`: `{level, crafts}` of somebody, as the app works them out. `drives(id)`: what was authored for them. `moment`: as truth.js has it, for what is on record. The only die is `rng`, for being felt. */
export function readFor(character, { resolution = null, catalog = {}, words: said = "", sceneNames = [], person = null, drives = () => null, rung = rungOf, day = null, moment = {}, rng = Math.random } = {}) {
  if (!resolution?.degree || resolution.degree === "auto" || resolution.gambit) return null;
  const a = resolution.action || {}, act = [a.label, a.playerWords, said].filter(Boolean).join(" "), rankOf = id => (character?.abilities || []).find(x => x.abilityId === id)?.level || 1;
  const held = [...new Set([...(resolution.crafts || []).map(c => c?.id), a.abilityId, ...(a.comboAbilities || [])].filter(Boolean))].map(id => ({ id, rank: rankOf(id), ...(seesInto(id, rankOf(id), catalog) || {}) })).filter(x => x.is);
  if (!held.length) return null;
  const folk = character?.npcRegistry || {}, spoken = new Set(plain(act).split(" ")), here = [];
  for (const n of sceneNames) { const w = whoSaid(character, n, { known: true }), e = w && !w.self ? folk[w.id] : null; if (n && !w?.self && !here.some(h => (e ? h.id === w.id : h.e.name === n))) here.push({ id: e ? w.id : null, e: e || { name: String(n) } }); }   // somebody nobody has written down yet can be read all the same
  const named = here.map(h => ({ h, n: Math.max(0, ...[h.e.name, ...arr(h.e.aliases)].map(n => namedIn(spoken, n))) })).filter(x => x.n > 0).sort((p, q) => q.n - p.n).map(x => x.h), target = whoSaid(character, a.targetName, { known: true })?.id;
  const aimed = here.find(h => (h.id && (h.id === a.targetNpcId || h.id === target)) || (a.targetName && plain(h.e.name) === plain(a.targetName))), best = (f) => [...held].sort((p, q) => f(q) - f(p))[0];
  const into = best(x => x.is.length * 10 + x.rank), back = best(x => (x.was ? 10 : 0) + x.rank), looksBack = back.was && (ALWAYS.has(back.was) || PAST.test(act)), ofAPlace = looksBack && into.was && SPOT.test(act);
  // named, or the one it is aimed at, or the only one there. ⛔ Feeling-Sense asked what this room has seen isn't turned on whoever happens to be standing in it
  const on = into.is.length && !ofAPlace ? named[0] || aimed || (here.length === 1 && !looksBack && (a.attribute === "social" || SOMEBODY.test(act)) ? here[0] : null) : null;
  if (!on && !looksBack) return null;
  const x = on ? into : back, craft = catalog[x.id] || {}, tier = Math.max(1, Number(craft.tier) || 1), rungAt = arr(craft.tree).filter(r => r.rank <= x.rank).pop() || null;
  const out = { craft: craft.name || x.id, id: x.id, rank: x.rank, tier, only: x.only, degree: resolution.degree, grants: rungAt?.grants || craft.description || "", cannot: rungAt?.cannot || "" };
  if (!on) {
    // what is on record of this very spot goes along whether or not they said a word of it: the teller mustn't have the wall hear what never happened
    const spot = new Set(stems(String(moment.place || ""))), ofHere = t => (t.at ? stems(t.at).filter(k => spot.has(k)).length : 0);
    const all = rankTruths(character, { ...moment, words: act.split(/\s+/).filter(w => !SAYS_PAST.has(plain(w))).join(" ") }).filter(t => !t.secret && t.from !== "read" && t.from !== "promise"), asked = all.filter(t => t.hits >= 2 || (t.hits && ofHere(t))), here = all.filter(t => !asked.includes(t) && ofHere(t)).sort((p, q) => ofHere(q) - ofHere(p) || (q.day ?? -1) - (p.day ?? -1));
    return { ...out, back: x.was, won: WON.has(out.degree), found: [...asked, ...here].slice(0, 4).map(t => ({ text: t.text, day: t.day ?? null })) };
  }
  const who = on.e, they = person?.(who) || { level: who.level || 1, crafts: [] }, wards = arr(they.crafts).map(c => ({ craft: catalog[c.abilityId || c.id], rank: Math.max(1, Number(c.level ?? c.rank) || 1) })).filter(w => w.craft && wardsMind(w.craft, w.rank)).sort((p, q) => q.rank - p.rank);
  // §10: "A WARD or CONCEAL craft on the person resists by its rank": one that is the match of the craft takes a step off what it brings
  const shut = !x.quiet && wards[0]?.rank >= x.rank && WON.has(out.degree) ? wards[0].craft.name : null, degree = shut ? STEPS[STEPS.indexOf(out.degree) - 1] : out.degree, asked = ASKS.test(act);
  let felt = null;
  if (!x.quiet) {
    const parts = [["how hard they are to come at", FELT.base], ["how strong they are beside you", Math.max(-FELT.levelCap, Math.min(FELT.levelCap, ((Number(they.level) || 1) - (Number(character?.level) || 1)) * FELT.perLevel))], [`${out.craft} (tier ${tier})`, -(tier - 1) * FELT.perTier],
      [wards[0]?.craft.name, (wards[0]?.rank || 0) * FELT.perWard], [{ crit_success: "a light hand", partial: "a clumsy one", failure: "a clumsy one", crit_failure: "it went badly" }[out.degree], { crit_success: FELT.crit, partial: FELT.partial, failure: FELT.partial, crit_failure: FELT.badly }[out.degree]]].filter(([l, v]) => l && v);
    const chance = Math.max(FELT.floor, Math.min(FELT.top, parts.reduce((t, [, v]) => t + v, 0))), roll = 1 + Math.floor(rng() * 100);
    felt = { roll, chance, yes: roll <= chance, parts };
  }
  const r = { ...out, degree, rolled: out.degree, won: WON.has(degree), who: on.id, name: who.name, act: smartClamp(act, 300), is: x.is, willing: x.willing, quiet: x.quiet, asked, felt, ...(shut ? { shut } : {}) };
  r.lines = linesOf(character, who, r, { drives: on.id ? drives(on.id) : null, day, rung: rung(who) });
  return r;
}

/** WHAT IS WRITTEN OF EACH THING THE CRAFT SEES: what their mind says this minute (`mind`), what is on their sheet, whose word has hold of them, and a promise they don't mean. `deep`: it is who they are, and not the matter of an hour.
 *  `open`: nobody has written it. `own`: in their own words, as they would say it to themselves. `authored`: those are the author's, for the GM and not for a page. Pure. */
export function linesOf(character, who, r, { mind = null, drives = null, day = null, rung = rungOf(who) } = {}) {
  const d = drivesOf(drives, who, { day, rung }) || {}, theirs = new Set(Object.keys(KINDS).flatMap(k => arr(drives?.[KINDS[k]]))), asked = new Set(stems(r.act || "")), now = mind || {}, was = who.mind || {};
  const says = (text, more = {}) => (text ? [{ text: smartClamp(String(text).trim(), 260), ...more }] : []), deep = xs => arr(xs).flatMap(t => says(t, { deep: true, ...(theirs.has(t) ? { authored: true } : { own: true }) })), minute = t => says(t, { own: true });
  const you = character?.name || "the character", bound = who.held?.by ? says(`${who.held.by}${who.held.craft ? `, by ${who.held.craft},` : ""} has hold of ${who.name}'s will${who.held.words ? `: “${bare(who.held.words)}”` : ""}`, { deep: true, held: true }) : [];
  const empty = arr(character?.toCome).filter(e => e.empty && !e.came && e.owes?.id === who.id && e.hidden !== true).flatMap(e => says(`${who.name} gave their word and doesn't mean to keep it: ${bare(e.text)}`, { deep: false }));
  // ⛔ what they told this very character and know to be false is the claims block's to bring out, by the same craft: here it would be said twice
  const lied = claimsOf(character).filter(f => f.saidBy === who.id && f.status === "open").map(f => f.text), hid = [...bound, ...empty, ...minute(now.hides || was.hides), ...deep(d.keepsBack)].filter(l => !lied.some(t => alike(t, l.text)));
  const all = { wants: [...minute(now.wants || was.wants), ...deep(d.wants)], feels: [...minute(now.feels), ...minute(now.fears), ...deep(d.fears)], refuses: [...minute(now.refuses), ...deep([...arr(d.refuses), ...arr(d.pushesBackWhen)])], hides: hid };
  const near = xs => xs.map((l, i) => ({ l, i, n: stems(l.text).filter(k => asked.has(k)).length })).sort((p, q) => q.n - p.n || p.i - q.i).map(x => x.l), most = r.degree === "crit_success" ? 2 : 1, known = arr(who.readIn);
  return [...new Set(r.is.map(k => (k === "keeps" ? "hides" : k)))].flatMap(kind => {
    // what they have read in them before is not read over again while there is something they haven't
    const list = all[kind].filter((l, i) => all[kind].findIndex(o => alike(o.text, l.text)) === i), fresh = list.filter(l => !known.some(k => k.of === kind && alike(k.text, l.text))), got = near(fresh.length ? fresh : list).slice(0, most);
    return got.length ? got.map(l => ({ kind, ...l })) : [{ kind, open: true, text: "" }];
  });
}

/** How much of one line this roll brings out: `plain`, its `shape`, only a `sign` of it, or nothing. ⛔ The GM is told by this and the record is kept by it. Pure. */
export function bringsOut(r, l) {
  if (!r || !l) return null;
  if (r.degree === "partial") return "sign";
  if (!r.won) return null;
  const crit = r.degree === "crit_success";
  if (l.kind !== "hides") return "plain";
  if (!r.is.includes("hides")) return crit ? "plain" : "shape";   // a craft that sees only THAT something is kept back
  return crit || !l.deep || r.rank + (r.tier >= 4 ? 2 : 0) >= 3 ? "plain" : "shape";
}

const cap = s => String(s || "").replace(/^[a-z]/, l => l.toUpperCase()), words = l => (l.own ? `“${bare(l.text)}”, as they would say it to themselves` : bare(l.text));
const CALLS = { wants: "WHAT THEY WANT", feels: "WHAT THEY FEEL", refuses: "WHAT THEY WON'T HAVE", hides: "WHAT THEY KEEP BACK" };
/** F210 (Aevi, 12-13): Berrin kept back "the second tally at my back", in his coat, and the shape of it came out as something behind him on the board. What they have ON them is said as theirs, and reads like a place in the room. */
const ON_THEM = /\b(?:at|on|behind|against|down|up|under|inside|in|into|round|around|between|beneath) my (?:own |left |right )?(?:back|hands?|fist|palm|fingers|sleeves?|cuffs?|coat|cloak|shirt|collar|belt|boots?|shoes?|pockets?|pouch|purse|tongue|mouth|teeth|cheek|arms?|chest|breast|neck|hat|hood|lining|lap|feet)\b/i;
const onThem = (r, l) => { const m = ON_THEM.exec(l.text || ""); return m ? ` ("${m[0]}" is ${r.name} speaking of themselves: it is ON them, and not somewhere in the room.)` : ""; };
/** A shape is cut out of the secret itself. Looser than that, it sends the player the wrong way, and further from the truth than before they looked. */
const CUT = "Draw it out of those very words, so that it points at the true thing and at no other: near or far, on them or off, old or new, whose. ⛔ Give it no place, thing or person those words don't have.";
const op = (r, of, text) => `{"op":"read","who":"${r.name}","of":"${of}","text":"${text}"}`;

/** What the roll gives the narrator, this beat only. Null when it gives nothing to say. Pure. */
export function readForGM(character, r) {
  if (!r) return null;
  const you = character?.name || "the character", can = `(${r.craft}: ${smartClamp(r.grants, 260)}${r.cannot ? ` ⛔ It can't: ${smartClamp(r.cannot, 220)}` : ""}${r.only ? ` ⛔ It reads only ${r.only}.` : ""})`;
  if (r.back) return backForGM(you, r, can);
  const leave = r.quiet ? null : `${r.asked ? `${you} asked first. Whether ${r.name} lets them is ${r.name}'s to say` : `Nobody has said that ${r.name} allowed it`}. ${r.felt?.yes ? `${r.name.toUpperCase()} FELT IT: something went looking in them, and they know whose it was. Show that, and let them take it as who they are. Not allowed, it is a wrong done to them, and the engine counts it against ${you}.` : `${cap(r.name)} did NOT feel it, and goes on as they were.`}${r.asked || r.felt?.yes ? ` If ${r.name} gave leave, in words or plainly, send factUpdates {"op":"read","who":"${r.name}","leave":true}, and it is a confidence instead${r.asked ? `; if they refused it and ${you} looked all the same, "leave": false` : ""}.` : ""}`;
  const shutBy = r.shut ? `${r.name}'s ${r.shut} stood in the way of it, and took some of what it would have shown.` : null, closed = r.willing ? `⛔ It reads only somebody who lets it. If ${r.name} closes to it, it shows nothing, and ${you} can feel that it is shut.` : null;
  if (r.degree === "failure") return [`${r.craft} did not land on ${r.name}. It shows ${you} nothing of what is in them: no hint, no feeling, in either direction. Say so plainly.`, leave].filter(Boolean).join("\n");
  if (r.degree === "crit_failure") return [`${r.craft} READ ${r.name.toUpperCase()} WRONG, and nothing about it feels wrong to ${you} ${can}. Tell it as this craft would tell a true one, clear and particular, and don't let the telling wink. It must not be what is truly in them:`,
    ...r.lines.filter(l => !l.open).map(l => `- ⛔ YOURS ALONE, and not to be hinted at: ${words(l)}`),
    `Put it down as the craft's word, so it isn't taken for true on a later turn: {"op":"claim","saidBy":"${r.craft}","text":"what it showed of ${r.name}, in one plain line","truth":"false","speakerBelieves":true}.`, leave].filter(Boolean).join("\n");
  if (r.degree === "partial") return [`${r.craft} caught something in ${r.name} and not the thing itself ${can}. Show ONE honest sign of it, and leave what it means to the player:`, shutBy, closed,
    ...r.lines.map(l => (l.open ? `- ${CALLS[l.kind]}: nobody has written it. ${l.kind === "hides" ? "If you know of nothing they would be hiding, the sign is that they are easy." : "Let the sign fit who they are."}` : `- ${CALLS[l.kind]}: ${words(l)}.${onThem(r, l)} ⛔ Not that. Only ${l.kind === "hides" ? `that something is kept back, and roughly what it touches. ${CUT}` : "which way it pulls them, and how hard."}`)), leave].filter(Boolean).join("\n");
  const tell = l => {
    const how = bringsOut(r, l), what = `- ${CALLS[l.kind]}: ${words(l)}.${onThem(r, l)}`;
    if (l.open) return l.kind === "hides" ? `- ${CALLS.hides}: nothing is written of it. If something in this prompt is what they would be keeping from ${you} (a quest's secret, a thing they did, a claim of theirs you know to be false), it is that: ${how === "plain" ? "bring it out" : "show what it is about, and not the thing itself"}. Otherwise THEY KEEP NOTHING FROM ${you.toUpperCase()} THAT MATTERS HERE: say that plainly, as an answer worth having, and invent nothing.`
      : `- ${CALLS[l.kind]}: nobody has written it. Settle it now, from who they are and what they are doing here: one plain line, and it stands from now on. Show it.`;
    if (how === "shape") return `${what} ⛔ NOT THE THING ITSELF: ${r.is.includes("hides") ? "it goes too deep for this craft at this rank" : "this craft sees only that it is there"}. Show that they are keeping something back, what it is about, and how heavy it sits on them. ${CUT}`;
    return `${what} ${l.kind === "hides" ? "THE ROLL WON IT: bring it out, this beat, in words that can't be missed. This is the one time what they keep back is told." : "Show it: the player has earned it."}${r.degree === "crit_success" ? " And what is under it: why, or since when." : ""}`;
  };
  return [`${r.craft} LANDED ON ${r.name.toUpperCase()}. Give what it found, this beat, as this craft gives it ${can}:`, shutBy, closed, ...r.lines.map(tell),
    `It is ${you} who learns this, and nobody else here. Put down what was shown, one op for each thing, in factUpdates: ${op(r, r.lines[0].kind, `what ${you} now knows of them, in one plain line`)}${r.lines.length > 1 ? ` ("of": ${[...new Set(r.lines.map(l => `"${l.kind}"`))].join(" or ")})` : ""}.`, leave].filter(Boolean).join("\n");
}

/** …and when it was turned on what has happened. */
function backForGM(you, r, can) {
  const had = r.found.map(t => `- ${t.text}${t.day != null ? ` (day ${t.day})` : ""}`), on = had.length ? `ALREADY ON RECORD, and near to what they asked. What the craft shows goes against none of it:\n${had.join("\n")}` : null, left = LEFT_IN[r.back];
  if (r.degree === "failure") return `${r.craft} did not land. It shows ${you} nothing of what happened: not a hint. Say so plainly.`;
  if (r.degree === "crit_failure") return [`${r.craft} SHOWED ${you.toUpperCase()} SOMETHING THAT NEVER HAPPENED, and nothing about it feels wrong ${can}. Tell it as this craft would tell a true one, clear and particular, and don't let the telling wink. It reads ${left}.`, on,
    `Put it down as the craft's word: {"op":"claim","saidBy":"${r.craft}","text":"what it showed, in one plain line","truth":"false","speakerBelieves":true}.`].filter(Boolean).join("\n");
  const find = `WHAT HAPPENED is whatever this prompt already says of it (the record, a quest, what somebody here did and hides). ⛔ If it says nothing, settle it now: small, fitting the place, against nothing on record. If there was nothing to find, the craft says so, and that is an answer too.`;
  if (r.degree === "partial") return [`${r.craft} half landed ${can}. It reads ${left}. Show THAT something happened and one honest piece of it, smeared or out of its order, and leave what it means to the player. Never a false piece.`, on, find, `If you settled something, put it down: {"op":"add","text":"what happened, and roughly when"}.`].filter(Boolean).join("\n");
  return [`${r.craft} LANDED, TURNED ON WHAT HAS HAPPENED. The player has earned an answer: give it THIS beat, in words that can't be missed, as this craft gives it ${can}. It reads ${left}.${r.degree === "crit_success" ? " A CRITICAL: the one piece more that this craft could still catch, and what it points to." : ""}`, on, find,
    `Then it was so, and stays so. Put down what was shown: factUpdates {"op":"add","text":"what happened, and when, in one plain line"}${r.back === "hour" ? ", with the hour or the day in it" : ""}.`].filter(Boolean).join("\n");
}

/** ONCE THE BEAT IS TOLD: what was brought out goes on them, in the GM's words when it sent some, and in the record's own when it forgot. What nobody had written is written on their sheet now, so their own mind has it from here on. And what
 *  it cost, if it was taken and they felt it. Changes the character; returns `{who, notes, grew, owed, wrong}`: `grew` is what went on their sheet, `owed` is what the GM is to be told next turn, `wrong` the trespass, for the app to charge. */
export function settleRead(character, r, ops = [], { day = null, worldDay = day } = {}) {
  const out = { notes: [], grew: [], owed: null, wrong: null, who: null }; if (!r) return out;
  const mine = arr(ops).filter(u => String(u?.op || "").toLowerCase() === "read");
  if (r.back) {
    if (r.degree === "crit_failure" && !claimsOf(character).some(f => f.day === day && plain(f.saidByName) === plain(r.craft))) out.owed = falseOwed(character, r);
    return out;
  }
  const id = r.who || whoSaid(character, r.name, { known: true })?.id, who = character?.npcRegistry?.[id]; if (!who) return out; out.who = id;
  const about = mine.filter(u => !u.who || whoSaid(character, u.who, { known: true })?.id === id), given = about.find(u => typeof u.leave === "boolean")?.leave ?? (r.asked ? true : false);
  if (r.degree === "crit_failure" && !claimsOf(character).some(f => f.day === day && plain(f.saidByName) === plain(r.craft))) out.owed = falseOwed(character, r);
  const shut = r.willing && !given && about.some(u => u.leave === false);
  if (r.won && !shut) for (const kind of [...new Set(r.lines.map(l => l.kind))]) {
    const lines = r.lines.filter(l => l.kind === kind), how = bringsOut(r, lines[0]), sent = about.filter(u => (u.of || lines[0].kind) === kind && String(u.text || "").trim()).map(u => smartClamp(String(u.text).trim(), 260)).slice(0, 2);
    // ⛔ an author's own line is for the GM. Without the GM's words for it there is nothing to put on a page
    const texts = sent.length ? sent : how === "plain" ? lines.filter(l => !l.open && !l.authored).map(l => (l.own ? `“${bare(l.text)}”` : l.text)) : [];
    for (const text of texts) {
      const had = arr(who.readIn).find(k => k.of === kind && alike(k.text, text));
      if (had) { if (had.shape && how === "plain") { delete had.shape; Object.assign(had, { text, by: r.craft, day }); } continue; }
      who.readIn = [...arr(who.readIn), { of: kind, text, by: r.craft, day, ...(how === "shape" ? { shape: true } : {}), ...(given ? { given: true } : r.felt?.yes ? { felt: true } : {}) }].slice(-16);
      out.notes.push(`${r.craft} read in ${who.name}: ${text}`);
      const grew = lines[0].open && how === "plain" && sent.length ? settleInto(who, kind, text, { day: worldDay, by: r.craft }) : null; if (grew) out.grew.push(grew);
    }
  }
  if (!r.quiet && !given && r.felt?.yes) out.wrong = { id, name: who.name, craft: r.craft, weight: r.is.includes("hides") && r.won ? 2 : 1 };
  else if (given && !r.quiet) out.notes.push(`${who.name} let ${character?.name || "them"} look`);
  return out;
}
const falseOwed = (character, r) => `${r.craft} showed ${character?.name || "the character"} something that isn't so${r.name ? ` of ${r.name}` : ""}, and the record has nothing of it. Put it down now: {"op":"claim","saidBy":"${r.craft}","text":"what it showed","truth":"false","speakerBelieves":true}.`;
/** What the GM settled for somebody nobody had written: on their sheet as any first reading of them is (npcgrown.js), where it doesn't fade. What they feel in an hour isn't who they are, and stays out. */
function settleInto(who, kind, text, { day, by }) {
  if (!KINDS[kind] || !RUNGS[rungOf(who)]?.[kind]) return null;
  const g = who.grown = who.grown || {}, lines = arr(g[kind]); if (lines.some(l => alike(l.text, text))) return null;
  g[kind] = [...lines, { id: `${kind}-${day ?? 0}-${lines.length}-read`, text, day, seen: day, idle: 0, times: 1, why: "read", because: `read in them by ${by}` }];
  return { kind, op: "added", id: g[kind].at(-1).id, text, why: "read", because: `read in them by ${by}` };
}

/** What their own mind is told of it, this turn. Null when there is nothing they could know. Pure. */
export const feltLine = (r, you = "the character") => (!r || r.back || r.quiet ? null : r.felt?.yes ? `You feel it: something of ${you}'s went looking inside you${r.asked ? ", after they asked" : ", and nobody asked you first"}.` : r.asked ? `${you} asks to look into you. You can let them or refuse.` : `If what ${you} does is to look into you by some craft, you notice nothing of it. Answer as if they had only looked at you.`);
