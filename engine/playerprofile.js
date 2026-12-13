import { practiceSkill } from "./inventory.js"; // SNG-339 §3: training grows by doing, at the one place every action is recorded
import { smartClamp } from "./namematch.js";    // CCODE-355: a player's words are clamped on a word, never sliced
// playerprofile.js — play-style accrual + player identity.
// SNG-BATCH-7 Phase 1: the profile is now IDENTITY (playerKey/displayName/
// charactersPlayed); the earned STYLE (tendencies/aptitudes/actionCount) lives on
// each CHARACTER — accrued from how THAT character is played. These functions are
// generic over any "style holder" (a character); the caller passes the character.
// Every action carries intent tags; those accumulate as tendencies; crossing
// thresholds grants aptitudes — bonuses AND costs — that feed straight into resolve.js.

const TAG_TO_TENDENCY = {
  plan: "strategic", scout: "strategic", prepare: "strategic", ambush: "strategic",
  attack: "physical", climb: "physical", force: "physical", labor: "physical", brawl: "physical",
  persuade: "social", charm: "social", negotiate: "social", comfort: "social", rapport: "social",
  study: "cerebral", investigate: "cerebral", analyze: "cerebral", read: "cerebral", meditate: "cerebral",
  gamble: "carousing", drink: "carousing", revel: "carousing",
  risky: "risky", reckless: "risky",
  careful: "cautious", retreat: "cautious", defend: "cautious", guard: "cautious",
  help: "generous", give: "generous", rescue: "generous", heal: "generous",
  threaten: "ruthless", steal: "ruthless", extort: "ruthless", coerce: "ruthless", intimidate: "ruthless",
  // SNG-113 — new tendencies for the expanded roster (+ inverse "worldliness" components)
  sneak: "stealth", hide: "stealth", stealth: "stealth",
  deceive: "deception", lie: "deception", feint: "deception", bluff: "deception",
  sustain: "patient", endure: "patient", ritual: "patient", persist: "patient",
  craft: "craft", forge: "craft", repair: "craft", make: "craft", mend: "craft",
  lead: "leadership", rally: "leadership", command: "leadership", coordinate: "leadership",
  devote: "devotion", pray: "devotion", dedicate: "devotion",
  // SNG-113 §4a — the romantic/flirt tags (added SNG-100) finally have a home: the amorous tendency.
  romantic: "amorous", flirt: "amorous", woo: "amorous", seduce: "amorous"
};

const DECAY = 0.995; // legacy default — real value now lives in rules.aptitudeDecay (SNG-113)

// ---------- SNG-BATCH-9 §3: content rating (the profile ceiling) ----------
// The ceiling lives on the player profile (the BATCH-7 identity anchor). It governs three
// consumers: (a) GM narration tone, (b) generation ceiling, (c) the per-entity rating tag.
// CEILING CONTROL is load-bearing: Erik sets it per family profile; a profile CANNOT
// self-elevate; R/R+ require an adult gate Erik controls; a minor profile can never exceed
// PG-13. The two FLOORS (no prohibited content; a minor is never romantic/sexual) are
// absolute and rating-INDEPENDENT — enforced at the generation birth-validator, not here.

export const RATING_ORDER = ["G", "PG", "PG-13", "R", "R+"];
export const RATING_LEVEL = { "G": 0, "PG": 1, "PG-13": 2, "R": 3, "R+": 4 };
const ADULT_MIN = "R";      // R and above require the adult gate
const MINOR_CAP = "PG-13";  // a minor profile can never be set above this

export function defaultRating() { return { preset: "PG-13", setBy: null, isMinor: false, updatedAt: null, adultVerified: false }; }
export function ratingCeiling(profile) { return profile?.rating?.preset || "PG-13"; }
export function ratingLevel(profile) { return RATING_LEVEL[ratingCeiling(profile)] ?? 2; }
export function isMinorProfile(profile) { return !!profile?.rating?.isMinor; }

/** Can this profile be set to targetPreset? Enforces the three ceiling-control rules.
 *  authority = who is setting it (a profile setting ITSELF cannot raise its ceiling);
 *  adultGate = an explicit Erik-controlled confirm, required for R/R+. */
export function canSetRating(profile, targetPreset, { authority = null, adultGate = false } = {}) {
  if (!(targetPreset in RATING_LEVEL)) return { ok: false, reason: "unknown rating" };
  const target = RATING_LEVEL[targetPreset];
  if (isMinorProfile(profile) && target > RATING_LEVEL[MINOR_CAP])
    return { ok: false, reason: `a minor profile cannot be set above ${MINOR_CAP}` };
  if (target >= RATING_LEVEL[ADULT_MIN] && !adultGate)
    return { ok: false, reason: `${targetPreset} requires the adult gate Erik controls` };
  if (authority && authority === profile?.playerKey && target > ratingLevel(profile))
    return { ok: false, reason: "a profile cannot raise its own ceiling" };
  return { ok: true };
}

/** Apply a ceiling change if permitted; returns the verdict (no-op on refusal). SNG-052: a
 *  successful R/R+ set records adultVerified so the adult-gate confirmation PERSISTS (the
 *  checkbox binds to it and stays checked on reopen); a sub-R set leaves it as-is (an explicit
 *  revoke clears it at the call site). */
export function setRating(profile, targetPreset, opts = {}) {
  const verdict = canSetRating(profile, targetPreset, opts);
  if (!verdict.ok) return verdict;
  const isAdult = RATING_LEVEL[targetPreset] >= RATING_LEVEL[ADULT_MIN];
  profile.rating = {
    ...(profile.rating || defaultRating()), preset: targetPreset, setBy: opts.authority || "erik", updatedAt: Date.now(),
    adultVerified: isAdult ? true : (profile.rating?.adultVerified || false)
  };
  return { ok: true };
}

/** SNG-052: revoke a profile's persisted adult authorization — clears adultVerified and drops
 *  any R/R+ ceiling back to PG-13. Called when Erik unchecks the adult gate and saves. */
export function revokeAdultGate(profile) {
  profile.rating = profile.rating || defaultRating();
  profile.rating.adultVerified = false;
  if (ratingLevel(profile) >= RATING_LEVEL[ADULT_MIN]) profile.rating.preset = "PG-13";
  return profile.rating;
}

/** Mark/unmark a profile as a minor. Setting minor also caps the ceiling down to PG-13. */
export function setMinorFlag(profile, isMinor) {
  profile.rating = profile.rating || defaultRating();
  profile.rating.isMinor = !!isMinor;
  if (isMinor && ratingLevel(profile) > RATING_LEVEL[MINOR_CAP]) profile.rating.preset = MINOR_CAP;
  return profile.rating;
}

/** Identity-only now (SNG-BATCH-7); SNG-BATCH-9 adds the content-rating ceiling. */
export function newProfile(playerKey, displayName = "") {
  return { schemaVersion: 2, playerKey, displayName, charactersPlayed: [], history: [], rating: defaultRating() };
}

export const WISHES_MAX = 600;

/** ⛔ CCODE-355 — WHAT THIS PLAYER WANTS FROM THE GAME.
 *
 *  ⛔ ERIK, 2026-09-16: "Courtney would like to spend her time in the game collecting herbs and painting at a cabin
 *  overlooking the valley... she isn't the type of person who typically plays RPGs - so let's make this really engaging
 *  and beautiful for her. She likes spirituality... She wouldn't mind some adventure and intrigue - but it needs to be
 *  less heavy."
 *
 *  ⚑ THERE WAS NO FIELD FOR THIS ANYWHERE. Tone had dials (rating, bluntness, plainness, pacing, presence); interests had
 *  nothing — the bio reads as backstory and is fixed at creation, aspirations are two craft ids, and the personal arc is
 *  generated "mythic, tragic-or-heroic". A tabletop table settles this at session zero; this is that note, on the profile,
 *  so it follows the PLAYER to every character and every device. Returns null when unset. */
export function playerWishesForGM(profile) {
  const raw = String(profile?.wishes ?? "").replace(/\s+/g, " ").trim();
  if (!raw) return null;
  return smartClamp(raw, WISHES_MAX);
}

/** Backfill the rating ceiling onto a pre-BATCH-9 profile (safe default). */
export function ensureRating(profile) {
  if (profile && !profile.rating) profile.rating = defaultRating();
  return profile;
}

/** Ensure a character carries its own play-style fields (safe empty defaults). */
export function ensureCharacterStyle(c) {
  if (!c.tendencies) c.tendencies = {};
  if (!c.aptitudes) c.aptitudes = [];
  if (c.actionCount == null) c.actionCount = 0;
  return c;
}

/** Feed one action's intent tags into a STYLE HOLDER (a character). Mutates + returns it. SNG-113: decay is
 *  read from rules (aptitudeDecay ~0.975 — actually bites, so aptitudes are situational) with the JS constant
 *  as fallback; hysteresis + inverse aptitudes are applied in deriveAptitudes. */
export function updateProfile(holder, intentTags = [], rulesAptitudes = [], rules = {}) {
  ensureCharacterStyle(holder);
  const decay = rules.aptitudeDecay ?? DECAY;
  for (const k of Object.keys(holder.tendencies)) holder.tendencies[k] *= decay;
  for (const tag of intentTags) {
    const tendency = TAG_TO_TENDENCY[tag] || null;
    if (tendency) holder.tendencies[tendency] = (holder.tendencies[tendency] || 0) + 1;
  }
  holder.actionCount = (holder.actionCount || 0) + 1;
  // SNG-339 §3 — ⚠️ TRAINING GROWS BY DOING, at the one place every action's intent tags are already
  // recorded. Aevi: "skills must be gainable in play, or they are a creation-only stat that decays in
  // relevance — level 29 with zero skills is the current end state."
  //
  // ⛔ IT COUNTS USES, NOT SUCCESSES. Rewarding only success makes the character who is already good at a
  // thing get better at it while the one who is struggling never improves — precisely backwards for the
  // problem this ticket exists to solve. Failing at something hard is practice.
  try { practiceSkill(holder, intentTags, rules); } catch { /* style tracking must never break a turn */ }
  // SNG-340 — ⚠️ COUNT THE EARNINGS AND REMEMBER THE LOSSES, at the one place aptitudes are recomputed.
  // Erik: "remember repeatedly earned attributes stick around longer too." An aptitude gained, lost and
  // regained is harder to lose each time; one the world has taken away for good must never come back.
  {
    const before = new Set(holder.aptitudes || []);
    holder.aptitudes = deriveAptitudes(holder, rulesAptitudes, rules);
    const after = new Set(holder.aptitudes);
    holder.aptitudeEarnCount = holder.aptitudeEarnCount || {};
    const byId = Object.fromEntries((rulesAptitudes || []).map(a => [a.id, a]));
    for (const id of after) if (!before.has(id)) holder.aptitudeEarnCount[id] = (Number(holder.aptitudeEarnCount[id]) || 0) + 1;
    for (const id of before) if (!after.has(id) && byId[id]?.oneWay) {
      holder.aptitudesLost = [...new Set([...(holder.aptitudesLost || []), id])];   // gone, and unreachable
    }
  }
  return holder;
}

/** SNG-113: the "worldliness" score an inverse aptitude decays UP against — the sum of its named component
 *  tendencies (ruthless/deception/amorous/carousing/…). Innocence is held while this stays below the ceiling. */
function worldliness(profile, components = []) {
  return components.reduce((s, t) => s + (profile.tendencies?.[t] || 0), 0);
}

/** Which aptitudes does this character currently hold? Data-driven, with SNG-113 mechanics:
 *  • EARNED — held when its tendency ≥ threshold; HYSTERESIS keeps a held one until the tendency falls below
 *    threshold − aptitudeKeepMargin (so a single off-tag turn never flickers it, but a real shift drops it).
 *  • INVERSE (innocence) — NEVER earned by play; granted at creation and KEPT while a composite worldliness
 *    score is below the ceiling. One-way: once worldliness crosses (or it's otherwise lost), it does not return. */
/** SNG-340 — WHY AN APTITUDE STAYS. Aevi's model: durability is not one property, it is three separate
 *  questions that `fadingAptitudes` had collapsed into one.
 *
 *  ⛔ PROVENANCE. Erik: "character creation backgrounds are MEANT to provide permanent aptitudes." A granted
 *  aptitude says WHERE YOU CAME FROM; an earned one is a reading of who you currently are. You do not drift
 *  out of having been an orphan. Fading is correct for the second kind and wrong for the first.
 *
 *  ⚠️ AND THE FIELD ALREADY EXISTED. `grantedAptitudes` has been written at creation since SNG-113, labelled
 *  "lineage provenance for the UI" — and both decay functions ignored it. Aevi asked for a new
 *  `aptitudeSource` map; this reuses what is already on every save instead, so no migration is owed and no
 *  second source of truth can disagree with the first. */
export function aptitudeSource(holder, id) {
  return (holder?.grantedAptitudes || []).includes(id) ? "background" : "earned";
}

/** SNG-340 — REINFORCEMENT. Erik: "remember repeatedly earned attributes stick around longer too."
 *
 *  ⚠️ THIS IS THE PART THAT MAKES IT A MODEL RATHER THAN AN EXCEPTION: provenance hands you permanence at
 *  creation, and reinforcement is how you EARN it afterwards. A thing you have come back to four times is
 *  who you are, and the system should agree. Returns the extra keep-margin an earn-count buys. */
export function reinforcementMargin(holder, id, rules = {}) {
  const steps = rules.aptitudeReinforcement || { 2: 2, 3: 4 };
  const permanentAt = rules.aptitudePermanentAt ?? 4;
  const n = Number(holder?.aptitudeEarnCount?.[id]) || 0;
  if (n >= permanentAt) return Infinity;             // earned permanence — drift can no longer reach it
  let best = 0;
  for (const [at, m] of Object.entries(steps)) if (n >= Number(at)) best = Math.max(best, Number(m) || 0);
  return best;
}

/** SNG-340 — ONE-WAY, AND IT IS NARROWER THAN IT READS. Aevi: `oneWay` does NOT mean "never fades" — it means
 *  "once faded, NEVER RE-EARNED". `innocent`, `naive` and `sheltered` are states the world takes OFF you and
 *  cannot put back. You can stop being naive; you cannot become naive again.
 *
 *  ⛔ SO IT IS ENFORCED AT THE RE-EARNING GATE, NEVER AT THE FADING GATE — which is why reading it as
 *  "permanent" (as her SNG-339 spec did, and as I repeated) got the behaviour exactly backwards. */
export function isForeverLost(holder, id) {
  return (holder?.aptitudesLost || []).includes(id);
}

/** SNG-340 — WHY THIS ONE IS STICKING, in words a player can read.
 *
 *  Aevi, applying the zero-terms lesson from SNG-339 §4: *"Shadow — from your childhood" reads differently
 *  from "Shadow — earned, twice." A player should be able to see why something is sticking.*
 *
 *  ⚠️ THE SAME PRINCIPLE AS THE ZERO TERMS: durability that is invisible is durability nobody can plan
 *  around. A player who does not know their background aptitude is permanent will play as though it can be
 *  lost — and one who does not know an earned one is two re-earnings from permanent has no reason to go back
 *  to it. Returns null when there is nothing worth saying. */
export function aptitudeStandingLine(holder, id, rules = {}) {
  if (!holder || !id) return null;
  if (isForeverLost(holder, id)) return "lost for good — the world does not give this one back";
  if (aptitudeSource(holder, id) === "background") return "part of where you came from — it does not fade";
  const n = Number(holder.aptitudeEarnCount?.[id]) || 0;
  const permanentAt = rules.aptitudePermanentAt ?? 4;
  if (n >= permanentAt) return `earned ${n} times over — this is simply who you are now`;
  if (n > 1) return `earned ${n} times — harder to lose than it was`;
  return null;                       // earned once: the ordinary case needs no explanation
}

export function deriveAptitudes(profile, rulesAptitudes = [], rules = {}) {
  const held = new Set(profile.aptitudes || []);
  const margin = rules.aptitudeKeepMargin ?? 0;
  const out = [];
  for (const a of rulesAptitudes) {
    // SNG-340 ⛔ ONE-WAY IS ENFORCED HERE, AT THE RE-EARNING GATE. Once the world has taken `naive` off you,
    // nothing puts it back — not drift, not a later grant. That is what `oneWay` actually means.
    if (a.oneWay && isForeverLost(profile, a.id)) continue;
    if (a.axis === "inverse") {
      if (held.has(a.id) && worldliness(profile, a.worldlinessComponents) < (a.worldlinessCeiling ?? 0)) out.push(a.id);
      continue; // inverse aptitudes are only ever GRANTED (creation), never auto-earned
    }
    // ⛔ PROVENANCE: a background aptitude says where you came from, not who you currently are. It does not
    // fade, whatever the tendencies do — you do not drift out of having been an orphan.
    if (aptitudeSource(profile, a.id) === "background") { out.push(a.id); continue; }
    const t = profile.tendencies?.[a.tendency] || 0;
    // ⚠️ REINFORCEMENT widens the keep-margin: a thing you have come back to is harder to drift out of.
    const keep = margin + reinforcementMargin(profile, a.id, rules);
    const floor = held.has(a.id) ? a.threshold - keep : a.threshold;
    if (t >= floor) out.push(a.id);
  }
  return out;
}

/** SNG-113: which held aptitudes are FADING (about to be lost) — an earned one whose tendency is within
 *  aptitudeFadeBand of its keep-floor, or an inverse one whose worldliness is within the band below its
 *  ceiling. Loss is legible: the UI shows these before they drop. Returns a Set of ids. */
export function fadingAptitudes(profile, rulesAptitudes = [], rules = {}) {
  const held = new Set(profile.aptitudes || []);
  const margin = rules.aptitudeKeepMargin ?? 0, band = rules.aptitudeFadeBand ?? 2;
  const fading = new Set();
  for (const a of rulesAptitudes) {
    if (!held.has(a.id)) continue;
    // SNG-340 — ⛔ A THING THAT CANNOT BE LOST IS NEVER "ABOUT TO BE LOST". Showing a background aptitude as
    // fading is a warning about something that will not happen, which is worse than no warning: it teaches
    // the player to distrust the ones that ARE real.
    if (aptitudeSource(profile, a.id) === "background") continue;
    if (reinforcementMargin(profile, a.id, rules) === Infinity) continue;   // earned permanence
    if (a.axis === "inverse") { const w = worldliness(profile, a.worldlinessComponents); if (w >= (a.worldlinessCeiling ?? 0) - band) fading.add(a.id); }
    else { const t = profile.tendencies?.[a.tendency] || 0; if (t < (a.threshold - margin) + band) fading.add(a.id); }
  }
  return fading;
}

/** SNG-113: grant background/lineage aptitudes at creation. An EARNED aptitude is seeded ABOVE its threshold
 *  (so it's held from day one, but can still be lost by playing against it). An INVERSE (innocence) aptitude
 *  is simply added to the held set — play erodes it. Idempotent. Returns the granted ids. */
export function grantAptitudes(holder, ids = [], rulesAptitudes = [], rules = {}) {
  ensureCharacterStyle(holder);
  const byId = Object.fromEntries((rulesAptitudes || []).map(a => [a.id, a]));
  const granted = [];
  for (const id of ids) {
    const a = byId[id]; if (!a) continue;
    if (a.axis !== "inverse" && a.tendency) holder.tendencies[a.tendency] = Math.max(holder.tendencies[a.tendency] || 0, (a.threshold || 0) + 2);
    if (!holder.aptitudes.includes(id)) { holder.aptitudes.push(id); granted.push(id); }
  }
  holder.grantedAptitudes = [...new Set([...(holder.grantedAptitudes || []), ...ids])]; // lineage provenance for the UI
  // SNG-340: creation is the FIRST earning for anything granted, so reinforcement counts from a true base.
  holder.aptitudeEarnCount = holder.aptitudeEarnCount || {};
  for (const id of ids) holder.aptitudeEarnCount[id] = Math.max(1, Number(holder.aptitudeEarnCount[id]) || 0);
  holder.aptitudes = deriveAptitudes(holder, rulesAptitudes, rules); // reconcile (keeps granted earned + inverse held)
  // an inverse aptitude just added must survive the reconcile even though deriveAptitudes only KEEPS held ones:
  for (const id of ids) if (byId[id]?.axis === "inverse" && !holder.aptitudes.includes(id) && worldliness(holder, byId[id].worldlinessComponents) < (byId[id].worldlinessCeiling ?? 0)) holder.aptitudes.push(id);
  return granted;
}

/** Merge all earned aptitudes' modifiers into one flat map for resolve.js. */
export function aptitudeMods(profile, rulesAptitudes = []) {
  const mods = {};
  for (const a of rulesAptitudes) {
    if (!profile.aptitudes?.includes(a.id)) continue;
    for (const [k, v] of Object.entries(a.mods)) mods[k] = (mods[k] || 0) + v;
  }
  return mods;
}

/** CCODE-755 (F68) — WHAT A PLAY-STYLE DOES, IN THE PLAYER'S WORDS. The chips printed the rules file's own keys: "planned action bonus −2", a
 *  penalty called a bonus. ⛑ One sentence per key, and each says the same thing engine/resolve.js (and sense.js, reputation.js) tests before it
 *  pays; a key nobody has written a sentence for falls back to its own name rather than disappearing. */
const APTITUDE_SAYS = {
  mentalBonus: "when you study, investigate or think something through",
  socialBonus: "when you deal with people",
  physicalBonus: "when you use your body",
  plannedActionBonus: "when you act on a plan, prepare or scout first",
  defenseBonus: "when you guard, block, brace or go carefully",
  stealthBonus: "when you sneak, hide or scout",
  deceiveBonus: "when you lie, bluff or trick",
  intimidateBonus: "when you threaten or intimidate",
  deEscalationBonus: "when you calm, comfort or negotiate",
  sustainedActionBonus: "on slow, patient work: rituals, vigils, seeing it through",
  craftBonus: "when you make, build or mend",
  allyActionBonus: "when you help or protect someone",
  flirtationBonus: "when you flirt or charm",
  sincerityReadBonus: "when you speak from the heart",
  trustedBonus: "when you ask, persuade or appeal",
  alignedTraditionBonus: "when you act in your own tradition",
  rapportBonus: "when you are winning someone over",
  socialFinessePenalty: "when dealing with people takes a light touch",
  disciplinePenalty: "when it takes restraint",
  gravitasPenalty: "when you command or speak with authority",
  composurePenalty: "under pressure, or when you take a risk",
  burstPenalty: "on sudden, all-out moves",
  improvisationPenalty: "when you try something you have never done",
  crossPolePenalty: "when you reach for a craft opposed to your own",
  worldlyCunningPenalty: "when you lie, threaten, steal or scheme",
  chargedSituationPenalty: "when it comes to blows, threats or romance",
  soloPenalty: "when you are not helping anyone",
};
export function aptitudeSays(mods = {}) {
  const n = (v) => `${v > 0 ? "+" : "−"}${Math.abs(v)}`;
  return Object.entries(mods).filter(([, v]) => Number(v)).map(([k, v]) => {
    if (k === "senseTierBonus") return "You read your odds more clearly when you plan first";
    if (k === "critSuccessBonus") return `Critical successes come more often (${n(v)})`;
    if (k === "critFailPenalty") return `Critical failures come more often (${n(v)})`;
    if (k === "reputationGainBonus") return v > 0 ? "Your good deeds are remembered a little longer" : "Your good deeds are remembered a little less";
    return `${n(v)} ${APTITUDE_SAYS[k] || `(${k.replace(/([A-Z])/g, " $1").toLowerCase().trim()})`}`;
  });
}

/** Short natural-language readout for the profile UI ("who are you becoming?"). SNG-113: marks a fading
 *  aptitude (about to be lost — legible, never silent) and a lineage-granted one.
 *
 * ⛔ CCODE-194 — IT WAS NOT NEVER-WIRED, IT WAS DE-WIRED, and that changes what the fix is. SNG-118 replaced
 * the profile's prose wall with tappable aptitude chips, and this went with the wall: imported by app.js,
 * called by nothing, for eleven tickets. Erik, told it existed: *"You're right about the feature. It sounds
 * like it could live on the character screen."*
 *
 * ⚠️ SO IT MAY NOT SAY WHAT THE CHIPS SAY. The chips already carry every earned aptitude, its description,
 * its mods, whether it is lineage, whether it is fading, and how durable it is — tappable, and better than a
 * sentence. Restoring the old body would have put a prose list directly above the chips that replaced it,
 * which is not surfacing a feature, it is undoing a ticket.
 *
 * ⛔ WHAT HAS NO READER IS `tendencies` — the running counts underneath. A chip appears when a threshold is
 * CROSSED; nothing has ever shown the player the drift that gets them there, so "who are you becoming?" was
 * answerable only in hindsight. That is the half worth surfacing, and it is the half this now says. Both of
 * SNG-113's original sentences survive verbatim for the states they were written for. */
export function profileInsight(profile, rulesAptitudes = [], rules = {}) {
  const tend = Object.entries(profile?.tendencies || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  if (!tend.length) return "The world is still learning who you are.";
  const [lead, weight] = tend[0];
  // ⚠️ A SECOND LEAN IS ONLY WORTH SAYING WHEN IT IS ACTUALLY CLOSE. Naming the runner-up regardless would
  // make every character read as torn between two things, which is a claim about them that is usually false.
  const near = tend[1] && tend[1][1] >= weight * 0.6 ? tend[1][0] : null;
  const held = new Set(profile?.aptitudes || []);
  const marked = rulesAptitudes.some(a => held.has(a.id) && a.tendency === lead);
  const lean = marked ? `You lean ${lead}, and it has marked you` : `A pattern is forming: you lean ${lead}`;
  // SNG-113's rule, kept: loss is legible, never silent. Said in words here rather than as the chips' glyph —
  // a mark you are about to lose is the one piece of this the player may need to act on today.
  const slipping = (() => {
    const fading = fadingAptitudes(profile, rulesAptitudes, rules);
    return rulesAptitudes.filter(a => fading.has(a.id)).map(a => a.id.replace(/_/g, " "));
  })();
  const line = `${lean}${near ? `, with ${near} close behind` : ""}.`;
  if (!slipping.length) return line;
  const named = slipping.join(" and ");
  return `${line} ${named.charAt(0).toUpperCase()}${named.slice(1)} ${slipping.length > 1 ? "are" : "is"} slipping.`;
}
