// npcs.js — NPC permanence. Every person the character meets — authored in content
// packs OR invented by the GM mid-scene — gets a durable registry entry: who they
// are, where you met, what has passed between you, what they've experienced, what
// they can do. The GM proposes typed npcUpdates; the engine applies them clamped.
// The registry is fed back every turn so people stay THE SAME PEOPLE.
// (Offscreen NPC evolution — them growing while you're away — is world-tick work, v0.4.)

import { slugify } from "./quests.js";
import { recordPledge, releasePledge } from "./death.js";   // SNG-653: "have they said so" — a promise, kept beside the bond it is not
import { smartClamp, normName, canonNpcId, notBorrowed } from "./namematch.js"; // SNG-152: model prose clamps on a word boundary, never mid-word   // ⛔ CCODE-24's `_`≡`-` rule, now shared with the WRITERS
import { isMinorSubject, ageGateGap } from "./art.js";
const ADULT_YEARS = 18;   // SNG-556 (Erik 2026-09-13): "adult is 18" — the one line the age gate turns on.
import { applyCodexUpdates } from "./codex.js"; // SNG-199 §5: meeting someone MUST write the codex — direct, never injected
import { recordDeed, renownHeardAt } from "./reputation.js";   // CCODE-85: an NPC keeps a record the same way the player does
import { personName, mintedWants, nameOf, isPlaceholderName } from "./names.js";   // SNG-431 §1: the ONE namer — the GM path is one of the three that calls it
import { drivesOf, readLine } from "./npcgrown.js";
import { authoredFor, countMeeting, levelsMet } from "./npcsheet.js";
import { shapeSaid, meetForm, formNow } from "./picturestack.js";   // CCODE-1153
import { TOLD } from "./truth.js";   // CCODE-798: how much of a person's record the GM is sent, said once, so the Canon keeper knows what is left out
import { noteSeen } from "./seeking.js";   // ⛔ the seeking clock EMPTIES when you meet — nothing called this
import { absoluteWorldDay } from "./worldtime.js";   // ⛔ CCODE-878: a meeting is dated on the world's calendar too
// ⛔ CCODE-878 (Erik, 2026-12-15: "once people are minted... they should grow like anyone else... so a calendar growth makes sense and the floor should be the world clock, but if they accelerate through player story that is fine.") — A MEETING IS DATED ON BOTH CLOCKS: `day` is the character's own (what the story reads), `worldDay`
// is when it happened in the world, which is what a person's time known is counted on. A caller that hands no world day in gets today's.
const worldDayFor = (ctx) => { const w = ctx?.worldDay; if (w != null && Number.isFinite(Number(w))) return Number(w); try { return absoluteWorldDay(); } catch { return null; } };
import { pinFact } from "./facts.js";      // ✅ 2026-09-12: SNG-334's kin-fact pin was called here and never imported — Maren's reveal threw on it

/** SNG-190 §2: a generateRequest:npc in the SAME turn as an op:"meet" for that person is ONE person.
 *  Both ops are mandatory by the contract (rule 14 + the generateRequest rule) and nothing reconciled
 *  them, so Silas's mother was minted twice — a stub `silas-mother` from the meet AND `Hesta Vorn` from
 *  the generation — at the campaign's most load-bearing moment. This re-homes the freshly generated
 *  record onto the MET id so two ids never survive: the meet made the stub, the generation gives it a
 *  face and a real name, and every op that already referenced the met id keeps working. Matches by the
 *  request hint NAMING the met person (the model references who it just met). Mutates character; returns
 *  the id the record now lives under (the met id when merged, else its own). Pure but for that mutation. */
/** ⛔ CCODE-849 (Aevi, Session 46): "Named by Ilse; not yet met", on somebody met fourteen times, was read on her page and handed to whoever wrote her crafts. A description
 *  written when they were only a name loses the words that say so once they are met. Pure. */
export const metNow = d => (typeof d === "string" ? d.replace(/(?:\s*[;,.:—–-]\s*|\s+)(?:and\s+|but\s+)?not (?:yet )?met(?: in person)?\.?\s*$/i, ".").replace(/\.\.$/, ".") : d);

export function reconcileGeneratedNpcWithMeet(character, npcUpdates, req, rec) {
  if (!rec?.id || !character?.npcRegistry) return rec?.id;
  const hint = normName(`${req?.hint || ""} ${req?.name || ""}`);
  // CCODE-24: applyNpcUpdates stored the meet stub under slugify(u.npcId) (defensive — the model deviates from
  // the kebab contract). Look it up the SAME way, or a non-kebab npcId (Uppercase/underscore/space) misses the
  // stub and the same person double-mints (the SNG-190 recurrence). kebab ids slugify to themselves — no change.
  const meet = (npcUpdates || []).find(u => u?.op === "meet" && u.npcId && u.name
    && character.npcRegistry[slugify(u.npcId)] && !character.npcRegistry[slugify(u.npcId)]._filledFromGenerate
    && (() => { const n = normName(u.name); return n.length > 2 && hint.includes(n); })());
  if (!meet) return rec.id;
  const metId = slugify(meet.npcId);
  if (canonNpcId(metId) === canonNpcId(rec.id)) return rec.id;
  const oldId = rec.id;
  if (character.generated?.npc) { delete character.generated.npc[oldId]; }   // drop the second id generate() persisted
  rec.id = metId;
  if (character.generated?.npc) character.generated.npc[rec.id] = rec;       // re-home under the met id
  const stub = character.npcRegistry[metId];
  stub.name = rec.name; stub._filledFromGenerate = true; stub._mergedFrom = oldId; // the stub becomes the person
  for (const k of ["domains", "domainsSource", "people", "peopleSource", "appearance", "gender", "role", "age", "sex", "homeLocation"]) if (rec[k] != null && stub[k] == null) stub[k] = rec[k];
  return rec.id;
}

// SNG-333 — DUNBAR'S NUMBER. Erik: "150 known relationships." It was 40, and 40 is not a social circle;
// it is the number of people you meet in a long afternoon. The cap is now the one number anthropology
// actually offers for "people you can hold a relationship with", which is a far better answer than a
// round number picked to bound an array.
export const REGISTRY_CAP = 1500;   // ⛑ ERIK 2026-09-17: 150 -> 1500. Measured before raising: 129 registry people across EVERY save combined, so nothing was being dropped yet — but a save that meets ten people a session reaches 150 in a campaign, and the cap silently forgets the earliest ones, who are the ones a player has known longest. // SNG-199/205: shared with the reconcile registry-backfill — one cap, one home
const CAPS = { registry: REGISTRY_CAP, history: 10, knownFacts: 8, skills: 6 };

export function kinFact(n) {
  if (!n || !n.kin) return null;
  const who = n.name || n.id;
  if (!who) return null;
  const rel = String(n.relationship || n.role || "").trim();
  if (n.kin === "sworn") return `${who} is sworn to you — a bond you both chose.`;
  return rel ? `${who} is family — ${rel}.` : `${who} is family.`;
}

/** SNG-333 — WHO GOES WHEN THE CIRCLE IS FULL.
 *
 *  Erik's rule, exactly: insertion order by default, and meeting someone again protects them. So the
 *  candidate is the LEAST-MET person, oldest-first among equals — which means everyone you met once is
 *  spent before anyone you met twice, and a person you keep running into is effectively permanent.
 *
 *  ⛔ KIN ARE NEVER CANDIDATES. Erik: "ones that tie to people should be saved as facts — like my
 *  player's mother, or Pell's father." Someone who is somebody's family is not an acquaintance the
 *  circle can afford to forget, whatever the arithmetic says. Returns null when everyone is protected,
 *  and the caller then refuses the newcomer rather than dropping a relative.
 *
 *  Pure over the registry. */
/** SNG-334 — THE SENTENCE A KIN TIE IS WORTH, or null if this person is not kin.
 *
 *  Erik's examples are the shape: "my player's mother", "Pell's father". A relation is a fact ABOUT THE
 *  WORLD, not a warmth score — it stays true when the score cools, when they leave, and after they die.
 *  The caller pins it (`facts.pinFact`), which is what makes it survive both the fact budget and the
 *  Dunbar circle.
 *
 *  ⛔ IT READS ONLY WHAT IS RECORDED and invents no relation — if the GM never said HOW they are kin, the
 *  fact says they are kin and nothing more. Naming someone's mother when the fiction only said "family"
 *  would be the engine writing canon, which is the one thing it must not do. */
export function evictionCandidate(reg = {}) {
  const rows = Object.values(reg).filter(n => n && n.id && !n.kin && !n.isKin);
  if (!rows.length) return null;
  rows.sort((a, b) => {
    const am = Number(a.met) || 0, bm = Number(b.met) || 0;
    if (am !== bm) return am - bm;                                   // least-met first
    return (a.firstMet?.day ?? 0) - (b.firstMet?.day ?? 0);          // then oldest-known first
  });
  return rows[0].id;
}

// SNG-108: relationship KIND + arc, orthogonal to the −10..+10 score. The score is INTENSITY; the
// bondType is the NATURE of the bond; a romantic bond additionally carries a growth STAGE tended by
// play (courting → together → committed → partner). Stage is set by GM op on a real relational beat,
// never auto-inferred, never leaping past what the score supports, and never romantic for a minor.
export const BOND_TYPES = ["platonic", "mentor", "student", "rival", "family", "romantic", "sworn"];
export const ROMANTIC_STAGES = ["courting", "together", "committed", "partner"];
const DEFAULT_STAGE_FLOORS = { courting: 2, together: 4, committed: 6, partner: 8 };

/** Fuzzy-find an existing person before ever creating a new one — the GM refers
 *  to the same human as "davan", "davan-channel-worker", or "Davan" across turns. */
/* ═════ NAME DRIFT — A NARRATOR MAY NOT RESPELL SOMEBODY THE SAVE ALREADY KNOWS ═════
 *
 * ⛔ ERIK 2026-09-28, with a screenshot of one beat: *"why does the GM sometimes spell the name 'Halfvex'?"* Because a
 * previous beat did, and the beat before it is in the prompt.
 *
 * ⛑ MEASURED: "Halfvex" sits in exactly two fields of Loki's save and they are the same text twice —
 * `activeScene.turns[0].narration` and the `lastTurn` copy of it — while "Halvex" appears 91 times, including that very
 * turn's summary, its choice labels, and its own `npcUpdates[0].name`. The model got the STRUCTURED half right and
 * drifted in the PROSE half of one generation. `gm.js` then feeds the full narration of the last three turns back into
 * every prompt, so the drift is read back and repeated, and re-stored. A single slip becomes the scene's own spelling.
 *
 * ⚠️ THE REGISTRY IS AUTHORITATIVE FOR A NAME, WHICH IS WHY THIS IS SAFE AT ALL — but only just, and the guards are the
 * whole design. Loki knows TWO Vessins (Tallow-bark, and a Long Bough courier), so a corrector that rewrote every near
 * miss would quietly merge people. Hence: one edit only, a shared opening, never a word this turn INTRODUCES as
 * somebody, and never a word that is close to two different names. Anything else is left exactly as the GM wrote it.
 */
export const NAME_DRIFT = { maxEdits: 1, minPrefix: 3, minLength: 5 };

function editDistance1(a, b) {                      // ⛑ true iff exactly one insert, delete or substitution apart
  if (a === b) return false;
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 1) return false;
  let i = 0; while (i < m && i < n && a[i] === b[i]) i++;
  let j = 0; while (j < m - i && j < n - i && a[m - 1 - j] === b[n - 1 - j]) j++;
  return (m - i - j) <= 1 && (n - i - j) <= 1;
}

/** ⛔ CCODE-975 (Aevi's P169, F399, S70): THE CHARACTER'S OWN NAME, IN THEIR OWN MOUTH. Typed "Maren Tollaway, a mapmaker", told "Marren Tollaway, a mapmaker", and
 *  "I'm Marren" the turn after, three times. The registry repair above can't see it: the same reply named somebody Ilsabet Marren Quay, so "Marren" was a name
 *  being minted. So, only where it is theirs: a word one letter off their first name, opening with the same letter, that comes before their own surname, or after
 *  "I'm", "I am", "my name is", "call me". Never a word that is the first name of somebody they know or somebody this turn brings in. → `{ text, fixed }`. Pure. */
export function correctOwnName(text, character, { others = [] } = {}) {
  const src = String(text ?? ""), parts = String(character?.name || "").trim().split(/\s+/).filter(Boolean), first = parts[0] || "", rest = parts.slice(1).join(" ");
  if (!src || first.length < 4) return { text: src, fixed: [] };
  const theirs = new Set([...Object.values(character?.npcRegistry || {}).map(p => p?.name), ...others].map(n => String(n || "").trim().split(/\s+/)[0]).filter(Boolean));
  const near = (w) => w !== first && w[0] === first[0] && !theirs.has(w) && editDistance1(w.toLowerCase(), first.toLowerCase());
  const fixed = [], put = (w) => { fixed.push({ was: w, now: first }); return first; };
  let out = src.replace(/\b(I['’]m|I am|[Mm]y name is|[Mm]y name['’]s|[Nn]ame['’]s|[Cc]all me)(\s+)([A-Z][a-z]{2,})\b/g, (m, a, sp, w) => (near(w) ? `${a}${sp}${put(w)}` : m));
  if (rest) out = out.replace(new RegExp(`\\b([A-Z][a-z]{2,})(\\s+${rest.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\b`, "g"), (m, w, tail) => (near(w) ? `${put(w)}${tail}` : m));
  return { text: out, fixed };
}

/** ⛑ EVERY NAME-WORD THIS CHARACTER KNOWS, mapped to whoever holds it — the registry first, then the shared pool for
 *  people they have met. A word is a name-word only if it opens capitalised and is long enough to be a name rather than
 *  a sentence's first word. PURE. */
export function knownNameWords(character, { content = null } = {}) {
  const out = new Map();
  // ⛔ HOLDERS ARE KEYED BY ID, NEVER BY LABEL. Keyed by name, this guard refused the very case it was built for:
  // "Halvex" answered to *"Halvex Coil"* and *"Halvex Coil, the Rewriter"*, which are ONE MAN UNDER ONE ID — the
  // registry record of the man Loki met, and the authored legend in the shared pool. A pool carries both, so counting
  // labels sees two people where there is one, and the corrector declined to correct the drift Erik actually reported.
  // ⛑ Ossivyn Tallow and Vessin Tallow-bark are two different ids, so "Tallow" is still untouchable — which is the
  // guard doing its real job rather than being defeated by its own bookkeeping.
  const labels = new Map();                                  // word → a display name, for the receipt
  const add = (n, id, label) => {
    if (typeof n !== "string") return;
    for (const w of n.split(/[\s'\u2019\u2014-]+/)) {
      if (!/^[A-Z][a-z]{3,}$/.test(w)) continue;
      if (!out.has(w)) out.set(w, new Set());
      out.get(w).add(id);
      if (!labels.has(w)) labels.set(w, label);
    }
  };
  for (const [id, p] of Object.entries(character?.npcRegistry || {})) {
    if (!p) continue;
    const label = p.name || id;
    add(p.name, id, label); add(p.trueName, id, label);
    for (const a of (Array.isArray(p.aliases) ? p.aliases : [])) add(a, id, label);
  }
  // ⛔ AND THE PEOPLE IN THE POOL THEY HAVE MET — `content.npcs` holds authored, grown (`_gen`) and shared (`_canon`)
  // records alike, and a narrator writes about all of them. Only the ones this character knows, or the vocabulary
  // becomes every name in the world and a coincidental near-miss gets "corrected" into a stranger.
  const known = new Set((character?.knownPeople || []).concat(Object.keys(character?.npcRegistry || {})));
  for (const [id, p] of Object.entries(content?.npcs || {})) if (p && known.has(id)) add(p.name, id, p.name || id);
  out.labels = labels;
  return out;
}

/** ⛔ CORRECT A NARRATOR'S ONE-CHARACTER SLIP ON SOMEBODY THE SAVE ALREADY KNOWS, and nothing else.
 *
 *  ⚠️ `introduced` is the set of names this same turn is MINTING (from its own `npcUpdates`): a brand-new person whose
 *  name happens to sit one letter from an old one is not a misspelling, and rewriting them would merge two people.
 *  Returns the text and a list of what it changed, so the caller can say so rather than edit silently. PURE. */
export function correctKnownNames(text, character, { content = null, introduced = [], vocab = null } = {}) {
  const src = String(text ?? "");
  if (!src) return { text: src, fixed: [] };
  const words = vocab || knownNameWords(character, { content });
  if (!words.size) return { text: src, fixed: [] };
  const mint = new Set();
  for (const n of introduced) for (const w of String(n || "").split(/[\s'\u2019\u2014-]+/)) if (w) mint.add(w);
  const fixed = [];
  const seen = new Map();
  const out = src.replace(/\b[A-Z][a-z]{3,}\b/g, (w) => {
    if (words.has(w) || mint.has(w)) return w;            // already a name they know, or one being minted now
    if (seen.has(w)) { const r = seen.get(w); if (r) fixed.push({ was: w, now: r.now, person: r.person }); return r ? r.now : w; }
    if (w.length < NAME_DRIFT.minLength) { seen.set(w, null); return w; }
    let hit = null;
    for (const [cand, holders] of words) {
      if (cand.length < NAME_DRIFT.minLength) continue;
      if (!editDistance1(w, cand)) continue;
      let pre = 0; while (pre < w.length && pre < cand.length && w[pre] === cand[pre]) pre++;
      if (pre < NAME_DRIFT.minPrefix) continue;
      // ⛔ AMBIGUOUS IS LEFT ALONE — a word one letter from two different names, or from a name two people share, is
      // not something a spelling rule may decide. This is the two-Vessins guard.
      if (hit || holders.size > 1) { hit = null; break; }
      hit = { now: cand, person: (words.labels && words.labels.get(cand)) || [...holders][0] };
    }
    seen.set(w, hit);
    if (!hit) return w;
    fixed.push({ was: w, now: hit.now, person: hit.person });
    return hit.now;
  });
  return { text: out, fixed };
}

// ⛔ CCODE-843 (Aevi's F245): "Ansel Orrow's mother" IS NOT ANSEL ORROW. Her id began with his, so the guess by the beginning of an id gave him her role, her age and what she said, and from
// then on the record was two people. Somebody called by whose kin they are is never the one they are kin to.
const KIN_OF = "(?:grand|step|foster-?)?(?:mother|father|mum|mam|son|daughter)|wife|husband|widow|widower|sister|brother|cousin|aunt|uncle|niece|nephew|twin|betrothed|in-law";
const KIN_SAID = new RegExp(`^\\s*(?:the\\s+)?([^,.;()]{2,40}?)(?:['’]s|s['’])\\s+(?:[^\\s,.;]+\\s+){0,3}?(${KIN_OF})\\b`, "i"), KIN_LAST = new RegExp(`\\b(?:${KIN_OF})$`, "i"), KIN_TAIL = new RegExp(`^(?:s-.+|-s-.+|-(?:[a-z]+-){0,2}(?:${KIN_OF}))$`);
/** Do these words ("Ansel's widowed mother, keeper of the small house") call somebody this person's kin? Pure. */
export function saysKinOf(words, person) {
  const whose = slugify(KIN_SAID.exec(String(words || ""))?.[1] || ""); if (!person?.name || whose === "quest") return false;
  const called = [person.name, person.fullName, person.trueName, ...(person.aliases || [])].filter(a => a && !KIN_SAID.test(a) && !KIN_LAST.test(a));   // somebody known only by whose mother they are is not the one named in it
  return called.some(a => whose === slugify(a) || whose === slugify(String(a).split(/\s+/)[0]));
}
/** One id is the other's with whose kin they are on the end: `ansel-orrow` and `ansel-orrows-mother`. */
const kinId = (a, b) => { const [short, long] = a.length < b.length ? [a, b] : [b, a]; return long.startsWith(short) && KIN_TAIL.test(long.slice(short.length)); };

export function findExistingNpc(reg, id, name = "") {
  const byId = reg[id]; if (byId && !saysKinOf(name, byId)) return byId;
  const nameNorm = slugify(name);
  const entries = Object.values(reg).filter(Boolean);
  // ⛔ 2026-09-12 (two Corvins, §176): EXACT EVIDENCE FIRST, ACROSS EVERYONE — a name or alias that IS this name, a canon-equal id —
  // and only then the id-kin guess. In one pass, in registry order, the farmer `corvin` won "Corvin Teth" by prefix ("corvin-teth"
  // starts with "corvin") before the runner, whose NAME is Corvin Teth, was ever reached: her reveal, her pronouns and her whole day
  // landed on him, and the scene record was "set right" to his pronouns every beat. A prefix is a guess; a name is a fact.
  for (const n of entries) {
    // ⛔ CCODE-423: an op for the legend Sable must not land on Loki's Sable — a person marked distinct from that id is not them
    if (id && Array.isArray(n.distinctFrom) && n.distinctFrom.some(d => canonNpcId(d) === canonNpcId(id))) continue;
    if (nameNorm && slugify(n.name) === nameNorm) return n;
    if (saysKinOf(name, n)) continue;   // CCODE-843: somebody of theirs
    // SNG-199: this module MAINTAINS `aliases` across five write sites (a renamed or re-revealed person
    // keeps their prior names) — but the matcher never READ them, so a person met again under a name the
    // registry already knew as an alias forked a second record. Match the alias ledger that was being
    // written all along. Exact slug-match only (an explicit prior name), never a lexical loosening.
    if (nameNorm && [n.fullName, ...(n.aliases || [])].some(a => a && slugify(a) === nameNorm)) return n;   // CCODE-804: …or their whole name, with the middle
    // ⛔ CCODE-514 — AND THE TRUE NAME OF A PERSON WHOSE NAME THE CHARACTER HAS NOT LEARNED. A minted person
    // carries `trueName` from the moment they exist and shows a placeholder until the fiction reveals it
    // ("Unmet yet", "the hostel-keeper"). This module WRITES `trueName` in three places and had never READ it,
    // so the instant a name was revealed the matcher compared it against the PLACEHOLDER, missed, and forked a
    // second record. ⚠️ Measured in Loki's live save: `syllogist-of-the-margins` ("Unmet yet", trueName Orla
    // Yardley) and `orla-yardley` are one woman under two ids — and the second one is the one the party offer
    // was written against, so a join landed on a person the rest of the game had never met.
    // ⛑ EXACT SLUG ONLY, exactly as the alias line above: revealing a name is a FACT, and a near-match is a guess.
    if (nameNorm && n.trueName && slugify(n.trueName) === nameNorm) return n;
    // ⛔ CCODE-421: an id this person used to go by (`rekeyPerson` keeps it) is still them — an op written against the old id finds them
    if (id && Array.isArray(n.formerIds) && n.formerIds.some(f => f === id || canonNpcId(f) === canonNpcId(id))) return n;
    // CCODE-24: bridge the `_` ↔ `-` id-convention gap. A quest/hunt-effect giver stub keys the registry by the
    // RAW content id (keeper_ilma — quests.js deliberately never slugifies content ids); a MEET keys by
    // slugify (keeper-ilma). Without a normalized compare the same person forks into two registry entries
    // (verified live in a real save), and the ally/questState marker strands on the orphan. Treat `_`≡`-`.
    if (n.id && id && canonNpcId(n.id) === canonNpcId(id)) return n;
  }
  for (const n of entries) {
    // CCODE-20: a registry entry can LACK an `id` — a quest/hunt-effect giver stub (quests.js writes
    // {name, questState} with no id). findExistingNpc runs on EVERY npcUpdate, so one id-less stub threw
    // `n.id.split(...)` and aborted the whole meet — poisoning every SUBSEQUENT person too (no name ever
    // stuck: the GM re-introduced the same character under a fresh name each turn). An id-less entry can't
    // match by id-prefix anyway (its name was already tried above), so guard both sides and skip it here.
    if (!n.id || !id) continue;
    if (saysKinOf(name, n) || kinId(n.id, id)) continue;   // CCODE-843: somebody of theirs
    const a = n.id.split("-")[0], b = id.split("-")[0];
    if (a === b && (n.id.startsWith(id) || id.startsWith(n.id) || a === id || b === n.id)) return n;
  }
  return null;
}

// CCODE-24: the ONE canonical form for comparing NPC ids across the `_` (content-id) and `-` (slugify)
// conventions — so the registry write paths (applyNpcUpdates slugify, quest-effect raw underscore,
// reconcileGeneratedNpcWithMeet raw npcId) can never fork the same person by keying differently. Module-local:
// the reads normalize; the write sites keep their own convention (quests.js deliberately keeps content ids).
// ⛑ `canonNpcId` MOVED TO namematch.js so the writing side can ask it too — it was private here, and
// quests.js (which npcs.js imports from) could not reach it without a cycle.

/** Names that are really ids ("davan_channel_worker", "millbrook.elder_woman")
 *  become readable ("Davan Channel Worker", "Elder Woman"). */
export function prettifyNpcName(name, dropTokens = []) {
  let raw = String(name || "").trim();
  // SNG-199: a descriptive CLAUSE is not a name. "Siol — Elven traveler at the Hub plaza, tall, pale
  // coat, bir" reached the name field and this function — a slug-prettifier standing where a VALIDATOR
  // should be — passed it straight through because it had a capital and no ._ , then a raw slice cut it
  // mid-word. A name is a few words, not a sentence: when the input carries a clause break (comma,
  // semicolon, a spaced dash) or runs long, keep only the leading name segment, and always clamp on a
  // word boundary (smartClamp), never a raw mid-word cut.
  if (/[,;]|\s[—–-]\s/.test(raw) || raw.split(/\s+/).length > 5) {
    raw = raw.split(/\s*[,;]\s*|\s+[—–-]\s+/)[0].split(/\s+/).slice(0, 4).join(" ").trim();
  }
  if (!/[._]/.test(raw) && /[A-Z]/.test(raw)) return smartClamp(raw, 60); // already human-shaped
  const words = raw.split(/[._\-\s]+/).filter(w => w && !dropTokens.includes(w.toLowerCase()));
  if (!words.length) return smartClamp(raw, 60);
  return smartClamp(words.map(w => w[0].toUpperCase() + w.slice(1)).join(" "), 60);
}

/** ⛔ R24 (ERIK 2026-09-01) — THE ROMANCE GATE. "You can't romance until you know the sex… If there is no
 *  sex it's not romanceable."
 *
 *  ⚠️ ABSENCE IS A HARD EXCLUSION, NOT A MISSING VALUE TO BE FILLED IN LATER. That is the whole safety
 *  property: a companion who is a constellation of motes has no sex, and is therefore non-romanceable
 *  with nothing authored to exclude them. ⛔ The gate NEVER infers one (SNG-143) and never falls back to
 *  `gender` — gender is how a person presents, it is player-correctable, and correcting a RENDERING must
 *  not quietly change who may be romanced.
 *
 *  Three things must all hold, and each answers a different question:
 *    `sex`             — is there one at all? (R24)
 *    `romanceEligible` — has the person been opted IN? (Aevi's authoring; absent ⇒ no)
 *    not a minor       — the existing `_gen.romanceEligible === false` marker (generate.js:450)
 *
 *  Returns { ok, why } so a refusal can be shown rather than a person silently vanishing from a list. */
const SEXES = { male: "male", female: "female" }, GENDERED = { man: "male", male: "male", woman: "female", female: "female" };
/** ⛔ CCODE-960 (§30e): the sex the gate reads. The one on record; for somebody whose sex is "none", the GENDER on record, because Erik ruled
 *  (R24, `po/RULING_sex_set_at_generation.md`): "I never said you couldn't romance an opposite gender construct." Never pronouns, never a guess.
 *  A missing sex still stands in for nothing. → { sex } or { why }. Pure. */
/** CCODE-961 (§29, §34.1 point 8). How somebody fell in play: the day and the place always; the killer when the GM names one,
 *  "you" being the character (their id and name, for the worlds that never met them). Pure. */
export function fellInPlay(n, u = {}, ctx = {}, character = null, reg = {}) {
  const by = String(u.killedBy ?? "").trim();
  const you = by && (/^(you|the character|me)$/i.test(by) || (character?.name && by.toLowerCase() === String(character.name).toLowerCase()));
  const other = by && !you ? (reg[slugify(by)] || Object.values(reg || {}).find(x => x?.name && String(x.name).toLowerCase() === by.toLowerCase()) || null) : null;
  return { day: ctx.worldDay ?? ctx.day ?? null, placeId: ctx.locationId ?? null,
    ...(you ? { killerId: character?.id ?? null, byCharacter: character?.name ?? null } : other && other.id !== n?.id ? { killerId: other.id } : {}) };
}

export function sexForRomance(p) {
  const sex = p?.sex == null ? null : String(p.sex).trim().toLowerCase();
  if (SEXES[sex]) return { sex: SEXES[sex] };
  if (sex === "none") { const g = GENDERED[String(p?.gender || "").trim().toLowerCase()]; return g ? { sex: g, by: "gender" } : { why: "they have no sex and no gender on record; this is an answer, not a blank" }; }
  return { why: sex ? `their sex on record ("${smartClamp(sex, 20)}") isn't one the gate reads` : "their sex was never set — the game excludes rather than guesses" };
}
/** ⛔ CCODE-960 (§30d, §30e; Erik, 12-16: "yes to all three, proceed with your builds"): AN ADULT MET IN PLAY IS OPEN TO ROMANCE BY DEFAULT, once their sex
 *  is known and they aren't family. The record has to say they are an adult: an age of 18 or more, or an authored `romanceEligible: true`. An authored
 *  `false` closes it (86 people in the content say so), and so does the minor marker. With `character`, the two have to be of opposite sexes (R24),
 *  and the character's own sex has to be on record. `authored`: the content's record of this person, when there is one. Pure. */
/** ⛔ CCODE-1130 (Erik, 12-18: "Aevi takes her shape at bond rank 3 for Aevi style companions"): THE SHAPE A PERSON IS IN, for this character. A shape
 *  given in play wins (`shape`); else a record that takes one at a bond (`shapeAt: { bond, shape }`) is in it once the character's bond with them, or with
 *  the companion that is part of them (`companionId`, the legend's side of the link `legendId` makes), reaches that bond. Pure. */
export function shapeNow(person, character = null, { authored = null } = {}) {
  if (person?.shape) return String(person.shape);
  const at = person?.shapeAt ?? authored?.shapeAt; if (!at?.shape || at.bond == null) return null;   // CCODE-1132: `bond` is the stage's, set at load
  const ids = [person?.id, person?.companionId ?? authored?.companionId].filter(Boolean);
  const bond = Math.max(0, ...ids.map(id => Number(character?.companionBonds?.[id]) || 0));
  return bond >= (Number(at.bond) || 0) ? String(at.shape) : null;
}
export function romanceable(person, character = null, { authored = null } = {}) {
  if (!person) return { ok: false, why: "no one" };
  if (/^dead/i.test(String(person.status || ""))) return { ok: false, why: "they are dead" };
  const s = sexForRomance(person); if (!s.sex) return { ok: false, why: s.why };
  // ⚠️ THE MINOR MARKER IS ALREADY WRITTEN AT GENERATION and is a REFUSAL, never a permission —
  // `_gen.romanceEligible === false` means minor. Its absence says nothing either way.
  if ((person._gen && person._gen.romanceEligible === false) || isMinorSubject(person)) return { ok: false, why: "not an adult" };
  // ⛔ CCODE-1127 (Erik, 12-18: "She can be romanced once she takes her woman shape"): a record that names the shape romance waits for is refused in
  // any other. Aevi is a constellation of motes until she takes hers: at bond 3 with her (CCODE-1130, `shapeNow`).
  const shape = person.romanceShape ?? authored?.romanceShape;
  if (shape && shapeNow(person, character, { authored }) !== shape) { const she = /^she/i.test(String(person.pronouns || "")), he = /^he/i.test(String(person.pronouns || ""));
    return { ok: false, why: `not until ${she ? "she takes her" : he ? "he takes his" : "they take their"} ${shape} shape` }; }
  const said = person.romanceEligible ?? authored?.romanceEligible;
  if (said === false) return { ok: false, why: "not open to romance" };
  const years = person.age == null || person.age === "" ? NaN : Number(person.age);
  if (said !== true && !(years >= ADULT_YEARS)) return { ok: false, why: "nothing on record says they are an adult (no age yet)" };
  if (person.kin === "family" || person.bondType === "family") return { ok: false, why: "they are family" };
  if (character) {
    const mine = SEXES[String(character.sex ?? "").trim().toLowerCase()];
    if (!mine) return { ok: false, why: `${character.name || "the character"}'s own sex isn't on record yet` };
    if (mine === s.sex) return { ok: false, why: "romance is between a man and a woman only" };
  }
  return { ok: true, why: null };
}
/** ⛔ CCODE-968 (Erik, 12-17 06:52, Aevi's Q51 point 3: "People in play ate open to be romanced. It would be difficult for many that are already married or
 *  with someone though"): WHO SOMEBODY IS ALREADY WITH, from what the record says and nothing it guesses. In order: what play recorded (`with`, from the
 *  storyteller's npcUpdates; "" or absent says nobody), what the content wrote (`with`), and an authored tie (`kin` lines, `relationships`) that names a
 *  husband, wife, spouse, partner or betrothed. A tie that is over (late, widowed, lost, former, dead) or a partner in work is nobody. → { with, by } or null. Pure. */
const SPOUSE_WORDS = /\b(wife|husband|spouse|married|wed|betrothed|fianc[ée]e?|partner|sweetheart|lover)\b/i;
const TIE_OVER = /\b(late|widow\w*|lost|former|ex|dead|died|mourn\w*|once)\b|\b(business|trading|sparring|work|working)\s+partner/i;
export function withSomeone(person, { authored = null } = {}) {
  if (!person) return null;
  if (typeof person.with === "string") return person.with.trim() ? { with: person.with.trim(), by: "the story" } : null;
  const a = authored || {};
  if (typeof a.with === "string" && a.with.trim()) return { with: a.with.trim(), by: "the record" };
  const lines = [...(Array.isArray(a.kin) ? a.kin.map(k => (typeof k === "string" ? k : k?.line || "")) : []),
    ...(a.relationships && typeof a.relationships === "object" ? Object.values(a.relationships).map(v => (typeof v === "string" ? v : "")) : [])];
  const tie = lines.find(l => SPOUSE_WORDS.test(l) && !TIE_OVER.test(l));
  return tie ? { with: smartClamp(String(tie).trim(), 80), by: "the record" } : null;
}
/** ⛔ CCODE-968: A ROMANTIC STAGE'S FLOOR. With somebody who is already with someone it is half again as high (`rules.bond.withSomeone.floorScale`, 1.5),
 *  to the top of the scale (10), so it is hard and never barred. Pure. */
export function stageFloor(stage, { rules = null, taken = false } = {}) {
  const floors = rules?.bond?.stageFloors || DEFAULT_STAGE_FLOORS, base = Number(floors[stage] ?? 0);
  if (!taken) return base;
  const k = Number(rules?.bond?.withSomeone?.floorScale ?? 1.5);
  return Math.min(10, Math.ceil(base * (k > 0 ? k : 1.5)));
}
/** ⛔ SNG-556 — THE GATE HAD NOTHING TO READ. Erik: "you just need an age for any NPC to be the gate." ⚑ MEASURED
 *  THE HOUR HE SAID IT: of 53 known people across his two live saves, ZERO carried a recorded age. So the gate was
 *  real and universally unanswered, and every adult-only decision fell through to reading prose — which is exactly
 *  how "a young woman in her mid-teens" came to be nobody's problem.
 *
 *  ⛑ SO THE PROMPT ASKS. Not for everyone at once — for the handful in the scene or closest to the player, because a
 *  list of forty names is a list nobody fills in. ⚠️ IT ASKS, IT DOES NOT GUESS: nothing here writes an age, and a
 *  person whose age is unknown stays protected by the conservative text check until a real number arrives.
 *  Returns a prompt line, or null when everyone nearby has one. */
/** CCODE-1146 (Aevi's Q67, D): what the game decided about somebody it made is on their own record, and the people list had neither their age nor where they live, so the storyteller was asked for an age the
 *  game already knew. Taken over where the list says nothing. */
export function takeOwnRecord(character) {
  const gen = character?.generated?.npc || {};
  for (const [id, n] of Object.entries(character?.npcRegistry || {})) { const g = n && gen[id]; if (g) for (const k of ["age", "sex", "homeLocation"]) if (g[k] != null && n[k] == null) n[k] = g[k]; }
}
export function agesMissingForGM(character, { sceneNpcNames = [], limit = 6 } = {}) {
  const reg = character?.npcRegistry || {};
  takeOwnRecord(character);
  const near = new Set(sceneNpcNames.map(n => String(n || "").toLowerCase()));
  const rank = (n) => (near.has(String(n.name || "").toLowerCase()) ? 0 : 1);
  const live = Object.values(reg).filter(n => n && n.status !== "dead" && n.status !== "departed");
  const order = (a, b) => rank(a) - rank(b) || (b.relationship ?? 0) - (a.relationship ?? 0);
  const noAge = live.filter(n => ageGateGap(n).length).sort(order).slice(0, limit);
  // ⛔ SNG-558 — THE SECOND UNANSWERED GATE, AND IT IS THE ONE ERIK'S STORY NEEDS. R24: "you can't romance until you
  // know the sex... if there is no sex it's not romanceable", and ABSENCE IS A HARD EXCLUSION by design — the right rule,
  // because a being of motes has no sex and needs nothing authored to exclude them. ⚡ MEASURED: `sex` is recorded for
  // 6 of 54 people across two live saves, so 48 are excluded from romance by a field NOTHING EVER ASKED FOR. A gate
  // whose answer nobody collects is not a gate, it is a wall. ⚠️ It is asked for, never inferred (SNG-143).
  // ⛔ CCODE-467: THROUGH `sexUnsaid`, so a record carrying "unknown" surfaces. It passed `n.sex == null` and
  // was therefore invisible to the one line that asks for the answer — Veln's trap, on the field that gates.
  const noSex = live.filter(n => sexUnsaid(n)).sort(order).slice(0, limit);
  const lines = [];
  if (noAge.length) lines.push(`NO RECORDED AGE — age is the gate for every adult-only interaction: ${noAge.map(n => n.name || n.id).join(", ")}. `
    + `Emit npcUpdates {"op":"update","npcId":…,"age":N} with a number. ADULT IS 18. Give a grown person a grown person's age; never describe an adult in teenage terms.`);
  if (noSex.length) lines.push(`NO RECORDED SEX — and without it a person can never be romanced, whatever the story does: ${noSex.map(n => n.name || n.id).join(", ")}. `
    + `Emit npcUpdates {"op":"update","npcId":…,"sex":"male|female|none"}. Use "none" for a being that has none — that is a real answer, not a blank. Set it from what the fiction has already shown; do not invent a change.`);
  return lines.length ? lines.join(String.fromCharCode(10)) : null;   // (a literal newline; an escape here has been eaten twice today)
}

/** ⛔ CCODE-421 — THE AUTHORED PERSON A NAME BELONGS TO: a figure the world already knows (a legend, an authored person), never a record
 *  the game grew (`_gen`) or the shared world carried (`_canon`). STRICT: the whole name, or the name before its epithet — "Halvex Coil,
 *  the Rewriter" answers to "Halvex Coil" — never a first name alone, which is how two real people named Vessin stay two. ⚠️ AND ONLY
 *  WHEN ONE RECORD HOLDS THE NAME: content authors two Wrens (a child and an odd one) and holds Mara Wells twice, and a name two records
 *  answer to is ambiguous — it joins nobody. ⛔ CCODE-423 — AND ONE WORD IS NOT IDENTITY. Erik: Loki's Sable "is not the legend... she is
 *  someone pursuing the deep dark" — so a single name joins nobody on its own; a full name ("Halvex Coil") is a person. The one-word joins
 *  Erik did rule (Cellaceron's Aevi, Usnea's Fendt) were made by his word, in reconcile 68. → { id, record } or null. Pure. */
export function authoredPersonNamed(name, npcs = {}) {
  const want = normName(name);
  if (!want || !want.includes(" ")) return null;
  const hits = [];
  for (const [id, r] of Object.entries(npcs || {})) {
    if (!r || r._gen || r._canon || !r.name) continue;
    if (want === normName(r.name) || want === normName(String(r.name).split(",")[0])) hits.push({ id, record: r });
  }
  return hits.length === 1 ? hits[0] : null;
}

/** ⛔ CCODE-421 — ONE PERSON, ONE ID. Erik (2026-09-18, on Loki's Halvex): "keep Loki's play as canon AND adapt the authored legend to
 *  explain it" — the man at Loki's side IS Halvex Coil, so he must be ONE record: the world's (`halvex_coil` — his wound, his arcs, his
 *  tenure) and Loki's (the meetings, the bond, the portraits) under one id. Moves every reference across the whole character — the
 *  registry key and record, and anything that names them by EXACT id (company, bands, holds, codex, gallery, jobs, world-state maps), the
 *  portrait keys (`npc:<id>`, `figure:whois-<id>` — any kind) and a picture's subject (`whois-<id>`) — and keeps the old id on `formerIds` so an op that still
 *  says it finds them. ⚠️ Exact ids and keys only: prose is never rewritten, and a seed label that merely CONTAINS the id is a label.
 *  Refuses when the new id is already somebody else's record. Mutates `character`. → { ok, moved } or { ok: false, why }. */
export function rekeyPerson(character, fromId, toId) {
  const reg = character?.npcRegistry || {};
  if (!fromId || !toId || fromId === toId) return { ok: false, why: "nothing to move" };
  if (!reg[fromId]) return { ok: false, why: "no such person" };
  if (reg[toId] && reg[toId] !== reg[fromId]) return { ok: false, why: "that id is already someone else's record" };
  const pairs = new Map([[fromId, toId], [`whois-${fromId}`, `whois-${toId}`]]);
  // a portrait key is `<kind>:<subject>` — `npc:<id>`, `figure:whois-<id>` — whatever the kind, the subject is what moves
  const keyFor = (k) => {
    if (pairs.has(k)) return pairs.get(k);
    const at = k.indexOf(":");
    if (at > 0 && pairs.has(k.slice(at + 1))) return k.slice(0, at + 1) + pairs.get(k.slice(at + 1));
    return null;
  };
  let moved = 0;
  const walk = (o, depth = 0) => {
    if (!o || typeof o !== "object" || depth > 14) return;
    if (Array.isArray(o)) {
      for (let i = 0; i < o.length; i++) {
        if (typeof o[i] === "string" && pairs.has(o[i])) { o[i] = pairs.get(o[i]); moved++; } else walk(o[i], depth + 1);
      }
      return;
    }
    for (const k of Object.keys(o)) {
      let key = k;
      const to = keyFor(k);
      if (to && !(to in o)) { key = to; o[key] = o[k]; delete o[k]; moved++; }
      const v = o[key];
      if (typeof v === "string" && pairs.has(v)) { o[key] = pairs.get(v); moved++; } else walk(v, depth + 1);
    }
  };
  walk(character);
  const n = character.npcRegistry[toId];
  n.id = toId;
  n.formerIds = [...new Set([...(Array.isArray(n.formerIds) ? n.formerIds : []), fromId])];
  return { ok: true, moved };
}

/** ⛔ CCODE-748 (Aevi's F26) — NAMED IS NOT MET. Quill named three people in Vell's room and all three stood under "Who's here", each with a
 *  button asking them to travel. A person is here when the beat's own cast says so; `heardOf` marks one who has only been talked about. A record
 *  older than the mark is read from its own history: nothing between you, and every line of it says somebody else named them. */
export function heardOnly(n) {
  if (!n || n.heardOf === false) return false;
  if (n.heardOf) return true;
  const h = Array.isArray(n.history) ? n.history : [];
  return !Number(n.relationship) && !n.bondType && h.length > 0 && h.every(x => /^\[d[^\]]*\]\s*(?:named|mentioned|spoken of) by\b/i.test(String(x)));
}
/** ⛔ CCODE-815 (Aevi's F208) — "NAMED BY ILSE; NOT YET MET" was written the day somebody was first spoken of, and it stayed on their page after three tellings face to face. Their description as it reads now; what is kept isn't changed. Pure. */
export const describedNow = n => { const d = String(n?.description || ""); return heardOnly(n) ? d : d.replace(/(^|[.;,:(–—-])\s*(?:(?:still|but|and) )?not (?:yet met|met yet|yet been met|been met yet)(?: in person)?\)?(?=\s*(?:[.;,]|$))/gi, "").replace(/\(\s*$/, "").trim(); };
const NOT_A_GIVEN_NAME = /^(?:the|a|an|of|and|old|young|lord|lady|ser|sir|captain|elder|master|mistress|warden|clerk|keeper|guard|scout|runner|man|woman)$/i;
/** Is this person in the beat's cast? By any part of a name they go by, or by the role the cast calls them until a name is learned. */
export function inCast(n, names = []) {
  const words = [n?.name, ...(n?.aliases || [])].flatMap(s => String(s || "").toLowerCase().split(/[^\p{L}'’-]+/u)).filter(w => w.length > 2 && !NOT_A_GIVEN_NAME.test(w));
  const role = String(n?.role || "").toLowerCase().split(/[,;(—]/)[0].replace(/^(?:the|a|an)\s+/, "").trim();
  return names.some(s => {
    const l = String(s || "").toLowerCase(), parts = l.split(/[^\p{L}'’-]+/u);
    return words.some(w => parts.includes(w)) || (role.length > 3 && l.replace(/^(?:the|a|an)\s+/, "").trim() === role);
  });
}

/** ⛔ CCODE-821 (Aevi's F221 / P75) — HERE, NAMED, DOING SOMETHING, AND ON NO RECORD. Pell Anselm was named by Carol, met, talked to for four beats and promised two scrip, and the GM never sent the "meet" its own rule asks for: no page, no "who is this?", and a
 *  promise owed to nobody with an id. So the beat's own cast is read against the record: somebody the GM lists as present, by a name of their own, whom the telling shows doing or saying something, and whom nobody here knows. They get the plainest record there
 *  is, through the same door as any other meeting, so a name the record already knows is still asked about and not doubled. `notPeople`: companions, players' characters, and anybody else who has a record somewhere that isn't this one. → ops. Pure. */
const sameFolk = (a, b) => { const x = normName(String(a || "")), y = normName(String(b || "")); return !!x && !!y && (x === y || x.split(" ").every(w => y.split(" ").includes(w)) || y.split(" ").every(w => x.split(" ").includes(w))); };
const ROLE_FIRST = /^(?:the|a|an|old|young|big|little|master|mistress|mother|father|brother|sister|captain|warden|keeper|elder|ser|sir|lady|lord|dame)\s+/i;
export function metUnwritten(character, { scene = null, narration = "", notPeople = [], named = [] } = {}) {
  const reg = Object.entries(character?.npcRegistry || {}).filter(([, n]) => n?.name).map(([id, n]) => ({ ...n, id: n.id || id })), told = String(narration || ""), asked = (character?.worldState?.heldMeets || []).map(h => normName(h?.name || ""));
  const first = s => normName(String(s || "").replace(ROLE_FIRST, "").split(/\s+/)[0]), others = new Set([character?.name, ...notPeople].filter(Boolean).map(first).filter(Boolean)), made = Object.entries(character?.generated?.npc || {}), out = [];
  const present = Array.isArray(scene?.npcsPresent) ? scene.npcsPresent : [], said = new Set(named.map(n => normName(n)));   // CCODE-822: `named`: people the GM's own tags call new. One who isn't in the scene has been spoken of
  for (const p of [...present, ...named.filter(n => !present.some(q => sameFolk(typeof q === "string" ? q : q?.name, n))).map(n => ({ name: n, away: true }))]) {
    const name = String((typeof p === "string" ? p : p?.name) || "").replace(/\s*\([^)]*\)\s*$/, "").trim(), bare = name.replace(ROLE_FIRST, "").trim(), words = bare.split(/\s+/);
    if (!bare || /\d/.test(bare) || words.length > 4 || !words.every(w => /^\p{Lu}/u.test(w) || /^(?:of|the|de|von|and|du|la)$/.test(w)) || !/^\p{Lu}[\p{L}'’-]+$/u.test(words[0]) || /^(?:the|old|young)\s+\p{Ll}/u.test(name) || isPlaceholderName(bare)) continue;
    if (others.has(first(name)) || asked.includes(normName(name)) || findExistingNpc(character.npcRegistry || {}, slugify(name), name) || seatOf(name, reg)) continue;
    // the telling has them do it: "Pell stops stirring", "Pell's eyes flick up", or their name in a line where somebody speaks
    const by = words.filter(w => w.length > 2 && /^\p{Lu}/u.test(w)).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    if (!said.has(normName(name)) && (!by || !(new RegExp(`(?<![\\p{L}])(?:${by})(?:['’]s\\s+\\p{Ll}+)?\\s+(?:\\p{Ll}+ly\\s+)?\\p{Ll}+(?:s|ed)(?![\\p{L}])`, "u").test(told) || new RegExp(`[”"][^”"\\n]{0,60}(?<![\\p{L}])(?:${by})(?![\\p{L}])`, "u").test(told)))) continue;
    const was = made.find(([, g]) => g?.name && normName(g.name) === normName(name));
    out.push({ op: "meet", npcId: was ? was[0] : slugify(name), name, here: !p?.away, ...(p?.away ? { note: "named in a telling" } : typeof p === "object" && p?.state ? { note: smartClamp(String(p.state), 160) } : {}) });
  }
  return out.slice(0, 2);
}
/** …and the GM is asked, on that person's own line, for what only it can say. Somebody in the scene with neither a role nor a description has been put on record by the game. Pure. */
const thinly = n => (!n.role && !n.description && !heardOnly(n) ? ` ⛔ YOU HAVE NEVER SAID WHO THIS IS. The game put them on record because they were in your telling. Send npcUpdates {op:"update", npcId:"${n.id}"} this beat with their role, a description, gender and pronouns, and age.` : "");

/** CCODE-843: what was written to somebody's record and is about their kin ("Ansel Orrow", role "Ansel's widowed mother, keeper of the small house") is put to a record of that person's own, named by the
 *  words that were used. An op about nobody's kin comes back as it was. Pure. */
export function ofTheirKin(reg, u) {
  if (!u || u.sameAs) return u;
  const n = reg?.[slugify(u.npcId || u.name || "")]; if (!n) return u;
  const words = [u.name, u.revealName ? "" : u.role].find(w => saysKinOf(w, n)); if (!words) return u;
  const [, , kin] = KIN_SAID.exec(words), known = Object.values(reg).find(p => p && p !== n && [p.name, p.role].some(w => saysKinOf(w, n) && KIN_SAID.exec(w)[2].toLowerCase() === kin.toLowerCase()));
  if (known) return { ...u, npcId: known.id, name: known.name };   // they have a record already, under whatever it calls them
  const label = KIN_SAID.exec(words)[0].trim(), role = saysKinOf(u.role, n) ? String(u.role).split(/[,;]\s*/).slice(1).join(", ") || String(u.role) : u.role;
  return { ...u, op: "meet", npcId: label, name: label, ...(role ? { role } : {}) };
}
/** …and a record that already carries one gives it up: the role says whose kin they are, and it is their own. An age that came with it goes too where the record still says they are young. Returns who was set
 *  right. Once done there is nothing left to find. Changes the records. */
export function repairKinRoles(character) {
  const fixed = [];
  for (const n of Object.values(character?.npcRegistry || {})) {
    if (!n?.role || !saysKinOf(n.role, n)) continue;
    fixed.push({ id: n.id, name: n.name, role: n.role });
    n.role = ""; delete n.roleSince;
    if (Number(n.age) >= 40 && /\b(?:young|youth|boyish|girlish)\b/i.test(n.description || "")) n.age = null;
  }
  return fixed;
}

export function applyNpcUpdates(character, updates = [], ctx = {}) {
  character.npcRegistry = character.npcRegistry || {};
  const reg = character.npcRegistry;
  // ⛑ SNG-664 §2.2 — the questions this pass could not answer, for the GM to answer next beat. Cleared and rebuilt
  // each pass, so a question answered stops being asked.
  const ws664 = (character.worldState = character.worldState || {});
  const held664 = [], asked664 = [];
  for (const written of (updates || []).slice(0, 5)) {
    const u = ofTheirKin(reg, written);
    let id = u.npcId ? slugify(u.npcId) : slugify(u.name || "");   // ⛔ CCODE-421: `let` — a met authored person takes the authored id
    if (!id) continue;
    // ✅ SNG-664 §2.2 — `sameAs` IS THE GM ANSWERING THE QUESTION, and it outranks the matcher: the model has just
    // told us which person this is. ⚠️ If a separate record already exists under the op's own id, the two are folded
    // through the ONE merge writer rather than left as the pair this whole spec exists to prevent.
    let sameAs664 = null;
    if (u.sameAs) {
      const wanted = canonNpcId(String(u.sameAs));
      sameAs664 = findExistingNpc(reg, wanted, "") || Object.values(reg).find(x => x && canonNpcId(x.id || "") === wanted) || null;
      if (sameAs664 && canonNpcId(sameAs664.id || "") !== canonNpcId(id)) {
        const mine = reg[id] || Object.values(reg).find(x => x && canonNpcId(x.id || "") === canonNpcId(id));
        if (mine && mine !== sameAs664) {
          try { mergePeople(character, sameAs664.id, mine.id, { why: "the GM said they are the same person", day: ctx.day ?? null }); } catch { /* a merge never blocks a meet */ }
        }
        id = sameAs664.id;
      }
    }
    let n = sameAs664 || findExistingNpc(reg, id, u.name || "");
    if (!n) {
      // only a "meet" may create a person; updates for unknown people are dropped
      // (this is what let the legacy path spawn duplicate id-named entries)
      if (u.op && u.op !== "meet") continue;
      // ⛔ SNG-664 §2.2 — KNOWN BEFORE NEW. Before a stranger is minted, ask whether the registry already holds them.
      // ⚠️ MEASURED over Loki's 190 pairs: an OFFICE match (the same role or title, word for word, naming somebody the
      // world knows — or two rare office words plus a shared master) caught the pair Erik hit and held ONE pair that is
      // two people; a LIKENESS match (five rare words of description) caught the other pair and would hold three. So an
      // office match HOLDS the op and a likeness is only a question: holding a meet on a 3-in-190 guess would stop the
      // world building, which is worse than a duplicate the player can now fix in one click.
      if (!u.sameAs && !(Array.isArray(u.distinctFrom) && u.distinctFrom.length)) {
        let maybe = [];
        try {
          maybe = perhapsTheSame(character, { id, name: u.name, role: u.role, title: u.title, description: u.description },
            { npcs: ctx.npcs || {}, powers: ctx.powers || [], places: Object.values(ctx.entities?.places || {}) });
        } catch { maybe = []; }                       // a reader that throws must never lose a meet
        const strong = maybe.filter(c => c.strength === "office");
        if (strong.length) {
          held664.push({ op: u, id, name: u.name || id, candidates: strong.map(c => ({ id: c.id, name: c.name, why: c.why })), day: ctx.day ?? null });
          continue;                                   // ⛔ NOT MINTED. The question is put to the GM instead.
        }
        if (maybe.length) asked664.push({ id, name: u.name || id, candidates: maybe.map(c => ({ id: c.id, name: c.name, why: c.why })), day: ctx.day ?? null });
      }
      // SNG-333 — ⛔ EVICT, DO NOT REFUSE. This used to `continue`, so once you knew 40 people you could
      // never meet anyone again — the comment said "keep the people who matter" while the actual rule was
      // insertion order, which is not the same thing and is not what anybody wants.
      //
      // Erik's rule: insertion order as the DEFAULT, but a second meeting protects you. So the person who
      // goes is the least-met, oldest-first among equals — and anyone you have met more than once outlives
      // everyone you met exactly once. ⛔ KIN ARE NEVER EVICTED: a tie is saved as a FACT (SNG-334) and the
      // person it names is not a passing acquaintance.
      if (Object.keys(reg).length >= CAPS.registry) {
        const goner = evictionCandidate(reg);
        if (!goner) continue;                  // everyone left is protected — refuse rather than drop kin
        delete reg[goner];
      }
      // ⛔ SNG-431 §1 — THE GM PATH GOES THROUGH THE NAMER. It wrote whatever the model put in the field,
      // and the model writes disclaimers: "Boy (name unknown)", "Unknown farmer", "Unknown (east bank
      // traveler)". `prettifyNpcName` is a slug-prettifier standing where a validator should be — it passes
      // those straight through because they have a capital and no `._`.
      //
      // ⚠️ AND AN UNNAMED PERSON IS LEGITIMATE (Aevi). So this does NOT invent a name — inventing one for
      // someone the fiction deliberately left anonymous is worse than the disclaimer. It keeps the
      // DESCRIPTIVE words as a label and sets `nameUnknown`, which `nameOf` in names.js has read since
      // SNG-111 and which nothing has ever written: a reader with no writer, closed here. `setNpcName`
      // still overwrites the label the moment the player learns the real name.
      // ⛔ CCODE-462 — THE POOLS, WHICH THIS CALL HAS NEVER PASSED. `personName` reads `pools ? mintedName(…) : null`,
      // so the minting limb has been unreachable from the one door that creates a person in play: the namer could
      // only ever relabel, never name. ⚠️ `nameUnknown` appeared in ZERO of 128 live records, and names.js already
      // said why — "a reader with no writer, the fourth door again". Both halves are closed now: the detector sees
      // a role in the name field, and the pools make a real name available the moment it does.
      let n0CompletedWith = null;
      const own797 = notBorrowed(String(u.name || ""), Object.values(reg).filter(x => x && !x.nameUnknown).map(x => x.name), { about: [u.role, u.title, u.description, u.note].filter(Boolean).join(" . "), told: ctx.told || "" });   // CCODE-797 (F179)
      const first = personName({ proposed: prettifyNpcName(own797 || id), role: u.role, max: 60, tradition: ctx.homeTradition || null,   // CCODE-795: from the people of the place, not the eight names everybody shares
        pools: ctx.rules?.mintedNames || null, taken: Object.values(reg).map(x => x?.trueName || x?.name).filter(Boolean),
        nameNotYetLearned: true });
      // ⛔ SNG-638 N2 — AND WHAT THE NAMER REPORTS IS READ. `personName` now says when it completed a
      // one-word name that was already somebody else's, and when it could not. A flag nothing reads is the
      // fourth door, so both land on the record and in the log: `nameCompleted` is why this person is
      // "Maren Estry" rather than a second Maren, and `duplicateGiven` is the honest admission that the
      // surname pool ran out — eight entries, and nothing invents a ninth.
      if (first.completedWith) {
        n0CompletedWith = first.completedWith;
        console.log(`[names] "${u.name}" was already somebody's name here — completed to "${first.name}", so the two are not one person`);
      }
      if (first.duplicateGiven) {
        console.warn(`[names] "${first.name}" repeats a given name already met and the surname pool is spent — rules.mintedNames needs a family pool`);
      }
      // ⛔ CCODE-421: a person met under an AUTHORED person's name is that person — keyed by their authored id, so the world's record of
      // them and yours are one. Four saves met Mara Wells as `mara-wells` while the world knew her as `water_keeper`.
      const authoredMet = !first.nameUnknown && ctx.npcs ? authoredPersonNamed(first.name, ctx.npcs) : null;
      if (authoredMet && !reg[authoredMet.id]) id = authoredMet.id;
      n = reg[id] = {
        id,
        name: first.name,
        nameUnknown: first.nameUnknown || undefined,
        // ⛔ THE NAME THE WORLD KNOWS, whether or not this character does — Erik's ruling. GM-EYES: the registry
        // block hands it to the GM under the same discipline as any other unearned truth, so the fiction stays
        // consistent about who this person is and can reveal it when the player earns it.
        trueName: first.trueName || undefined,
        role: String(u.role || "").slice(0, 100),
        // ⛔ SNG-638 N5 — THE OFFICE AND THE WHOLE NAME, both stored at the door that creates a person.
        // ⚠️ A `title` is NOT a `role`. A role is what they do ("hostel-keeper"); a title is what they are
        // CALLED by it ("Councilor of Millbrook"), and it is what keeps a second Maren a different person.
        // The GM block below reads it back so an office is never re-invented halfway through a campaign.
        title: u.title ? smartClamp(String(u.title), 80) : undefined,
        // ⛑ SNG-638 N2: WHY this person's name is longer than the GM wrote — kept so a surface can explain
        // it and so a later pass never "tidies" the family name back off.
        nameCompleted: n0CompletedWith || undefined,
        duplicateGiven: first.duplicateGiven || undefined,
        // ⛑ `fullName` is given-middle-family when the fiction gave one. What the player HEARS stays `name`;
        // this is the record's own answer to "which Maren", and it is why the reuse guard can be strict.
        // ✅ CCODE-487 — AND THE ENGINE CAN FILL IT NOW (SNG-639). This took the fiction's `fullName` or nothing,
        // because there were no `family` or `middle` pools to mint one from; a person the ENGINE named had a
        // spoken name and no whole name behind it. The fiction's wins where it gave one — an author's name for
        // somebody beats a drawn one — and otherwise the namer's whole name is kept.
        fullName: u.fullName ? prettifyNpcName(String(u.fullName).slice(0, 80))
          : (first.fullName && first.fullName !== first.name ? prettifyNpcName(String(first.fullName).slice(0, 80)) : undefined),
        description: smartClamp(String(u.description || ""), 600), // SNG-152: model prose — word boundary, generous
        firstMet: { locationId: ctx.locationId || null, day: ctx.day ?? null, worldDay: worldDayFor(ctx) },
        mintedWorldDay: worldDayFor(ctx),   // ⛔ CCODE-878: the day they came to be, which a later first meeting (one only heard of, then met) does not move
        relationship: 0,
        history: [],
        knownFacts: [],
        skillsObserved: [],
        status: "active",
        // ⛔ R24 (ERIK 2026-09-01) — SEX IS SET AT GENERATION, AND IT IS NOT `gender`.
        //   "You can't romance until you know the sex, so rather than leave sex runtime determined it
        //   needs to be SET upon PC/NPC generation. If there is no sex it's not romanceable."
        //
        // ⚠️ TWO FIELDS, TWO JOBS, AND THEY MUST NOT COLLAPSE INTO ONE:
        //   `sex`     — set once, here, at mint. CANONICAL. The romance gate reads this and nothing else.
        //   `gender`/`pronouns` — how a person presents and is addressed. The GM writes them, the player
        //   corrects them (correctNpcGender), and they gate NOTHING.
        //
        // ✅ Keeping them apart is what lets a person present differently from how they were generated,
        // and it means correcting a RENDERING never silently changes who may be romanced.
        // ⛔ NEVER INFERRED (SNG-143). Absent stays absent — and absent is a HARD EXCLUSION, which is the
        // right value for a being that HAS no sex, not an omission waiting to be filled in.
        // ⛔ CCODE-467 — THE CREATE DOOR DID NOT CLAMP AND THE UPDATE DOOR DID, which is the whole of how
        // `sex: "unknown"` reached a live record: the model generalised rule 14B's gender escape hatch onto a
        // field with no such value, and only one of the two doors said no. ⚠️ Anything outside the vocabulary
        // is DROPPED, so the field reads absent rather than falsely truthy (SNG-594's lesson, on a new field).
        // ⛔ CCODE-468 — AND THE GENDER SETTLES IT WHEN THE SEX IS NOT GIVEN, or disagrees with it. Erik's
        // ruling: the two match, and gender leads. ⚠️ So a GM that writes a woman and forgets the sex still
        // produces a record that agrees with itself, which is most of how the 13% became 13%.
        sex: normalizeSex(u.sex) && sexFromGender(u.gender) && normalizeSex(u.sex) !== sexFromGender(u.gender)
          ? sexFromGender(u.gender)
          : (normalizeSex(u.sex) || sexFromGender(u.gender)),
        // ⚠️ AND GENDER IS LOWER-CASED, because it is presentation and it will be grouped one day: the live
        // saves carry `Man` 2 against `man` 34 and `Woman` 1 against `woman` 40 (Aevi). Harmless until the
        // first `groupBy`, and free to fix now.
        gender: u.gender ? String(u.gender).slice(0, 40).toLowerCase() : null,       // SNG-143: sex/gender is explicit DATA, captured the first time they appear (never inferred at render)
        pronouns: u.pronouns ? String(u.pronouns).slice(0, 40) : null,
        // ⛔ SNG-556 — AGE IS A RECORD, NOT AN ADJECTIVE. The minor floor ran on PROSE and only on the generated-NPC
        // path; a person the GM MET carried their age in `description`, which no floor read. Recording it makes the
        // answer a number instead of a regex argument, and a recorded age beats every descriptor afterwards.
        age: Number.isFinite(Number(u.age)) ? Math.max(0, Math.round(Number(u.age))) : null
      };
      // (SNG-556: no age is INVENTED from prose. Erik: "you just need an age for any NPC to be the gate" -- so a record
      // with no age falls through to the conservative text check below, and the contract asks the GM for the number.)
      // ⛔ AND THE FLOOR RUNS ON THIS PATH NOW. It never did: `enforceFloors` guards the GENERATED npc and nothing
      // guarded the MET one, so the only people the GM writes himself were the only people nothing checked. The marker
      // is the same one `romanceable()` and `advanceBond()` already refuse on, so stamping it here closes both.
      if (isMinorSubject(n)) { n.isMinor = true; n._gen = { ...(n._gen || {}), romanceEligible: false }; }
      // ✅ §174 (Erik 2026-09-12): a person the world MINTED earlier (generated.npc) who is met now takes the minted record's role,
      // face, domains and people wherever the op left them blank — the lift reconcileGeneratedNpcWithMeet does for a SAME-turn mint,
      // owed equally to a later one. Bryn Callowell was minted on d14 with a role, a face and three domains, and a meet of him would
      // have registered a blank.
      const minted = character.generated?.npc?.[id];
      if (minted && typeof minted === "object") {
        if (!n.role && minted.role) n.role = String(minted.role).slice(0, 100);
        if (!n.description && minted.appearance) n.description = smartClamp(String(minted.appearance), 600);
        for (const k of ["domains", "domainsSource", "people", "peopleSource", "gender", "sex"]) if (minted[k] != null && n[k] == null) n[k] = minted[k];
        n._filledFromGenerate = true;
      }
      // SNG-199 §5: meeting a person WRITES THE CODEX — the one mandatory mirror. Before this, the
      // codex was populated only by the GM volunteering codexUpdates (L2 permission-isn't-initiative),
      // so it reliably recorded what people did while the player was AWAY and unreliably recorded that
      // they MET them. Direct call, not injected — an optional dep a caller forgets is this bug reborn.
      // Once per person (create only, not every update); resolveTopic dedupes; the 60-topic cap holds
      // inside applyCodexUpdates. GM codexUpdates stay the channel for everything INTERESTING; this is
      // the floor for everything factual.
      try {
        applyCodexUpdates(character, [{ entityId: id, label: n.name, kind: "person", fact: n.role || "met in play" }], { day: ctx.day ?? null });
      } catch { /* the codex is a mirror — never let it break the meet */ }
    }
    // updates are additive/evolving — never silently rewrite identity
    // SNG-431 §1: the same namer on the fill-in-a-blank path. A second writer spelling its own rule is how
    // the create path and the update path drift apart.
    if (u.name && !n.name) {
      const late = personName({ proposed: String(u.name), role: u.role || n.role, max: 60, tradition: ctx.homeTradition || null,
        pools: ctx.rules?.mintedNames || null, taken: Object.values(reg).map(x => x?.trueName || x?.name).filter(Boolean),
        nameNotYetLearned: true });
      n.name = late.name;
      if (late.trueName && !n.trueName) n.trueName = late.trueName;
      if (late.nameUnknown) n.nameUnknown = true;
    }
    if (u.role) {
      const role = String(u.role).slice(0, 100);
      // ⛔ CCODE-385: a CHANGE to who a person is carries the world-day it happened, and is this world's (another world's name comes off)
      if (role !== n.role && ctx.worldDay != null) { n.roleSince = ctx.worldDay; delete n.roleBy; }
      n.role = role;
    }
    // ⛔ SNG-556 — THE UPDATE PATH MUST WRITE THE AGE THE PROMPT ASKS FOR. It did not, and I found it by driving the
    // exact loop the new prompt row requests: emit {"op":"update", age:19} and the record still read null. A writer with
    // no reader, one minute old — the defect this project keeps finding, committed while fixing an instance of it.
    // ⚠️ THE STAMP FOLLOWS THE NUMBER, in both directions: a corrected age of 19 clears a minor marker set from prose,
    // and an age under 18 sets it however grown the description sounds. The age is the gate, so the age decides.
    // ⛔ SNG-558 — AN ABSENT SEX MAY BE FILLED IN; A RECORDED ONE MAY NOT BE CHANGED. R24 says sex is set when a person is
    // first written and never later, and that is right — it is canonical, and correcting a RENDERING must not quietly change
    // who may be romanced. ⚡ BUT 48 OF 54 PEOPLE ON TWO LIVE SAVES HAVE NONE, because the meet that created them omitted it
    // and nothing has ever asked since. Absence is a hard exclusion by design, so those 48 are romance-locked by a field
    // nobody collects. ⚠️ Filling a blank is not a change: it answers the question R24 asks, and it is one-way. A genuine
    // correction to a RECORDED sex still belongs to the player, through the repair ops, never to the GM mid-beat.
    // ⛔ CCODE-468: a GENDER arriving later settles a sex nobody ever gave — the same rule as the create door,
    // so the two cannot drift apart depending on which door a person came through (CCODE-467's lesson).
    if (u.gender && sexUnsaid(n)) {
      const fromG = sexFromGender(u.gender);
      if (fromG) { n.sex = fromG; n.history = [...(n.history || []), `[d${ctx.day ?? "?"}] Sex recorded as ${fromG}, from the gender on the record.`].slice(-CAPS.history); }
    }
    if (u.sex && (n.sex == null || String(n.sex).trim() === "")) {
      const sx = normalizeSex(u.sex);   // CCODE-467: one vocabulary, named once
      if (sx) {
        n.sex = sx;
        n.history = [...(n.history || []), `[d${ctx.day ?? "?"}] Sex recorded: ${sx}.`].slice(-CAPS.history);
      }
    }
    if (u.age !== undefined && u.age !== null && u.age !== "") {
      const yrs = Number(u.age);
      if (Number.isFinite(yrs) && yrs >= 0 && yrs < 200) {
        n.age = Math.round(yrs);
        // ⛔ THE NUMBER DECIDES DIRECTLY, NOT `isMinorSubject`. That function reads the stamp FIRST — correctly, it is a
        // refusal marker — so asking it whether to CLEAR the stamp can only ever answer "still a minor". A marker that
        // can set itself and never unset is not a gate, it is a trap: a person mis-described once could never be corrected.
        if (n.age < ADULT_YEARS) { n.isMinor = true; n._gen = { ...(n._gen || {}), romanceEligible: false }; }
        else if (n.isMinor === true || n._gen?.romanceEligible === false) {
          delete n.isMinor;
          if (n._gen) { const { romanceEligible, ...rest } = n._gen; n._gen = Object.keys(rest).length ? rest : undefined; }
          n.history = [...(n.history || []), `[d${ctx.day ?? "?"}] Age recorded: ${n.age}.`].slice(-CAPS.history);
        }
      }
    }
    if (u.description && !n.description) n.description = smartClamp(String(u.description), 600); // SNG-152
    if (u.shape) {   // CCODE-1153: somebody with more than one shape changed into another of theirs; one they haven't got is not written
      const rec = authoredFor(n, { npcs: ctx.npcs || {} }) || n, to = shapeSaid(rec, u.shape);
      if (to && normName(to) !== normName(n.shape || "")) { n.shape = to; n.history = [...(n.history || []), `[d${ctx.day ?? "?"}] In another shape now: ${to}.`].slice(-CAPS.history); }
      if (to) meetForm(n, formNow(rec, { shape: to }));
    }
    if (u.title && !n.title) n.title = smartClamp(String(u.title), 80);   // CCODE-776: an office learned later is learned (SNG-638 N5 kept it only from the first meeting)
    if (u.gender && !n.gender) n.gender = String(u.gender).slice(0, 40);       // SNG-143: fill it the first time the GM records it
    if (u.pronouns && !n.pronouns) n.pronouns = String(u.pronouns).slice(0, 40);
    if (u.revealName) {
      const newName = prettifyNpcName(String(u.revealName).slice(0, 60));
      const curTokens = new Set(String(n.name || "").toLowerCase().split(/\s+/).filter(Boolean));
      const newTokens = String(newName || "").toLowerCase().split(/\s+/).filter(Boolean);
      // SNG-111: a fuller name that CONTAINS the known one ("Pell Marsh" when we know "Pell") is a surname
      // EXTENSION — compose it, don't shunt it to aliases and lose the composition.
      const isExtension = n.nameRevealed && newName && newName !== n.name && curTokens.size && newTokens.length > curTokens.size && [...curTokens].every(t => newTokens.includes(t));
      if (!n.nameRevealed && newName && newName !== n.name) {
        n.aliases = [...(n.aliases || []), n.name].slice(-4);
        n.history = [...n.history, `[d${ctx.day ?? "?"}] Their name is revealed: ${newName} (was known as "${n.name}")`].slice(-CAPS.history);
        n.name = newName;
        n.nameRevealed = true;
        delete n.nameUnknown;   // SNG-431: the label was standing in for a name they now have
        delete n.trueName;      // CCODE-462: learned — so there is one name again, not a public one and a private one
        // ⛔ CCODE-421 — A NAME THE WORLD ALREADY HAS IS A PERSON THE WORLD ALREADY HAS. Erik's ruling on Loki's Halvex: the play is canon
        // and the authored person is adapted to it — so a stranger revealed as a legend BECOMES that legend's record, one id, and
        // `linkedByReveal` is what an author's review finds. (Never when the authored id is already someone else in this registry.)
        const authoredRevealed = ctx.npcs ? authoredPersonNamed(newName, ctx.npcs) : null;
        const distinct421 = Array.isArray(n.distinctFrom) && authoredRevealed && n.distinctFrom.includes(authoredRevealed.id);   // CCODE-423
        if (authoredRevealed && !distinct421 && authoredRevealed.id !== n.id && !reg[authoredRevealed.id]) {
          const was = n.id;
          if (rekeyPerson(character, was, authoredRevealed.id).ok) {
            n.linkedByReveal = { authoredId: authoredRevealed.id, fromId: was, day: ctx.day ?? null };
            n.history = [...n.history, `[d${ctx.day ?? "?"}] ${newName} is the one the world knows — one person, one record`].slice(-CAPS.history);
          }
        }
      } else if (isExtension) {
        n.aliases = [...new Set([...(n.aliases || []), n.name])].slice(-4); // keep the given name for match continuity
        n.history = [...n.history, `[d${ctx.day ?? "?"}] You learn more of their name — ${newName}`].slice(-CAPS.history);
        n.name = newName;
      } else if (n.nameRevealed && newName && newName !== n.name && !(n.aliases || []).includes(newName)) {
        n.aliases = [...(n.aliases || []), newName].slice(-4); // a genuinely different later name → alias
      }
    }
    // SNG-111: learn MORE of a known name — append only the new token(s) ("Pell" + "Marsh" → "Pell Marsh").
    // Idempotent (learning "Marsh" twice doesn't double it); keeps the given name as an alias.
    if (u.nameExtend && n.name) {
      const have = new Set(String(n.name).toLowerCase().split(/\s+/).filter(Boolean));
      const add = prettifyNpcName(String(u.nameExtend).slice(0, 60)).split(/\s+/).filter(t => t && !have.has(t.toLowerCase()));
      if (add.length) {
        const composed = `${n.name} ${add.join(" ")}`.slice(0, 60).trim();
        n.aliases = [...new Set([...(n.aliases || []), n.name])].slice(-4);
        n.history = [...n.history, `[d${ctx.day ?? "?"}] You learn more of their name: ${add.join(" ")} — ${composed}`].slice(-CAPS.history);
        n.name = composed;
        n.nameRevealed = true;
      }
    }
    // ✅ 2026-09-12 (§172): an update may CARRY prior names. The rename paths above keep an old name as an alias only when the
    // name CHANGES; a person whose reveal half-landed (Maren: named, then the step threw) has the new name and no aliases, and a
    // restate with no rename could never put "Marrow" or "Huginn" back. Merged as the other five writes merge: deduped, capped at 4.
    if (Array.isArray(u.aliases) && u.aliases.length) {
      const given = u.aliases.map(a => prettifyNpcName(String(a || "").slice(0, 60))).filter(a => a && a !== n.name);
      if (given.length) n.aliases = [...new Set([...(n.aliases || []), ...given])].slice(-4);
    }
    if (u.note) n.history = [...n.history, `[d${ctx.day ?? "?"}] ${smartClamp(String(u.note), 300)}`].slice(-CAPS.history); // SNG-152: high-cardinality (many NPCs x notes, all in the prompt) — 300, not 600
    // ⛔ AEVI P144a (F353): a learned line that says how something IS can end, as a fact can. It leaves what they know, and their history says it ended, with the day
    if (u.ended) {
      const words = s => new Set(String(s || "").toLowerCase().match(/[a-z]{4,}/g) || []);
      for (const e of (Array.isArray(u.ended) ? u.ended : [u.ended]).slice(0, 3)) {
        const w = words(e); if (!w.size) continue;
        const hit = n.knownFacts.map(f => ({ f, k: [...words(f)].filter(x => w.has(x)).length / Math.max(1, Math.min(w.size, words(f).size)) })).filter(x => x.k >= 0.6).sort((a, b) => b.k - a.k)[0];
        if (!hit) continue;
        n.knownFacts = n.knownFacts.filter(f => f !== hit.f);
        n.history = [...n.history, `[d${ctx.day ?? "?"}] No longer so: ${smartClamp(hit.f, 200)}`].slice(-CAPS.history);
      }
    }
    if (u.learned) {
      const facts = Array.isArray(u.learned) ? u.learned : [u.learned];
      for (const f of facts.slice(0, 3)) {
        const fact = smartClamp(String(f), 200); // SNG-152
        if (!n.knownFacts.includes(fact)) n.knownFacts = [...n.knownFacts, fact].slice(-CAPS.knownFacts);
      }
    }
    if (u.skillsObserved) {
      const skills = Array.isArray(u.skillsObserved) ? u.skillsObserved : [u.skillsObserved];
      for (const s of skills.slice(0, 3)) {
        // ⛔ SNG-575 — THIS WAS A RAW 60-CHARACTER CUT ON MODEL PROSE, AND IT SEVERED MID-WORD. Found the hour
        // the sheet first rendered: Pell's live record holds "Understanding the cost of pushing a craft past its
        // boundarie" — ONE CHARACTER short of the word. Three of her six witnessed crafts are exactly 60 long.
        // ⚠️ ITS TWO SIBLINGS EIGHT LINES UP ALREADY DO THIS RIGHT: `note` clamps at 300 and `learned` at 200,
        // both through `smartClamp`, which cuts at a WORD boundary and marks the cut. This one field was capped as
        // if it were an identifier — and while nothing read it back, nobody could see the difference.
        // ⚑ 60 IS ALSO SIMPLY TOO SHORT FOR THE SENTENCE THE GM IS ASKED FOR ("skill they demonstrated"): the
        // median witnessed craft across the live saves runs past it. 120 fits the phrase; the cut that remains is
        // a clean one.
        const skill = smartClamp(String(s), 120);
        if (n.seenAs?.[skill.toLowerCase().trim()] === "none") continue;   // CCODE-1151: settled already as a manner, and no skill
        if (!n.skillsObserved.includes(skill)) n.skillsObserved = [...n.skillsObserved, skill].slice(-CAPS.skills);
      }
    }
    if (ctx.suggest) ctx.suggest(n, u);   // ⛔ CCODE-838 (§26): in play the GM suggests, and `regard.js` decides once the beat is over. What follows is for everybody else who moves somebody
    else if (typeof u.relationshipDelta === "number") {
      n.relationship = Math.max(-10, Math.min(10, n.relationship + Math.max(-2, Math.min(2, u.relationshipDelta))));
    }
    // ⛔ PROPOSAL_delegate_tiers v2 §4 — MY PEOPLE'S PEOPLE (Erik: "Veth knew him and vouched for him, so that should
    // count too"). A vouch is an ACT in a scene, never derived: someone KNOWN, with standing of their own, says so.
    // ⚠️ Transitive ONCE — a person who was themselves vouched for cannot pass it on, or everyone is trusted through
    // two hops. It sits BESIDE relationship (Aevi §6.1) and it is theirs to lose (holdings.voucherPays).
    if (u.vouchedBy) {
      const vid = slugify(String(u.vouchedBy));
      const v = vid && vid !== n.id ? findExistingNpc(reg, vid, "") : null;
      const dl = ctx.rules?.economy?.holdStore?.delegates || {};
      const min = Number.isFinite(Number(dl.vouchMinStanding)) ? Number(dl.vouchMinStanding) : 6;
      if (v && v.id !== n.id && !v.vouchedBy && (Number(v.relationship) || 0) >= min && n.vouchedBy !== v.id) {
        n.vouchedBy = v.id; n.vouchedDay = ctx.day ?? null;
        n.history = [...n.history, `[d${ctx.day ?? "?"}] ${v.name || v.id} vouched for them — their word carries, and it is theirs to lose.`].slice(-CAPS.history);
      }
    }
    // SNG-108: bond KIND + romantic STAGE — applied AFTER the score so the stage floor sees the fresh value.
    // ⛔ SNG-653 — THE PLEDGE RIDES HERE, WITH THE BOND, AND IS NOT ONE. Aevi settled it as a bond op rather
    // than a holding op, and the reason it must not TOUCH `bondStage`: Vess was already `committed` when she
    // made the vow. Two people can be committed without this promise and can make this promise without being
    // committed — "can they / would they / have they said so" are three questions and this is the third.
    // ⚠️ TAKING IT BACK IS SPOKEN, never silent (the CCODE-469 lesson): `release: true` marks the record
    // withdrawn instead of deleting it, so a screen can say a promise was taken back.
    if (u.pledge && typeof u.pledge === "object") {
      if (u.pledge.release) releasePledge(ctx.character || character, n.id, { day: ctx.day ?? null });
      else recordPledge(ctx.character || character, { npcId: n.id, day: ctx.day ?? null, mutual: !!u.pledge.mutual, words: u.pledge.words || null });
    }
    // ⛔ CCODE-968: who they are married to or with, when the story says so; "" when they no longer are. Read by `withSomeone`, before the bond below.
    if (typeof u.with === "string") {
      const w = smartClamp(u.with.trim(), 80), was = typeof n.with === "string" ? n.with : null;
      if (w !== (was ?? "")) { n.with = w; n.history = [...n.history, `[d${ctx.day ?? "?"}] ${w ? `With ${w}.` : `No longer with ${was || "anyone"}.`}`].slice(-CAPS.history); }
    }
    if (u.bondType || u.bondStage) {
      advanceBond(n, { bondType: u.bondType, bondStage: u.bondStage }, ctx.rules, ctx.day, { character: ctx.character || character, authored: ctx.authoredNpc?.(n.id) || null, pullOf: ctx.pullOf || null });   // CCODE-960: the gate, in play
      // SNG-334 — ⛔ AND A TIE TO A PERSON BECOMES A PINNED FACT, HERE, at the one place a bond changes.
      // Erik: "ones that tie to people should be saved as facts — like my player's mother, or Pell's
      // father." Pinned means it outlives the fact budget AND the Dunbar circle: the two things that
      // would otherwise quietly lose it.
      const kf = kinFact(n);
      if (kf) pinFact(character, kf, { day: ctx.day ?? null, subjectId: n.id });
    }
    if (u.status && ["active", "injured", "missing", "dead", "departed"].includes(u.status)) {
      if (u.status !== n.status && ctx.worldDay != null) { n.statusSince = ctx.worldDay; delete n.statusBy; }   // ⛔ CCODE-385: …and so does a status
      // ⛔ CCODE-961 (spec §29, §34.1 point 8): A DEATH IN PLAY HAS A RECORD — the day, the place, and who did it when the GM says.
      // Before this, somebody killed by your own hand was only "dead", with no day or place, while every world death had both.
      if (u.status === "dead" && n.status !== "dead") n.fell = fellInPlay(n, u, ctx, ctx.character || character, reg);
      n.status = u.status;
    }
    if (u.statusNote) n.statusNote = smartClamp(String(u.statusNote), 240); // SNG-152
    // CCODE-85 (Erik: "NPCs should have deeds too"). reputation.js was never character-specific — every
    // function in it reads only `X.deeds` — but nothing ever passed it an NPC and nothing read one back, so
    // the whole reputation machine pointed at exactly one person in the world. This is the writer.
    // Deliberately the SAME recordDeed the player uses: one ledger shape, or the two drift and an NPC's
    // record stops being comparable to yours, which is the entire point of a ladder with faces on it.
    if (u.deed && u.deed.description) {
      recordDeed(n, {
        description: smartClamp(String(u.deed.description), 240),   // prose — clamp on a word boundary, never mid-word
        weight: u.deed.weight | 0,
        tags: (u.deed.tags || []).slice(0, 4).map(t => String(t).slice(0, 32)), // prose-cap-ok — a tag is an identifier ("valor"), not prose
        communityId: u.deed.communityId ?? ctx.communityId ?? null,
        locationId: u.deed.locationId ?? ctx.locationId ?? null,
      });
      if ((n.deeds || []).length > 40) n.deeds = n.deeds.slice(-40);   // bounded like every other NPC list
    }
    // SNG-185: STAMP AFFILIATION HERE. This is the second mint path — anyone the GM meets in play —
    // and until now it stamped nothing, so registry-only people (Veth, the Crossing Ent) carried no
    // domains and could neither teach nor be credited. Same helper generate.js uses, so the two mints
    // can no longer disagree. Runs after role/skillsObserved are populated (its evidence), only fills
    // what is missing, and assigns nothing the record cannot support.
    if (ctx.affiliate && (!n.domains || !n.people)) {
      // SNG-231 §2: affiliation is ENRICHMENT — it derives domains/people from role/region for a fresh person.
      // It must NEVER break the meet (the person is already registered above): a throw here is what aborted
      // applyTurn on a fresh NPC, losing every later op incl. the newEncounter that starts a duel. Best-effort now.
      try {
        const a = ctx.affiliate(n);
        if (a.domains && !n.domains) { n.domains = a.domains; n.domainsSource = a.domainsSource; }
        if (a.people && !n.people) { n.people = a.people; n.peopleSource = a.peopleSource; }
      } catch (err) { if (typeof console !== "undefined") console.warn("[npcUpdates] affiliation enrichment failed (person still registered):", err?.message); }
    }
    // ⛔ ONE WRITER FOR `lastSeen`, NOT TWO. `seeking.js` owns this field — `seekersAmong` reads
    // `n.lastSeen?.day` as the clock — and it exported `noteSeen` to write it, while this line wrote the
    // same field inline. ⚠️ NOT A LIVE BUG: the clock WAS being emptied, by this line, which is why
    // nothing misbehaved. But two writers for one field is the shape that lets them drift, and the
    // exported one was reachable only from a test.
    // ⛑ ONE DELIBERATE DIFFERENCE: `noteSeen` keeps the last known location when a meet carries none
    // (`locationId ?? n.lastSeen?.locationId`), where this line nulled it — losing a place we knew for no
    // reason. Everything else is identical.
    // ⛔ CCODE-748: …AND ONLY WHEN THEY WERE. The GM's own word first ("here"), then the beat's cast; with neither, a sighting as it always was.
    const said = typeof u.here === "boolean" ? u.here : null;
    const here = said ?? (Array.isArray(ctx.cast) && ctx.cast.length ? inCast(n, ctx.cast) : null);
    if (here === false) { if (!n.lastSeen) n.heardOf = true; }
    else {
      if (here && heardOnly(n)) { n.firstMet = { locationId: ctx.locationId || null, day: ctx.day ?? null, worldDay: worldDayFor(ctx) }; n.heardOf = false; }
      noteSeen(character, n.id, ctx.day ?? null, ctx.locationId || null);
    }
    // SNG-333 — ⚠️ COUNT THE MEETINGS. Erik: "if you interface with the NPCs then it should count those
    // interactions and keep the ones you meet more than once from dropping off." This is the only new
    // field, and it is written at the one place every interaction already passes through.
    if (here !== false) { countMeeting(n, { playerLevel: character?.level ?? null, day: worldDayFor(ctx), cfg: ctx.rules?.npcStanding || {}, authored: authoredFor(n, { npcs: ctx.npcs || {} }) }); const d = metNow(n.description); if (d !== n.description) n.description = d; }   // CCODE-849: met, so no longer "not yet met"
    // ✅ SNG-664 §2.2 — AND THE GM CAN FINALLY SAY "NOT THEM". `distinctFrom` was read in four places and written only
    // by one hand-rolled reconcile step; the matcher has honoured it since CCODE-423 and nothing in play could set it.
    if (Array.isArray(u.distinctFrom) && u.distinctFrom.length) {
      const add = u.distinctFrom.map(x => canonNpcId(String(x || ""))).filter(Boolean);
      if (add.length) n.distinctFrom = [...new Set([...(Array.isArray(n.distinctFrom) ? n.distinctFrom : []), ...add])];
    }
  }
  // ⛑ THE QUESTIONS, WHERE THE GM ROW CAN READ THEM. Replaced rather than appended: a question the GM has answered
  // must stop being asked, and the answer arrives as the next pass's `sameAs` or `distinctFrom`.
  // ⛔ CCODE-821: THE QUESTION WAS WIPED BEFORE ANYBODY READ IT. This runs more than once a turn (the old relationshipDeltas go through it too, and they are nearly always empty), and the second pass found nothing to ask and
  // cleared what the first had held: a person who might be somebody known was left off the record and the GM was never asked. Only the turn's own npcUpdates clear it; a later pass adds to it (`ctx.more`).
  if (ctx.more) { if (held664.length) ws664.heldMeets = [...(ws664.heldMeets || []), ...held664]; if (asked664.length) ws664.askedMeets = [...(ws664.askedMeets || []), ...asked664]; return character.npcRegistry; }
  if (held664.length) ws664.heldMeets = held664; else if (ws664.heldMeets) delete ws664.heldMeets;
  if (asked664.length) ws664.askedMeets = asked664; else if (ws664.askedMeets) delete ws664.askedMeets;
  return character.npcRegistry;
}

/** SNG-431 §1 — THE REPAIRS, APPLIED. Bumping this re-runs them; leave it alone unless the content changes. */
export const NAME_REPAIR_VERSION = 1;

/** Apply the authored name repairs to a save that was written before the namer existed.
 *
 *  Two blocks in `rules/minted_names.json`, both Aevi's: `repairRegistry` for the three npcRegistry entries
 *  that carried a DESCRIPTION in the `name` field ("Unknown farmer" → Hessa Orm), and `repair` for the
 *  minted figures whose name field held an epithet ("the one who outlived Cinder Vael, the Wright Who Would
 *  Not Stop" → Sera Voight the Ashvow).
 *
 *  ⚠️ NEVER OVER A NAME PLAY HAS SINCE CHANGED — a repair that fires over the player's world is a worse bug
 *  than the one it fixes. Three separate things hold that, and it is worth being exact about which does the
 *  work, because I first wrote a gate on the wrong one and it stayed green with the guard deleted:
 *
 *    · `was ===` on the authored record — the load-bearing one. It refuses any figure whose name is not
 *      still the exact string the repair was written about, so a renamed figure is out of scope by identity.
 *    · `nameRevealed` on a registry entry — the player learned this name; nothing may overwrite it.
 *    · `nameRepairVersion` — ⚠️ A COST GUARD, NOT A CORRECTNESS ONE. It stops the walk re-running on every
 *      load. The two checks above already make the walk idempotent, so removing this changes no outcome.
 *
 *  Returns what it changed; pure but for the character it is handed.
 */
export function repairUnnamedPeople(character, pools = null, content = {}) {
  if (!character || !pools) return [];
  if ((character.nameRepairVersion || 0) >= NAME_REPAIR_VERSION) return [];
  const fixed = [];
  for (const [id, rec] of Object.entries(pools.repairRegistry || {})) {
    const n = character.npcRegistry?.[id];
    if (!n || !rec?.name || n.nameRevealed || n.name === rec.name) continue;
    fixed.push({ id, was: n.name, now: rec.name, kind: "npc" });
    n.aliases = [...new Set([...(n.aliases || []), n.name].filter(Boolean))].slice(-4);
    n.name = rec.name;
    n.nameRevealed = true;      // authored, so no later reveal may overwrite it
    delete n.nameUnknown;
  }
  const figures = character.worldState?.mintedFigures || [];
  const taken = figures.map(f => f?.name).filter(Boolean)
    .concat((content?.legends?.roster || []).map(f => f?.name).filter(Boolean));
  // ⚠️ NAMES, NOT IDS, IN PROSE ALREADY STORED. Every legacy `origin` reads "of the the_ceaseless; …" — a raw
  // id AND a double article, and it is on a player's screen today. Any snake_case token in there is the
  // machine talking; resolve the ones content knows and leave the rest alone rather than guessing.
  // ⚠️ AND AN ID CONTENT CANNOT RESOLVE STILL MAY NOT BE SHOWN RAW — `renderNames` already holds that rule
  // ("NEVER shown raw to a player — degrades to the id in a readable form"), and a save can name a place
  // this build no longer ships. So a miss is humanised rather than left as machine text.
  const deIdify = (text) => String(text || "").replace(/\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/g, (id) => {
    const n = nameOf("loc", id, content) || nameOf("region", id, content) || nameOf("tradition", id, content) || nameOf("npc", id, content);
    if (n) return n;
    return id.replace(/_/g, " ").replace(/\b\w/g, (c, i) => (i === 0 && /^the /.test(id.replace(/_/g, " ")) ? c : c.toUpperCase()));
  }).replace(/\bthe\s+[Tt]he\b/g, "the");
  for (const f of figures) {
    if (!f) continue;
    // ⛔ `minted-1` IS NOT A UNIQUE ID. It is the first figure minted in EVERY world, and matching on it
    // alone applied Aevi's record — written about the figure who outlived Cinder Vael — to a different
    // player's figure who outlived Saehara, rewriting their origin with someone else's. `was` is the
    // identity check, and a repair with no `was` is refused rather than guessed at.
    const cand = pools.repair?.[f.id];
    const rec = cand?.was && cand.was === f.name ? cand : null;
    const before = f.name;
    if (rec?.name && f.name !== rec.name) {
      if (!f.epithet && f.name) f.epithet = f.name;   // the old name WAS the epithet — keep it where it belongs
      f.name = rec.name;
      if (rec.epithet) f.epithet = rec.epithet;
      if (rec.wants) f.wants = rec.wants;
      if (rec.origin) f.origin = rec.origin;
      f.provisional = false;
    } else if (f.provisional) {
      // ⛔ NO AUTHORED REPAIR FOR THIS ONE — and Aevi's gate is "no roster figure still provisional after a
      // tick", which a save full of legacy figures fails whatever the new mints do. So they get exactly what
      // the namer would have given them at mint: a name in their own grain, from the same pools.
      const m = personName({ pools, tradition: f.tradition || null, originKind: f.originKind || "_default", taken });
      if (m.minted) {
        if (!f.epithet && f.name) f.epithet = f.name;
        f.name = m.name;
        f.provisional = false;
        taken.push(m.name);
      }
    }
    // ⛔ AND `wants` HELD THE ORIGIN on every figure minted before today, repaired whether or not they were
    // renamed — the field is read straight into the GM's world block.
    if (f.origin && f.wants === f.origin) f.wants = mintedWants(f.originKind, pools) || f.wants;
    if (f.origin) f.origin = deIdify(f.origin);
    if (f.wants) f.wants = deIdify(f.wants);
    if (f.epithet) f.epithet = deIdify(f.epithet);
    if (f.name !== before) fixed.push({ id: f.id, was: before, now: f.name, kind: "figure" });
  }
  character.nameRepairVersion = NAME_REPAIR_VERSION;
  return fixed;
}

/** SNG-012 Part C: player names an unnamed NPC directly (parallel to item naming).
 *  Sets display name on the stable id, records the old name as an alias, logs it. */
/** ⛔ SNG-593 (Erik, in play) — "Vessin has so many duplicate stacks… sometimes it seems like the characters
 *  gallery images aren't tied to the codex entry and images — they need to be… the person merging should be
 *  working better."
 *
 *  ⚑ MEASURED ON HIS SAVE: 60 gallery entries, and only 27 carry a `subjectId` at all. `galleryStacks` keys on
 *  `kind:subjectId` when there is one and on `solo:<url>` when there is not — so every picture with no subject
 *  is its own stack of one. Vessin came out as SIX stacks of one woman:
 *
 *      "Vessin of the Long Bough" (d32) · "Vessin Tallow-bark" (d32) · "Vessin Tallow-bark — devoted" (d32)
 *      "Vessin of the Long Bough" (d69) · "Vessin Tallow-bark" (d76) · the figure card's own
 *
 *  ⚠️ AND THE THREE THAT DO CARRY ONE CARRY THREE DIFFERENT SCHEMES — `whois-traveler-woman`,
 *  `solo:cap:vessin of the long bough`, and a bare person seed. app.js already names this defect one layer up:
 *  "AN ART SEED IS NOT AN ENTITY ID… none of them is what the shared store is keyed by."
 *
 *  ⛑ THE REGISTRY HAS ALWAYS KNOWN. `traveler-woman` is Vessin; `churn-revel-orchestrator` is Halvex Coil,
 *  with "The Churn-Revel orchestrator" already sitting in his aliases. The merge Erik asked about HAS happened
 *  — in the registry. The pictures never heard about it, because a caption is a name frozen at the moment it
 *  was written and the person kept living.
 *
 *  ⚠️ THE STATUS SUFFIX IS PART OF WHY. A caption reads "Vessin Tallow-bark — devoted" or "Tessvel Cairn —
 *  courting · devoted": the same person at two bond stages is two captions and therefore two stacks. The
 *  suffix is stripped before matching, because a bond is a thing that happened TO them, not a different them.
 *
 *  ⛔ AND IT NEVER GUESSES. Resolution is the registry's own alias-aware matcher and nothing else: what does
 *  not resolve stays unresolved and is COUNTED, rather than being folded into whoever looks closest. Erik's
 *  "Vessin of the Long Bough" is exactly that case — renamed before the rename path kept aliases, so the old
 *  name is in no record and only he can say they are the same woman. Pure. */
export function subjectFromCaption(caption, registry = {}) {
  const raw = String(caption || "").trim();
  if (!raw) return null;
  // — em dash, · middot: both are used as the status separator, and either may appear first.
  const bare = raw.split(/\s+[\u2014\u00b7]\s+/)[0].trim();
  if (!bare) return null;
  const hit = findExistingNpc(registry || {}, slugify(bare), bare);
  return hit?.id || null;
}

/** ⛑ AND THE ART SEED'S SURFACE PREFIX IS NOT PART OF WHO THEY ARE. `whois-`, `companion-` and `solo:cap:`
 *  are three surfaces' seeds for drawing the same person; the registry id underneath is the person. */
export function subjectFromSeed(seed, registry = {}) {
  const raw = String(seed || "").trim();
  if (!raw) return null;
  // ⛔ A DEATH LOOK IS NOT HOW THEY LOOK — app.js's `canonSubjectOf` refuses it for the same reason, and
  // folding a corpse portrait into someone's face stack would be the same mistake one surface over.
  if (/^whois-death-/.test(raw)) return null;
  const capless = raw.replace(/^solo:cap:/, "");
  if (capless !== raw) return subjectFromCaption(capless, registry);
  const bare = raw.replace(/^(whois-|companion-)/, "");
  return (registry || {})[bare] ? bare : null;
}

export function setNpcName(character, npcId, name, day = null, { said = "" } = {}) {
  const n = character.npcRegistry?.[npcId];
  if (!n) return false;
  // CCODE-804 (Aevi's F188): `said` is what people call them, where that isn't the whole of it ("Corv Quarrie", of Corv Ivar Quarrie). `fullName` keeps the whole, as it does for somebody the engine named.
  const whole = prettifyNpcName(String(name).slice(0, 60)), newName = prettifyNpcName(String(said || "").slice(0, 60)) || whole, full = newName !== whole ? whole : "";
  if (!newName || (newName === n.name && full === (n.fullName || ""))) return false;
  if (full) n.fullName = full; else if (newName !== n.name) delete n.fullName;   // an old whole name is not this one's
  if (newName === n.name) return !!full;
  n.aliases = [...(n.aliases || []), n.name].slice(-4);
  n.history = [...n.history, `[d${day ?? "?"}] You know this person's name now: ${newName} (was "${n.name}")`].slice(-CAPS.history);
  n.name = newName;
  n.nameRevealed = true;
  delete n.nameUnknown;   // SNG-431: `nameOf` reads this flag — leaving it set would keep hiding the name we just learned
  return true;
}


/** ✅ ERIK 2026-09-12 ("Huginn and Maren are both in the scene when they're the same, and the runner and Corvin are as well"): a person
 *  present under two names is present ONCE. Each present entry is resolved to a registry record — the exact name or an alias first,
 *  then the fullest name token that appears (never a title word) — and entries that resolve to the same record fold into the one
 *  whose name is the record's current name (else the first), states joined. Entries no record answers to are kept as they are.
 *  Returns { scene, collapsed: [{ kept, dropped, id }] }. Runs at every beat (app.js, after the identity pass) and on the stored scene
 *  at load (reconcile step 54). Pure — a new scene object. §176. */
const SEAT_TITLE = /^(?:warden|clerk|lord|lady|ser|sir|captain|elder|master|mistress|guard|scout|keeper|reverend|dame|goodman|goodwife|councillor|magistrate|high|luminary|overseer|the|and|with|runner|courier|brother|sister|mother|father|man|woman|boy|girl|old|young)$/i;
/** ⛔ WHOSE SEAT IS THIS? The one way a scene's listing is read as a record: the name or an alias first, then the fullest part of a name that is in it. CCODE-810: it was `collapseScenePresence`'s own, and the people who are asked
 *  what they want were matched by a stricter rule, so "Ilse, a Threnodist in a tide-grey robe" was nobody to them for fourteen turns of Maren talking with Ilse Marenne Tideward. ⛑ "Anwen's grown son" isn't Anwen, and "the hauler
 *  beside Dray" isn't Dray. Two who share that part: the one seen last. Null when no record answers to it. Pure. */
export function seatOf(label, people) {
  const low = (s) => String(s || "").trim().toLowerCase();
  const l = low(label).replace(/\s*\([^)]*\)?\s*$/, "");   // "Corvin Teth (Runner)" → "corvin teth"
  if (!l) return null;
  for (const p of people) if (low(p.name) === l || (p.aliases || []).some(a => low(a) === l)) return p;
  // a full name that says otherwise is somebody else: "Ilse Corvane Hathe" isn't Ilse Marenne Tideward, and "Dray Pell" isn't Corv Dray
  const full = (String(label).match(/^(?:[Tt]he |[Aa]n? )?((?:\p{Lu}[\p{L}'’-]+(?:\s+|(?=[,(]|$)))+)/u)?.[1] || "").trim().split(/\s+/).map(low).filter(t => t && !SEAT_TITLE.test(t));
  const another = p => { const theirs = [p.name, ...(p.aliases || [])].map(n => low(n).split(/\s+/).filter(t => t && !SEAT_TITLE.test(t))).filter(t => t.length); return full.length > 1 && theirs.every(t => t.length > 1 && full.some(w => !t.includes(w)) && t.some(w => !full.includes(w))); };
  const own = l.replace(/[\p{L}-]+(?:['’]s|s['’])(?=\s|$)/gu, " ").replace(/\b(?:beside|behind|near|next to|holding|following)\b.*$/, " "), when = p => Number(p.lastSeen?.day) || 0;
  let best = null, len = 0;
  for (const p of people) {
    if (another(p)) continue;
    const toks = [String(p.name), ...(p.aliases || []).map(String)].flatMap(s => [s, ...s.trim().split(/\s+/)]).map(t => t.trim()).filter(t => t.length > 2 && !SEAT_TITLE.test(t));
    for (const t of toks) if ((t.length > len || (t.length === len && best && best !== p && when(p) > when(best))) && new RegExp("(?<![\\p{L}\\p{N}])" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}\\p{N}])", "iu").test(own)) { best = p; len = t.length; }
  }
  return best;
}
export function collapseScenePresence(scene, npcRegistry = {}) {
  const present = Array.isArray(scene?.npcsPresent) ? scene.npcsPresent : null;
  if (!present || present.length < 2) return { scene, collapsed: [] };
  const people = Object.values(npcRegistry || {}).filter(n => n && n.id && n.name);
  const low = (s) => String(s || "").trim().toLowerCase(), resolve = (label) => seatOf(label, people);
  const byId = new Map(); const out = []; const collapsed = [];
  for (const e of present) {
    const rec = e && e.name ? resolve(e.name) : null;
    if (!rec) { out.push(e); continue; }
    const seat = byId.get(rec.id);
    if (!seat) { const kept = { ...e }; byId.set(rec.id, kept); out.push(kept); continue; }
    const seatIsRecord = low(seat.name).replace(/\s*\([^)]*\)\s*$/, "") === low(rec.name);
    const entryIsRecord = low(e.name).replace(/\s*\([^)]*\)\s*$/, "") === low(rec.name);
    const keep = !seatIsRecord && entryIsRecord ? e : seat, drop = keep === seat ? e : seat;
    const keptName = String(keep.name), droppedName = String(drop.name);   // read before the seat is renamed
    const states = [...new Set([String(seat.state || ""), String(e.state || "")].filter(Boolean))];
    seat.name = keptName; seat.state = states.join(" · ");
    collapsed.push({ kept: keptName, dropped: droppedName, id: rec.id });
  }
  return { scene: { ...scene, npcsPresent: out }, collapsed };
}

/** Heuristic: does this registry entry read as name-unknown (a role/placeholder)? */
export function nameIsUnknown(n) {
  if (n.nameRevealed) return false;
  const name = (n.name || "").toLowerCase();
  return /unknown|unnamed|\bthe\b|warden|keeper|stranger|figure|man|woman|guard|clerk|scout|elder|apprentice|dock-?master/.test(name);
}

/** PURE. CCODE-760 (Aevi's F74: "(unseen registry clerk whose )") — what somebody is, short enough for a list: the phrase before it turns into
 *  a sentence about them, cut only between words and never left hanging on a small one. */
export function roleInBrief(role, max = 36) {
  let s = String(role || "").split(/[,;:(—]|\s+-\s+|\s+(?:who|whose|whom|that|which|where|when|while)\b/i)[0].replace(/\s+/g, " ").trim();
  if (s.length > max) s = s.slice(0, max + 1).replace(/\s+\S*$/, "");
  while (/\s(?:a|an|the|of|to|in|on|at|for|and|or|by|with|from|his|her|their|its)$/i.test(s)) s = s.replace(/\s+\S+$/, "");
  return s;
}

/** PURE. CCODE-760 (F75: "the name was revealed by the sidebar, not the story") — who got a name this beat that the telling never says.
 *  `before` is id → { name, nameRevealed } from before the beat landed. Any one word of the name in the telling counts as said. */
export function namesLearnedUnsaid(before, registry, narration) {
  const told = new Set(String(narration || "").toLowerCase().match(/[\p{L}'’-]+/gu) || []);
  return Object.entries(before || {}).flatMap(([id, was]) => {
    const n = registry?.[id];
    if (!n?.nameRevealed || was?.nameRevealed || !was?.name || n.name === was.name) return [];
    const words = String(n.name).toLowerCase().match(/[\p{L}'’-]{3,}/gu) || [];
    return words.some(w => told.has(w) || told.has(`${w}'s`) || told.has(`${w}’s`)) ? [] : [{ id, was: was.name, now: n.name }];
  });
}

/** SNG-119: the people you know who belong to a PLACE — registry NPCs first-met/last-seen there, or whose
 *  authored home/community matches it. So a location's header shows who you'd actually find there (Pell under
 *  her community), not everyone you've ever met. Pure. */
export function knownPeopleAt(character, locId, { locations = {}, npcs = {} } = {}) {
  if (!locId) return [];
  const community = locations[locId]?.communityId || null;
  const out = [];
  for (const n of Object.values(character?.npcRegistry || {})) {
    if (heardOnly(n)) continue;   // CCODE-748: named in front of you is not standing in front of you
    const cat = npcs[n.id];
    const here = n.firstMet?.locationId === locId || n.lastSeen?.locationId === locId
      || cat?.homeLocation === locId || (community && cat?.communityId === community);
    if (here) out.push({ id: n.id, name: n.name, label: relationshipLabel(n), status: n.status, bondType: n.bondType || null });
  }
  return out;
}

export function relationshipBand(score) {
  if (score >= 7) return "devoted";
  if (score >= 4) return "ally";
  if (score >= 1) return "friendly";
  if (score <= -7) return "enemy";
  if (score <= -4) return "hostile";
  if (score <= -1) return "wary";
  return "neutral";
}

/** SNG-136: has this NPC crossed a HIGH bond milestone that earns a dedicated portrait? Returns the tier
 *  name (a person who MATTERS) or null. Romantic committed/partner, a sworn tie, or a devoted-band bond
 *  (score ≥ 7 — Pell). The higher milestones only, never every acquaintance. Pure. */
export function npcPortraitTier(n) {
  if (!n) return null;
  if (n.bondStage === "partner") return "partner";
  if (n.bondStage === "committed") return "committed";
  if (n.bondType === "sworn") return "sworn";
  if (relationshipBand(Number(n.relationship) || 0) === "devoted") return "devoted";
  return null;
}

/** SNG-108: set/advance an NPC bond's KIND (bondType) and — for a romantic bond — its STAGE, gated:
 *  romantic is REFUSED for a minor (same floor as art/romance); a stage may advance at most one step
 *  per beat and only if the relationship score meets that stage's floor (no leaping to "partner" at
 *  relationship 2). Additive + logged; never silently rewrites. Returns {changed, refused?}. */
export function advanceBond(n, { bondType, bondStage } = {}, rules = null, day = null, { character = null, authored = null, pullOf = null } = {}) {
  if (!n) return { changed: false };
  const floors = rules?.bond?.stageFloors || DEFAULT_STAGE_FLOORS;
  let changed = false;
  if (bondType === "romantic" && isMinorSubject(n)) { // absolute minor-protection
    n.history = [...(n.history || []), `[d${day ?? "?"}] (a romantic turn was declined — protected)`].slice(-CAPS.history);
    return { changed: false, refused: "minor" };
  }
  // ⛔ CCODE-960 (§30e): THE GATE IS CALLED. In play (`character` given), a romance begins or goes a stage further only through `romanceable`.
  //  A stage already reached is never taken away: a romance that can't pass it now stays where it is until the record answers.
  const nextStage = bondStage && (n.bondType || bondType) === "romantic" && ROMANTIC_STAGES.indexOf(bondStage) > (n.bondStage ? ROMANTIC_STAGES.indexOf(n.bondStage) : -1);
  if (character && ((bondType === "romantic" && n.bondType !== "romantic") || nextStage)) {
    const g = romanceable(n, character, { authored });
    if (!g.ok) { n.history = [...(n.history || []), `[d${day ?? "?"}] (a romantic turn was declined — ${g.why})`].slice(-CAPS.history); return { changed: false, refused: "gate", why: g.why }; }
  }
  if (bondType && BOND_TYPES.includes(bondType) && bondType !== n.bondType) {
    n.bondType = bondType; changed = true;
    n.history = [...(n.history || []), `[d${day ?? "?"}] Your bond becomes ${bondType}.`].slice(-CAPS.history);
    // SNG-334 — ⛔ A TIE TO A PERSON IS NOT AN ACQUAINTANCE. Erik: "ones that tie to people should be saved
    // as facts — like my player's mother, or Pell's father." `family` and `sworn` are the two bonds that
    // name a permanent relation rather than a degree of warmth, so they mark the person as KIN: unevictable
    // from the circle (SNG-333), and worth a pinned fact the GM is always told.
    //
    // ⚠️ NOTHING NEW IS TRACKED — Aevi's own rule for the ties system. `bondType` already existed and already
    // carried `family`. The tie was recorded all along; it simply meant nothing to anything.
    if (bondType === "family" || bondType === "sworn") n.kin = bondType;
  }
  if (bondStage && (n.bondType || bondType) === "romantic" && ROMANTIC_STAGES.includes(bondStage)) {
    const wantIdx = ROMANTIC_STAGES.indexOf(bondStage);
    const curIdx = n.bondStage ? ROMANTIC_STAGES.indexOf(n.bondStage) : -1;
    const cappedIdx = Math.min(wantIdx, curIdx + 1); // never leap past the next stage
    if (cappedIdx > curIdx) {
      const target = ROMANTIC_STAGES[cappedIdx];
      // ⛔ CCODE-968: somebody already with someone is harder: the floor is half again as high (`stageFloor`)
      const taken = character ? withSomeone(n, { authored }) : null;
      const floor = taken ? stageFloor(target, { rules, taken: true }) : (floors[target] ?? 0);
      // ⛔ CCODE-984 (§30c): love is attraction and trust together, so a stage reads both. In play (`pullOf`), attraction on their side has to be there too
      const pull = typeof pullOf === "function" ? pullOf(n, target, !!taken) : null;
      if (pull && !pull.ok && (n.relationship ?? 0) >= floor) n.history = [...(n.history || []), `[d${day ?? "?"}] (not yet ${target}: the pull isn't there on their side)`].slice(-CAPS.history);
      else if ((n.relationship ?? 0) >= floor) { // score must support the stage
        n.bondStage = target; changed = true;
        n.history = [...(n.history || []), `[d${day ?? "?"}] Your bond deepens — ${target}.`].slice(-CAPS.history);
        // ⛔ …and if it goes ahead anyway, it is strain on their duty to the one they are with (§30g). Version one records it; what that person does is later.
        if (taken) n.dutyStrain = [...(n.dutyStrain || []), { day: day ?? null, to: taken.with, stage: target }].slice(-6);
      } else if (taken) {
        n.history = [...(n.history || []), `[d${day ?? "?"}] (not yet ${target}: they are with ${taken.with}, and it is harder)`].slice(-CAPS.history);
      }
    }
  }
  return { changed };
}

/** SNG-108: human label combining the bond's KIND, romantic STAGE, and score band — "committed
 *  partner · devoted", "rival · wary", or just the band for a plain acquaintance. */
export function relationshipLabel(n) {
  if (heardOnly(n)) return "heard of, not met";
  const band = relationshipBand(n?.relationship ?? 0);
  const type = n?.bondType && n.bondType !== "platonic" ? n.bondType : null;
  if (type === "romantic" && n.bondStage) {
    const word = { courting: "courting", together: "together", committed: "committed partner", partner: "partner" }[n.bondStage] || n.bondStage;
    return `${word} · ${band}`;
  }
  return type ? `${type} · ${band}` : band;
}

/** SNG-108: a romantic bond at the party-adjacent stage — a companion by relationship, not recruitment. */
export function isPartnerAdjacent(n, rules = null) {
  return n?.bondType === "romantic" && n?.bondStage === (rules?.bond?.partyAdjacentStage || "partner");
}

/** Registry block for the GM: people relevant to this scene/location first, then
 *  the strongest other bonds. The GM must treat these as established fact. */
/** CCODE-85: one line naming what this person is known for, or "" for someone with no record. */
function renownLine(n, ctx = {}) {
  const r = renownHeardAt(n, ctx.communityId ?? null, ctx.rules || {});
  if (!r || !r.heardHere) return "";
  const forWhat = r.knownFor.length ? ` known for: ${r.knownFor.join(", ")}.` : "";
  const notable = (r.localNotable || []).length ? ` Talked about here: ${r.localNotable.join("; ")}.` : "";
  return ` ✦ RENOWN — people here know this person's record (${r.band}, ${r.deeds} deed${r.deeds === 1 ? "" : "s"}).${forWhat}${notable} Treat that reputation as something the room already carries; do not re-introduce them as a stranger.`;
}

/* ═════ CCODE-736 · THE FOUR DIALS REACH THE GM ═════
 * ⛔ NOTHING READ THEM. 149 authored people carry warmth, trust, candour and patience, and every person the model mints gets them
 * (written, or derived — CCODE-725 was built on the belief that "the GM's NPC block" read them). Measured 2026-10-16: no engine
 * reader outside generation touches `personality`; this block sends a person's description, history, facts and drives, never their
 * temper. ⛑ Said as words, for the people IN the scene only (the block is the GM context's largest), and only the dials that are
 * not middling: a person at 0.5 on everything is unremarkable, which is itself the right thing to say by saying nothing.
 * ⚠️ Plain engine words; `rules.npcStanding.dialWords` (the same shape) is Aevi's to author, and wins. */
const DIAL_WORDS = {
  warmth: ["cold", "warm"], trust: ["slow to trust", "quick to trust"],
  candor: ["guarded", "blunt"], patience: ["quick-tempered", "patient"],
};
export function temperOf(personality, { words = null, low = 0.35, high = 0.65 } = {}) {
  const p = personality && typeof personality === "object" ? personality : null;
  if (!p) return "";
  const W = words && typeof words === "object" ? words : DIAL_WORDS;
  // ⚠️ A RECORD WITH ANY DIAL OFF 0..1 IS ON ANOTHER SCALE, SO NONE OF ITS DIALS CAN BE READ ON THIS ONE: the Kestrel's warmth 0.3 is
  // warm-ish on −1..1 and cold on 0..1. It says nothing until it is brought over — the load guard has already said why.
  if (Object.values(p).some((v) => typeof v === "number" && (v < 0 || v > 1))) return "";
  const out = [];
  for (const dial of ["warmth", "trust", "candor", "patience"]) {
    const v = Number(p[dial]);
    if (!Number.isFinite(v)) continue;
    const pair = W[dial] || DIAL_WORDS[dial];
    if (v <= low) out.push(pair[0]); else if (v >= high) out.push(pair[1]);
  }
  return out.join(", ");
}

export function npcRegistryForGM(character, { locationId = null, sceneNpcNames = [], interiority = null, communityId = null, rules = null, people = null, saidNo = null, stands = null } = {}) {
  const ctx = { communityId, rules };
  const reg = character.npcRegistry || {};
  // ⛔ CCODE-220 — THE KEY IS THE ID, SO AN ENTRY MISSING ONE BORROWS IT HERE. `driveOf` reads `n.id`, so
  // an id-less registry entry LOST ITS DRIVES SILENTLY - no directive, no drive line, nothing said. The
  // registry is keyed BY the id, so taking it from the key is the same fact by another road rather than a
  // guess. ⚠️ CCODE-20 already had to write a reconcile step to backfill missing ids, which is the
  // evidence that id-less entries happen; 115 of 115 live entries carry one today, and that is a migration
  // plus luck, not a guarantee.
  const all = Object.entries(reg).filter(([, n]) => n).map(([key, n]) => (n.id && n.history && n.knownFacts && n.skillsObserved ? n : { history: [], knownFacts: [], skillsObserved: [], ...n, id: n.id || key }));   // CCODE-804: a quest's mark on somebody has no lists until the next time the save opens
  if (!all.length) return null;
  const sceneNames = sceneNpcNames.map(s => s.toLowerCase());
  const relevant = all.filter(n =>
    n.lastSeen?.locationId === locationId || n.firstMet?.locationId === locationId ||
    sceneNames.some(s => s.includes(n.name.toLowerCase()) || n.name.toLowerCase().includes(s))
  );
  const rest = all.filter(n => !relevant.includes(n))
    .sort((a, b) => Math.abs(b.relationship) - Math.abs(a.relationship))
    .slice(0, Math.max(0, 12 - relevant.length));
  const pick = [...relevant, ...rest].slice(0, 12);
  if (!pick.length) return null;
  // SNG-152 + CCODE-07 (prompt budget): STORAGE is generous — the full description/notes are kept on
  // the save and stay reachable in the UI. The PROMPT is a bounded PROJECTION of that: this is the
  // largest single block in the GM context (measured ~20.7k chars on a real 18-NPC save), and it is
  // re-sent every turn, so the read boundary is where the bound belongs — not the write boundary,
  // which is what was silently severing text mid-word in the first place.
  const focus = new Set((sceneNpcNames || []).map(s => String(s).toLowerCase()));
  const inScene = n => focus.has(String(n.name).toLowerCase());
  // SNG-233 §2b: a key NPC's DRIVES (authored interiority, keyed by npc id) OR interiority captured on the
  // save (§2c). Rendered FROM here so an important person voices their own wants — not agreeable furniture.
  const interNpcs = interiority?.npcs || {};
  const driveOf = n => drivesOf(interNpcs[n.id], n);   // CCODE-795: with what grew in play
  let anyDriven = false;
  const block = pick.map(n => {
    // People actually present in the scene get the full budget; the rest are context, not cast.
    const wide = inScene(n);
    const desc = n.description ? smartClamp(describedNow(n), wide ? 400 : 220) : "";
    const note = n.statusNote ? smartClamp(n.statusNote, wide ? 240 : 140) : "";
    const hist = n.history.slice(-TOLD.moments[wide ? "here" : "away"]).map(h => smartClamp(h, wide ? 240 : 160));
    const facts = n.knownFacts.slice(-TOLD.facts[wide ? "here" : "away"]).map(f => smartClamp(f, 160));
    const d = driveOf(n);
    // ✅ CCODE-736: their temper, from the four dials, for someone in the scene
    const temper = wide ? temperOf(people?.[n.id]?.personality || n.personality || null, { words: rules?.npcStanding?.dialWords || null }) : "";
    let driveLine = "";
    if (d) {
      anyDriven = true;
      // Full drives for someone in the scene (they act this beat); a one-line summary for offstage context.
      driveLine = wide
        ? ` ⟡ DRIVEN — render them FROM this, not as an agreeable mirror: ${d.driveSummary || ""}` +
          (d.wants?.length ? ` WANTS (can pull against you): ${d.wants.join(" ")}` : "") +
          (d.fears?.length ? ` FEARS: ${d.fears.join(" ")}` : "") +
          (d.pushesBackWhen?.length ? ` PUSHES BACK WHEN: ${d.pushesBackWhen.join(" ")}` : "") +
          (d.refuses?.length ? ` REFUSES: ${d.refuses.join("; ")}` : "") +
          (d.emotionalRange ? ` RANGE: ${d.emotionalRange}` : "") +
          (d.acknowledgeTone ? ` TONE (earned approval; sharp when crossed): ${d.acknowledgeTone}` : "")
        : ` ⟡ DRIVEN: ${d.driveSummary || (d.wants || [])[0] || "has their own wants"}`;
    }
    return `- ${n.name}${n.trueName && n.nameUnknown ? ` [GM-EYES-ONLY — their name is ${n.trueName}; ${character.name || "this character"} has NOT learned it. Keep them consistent as that person, refer to them as the character would, and let the name be EARNED — never state it plainly unasked. When the fiction gives it, emit revealName: "${n.trueName}"]` : ""}${Array.isArray(n.aliases) && n.aliases.length ? ` (also called ${n.aliases.slice(-3).join(", ")})` : ""}${n.title ? ` — ${n.title}` : ""}${n.role ? ` (${n.role})` : ""}${n.gender || n.pronouns ? ` [${[n.gender, n.pronouns].filter(Boolean).join(", ")} — use these pronouns]` : ""} — ${relationshipBand(n.relationship)} (${n.relationship}), status: ${n.status}.` + (wide ? thinly(n) : "") +
      // ⛔ CCODE-385: what is TRUE of them now, from another traveler's story, beside what this character knows — for the GM to let surface
      (n.worldLife && ((n.worldLife.role && n.worldLife.role !== n.role) || (n.worldLife.status && n.worldLife.status !== n.status))
        ? ` IN THE WORLD NOW (true, from another traveler's story; this character may not know it yet — let it surface the way news does): ${[
            n.worldLife.role && n.worldLife.role !== n.role ? n.worldLife.role : null,
            n.worldLife.status && n.worldLife.status !== n.status ? `${n.worldLife.status}${n.worldLife.statusNote ? ` — ${smartClamp(n.worldLife.statusNote, 140)}` : ""}` : null,
          ].filter(Boolean).join("; ")}.` : "") +
      (heardOnly(n) ? ` HEARD OF ONLY: ${character.name || "this character"} has never met them. They are not in the scene unless you bring them into it.` : "") +
      (n.bondType && n.bondType !== "platonic" ? ` BOND: ${relationshipLabel(n)} — established fact; honor the KIND of this relationship.` : "") +
      (desc ? ` ${desc}` : "") +
      (temper ? ` TEMPER: ${temper}.` : "") +
      (note ? ` CURRENT SITUATION: ${note}.` : "") +
      // ⛔ CCODE-980 (§33.8 step 0, items 2 and 3): where a quest's ending left them, and that they stood with the character to one. Both were written and never read.
      (n.questState ? ` WHERE A QUEST LEFT THEM: ${smartClamp(String(n.questState), 60)}${n.questNote ? ` (${smartClamp(String(n.questNote), wide ? 200 : 120)})` : ""}.` : "") +
      (n.ally ? ` STOOD WITH ${String(character.name || "the character").toUpperCase()} TO A QUEST'S END${n.allyNote ? `: ${smartClamp(String(n.allyNote), wide ? 200 : 120)}` : ""}.` : "") +
      (saidNo ? saidNo(n, character.name || "this character") : "") +   // CCODE-806: asked to travel along, and said no
      (n.skillsObserved.length ? ` Skills seen: ${n.skillsObserved.join(", ")}.` : "") +
      (facts.length ? ` What they know/have experienced: ${facts.join("; ")}.` : "") +
      // ⛔ AEVI P144a (F353): "has kept it shut since the Tide Steps landing" went on beside "Motet opened her hand", and three tellings had the margin shut again. The moments are newer
      (hist.length ? ` History with ${character.name} (newest last; where a moment says otherwise than what they know, the moment is so): ${hist.join(" | ")}` : "") +
      driveLine + readLine(n, character.name) +   // CCODE-817
      (wide && stands ? stands(n) : "") +   // CCODE-838: whose side they are on, and what last moved them
      // CCODE-85: WHAT THEY ARE KNOWN FOR. Erik's arena ask is that the ladder gets a face — an epic stops
      // being a threat number and becomes a person whose record you have been hearing about. Gated on the
      // deed having REACHED here (`spread`), so a legend stays local until news carries it and nobody is
      // famous in a village that never heard of them.
      renownLine(n, ctx);
  }).join("\n");
  // Append the directive ONLY when a driven NPC is actually in the block — it's the lever that makes drives fire.
  return anyDriven && interiority?.drivenNpcDirective ? `${block}\n\n${interiority.drivenNpcDirective}` : block;
}

/** Cleanup migration: merge duplicate registry entries (same person under
 *  different ids), and prettify names that are really ids. Community-id tokens
 *  (e.g. "millbrook") are dropped from prettified names. */
/** ⛔ CCODE-1159 (Aevi's P182, F432): TWO PEOPLE WERE MADE ONE BECAUSE ONE IS CALLED "SOMEBODY'S SISTER". `merrin-tallow` and `merrin-tallows-sister` share a first word and one begins with the other, and nothing else was
 *  asked: Merrin was deleted and Dorrin got her name's id. Ids say two records are one person only when the shorter ends at a whole part of the longer ("sol", "sol-tidewell"), what is left is no tie to somebody, and their
 *  proper names, when both have one, agree. Pure. */
const TIED = /(?:^|-)(?:sister|brother|wife|husband|spouse|son|daughter|child|mother|father|mum|mam|dad|parent|aunt|uncle|niece|nephew|cousin|widow|widower|twin|friend|partner|apprentice|master|mistress|man|men|woman|boy|girl|clerk|guard|crew|people|folk|horse|mare|dog)s?(?:-|$)/;
export function sameByIds(idA, idB, nameA = "", nameB = "") {
  const [s, l] = [String(idA), String(idB)].sort((x, y) => x.length - y.length), rest = l.slice(s.length);
  if (!s || !l.startsWith(s) || !/^[-._]/.test(rest) || TIED.test(rest.replace(/[._]/g, "-").slice(1))) return false;
  const words = (n) => String(n || "").replace(/\([^)]*\)/g, " ").split(/[^\p{L}'’]+/u).filter(w => /^\p{Lu}/u.test(w) && !/^(?:The|A|An|Of|Mr|Mrs|Ms|Old|Young)$/.test(w)).map(w => w.toLowerCase()), a = words(nameA), b = words(nameB);
  return !a.length || !b.length || a.every(w => b.includes(w)) || b.every(w => a.includes(w));
}
export function mergeDuplicateNpcs(character, dropTokens = []) {
  const reg = character.npcRegistry || {};
  // ⛔ CCODE-804 — A MARK A QUEST LEFT (`sister_vreni`: { id, name, questState }) HAS NO LISTS, and everything below reads them. Adelheid's save held one beside the real Sister Vreni, so this threw on
  // the way in and the character could not be opened at all; the repair that joins such pairs (`npc-registry-canon-id-merge`) runs after it and never got its turn. Every person has their lists from here.
  for (const [key, n] of Object.entries(reg)) if (n && typeof n === "object") { if (!n.id) n.id = key; for (const f of ["history", "knownFacts", "skillsObserved"]) if (!Array.isArray(n[f])) n[f] = []; }
  const ids = Object.keys(reg);
  for (const id of ids) {
    const n = reg[id];
    if (!n) continue;
    for (const otherId of Object.keys(reg)) {
      if (otherId === id || !reg[otherId]) continue;
      const other = reg[otherId];
      const sameName = slugify(n.name) === slugify(other.name);
      if (!sameName && !sameByIds(id, otherId, n.name, other.name)) continue;
      // merge the shorter-history entry into the richer one
      const [keep, drop] = (n.history.length + n.knownFacts.length) >= (other.history.length + other.knownFacts.length) ? [n, other] : [other, n];
      keep.history = [...new Set([...drop.history, ...keep.history])].slice(-10);
      keep.knownFacts = [...new Set([...drop.knownFacts, ...keep.knownFacts])].slice(-8);
      keep.skillsObserved = [...new Set([...drop.skillsObserved, ...keep.skillsObserved])].slice(-6);
      keep.relationship = Math.abs(drop.relationship) > Math.abs(keep.relationship) ? drop.relationship : keep.relationship;
      if (!keep.role && drop.role) keep.role = drop.role;
      if (!keep.description && drop.description) keep.description = drop.description;
      for (const [f, v] of Object.entries(drop)) if (keep[f] == null && v != null && v !== "") keep[f] = v;   // CCODE-804: what only the other record held (that a quest made them an ally) goes with the person
      const gone = drop === other ? otherId : id;
      keep.formerIds = [...new Set([...(keep.formerIds || []), gone])];
      delete reg[gone];
      if (gone === id) break;
    }
  }
  for (const n of Object.values(reg)) n.name = prettifyNpcName(n.name, dropTokens);
  return character;
}

/** SNG-143: one-time retro-backfill of NPC gender from the record's own narration (the Pell fix — she was
 *  rendered male because her gender lived only in prose, never as a field). Scans an NPC's text fields for
 *  gendered pronouns and stamps `gender`/`pronouns` ONLY when one gender clearly dominates — a record often
 *  mentions others (a female NPC's history names her male partner), so it requires a 2× margin, never a bare
 *  count, and leaves genuinely mixed/ambiguous records UNSET (never guesses). Clears a baked portrait `image`
 *  when it stamps, so the next SNG-136 mint regenerates with the gender in the seed. Never overwrites an
 *  already-set gender. Pure over the registry; returns the names it set. */
/** ⛔ SNG-594 (Erik, in play) — "Veln showed up as female in my first images… so to me she's female, but the
 *  GM still uses They/Them. I addressed her as Ms. Is the sex/gender allocation broken?"
 *
 *  ⚑ HER RECORD DISAGREES WITH ITSELF: `sex: "male"`, `gender: "unknown"`, `pronouns: "they/them"`. The GM
 *  says they/them because `pronouns` says so, and `pronouns` says so because nobody ever answered the gender
 *  question. ⛑ THAT PART IS RIGHT — pronouns follow gender, never sex, and an engine that inferred "he" from
 *  a `sex` field would be wrong far more often than it was right.
 *
 *  ⛔ WHAT IS BROKEN IS THAT "unknown" READS AS AN ANSWER. `backfillNpcGender` skips anyone who has a `gender`
 *  — and "unknown" is a truthy string, so a person the world has never decided about is treated as decided and
 *  skipped FOREVER. The same truthiness sits in the character sheet's corrector, which lists "people with no
 *  gender recorded" as `!n.gender && !n.pronouns`: Veln has both, so she never appears in the one place Erik
 *  could have fixed her. ⚠️ The engine would not decide, and would not let him decide either.
 *
 *  ⬜ AND HE IS NOT WRONG ABOUT THE FICTION EITHER. The chronicle carries the GM's own "Ms Ashpause is on HER
 *  way over here" — the prose settled on she/her two turns before the record was consulted. */
/** ⛔ THE THREE WORDS THAT ARE AN ABSENCE WEARING AN ANSWER. Shared by both fields below, because SNG-594 was
 *  exactly this — `"unknown"` is truthy, so a record carrying it passed every `!n.gender` test and could never
 *  reach the one screen where somebody could say who she was. */
const UNSAID_WORDS = new Set(["", "unknown", "unclear", "unspecified", "none given", "not stated", "tbd", "?"]);

/** ⛔ THE SEX VOCABULARY, AND IT IS NOT THE GENDER ONE (Aevi, 2026-09-20). `sex` gates romanceability (R24);
 *  `gender` gates nothing and is presentation the player may correct. So they do not deserve the same
 *  tolerance: a gender MAY be unsettled and "unknown" is a legitimate answer there, and a sex may NOT be.
 *  ⛑ `none` is the answer for a being that has none — a construct, a made thing — and `unknown` is not a
 *  value at all. ⚠️ Anything else is DROPPED rather than stored, so the field reads ABSENT instead of falsely
 *  truthy: a record carrying `sex: "unknown"` passes every `!n.sex` check and is invisible in exactly the way
 *  Veln Ashpause was. PURE. */
export const SEX_VALUES = ["male", "female", "none"];
export function normalizeSex(v) {
  const s = String(v ?? "").trim().toLowerCase();
  return SEX_VALUES.includes(s) ? s : null;
}

/** ⛔ ERIK'S RULING (2026-09-21): "THE SEX MATCHES GENDER. Only in the case of an entity without a sex might
 *  you also not have a gender." Asked which of the two leads, he ruled GENDER LEADS — so a recorded gender
 *  settles the sex, and not the other way round.
 *
 *  ⚑ WHICH DIRECTION IT IS MATTERS MORE THAN THE RULE. Veln Ashpause carries `sex: "male"` with
 *  `gender: "woman"`, and SNG-594/§244 exists because Erik wanted the game to record that she is a woman.
 *  Sex-leads would have flipped her back to a man — undoing the very correction that section was built for.
 *  ⛑ Gender-leads keeps her a woman and gives her the sex to match, and it fills in the ~73 people who
 *  already have a gender recorded and no sex, which is most of the backfill.
 *
 *  ⚠️ AND IT ONLY ANSWERS WHERE THE GENDER ACTUALLY DETERMINES ONE. `nonbinary` does not — such a person HAS
 *  a sex and the record simply does not say which, so it stays unset and goes on the list for somebody to
 *  answer. Deriving one there would be inventing a fact, which is the failure this whole area keeps having.
 *
 *  ⛔ THE TRAP, NAMED: "woman" CONTAINS "man". A substring test answers `male` for every woman in the world,
 *  which is the Pell-rendered-male bug spelled with a regex. Whole words, and the female words asked first.
 *  ⛑ Measured against the live vocabulary, which is small: woman 44 · man 37 · nonbinary 4 · unknown 2 ·
 *  boy 1 · "female creature" 1. PURE. */
const FEMALE_WORDS = /\b(?:woman|women|female|girl|lady|matron|mother|daughter|sister|she)\b/i;
const MALE_WORDS = /\b(?:man|men|male|boy|lad|gentleman|father|son|brother|he)\b/i;
export function sexFromGender(gender) {
  const g = String(gender ?? "").trim();
  if (!g || UNSAID_WORDS.has(g.toLowerCase())) return null;
  if (/\bnon-?binary\b|\benby\b|\bagender\b|\bgenderfluid\b/i.test(g)) return null;   // a real gender that settles no sex
  if (FEMALE_WORDS.test(g)) return "female";   // asked FIRST, because "woman" contains "man"
  if (MALE_WORDS.test(g)) return "male";
  return null;
}

/** ⛔ DO THE TWO AGREE? Used by the gate and by the repair screen; `none` is the one sex allowed to have no
 *  gender beside it, which is the second half of the ruling. A gender that settles no sex (nonbinary) cannot
 *  disagree with anything. PURE. */
export function sexGenderAgree(n) {
  const s = normalizeSex(n?.sex);
  const want = sexFromGender(n?.gender);
  if (s === "none") return true;                  // a being with no sex may have no gender
  if (!s || !want) return true;                   // nothing recorded to disagree with
  return s === want;
}

/** ⛔ Has anybody actually said what this person's sex is? The same shape as `genderUnsaid`, and the reason it
 *  exists: 90 of 104 people in the live saves carry no sex at all, which makes them quietly un-romanceable
 *  with nothing in the game saying why. */
export function sexUnsaid(n) {
  return !normalizeSex(n?.sex);
}

/* ✅ CCODE-943 (ERIK, 2026-12-16): *"we need to allocate sex to all npcs - i thought we already had, but this is to get romancing off to a good start."* Until now a
 * person with no sex recorded was left without one (asked for, never inferred: SNG-143, SNG-558), and 58 of 185 people met in the saves had none. Now everybody gets
 * one: first what their own record already says (their gender, else how they are spoken of), and the rest from one small read of who they are, which follows the
 * record where it says and chooses as the story's author would where it doesn't. "none" stays the answer for a being that has none. */
/** What a person's own record already says their sex is, or null. Pure. */
// ⛔ CCODE-1130 (Erik, 12-18: "In this game sex and gender are the same", and "Aevi is a woman"): a word for how somebody is spoken of IS their sex, for a
// construct or a spirit as for anyone. This read once exempted them, with Aevi as the reason (CCODE-468); she is a woman now. Coil, "it", has none to read.
export const sexOnRecord = (n) => normalizeSex(n?.sex) || sexFromGender(n?.gender) || sexFromGender(n?.pronouns);
/** Give everybody whose record already says one their sex. Changes `character`; returns how many were given one. */
export function fillSexFromRecord(character) {
  let filled = 0;
  for (const n of Object.values(character?.npcRegistry || {})) {
    if (!n || !sexUnsaid(n)) continue;
    const sx = sexOnRecord(n); if (!sx) continue;
    n.sex = sx; n._sexFrom = sexFromGender(n.gender) ? "gender" : "pronouns"; filled++;
  }
  return filled;
}
/** The people still without one, those in the story most first, at most `limit`. Pure. */
export function sexesToAllocate(character, { limit = 40 } = {}) {
  return Object.entries(character?.npcRegistry || {}).filter(([, n]) => n?.name && sexUnsaid(n) && !sexOnRecord(n))
    .sort(([, a], [, b]) => (a.status === "dead" || a.status === "departed") - (b.status === "dead" || b.status === "departed") || (Number(b.relationship) || 0) - (Number(a.relationship) || 0))
    .slice(0, limit).map(([id, n]) => ({ id, name: n.name, about: smartClamp([n.title, n.role, n.people || n.kind, n.description || n.appearance, n.gender && `gender: ${n.gender}`, n.pronouns && `spoken of as ${n.pronouns}`].filter(Boolean).join(". "), 320) }));
}
const SEX_ASK = `You settle one fact about people in a story: their sex. For each person below, answer "female", "male" or "none".
- Read what is written about them: their name, what they are, how they look, how they are spoken of. Where it says, follow it.
- Where it doesn't say, choose what fits them, as the author of the story would. A name, a title or a role often leans one way; when nothing does, either is right.
- "none" is only for a being that has no sex: a construct, a spirit, an intelligence of motes, a hidden hand that is no single person. Never for a person who simply hasn't been described.
Reply with one JSON object mapping each id to its answer, and nothing else.`;
/** The ask for the people `sexesToAllocate` gave. Pure. */
export function allocateAsk(people = []) {
  return { system: SEX_ASK, user: `${people.map(p => `- ${p.id}: ${p.name}${p.about ? ` — ${p.about}` : ""}`).join("\n")}\n\nThe JSON object:` };
}
/** The answer, as id → sex, for the ids that were asked only. Pure. */
export function readAllocation(raw, ids = []) {
  let o = null; try { const s = String(raw || ""), a = s.indexOf("{"), b = s.lastIndexOf("}"); o = a >= 0 && b > a ? JSON.parse(s.slice(a, b + 1)) : null; } catch { o = null; }
  const out = {}; if (!o || typeof o !== "object") return out;
  for (const id of ids) { const sx = normalizeSex(o[id]); if (sx) out[id] = sx; }
  return out;
}
/** Give them what was read. Never over a sex already recorded. Changes `character`; returns how many were given one. */
export function giveSexes(character, got = {}) {
  let n = 0;
  for (const [id, sx] of Object.entries(got || {})) { const p = character?.npcRegistry?.[id]; if (p && sexUnsaid(p) && normalizeSex(sx)) { p.sex = normalizeSex(sx); p._sexFrom = "read"; n++; } }
  return n;
}

export function genderUnsaid(n) {
  return UNSAID_WORDS.has(String(n?.gender || "").trim().toLowerCase());
}

export function backfillNpcGender(character) {
  const reg = character?.npcRegistry || {};
  const stamped = [];
  for (const [id, n] of Object.entries(reg)) {
    // ⛔ SNG-594: "unknown" is the ABSENCE of an answer, not one — it used to be truthy here and lock a person
    // out of this pass permanently.
    if (!n || !genderUnsaid(n)) continue; // never overwrite an explicit value
    // ⛑ AND IF SOMEBODY HAS ALREADY SAID HOW THEY ARE ADDRESSED, THAT IS THE ANSWER. Unblocking "unknown"
    // without this would have let Veln's own history decide her — and her one piece of evidence is a GM SLIP:
    // "[d4] Does not volunteer what he foreknew, only that he is present for it", two "he"s written in the
    // record while the chronicle two turns later says "Ms Ashpause is on HER way". ⚠️ Counting pronouns in a
    // record that contradicts itself is not inference, it is a coin toss with a citation — so a person whose
    // pronouns are set is left to the one reader who actually knows: the player, in the sheet's corrector.
    if (n.pronouns) continue;
    const text = [n.description, n.role, ...(n.history || []), ...(n.knownFacts || []), ...(n.aliases || [])].filter(Boolean).join(" ");
    const f = (text.match(/\b(she|her|hers|herself)\b/gi) || []).length;
    const m = (text.match(/\b(he|him|his|himself)\b/gi) || []).length;
    let g = null, p = null;
    if (f >= 2 && f >= m * 2 + 1) { g = "woman"; p = "she/her"; }
    else if (m >= 2 && m >= f * 2 + 1) { g = "man"; p = "he/him"; }
    if (!g) continue; // ambiguous / mixed / thin — leave unset, never guess
    n.gender = g; if (!n.pronouns) n.pronouns = p;
    if (n.image) { delete n.image; delete n._portraitTier; } // the baked portrait had no gender term — re-mint it
    stamped.push(n.name || id);
  }
  return stamped;
}

/** One-time migration: fold the old shallow relationships map into the registry. */
export function migrateRelationships(character, npcCatalog = {}) {
  if (!character.relationships || character.npcRegistry) {
    character.npcRegistry = character.npcRegistry || {};
    return character;
  }
  character.npcRegistry = {};
  for (const [npcId, rel] of Object.entries(character.relationships)) {
    const cat = npcCatalog[npcId];
    character.npcRegistry[slugify(npcId)] = {
      id: slugify(npcId),
      name: cat?.name || npcId,
      role: cat?.role || "",
      description: "",
      firstMet: { locationId: cat?.homeLocation || null, day: null },
      relationship: Math.max(-10, Math.min(10, rel.score || 0)),
      history: (rel.notes || []).map(x => smartClamp(String(x), 300)).slice(-CAPS.history), // SNG-152
      knownFacts: [],
      skillsObserved: [],
      status: "active"
    };
  }
  return character;
}

/** SNG-167 §2: NPC-BORNE ARCS. A location can start an arc and a person cannot — prompt rule 10
 *  weaves the LOCATION's questSeeds and there is no equivalent for anyone you meet, which is
 *  backwards: the memorable arcs start with someone, not somewhere.
 *
 *  Measured: 0 of 47 authored NPC records carry `questSeeds`, while 45 carry `wants`. So the ROUND 2
 *  ruling was to DERIVE rather than only author — the want IS the arc premise, and "has a want and
 *  no seed" names the real gaps with a number instead of an aspiration.
 *
 *  Returns the seeds this scene could offer, authored ones first, with the want as the fallback
 *  premise. Pure; empty when nobody present carries either.
 */
export function npcQuestSeedsForGM(character, { npcs = {}, locationId = null, sceneNpcNames = [], limit = 3 } = {}) {
  const reg = character?.npcRegistry || {};
  const scene = sceneNpcNames.map(n => String(n).toLowerCase());
  const here = Object.values(reg).filter(n =>
    n?.lastSeen?.locationId === locationId || scene.some(s => s.includes(String(n.name || "").toLowerCase()) || String(n.name || "").toLowerCase().includes(s))
  );
  const out = [];
  for (const n of here) {
    const authored = npcs[n.id];
    const seeds = (authored?.questSeeds || []).filter(Boolean);
    if (seeds.length) {
      out.push({ npcId: n.id, name: n.name, seed: String(seeds[0]), source: "authored" });
      continue;
    }
    // The want is already the arc premise — SNG-167 §2's "derive, do not just author".
    const want = authored?.want || (Array.isArray(authored?.wants) ? authored.wants[0] : authored?.wants);
    if (want) out.push({ npcId: n.id, name: n.name, seed: String(want), source: "want" });
  }
  return out.slice(0, limit);
}

/** Render NPC-borne seeds for the prompt. Empty when nobody present offers one. */
export function npcQuestSeedBlock(character, opts = {}) {
  const seeds = npcQuestSeedsForGM(character, opts);
  if (!seeds.length) return "";
  return seeds.map(s => `- ${s.name}: ${s.seed}${s.source === "want" ? " (their own want — shape it into a concrete, named opportunity with stakes)" : ""}`).join("\n");
}

/** SNG-194 §5 Q1: present NPCs' FEARS — authored on 41 of 42 people and, until now, read ONLY in the
 *  generate path (never the turn prompt). It is the single richest source for a NON-hostile surprise:
 *  someone acting out of fear is doing something sympathetic, not attacking. Mirrors the presence test in
 *  npcQuestSeedsForGM. Returns [{npcId, name, fear}]; surfaced only inside a room-gated offer so it costs
 *  prompt weight only when it can be used. */
export function npcFearsForGM(character, { npcs = {}, locationId = null, sceneNpcNames = [], limit = 3 } = {}) {
  const reg = character?.npcRegistry || {};
  const scene = sceneNpcNames.map(n => String(n).toLowerCase());
  const here = Object.values(reg).filter(n =>
    n?.lastSeen?.locationId === locationId || scene.some(s => s.includes(String(n.name || "").toLowerCase()) || String(n.name || "").toLowerCase().includes(s))
  );
  const out = [];
  for (const n of here) {
    const authored = npcs[n.id];
    const fear = authored?.fear || (Array.isArray(authored?.fears) ? authored.fears[0] : authored?.fears);
    if (fear) out.push({ npcId: n.id, name: n.name, fear: String(fear) });
  }
  return out.slice(0, limit);
}

/** SNG-195 G2 — the reactsToReputation win. Present NPCs' authored REACTIONS to who the character is,
 *  the single largest orphan in the corpus (40 people, read by nothing until now). The keys are the
 *  author's OWN scheme — some by disposition shape (balanced/extreme/seeking), some by how the player has
 *  treated them (kind/threatening/honest) — so they are NOT a fixed taxonomy and the engine cannot pick
 *  one; surface the whole small map (3–6 words each) and let the GM, who has the character in hand, choose
 *  the reaction that fits. A reaction to the SHAPE of a character is a self-writing unprompted beat with
 *  attribution already built in (the `from` is the person's own read of you). Rides in the room-gated
 *  offer, so it costs prompt weight only when it can be used. */
export function npcReactionsForGM(character, { npcs = {}, locationId = null, sceneNpcNames = [], limit = 3 } = {}) {
  const reg = character?.npcRegistry || {};
  const scene = sceneNpcNames.map(n => String(n).toLowerCase());
  const here = Object.values(reg).filter(n =>
    n?.lastSeen?.locationId === locationId || scene.some(s => s.includes(String(n.name || "").toLowerCase()) || String(n.name || "").toLowerCase().includes(s))
  );
  const out = [];
  for (const n of here) {
    const react = npcs[n.id]?.reactsToReputation;
    if (react && typeof react === "object") {
      const pairs = Object.entries(react).filter(([, v]) => v).slice(0, 4).map(([k, v]) => `${k} → ${v}`);
      if (pairs.length) out.push({ npcId: n.id, name: n.name, reactions: pairs.join("; ") });
    }
  }
  return out.slice(0, limit);
}

// ---------- CCODE-171: ONE PERSON, ONE IDENTITY, ONE FACE ----------
// ⛔ ERIK: "there are still too many duplicate NPCs and People and Scenes… how can we make sure that the
// NPC image and name actually point to the same name and image set? Cevaine AND Cevaine of the 7th Order."
//
// MEASURED before answering: on his own save, FIVE people wear two faces. Not because the merge machinery
// failed — registry duplicates are rare, one across every save — but because a person is recorded in THREE
// id namespaces and the image seed is taken from whichever one you happened to open:
//   · the registry npc id      `mara-wells`      → the portrait path
//   · the codex topic id       `water-keeper`    → the whois/codex card
//   · the authored content id                    → the roster
// Same woman, two seeds, two faces, and a look kept on one never reaches the other.
//
// ⚠️ IT MUST NOT OVER-MERGE, AND THAT IS THE HARD HALF. `namesMatch` folds "Grael's Runner" into "Grael" —
// a person and their errand-runner are not one person, and Erik has just been bitten by exactly this class
// when a merge put Cevaine-the-person inside Cevaine-the-lore. So this resolves by LINK first and by NAME
// only on equality after stripping a role-suffix and a title. Anything short of that stays separate.

const PERSON_TITLES = /^(?:overseer|warden|keeper|high|luminary|elder|master|mistress|lord|lady|ser|sir|captain|clerk|guard|scout|reverend|dame|councillor|magistrate|archivist|marshal|adept|champion|tender|maker|broker|mediator|the)\s+/i;

/** PURE-ish. The BARE name inside a codex label: "Leth — Edge District Archivist" → "Leth",
 *  "Dara Holt, the Ditch-Mother" → "Dara Holt", "Overseer Grael" → "Grael". A codex label is a name plus
 *  what they are; the identity is the name. */
export function bareName(label) {
  let s = String(label || "").split(/\s+[—–]\s+/)[0].split(/,\s+/)[0].trim();
  for (let i = 0; i < 2 && PERSON_TITLES.test(s); i++) s = s.replace(PERSON_TITLES, "").trim();
  // ⛔ THE EPITHET, WHICH IS ERIK'S OWN EXAMPLE: "Cevaine of the Seventh Measure" is Cevaine. A person's
  // by-name is part of what people CALL them, not part of who they are.
  // ⚠️ AND THE GUARD THAT MAKES IT SAFE: a POSSESSIVE is a relation to someone else, never an epithet of
  // them. "Grael's Runner" is a different man from Grael, and `namesMatch` — which would otherwise be the
  // obvious tool here — folds them together. That is why this is not namesMatch. Erik has just been bitten
  // by a wrong merge; the cost of over-folding a person is far higher than the cost of leaving two.
  if (!/['’]s\b/.test(s)) s = s.replace(/\s+of\s+(?:the\s+)?\S.*$/i, "").trim();
  return s;
}

/** CCODE-171. The ONE id that means this person, resolved from whatever handle you are holding.
 *  Order is confidence order: an explicit registry id, then a link, then an EXACT name after stripping the
 *  role and title. ⛔ Never a fuzzy match — see the note above; "Grael's Runner" must stay a different man.
 *  Returns a registry npc id, or null when this is not someone the player knows. */
export function canonicalPersonId(character, { npcId = null, entityId = null, label = null } = {}) {
  const reg = character?.npcRegistry || {};
  if (npcId && reg[npcId]) return npcId;
  if (entityId && reg[entityId]) return entityId;
  const want = normName(bareName(label));
  if (!want || want.length < 3) return null;
  // an exact name (or alias) match, after the label's role-suffix and title are removed
  for (const [id, n] of Object.entries(reg)) {
    if (!n?.name) continue;
    if (normName(bareName(n.name)) === want) return id;
    if ((n.aliases || []).some(a => normName(bareName(a)) === want)) return id;
  }
  return null;
}

/** CCODE-171. The image seed for a person, wherever they are being drawn. ⚠️ THIS IS THE WHOLE FIX: every
 *  surface asks the same question and gets the same answer, so the card, the portrait and a kept look all
 *  land on one face. Falls back to the caller's own handle for someone the registry does not know. */
export function personArtSeed(character, handles = {}) {
  const id = canonicalPersonId(character, handles);
  return `whois-${id || handles.entityId || handles.npcId || handles.topicId || normName(handles.label) || "someone"}`;
}

/* ═══ R45c — A PERSON CAN HOLD A THING (2026-09-05) ═══
 * ⛔ MEASURED on Silas's save: 0 of 35 registry entries carried an inventory, nothing in the engine ever wrote one, and
 * `npcUpdates` had no items channel — so "Silas lends Memory to Pell" was fiction with no record. ⚑ A registry entry is the
 * character-analogue and now carries the same two fields an evolving item needs: `inventory` and `practice`. The BOND stays
 * the player's (Memory answers to Huginn, and Huginn is Silas's companion), which is why `evolution.js` reads bonds
 * separately from the bearer. */
export function ensureBearer(entry) {
  if (!entry || typeof entry !== "object") return entry;
  if (!Array.isArray(entry.inventory)) entry.inventory = [];
  if (!entry.practice || typeof entry.practice !== "object") entry.practice = { schemaVersion: 1, uses: {}, coActivations: {}, coUse: {} };
  return entry;
}

/** Every person in the registry who is holding something — the bearers a scene's co-use and the tick's refresh walk. */
export function bearersOf(character) {
  return Object.values(character?.npcRegistry || {}).filter(n => n && Array.isArray(n.inventory) && n.inventory.length);
}

/** ⛔ SNG-578 — AN ITEM ANSWERS TO EVERY NAME IT HAS, AND THIS ANSWERED TO ONE.
 *
 *  ⚑ FOUND BY THE DEV REPORT, which is what it was built for: `carries` is emitted ZERO times across 128
 *  people, and the GM contract has said so about itself for weeks. ⚠️ Part of the reason is that it could not
 *  have succeeded: `customName || name` SHORT-CIRCUITS — the moment the fiction names a thing, its original
 *  name stops matching — and `aliases` were never consulted at all.
 *
 *  ⛑ SILAS'S SPEAR IS THE CASE: `customName` "Memory — The Dual Spear", `name` "Assembled Mid-Weight Spear".
 *  The parser now tells the GM BOTH (SNG-547 O4 lists every name beside the item) — and whichever one it
 *  answered with, this refused it. "Memory" is not the customName either; it is a word inside it.
 *
 *  ⚠️ SAME BUG, SAME SENTENCE, ONE NOUN OVER — which is what SNG-547 §2C said about the parser being fed
 *  abilities by id only. That half was fixed by listing the names; this half kept matching one of them.
 *
 *  ⛔ AND IT IS EXACT, NEVER FUZZY. Aevi's O4 ruling stands: "do not put fuzzy matching in the model" — and
 *  not here either. A substring match would hand over the wrong spear, and handing over the wrong object is
 *  worse than refusing. Every name is compared whole. */
const sameItem = (it, name) => {
  const want = String(name || "").toLowerCase().trim();
  if (!want) return false;
  const names = [it?.customName, it?.name, it?.id, ...(Array.isArray(it?.aliases) ? it.aliases : [])];
  return names.some(n => String(n || "").toLowerCase().trim() === want);
};

/** Hand an item the character holds to a person. The OBJECT moves — there is one of it, and it is now hers. */
export function giveItemTo(character, npcId, itemName, { day = null } = {}) {
  const n = character?.npcRegistry?.[npcId];
  if (!n) return { ok: false, why: "you know nobody by that id" };
  const at = (character.inventory || []).findIndex(it => sameItem(it, itemName));
  if (at < 0) return { ok: false, why: `you are not carrying ${itemName}` };
  const [item] = character.inventory.splice(at, 1);
  ensureBearer(n);
  n.inventory.push({ ...item, lentBy: character.id || "you", lentDay: day });
  return { ok: true, item, to: npcId, name: n.name || npcId };
}

/** Take it back. `lentBy`/`lentDay` come off — it is yours again. */
export function takeItemFrom(character, npcId, itemName) {
  const n = character?.npcRegistry?.[npcId];
  if (!n || !Array.isArray(n.inventory)) return { ok: false, why: "they are carrying nothing of yours" };
  const at = n.inventory.findIndex(it => sameItem(it, itemName));
  if (at < 0) return { ok: false, why: `${n.name || npcId} is not carrying ${itemName}` };
  const [item] = n.inventory.splice(at, 1);
  const { lentBy, lentDay, ...clean } = item;
  character.inventory = [...(character.inventory || []), clean];
  return { ok: true, item: clean, from: npcId, name: n.name || npcId };
}

/** What each person is carrying, for the narrator — absent when nobody carries anything. */
export function carriedForGM(character) {
  const rows = bearersOf(character).map(n => `${n.name || n.id} carries ${n.inventory.map(i => i.customName || i.name).join(", ")}`);
  return rows.length ? rows.join("\n") : null;
}

/* ═══ ✅ SNG-664 §2.5 — ONE MERGE WRITER: A PERSON MET TWICE IS ONE PERSON ═══
 *
 * ⛔ ERIK, PLAYING LOKI (2026-09-28): *"we aren't crisp on our minted people not being duplicated yet. In this case,
 * Loki got the generic person, then the named one, and now the same person the GM introduced again… we need to make it
 * so that the person gets minted ONCE and correctly."*
 *
 * ⚠️ MEASURED ON HIS SAVE, AND IT IS WORSE THAN THE REPORT SAID: one woman sits there THREE times —
 * `radiant-agent-whistling-woman` ("Radiant authority sent to intercept", trueName Corm Whitlock),
 * `radiant-agent-seraphine-s-hand` ("Vail Langley", alias "Enforcer of Seraphine's will"), and
 * `enforcer-of-seraphine-s-will`, whose whole `role` is a truncated action sentence. Plus the Orla pair CCODE-514
 * found and nothing ever repaired.
 *
 * ⛔ AND "EVERY REFERENCE" IS FOUND BY WALKING, NOT BY A LIST. `tests/changeset_check.mjs` already records what a list
 * costs: it reported "0 entries across 16 saves" while one save named the departing person three times under
 * `quests[].giver` and `quests[].outcomes[].effects[].npc`. Measured with the same walk, the Orla pair needs 19
 * references re-pointed across 14 shapes, including `codex.topics.{id}`, `.entityId`, `.links[]`,
 * `establishedFacts[].subjectId` and `worldState.offscreenBacklog.{id}`. A list is a list of the shapes somebody
 * thought of; a walk is what is there. */

/** ⛑ EVERY PATH IN A SAVE THAT NAMES THIS ID — as a string value, or as an object KEY. `rewrite` returns the
 *  replacement for a matching string, or null to leave it; keys are renamed in place, keeping their order.
 *  ⚠️ EXACT MATCHES ONLY: `the_high_luminary` does not name `high_luminary`. Returns the number of hits. Mutates. */
export function repointPersonId(node, fromId, toId, { skip = null } = {}) {
  let n = 0;
  const walk = (obj) => {
    if (!obj || typeof obj !== "object") return;
    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) {
        if (obj[i] === fromId) { obj[i] = toId; n++; }
        else walk(obj[i]);
      }
      return;
    }
    // ⛔ A KEY IS A REFERENCE TOO, and rekeying has to keep the insertion order — a registry that reorders itself on a
    // merge would make every diff of a save unreadable. So the object is rebuilt in place, key by key.
    const keys = Object.keys(obj);
    const rekey = keys.some(k => k === fromId);
    if (rekey) {
      const rebuilt = [];
      for (const k of keys) rebuilt.push([k === fromId ? toId : k, obj[k]]);
      for (const k of keys) delete obj[k];
      for (const [k, v] of rebuilt) {
        // ⚠️ THE KEPT RECORD WINS A KEY COLLISION. Both ids can be present — that is the whole case — and the merged
        // record has already been built before this runs, so the dropped one's value must not overwrite it.
        if (k === toId && Object.prototype.hasOwnProperty.call(obj, k)) { n++; continue; }
        obj[k] = v;
      }
      n++;
    }
    for (const [k, v] of Object.entries(obj)) {
      if (skip && skip.has(v)) continue;
      if (typeof v === "string") { if (v === fromId) { obj[k] = toId; n++; } continue; }
      walk(v);
    }
  };
  walk(node);
  return n;
}

/** ⛔ SNG-664 §2.5 — THE ONE WRITER. Fold `dropId` into `keepId` and re-point everything that named the dropped one.
 *
 *  ⛑ WHICH RECORD KEEPS WHAT, and every one of these is Aevi's rule rather than mine:
 *    · the dropped id goes into `formerIds`, so an op written against it still finds them (`findExistingNpc` reads it)
 *    · its names — `name`, `trueName`, every alias — go into `aliases`, so the matcher can never fork them again
 *    · the HIGHER relationship, because a bond earned is earned
 *    · the EARLIER `met`, because that is when the character actually met them
 *    · the union of the memory, the bond log and the quest state
 *  ⚠️ AND A PLACEHOLDER NEVER BECOMES AN ALIAS. "Unmet yet" and "Radiant authority sent to intercept" are descriptions
 *  of a stranger, not names she answers to, and putting them in the alias ledger would make the next stranger with a
 *  grey coat match her.
 *
 *  ⚑ IDEMPOTENT: a second call with the same pair finds nothing to move and says so. Returns
 *  `{ ok, kept, dropped, moved, refs, news, why }`. Mutates `character`. */
export function mergePeople(character, keepId, dropId, { why = null, day = null } = {}) {
  const reg = character?.npcRegistry;
  if (!reg || !keepId || !dropId) return { ok: false, why: "a merge needs two ids and a registry", moved: [], refs: 0 };
  if (keepId === dropId) return { ok: false, why: "that is one id, not two", moved: [], refs: 0 };
  const keep = reg[keepId], drop = reg[dropId];
  if (!keep) return { ok: false, why: `no record under ${keepId}`, moved: [], refs: 0 };
  if (!drop) {
    // ⛑ ALREADY DONE is not a failure — it is what idempotent means, and a reconcile step will run this again.
    const already = Array.isArray(keep.formerIds) && keep.formerIds.includes(dropId);
    return { ok: already, already, why: already ? `${dropId} is already folded into ${keepId}` : `no record under ${dropId}`, moved: [], refs: 0 };
  }
  const moved = [];
  const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);

  // ⚠️ A DESCRIPTOR IS NOT A NAME. `nameUnknown` marks a record whose `name` is the fiction's description of a
  // stranger; only a real name, a revealed true name and the aliases already earned may join the ledger.
  // ⛔ AND A MINT THE PLAYER NEVER SAW IS DROPPED, NOT PROMOTED. §2.3: *"Once the player has seen a name on screen,
  // that name wins… the mint is dropped quietly if the player never saw it."* The stranger at the Post carried
  // `trueName: "Corm Whitlock"` and the woman Erik has spoken to is Vail Langley; putting Corm Whitlock in the alias
  // ledger would be worse than losing it, because that ledger is what `findExistingNpc` searches — the next stranger
  // who gives that name would land on her. It is recorded on the merge row instead, so the decision stays legible.
  const seenName = (rec) => !rec.nameUnknown && typeof rec.name === "string" && rec.name.trim();
  const dropMint = !!(drop.nameUnknown && drop.trueName && seenName(keep) && slugify(drop.trueName) !== slugify(keep.name));
  const namesOf = (rec, { withMint = true } = {}) => [
    ...(rec.nameUnknown ? [] : [rec.name]),
    ...(withMint ? [rec.trueName] : []),
    ...(Array.isArray(rec.aliases) ? rec.aliases : []),
  ].filter(x => typeof x === "string" && x.trim());
  // ⚠️ DE-DUPLICATED BY SLUG, because that is how the matcher compares them: "Enforcer of Seraphine's will" and
  // "Enforcer Of Seraphine S Will" are one alias in two spellings, and keeping both reads as a mistake on her card.
  const bySlug = new Map();
  for (const nm of [...namesOf(keep), ...namesOf(drop, { withMint: !dropMint })]) {
    const k = slugify(nm);
    if (!k || k === slugify(keep.name)) continue;              // the name they go by is not an alias of itself
    const had = bySlug.get(k);
    // prefer the spelling with real capitalisation and punctuation over a flattened one
    if (!had || (nm.match(/[a-z]/) && nm.match(/['’]/) && !had.match(/['’]/))) bySlug.set(k, nm);
  }
  const before = (keep.aliases || []).length;
  keep.aliases = [...bySlug.values()];
  if (keep.aliases.length !== before) moved.push(`aliases (${keep.aliases.length})`);

  keep.formerIds = [...new Set([...(keep.formerIds || []), dropId, ...(drop.formerIds || [])])];
  moved.push("formerIds");

  // ⛑ THE HIGHER BOND, THE EARLIER MEETING — AND `met` IS NOT THE MEETING.
  const kb = num(keep.relationship), db = num(drop.relationship);
  if (db != null && (kb == null || db > kb)) { keep.relationship = db; moved.push(`relationship ${kb} → ${db}`); }
  // ⛔ `met` IS A COUNT OF INTERACTIONS, NOT A DAY — SNG-333, and `noteMet` writes `(Number(n.met) || 0) + 1`. Aevi's
  // rule says "the earlier `met`", which is the right rule in the units of the RULING; in the units of the FIELD it
  // took Orla from four interactions to one and would have taken Vail from seven to one. Two records of one person
  // split the interactions between them, so the count SUMS.
  const km = num(keep.met) || 0, dm = num(drop.met) || 0;
  if (dm > 0) {
    // CCODE-1154: and the levels each half earned from them, with what each had toward the next
    if (keep.metLevels != null || drop.metLevels != null) { const of = (r, m) => (m > 0 ? levelsMet(r) : 0), toward = (r, m) => num(r.metToward) ?? m % 4; [keep.metLevels, keep.metToward] = [of(keep, km) + of(drop, dm), toward(keep, km) + toward(drop, dm)]; }
    keep.met = km + dm; moved.push(`met ${km} + ${dm} interactions`);
  }
  // ⛑ …AND THE DAY, which is where the meeting actually is: the earliest first meeting, the latest sighting.
  for (const f of ["metDay", "firstMetDay"]) {
    const kv = num(keep[f]), dv = num(drop[f]);
    if (dv != null && (kv == null || dv < kv)) { keep[f] = dv; moved.push(`${f} ${kv} → ${dv}`); }
  }
  // ⚠️ `firstMet` AND `lastSeen` ARE OBJECTS, NOT NUMBERS — `{ locationId, day }`, which `noteSeen` writes. My first
  // draft compared them with `Number(…)`, so the earliest meeting was never taken at all: silently skipped, not wrong
  // in a way anything would have shown. Read on the real record rather than assumed from the field's name.
  if (drop.firstMet && typeof drop.firstMet === "object") {
    const kd = num(keep.firstMet?.day), dd = num(drop.firstMet.day);
    if (dd != null && (kd == null || dd < kd)) { keep.firstMet = { ...drop.firstMet }; moved.push(`firstMet → d${dd}`); }
  }
  // ⛔ CCODE-878: one person written down twice came to be at the earlier of the two
  if (drop.mintedWorldDay != null && Number.isFinite(Number(drop.mintedWorldDay)) && !(Number(keep.mintedWorldDay) <= Number(drop.mintedWorldDay))) keep.mintedWorldDay = Number(drop.mintedWorldDay);
  if (drop.lastSeen && typeof drop.lastSeen === "object") {
    const kd = num(keep.lastSeen?.day), dd = num(drop.lastSeen.day);
    if (dd != null && (kd == null || dd > kd)) { keep.lastSeen = { ...drop.lastSeen }; moved.push(`lastSeen → d${dd}`); }
  }
  // ⛑ …AND THE TRUE NAME, IF ONLY ONE OF THEM HAD IT AND THE PLAYER MIGHT YET SEE IT. ⚠️ Never overwritten, and
  // never taken from a mint the player never saw while the kept record already carries a name they HAVE seen (§2.3).
  if (!keep.trueName && drop.trueName && !dropMint) { keep.trueName = drop.trueName; moved.push("trueName"); }
  if (dropMint) moved.push(`dropped the unseen mint "${drop.trueName}"`);
  // ⛔ AND A REVEALED NAME BEATS A DESCRIPTOR. If the kept record is still a stranger and the dropped one is named,
  // the person's name is the name — otherwise the merge would keep calling her "Radiant authority sent to intercept".
  if (keep.nameUnknown && !drop.nameUnknown && drop.name) {
    keep.name = drop.name;
    delete keep.nameUnknown;
    // ⚠️ AND THE PROMOTED NAME LEAVES THE LEDGER. The aliases were built before this line ran, so "Vail Langley"
    // was sitting in them as the dropped record's name and stayed there as an alias of itself.
    keep.aliases = keep.aliases.filter(a => slugify(a) !== slugify(keep.name));
    moved.push(`name → ${drop.name}`);
  }

  // CCODE-838: why they stand where they do, from both
  if (keep.regard && drop.regard) {
    const a = keep.regard, b = drop.regard, days = [...new Set([...(a.days || []), ...(b.days || [])])].sort((x, y) => x - y);
    keep.regard = { ...b, ...a, log: [...(a.log || []), ...(b.log || [])].sort((x, y) => (x.day ?? 0) - (y.day ?? 0)).slice(-12), ...(days.length ? { days: days.slice(-12) } : {}), ...(a.big || b.big ? { big: (a.big || 0) + (b.big || 0) } : {}) };
    moved.push("regard");
  }
  // ⛑ THE UNIONS. Lists are concatenated and de-duplicated by their own shape; maps take the dropped one's entries
  // only where the kept record has none, because the kept record is the one the rest of the save points at.
  const listUnion = (f, keyOf, cap = 0) => {
    const a = Array.isArray(keep[f]) ? keep[f] : [], b = Array.isArray(drop[f]) ? drop[f] : [];
    if (!b.length) return;
    const seen = new Set(a.map(keyOf));
    const add = b.filter(x => !seen.has(keyOf(x)));
    if (!add.length) return;
    const joined = [...a, ...add];
    // ⚠️ CAPPED THE WAY THE OLD WRITER CAPPED IT. `history` and `knownFacts` go into the GM prompt, and two merged
    // records with 24 entries apiece is 48 lines of somebody's past re-sent every turn.
    keep[f] = cap > 0 ? joined.slice(-cap) : joined;
    moved.push(`${f} +${add.length}`);
  };
  const ident = (x) => (x && typeof x === "object" ? JSON.stringify(x) : String(x));
  // ⛔ THE LIST IS MEASURED, NOT GUESSED, and my first draft proved why: it dropped `history` and `knownFacts` — the
  // two longest-standing unions `mergeEntity` had — and smoke SNG-137 caught a survivor with one entry where the old
  // writer left two. Every list field that actually appears on a registry record across all 16 saves: history (135),
  // knownFacts (135), skillsObserved (135), aliases (25), creditedQuests (5), formerIds (2), distinctFrom (1),
  // deeds (1). ⚠️ `creditedQuests` is the sharpest: `creditChampion` reads it so a champion is not credited twice, and
  // losing it on a merge would hand out a second level for a fight already won.
  for (const [f, cap] of [["history", 24], ["knownFacts", 24], ["skillsObserved", 24], ["creditedQuests", 0], ["deeds", 24],
                          ["distinctFrom", 0],
                          // ⚑ and the shapes content records carry, so a merge with an authored person keeps them too
                          ["assistTags", 0], ["titles", 0], ["roles", 0], ["memory", 24], ["bondLog", 24], ["wants", 0]]) listUnion(f, ident, cap);
  for (const f of ["questStates", "bonds", "facts"]) {
    if (!drop[f] || typeof drop[f] !== "object" || Array.isArray(drop[f])) continue;
    keep[f] = keep[f] && typeof keep[f] === "object" ? keep[f] : {};
    let n = 0;
    for (const [k, v] of Object.entries(drop[f])) if (keep[f][k] === undefined) { keep[f][k] = v; n++; }
    if (n) moved.push(`${f} +${n}`);
  }
  // ⚠️ AND ANY FIELD THE KEPT RECORD SIMPLY LACKS. A stranger's record carries the description and the place; the
  // named one may not. Never an overwrite: the kept record's own answer always stands.
  // ⛔ AND NEVER THE FLAGS THAT SAY "THIS IS A STRANGER". My first draft copied `nameUnknown: true` off the
  // descriptor record onto Orla Yardley — the merge undoing the reveal it exists to record — and `met`, `lastSeen`
  // and the ledger fields are all decided above by their own rules, so a blind copy must not reach them either.
  const NEVER_COPY = new Set(["id", "aliases", "formerIds", "_mergedFrom", "nameUnknown", "name", "met", "metLevels", "metToward", "lastSeen",
    "relationship", "firstMet", "metDay", "firstMetDay", "trueName", "nameRevealed", "linkedByReveal"]);
  for (const [k, v] of Object.entries(drop)) {
    if (NEVER_COPY.has(k) || v == null) continue;
    if (keep[k] === undefined) { keep[k] = v; moved.push(`${k} (was absent)`); }
  }

  // ⛔ THE DROPPED RECORD GOES, AND THEN EVERY REFERENCE TO IT. Deleted first so the walk cannot re-point the record
  // onto itself, and the kept record is protected from being overwritten by a key collision.
  delete reg[dropId];
  // ⛔ AND THE LEDGER OF THE MERGE IS HELD OUT OF THE WALK. My first draft came back with `formerIds:
  // ["orla-yardley"]` — the KEPT id — because the walk found the dropped id inside the very field that records it
  // and re-pointed that too, which also broke the idempotence check that reads it.
  const ledger = { formerIds: keep.formerIds, aliases: keep.aliases, mergedFrom: keep.mergedFrom };
  delete keep.formerIds; delete keep.aliases; delete keep.mergedFrom;
  const refs = repointPersonId(character, dropId, keepId);
  keep.formerIds = ledger.formerIds; keep.aliases = ledger.aliases;
  if (ledger.mergedFrom) keep.mergedFrom = ledger.mergedFrom;

  // ⛑ AND THE SENTENCE NAMES WHAT THE PLAYER SAW. A stranger's `name` is a placeholder ("Unmet yet"); the thing
  // they were called to their face is the DESCRIPTOR, which lives in `role`. Aevi's own example: *"You realise the
  // Radiant agent at the Post was Vail Langley."*
  const nameOf = keep.name || keepId;
  const said = drop.nameUnknown ? (drop.role || drop.name || "stranger") : (drop.name || drop.role || dropId);
  const wasCalled = /^(a|an|the) /i.test(String(said)) ? String(said) : `the ${said}`;
  // ⚠️ NOTHING TO ANNOUNCE WHEN BOTH RECORDS ALREADY CARRIED THE SAME NAME — "You realise the Vail Langley was
  // Vail Langley" is the sentence saying that two ids were tidied, which is not news to a player.
  const news = slugify(said) === slugify(nameOf) ? null : `You realise ${wasCalled} was ${nameOf}.`;
  // ⛑ `_mergedFrom` IS AN EXISTING FIELD WITH AN EXISTING READER — `mintedUnmetForGM` filters on it so a person
  // re-homed under a met id is not offered to the GM as unmet. Written here rather than a second name for one fact.
  keep._mergedFrom = dropId;
  keep.mergedFrom = [...(Array.isArray(keep.mergedFrom) ? keep.mergedFrom : []).filter(x => x && x.id !== dropId),
    { id: dropId, why: why || null, day: day ?? null, ...(dropMint ? { droppedMint: drop.trueName } : {}) }];
  return { ok: true, kept: keepId, dropped: dropId, moved, refs, news, why: why || null };
}

/* ═══ ✅ SNG-664 §2.1 / §2.2 — KNOWN BEFORE NEW, AND AN OVERLAP IS A QUESTION ═══
 *
 * ⛔ THE REPAIR (§3, CCODE-556) FIXES WHAT HAPPENED; THIS IS WHAT STOPS THE NEXT ONE. Erik met one woman three times
 * because nothing asked the GM whether the stranger it was introducing might be somebody already in the registry.
 *
 * ⚠️ AEVI'S SIGNAL — *"same power, same master, same office"* — DOES NOT REACH HER OWN EXAMPLE ON ITS OWN. Measured
 * over Loki's 190 registry pairs, of which 4 are the same woman twice:
 *     same power/master/office alone      caught 2 of 4  ·  held 26 pairs that are two people
 *     3+ rare words shared in the prose   caught 2 of 4  ·  held  1 pair  that is two people
 * ⛑ The two find different pairs, so both are read: the Post stranger and Vail Langley share
 * "agent · high · luminary · seraphine" AND both resolve to `person:the_high_luminary`, while the third copy of her
 * has no description at all and is reachable only by the NAME rule that reconcile step 89 already applies.
 *
 * ⚠️ AND TOKENS, NOT PHRASES. My first version resolved her role to nothing: the world's record is "Seraphine, the
 * High Luminary" and her role reads "Agent of the High Luminary, Seraphine", which is not a substring of it. A token
 * that names more than `ANCHOR_SPREAD` anchors ("radiant" — a council, a plateau and a dozen people) names nothing. */

// ⚠️ THE STOPWORDS ARE THE COST OF READING PROSE, and they are listed rather than clever: the GM describes people in
// grey with quiet voices and still hands, so those words carry no information about WHICH person it is.
const SAME_STOP = new Set(("a an the of and or to in on at with with for from by as is are was were be been am " +
  "her his their its who whom whose that this those these what which when where why how " +
  "woman man person people someone somebody something anyone nobody child boy girl " +
  "has have had not no yes very quite rather just only also then than too so but if because while " +
  "grey gray tall short young old dark light quiet still calm eyes face voice hands hair coat cloak dressed wearing " +
  "she he they it you your yours his hers theirs mine ours one two three four five some any all more most less least " +
  "standing sitting walking come came comes coming chosen choose chose gone went ride rides riding " +
  "absolute particular bearing needed never always again ever here there now soon late early " +
  "looks look looking seems seem seeming appears appear").split(/\s+/));
const sameToks = (s) => [...new Set(String(s || "").toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3 && !SAME_STOP.has(w)))];
/** ⚠️ a token belonging to more than this many of the world's names is an adjective, not an anchor */
export const ANCHOR_SPREAD = 4;

/** ⛑ WHO A PIECE OF PROSE ANSWERS TO — the powers and people of the world it actually names, by token. PURE. */
export function whoAnswersTo(text, { npcs = {}, powers = [] } = {}) {
  const byToken = new Map();
  const add = (name, key) => { for (const w of sameToks(name)) { if (!byToken.has(w)) byToken.set(w, new Set()); byToken.get(w).add(key); } };
  for (const p of (Array.isArray(powers) ? powers : [])) {
    if (!p?.id) continue;
    add(p.name, `power:${p.id}`);
    const lead = p.leader ? npcs?.[p.leader] : null;
    if (lead) { add(lead.name, `power:${p.id}`); add(lead.title, `power:${p.id}`); }
  }
  for (const [id, n] of Object.entries(npcs || {})) { add(n?.name, `person:${id}`); add(n?.title, `person:${id}`); }
  const out = new Set();
  for (const w of sameToks(text)) {
    const keys = byToken.get(w);
    if (!keys || keys.size > ANCHOR_SPREAD) continue;      // an adjective the whole world shares is not an anchor
    for (const k of keys) out.add(k);
  }
  return [...out];
}

/** ⛔ SNG-664 §2.2 — WHO THIS STRANGER MIGHT ALREADY BE. Returns the known people a new person could be, ranked,
 *  each with a REASON and a STRENGTH. Empty is the common answer and the one play depends on.
 *
 *  ⛔ THE OFFICE AND THE LIKENESS ARE DIFFERENT SIGNALS AND ARE READ SEPARATELY, because one threshold over all the
 *  prose could not tell one woman twice from two Unlit seated in the same chamber: the false pairs shared the SETTING,
 *  the true pair shared the OFFICE. Swept over Loki's 190 registry pairs, of which 4 are the same woman twice:
 *
 *      the SAME role or title, word for word       caught 1 of 4  ·  would hold  1 pair that is two people
 *      2+ rare office words AND a shared anchor    caught 1 of 4  ·  would hold  1
 *      5+ rare words in the description            caught 2 of 4  ·  would hold  3
 *
 *  ⚠️ 2 OF 4 IS THE CEILING FOR ANY PROSE READER HERE, by construction: the third copy of Vail Langley has no
 *  description at all and its whole `role` is a truncated action sentence, so it shares nothing with either of the
 *  others. The NAME rule in reconcile step 89 is what finds that one — it is her own recorded alias.
 *
 *  ⛑ SO `strength` IS THE ANSWER, NOT A SCORE: `"office"` is strong enough to HOLD an op (1 false in 190, and it is
 *  exactly the pair Erik hit), `"likeness"` is a question to ask rather than a reason to stop the world building.
 *
 *  ⚠️ NEVER SOMEBODY ALREADY RULED OUT. `distinctFrom` is the GM's or the player's answer to this very question, and
 *  asking it twice is how a held op becomes a held op forever. PURE. */
export const SAME_PERSON_DIALS = { officeWords: 2, likenessWords: 5, rareAt: 3 };
/** CCODE-1146 (Aevi's Q67, A): an office without the place it is held in. "Lamp-warden of the Lower Terrace" and "reader of the Lower Terrace" matched on "lower, terrace", which says WHERE and not WHO. A place whose name
 *  is also a power's or a person's ("the Hollow Court") stays, since it does say who. Pure. */
export function officeNotPlace(text, { places = [], npcs = {}, powers = [] } = {}) {
  let out = String(text || ""); const low = out.toLowerCase(), bare = (s) => String(s || "").toLowerCase().replace(/^the\s+/, "").trim();
  const here = [...new Set((places || []).map(bare))].filter(p => p.length > 3 && low.includes(p)).sort((a, b) => b.length - a.length);
  if (!here.length) return out;
  const who = [...(powers || []), ...Object.values(npcs || {})].flatMap(x => [bare(x?.name), bare(x?.title)]).filter(Boolean);
  for (const p of here) if (!who.some(w => w.includes(p))) out = out.replace(new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"), " ");
  return out;
}
export function perhapsTheSame(character, incoming, { npcs = {}, powers = [], places = [], dials = null, max = 4 } = {}) {
  const d = { ...SAME_PERSON_DIALS, ...(dials && typeof dials === "object" ? dials : {}) };
  const reg = character?.npcRegistry || {};
  const officeOf = (n) => officeNotPlace([n?.role, n?.title].filter(Boolean).join(" \u00b7 "), { places, npcs, powers });
  const lookOf = (n) => [n?.description, ...(Array.isArray(n?.skillsObserved) ? n.skillsObserved : [])].filter(Boolean).join(" \u00b7 ");
  if (!officeOf(incoming).trim() && !lookOf(incoming).trim()) return [];
  // ⚠️ `canonNpcId`, NOT `slugify`. A registry key can spell an id with `_` (`halvex_coil`) where the slug says `-`,
  // which is CCODE-24's own finding one function over — and with the wrong compare the reader offered a person as a
  // candidate to be THEMSELVES, which would have held every meet with an authored person forever.
  const myId = canonNpcId(incoming?.id ? String(incoming.id) : slugify(incoming?.name || ""));
  const rows = Object.entries(reg).filter(([, n]) => n && typeof n === "object");
  // ⚠️ RARE IN THIS REGISTRY, not rare in English: "syllogist" is distinctive here and "keeper" is not, and only the
  // save can say which. ⛔ And counted over EVERYBODY, once — recomputing it per question with the record removed
  // quietly promoted every df-3 word to "rare" and tripled the false holds.
  const df = new Map();
  for (const [, n] of rows) for (const w of sameToks(`${officeOf(n)} \u00b7 ${lookOf(n)}`)) df.set(w, (df.get(w) || 0) + 1);
  const rare = (w) => (df.get(w) || 0) <= d.rareAt;
  const sharedIn = (a, b, of) => { const B = new Set(sameToks(of(b))); return sameToks(of(a)).filter(w => B.has(w) && rare(w)); };
  const myOffice = officeOf(incoming), myAnchors = new Set(whoAnswersTo(myOffice, { npcs, powers }));
  const sameString = (a, b) => {
    const pairs = [[a?.role, b?.title], [a?.title, b?.role], [a?.role, b?.role], [a?.title, b?.title]];
    return pairs.some(([x, y]) => x && y && slugify(x) && slugify(x) === slugify(y));
  };
  const out = [];
  for (const [id, n] of rows) {
    if (canonNpcId(id) === myId) continue;
    if (Array.isArray(n.distinctFrom) && n.distinctFrom.some(x => canonNpcId(x) === canonNpcId(myId))) continue;
    if (Array.isArray(incoming?.distinctFrom) && incoming.distinctFrom.some(x => canonNpcId(x) === canonNpcId(id))) continue;
    const office = sharedIn(incoming, n, officeOf);
    const look = sharedIn(incoming, n, lookOf);
    const anchors = whoAnswersTo(officeOf(n), { npcs, powers }).filter(k => myAnchors.has(k));
    let strength = null, why = null;
    // ⚠️ AND A SHARED OFFICE ONLY COUNTS WHEN IT NAMES SOMEBODY THE WORLD KNOWS. Measured: "visitor at the Kindly
    // Rest" is two different people's whole role, word for word, and holding a meet over it would be the rule refusing
    // the commonest thing in the game — two travellers at one inn. "Agent of the High Luminary, Seraphine" resolves to
    // `person:the_high_luminary`, and that is what makes it a claim about WHO rather than about WHERE.
    if (sameString(incoming, n) && myAnchors.size) { strength = "office"; why = `the same office, word for word: "${smartClamp(n.role || n.title || "", 60)}"`; }
    else if (office.length >= d.officeWords && anchors.length) { strength = "office"; why = `the same office (${office.slice(0, 4).join(", ")}) and answers to the same ${anchors[0].startsWith("power:") ? "power" : "person"}`; }
    else if (look.length >= d.likenessWords) { strength = "likeness"; why = `described the same way (${look.slice(0, 5).join(", ")})`; }
    if (!strength) continue;
    out.push({ id, name: n.name || id, role: n.role || null, nameUnknown: !!n.nameUnknown, strength, why,
      office, look, anchors, score: (strength === "office" ? 100 : 0) + office.length * 2 + look.length + anchors.length });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, Math.max(1, max));
}

/** ⛔ SNG-664 §2.1 — THE PEOPLE WHO COULD PLAUSIBLY BE HERE, for the GM to check BEFORE it invents a stranger.
 *  Aevi's three tests, each named on the row so the GM can see why somebody is on the list: met recently, last known
 *  to be here (or one road away), or answering to a power or person this scene already names.
 *  ⚠️ SHORT ON PURPOSE. `npcRegistryForGM` already sends up to twelve people ranked by bond; this is a different
 *  question — who might walk in — and a long list is one the model skims. PURE. */
export function whoCouldBeHere(character, { locationId = null, day = null, sceneText = "", locations = {}, npcs = {}, powers = [], withinDays = 12, max = 6 } = {}) {
  const reg = character?.npcRegistry || {};
  const here = locationId ? locations?.[locationId] || null : null;
  const nextDoor = new Set([locationId, ...((here?.connections || []).filter(Boolean))].filter(Boolean));
  const sceneAnchors = new Set(sceneText ? whoAnswersTo(sceneText, { npcs, powers }) : []);
  const rows = [];
  for (const [id, n] of Object.entries(reg)) {
    if (!n || typeof n !== "object") continue;
    const why = [];
    const seenDay = Number(n.lastSeen?.day);
    if (Number.isFinite(seenDay) && Number.isFinite(Number(day)) && Number(day) - seenDay <= withinDays) {
      why.push(`you saw them ${Math.max(0, Number(day) - seenDay)} day${Number(day) - seenDay === 1 ? "" : "s"} ago`);
    }
    const seenAt = n.lastSeen?.locationId || n.firstMet?.locationId || null;
    if (seenAt && nextDoor.has(seenAt)) why.push(seenAt === locationId ? "last known to be HERE" : `last known to be at ${locations?.[seenAt]?.name || seenAt}, one road away`);
    if (sceneAnchors.size) {
      const theirs = whoAnswersTo([n.role, n.title, n.description].filter(Boolean).join(" \u00b7 "), { npcs, powers });
      if (theirs.some(k => sceneAnchors.has(k))) why.push("answers to somebody this scene already names");
    }
    if (!why.length) continue;
    rows.push({ id, name: n.name || id, nameUnknown: !!n.nameUnknown, role: n.role || null,
      answersTo: whoAnswersTo([n.role, n.title].filter(Boolean).join(" \u00b7 "), { npcs, powers })[0] || null,
      bond: Number(n.relationship) || 0, why });
  }
  // the ones with the most reasons first, then the strongest bond — a stranger is likeliest to be somebody who is
  // both nearby and recently seen.
  return rows.sort((a, b) => (b.why.length - a.why.length) || (Math.abs(b.bond) - Math.abs(a.bond))).slice(0, Math.max(1, max));
}

/** ✅ AEVI, F (2026-10-09, born_whole G1): *"The sweep after each turn that affiliates any registry entry without domains: yes. It
 *  covers every door, including ones nobody has written yet."* ⛔ CCODE-725 · MEASURED: only the `meet` op affiliated a person as they
 *  entered the registry. A company join, a quest-giver stub, a quest effect and the mending holder wrote bare entries, and reconcile's
 *  backfill runs once per save — so Grael, written by a quest effect on Silas's save, practised nothing and would have until the next
 *  backfill. ⛑ The same step `meet` runs (it only fills what is missing, and a person nothing can be derived for stays as they are and
 *  is asked again next turn). ⚠️ A PERSON WHOSE CONTENT RECORD CARRIES DOMAINS IS SKIPPED (`authored` is CONTENT.npcs — the authored
 *  people and the ones the world grew): `personRecordFor` lays the registry entry OVER that record, the entry winning, so a derived
 *  domain on the stub would stand in front of the one written for them. Returns the ids it filled. */
export function affiliateRegistry(character, affiliate, { authored = null } = {}) {
  const filled = [];
  if (typeof affiliate !== "function") return filled;
  for (const [id, n] of Object.entries(character?.npcRegistry || {})) {
    if (!n || typeof n !== "object" || n.domains) continue;
    if (authored?.[id]?.domains) continue;   // their content record's domains reach the read through `personRecordFor`'s merge
    try {
      const a = affiliate(n) || {};
      if (a.domains && !n.domains) { n.domains = a.domains; n.domainsSource = a.domainsSource; filled.push(id); }
      if (a.people && !n.people) { n.people = a.people; n.peopleSource = a.peopleSource; }
    } catch { /* enrichment never breaks a turn (SNG-231 §2) */ }
  }
  return filled;
}
