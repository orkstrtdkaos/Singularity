// namematch.js — the shared SNG-019 name-resolution primitive. Extracted so codex,
// quests, and inventory all resolve entities the SAME way without a circular import
// (codex imports slugify from quests, so quests can't import back from codex). No deps.

/** SNG-076: clamp MODEL output on a WORD BOUNDARY with a real ellipsis — never mid-word, never
 *  losing a word's tail like `slice()` does. AUTHORED content is never clamped (it is finite and
 *  meant to be read); this exists only to bound untrusted model strings, and generously. */
/** ⛔ Aevi 2026-09-11 (BUG_authoring_markup_in_player_text): her PO emphasis glyphs (⛔ ⚠️ ⚑ ⛑ ⬜ ✅ ➡️) are a convention for
 *  Erik and CCode, and 438 crafts carried them into what a player reads. Every craft-prose surface passes through this.
 *  GLYPHS ONLY — the shouted capitals often carry a line's weight, and rewriting them is hers, not a regex's. */
export const AUTHORING_GLYPHS = /[⛔⚠⚑⛑⬜✅➡❌]\uFE0F? ?/gu;
export function playerText(text) {
  return String(text ?? "").replace(AUTHORING_GLYPHS, "").replace(/ {2,}/g, " ").trim();
}

export function smartClamp(text, max = 600) {
  const s = String(text ?? "");
  if (s.length <= max) return s;
  // SNG-152: `max` is a HARD ceiling on the RETURNED string — the ellipsis is reserved for, not
  // appended past it. (It previously returned up to max+1, so every caller that believed "clamp to
  // N" — a storage cap, a prompt budget, a layout width — was quietly off by one. With ~20 call
  // sites routing through here, the bound has to mean what it says.)
  const room = Math.max(1, max - 1);
  const cut = s.slice(0, room);
  const lastSpace = cut.lastIndexOf(" ");
  const body = lastSpace > room * 0.6 ? cut.slice(0, lastSpace) : cut;
  return body.replace(/[\s,;:.!?—-]+$/, "") + "…";
}

/** Normalize a name for matching: lowercase, strip punctuation + a leading article. */
export function normName(s) {
  return String(s || "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim()
    .replace(/^(the|a|an) /, "");
}

/** Conservative name match: normalized equality, or whole-word containment where the
 *  contained name is substantial (>=4 chars) — "Teva" matches "Teva the healer",
 *  never "va", and "Mara" never matches "Maren". */
export function namesMatch(a, b) {
  const na = normName(a), nb = normName(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const [short, long] = na.length <= nb.length ? [na, nb] : [nb, na];
  if (short.length < 4) return false;
  return new RegExp(`(^| )${short.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`).test(long);
}

/** Resolve a raw name to an entry in `list`, using each entry's label + aliases.
 *  getLabel/getAliases pull those fields; returns the matching entry or null. */
export function resolveByName(raw, list, { getLabel = e => e.name, getAliases = e => e.aliases || [] } = {}) {
  if (!raw) return null;
  for (const e of list) {
    if (namesMatch(getLabel(e), raw)) return e;
    if (getAliases(e).some(a => namesMatch(a, raw))) return e;
  }
  return null;
}

/** SNG-166 §3: THE GIVEN NAME, and who has already met one.
 *
 *  There is no naming system — zero hits for nameSeed / namePool / generateName / nameBank anywhere
 *  in the engine or content. So generated people are named by the model with no memory of who it has
 *  named before, and the result is what Erik reported: he keeps meeting Mara.
 *
 *  THE MEASUREMENT SETTLES WHERE THE GUARD BELONGS. Across the 10 characters on this device: 52
 *  distinct given names, and 6 of them met by more than one character — Mara by FOUR. Within any one
 *  save there is exactly one Mara, so a per-character repetition check would read GREEN forever.
 *  It has to count across the device, which is the PO's own correction to the spec.
 */
export function givenName(full) {
  const first = String(full || "").trim().split(/[\s,(—–-]+/)[0] || "";
  return normName(first);
}

/** ⛔ SNG-638 N3 — THEIR GIVEN NAME, READ PAST THE TITLE, and it is a DIFFERENT QUESTION from `givenName`
 *  above. That one answers "what is the first token" and is contract-documented and gated as exactly that
 *  ("a given name is the first token, normalised"), with four other callers that want it. This one answers
 *  "what are they actually called", which is what the reuse guard needs and what it has never had.
 *
 *  ⛔ AEVI'S FINDING (SNG-638 §1): `usedGivenNames` called `givenName`, so every titled person was invisible
 *  to the guard. Measured across the 16 saves before the fix — 131 registry entries, 8 of them titled:
 *      "Elder Senna" · "Warden Coll" · "Keeper Ilma" · "Sister Vreni" · "Councilor Dresh" · "Elder Woman" …
 *  and the word **"elder" was being counted as the given name of THREE separate people**, so the list of
 *  names to avoid was advising the GM against a title while Senna, Coll and Ilma stayed invisible. It is not
 *  "most of the people who matter" on today's corpus — it is eight of a hundred and thirty-one — but it is
 *  every person who holds an office, and the pollution runs the other way too.
 *
 *  ⚠️ AND `givenNameAlias` COULD NOT HAVE SERVED THIS, which the spec assumed it nearly did. Its rule
 *  "nothing after it: the whole name, not an alias" returns "" for EVERY two-word titled name — "Elder
 *  Senna" gives no alias at all — because for LINKING a narrated word to a person that is the right answer
 *  and for COUNTING given names it is useless. Two questions, two functions, and the gate drives both.
 *
 *  ⛑ A NAME IS STILL REQUIRED TO LOOK LIKE ONE. Past the titles: nothing left is "", a lowercase word is
 *  not a name ("Elder woman" is a description), a connective is not a name, and an epithet that opens with
 *  an article has no given name inside it at all. Pure. */
export function givenNamePastTitle(full) {
  const words = String(full || "").trim().split(/[\s,(—–-]+/).filter(Boolean);
  if (!words.length) return "";
  if (ALIAS_EPITHET_OPENER.has(words[0].toLowerCase())) return "";
  let i = 0;
  while (i < words.length && ALIAS_HONORIFIC.has(words[i].toLowerCase())) i++;
  const w = words[i] || "";
  if (!w) return "";                                    // titles all the way down
  if (ALIAS_CONNECTIVE.has(w.toLowerCase())) return "";
  if (w[0] !== w[0].toUpperCase() || w[0] === w[0].toLowerCase()) return "";   // a name is capitalised where a narrator writes it
  return normName(w);
}

/** ⛔ CCODE-400 (Erik) — "When the GM narrates first name only, but the context tells you who it is fully, there should still be an
 *  underline." ⚑ MEASURED across the 16 saves: 1,184 people are in the click index and 1,160 of them are known by a multi-word name —
 *  "Halvex Coil, the Rewriter", "Vessin Tallow-bark" — so a narrator writing *Halvex* or *Vessin* wrote a name the index does not hold.
 *
 *  ⚠️ THIS IS NOT `givenName`, WHICH TAKES THE FIRST WORD AND IS RIGHT TO. A LINK is a claim that a word IS somebody, and three classes
 *  of first word are not names — the measurement found all three rather than my guessing at them:
 *    · an HONORIFIC: "Sister Alder" and "Overseer Grael" are Alder and Grael, so the honorific is stepped over, not linked.
 *    · what is left may be a CONNECTIVE — "Seeker of the Lost Chord" has no given name at all, and gets no alias.
 *    · a LOWERCASE word is not a name: "Unknown (east bank traveler)" would otherwise have handed a link to the word *east*.
 *  ⛔ And a single-word name needs no alias: it is already the whole name. Returns "" when there is nothing safe to link. Pure. */
// ⚠️ AN ARTICLE IS NOT AN HONORIFIC, and my own gate caught me treating it as one: stepping over "the" in "the Starless One" produced
// *Starless*, which is half an epithet and not a name anybody is called. A name that OPENS with an article is an epithet all the way
// through — "The Unravelled Mind", "The Starless One" — and has no first name inside it to offer.
const ALIAS_EPITHET_OPENER = new Set(["the", "a", "an", "unknown", "someone", "somebody"]);
const ALIAS_HONORIFIC = new Set(["sister", "brother", "elder", "overseer", "warden", "keeper", "master", "mistress",
                                 "seeker", "lady", "lord", "sir", "captain", "old", "young",
                                 // ⛔ SNG-638 N3 (Aevi): the offices the world actually hands out, which the guard
                                 // could not see. "Councilor Dresh" counted as a person whose given name is *councilor*.
                                 "councilor", "councillor", "castellan", "baron", "baroness", "mother", "father",
                                 "king", "queen", "prince", "princess", "steward", "marshal", "reeve", "provost",
                                 // ⚠️ HYPHENATED TITLES ARE TWO WORDS HERE. The splitter breaks on `-`, so Aevi's
                                 // "tuning-warden" could never match — "Tuning-Warden Maren" split to ["Tuning","Warden"]
                                 // and returned *tuning* as the given name. Each part is listed separately instead.
                                 // ⛑ `luminary` is here on EVIDENCE, not instinct: "High Luminary Sera" is in the corpus
                                 // and `high` alone left her counting as *luminary*. I measured every first word in 286
                                 // names before adding any of these — and the measurement REFUSED most of what I was
                                 // about to add: the repeated first words are given names (mara ×6, deni, edvar, pell,
                                 // maren, maret ×3 each), which is exactly what the guard exists to catch.
                                 "tuning", "high", "luminary", "chief", "first", "under"]);
const ALIAS_CONNECTIVE = new Set(["of", "the", "who", "whom", "she", "he", "they", "that", "and", "in", "at", "from", "which", "with"]);
export function givenNameAlias(full) {
  const words = String(full || "").trim().split(/[\s,(—–-]+/).filter(Boolean);
  if (ALIAS_EPITHET_OPENER.has((words[0] || "").toLowerCase())) return "";
  let i = 0;
  while (i < words.length && ALIAS_HONORIFIC.has(words[i].toLowerCase())) i++;
  const w = words[i] || "";
  if (words.length <= i + 1) return "";                    // nothing after it: the whole name, not an alias
  if (w.length < 4) return "";                             // a short word matches too much ordinary prose
  if (ALIAS_CONNECTIVE.has(w.toLowerCase())) return "";
  if (w[0] !== w[0].toUpperCase() || w[0] === w[0].toLowerCase()) return "";   // a name is capitalised where a narrator writes it
  return w;
}

/** Every given name any character on this device has already met. Pure over the saves passed in —
 *  the caller supplies them, so this stays testable and storage-agnostic. */
export function usedGivenNames(characters = []) {
  const seen = new Map();   // name -> Set(characterName)
  for (const c of characters) {
    if (!c) continue;
    const who = c.name || c.id || "?";
    for (const n of Object.values(c.npcRegistry || {})) {
      const g = givenNamePastTitle(n?.name);   // ⛔ SNG-638 N3: past the office, or a title counts as a name
      if (g.length > 2 && g !== "unknown") (seen.get(g) || seen.set(g, new Set()).get(g)).add(who);
    }
  }
  return seen;
}

/** The names a newly-minted person must not be given, strongest-avoid first. A name already met by
 *  SEVERAL characters is the one that most breaks the world's size, so it sorts first — if the list
 *  has to be truncated for the prompt, the worst offenders survive the cut. */
export function namesToAvoid(characters = [], limit = 24) {
  return [...usedGivenNames(characters).entries()]
    .sort((a, b) => b[1].size - a[1].size)
    .slice(0, limit)
    .map(([name]) => name);
}

/** ⛔ ONE PERSON, HOWEVER THE ID IS PUNCTUATED. Content ids are authored with underscores (`keeper_ilma`) and a
 *  meet slugifies to hyphens (`keeper-ilma`); CCODE-24 taught `findExistingNpc` to treat them as one person, but only
 *  on the READING side. A writer that keys the registry by the raw id forks the record the reader knows how to join
 *  — measured live in Courtney's save, where `sister_vreni` carried an ally marker beside the real `sister-vreni`
 *  (met 23, relationship 4) and the marker stranded on the orphan.
 *  ⚠️ IT LIVES HERE because `npcs.js` imports `quests.js`, so the id-matching rule cannot live in either of them
 *  without a cycle — and writing it out twice is two definitions of one rule, which drift. Pure. */
export const canonNpcId = (x) => String(x || "").toLowerCase().replace(/_/g, "-");

// ═══ LOOK BEFORE YOU NAME (CCODE-788; Aevi's `po/SPEC_aevi_gm_agent.md`, "one guard") ═══
// ⛔ LIVE, 12-12: two Corvins, met a day apart, because the second telling needed a name and nobody had shown it the first. A name the GM was not shown is a guess, and nothing in the
// game noticed one. This only READS: what was told, against what the GM had in front of it. What is done about it is for later, once the log says how often it is right.
/** ⛔ CCODE-795 (Aevi's F176: Corv, in a story that already has Corvin) — TWO NAMES A READER WOULD MIX UP. The same first three letters and at most two letters apart, or one is the
 *  beginning of the other. `people` are whole names; returns the one it is too like, or null. The same name is not "like" it: that is a different question, and `namesMatch` answers it. Pure. */
export function tooLike(name, people = []) {
  const a = givenNamePastTitle(name);
  if (a.length < 3) return null;
  const apart = (x, y) => { let row = [...Array(y.length + 1).keys()]; for (let i = 1; i <= x.length; i++) { const next = [i]; for (let j = 1; j <= y.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); row = next; } return row[y.length]; };
  return people.find(p => { const b = givenNamePastTitle(p); if (b.length < 3 || a === b || a.slice(0, 3) !== b.slice(0, 3)) return false; return apart(a, b) <= 2 || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a))); }) || null;
}

/** Somebody whose first name this would make a family name of: "Dray Pell", in a world that has a Pell (Erik, 12-13). Null when nobody's. Pure. */
export function asFamily(name, people = []) {
  const last = normName(name).split(" ").slice(1);
  return last.length ? people.find(p => { const g = givenNamePastTitle(p); return g.length > 2 && last.includes(g) && !normName(name).startsWith(g); }) || null : null;
}

/** ⛔ CCODE-797 (Aevi's F179) — "Corv, his lead man", said the telling of Dray Pell's haul, and the record made in the same reply said "Corv Dray". From there it reached the mind, the scene, and the book Vell writes in.
 *  A family name that is somebody's FIRST name, on a person described by that somebody, is the writer's slip: it comes off, unless the telling has said it to the player. Pure. */
export function notBorrowed(name, people = [], { about = "", told = "" } = {}) {
  const from = asFamily(name, people); if (!from) return name;
  const g = givenNamePastTitle(from), words = String(name).trim().split(/\s+/);
  if (!normName(about).split(" ").includes(g) || ` ${normName(told)} `.includes(` ${normName(name)} `)) return name;
  return words.filter((w, i) => !i || normName(w) !== g).join(" ");
}

/** What the people of this story are called, for whoever has to name a new one: given names only, the ones met most first. Pure. */
export function namesTaken(character, others = [], limit = 60) {
  const met = Object.values(character?.npcRegistry || {}).filter(n => n?.name && !n.nameUnknown).sort((a, b) => (Number(b.met) || 0) - (Number(a.met) || 0)).map(n => n.name);
  const all = [character?.name, ...others, ...met].map(n => [givenNamePastTitle(n), n]).filter(([g]) => g.length > 2);
  return [...new Set(all.map(([g]) => g[0].toUpperCase() + g.slice(1)))].slice(0, limit);
}

const CAPPED = /\p{Lu}[\p{L}'’-]*\p{L}(?:[ ]\p{Lu}[\p{L}'’-]*\p{L})*/gu;
const bare = (w) => w.replace(/['’]s?$/u, "");
/** The names in a piece of prose: capitalised words, and runs of them, that are not only a sentence beginning. `shown` helps tell the two apart: a word it writes small is a word. Pure. */
export function namesTold(text, shown = "") {
  const s = String(text || "").replace(/[“”]/g, '"'), small = new Set((String(shown) + " " + s).match(/(?<![\p{L}'’-])\p{Ll}[\p{L}'’-]+/gu) || []), out = new Map();
  for (const m of s.matchAll(CAPPED)) {
    const before = s.slice(0, m.index), opens = /(?:^|[.!?…:;—*\n"'‘’(\[]|\p{Pd})\s*$/u.test(before);
    let words = m[0].split(" ").map(bare).filter(Boolean);
    while (words.length && (ALIAS_HONORIFIC.has(words[0].toLowerCase()) || (opens && words.length === m[0].split(" ").length && small.has(words[0].toLowerCase())))) words = words.slice(1);
    const name = words.join(" ");
    if (name.length < 3 || /^I['’]/.test(name) || /^\p{Lu}+$/u.test(name.replace(/[ '’-]/g, ""))) continue;   // a shout is not a name
    if (words.length === 1 && (small.has(name.toLowerCase()) || opens && !new RegExp(`[\\p{L},] ${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "u").test(s))) continue;
    if (!out.has(name)) out.set(name, { opens, words: s.slice(Math.max(0, m.index - 40), m.index + m[0].length + 40).replace(/\s+/g, " ").trim() });
  }
  return [...out].map(([name, x]) => ({ name, ...x }));
}
/** "Brine Stair", "Salt Street": a name that ends in a kind of place is a place's, and is like nobody's (Aevi's F193). Pure. */
export const namesAPlace = (name) => /\s(?:shrine|temple|chapel|mill|ford|bridge|inn|hall|tower|keep|market|square|yard|court|camp|wells?|cistern|docks?|quays?|wharf|harbou?r|landing|quarry|mine|grove|orchard|farm|ruins?|caves?|gates?|pass|crossing|post|stairs?|steps|archive|forge|smithy|store|shop|house|arcade|street|lane|road|row|alley|district|quarter|ward|reach|marsh|fen|moor|hills?|vale|valley|lake|river|bay|shore|coast|isles?|island|arena|library|tavern)$/i.test(String(name || "").trim());
const holds = (long, short) => normName(long).length >= normName(short).length && namesMatch(long, short);
/** ⛔ The names a telling used that the GM had not been shown. `shown` is everything that was put in front of it but the rules, `people` the names of everybody on record, `record` every
 *  other name there is. `why`: "not shown" (on record, and the GM did not have it), "fuller" (a longer name for somebody on record), "another" (somebody on record has that given name and is called
 *  something else), "near" (nobody's name, and too like somebody's), or "no record". `like` is who. Pure. */
export function namesNotShown(text, { shown = "", people = [], record = [] } = {}) {
  const had = ` ${normName(shown)} `, inShown = (n) => had.includes(` ${normName(n)} `), capped = new Set((String(shown).match(/\p{Lu}[\p{L}'’-]*\p{L}/gu) || []).flatMap(w => [bare(w), ...w.split("-").map(bare)]));
  const given = (n) => givenNamePastTitle(n), seen = (w) => capped.has(w) || (w.includes("-") && w.split("-").filter(p => /^\p{Lu}/u.test(p)).every(p => capped.has(p)));   // "Zone-facing" is the Zone
  const told = namesTold(text, shown).filter(({ name, opens }) => { const w = name.split(" "); return !inShown(name) && !w.every(seen) && !(opens && w.length > 1 && w.slice(1).every(seen)); });   // "Beside Corvin" is Corvin
  return told.filter(({ name }) => !told.some(o => o.name !== name && o.name.split(" ").includes(name))).map(({ name, words }) => {
    if ([...people, ...record].some(n => holds(n, name))) return { name, words, why: "not shown" };
    const short = people.find(n => holds(name, n)), like = short || (given(name) && name.includes(" ") ? people.find(n => given(n) === given(name)) : null);
    const near = like || namesAPlace(name) ? null : tooLike(name, people) || asFamily(name, people);
    return like ? { name, words, why: short ? "fuller" : "another", like } : near ? { name, words, why: "near", like: near } : { name, words, why: "no record" };
  });
}
