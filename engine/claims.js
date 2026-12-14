// claims.js — CCODE-764 (po/SPEC_aevi_said_and_shown.md: Klee's P27; Erik 2026-12-12: "we need lies and mysteries!").
// WHAT SOMEBODY SAYS IS NOT WHAT IS SO. The ledger in facts.js held one kind of line and the GM was told every one of them
// is permanent truth, so "Dren Marr claims Vell left the leaf on his counter" was filed like a body on the floor and the
// next telling built on it. A line now says where it came from:
//   shown — the story put it in front of the character. Every line written before this reads as shown; no save changes.
//   said  — somebody claimed it. `truth` (GM-private) is decided when they say it and never moves to suit the plot.
//   held  — it isn't so, and a craft the engine rolled makes it work as if it were (`madeBy`, `heldBy`, `breaksIf`).
// A claim that falls apart is never deleted: who lied, and who was wrong, is the point of keeping it.
// Pure record-keeping: facts.js owns the ledger and routes ops here.

import { smartClamp } from "./namematch.js";
import { mechanicFor, intensitySays } from "./craftmechanics.js";

export const basisOf = f => (f?.basis === "said" || f?.basis === "held" ? f.basis : "shown");
export const isClaim = f => basisOf(f) === "said";
/** What the story has actually put in front of them, and is so TODAY. Anything that reads the ledger as EVIDENCE reads this. What was so once
 *  and has ended stays in the ledger with its days (`ended`), apart from these. */
export const shownFacts = character => (character?.establishedFacts || []).filter(f => basisOf(f) === "shown" && !f.ended);
export const claimsOf = character => (character?.establishedFacts || []).filter(isClaim);

const plain = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const slug = s => plain(s).replace(/ /g, "-").slice(0, 40);
const words = (s, min = 4) => new Set(plain(s).split(" ").filter(w => w.length >= min || /\d/.test(w)));
/** WHAT a line denies ("never returned", "didn't see"), so a claim that Vell left and never returned is not taken for one that she never left. */
const denied = s => [...plain(String(s || "").replace(/n['’]t\b/gi, " not ")).matchAll(/\b(?:not|never|no|nobody|nothing|neither|without)\b(?: (\p{L}+))?/gu)].map(m => m[1] || m[0]).sort().join(" ");

/** Everybody who can have said something to the character: the people they have met, and the other players they have sat down with (CCODE-777 took those out of the
 *  registry, and their word has to go on being theirs). */
const folk = character => ({ ...Object.fromEntries(Object.entries(character?.partyBonds || {}).filter(([, b]) => b?.name).map(([id, b]) => [id, { name: b.name, aliases: [...(b.aka || []), ...(b.was || []).map(w => w?.id)] }])), ...(character?.npcRegistry || {}) });
const nameOf = (character, id) => character?.npcRegistry?.[id]?.name || character?.partyBonds?.[id]?.name || null;

/** Who is speaking, by id, by any name they go by, or by one word of a name only one person has. The character answers to
 *  "you". Somebody the registry does not know keeps the words the GM used: a rumour has no face. Pure. */
export function whoSaid(character, said, { known = false } = {}) {
  const raw = String(said || "").trim(), want = plain(raw);
  if (!want) return null;
  if (["you", "the player", "player", "the character", "self", plain(character?.id)].includes(want) || want === plain(character?.name) || plain(character?.name).split(" ").includes(want)) return { id: "you", name: character?.name || "you", self: true };
  const reg = Object.entries(folk(character));
  const called = ([id, n]) => [id, n?.name, n?.trueName, ...(n?.aliases || []), ...(n?.formerIds || [])].map(plain).filter(Boolean);
  const hit = reg.find(([id]) => id === raw) || reg.find(e => called(e).includes(want));
  const part = hit ? [] : reg.filter(e => !want.includes(" ") && called(e).some(x => x.split(" ").includes(want)));
  const first = part.length > 1 ? part.filter(e => called(e).some(x => x.split(" ")[0] === want)) : part;   // CCODE-818: "Dray" is Dray Pell, and not Corv, who was once called Corv Dray
  const one = hit || (first.length === 1 ? first[0] : null);
  if (one) return { id: one[0], name: one[1]?.name || raw };
  return known ? null : { id: slug(raw), name: smartClamp(raw, 60) };
}

/** "Marr says", and "the people of Harrow say". */
export const says = who => (/^(?:all |the )*(?:people|folk)\b/i.test(who || "") ? "say" : "says");
/** Their name as it stands today: a stranger who said something may have given a name since. */
export const speakerName = (character, f) => (f?.saidBy === "you" ? character?.name || "you" : nameOf(character, f?.saidBy) || f?.saidByName || "Somebody");

/** "Dren Marr claims Vell left the leaf…" → the person and the claim. Only a person already met, only a plain verb of saying,
 *  and never an act done in words ("admits", "promises", "told her to go"). ⚠️ "Claims" and its like also take a THING ("claims
 *  the old mill", "maintained the ledgers"), so those need a sentence after them. Null when the line is not a claim. Pure. */
export function toldAs(text, character) {
  const m = /^\s*([^.!?;:]{2,90}?)\s+(says|said|alleges|alleged|claims|claimed|insists|insisted|maintains|maintained)\b(\s+that\b)?[,:]?\s+([\s\S]{12,})$/iu.exec(String(text || ""));
  if (!m || /^(?:nothing|goodbye|yes|no|so|little|farewell|thank|grace)\b/i.test(m[4])) return null;
  const first = (/^\p{L}+/u.exec(m[4]) || [""])[0];
  if (!m[3] && !/^(?:says|said|alleg)/i.test(m[2]) && !/^(?:he|she|they|it|there|nobody|someone|somebody|you|we|i)$/i.test(first) && !whoSaid(character, first, { known: true })) return null;
  const who = whoSaid(character, m[1].split(",")[0].replace(/^the\s+/i, ""), { known: true }) || whoSaid(character, m[1].split(",")[0], { known: true });
  if (!who || who.self) return null;
  // an aside ("Haskett, heard true under Verity, says …") is part of the record, so the line keeps all its words
  return { who, text: m[1].includes(",") ? String(text).trim() : m[4].trim().replace(/^\p{Ll}/u, c => c.toUpperCase()) };
}

/** Is this the same thing over again? Nearly all of the shorter one's words are in the other, and neither denies what the other
 *  says. `exactly`: the very same words, however ordered. ⛑ A witness who changes one word has changed their story, and that is a
 *  new claim. */
export function sameThing(a, b, { exactly = false } = {}) {
  if (plain(a) === plain(b)) return true;
  const x = words(a, exactly ? 3 : 4), y = words(b, exactly ? 3 : 4), small = x.size <= y.size ? x : y, big = small === x ? y : x, shared = [...small].filter(w => big.has(w)).length;
  return small.size >= 4 && denied(a) === denied(b) && (exactly ? shared === x.size && shared === y.size : shared / small.size > 0.8);
}

/** The line an op means: its id, or the one whose words it repeats. */
export function claimNamed(character, u, pool = claimsOf(character)) {
  const id = String(u?.id || "").trim().toLowerCase();
  const byId = id && pool.find(f => String(f.id).toLowerCase() === id);
  if (byId) return byId;
  const text = String(u?.text || "").trim();
  if (!text) return null;
  const told = toldAs(text, character)?.text || text;
  const exact = pool.find(f => sameThing(f.text, told));
  if (exact) return exact;
  const want = words(told), scored = pool.map(f => ({ f, n: [...want].filter(w => words(f.text).has(w)).length })).sort((p, q) => q.n - p.n);
  return want.size && scored[0]?.n / want.size >= 0.6 ? scored[0].f : null;
}
/** An `add` that says what somebody is only claiming, or what has already come apart. ⛔ The exact slip P27 is about, so it is caught rather
 *  than filed. ⛑ An open line first: a thing once seen through may have been said again since by somebody else. */
export const claimRepeated = (character, text) => { const same = (character?.establishedFacts || []).filter(f => basisOf(f) !== "shown" && sameThing(f.text, text)); return same.find(f => f.status === "open") || same[0] || null; };

const nextId = (character, kind = "claim") => `${kind}-${1 + Math.max(0, ...(character.establishedFacts || []).map(f => Number(new RegExp(`^${kind}-(\\d+)$`).exec(f?.id)?.[1]) || 0))}`;
const truthIn = v => (v === true || /^(?:true|yes)$/i.test(v) ? "true" : v === false || /^(?:false|no)$/i.test(v) ? "false" : /^(?:open|unknown|uncertain|rumou?r)$/i.test(String(v ?? "")) ? "open" : null);
const yesNo = v => (truthIn(v) === "true" ? true : truthIn(v) === "false" ? false : undefined);
const onDay = ctx => (ctx?.day ?? null);

/** Somebody said it. Said again, it fills in what was left out and moves nothing that was decided. */
export function makeClaim(character, u, ctx = {}) {
  const told = toldAs(u.text, character), text = smartClamp(String(told?.text || u.text || "").trim(), 300);
  const who = whoSaid(character, u.saidBy) || told?.who || whoSaid(character, u.by) || { id: null, name: "Somebody" };
  const truth = truthIn(u.truth), believes = yesNo(u.speakerBelieves);
  if (who.self) return truth === "false" ? holdLie(character, { ...u, text }, ctx) : { refused: `what the character says is recorded only when it ISN'T so: send "truth": false with it, and "heldBy", who was told.` };
  const had = claimsOf(character).find(f => u.id && f.id === String(u.id).trim().toLowerCase()) || claimsOf(character).find(f => f.saidBy === who.id && sameThing(f.text, text, { exactly: true }));
  if (had) {
    if (truth && had.truth && had.truth !== truth) return { refused: `${had.id}: you decided when it was said that this is ${had.truth === "open" ? "not known to anybody" : had.truth}. That stands.` };
    if (truth) had.truth = truth;
    if (believes !== undefined && had.speakerBelieves === undefined) had.speakerBelieves = believes;
    return { note: `${speakerName(character, had)} said that already` };
  }
  if (!text) return { refused: "a claim needs its words" };
  const known = shownFacts(character).find(f => (ctx.ask ? sameThing(f.text, u.text) || sameThing(f.text, text) : plain(f.text) === plain(text)));
  if (known && !ctx.ask) return { note: "already shown to be so" };
  const claim = { id: nextId(character), text, day: onDay(ctx), subjectId: u.subjectId ? String(u.subjectId).slice(0, 40) : null, basis: "said", saidBy: who.id, saidByName: who.name, status: "open" };
  if (truth) claim.truth = truth;
  if (believes !== undefined) claim.speakerBelieves = believes;
  if (ctx.placeName || u.at) claim.at = smartClamp(String(u.at || ctx.placeName).trim(), 80);
  // a player who asks for a fact to be put right as somebody's word (Ask GM) has the old line changed, not doubled
  if (known) { for (const k of Object.keys(known)) delete known[k]; Object.assign(known, claim); } else character.establishedFacts.push(claim);
  return { note: `${who.name} says: ${text}`, claim };
}

/* ── somebody's word, folded inside a fact (CCODE-770, Aevi's F108) ── */

/** The first live use, 2026-12-12: Verity broke Corvin's story, and the GM filed only the truth that replaced it ("…His earlier claim that it was
 *  never opened was false"), and before that a clue with his word inside ("…though he has said twice it was never opened"). So the lie itself was
 *  never on record, and nor was the next thing he said ("he says he did not open it himself"). Those shapes are read here: whose word, what they
 *  said, whether the line itself calls it false, and the line without it. ⛔ Only these three shapes, only a person already met, and never the character's own word. Null for a plain fact. Pure. */
const NAME = "\\p{Lu}[\\p{L}’'-]+(?: \\p{Lu}[\\p{L}’'-]+){0,3}";
const CALLED_FALSE = new RegExp(`(?:^|[.;,] *| and )(?<who>[Hh]is|[Hh]er|[Tt]heir|${NAME}[’']s?) (?:(?:earlier|first|own|old|repeated|original|sworn) )*(?:claim|word|story|statement|account|insistence) that (?<what>[^.;]{8,180}?) (?:was|is|were) (?:an? |flatly )?(?<verdict>false|untrue|lie|not so|not true|wrong|mistaken|mistake)\\b\\.?`, "u");
const GOES_AGAINST = new RegExp(`[,;] *(?:even though|though|although|but|while|yet) (?<who>he|she|they|${NAME}) (?:(?:has|had|have|still) )?(?:said|says|claimed|claims|sworn|swore|swears|insisted|insists|maintained|maintains)(?: (?:once|twice|three times|again|before|all along|repeatedly|more than once))?(?: that)? (?<what>[^.;]{8,180})(?:\\.|(?=;)|$)`, "u");
const SAYS_NOW = new RegExp(`[;.] +(?<who>[Hh]e|[Ss]he|[Tt]hey|${NAME}) (?:(?:still|now|also|only) )?(?:says|said|claims|claimed|insists|insisted|swears|swore|maintains|maintained)(?: that)? (?<what>[^.;]{8,180})(?:\\.|(?=;)|$)`, "u");
const THEY = { he: "he", his: "he", she: "she", her: "she", they: "they", their: "they" };
export function wordsWithin(u, character) {
  const found = []; let rest = String(u?.text || "").trim();
  const to = String(u?.to || "").trim(), thing = to && !whoSaid(character, to, { known: true }) ? to : null, reg = character?.npcRegistry || {};
  for (const shape of [CALLED_FALSE, GOES_AGAINST, SAYS_NOW]) {
    const m = shape.exec(rest);
    if (!m || /^(?:nothing|goodbye|yes|no|so|little|farewell|thank|grace)\b/i.test(m.groups.what) || m.groups.what.split(" ").length < 3) continue;
    const left = (rest.slice(0, m.index) + ". " + rest.slice(m.index + m[0].length)).replace(/\s*[.;](?:\s*[.;])+/g, ".").replace(/\s+/g, " ").trim(), as = THEY[m.groups.who.toLowerCase()];
    let who = as ? null : whoSaid(character, m.groups.who.replace(/[’']s?$/, ""), { known: true });
    if (as) {   // "he": the one this line is about, or the one it names, if that is plainly one person
      const spoken = new Set(plain(left).split(" ")), about = whoSaid(character, u.subjectId, { known: true });
      const all = [...new Set([about && !about.self ? about.id : null, ...Object.keys(reg).filter(i => namedIn(spoken, reg[i]))].filter(Boolean))];
      const fits = all.filter(i => !reg[i]?.pronouns || as === "they" || plain(reg[i].pronouns).split(" ").includes(as));
      who = fits.length === 1 ? { id: fits[0], name: reg[fits[0]].name || fits[0] } : null;
    }
    if (!who || who.self) continue;
    const what = thing ? (/^(?:it|this|that|they)\b/i.test(m.groups.what) ? m.groups.what.replace(/^\w+/, thing) : m.groups.what.replace(/\bit\b/, thing)) : m.groups.what;
    const lied = m.groups.verdict === "lie" || /\b(?:admit|confess|lied\b|lying\b)/i.test(left);
    found.push({ who, text: `${cap(what).replace(/[\s,]+$/, "")}.`, ...(m.groups.verdict ? { truth: "false", ...(lied ? { speakerBelieves: false } : {}) } : {}) });
    rest = left;
  }
  return found.length ? { found, rest } : null;
}
/** Put that word on record beside the fact. The line called it false: seen through, if a craft that sees through people was won on that person
 *  this beat, and shown false if not. Otherwise it stays open, and what goes against it is a clue. */
export function fileWordWithin(character, w, rest, ctx = {}) {
  const had = claimsOf(character).find(f => f.saidBy === w.who.id && sameThing(f.text, w.text));
  if (had && (had.status !== "open" || !w.truth)) return null;
  const made = had ? { claim: had } : makeClaim(character, { text: w.text, saidBy: w.who.id, truth: w.truth, speakerBelieves: w.speakerBelieves }, ctx), f = made.claim;
  if (!f || !w.truth) return made;
  const r = ctx.reading, on = r?.won && r.live && (!r.people.length || r.people.includes(w.who.name)), how = smartClamp(rest, 200);
  const seen = on && f.truth !== "true" ? exposeClaim(character, { id: f.id, how, truth: "false", speakerBelieves: w.speakerBelieves }, { ...ctx, made: [f.id] }) : null;
  return seen && !seen.refused ? seen : refuteClaim(character, { id: f.id, how }, ctx);
}

/** A beat showed it was so. ⛔ Not if the GM decided it was a lie: evidence that LOOKS right is another lie, not the truth. */
export function confirmClaim(character, u, ctx = {}) {
  const f = claimNamed(character, u);
  if (!f) return null;
  if (f.truth === "false") return { refused: `${f.id} can't be confirmed: you decided when ${speakerName(character, f)} said it that it isn't so. If something done since has MADE it so, send "change" with that id and "how". If the scene only makes it look true, somebody or something is misleading them.` };
  Object.assign(f, { basis: "shown", status: "confirmed", truth: "true", settledDay: onDay(ctx), ...(f.changed && !f.changed.so ? { ended: { day: f.changed.day, how: f.changed.how, now: !!f.changed.now } } : {}) });
  if (u.how) f.how = smartClamp(String(u.how).trim(), 200);
  return { note: `shown to be so: ${f.text}`, claim: f };
}

/** A beat showed it was not so. A line from before claims were kept ("Marr claims…", filed as true) is put right the same way. */
export function refuteClaim(character, u, ctx = {}) {
  let f = claimNamed(character, u);
  if (!f) {
    const old = claimNamed(character, u, shownFacts(character)), told = old && toldAs(old.text, character);
    if (!told) return old ? { refused: `that was shown, not claimed ("${smartClamp(old.text, 80)}"). If it has stopped being so, send "change" with its words and "how".` } : null;
    Object.assign(old, { id: nextId(character), basis: "said", text: told.text, saidBy: told.who.id, saidByName: told.who.name });
    f = old;
  }
  if (f.truth === "true") return { refused: `${f.id} can't be refuted: you decided when ${speakerName(character, f)} said it that it was so. If it has stopped being so since, send "change" with that id and "how".` };
  Object.assign(f, { status: "refuted", truth: "false", settledDay: onDay(ctx) });
  if (u.how) f.how = smartClamp(String(u.how).trim(), 200);
  return { note: `it wasn't so: ${f.text}`, claim: f };
}

/* ── what was so, and isn't now; what wasn't, and is ── */

/** ✅ ERIK 2026-12-12: "true claims need to be timestamped as well... truth and fictions can change through time and action."
 *  So every line says WHEN. A fact is so from its `day`, and until `ended.day` if something ended it; what took its place is a fact of its
 *  own with its own day, and remembers what it replaced (`was`). A claim's `truth` is about the day it was SAID and never moves, so who lied
 *  on day 3 still lied on day 3; `changed` says what the world did after. And a lie the character goes on to MAKE true is true from then on.
 *  ⛔ Belief does none of this. Somebody did something, or time did, and `how` says what. `fact`: the shown line the op's words mean, if any. */
export function changeThing(character, u, ctx = {}, fact = null) {
  const word = claimNamed(character, u, (character.establishedFacts || []).filter(f => basisOf(f) !== "shown")), byId = u.id && word?.id === String(u.id).trim().toLowerCase();
  const f = word && (byId || !fact || (sameThing(word.text, u.text) && !sameThing(fact.text, u.text))) ? word : fact;
  const day = onDay(ctx), how = u.how ? smartClamp(String(u.how).trim(), 200) : null, now = u.now ? smartClamp(String(u.now).trim(), 300) : null;
  if (!f && !(how && now)) return { refused: `"change" did not say which thing${u.text ? `: nothing on record reads "${smartClamp(String(u.text), 80)}"` : ""}. Give the old fact's own words, or "now" and "how" for what is so from today.` };
  if (!how) return { refused: `"${smartClamp(f.text, 80)}" hasn't changed: "change" needs "how", what somebody did or what time did. Being believed, or no longer convenient, changes nothing.` };
  const begin = (text, was) => {   // what is so from today
    if (shownFacts(character).some(x => plain(x.text) === plain(text))) return;
    character.establishedFacts.push({ id: `f${character.establishedFacts.length + 1}`, text, day, subjectId: f?.subjectId || (u.subjectId ? String(u.subjectId).slice(0, 40) : null), how, ...(was ? { was } : {}), ...(f?.pinned ? { pinned: true } : {}), ...(u.at || ctx.placeName ? { at: smartClamp(String(u.at || ctx.placeName).trim(), 80) } : {}) });
  };
  if (!f) { begin(now); return { note: `so from today: ${now}` }; }   // nobody had written down what was so before: the new truth is still the truth
  if (basisOf(f) === "shown") {
    f.ended = { day, how, ...(now ? { now: true } : {}) };
    if (now) begin(now, { text: f.text, day: f.day ?? null });
    return { note: `changed: ${f.text} → ${now || "no longer so"}` };
  }
  if (f.changed) return { refused: `${f.id} has changed already, on day ${f.changed.day}. What is so since then is in ESTABLISHED FACTS: change that line.` };
  // a thing that was false can only have become so; one that was true can only have stopped. Not decided: it became so if that is what "now" says
  const so = f.truth === "false" || (f.truth !== "true" && (!now || sameThing(now, f.text)));
  f.changed = { day, so, how, ...(now ? { now } : {}) };
  if (so || now) begin(now || f.text, so ? { lie: f.id } : { text: f.text, day: f.day ?? null });
  if (so && (basisOf(f) === "held" || f.saidBy === "you")) { Object.assign(f, { status: "true_now", settledDay: day }); delete f.until; }
  return { note: so ? `it has become so: ${now || f.text}` : `it was so, and isn't now: ${f.text}` };
}
/** The day a claim's truth is about, said out loud once the world has moved since. */
const since = f => (f.changed ? ` That is as of day ${f.day ?? "?"}, when it was said. On day ${f.changed.day ?? "?"} it changed (${f.changed.how.replace(/[.\s]+$/, "")}): since then ${f.changed.now ? `what is so is "${f.changed.now.replace(/[.\s]+$/, "")}"` : f.changed.so ? "it IS so" : "it ISN'T so"}.` : "");

/* ── seeing through (the spec's §4 and session 2) ── */

/** What each craft's OWN SHEET promises about something a person has said, from the rank that promises it. ⛔ By name, and not by the
 *  `reveal` function: 58 crafts have that, and Known In The Dark finds bodies while Mind Meld says "not what they are hiding".
 *   claim  — whether it is so, and whether they believe it
 *   thing  — whether it is so, of a thing in front of them; nothing about the speaker
 *   person — whether they believe their own words, or made them up; not what is so instead
 *   hint   — the same, and never proof: Prism Sight's "lie-reading is a hint, not proof"
 *   stand  — a true claim can't be denied any more; a false one fails in public */
const READS = {
  verity: { 1: "claim" }, whole_truth: { 1: "claim" }, the_unsurvivable_fact: { 1: "claim" }, revealing_burn: { 1: "claim" }, braid_numenwork_storykeeper: { 1: "claim" },   // the last is the True Word
  the_plain_seeing: { 1: "thing", 2: "claim" }, thingcraft: { 1: "thing" }, keen_appraisal: { 1: "thing" }, true_account: { 1: "thing" },
  weighed_word: { 1: "person" }, read_the_room: { 1: "person" }, appetite_sense: { 1: "person" }, mind_read_folk: { 1: "person" }, shared_grief: { 1: "person" }, the_true_feeling: { 1: "person" },
  see_the_made_thing: { 1: "person" }, falsecraft: { 1: "person" }, radiance: { 2: "person" },
  prism_sight: { 1: "thing", 2: "hint" }, lightsense: { 2: "hint" }, body_read: { 2: "hint" },
  standing_word: { 1: "stand" }, established_fact: { 1: "stand" },
};
const REACH = ["hint", "thing", "person", "stand", "claim"];   // weakest first

/** Everything this craft can tell of a claim at this rank, strongest first. A braid reads as far as the crafts it was braided from. Pure. */
export function craftReads(id, rank = 9) {
  const from = READS[id] ? [id] : /^braid_/.test(id || "") ? Object.keys(READS).filter(k => `${id}_`.includes(`_${k}_`)) : [];
  return [...new Set(from.flatMap(k => Object.entries(READS[k]).filter(([r]) => Number(r) <= rank).map(([, x]) => x)))].sort((a, b) => REACH.indexOf(b) - REACH.indexOf(a));
}

const WON = new Set(["success", "crit_success"]);
/** Falsecraft both builds a lie and spots one ("you know the joinery"). It reads a claim only when that is what they set out to do. */
const SPOTTING = /\b(?:spot|seams?|joinery|unpick|unbuild|see(?:ing)? through|(?:is|are|was|were|who|be|['’]s|['’]re) lying|tell (?:if|whether))\b/i;
/** Is this person named in these words? By a name of theirs; a stranger ("the grey courier") only by the whole description. */
const namedIn = (spoken, n) => [n?.name, ...(n?.aliases || [])].some(x => {
  const all = String(x || "").match(/[\p{L}\p{N}]+/gu) || [], proper = all.filter(w => /^\p{Lu}/u.test(w) && w.length > 2 && !/^(?:the|and)$/i.test(w)), rest = all.filter(w => !/^(?:the|a|an|of)$/i.test(w));
  return proper.length ? proper.some(w => spoken.has(w.toLowerCase())) : rest.length > 0 && rest.every(w => spoken.has(w.toLowerCase()));
});

/** This beat's roll, read as a test of what people have said: which craft, which claims it was turned on, and how far it reaches into each.
 *  Null when no craft of that kind was rolled, or it was turned on nobody and nothing anyone has claimed. Pure. */
export function readingFor(character, { resolution = null, catalog = {}, sceneNames = [], words: said = "" } = {}) {
  if (!resolution?.degree || resolution.degree === "auto" || resolution.gambit) return null;
  const a = resolution.action || {}, act = [a.label, a.playerWords, said].filter(Boolean).join(" "), spoken = new Set(plain(act).split(" "));
  const rankOf = id => (character?.abilities || []).find(x => x.abilityId === id)?.level || 1;
  const best = [...new Set([...(resolution.crafts || []).map(c => c?.id), a.abilityId, ...(a.comboAbilities || [])].filter(Boolean))]
    .map(id => ({ id, reaches: id === "falsecraft" && !SPOTTING.test(act) ? [] : craftReads(id, rankOf(id)) })).filter(x => x.reaches.length).sort((p, q) => REACH.indexOf(q.reaches[0]) - REACH.indexOf(p.reaches[0]))[0];
  if (!best) return null;
  const { id, reaches } = best, craft = catalog[id] || {}, social = a.attribute === "social", folk = character?.npcRegistry || {};
  const here = new Set(sceneNames.map(n => whoSaid(character, n, { known: true })?.id).filter(Boolean)), named = new Set(Object.keys(folk).filter(i => namedIn(spoken, folk[i])));
  const nameWords = new Set(Object.values(folk).flatMap(n => [...words(n?.name, 3)])), about = f => [...words(f.text)].filter(w => spoken.has(w) && !nameWords.has(w)).length;
  // Turned on a PERSON who is there (named, or the one they are talking to), or on the CLAIM (its own words). ⛔ Prism Sight on a lock tells
  // nobody that the clerk is lying; and a craft can find what an absent man said false, but it can't see whether he believed it.
  const into = (f, n) => {
    const there = here.size ? here.has(f.saidBy) : named.has(f.saidBy), faced = there && (named.size ? named.has(f.saidBy) : social || n >= 2);
    for (const r of reaches) {
      if (r === "claim" && (faced || n >= 3)) return there ? "claim" : "thing";
      if ((r === "stand" || r === "thing") && n >= 2) return r;
      if ((r === "person" || r === "hint") && faced) return r === "hint" && resolution.degree === "crit_success" ? "person" : r;
    }
    return null;
  };
  const pool = claimsOf(character).filter(f => f.status === "open" && f.saidBy !== "you").map((f, i) => ({ f, i, n: about(f) })).map(x => ({ ...x, reach: into(x.f, x.n) })).filter(x => x.reach)
    .sort((p, q) => q.n - p.n || q.i - p.i).slice(0, reaches[0] === "stand" ? 1 : 3);
  const live = reaches.find(r => r === "claim" || r === "person") || null, people = live ? [...named].filter(i => here.has(i)) : [];   // what it makes of an answer given while it runs
  if (!pool.length && !(live && (people.length || (here.size && social)))) return null;
  const rung = (craft.tree || []).filter(r => r && r.rank <= rankOf(id)).pop() || null;
  return { craft: craft.name || id, degree: resolution.degree, won: WON.has(resolution.degree), live, ids: pool.map(p => p.f.id), reach: Object.fromEntries(pool.map(p => [p.f.id, p.reach])), people: people.map(i => folk[i].name),
    // one claim, or plainly the one they asked about: then the record can be put right even if the telling forgets to say so
    sure: pool.length === 1 || (pool.length > 1 && pool[0].n > pool[1].n && pool[0].n >= 2), grants: rung?.grants || craft.description || "", cannot: rung?.cannot || "" };
}

/** What the roll gives the narrator, this beat only. Null when it gives nothing to say. Pure. */
export function readingForGM(character, r) {
  if (!r) return null;
  const list = r.ids.map(id => claimsOf(character).find(f => f.id === id)).filter(Boolean), name = f => speakerName(character, f), said = f => `- [${f.id}] ${name(f)} ${says(name(f))}: ${f.text}`;
  if (!r.won) {
    if (!list.length) return null;
    return r.degree === "partial" ? `${r.craft} caught something and not the answer. Show ONE honest detail about this that sits oddly, or sits well, and leave what it means to the player. Never a false sign. It stays open:\n${list.map(said).join("\n")}`
      : `${r.craft} did not land. It tells the character nothing about what ${[...new Set(list.map(name))].join(" or ")} said: no hint, in either direction.`;
  }
  const verdict = f => {
    const who = name(f), lies = f.speakerBelieves === false, sure = f.speakerBelieves === true, honest = sure || (!lies && f.truth === "true"), reach = r.reach[f.id];
    const undecided = `you haven't decided. Decide now, show which, and put "truth" and "speakerBelieves" on the op.`;
    if (reach === "stand") return f.truth === "false" ? `IT ISN'T SO. Said as true, it fails in front of everyone who heard it. If the character said the opposite, that stands, and nobody who heard it can deny it. Send "refute" with this id.`
      : f.truth === "true" ? `IT IS SO, and nobody who heard it can deny it now. If the character said the opposite, that fails in front of everyone. Send "confirm" with this id.` : f.truth === "open" ? `nobody here can know, so it won't stand, either way.` : undecided;
    if (reach === "hint") return lies ? `a flicker that could be a lie. Show the sign and say it isn't proof. Send no op for it.` : honest ? `no sign of a lie, and that isn't proof either. Send no op for it.` : `decide now whether ${who} believes it, and show one small sign that fits. Send no op for it.`;
    if (reach === "person") return lies ? `${who} DOESN'T BELIEVE THEIR OWN WORDS. Show that much. What is so instead, this craft can't say.` : honest ? `${who} BELIEVES IT. Whether it's so, this craft can't say.` : `decide now whether ${who} believes it ("speakerBelieves" on the op), and show that. Whether it's so, this craft can't say.`;
    if (!f.truth) return undecided;
    if (f.shared && f.truth === "false") return `IT ISN'T SO, AND IT WAS MADE: somebody's craft holds it up, and ${who} believe it honestly. The character can tell that much, and not whose work it is. Said where they can hear it, it comes apart for everybody. Send "refute" with this id and "how".`;
    if (reach === "thing") return f.truth === "true" ? `IT IS SO, and the craft finds it so.` : f.truth === "false" ? `IT ISN'T SO, and the craft finds that. It says nothing of whether ${who} knew.` : `nothing here can settle it.`;
    if (f.truth === "true") return `IT IS SO${lies ? `, though ${who} meant it as a lie` : ""}. The craft finds it true.`;
    if (f.truth === "open") return `nobody here can know. The craft finds ${lies ? `that ${who} is making it up` : `that ${who} isn't making it up`}, and no more than that.`;
    return lies ? `A LIE. It isn't so, and ${who} knows it.` : sure ? `IT ISN'T SO, AND ${who.toUpperCase()} BELIEVES IT: a mistake, not a lie. Show both halves.` : `IT ISN'T SO. Say on the op whether ${who} knows that ("speakerBelieves").`;
  };
  const can = `(${r.craft}: ${smartClamp(r.grants, 220)}${r.cannot ? ` ⛔ It can't: ${smartClamp(r.cannot, 200)}` : ""})`;
  const seen = !!r.live || list.some(f => ["thing", "person", "claim"].includes(r.reach[f.id]));
  return [`${r.craft} LANDED${r.people.length ? ` on ${r.people.join(" and ")}` : ""}. The player has earned an answer: give it THIS beat, in words that can't be missed, as this craft gives it ${can}`,
    ...list.map(f => `${said(f)}\n  → ${verdict(f)}${["claim", "thing", "stand"].includes(r.reach[f.id]) ? since(f) : ""}`),
    ...(seen ? [`Send factUpdates "expose" with the id of each claim it answered, and "how": what gave it away.${r.live ? ` Anything they claim DURING this beat is read as they say it: send "claim" with its truth, then "expose" with its "text", in the same list.` : ""}`] : []),
    ...(r.live ? [`⛔ PUT THE LIE ON RECORD. If the telling shows that something they said, now or on an earlier day, isn't so, the truth alone is not enough: the record needs what they SAID. Send both, in this order, before any "add" for what is so instead: {"op":"claim","saidBy":"${r.people.length === 1 ? r.people[0] : "who said it"}","text":"what they said, in plain words","truth":false,"speakerBelieves":false}, {"op":"expose","text":"the same words","how":"what gave it away"}.`,
      `Somebody caught in a lie knows they were seen, and it shows in what they do next. Somebody honestly wrong has just learned something.`] : []),
    ...(r.degree === "crit_success" ? [`A CRITICAL: show the reason under it as well. Why they say it, or who gave it to them.`] : [])].join("\n");
}

/** Put down what the craft showed. A claim found true is shown; a lie is seen through; one only half read stays open, with what was learned. */
function settleByCraft(character, f, r, reach, u, ctx) {
  const how = u?.how ? smartClamp(String(u.how).trim(), 200) : null, who = speakerName(character, f), day = onDay(ctx), end = (status, why, note) => { Object.assign(f, { status, settledDay: day }, why ? { how: why } : {}); return { note, claim: f }; };
  if (reach === "claim" || reach === "person") f.readBy = { craft: r.craft, day, ...(reach === "person" ? { person: true } : {}) };
  if (reach !== "person" && f.truth === "true") { f.basis = "shown"; if (f.changed && !f.changed.so) f.ended = { day: f.changed.day, how: f.changed.how, now: !!f.changed.now }; return end("confirmed", how || (reach === "stand" ? `${r.craft} made it stand` : `${r.craft} found it true`), `${r.craft} found it true: ${f.text}`); }
  if ((reach === "stand" || reach === "thing") && f.truth === "false") return end("refuted", how || (reach === "stand" ? `${r.craft} would not hold it` : `${r.craft} found it false`), `${r.craft} found it false: ${f.text}`);
  if (reach === "person" || f.truth === "open" ? f.speakerBelieves !== false : f.truth !== "false") { f.read = "believes"; return { note: `${r.craft}: ${who} isn't making it up`, claim: f }; }
  if (f.truth === "open") f.readBy.person = true;   // made up, and nobody can know whether it is so by chance
  return end("exposed", how, `${r.craft} saw through it: ${f.text}`);
}

/** ⛔ THE GATE. A lie is seen through only when a craft that sees through them was rolled and won on this beat. `ctx.reading` is that
 *  roll; `ctx.made` the claims made while it was running. Without one, what evidence shows is a refute. */
export function exposeClaim(character, u, ctx = {}) {
  const r = ctx.reading; let f = claimNamed(character, u);
  if (!f && r?.won && r.live && u.text) {   // never filed: the one who said it has to be named, or these may be the words of the truth and not of the lie
    if (!u.saidBy) return { refused: `"expose" found no claim like "${smartClamp(String(u.text), 80)}". What they SAID goes first: "claim" with "saidBy", "truth" and "speakerBelieves", then "expose" with the same words.` };
    const filed = makeClaim(character, { ...u, id: undefined, truth: u.truth ?? (r.live === "claim" ? false : undefined), speakerBelieves: u.speakerBelieves ?? false }, ctx);
    if (!filed.claim) return filed;
    f = filed.claim; ctx = { ...ctx, made: [...(ctx.made || []), f.id] };
  }
  if (!f) return null;
  if (!r?.won) return { refused: `${f.id} can't be exposed: no craft that sees through people was used and won this beat. What a beat shows is "refute" or "confirm".` };
  const reach = r.reach[f.id] || ((ctx.made || []).includes(f.id) ? r.live : null);
  if (f.status !== "open") return null;
  if (!reach) return { refused: `${f.id} can't be exposed: ${r.craft} wasn't turned on it.` };
  if (reach === "hint") return { refused: `${f.id} can't be exposed: what ${r.craft} gives is a hint, not proof.` };
  const truth = truthIn(u.truth), believes = yesNo(u.speakerBelieves);
  if (!f.truth && truth) f.truth = truth;
  if (f.speakerBelieves === undefined && believes !== undefined) f.speakerBelieves = believes;
  if (reach === "person" ? f.speakerBelieves === undefined && f.truth !== "true" : !f.truth) return { refused: `${f.id} was read, and you never said ${reach === "person" ? "whether they believe it" : "whether it is so"}. Send "claim" with its id, "truth" and "speakerBelieves".` };
  return settleByCraft(character, f, r, reach, u, ctx);
}

/** The roll was won and the narrator was told what it showed, but no op came back for it. Where it can only mean one claim, the record is put right. */
export function settleReading(character, r, ctx = {}) {
  const f = r?.won && r.sure ? claimsOf(character).find(x => x.id === r.ids[0] && x.status === "open") : null, reach = f && r.reach[f.id];
  if (!f || reach === "hint" || (reach === "person" ? f.speakerBelieves === undefined && f.truth !== "true" : !f.truth) || ((reach === "stand" || reach === "thing") && f.truth === "open")) return null;
  return settleByCraft(character, f, r, reach, null, ctx);
}

/* ── making a lie hold (the spec's §4 and session 3) ── */

/** What each falsehood craft does with a thing, off its own sheet.
 *   held   — something that ISN'T so works, or is believed, as if it were (Falsecraft, Wrong Reality, Made Truth, Necessary Fiction)
 *   kept   — it makes nothing; it keeps going what is already held (Maintained Veil: "without a working to hold, it does nothing")
 *   hidden — a TRUE thing nobody can find, not even by a knowing search (Harbor) */
const MAKES = { useful_lie: "held", made_truth: "held", falsecraft: "held", wrong_reality: "held", maintained_veil: "kept", harbor: "hidden" };
const madeFrom = id => (MAKES[id] ? id : /^braid_/.test(id || "") ? Object.keys(MAKES).find(k => `${id}_`.includes(`_${k}_`)) : null) || null;

/** ✅ ERIK 2026-12-12 16:48: "the skills reach should be read or inferred from the power of the skill and its rank up descriptions." So there
 *  is no table of crafts here. REACH is the craft's own `scope` as the engine already resolves it at this rank (Falsecraft 2, and 4 at
 *  rank 3, "a deception a whole people believes"; Made Truth 3; Necessary Fiction 4). */
export const REACHES = ["", "one person", "those who were there", "a place", "a people", "the world"];
export const LASTS = ["", "this scene", "a day", "some days", "until it's broken"];
/** The craft saying that it holds with nobody minding it. */
const UNWATCHED = /unwatched|whether or not|until broken|until the cost lands|as long as it (?:needs|goes unexamined)|set and gone/i;

/** How far, and how long, a lie made with this craft can hold: at this rank, as hard as they pushed. `duration` is read as hours on their
 *  own clock (in a fight it is rounds, which this is not). A craft held back makes "a small untruth", so it reaches one step less. Pure. */
export function lieEnvelope(craft, { rank = 1, intensity = "standard", cfg = {} } = {}) {
  const m = mechanicFor(craft, { rank, intensity, cfg }) || { fields: {} }, scope = Number(m.fields.scope), hours = Number(m.fields.duration) || 1;
  const push = intensity === "standard" ? "" : intensitySays(craft, intensity, rank).says || "", ladder = (craft?.tree || []).filter(r => r && r.rank <= rank).map(r => r.grants || "").join(" ");
  const reach = Math.min(5, Math.max(1, (Number.isFinite(scope) ? scope : 1) - (/\bsmall\b/i.test(push) ? 1 : 0)));
  const lasts = /dissolves when unattended|leaves no trace/i.test(push) ? 1 : UNWATCHED.test(`${ladder} ${push}`) ? 4 : hours < 12 ? 1 : hours < 36 ? 2 : 3;
  return { reach, lasts, days: lasts === 3 ? Math.ceil(hours / 24) : lasts === 2 ? 1 : lasts === 1 ? 0 : null };
}

/** This beat's roll, read as the making of a lie. Null when no such craft was rolled. Pure. */
export function makingFor(character, { resolution = null, catalog = {}, words: said = "", cfg = {} } = {}) {
  if (!resolution?.degree || resolution.degree === "auto" || resolution.gambit) return null;
  const a = resolution.action || {}, act = [a.label, a.playerWords, said].filter(Boolean).join(" "), order = Object.keys(MAKES);
  const id = [...new Set([...(resolution.crafts || []).map(c => c?.id), a.abilityId, ...(a.comboAbilities || [])].filter(Boolean))].filter(i => madeFrom(i) && !(i === "falsecraft" && SPOTTING.test(act))).sort((p, q) => order.indexOf(madeFrom(p)) - order.indexOf(madeFrom(q)))[0];
  if (!id) return null;
  const craft = catalog[id] || {}, rank = (character?.abilities || []).find(x => x.abilityId === id)?.level || 1, rung = (craft.tree || []).filter(r => r && r.rank <= rank).pop() || null, from = madeFrom(id);
  const body = craft.mechanic || !catalog[from] ? craft : catalog[from];   // a braid with no numbers of its own reaches as far as the craft it was braided from
  return { craft: craft.name || id, kind: MAKES[from], won: WON.has(resolution.degree), rank, intensity: resolution.intensity || "standard", ...lieEnvelope(body, { rank, intensity: resolution.intensity || "standard", cfg }), grants: rung?.grants || craft.description || "", cannot: rung?.cannot || "" };
}

/** What a won one asks of the narrator. Null when nothing was made to hold. Pure. */
export function makingForGM(m) {
  if (!m?.won) return null;
  const can = `${m.craft} LANDED (${smartClamp(m.grants, 240)}${m.cannot ? ` ⛔ It can't: ${smartClamp(m.cannot, 200)}` : ""})`, far = `"${REACHES[m.reach]}", and lasts no longer than "${LASTS[m.lasts]}"`;
  if (m.kind === "hidden") return `${can}\nIf a TRUE thing was hidden (a person, a place, what really happened), send factUpdates "hide" with the fact's words. From then on a search comes away empty, even one by somebody who knows it is there.`;
  if (m.kind === "kept") return `${can}\nIt makes no lie of its own. If it was set on something in WHAT IS HELD TRUE, send factUpdates "hold" with that id: it goes on with nobody minding it, for "${LASTS[m.lasts]}".`;
  return `${can}\nIf it was used to make something false pass as true, send factUpdates "hold": "text" (what is NOT so, and passes for so), "heldBy" (who believes it), "breaksIf" (the ONE thing that would undo it, which the story could really bring: a ledger found, a witness back, a Verist's word), "reach" and "lasts". At this rank, pushed this hard, it reaches no further than ${far}. Then have somebody ACT on it, this beat or the next. If it was a disguise, an illusion or a feint and nothing was claimed, send nothing.`;
}

export const heldFacts = character => (character?.establishedFacts || []).filter(f => basisOf(f) === "held");
const folkNamed = (character, v) => [].concat(v || []).flatMap(x => String(x || "").split(/\s*[;,]\s*/)).map(s => s.trim()).filter(Boolean).slice(0, 5).map(s => whoSaid(character, s, { known: true })?.name || smartClamp(s, 60));
const reachIn = v => (v == null || v === "" ? null : Number(v) || (/world|everyone everywhere/i.test(v) ? 5 : /\b(?:a|the|whole|entire) people\b|\bpeoples?\b(?! (?:who|that|there|here|present))|nation|region|realm/i.test(v) ? 4 : /place|town|village|hall|city|building|house|terrace/i.test(v) ? 3 : /there|present|room|few|group|several|both/i.test(v) ? 2 : 1));
const lastsIn = v => (v == null || v === "" ? null : Number(v) || (/broken|breaks|ever|permanent|indefinite/i.test(v) ? 4 : /days|week|month/i.test(v) ? 3 : /day|night/i.test(v) ? 2 : 1));

/** ⛔ THE OTHER GATE. A lie holds because a craft that makes lies hold was rolled for it and won, once, and it holds as far and as long as
 *  that craft can carry it. Typed, or asked for by the GM with no roll behind it, it is only something the character said. */
export function holdLie(character, u, ctx = {}) {
  const text = smartClamp(String(u.text || "").trim(), 300), m = ctx.making, name = character?.name || "the character", good = m?.won && !m.used ? m : null;
  let f = (character.establishedFacts || []).find(x => (basisOf(x) === "held" || x.saidBy === "you") && x.status === "open" && ((u.id && x.id === String(u.id).toLowerCase()) || (text && sameThing(x.text, text))));
  if (good?.kind === "kept") {
    if (!f?.madeBy) return { refused: `${m.craft} keeps going what a craft already made hold, and makes nothing itself: there is no such thing in WHAT IS HELD TRUE.` };
    m.used = true; Object.assign(f, { keptBy: m.craft, lasts: Math.max(f.lasts || 1, m.lasts) }); delete f.until; if (f.lasts < 4) f.until = (onDay(ctx) ?? 0) + (m.days || 0);
    return { note: `kept going (${m.craft}): ${f.text}` };
  }
  if (!text && !f) return { refused: "a lie needs its words" };
  const real = good?.kind === "held" ? good : null, heldBy = folkNamed(character, u.heldBy || u.to), breaksIf = u.breaksIf ? smartClamp(String(u.breaksIf).trim(), 180) : null;
  if (real && shownFacts(character).some(x => sameThing(x.text, text))) return { refused: `"${smartClamp(text, 80)}" is recorded as true. "hold" is for what ISN'T so.` };
  if (!f) { f = { id: null, text, day: onDay(ctx), subjectId: null, status: "open", truth: "false", basis: "said", saidBy: "you", saidByName: name, speakerBelieves: false }; if (ctx.placeName) f.at = smartClamp(String(ctx.placeName), 80); character.establishedFacts.push(f); }
  if (heldBy.length) f.heldBy = heldBy;
  if (breaksIf) f.breaksIf = breaksIf;
  if (!real) { f.id = f.id || nextId(character); return f.madeBy ? { note: `still held (${f.madeBy}): ${f.text}` } : { refused: `${f.id}: no craft that makes a lie hold was rolled and won for this, so it is only what ${name} said. Whoever heard it weighs it by what they know.` }; }
  m.used = true;
  const askR = reachIn(u.reach) ?? (heldBy.length === 1 ? 1 : 2), askL = lastsIn(u.lasts) ?? real.lasts, cut = [askR > real.reach && `it reaches ${REACHES[real.reach]}, not ${REACHES[Math.min(5, askR)]}`, askL > real.lasts && `it lasts ${LASTS[real.lasts]}, not ${LASTS[Math.min(4, askL)]}`].filter(Boolean);
  Object.assign(f, { basis: "held", id: basisOf(f) === "held" ? f.id : nextId(character, "held"), madeBy: real.craft, ...(ctx.worldDay != null ? { worldDay: ctx.worldDay } : {}), ...(ctx.regionId ? { regionId: ctx.regionId, regionName: ctx.regionName || null } : {}), reach: Math.min(askR, real.reach), lasts: Math.min(askL, real.lasts) });
  delete f.saidBy; delete f.saidByName; delete f.until;
  if (f.lasts < 4) f.until = (onDay(ctx) ?? 0) + (f.lasts === 3 ? real.days || 2 : f.lasts === 2 ? 1 : 0);
  return { note: `held true (${f.madeBy}; ${REACHES[f.reach]}, ${LASTS[f.lasts]}): ${f.text}`, ...(cut.length ? { told: `${f.id}: ${cut.join("; ")}. That is as far as ${real.craft} carries at rank ${real.rank}${real.intensity === "standard" ? "" : `, ${real.intensity === "surge" ? "surged" : "held back"}`}.` } : {}) };
}

/** A lie held for a scene or a day stops holding when that is over. ⛑ It doesn't come out: they may go on believing it, and nothing carries it. */
export function fadeHeld(character, ctx = {}) {
  const day = onDay(ctx), out = [];
  for (const f of heldFacts(character)) {
    if (f.status !== "open" || f.until == null || day == null) continue;
    if (day > f.until || (f.lasts === 1 && f.at && ctx.placeName && smartClamp(String(ctx.placeName), 80) !== f.at)) { Object.assign(f, { status: "faded", settledDay: day }); out.push(`no longer held: ${f.text}`); }
  }
  return out;
}

/** Harbor: a true thing, put where a knowing search comes away empty. */
export function hideFact(character, u, ctx = {}) {
  const m = ctx.making, text = smartClamp(String(u.text || "").trim(), 300);
  if (!m?.won || m.used || m.kind !== "hidden") return { refused: `nothing is hidden: no craft that hides a true thing was rolled and won this beat.` };
  let f = claimNamed(character, u, shownFacts(character));
  if (!f) { if (!text) return null; f = { id: `hidden-${(character.establishedFacts || []).length + 1}`, text, day: onDay(ctx), subjectId: null }; character.establishedFacts.push(f); }
  m.used = true; delete f.cameOut; f.hidden = { craft: m.craft, day: onDay(ctx) };
  return { note: `hidden (${m.craft}): ${f.text}` };
}

/** It came apart, or came out. What held it knows; the line stays. */
export function collapseHeld(character, u, ctx = {}) {
  const f = claimNamed(character, u, (character.establishedFacts || []).filter(x => basisOf(x) === "held" || x.saidBy === "you" || x.hidden));
  if (!f || (f.status && !["open", "faded"].includes(f.status) && !f.hidden)) return null;
  const how = u.how ? smartClamp(String(u.how).trim(), 200) : null;
  if (f.hidden) { delete f.hidden; f.cameOut = { day: onDay(ctx), ...(how ? { how } : {}) }; return { note: `it came out: ${f.text}` }; }
  Object.assign(f, { status: "refuted", settledDay: onDay(ctx) }); if (how) f.how = how;
  return { note: `it came apart: ${f.text}` };
}

/** What the character has made people believe, every turn. The player made it, so there is nothing here to keep from them. Null when none. */
export function heldForGM(character) {
  const all = (character?.establishedFacts || []).filter(f => basisOf(f) === "held" || (isClaim(f) && f.saidBy === "you")), open = all.filter(f => f.status === "open"), done = all.filter(f => f.status !== "open");
  if (!all.length) return null;
  const name = character?.name || "The character", list = f => (f.heldBy || []).join(", ");
  const line = f => {
    const head = `- [${f.id}] ${basisOf(f) === "held" ? f.text : `${name} told ${list(f) || "people"}: ${f.text}`}${when(f)}`;
    if (f.status === "faded") return `${head} NOT SO, and ${f.madeBy} no longer carries it (since day ${f.settledDay}). ${list(f) || "Whoever believed it"} may believe it still, until a question or a second look.`;
    if (f.status === "true_now") return `${head} IT WASN'T SO when they were told, and since day ${f.settledDay} it IS (${f.changed.how.replace(/[.\s]+$/, "")}). Nothing has to hold it up now. Somebody who looks back can still find that it wasn't so that day.`;
    if (f.status !== "open") return `${head} CAME APART${f.settledDay != null ? ` on day ${f.settledDay}` : ""}${f.how ? `: ${f.how.replace(/[.\s]+$/, "")}` : ""}. Whoever believed it knows they were deceived.`;
    if (!f.madeBy) return `${head} NOT SO, and no craft carried it: whoever heard it weighs it by what they know.`;
    return `${head} NOT SO. ${f.madeBy} makes it hold for ${list(f) || REACHES[f.reach || 2]}${(f.reach || 1) > 2 ? ` (it reaches ${REACHES[f.reach]}: anybody there acts on it)` : ""}, who ${(f.heldBy || []).length === 1 && (f.reach || 1) < 3 ? "acts" : "act"} on it as true${f.lasts === 4 ? `, until it's broken` : f.until != null ? `, through day ${f.until}${f.lasts === 1 ? " and no further than this place" : ""}` : ""}${f.keptBy ? ` (${f.keptBy} keeps it going)` : ""}. It breaks if ${f.breaksIf ? f.breaksIf.replace(/^if\s+/i, "").replace(/[.\s]+$/, "") : "somebody who knows better speaks up, or somebody checks"}.`;
  };
  return [...open.slice(-OPEN_TOLD).map(line), ...done.slice(-6).map(line)].join("\n");
}

/* ── what the player sees (the spec's session 4) ── */

const cap = s => String(s).replace(/^\p{Ll}/u, c => c.toUpperCase());
const heldNote = f => [f.madeBy && `${f.madeBy}${f.keptBy ? `, kept by ${f.keptBy}` : ""}`, f.reach > 1 && `reaches ${REACHES[f.reach]}`, f.lasts === 4 ? "until it's broken" : f.until != null && `through day ${f.until}`, f.breaksIf && `breaks if ${f.breaksIf.replace(/^if\s+/i, "")}`].filter(Boolean).join(" · ") || null;
const heldRow = (f, who) => ({ id: f.id, who, text: f.text, day: f.day ?? null, at: f.at || null,
  ...(f.status === "refuted" ? { state: "broken", label: f.madeBy ? "held true, came apart" : "your word, came apart", note: [f.settledDay != null && `on day ${f.settledDay}`, f.how].filter(Boolean).join(" · ") || null }
    : f.status === "true_now" ? { state: "so", label: "not so then, and so now", note: `so since day ${f.settledDay}: ${f.changed.how}` }
    : f.status === "faded" ? { state: "broken", label: "held true, no longer", note: `${f.madeBy} stopped carrying it on day ${f.settledDay}` } : f.madeBy ? { state: "held", label: "held true", note: heldNote(f) } : { state: "told", label: "your word, not so", note: null }) });

/** What this person has told the character, and what the character has told them, as the Codex prints it, in the plain labels Erik chose
 *  (2026-12-12, 16:48). ⛔ NOTHING HERE IS THE GM'S: a claim no beat has settled reads "(claim)" whether or not it is a lie, and one a craft
 *  only half read says which half. Newest first. Pure. */
export function wordOf(character, npcId) {
  const name = nameOf(character, npcId), all = (character?.establishedFacts || []).filter(Boolean);
  const said = all.filter(f => f.saidBy === npcId).map(f => claimRow(character, f));
  const told = all.filter(f => (basisOf(f) === "held" || f.saidBy === "you") && name && (f.heldBy || []).some(h => plain(h) === plain(name))).map(f => heldRow(f, "You told them"));
  return { said: said.reverse(), told: told.reverse() };
}
/** One claim as the Codex prints it. */
function claimRow(character, f) {
  const name = nameOf(character, f.saidBy), on = (f, did) => (f.settledDay != null ? `${did} on day ${f.settledDay}` : null), craft = f => f.readBy?.craft || null;
  const row = (state, label, ...note) => ({ id: f.id, who: `${name || f.saidByName || "They"} ${state === "open" ? says(name || f.saidByName) : "said"}`, text: f.text, day: f.day ?? null, at: f.at || null, state, label, note: [...note, f.changed && `${f.changed.so ? "so since" : "no longer so since"} day ${f.changed.day}: ${f.changed.how}`, !f.changed && f.ended && `no longer so since day ${f.ended.day}: ${f.ended.how}`].filter(Boolean).join(" · ") || null });
  if (f.status === "confirmed") return row("so", "claim, and it was so", on(f, "shown"), f.how);
  if (f.status === "refuted") return row("not", "claim, wasn't so", on(f, "shown"), f.how);
  if (f.status === "exposed") return f.readBy?.person ? row("lie", "lie, seen through", craft(f), on(f, "seen"), f.how, "what is so instead, you don't know") : f.speakerBelieves === true ? row("not", "claim, wasn't so", "they believed it", craft(f), on(f, "seen"), f.how) : row("lie", "lie, seen through", craft(f), on(f, "seen"), f.how);
  return row("open", "claim", f.read === "believes" && craft(f) && `${craft(f)}: they believe it`);
}

/* ── a claim written down a second time, as something learned (CCODE-779, Aevi's F128) ── */

const SAYS = /^\s*(?:an? |the )?([^.!?;:,]{2,70}?)(?: [\p{L}]+ly)? (?:says|said|tells|told|claims|claimed|insists|insisted|maintains|swears|swore|believes|believed|thinks|thought|is (?:sure|certain|convinced)|was (?:sure|certain|convinced))\b(?: that)? (.+)$/iu;
const stems = s => new Set([...words(s)].map(w => w.slice(0, 5)));
/** ⛔ The first live claim went in three times: once as Usnea's word, and twice on the Codex page of the thing it was about, as if it had been learned ("A bark-giant says the
 *  vessel whispered…", "The bark-giant sincerely believes…"). Those lines would have stood whatever became of the claim. They are READ here, never rewritten: hand it a line of the
 *  Codex and it answers with the claim the line only says over again, or null. A line that names the speaker needs half its first sentence to be theirs; one that names
 *  nobody has to be the same thing (sameThing), and is let alone once the claim was shown to be so. Made once for many lines. Pure. */
export function claimsBehind(character) {
  const made = claimsOf(character).filter(f => f.saidBy !== "you").map(f => ({ f, stems: stems(f.text), words: words(f.text), no: denied(f.text) }));
  if (!made.length) return () => null;
  return (line) => {
    const text = String(line || "").replace(/^(?:\[d(?:\d+|\?)\]\s*)+/, ""), m = SAYS.exec((/^.*?[.!?](?=\s|$)/su.exec(text) || [text])[0]);
    if (m) {
      const who = whoSaid(character, m[1], { known: true }) || whoSaid(character, `the ${m[1]}`, { known: true }), body = stems(m[2]), no = denied(m[2]);
      const hit = who && made.find(c => { const n = [...body].filter(w => c.stems.has(w)).length; return c.f.saidBy === who.id && n >= 3 && n / Math.min(body.size, c.stems.size) >= 0.5 && (!no || no === c.no); });
      if (hit) return hit.f;
    }
    const own = words(text), near = c => { const [a, b] = own.size <= c.words.size ? [own, c.words] : [c.words, own]; let n = 0; for (const w of a) if (b.has(w)) n++; return n / a.size > 0.8; };   // the cheap half of sameThing first: a big codex is some hundreds of lines
    return made.find(c => c.f.status !== "confirmed" && !c.f.changed?.so && near(c) && sameThing(c.f.text, text))?.f || null;
  };
}
/** A Codex entry, divided: what has been learned, and what has only been said, each claim once with the lines that repeated it. `by` is the person the
 *  entry is about, whose own word has a place of its own on their page. Pure. */
export function learnedAndSaid(character, topic, behind = claimsBehind(character)) {
  const learned = [], said = new Map(), add = (f, line) => { const r = said.get(f.id) || said.set(f.id, { ...claimRow(character, f), open: f.status === "open", lines: [] }).get(f.id); if (line) r.lines.push(line); };
  for (const line of topic?.facts || []) { const f = behind(line); if (f) add(f, line); else learned.push(line); }
  for (const f of claimsOf(character)) if (f.subjectId && f.subjectId === topic?.id && f.saidBy !== topic.id && f.saidBy !== "you") add(f);
  return { learned, said: [...said.values()] };
}
/** The same line as the GM and the one who writes the summary read it: whose word it is, and what has come of it. Pure. */
export const asTheirWord = (character, f, line) => `${line} (${speakerName(character, f)}'s word only, ${f.id}: ${({ open: "nothing has shown it", confirmed: "and it was so" })[f.status] || "and it wasn't so"})`;
/** What the people who play beside the character have told them. Pure. */
export const partyWords = character => claimsOf(character).filter(f => !character?.npcRegistry?.[f.saidBy] && character?.partyBonds?.[f.saidBy]).reverse().map(f => claimRow(character, f));
/** What has been said by nobody the character knows by name: talk in a hall, a voice through a door. Pure. */
export const loneWords = character => claimsOf(character).filter(f => f.saidBy !== "you" && !nameOf(character, f.saidBy)).reverse()
  .map(f => ({ id: f.id, who: `${cap(f.saidByName || "Somebody")} ${f.status === "open" ? says(f.saidByName) : "said"}`, text: f.text, day: f.day ?? null, at: f.at || null, state: f.status === "open" ? "open" : "not", label: f.status === "open" ? "claim" : "claim, wasn't so", note: [f.status !== "open" && f.settledDay != null && `shown on day ${f.settledDay}`, f.status !== "open" && f.how, f.changed && `${f.changed.so ? "so since" : "no longer so since"} day ${f.changed.day}: ${f.changed.how}`].filter(Boolean).join(" · ") || null }));
/** The lies a craft of theirs is holding up, wherever they reach. Pure. */
export const heldWords = character => heldFacts(character).filter(f => f.status === "open").reverse().map(f => heldRow(f, f.heldBy?.length ? `${cap(f.heldBy.join(", "))} believe${f.heldBy.length === 1 && says(f.heldBy[0]) === "says" ? "s" : ""}` : "They believe"));

const OPEN_TOLD = 24, SETTLED_TOLD = 10;
const when = (f, more = []) => { const bits = [f.day != null && `day ${f.day}`, f.at && `at ${f.at}`, ...more].filter(Boolean); return bits.length ? ` (${bits.join(", ")})` : ""; };

/** What the GM alone knows about a claim. One line, and never the player's. */
function privately(character, f) {
  const who = speakerName(character, f);
  if (f.shared && f.truth === "false") return f.unheld ? `NOT SO. A craft made it hold here once, and nothing does now: people may believe it still, until somebody looks.${since(f)}`
    : `NOT SO, and everybody here acts on it as true: somebody's craft (${f.craft}) holds it up, from before the character came. Never say so, and never hint whose work it is. It breaks if ${String(f.breaksIf || "somebody who knows better speaks up").replace(/^if\s+/i, "").replace(/[.\s]+$/, "")}, or a truth craft is turned on it: then send "refute" with its id and "how".${since(f)}`;
  if (f.truth === "open") return `nobody here can know. Leave it open until the story settles it.`;
  if (!f.truth) return `NOT DECIDED. ${who} would know or wouldn't: decide now, send "claim" again with id "${f.id}", "truth" and "speakerBelieves", and keep to it.`;
  if (f.truth === "true") return (f.speakerBelieves === false ? `true, though ${who} means it as a lie.` : `true. No beat has shown it yet.`) + since(f);
  if (f.speakerBelieves === false) return `FALSE, and ${who} knows it. ${f.changed ? "It was a lie when it was told." : "Keep it the same lie every time, told for the same reason."}${since(f)}`;
  return (f.speakerBelieves ? `FALSE. ${who} believes it: an honest mistake, not a lie.` : `FALSE.`) + since(f);
}

/** CCODE-798: which of them the GM is told, so the Canon keeper (truth.js) knows what is left out. Pure. */
export function claimsTold(character) {
  const all = claimsOf(character).filter(f => f.saidBy !== "you");
  return [...all.filter(f => f.status === "open").slice(-OPEN_TOLD), ...all.filter(f => f.status !== "open").slice(-SETTLED_TOLD)];
}
/** The claims, as the GM reads them. `secrets: false` is Ask GM, where the player is the one listening. Null when there are none. */
export function claimsForGM(character, { secrets = true } = {}) {
  const told = claimsTold(character), left = claimsOf(character).filter(f => f.saidBy !== "you").length - told.length, notes = secrets ? character?._factNotes || [] : [];
  if (!told.length && !notes.length) return null;
  const line = f => {
    const who = speakerName(character, f);
    if (f.status === "refuted") return `- [${f.id}] ${who} said: ${f.text}${when(f)} IT WASN'T SO${f.settledDay != null ? ` (day ${f.settledDay})` : ""}${f.how ? `: ${f.how}` : "."}${since(f)}${f.shared ? ` A craft had held it up, and it has come apart for everyone who believed it.` : ""}`;
    if (f.status === "exposed") {
      const unknown = f.readBy?.person;   // the craft read the person: the player knows it was a lie, and not what is so
      return `- [${f.id}] ${who} said: ${f.text}${when(f)} SEEN THROUGH by ${f.readBy?.craft || "a craft"}${f.settledDay != null ? ` on day ${f.settledDay}` : ""}: ${unknown ? `${who} didn't believe it, and knows that was seen. What is so instead hasn't been shown.` : f.speakerBelieves === true ? `it isn't so, and ${who} had believed it.` : `a lie, and ${who} knows it was seen.`}${f.how ? ` (${f.how})` : ""}${unknown ? "" : since(f)}${secrets && unknown ? `\n  GM only: ${f.truth === "true" ? "it happens to be true." : f.truth === "false" ? "it is false." : "you haven't decided what is so."}${since(f)}` : ""}`;
    }
    return `- [${f.id}] ${who} ${says(who)}: ${f.text}${when(f, f.read === "believes" ? [`${f.readBy?.craft || "a craft"} found that they believe it`] : [])}${secrets ? `\n  GM only: ${privately(character, f)}` : ""}`;
  };
  return [...notes.map(n => `⚠️ ${n}`), ...told.map(line), ...(left > 0 ? [`- (…and ${left} older)`] : [])].join("\n");
}
