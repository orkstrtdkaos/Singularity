// engine/npcsheet.js — CCODE-248. AN NPC WITH A CHARACTER SHEET, AND A WAY TO GROW ONE.
//
// ⛔ ERIK: "as the NPC grows they should gain levels and skills just like the PC. Use Pell as an example.
// She was the town blacksmith but has grown significantly and is Silas' wife. She has ironsense (which
// gets overdone because she needs a more robust way to gain crafts)."
//
// ⚠️ I LOOKED FOR PELL BEFORE BUILDING AND SHE IS NOT AUTHORED CONTENT. She exists in
// `npc_interiority.json` (drives, wants) and in the save's `npcRegistry` — and `ironsense` is not in the
// ability catalogue either. ⛔ SO THE CASE ERIK NAMED IS AN EMERGENT NPC, and the answer cannot be "author
// a sheet for her": nobody authored her in the first place.
//
// ⛔ WHY IRONSENSE GETS OVERDONE, MECHANICALLY. The registry tracks `skillsObserved` — a capped bag of
// FREE-TEXT STRINGS, whatever the narrator has seen her do. Nothing turns those into a kit, so the model
// has one remembered thing to reach for and reaches for it every time. ⚠️ THE REPETITION IS NOT A
// NARRATION PROBLEM. It is a character with one item on her sheet.
//
// ⛔ SO THIS FILE DOES TWO THINGS AND NEITHER INVENTS A PERSON:
//   1. DERIVES a sheet from what the world already knows about them — role, standing, what has been seen.
//   2. GROWS it, so a blacksmith who becomes a smith-of-note has more to draw on than one remembered verb.
//
// ⚠️ AND AN AUTHORED SHEET ALWAYS WINS. Aevi's 111 named people should get real sheets over time; where one
// exists it is the truth and this file fills nothing in. Derivation is for the ones nobody wrote down.

import { abilityTier } from "./skilltree.js";
import { normName, smartClamp } from "./namematch.js";              // SNG-572: the registry-to-authored join matches on normalised names
import { freeFloorVerbs } from "./capabilities.js";   // R47/R50: a kit whose free floor HARMS needs no bare strike
import { pcBodyAt, SUB_OF, craftSubAttribute, sanitizeNewAbility } from "./progression.js";   // ✅ Erik 2026-09-11: a person carries a player's body
import { describedNow } from "./npcs.js";   // CCODE-815
import { workLevels } from "./workcredit.js";   // ⛔ CCODE-877: the work term, weighed (Erik's Ruling 5)
import { freshRaisedAffinity, undeadAffinity } from "./undeath.js";   // §48.5: a raised body answers a mending with a burn
const num = (v, d = 0) => (v == null || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** ⛔ HOW ESTABLISHED IS THIS PERSON? Derived from what the world has actually recorded, never invented:
 *  how often they have been met, how long they have been known, and whether they carry a role that implies
 *  standing. ⚠️ A STRANGER IS LEVEL 1 AND THAT IS CORRECT — the level is a claim about what the story has
 *  shown, not a courtesy. */
/** ⛔ CCODE-309 / ERIK 2026-08-29: "the npc cap is garbage cruft — the world arcs move mainly from npcs
 *  who have climbed the ladder... after or around lvl 100 a character and/or npc will either ASCEND or FALL
 *  ACROSS THE VEIL. They will go to join the primary conflict. The World's Mythicals are those high near
 *  level 100 npcs."
 *
 *  ⛔ THE CRUFT WAS NOT THE NUMBER 20, IT WAS THE INPUTS. Every term in this function measured the PLAYER'S
 *  RELATIONSHIP with the NPC — how often you met them, how long you have known them, your standing. So an
 *  NPC's power in the world was a function of the player's address book, and **a world-moving Mythical the
 *  player has never met was LEVEL 1**. The cap of 20 was only the visible half of that.
 *
 *  ✅ SO AN AUTHORED LEVEL IS WHAT THEY ARE, AND THE RELATIONSHIP TERMS BECOME GROWTH ON TOP OF IT. Erik:
 *  "they get killed and injured and they need to grow too." An unauthored entry behaves EXACTLY as before —
 *  reader before field, so nothing moves until content says so.
 *
 *  ⚠️ AND THE CEILING IS NOW CANON RATHER THAN AN ARBITRARY WALL. 100 is where the Veil is crossed, so a
 *  clamp at 100 means "as far as anyone goes on THIS side" instead of "as far as we bothered to model". */
/** ⛔ WHICH RUNG A ROLE SITS ON — Aevi, ASK_generate_the_forty: "NOT A MISSING SHEET. NOT A MISSING KIT. ONE
 *  MISSING FIELD." All 40 level-1 records were level 1 for exactly one reason: no `tier`. `tierFloor` already
 *  maps tier → level and already fires for the 64 who have one, so deriving the tier makes the whole existing
 *  chain run — tierFloor → level → kitFor → growthFor.
 *
 *  ⚠️ THE TABLE IS CONTENT (`rules/tier_signals.json`), NEVER A MAP IN HERE. The judgement about which rung a
 *  role sits on is Aevi's and Erik's; the engine only reads. ⛔ AND THERE IS DELIBERATELY NO CODE FALLBACK: with
 *  no signals authored this returns null and a record stays exactly as it is today, so a broken thread shows as
 *  a broken thread instead of being masked — the same rule `tierFloor` itself is written under.
 *
 *  ⛔ DEFAULT DOWN, NEVER UP. Measured: level 1 is 35 health and 1 craft; heroic is 155 and 13. A rung guessed
 *  high is an ambush, so the table's `ceiling` bounds every derivation and epic/legendary/mythic stay authored-only.
 *  PURE. Returns { tier, why } or null. */
export function tierFromRole(entry, { cfg = {} } = {}) {
  const sig = cfg?.tierSignals; if (!sig || !Array.isArray(sig.rules)) return null;
  const role = String(entry?.role || "").trim(); if (!role) return null;
  const order = Object.keys(cfg?.tierFloor || {});
  // ⛔ THE CEILING IS A RUNG NAME, and it bounds by FLOOR VALUE rather than by list position — two ladders that
  // can disagree is the stored-copy-of-a-derived-value failure this project has committed twice.
  const floorOf = (t) => num(cfg?.tierFloor?.[String(t).toLowerCase()], NaN);
  const capF = floorOf(sig.ceiling); 
  for (const r of sig.rules) {
    let re = null; try { re = new RegExp(r.match, "i"); } catch { continue; }   // a bad pattern is skipped, never thrown
    if (!re.test(role)) continue;
    const t = String(r.tier || "").toLowerCase();
    if (!order.includes(t)) continue;                                            // a rung the ladder does not carry
    const bounded = (Number.isFinite(capF) && floorOf(t) > capF) ? String(sig.ceiling).toLowerCase() : t;
    return { tier: bounded, why: `role matched /${r.match}/` };
  }
  const d = String(sig.default || "").toLowerCase();
  return order.includes(d) ? { tier: d, why: "no signal — the table's default" } : null;
}

/* ═════ ⛔ CCODE-1154 (Erik, 2026-12-18, on Cevaine at 25 beside a level-5 Splarf: "Cevaine IS higher level than Splarf, but shouldn't be a run away. This is something we need to tune"; and his yes to this
 *  rule the same night) — A LEAD OVER THE PLAYER COSTS MORE MEETINGS. A level came for every four meetings whoever was ahead, and somebody who travels with you is met almost every turn: measured on three
 *  games, they took about 4 turns a level and the player 13 to 24. So the levels earned by being met are counted as they are earned (`metLevels`, with the meetings toward the next in `metToward`): four
 *  meetings a level while they are no further on than the player, and `meetingsPerLead` more for each level they are ahead. Nobody is stopped, and nobody is lowered: a record from before this starts
 *  from the levels it had. ⛔ Time, standing and work are not touched: those are the world's calendar and what they did. ═════ */
/** The levels somebody has from being met. A record that predates the count reads them from its meetings, as it always did. Pure. */
export const levelsMet = (entry, cfg = {}) => (entry?.metLevels != null ? Math.max(0, num(entry.metLevels, 0)) : Math.floor(num(entry?.met, 1) / Math.max(1, num(cfg?.levelPerMeetings, 4))));
/** How many meetings the next level takes somebody who is `lead` levels past the player. Pure. */
export const meetingsToNext = (lead, cfg = {}) => Math.max(1, num(cfg?.levelPerMeetings, 4)) + Math.max(0, Math.floor(num(lead, 0))) * Math.max(0, num(cfg?.meetingsPerLead, 0));
/** One more meeting, and the level it may bring. The one place a meeting is counted. Changes `entry`; → true when it brought one. */
export function countMeeting(entry, { playerLevel = null, day = null, cfg = {}, authored = null } = {}) {
  if (!entry) return false;
  const was = num(entry.met, 0);
  if (entry.metLevels == null) { const per = Math.max(1, num(cfg?.levelPerMeetings, 4)); entry.metLevels = Math.floor(was / per); entry.metToward = was % per; }
  entry.met = was + 1; entry.metToward = num(entry.metToward, 0) + 1;
  const lead = playerLevel == null ? 0 : derivedLevel(entry, { day, cfg, authored }) - num(playerLevel, 1);
  if (entry.metToward < meetingsToNext(lead, cfg)) return false;
  entry.metLevels += 1; entry.metToward = 0; return true;
}

export function derivedLevel(entry, { day = null, cfg = {}, authored = null } = {}) {
  // ⛔ CCODE-878 (Erik, 2026-12-15: "once people are minted... they should grow like anyone else... so a calendar growth makes sense and the floor should be the world clock, but if they accelerate through player story that is fine.")
  // TIME KNOWN RUNS ON THE WORLD CLOCK AT BOTH ENDS, FROM WHEN THEY WERE MINTED. `day` is today's world day; the start is
  // `mintedWorldDay` (stamped since 2.39.23, and not moved when somebody only heard of is met at last), else the meeting's
  // `firstMet.worldDay` (an older meeting is dated once when its save loads, reconcile step 103), else a generated person's provenance. ⚠️ It used to subtract the CHARACTER's clock day from the world's, so a person met yesterday was "known" for as long as
  // the world's calendar had run ahead of the character's clock, and could take a calendar level on the day they were met. A record nobody has
  // dated yet keeps that old reading until its save loads. Meetings, work and standing are the story's acceleration on top.
  const fm = entry?.firstMet && typeof entry.firstMet === "object" ? entry.firstMet : null;
  const metWorld = entry?.mintedWorldDay != null && Number.isFinite(Number(entry.mintedWorldDay)) ? Number(entry.mintedWorldDay)
    : fm?.worldDay != null && Number.isFinite(Number(fm.worldDay)) ? Number(fm.worldDay)
    : !fm && entry?.provenance?.worldDay != null && Number.isFinite(Number(entry.provenance.worldDay)) ? Number(entry.provenance.worldDay) : null;
  const known = day == null ? 0
    : metWorld != null ? Math.max(0, num(day, 0) - metWorld)
    : fm?.day != null ? Math.max(0, num(day, 0) - num(fm.day, 0)) : 0;
  const perSeason = num(cfg.levelPerDaysKnown, 96);   // and a level per season of acquaintance
  const fromDeeds = levelsMet(entry, cfg);            // a level per N meetings, more for somebody ahead of the player (CCODE-1154)
  const fromTime = Math.floor(known / Math.max(1, perSeason));
  const standing = Math.max(0, Math.round(num(entry?.standing, 0) / Math.max(1, num(cfg.levelPerStanding, 25))));
  // ✅ R37a/b (Erik 2026-09-04): THE THREE TERMS STACK — acquaintance (above) and what the person has DONE: a completed
  // assignment is one level (`levelPerCompletion`), a condition step on a hold they keep is one (`levelPerConditionStep`).
  // The RECORD carries the counts (`completions`, `conditionSteps`, stamped by the world tick where the work happens);
  // unauthored dials are 0, so a save that predates the ruling derives exactly as before. ⛔ R37c: NO service-band term —
  // the band is deliberately unset, and a level per day served would be exactly the term Erik declined to set.
  // ⛔ CCODE-877 (Erik's Ruling 5, 2026-12-15: "It seems like it should depend on what they do") — THE WORK TERM IS WEIGHED, not
  // counted: each piece of work paid its own level against the person's (`workcredit.js`). A record from before the ruling reads the
  // flat rate it earned, and an unauthored dial still adds nothing.
  const fromWork = workLevels(entry, cfg);
  const growth = fromDeeds + fromTime + standing + fromWork;

  // ⛔ AEVI'S CORRECTION, AND SHE IS RIGHT: "do not replace it with 100 — a Mythical is NEAR 100 and the
  // number is a CONSEQUENCE of the ladder, not a cap on it. If a bound is needed for arithmetic safety,
  // put it in CONTENT with a reason." ⚠️ MY FIRST FIX CLAMPED TO 100 IN CODE — the same shape Erik has
  // ruled against four times, a default acting as a ceiling. The bound now comes from
  // `resolution.npcStanding` and sits at 200, deliberately ABOVE the crossing so it can never be read as
  // the cap it replaces. ⛔ 100 IS A DOOR, NOT A CEILING.
  const bound = Math.max(1, num(cfg.safetyBound, 200));

  // ⛔ WHAT THEY ARE, BEFORE THE PLAYER HAS ANYTHING TO DO WITH IT. An authored level wins; otherwise the
  // FLOOR of their tier on the canon ladder (mythic…riffraff — `arc_response.attentionByTier`, SNG-280).
  // ⚠️ `entry` is read as well as `authored` because this codebase passes both a merged record and a
  // separate authored one, and reading only one is how `persistUntilHealed` missed all six of its objects.
  //
  // ⛔ THERE IS DELIBERATELY NO CODE DEFAULT FOR `tierFloor`. If the content dial does not reach here a
  // mythic NPC quietly stays a nobody — so a built-in map would MASK a broken thread instead of exposing
  // it, and `wiring_audit` would report the dial as unread while the engine looked fine.
  const floors = cfg.tierFloor || null;
  // ⛔ AN AUTHORED TIER ALWAYS WINS; a DERIVED one only speaks where the record is silent. `sheetFor`'s contract
  // already says authored wins and derived fills, and this is the same sentence one field down.
  const authoredTier = String(authored?.tier ?? entry?.tier ?? "").toLowerCase();
  const tier = authoredTier || String(tierFromRole(entry, { cfg })?.tier || "");
  const base = num(authored?.level ?? entry?.level, 0)
    || (floors ? num(floors[tier], 0) : 0)
    || 1;

  // ⚠️ AND TIER IS A THING THAT MOVES. Erik: "they grow in tier." A floor is where a rung STARTS, not
  // where its people stay — growth carries them up and eventually across into the next rung.
  // CCODE-1156: somebody who has been played as a character has never fallen back from where that brought them
  return clamp(Math.max(base + growth, num(entry?.playedLevel, 0)), 1, bound);
}

/** ⛔ CCODE-310 — THE RUNG A LEVEL LANDS IN, which is what makes tier something that MOVES rather than a
 *  label. Erik: "they get killed and injured and they need to grow too (which they do in tier)."
 *
 *  ⚠️ DERIVED FROM THE SAME CONTENT FLOORS `derivedLevel` USES, never a second table — two ladders that
 *  can disagree is the stored-copy-of-a-derived-value failure, committed twice in this project already.
 *  ⛔ RETURNS null WITHOUT THE DIAL, because guessing a rung is worse than admitting there is no ladder. */
export function tierOf(level, { cfg = {} } = {}) {
  const floors = cfg.tierFloor;
  if (!floors) return null;
  const lv = num(level, 1);
  let best = null, bestFloor = -Infinity;
  for (const [rung, floor] of Object.entries(floors)) {
    const f = num(floor, 0);
    if (lv >= f && f > bestFloor) { best = rung; bestFloor = f; }
  }
  return best;
}

/** ⚠️ THE SPINE THEY BRING. An NPC's attributes lean toward what their ROLE implies — a smith is
 *  practical and physical, a scholar mental — with the rest filling in modestly. ⛔ THE LEAN IS CONTENT,
 *  not a table in here: `roleAttributes` is injectable and these defaults are a floor. */
export const DEFAULT_ROLE_LEAN = {
  // what they ARE — the occupational role, from the world
  practical: ["smith", "blacksmith", "wright", "crafter", "mason", "cook", "farmer", "trader", "keeper"],
  physical: ["guard", "soldier", "hunter", "reaver", "warden", "carter", "miner", "ally"],
  // ⛔ AND WHAT THEY ARE TO YOU — the COMPANY roles, which my first version left out entirely, so Veth's
  // teaching half vanished and only "warden" counted. Erik: "she's supposed to be a teacher, but she's
  // also a warden." Both are true; both belong here.
  mental: ["scholar", "archivist", "physician", "syllogist", "reader", "cartographer", "trainer", "teacher"],
  social: ["innkeeper", "liaison", "envoy", "singer", "priest", "bargainer", "steward", "partner", "companion"],
};

/** ⛔ CCODE-248b — ROLES ARE PLURAL AND SO IS THE LEAN. Erik: "Veth… she's supposed to be a teacher, but
 *  she's also a warden, so she would likely be valuable in a fight too. The NPCs aren't one dimensional."
 *
 *  ⚠️ MY FIRST VERSION RETURNED ONE ATTRIBUTE FROM THE FIRST MATCHING WORD — which is one-dimensional in
 *  the exact way he is correcting. A teacher-and-warden got whichever word the map happened to hit first,
 *  and the other half of her vanished.
 *
 *  ⛔ TWO KINDS OF ROLE FEED THIS AND THEY ARE ORTHOGONAL:
 *    · the OCCUPATIONAL role — what they ARE. "warden of the palelands", "blacksmith", "archivist".
 *    · the COMPANY roles — what they are TO YOU. trainer, ally, liaison, partner (engine/company.js).
 *  Veth is a `trainer` on the roster AND a warden in the world; both are true and both should count. */
export function leansOf(entry, { roleAttributes = null } = {}) {
  const map = roleAttributes || DEFAULT_ROLE_LEAN;
  // every role string this person carries, from either system
  const text = [entry?.role, ...(entry?.roles || []), ...(entry?.titles || [])]
    .filter(Boolean).map(r => String(r).toLowerCase()).join(" · ");
  const out = [];
  for (const [attr, words] of Object.entries(map)) {
    if ((words || []).some(w => text.includes(w)) && !out.includes(attr)) out.push(attr);
  }
  return out;
}

/** The single strongest lean, kept for callers that want one. ⚠️ `leansOf` is the honest answer. */
// (leanOf removed — BUILD_LIST_2.0.0 §1: a one-line wrapper around leansOf, superseded the day leansOf was written; nothing called it.)

/** ⛔ THE SHEET. Same shape a contest already takes, so an NPC can be a combatant without a second format.
 *  ⚠️ AN AUTHORED SHEET WINS OUTRIGHT — this fills in for people nobody has written down yet, and the
 *  moment Aevi authors one the derivation stops applying to them. */
/** ⛔ THE TARGET SHAPE OF THE WORLD'S POPULATION, DERIVED FROM ONE NUMBER (SPEC §2.1). Erik: "We can make
 *  it rare, but the game is primarily generative" — so rarity, not a wall, is what keeps the great figures great.
 *
 *  ⚠️ THE RUNG ORDER IS READ FROM `tierFloor`, ASCENDING — never a second list. Two ladders that can disagree
 *  is the defect that put `certify_counts` at 125 against the gate's 128, and this file already carries the
 *  same warning over `tierOf`.
 *
 *  ⛑ NO CODE DEFAULT, DELIBERATELY. Without the dial this returns null and the caller derives nothing — a
 *  built-in shape would MASK an unwired dial while the engine looked fine, which is the rule `derivedLevel`
 *  states one function up. Returns { tier: share } summing to 1. */
export function targetTierShares({ cfg = {} } = {}) {
  const dial = cfg?.tierRarity, floors = cfg?.tierFloor;
  if (!dial || !floors) return null;
  const r = Number(dial.ratio);
  if (!(r > 0 && r < 1)) return null;
  const rungs = Object.keys(floors).sort((a, b) => Number(floors[a]) - Number(floors[b]));
  const w = {}; let sum = 0, k = 1;
  for (const t of rungs) { w[t] = k; sum += k; k *= r; }
  const out = {};
  for (const t of rungs) out[t] = w[t] / sum;
  return out;
}

/** ⛔ WHAT A RECORD CAN SHOW FOR ITSELF (SPEC §2.2). "A REGEX IS NOT ENTITLED TO MINT A LEGENDARY. A BODY
 *  OF EVIDENCE IS." ⚑ Returns { sources: [{ from, why }], count } — the COUNT lifts the ceiling, and each
 *  `from` appears at most once, so two arcs are not two arguments.
 *
 *  ⚠️ EVERY SOURCE WAS MEASURED BEFORE IT WAS CODED, AND ONE OF THEM MOVED:
 *    · arc     — `arcAffinity` (58 records) or membership of a greater arc's `hingeNpcs` (11 ids).
 *    · renown  — the authored `renown` band. ⛔ 4 records carry it and NOTHING READ IT until now, exactly as
 *                Aevi said; this is the first consumer that field has ever had.
 *    · place   — ⛔ NOT THE REGION. §2.2 says "the region's own band", and regions carry only cartography
 *                (elevation, terrain, water, palette). The field is `dangerLevel` on the LOCATION: 127 of
 *                135 carry it, 0–5, and the Maw is 5. Her instinct was right one level down.
 *    · deeds   — `worldState.figureCareer[id].deeds`, which is RUNTIME state. A person minted this turn has
 *                none, and that is the point: this source is EARNED, never born with.
 *
 *  ⛑ NO CODE DEFAULTS FOR THE TWO THRESHOLDS. `place` and `deeds` compare against a dial, so an absent
 *  dial means those cannot fire rather than firing on a number nobody authored. ⚠️ `arc` and `renown` are
 *  PRESENCE checks with nothing to threshold, so they fire with no dial at all — stated because the
 *  sentence "an absent dial means the source cannot fire" would be false for half of them. PURE. */
export function evidenceFor(entry, { hingeIds = null, locations = null, career = null, cfg = {} } = {}) {
  const dial = cfg?.tierRarity || {};
  const sources = [];
  const arcId = entry?.arcAffinity?.arcId || (typeof entry?.arcAffinity === "string" ? entry.arcAffinity : null);
  if (arcId) sources.push({ from: "arc", why: `carries arcAffinity → ${arcId}` });
  else if (hingeIds && entry?.id && hingeIds.has?.(entry.id)) sources.push({ from: "arc", why: "named as a greater arc's hinge" });
  if (entry?.renown) sources.push({ from: "renown", why: `authored renown: ${entry.renown}` });
  const at = Number(dial.dangerEvidenceAt);
  const loc = entry?.homeLocation && locations ? locations[entry.homeLocation] : null;
  const danger = Number(loc?.dangerLevel);
  if (Number.isFinite(at) && Number.isFinite(danger) && danger >= at) {
    sources.push({ from: "place", why: `${entry.homeLocation} stands at dangerLevel ${danger}` });
  }
  const deedsAt = Number(dial.deedsEvidenceAt);
  const deeds = Number(career?.deeds);
  if (Number.isFinite(deedsAt) && Number.isFinite(deeds) && deeds >= deedsAt) {
    sources.push({ from: "deeds", why: `${deeds} recorded deeds` });
  }
  return { sources, count: sources.length };
}


/** ⛔ DRAW A RUNG AGAINST THE WORLD THE PLAYER ACTUALLY HAS (SPEC §2.1). Aevi: "If legendaries are already 12%
 *  of the population, another is vanishingly unlikely. If the bottom is empty, riffraff is nearly certain."
 *  ⚑ THE PYRAMID ENFORCES ITSELF: the weight of a rung is its DEFICIT — target share minus the share the world
 *  already carries — so the generator pours into the empty rungs and stops pouring when they fill.
 *
 *  ⚠️ `census` is { tier: count } over the people the PLAYER has, authored and generated together (SPEC §4 Q2:
 *  "the player experiences one world and does not know which is which"). ⛔ THAT MAKES IT SAVE STATE, so a gate
 *  on this must drive a FIXTURE census and never a live save's — a gate anchored to running state rots.
 *
 *  ⛑ §2.2 — WITHOUT EVIDENCE THE DRAW STOPS AT `evidenceCeiling`. "A REGEX IS NOT ENTITLED TO MINT A
 *  LEGENDARY. A BODY OF EVIDENCE IS." ⚠️ This is NOT the retired `ceiling` returning: that one capped what
 *  anyone could ever derive; this caps only an UNEVIDENCED draw, and lifts the moment evidence exists. */
export function drawTier(census = {}, { cfg = {}, rng = Math.random, evidence = false } = {}) {
  const target = targetTierShares({ cfg });
  if (!target) return null;
  const floors = cfg.tierFloor || {};
  // ⛔ EVIDENCE IS A LADDER, NOT A SWITCH (§2.2, and Erik's "rare, not never"). `evidence` accepts what
  // callers actually have: `true`/`false` as before, a COUNT of independent sources, or the object
  // `evidenceFor` returns. ⚠️ Each source lifts the allowed ceiling by `evidenceRungsPerSource`, so
  // none → heroic · one → epic · two → legendary · three → mythic.
  const evCount = typeof evidence === "number" ? evidence
    : (evidence && typeof evidence === "object") ? Number(evidence.count) || 0
    : evidence ? Infinity : 0;
  const ceilName = cfg?.tierRarity?.evidenceCeiling || null;
  const rungsAsc = Object.keys(floors).sort((a, b) => Number(floors[a]) - Number(floors[b]));
  const baseIdx = ceilName != null ? rungsAsc.indexOf(ceilName) : -1;
  const per = Number(cfg?.tierRarity?.evidenceRungsPerSource);
  // ⛑ `true` still means "no ceiling", so every existing caller and gate reads the same. A COUNT with no
  // `evidenceRungsPerSource` dial lifts NOTHING — an unwired dial must not invent a policy nobody authored.
  const liftedIdx = !Number.isFinite(evCount) ? rungsAsc.length - 1
    : baseIdx < 0 ? rungsAsc.length - 1
    : Math.min(rungsAsc.length - 1, baseIdx + (Number.isFinite(per) ? Math.floor(evCount * per) : 0));
  const capAt = baseIdx < 0 ? Infinity : Number(floors[rungsAsc[liftedIdx]]);
  const allowed = Object.keys(target).filter(t => Number(floors[t]) <= capAt);
  const total = Object.values(census).reduce((a, b) => a + (Number(b) || 0), 0);
  // ⚠️ NO CODE DEFAULT for the floor either: without the dial it is 0, which is the old behaviour, and an
  // unwired dial must not silently invent a policy Erik chose.
  const floorFrac = Math.max(0, Math.min(1, Number(cfg?.tierRarity?.rarityFloor) || 0));
  let pool = allowed.map(t => {
    const have = total > 0 ? (Number(census[t]) || 0) / total : 0;
    // ⛔ ERIK'S FLOOR: "it can be half of the goal, but i don't want a 0 chance... the world is not
    // perfectly balanced." A rung the world over-fills has a deficit of ZERO, and a zero weight is a WALL
    // wearing arithmetic — the thing this whole spec exists to remove. ⚠️ So the weight is the DEFICIT or a
    // fraction of the target, whichever is larger. ⛑ It still rebalances: an empty rung's deficit is its
    // WHOLE target, so the bottom fills faster than the top grows — the top is rare, not forbidden.
    return [t, Math.max(target[t] * floorFrac, target[t] - have)];
  });
  // ⚠️ A WORLD ALREADY AT OR ABOVE TARGET ON EVERY ALLOWED RUNG HAS NO DEFICIT TO DRAW FROM. Falling back to
  // the target shape keeps the generator producing people; returning null here would stop the world instead.
  // ⚠️ UNREACHABLE ONCE A FLOOR IS SET (every weight is >= target × floorFrac > 0), and kept deliberately:
  // the floor is a DIAL and may be set to 0, which is exactly the world where this matters again.
  if (!pool.some(([, w]) => w > 0)) pool = allowed.map(t => [t, target[t]]);
  const sum = pool.reduce((a, [, w]) => a + w, 0);
  if (!(sum > 0)) return null;
  let roll = rng() * sum;
  for (const [t, w] of pool) { roll -= w; if (roll <= 0) return t; }
  return pool[pool.length - 1][0];
}


/** ⛔ SNG-570/571 (Erik) — "a tidy version of [a sheet] for any NPC… revealed over time, based on what the PC knows or
 *  witnesses." ⛑ AND AEVI: "THIS IS ALREADY HOW THE DATA WORKS. NOTHING NEEDS INVENTING — IT NEEDS RENDERING."
 *
 *  ⚑ MEASURED ON THE LIVE SAVE: of the 41 people Silas knows, 26 carry `skillsObserved` — crafts he has WATCHED them
 *  use — and 35 carry `knownFacts`. The ones carrying neither are genuine strangers. ⛔ AND BOTH FIELDS HAD ZERO
 *  READERS IN app.js: the GM has had a full character sheet for every person in the game and the player has had a
 *  name and a portrait.
 *
 *  ⛑ ERIK RULED THE NUMBERS SHOW (SNG-571 §O3): "We have to be able to see the numbers and stats too. We can make
 *  them tasteful. The prose and real experiences are what people will remember anyway." ⚠️ And Aevi's own correction
 *  beside it, filed so it is not re-derived: "this is the second ruling in one day where I reached for concealment to
 *  protect tone… when the instinct is to hide a mechanic for the sake of the fiction, the answer is almost always to
 *  render it better instead."
 *
 *  ⛔ SO NOTHING IS WITHHELD AND NOTHING LEADS WITH AN INTEGER. The order is the finding: WHAT THEY DID, then WHAT
 *  THEY ARE, then the numbers underneath — and each tier is gated by the evidence the record already holds.
 *
 *  ⛑ AND THE NUMBERS ARE GATED ON HAVING SEEN THEM ACT, which is SNG-571 §4's argument and gives the will its bound
 *  for free: "YOU CANNOT NAME SOMEONE WHOSE REACH YOU HAVE NEVER SEEN." Watching Marrow read a warding through touch
 *  stops being colour and becomes the reason you are able to name her at the deep dark. PURE. */
export function playerSheetFor(entry, { day = null, cfg = {}, roleAttributes = null, npcs = null } = {}) {
  if (!entry || typeof entry !== "object") return null;
  const arr = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
  const witnessed = arr(entry.skillsObserved);
  const learned = arr(entry.knownFacts);
  const history = arr(entry.history);
  // ⚠️ MET is not the same as KNOWN. A name in the registry with no history, no facts and no relationship is someone
  // you walked past — the sheet must say so rather than render an empty form that looks like a missing record.
  // ⛑ ERIK (CCODE-462): "when the Hostel-keeper and the messenger are met FIRST, the GM needs to name them
  // and OPEN THE INITIAL NPC SHEET." A record born from an `op: "meet"` carries `firstMet` (where and what day)
  // and `met >= 1`, and those are the stamps of an actual meeting — so the sheet opens on the beat you meet
  // somebody, instead of telling you that you have not met the person you just spoke to.
  // ⚠️ THE DISTINCTION ABOVE STILL HOLDS AND IS WHY THIS IS NARROW: a quest effect (`npc_state`, `ally`) also
  // writes a registry record, with no `firstMet` and no `met` — a name you have been TOLD, not somebody you
  // have stood in front of. Those still read "you have not met them properly", which is true.
  const met = !!(entry.firstMet || (Number(entry.met) || 0) > 0
    || history.length || learned.length || witnessed.length || (entry.relationship ?? 0) !== 0);
  // ⛔ THE NUMBERS NEED EVIDENCE, AND THE EVIDENCE IS HAVING WATCHED THEM WORK. Not relationship — you can be fond of
  // someone whose capability you have never seen, and fondness is not knowledge of their reach.
  const seenAct = witnessed.length > 0;
  // ⛔ SNG-572 O1 — AND THE AUTHORED FIGURE IS RESOLVED HERE, NOT BY THE CALLER. `sheetFor` has taken an
  // `authored` parameter since the day it was written and every caller passed null, which is how a legendary
  // warden came to sheet nineteen levels below the man she travels with. ⚠️ A door nobody walks through is a
  // door that is closed — so the join happens inside the reader, and no future surface has to remember it.
  const authored = seenAct ? authoredFor(entry, { npcs }) : null;
  // ⚠️ AND IT IS NOT PASSED AS `sheetFor`'s `authored` — I TRIED THAT FIRST AND IT MADE MARROW WORSE. That
  // parameter returns the authored record WHOLESALE, which is right for a figure whose entire sheet is authored
  // and wrong here: the legend carries a tier and no level, so the sheet came back with no level AT ALL, and Pell
  // came back at her authored 27 with the twelve levels of knowing Silas thrown away.
  // ⛑ WHAT A REGISTRY RECORD NEEDS IS THE AUTHORED RUNG AS ITS FLOOR, which `derivedLevel` has always read. So
  // the authored facts are merged onto the record as a BASIS and every existing rule then applies unchanged —
  // the tier only where the record is silent (measured: zero registry entries carry one), so this can promote a
  // person and can never demote one.
  const basis = authored
    ? { ...entry, tier: entry.tier || authored.tier || undefined, level: entry.level ?? authored.level ?? undefined }
    : entry;
  const sheet = seenAct ? sheetFor(basis, { day, cfg, roleAttributes }) : null;

  return {
    id: entry.id || null,
    name: entry.name || null,
    met,
    // ⛑ FIRST: what they DID. In the GM's words, dated by the history beside it — "not a craft list, a record of
    // things the player watched them do", which Aevi is right to say is better than a craft list.
    witnessed,
    learned,
    lastSeen: entry.lastSeen ?? entry.firstMet?.day ?? null,
    firstMet: entry.firstMet || null,
    // ⛑ THEN: what they ARE. Everything here is authored or established; none of it is derived.
    is: met ? {
      role: entry.role || null,
      description: describedNow(entry) || null,
      people: entry.people || null,
      domains: entry.domains || null,
      // ⚠️ AGE AND SEX ONLY IF RECORDED — SNG-556 made the age the gate, and a sheet that guessed one would be
      // inventing the very fact that gate turns on.
      age: Number.isFinite(Number(entry.age)) ? Number(entry.age) : null,
      sex: entry.sex || null,
      pronouns: entry.pronouns || null,
      status: entry.status || null,
      statusNote: entry.statusNote || null,
    } : null,
    standing: met ? {
      relationship: entry.relationship ?? 0,
      bondType: entry.bondType || null,
      bondStage: entry.bondStage || null,
      kin: entry.kin || null,
    } : null,
    // ⛑ THEN the numbers, underneath, and only where they were earned by watching.
    numbers: sheet ? {
      level: sheet.level ?? null,
      tier: sheet.tierNow || entry.tier || null,
      // ⚠️ A GUESSED RUNG IS MARKED AS ONE (SNG-572): `tierDerived` is what a role STRING suggested, and it must never
      // read as the same kind of fact as a tier somebody authored.
      tierGuessed: sheet.tierDerived ? sheet.tierDerived.tier : null,
      // ⛑ SNG-572: WHOSE CLAIM THIS RUNG IS. A tier the world authored is a different kind of fact from one this
      // person's own record carries, and both are different from a guess off a role string.
      tierAuthored: authored?.tier || null,
      attributes: sheet.attributes || null,
      subAttributes: sheet.subAttributes || null,
    } : null,
    // ⛔ AND THE SHEET SAYS WHY A NUMBER IS ABSENT, rather than showing a blank that reads as a broken record.
    // "Revealed-when-known is not the same as hidden, and conflating those two was my error" — Aevi, SNG-571.
    reveal: {
      numbers: seenAct ? "seen" : "unwitnessed",
      why: seenAct ? `you have watched ${witnessed.length} thing${witnessed.length === 1 ? "" : "s"} they can do`
        : met ? "you know them, but you have never watched them work"
        : "you have not met them properly",
    },
  };
}

/** ⛔ SNG-572 O1 (Aevi) — "A LEGEND WHO JOINS YOU STOPS BEING ONE." The registry has no tier field and no route
 *  back to the authored figures, so the rung is correct right up until the moment they matter most to you.
 *
 *  ⚑ MEASURED ACROSS EVERY SAVE: 126 people are known between them, 20 of those resolve to an authored figure,
 *  and SEVEN OF THE TWENTY WERE SILENTLY DEMOTED — Marrow (authored legendary, floor 60) sheeting at 14; Pell
 *  (authored heroic) at 13; Aevi the Watcher (legendary) likewise. ⚠️ Erik found it by reading a level off a sheet
 *  that had only existed for an hour, which is Aevi's own argument for showing the numbers: "a prose-only sheet
 *  would have read beautifully and said nothing false. The number is what could not hide."
 *
 *  ⛑ THE BRIDGE WAS ALREADY IN THE RECORD. Marrow's registry aliases read ["Huginn", "Marrow", "Maren Ossitide"]
 *  and the legend is "Maren Ossitide, Who Buried the Drowned Year" — an epithet clause after a comma. So the join
 *  is: the id, then any name or alias, then the LEADING CLAUSE of either, normalised.
 *
 *  ⚠️ AND IT REFUSES AN AMBIGUOUS ONE-WORD MATCH. Aevi's rule, which I am not going to be the one to break: "a
 *  wrong guess that makes someone weaker is a disappointment; one that makes them stronger is an AMBUSH." A
 *  single-token name matches only where exactly one authored figure answers to it — two claimants and this returns
 *  nothing, leaving the record exactly as it is today. PURE. */
export function authoredFor(entry, { npcs = null } = {}) {
  if (!entry || !npcs) return null;
  if (entry.id && npcs[entry.id]) return npcs[entry.id];
  const lead = (s) => String(s || "").split(",")[0];
  const keys = new Set();
  for (const nm of [entry.name, lead(entry.name), ...(entry.aliases || []), ...(entry.aliases || []).map(lead)]) {
    const k = normName(nm);
    if (k) keys.add(k);
  }
  if (!keys.size) return null;
  const hits = [];
  for (const rec of Object.values(npcs)) {
    if (!rec || !rec.name) continue;
    if (keys.has(normName(rec.name)) || keys.has(normName(lead(rec.name)))) hits.push(rec);
  }
  if (hits.length !== 1) return null;                       // ⚠️ none, or more than one claimant — say nothing
  const hit = hits[0];
  // ⛔ CCODE-423 (Erik: "Sable is not the legend... she is someone pursuing the deep dark for loki's quest") — A PERSON THE PLAYER'S
  // STORY SAYS IS SOMEONE ELSE is never merged by a shared name: `distinctFrom` names the authored people they are not.
  if (Array.isArray(entry.distinctFrom) && entry.distinctFrom.map(String).includes(String(hit.id || ""))) return null;
  // ⛔ ONE WORD IS ONLY ENOUGH WHEN IT IS UNIQUE, and `hits.length === 1` is exactly that test: the sweep above
  // ran over every authored figure, so a second "Branch" would already have disqualified this.
  return hit;
}

/** ⛔ CCODE-411 (Erik: "Yes, fix it now") — THE PERSON, FOR ANYTHING THAT HAS TO ACT AS THEM. A registry entry is what the player
 *  knows of someone: the name they use, the bond, whether they live, how long they have known them. The authored record is who that
 *  someone IS: the rung, the kit, the domains, a declared refusal to fight. A fight built from the registry entry alone fought a
 *  thinner copy — ⚑ measured on Silas's save, Pell Ran Marsh came to a fight at level 13 with 13 lines against level 35 with 64 on her
 *  whole record, Calvar at 7 with 1 against 24 with 29, Mara Wells at 7 against 16. Meeting someone halved them, and nothing said so.
 *  ⛑ Authored underneath, and the registry's NON-EMPTY fields on top: everything the player's own history says still wins, and an
 *  empty field never blanks an authored one. The rung follows SNG-572's rule — the record's own where it has one, the authored one
 *  where it is silent. The join is `authoredFor`'s, so its refusal of an ambiguous one-word name holds here too: two claimants, and
 *  the entry comes back exactly as it was. PURE. */
export function personRecordFor(entry, { npcs = null } = {}) {
  if (!entry) return null;
  const authored = authoredFor(entry, { npcs });
  if (!authored || authored === entry) return entry;
  const live = {};
  for (const [k, v] of Object.entries(entry)) {
    if (v == null || v === "") continue;
    if (Array.isArray(v) && !v.length) continue;
    if (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length) continue;
    live[k] = v;
  }
  return { ...authored, ...live, tier: entry.tier || authored.tier || undefined, id: entry.id || authored.id };
}

export function sheetFor(entry, { day = null, cfg = {}, roleAttributes = null, authored = null, levelOverride = null } = {}) {
  if (authored) return { ...authored, id: entry?.id || authored.id, authored: true };
  // ⛔ SNG-486 — see sheetFrom: a record carrying its own sub-attributes IS an authored sheet.
  const own = entry?.subAttributes && Object.keys(entry.subAttributes).length;
  const sheet = sheetFrom(entry, { day, cfg, roleAttributes, levelOverride });
  // ⛔ Aevi 2026-09-11 (§5): AND THE PARENTS COME FROM THOSE SUBS. The authored spread rode along while the parent attributes —
  // the numbers most rolls use — came from the growth function: Veyra, authored strength 12 / agility 13, fought with physical 18
  // and 3 in everything else. Read the authored value where it exists (a parent is the mean of its subs, as a player's is);
  // synthesize only where it does not. An authored `attributes` block wins outright (none today).
  const authoredAttrs = entry?.attributes && Object.keys(entry.attributes).length ? { ...sheet.attributes, ...entry.attributes } : null;
  if (!own) return authoredAttrs ? { ...sheet, attributes: authoredAttrs } : sheet;
  const subs = { ...(sheet.subAttributes || {}) };
  for (const [s, v] of Object.entries(entry.subAttributes)) if (Number.isFinite(Number(v))) subs[s] = Number(v);
  const parents = { ...sheet.attributes };
  for (const p of Object.keys(parents)) {
    if (!Object.keys(entry.subAttributes).some(s => SUB_OF[s] === p)) continue;   // nothing authored under this parent: keep the grown one
    const vals = Object.entries(subs).filter(([s]) => SUB_OF[s] === p).map(([, v]) => v);
    if (vals.length) parents[p] = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  }
  return { ...sheet, attributes: authoredAttrs || parents, subAttributes: subs, authored: true, derived: false };
}
/** ⛔ THE BODY OF THE SHEET, shared by the derived and the authored paths. ⚠️ SPLIT OUT RATHER THAN
 *  COPIED: an authored sheet differs from a derived one in WHAT IT KNOWS, not in how health, soak or
 *  energy are computed from a level — duplicating those would let the two drift. */
function sheetFrom(entry, { day = null, cfg = {}, roleAttributes = null, levelOverride = null } = {}) {

  // ⛔ CCODE-273 — THE ONE SEAM A SUMMON NEEDS. Aevi: "A SUMMON IS THAT WITH THE LEVEL COMING FROM SOMEWHERE
  // ELSE... replaces `derivedLevel(entry)` with `casterLevel + tierGap` and the rest of the function is
  // already correct." She is right — everything below this line (the base, the leans, the bonus) wants a
  // level and does not care where it came from.
  // ⚠️ `?? derivedLevel` RATHER THAN `||`: a legitimate override of 0 must not fall through to the derived
  // value, and levels are clamped to 1 below anyway.
  const level = levelOverride != null ? Math.max(1, num(levelOverride, 1)) : derivedLevel(entry, { day, cfg });
  // ⚑ WHERE THE RUNG CAME FROM, SO IT CAN BE ARGUED WITH (Aevi): a tier the ENGINE guessed is marked; an
  // authored one is not. ⚠️ On the SHEET, never written back onto the record — a derived value stored on
  // content is the defect this project has ruled against four times.
  const tierGuess = (entry?.tier || entry?.level != null) ? null : tierFromRole(entry, { cfg });
  // ⛔ AND THE RUNG THE LEVEL HAS ACTUALLY REACHED, which is a different question from what a role STRING
  // guesses. Erik ruled that tier MOVES — "they get killed and injured and they need to grow too (which
  // they do in tier)" — and `tierOf` was built for exactly that and then imported by nobody except
  // holdings.js, for a keeper's floor. ⚠️ MEASURED: a generated nobody with an unreadable role who
  // completes 55 assignments stands at LEVEL 60, which IS the legendary floor, while every label still
  // says `notable`. The ladder already reached every rung; nothing read it back.
  // ⛑ IT CANNOT DEMOTE ANYONE. `derivedLevel` starts at the authored tier's own floor and only ADDS, so
  // the rung a level lands in is always >= the authored tier — "an authored tier always wins" is preserved
  // BY CONSTRUCTION here, not by a guard that could be forgotten.
  const reachedTier = tierOf(level, { cfg });
  const leans = leansOf(entry, { roleAttributes });
  const base = Math.max(1, Math.round(level / 2) + 1);
  const attributes = { physical: base, mental: base, social: base, practical: base };
  // ⛔ EVERY LEAN COUNTS, and a second one counts for less than the first — a teacher-and-warden is good at
  // both and best at neither. ⚠️ NOT a flat stack: someone with four roles is not superhuman in all four.
  const bonus = num(cfg.roleLeanBonus, 2);
  leans.forEach((attr, i) => { attributes[attr] = base + Math.max(1, Math.round(bonus / (i + 1))); });
  // ✅ ERIK 2026-09-11: "They should follow the same rules as players." Under `npcStanding.body: "player"` a person carries the
  // body a PLAYER of this level carries (`pcBodyAt`) — their points on the subs their roles lean on — and soak from what they
  // WEAR, as yours is (`personOpponentFor` adds it from their gear). The rule above — round(level/2)+1 in every attribute and
  // soak level/3 — was "a general starting point"; it stays readable as `body: "legacy"`, the dial it now is.
  // ⛔ …and like a player, a person builds toward what they FIGHT with: `cfg.bodyFocus` (the attributes the kit's harm crafts roll
  // on, from `personOpponentFor`) comes first, the roles' leans after. Leans alone spent Veth's points where her crafts do not roll.
  const focusNow = [...new Set([...(Array.isArray(cfg?.bodyFocus) ? cfg.bodyFocus : []), ...leans])];
  const pcBody = cfg?.body === "player" ? pcBodyAt(level, { rules: { leveling: cfg.leveling || {}, energy: cfg.energy || {} }, focusParents: focusNow, focusSubs: Array.isArray(cfg?.bodyFocusSubs) ? cfg.bodyFocusSubs : [] }) : null;
  return {
    id: entry?.id || null,
    name: entry?.name || entry?.id || "someone",
    level,
    attributes: pcBody ? pcBody.attributes : attributes,
    subAttributes: pcBody ? pcBody.subAttributes : {},
    // ✅ R34/Q1 (GO_LIST_20260904 §1, Erik 2026-09-04): the pools run on the SAME shape as the player's curve —
    // a base plus a per-level term for BOTH currencies. `healthBase`/`energyPerLevel` were the two terms the
    // old formula did not have (`level × 3` health, `40` flat energy), which is why a level-33 figure carried
    // the wind of a level-1 one. Unauthored, every default is the old number, so nothing moves until content says so.
    health: pcBody ? pcBody.maxHealth : num(cfg.healthBase, 0) + level * num(cfg.healthPerLevel, 3),
    maxHealth: pcBody ? pcBody.maxHealth : num(cfg.healthBase, 0) + level * num(cfg.healthPerLevel, 3),
    energy: pcBody ? pcBody.maxEnergy : num(cfg.energyBase, 40) + level * num(cfg.energyPerLevel, 0),
    maxEnergy: pcBody ? pcBody.maxEnergy : num(cfg.energyBase, 40) + level * num(cfg.energyPerLevel, 0),
    soak: pcBody ? 0 : Math.max(0, Math.round(level / 3)),
    skills: [],
    conditions: entry?.conditions || [],
    derived: true,
    ...(tierGuess ? { tierDerived: { tier: tierGuess.tier, why: tierGuess.why } } : {}),
    ...(reachedTier ? { tierNow: reachedTier } : {}),   // ⛔ the rung this level lands in — CCODE-310, ruled and unread until now
    lean: leans[0] || null,
    leans,
  };
}

/** ⛔ WHAT THEY CAN ACTUALLY DO — the answer to "ironsense gets overdone".
 *
 *  `skillsObserved` is free text: whatever the narrator has watched them do. This matches those strings
 *  against the real catalogue so a remembered verb becomes a CRAFT, and returns them as a kit.
 *
 *  ⚠️ MATCHED, NEVER INVENTED. A string that matches nothing stays a string — reported as `unmatched` so
 *  the gap is visible rather than silently dropped. ⛔ `ironsense` matches nothing in the catalogue today,
 *  which is precisely why Pell has one thing to reach for: the observation was recorded and never became
 *  a craft anyone could resolve. */
/** ⛔ CCODE-413 — `abilities` AS A LIST, OR AS NOTHING. A person the game grew can carry `abilities` as a map of verb → prose
 *  ("reveal": "Calvar reads spectral signatures…"), which is a description, not a kit — and `.map` on it threw inside the fight's own
 *  sheet build (measured: Silas's grown Calvar). A description is not read as craft ids here; it stays on the record untouched. */
function abilityListOf(entry) { return Array.isArray(entry?.abilities) ? entry.abilities : []; }
/** ⛔ CCODE-847 — THE CRAFTS THAT ARE THIS PERSON'S OWN (`ownCrafts`, id → a craft written the way every craft is), each answering
 *  something the story showed them doing (`observedAs`). Read beside the catalogue, never into it: nobody else holds them. */
function ownCraftsOf(entry) { return allOwn(entry).filter(isWholeCraft); }
function allOwn(entry) {
  const o = entry?.ownCrafts;
  return o && typeof o === "object" && !Array.isArray(o) ? Object.values(o).filter(c => c && c.id) : [];
}
/** ⛔ CCODE-1151 (Erik, 12-18, of Cevaine: "it's crediting Cevaine with craft skills that it's making up... the intent was to tie what she does to skills the game has or that are new ACTUAL
 *  skills") — A CRAFT IS A TRADITION'S AND HAS ITS RANKS. `schemas/ability.schema.json` asks every craft in the game for both. The crafts this module had written since CCODE-847 had neither: 59 of them
 *  across nineteen people, nine on Cevaine, filling nine of the thirteen places her level gives her, so Set to Rights, which mends, was never hers to be asked for. One that isn't whole is
 *  nobody's craft: it isn't used, shown or told, and the words it answered are asked about again. Pure. */
export const isWholeCraft = (c) => !!c?.tradition && Array.isArray(c.tree) && c.tree.length >= 3 && c.tree.every(t => t?.name && t?.grants);
/** The half-made ones still on a record. Pure. */
export const halfMadeCrafts = (entry) => allOwn(entry).filter(c => !isWholeCraft(c));
/** What `seenAs` holds for words that were a manner or a mood and no skill at all. */
export const NO_CRAFT = "none";
const wordsOf1151 = (s) => String(s || "").toLowerCase().trim();
/** THE GAME'S OWN CRAFTS THIS PERSON COULD HAVE: their people's and the rings their domains open, up to the tier their level reaches; and, from anywhere on the circle, a first or second tier craft
 *  that shares a word with what they were seen doing (an injured animal finds Beastfriend). Nothing in their authored `closed` list. Their own people's first. Pure. */
export function craftsInReach(entry, { catalog = {}, traditionIndex = null, domainAccess = null, day = null, cfg = {}, tierBands = null, words = [], most = 60 } = {}) {
  const level = derivedLevel(entry, { day, cfg }), bands = tierBands || cfg?.tierUnlockBands || null, top = bands ? topTierFromBands(level, bands) : Math.max(1, Math.ceil(level / 5));
  const closed = new Set((Array.isArray(entry?.closed) ? entry.closed : []).map(String)), home = entry?.domains?.primary || null, ORDER = ["primary", "secondary", "tertiary", "adjacent", "open"];
  const stems = (t) => new Set(String(t || "").toLowerCase().match(/\p{L}{4,}/gu)?.map(w => w.replace(/(?:ing|ies|es|ed|s)$/, "")).filter(w => w.length >= 4 && !COMMON1151.has(w)) || []);
  const asked = stems((words || []).join(" ")), out = [];
  for (const ab of Object.values(catalog || {})) {
    if (!ab?.id || !ab.tradition || closed.has(ab.id) || ab.companionId) continue;
    const tier = abilityTier(ab); let band = null;
    if (tier <= top && entry?.domains && typeof domainAccess === "function") { try { const v = domainAccess(ab, tier, entry.domains, traditionIndex); if (v?.allowed) band = v.band; } catch { band = null; } }
    const at = ab.tradition === home && tier <= top ? 0 : ORDER.indexOf(band), near = at >= 0 ? at : 9;
    const shared = asked.size ? [...stems(`${ab.name} ${ab.description} ${(ab.effectTags || []).join(" ")}`)].filter(w => asked.has(w)).length : 0;
    if (near > 2 && !(shared && tier <= 2)) continue;
    out.push({ ab, near, shared, tier });
  }
  // their own people's whole list first, then what shares a word with the thing seen, wherever it is from, then the rings their domains open
  const by = (f) => out.filter(f).sort((a, b) => b.shared - a.shared || a.near - b.near || a.tier - b.tier || String(a.ab.id).localeCompare(String(b.ab.id)));
  const own = by(x => x.near === 0), like = by(x => x.near !== 0 && x.shared).slice(0, 16);
  return [...own, ...like, ...by(x => x.near !== 0 && !x.shared)].slice(0, most).map(x => x.ab);
}
const COMMON1151 = new Set("ability with without their that this from what when while them they person people hold holding make work read reading keep keeping thing craft skill level".split(" "));
/** The crafts of their own people they haven't been seen using yet and their level reaches: what they may be shown using, by name. None for somebody whose sheet was written out whole. Pure. */
export function peoplesCrafts(entry, { catalog = {}, day = null, cfg = {}, tierBands = null, most = 6 } = {}) {
  const home = entry?.domains?.primary; if (!home || (entry?.subAttributes && Object.keys(entry.subAttributes).length)) return [];
  const level = derivedLevel(entry, { day, cfg }), bands = tierBands || cfg?.tierUnlockBands || null, top = bands ? topTierFromBands(level, bands) : Math.max(1, Math.ceil(level / 5));
  const have = new Set(craftsOf(entry, catalog, { limit: 99 }).crafts.map(c => c.id)), closed = new Set((Array.isArray(entry?.closed) ? entry.closed : []).map(String));
  const all = Object.values(catalog || {}).filter(ab => ab?.id && ab.tradition === home && !ab.companionId && !have.has(ab.id) && !closed.has(ab.id) && abilityTier(ab) <= top);
  // one for each thing a person does before a second for any of them, so a short list still says whether they can mend
  const out = [], seen = new Set(), by = all.sort((a, b) => abilityTier(a) - abilityTier(b) || String(a.id).localeCompare(String(b.id)));
  for (const v of ["heal", "reveal", "soothe", "ward", "make", "strike", "travel", "conceal", "command"]) { const hit = by.find(ab => !seen.has(ab.id) && (ab.functions || []).includes(v)); if (hit) { out.push(hit); seen.add(hit.id); } }
  return [...out, ...by.filter(ab => !seen.has(ab.id))].slice(0, Math.max(0, most));
}

export function craftsOf(entry, catalog = {}, { limit = 8 } = {}) {
  // ⛔ SNG-486 — A READER WITH NO WRITER MET A WRITER WITH NO READER, AND THEY WERE THE SAME DEFECT.
  // `skillsObserved` is what this function has always read: names the PLAYER has seen someone use.
  // ⚠️ MEASURED ACROSS ALL 44 AUTHORED NPCs: nobody has ever authored it. Zero records carry the field.
  //
  // ⛔ AND AEVI'S FIRST AUTHORED SHEET (Pell, 17 crafts) USES `abilities` — the same shape a PLAYER
  // character carries, `{ abilityId, level }`. That is the better shape: it names crafts by ID rather
  // than by a string that has to be re-matched, and it carries the RANK. So both are read, and the
  // authored one is read FIRST — "an authored sheet always wins" is this file's own stated contract.
  const authoredIds = abilityListOf(entry).map(a => String(a?.abilityId || a || "").toLowerCase().trim()).filter(Boolean);
  const seen = [...authoredIds, ...(entry?.skillsObserved || []).map(s => String(s).toLowerCase().trim()).filter(Boolean)];
  const byId = {}, byName = {}, byObs = {};
  for (const [id, ab] of Object.entries(catalog || {})) {
    byId[String(id).toLowerCase()] = ab;
    if (ab?.name) byName[String(ab.name).toLowerCase()] = ab;
  }
  // ⛔ CCODE-847: and their own, by id, by name, and by the words of what the story showed them doing
  for (const ab of ownCraftsOf(entry)) {
    const k = String(ab.id).toLowerCase();
    if (!byId[k]) byId[k] = ab;
    if (ab.name && !byName[String(ab.name).toLowerCase()]) byName[String(ab.name).toLowerCase()] = ab;
    for (const w of [].concat(ab.observedAs || [])) if (w) byObs[String(w).toLowerCase().trim()] = ab;
  }
  // ⛔ CCODE-899 (Aevi's P128): words answered as "the same" as a craft they have are that craft from then on, catalogue or their own
  for (const [w, id] of Object.entries(entry?.seenAs && typeof entry.seenAs === "object" ? entry.seenAs : {})) { const ab = byId[String(id).toLowerCase()]; if (ab && w) byObs[String(w).toLowerCase().trim()] = ab; }
  const matched = [], unmatched = [];
  for (const s of seen) {
    const key = s.replace(/[\s'’-]+/g, "_");
    const hit = byId[key] || byName[s] || byId[s] || byObs[s] || null;
    if (hit) { if (!matched.some(m => m.id === hit.id)) matched.push(hit); }
    else if (entry?.seenAs?.[s] !== NO_CRAFT && !/^own-/.test(s)) unmatched.push(s);   // CCODE-1151: a manner is no craft, and a half-made one's id is nobody's words
  }
  // ⛔ SPEC_progressive_sheets §2 — AN AUTHORED SHEET IS A FLOOR, NOT A CEILING. `limit` used to slice the
  // whole list, authored entries first, so Pell's 17 crafts came back as 8 here and 14 from `kitFor` — the
  // engine pruning a human's list to its own formula. The limit now bounds what is ADDED from observation;
  // what was written down is returned whole, and named, so a caller can keep it whole too.
  const authoredSet = new Set(authoredIds);
  const authored = matched.filter(m => authoredSet.has(String(m.id).toLowerCase()));
  const observed = matched.filter(m => !authoredSet.has(String(m.id).toLowerCase()));
  return { crafts: [...authored, ...observed.slice(0, Math.max(0, limit - authored.length))], unmatched,
    authored: authored.map(m => m.id) };
}

/** ⛔ CCODE-847 — A PERSON WHO STAYS IS OWED THEIR OWN CRAFTS. Erik: "People met in play should be minted and must follow the json
 *  creation process... if they stick around they get skills and grow as a defined npc." What the story has shown a permanent person
 *  doing (`skillsObserved`) that no craft expresses — "rope and load judgment", "registry copying" — was a request to author that nothing
 *  answered, so every Verist the story met carried the same five Verist crafts whatever their trade, and no one's record ever gained one.
 *  These are the words still owed: a permanent person's, not asked for in `retryDays`, at most `max`. A face in a crowd is owed nothing.
 *  Pure. */
export const OWN_CRAFT_RETRY_DAYS = 3;
export function craftsOwed(entry, catalog = {}, { day = null, at = 3, retryDays = OWN_CRAFT_RETRY_DAYS, max = 3 } = {}) {
  if (!entry || typeof entry !== "object" || !isPermanent(entry, { at })) return [];
  if (entry.abilities != null && !Array.isArray(entry.abilities)) return [];   // a prose map (CCODE-413): growth waits
  const ripe = (t) => !Number.isFinite(Number(t ?? NaN)) || day == null || (Number(day) - Number(t)) >= retryDays;
  // ⛔ CCODE-1151: a half-made craft's words come first, whatever day they were first asked; each has its own wait once it has been asked about again
  const half = halfMadeCrafts(entry).filter(c => c.observedAs && ripe(c.askedAgain)).map(c => wordsOf1151(c.observedAs));
  if (half.length) return [...new Set(half)].slice(0, Math.max(max, HALF_MADE_AT_ONCE));
  const shown = new Set((entry.skillsObserved || []).map(wordsOf1151).filter(Boolean));
  const asked = entry.craftsAsked && typeof entry.craftsAsked === "object" ? entry.craftsAsked : {};
  const { unmatched } = craftsOf(entry, catalog, { limit: 99 });
  return [...new Set(unmatched)].filter(s => shown.has(s)).filter(s => ripe(asked[s])).slice(0, Math.max(0, max));
}
/** How many half-made crafts are put right in one asking. */
export const HALF_MADE_AT_ONCE = 5;

/** ⛔ CCODE-847 — THE JSON CREATION STEP for a person's own crafts: the same shape the GM's `newAbility` writes, verbs only from the
 *  game's list, so each comes out a craft the rules can resolve. Ordinary learned skill at its first rank, not a power. Pure. */
/** ⛔ CCODE-899 (Aevi's P128/F330) — THE CRAFTS A PERSON ALREADY HAS, as the ask is shown them: their own, and the catalogue's on their sheet. `key` is what a "same" answer may name. Pure. */
export function craftsHeld(entry, catalog = {}) {
  const out = [], seen = new Set();
  for (const c of ownCraftsOf(entry)) if (!seen.has(c.id)) { seen.add(c.id); out.push({ id: c.id, name: c.name || c.id, description: smartClamp(String(c.description || ""), 140) }); }
  for (const a of abilityListOf(entry)) { const id = a?.abilityId || a; const ab = id && catalog?.[id]; if (ab && !seen.has(id)) { seen.add(id); out.push({ id, name: ab.name || id, description: smartClamp(String(ab.description || ""), 140) }); } }
  return out;
}
/** ⛔ CCODE-1151 — THE GAME'S CRAFTS COME FIRST. The ask was shown the verbs and never one craft the game has, so "steadies an injured animal" became "Animal Steadying" with Beastfriend in the book. `reach`
 *  is `craftsInReach`. In order: a craft they have, a craft of the game, no craft at all (a manner, a mood, a stance), and only then a new one, which is a whole craft or isn't kept. */
export function craftsAskFor(entry, owed = [], { verbs = [], catalog = {}, reach = [], traditions = [] } = {}) {
  const held = craftsHeld(entry, catalog), have = new Set(held.map(h => h.id)), real = (reach || []).filter(ab => ab?.id && !have.has(ab.id)), home = entry?.domains?.primary || "";
  const system = [
    "You say which craft a person in a narrative RPG was using, from what the story has shown them doing. The game has a book of crafts, and the rules can only use a real one.",
    `For each thing they were seen doing, take the FIRST of these that is true:
1. "same": it is a craft they ALREADY HAVE, under other words. That is practice at it.
2. "is": it is one of THE GAME'S CRAFTS listed below, or that craft used in a small way. Copy its name exactly as listed. Nearly everything is one of the first two.
3. "none": it isn't a skill. How somebody carries themselves, what they feel, want, choose, refuse or notice about themselves, a promise, or standing somewhere and watching, is who they are and no craft.
4. A new craft: only for real work, a trade or a practised knack, that no craft listed does. It is written whole, as every craft in the book is.`,
    `A new craft is ordinary learned skill at its first rank, never a power. "functions" are 1 to 3 verbs, ONLY from this list: ${(verbs || []).join(" ")}. "tradition" is the people whose way of working it is${traditions.length ? `, one of: ${traditions.join(" ")}` : ""}${home ? `. Theirs is ${home}` : ""}${traditions.includes("valley_craft") ? ". Ordinary trade work that is no one people's own way (copying, shoeing, reading a hand) is valley_craft, whoever does it" : ""}. "ranks" are exactly three, each wider or deeper than the last: what it lets them do, and what it still can't.`,
    `Output ONE JSON object and nothing else: { "crafts": [ ... ] }, one entry for each thing seen, each with "for": the exact words, copied. Then one of:
{ "for": "...", "same": "the name of the craft they have" }
{ "for": "...", "is": "the name of the game's craft" }
{ "for": "...", "none": true }
{ "for": "...", "name": "a short plain name", "description": "what it does and its limits, in one or two sentences", "tradition": "...", "attribute": "physical|mental|social|practical", "energyCost": 4, "functions": ["verb"], "notFor": "what it can't do", "ranks": [ { "name": "...", "grants": "...", "cannot": "..." }, { "name": "...", "grants": "...", "cannot": "..." }, { "name": "...", "grants": "...", "cannot": "..." } ] }`,
  ].join("\n\n");
  const said = String(entry?.description || "").replace(Number(entry?.met) > 0 ? /(?:\s*[;,.:—–-]\s*|\s+)(?:and\s+|but\s+)?not (?:yet )?met(?: in person)?\.?\s*$/i : /$^/, ".").slice(0, 300);   // CCODE-849: met is met
  const user = [
    `WHO: ${entry?.name || "someone"}${entry?.role ? `, ${entry.role}` : ""}${home ? ` (their people: ${home})` : ""}.`,
    said ? `AS THE STORY DESCRIBES THEM: ${said}` : "",
    held.length ? `THE CRAFTS THEY ALREADY HAVE: ${held.map(h => `${h.name}${h.description ? ` (${h.description})` : ""}`).join("; ")}.` : "",
    real.length ? `THE GAME'S CRAFTS WITHIN THEIR REACH:\n${real.map(ab => `- ${ab.name} (${[].concat(ab.functions || []).join("/")}): ${smartClamp(String(ab.description || ""), 130)}`).join("\n")}` : "",
    `WHAT THE STORY HAS SHOWN THEM DOING: ${(owed || []).map(s => `"${s}"`).join("; ")}.`,
    "Answer for each of them now.",
  ].filter(Boolean).join("\n");
  return { system, user };
}
/** A new craft made whole, or null when it isn't one: the same fields every craft in the book carries, its tradition one the circle has (or the person's own), and three ranks. Pure. */
export function wholeNewCraft(c, { verbs = null, traditions = null, home = null } = {}) {
  const def = c?.name ? sanitizeNewAbility({ ...c, id: `own-${c.name}`, taughtBy: null }, { verbVocab: verbs }) : null;
  if (!def || !def.functions.length) return null;
  const known = new Set([...(traditions || [])].map(String)), said = wordsOf1151(c.tradition).replace(/[\s-]+/g, "_"), tradition = known.has(said) || (!known.size && said) ? said : home;
  const ranks = [].concat(c.ranks || c.tree || []).filter(r => r?.name && r?.grants).slice(0, 3); if (!tradition || ranks.length < 3) return null;
  const hurts = def.functions.some(f => f === "strike" || f === "break");
  return { ...def, energyCost: Math.min(8, def.energyCost), tradition, tier: 1, levelReq: 1, harmRung: hurts ? "damaging" : "none",
    tree: ranks.map((r, i) => ({ rank: i + 1, name: smartClamp(String(r.name), 60), grants: smartClamp(String(r.grants), 240), cannot: smartClamp(String(r.cannot || ""), 200), functions: [...def.functions], gains: i === 2 ? "deepen" : "broaden", harmRung: hurts ? "damaging" : "none", gainAxes: [] })) };
}

/** ⛔ CCODE-847 — KEPT AS THEIRS: each answer cleaned by the door every made craft passes (`sanitizeNewAbility`), with no real verb
 *  refused, its id their own (`own-…`, out of the catalogue's way), and what it answers kept on it (`observedAs`), so `craftsOf` finds it
 *  and the tick's `commitGrowth` writes it onto their sheet. Every word asked is marked asked (`craftsAsked`), answered or not, so a
 *  miss waits `OWN_CRAFT_RETRY_DAYS` rather than asking every beat. `check(def)` is the born-whole contract; false refuses. Returns what
 *  was kept. */
/** ⛔ CCODE-899 (Aevi's P128/F330) — THE SAME CRAFT, SEEN AGAIN, IS PRACTICE AT IT. Corvane took up "Handwriting Analysis" and, a few turns later, "Handwriting Reading". An answer
 *  of "same" names a craft they have: the words are that craft's from now on (`seenAs`), and each such sighting is practice (`practised`), a rank every `sightingsPerRank`, up to
 *  `practisedRankCap` (Erik, 2026-12-15: people grow on the world clock, "but if they accelerate through player story that is fine"). Returns the craft practised, or null. */
export function practiseCraft(entry, sameName, words, { catalog = {}, cfg = {} } = {}) {
  const want = String(sameName || "").toLowerCase().trim(); if (!want || !entry) return null;
  const hit = craftsHeld(entry, catalog).find(h => [h.id, h.name, String(h.id).replace(/^own-/, "")].some(x => String(x || "").toLowerCase().trim() === want));
  if (!hit) return null;
  const w = String(words || "").toLowerCase().trim();
  if (w) entry.seenAs = { ...(entry.seenAs && typeof entry.seenAs === "object" ? entry.seenAs : {}), [w]: hit.id };
  const n = (Number(entry.practised?.[hit.id]) || 0) + 1;
  entry.practised = { ...(entry.practised && typeof entry.practised === "object" ? entry.practised : {}), [hit.id]: n };
  const per = Math.max(1, num(cfg.sightingsPerRank, 1)), cap = Math.max(1, num(cfg.practisedRankCap, 3));
  const row = abilityListOf(entry).find(a => (a?.abilityId || a) === hit.id && typeof a === "object");
  if (row && n % per === 0 && (Number(row.level) || 1) < cap) row.level = (Number(row.level) || 1) + 1;
  return { ...hit, practised: n, rank: row ? Number(row.level) || 1 : Math.min(cap, 1 + Math.floor(n / per)) };
}
export function keepOwnCrafts(entry, raw, owed = [], { verbs = null, day = null, check = null, catalog = {}, cfg = {}, practised = null, reach = null, traditions = null, settled = null } = {}) {
  if (!entry || typeof entry !== "object") return [];
  const today = Number.isFinite(Number(day)) && day != null ? Number(day) : null;
  const asked = { ...(entry.craftsAsked && typeof entry.craftsAsked === "object" ? entry.craftsAsked : {}) };
  for (const s of owed || []) asked[wordsOf1151(s)] = today ?? 0;
  entry.craftsAsked = asked;
  const want = new Set((owed || []).map(wordsOf1151)), halves = halfMadeCrafts(entry), halfFor = (w) => halves.find(c => wordsOf1151(c.observedAs) === w) || null;
  for (const c of halves) if (want.has(wordsOf1151(c.observedAs))) entry.ownCrafts[c.id].askedAgain = today ?? 0;
  const list = Array.isArray(raw?.crafts) ? raw.crafts : Array.isArray(raw) ? raw : [];
  const kept = [], by = (x) => wordsOf1151(x).replace(/\s*\([^)]*\)\s*$/, "");
  const book = new Map((reach ? [...reach] : Object.values(catalog || {})).filter(ab => ab?.id).flatMap(ab => [[by(ab.name), ab], [by(ab.id), ab]]));
  const say = (w, to) => { want.delete(w); const h = halfFor(w); if (h) putRight(entry, h, to); reword(entry, w, to); if (Array.isArray(settled)) settled.push({ words: w, was: h?.name || null, now: to?.name || null }); };
  for (const c of list.slice(0, want.size + 2)) {
    const forWhat = wordsOf1151(c?.for);
    if (!want.has(forWhat)) continue;
    if (c.same) { const p = practiseCraft(entry, c.same, forWhat, { catalog, cfg }); if (p) { say(forWhat, p); if (Array.isArray(practised)) practised.push(p); continue; } }
    // ⛔ CCODE-1151: a craft of the game. It goes on their sheet as itself, at the rank the half-made one had
    const real = c.is || c.same ? book.get(by(c.is || c.same)) : null;
    if (real) {
      const had = halfFor(forWhat), rank = Math.max(1, Number(abilityListOf(entry).find(a => (a?.abilityId || a) === had?.id)?.level) || 1);
      if (!abilityListOf(entry).some(a => (a?.abilityId || a) === real.id)) entry.abilities = [...abilityListOf(entry), { abilityId: real.id, level: rank, gainedDay: today }];
      entry.seenAs = { ...(entry.seenAs && typeof entry.seenAs === "object" ? entry.seenAs : {}), [forWhat]: real.id };
      say(forWhat, real); continue;
    }
    if (c.is || c.same) continue;
    if (c.none === true) { entry.seenAs = { ...(entry.seenAs && typeof entry.seenAs === "object" ? entry.seenAs : {}), [forWhat]: NO_CRAFT }; say(forWhat, null); continue; }
    const def = wholeNewCraft(c, { verbs, traditions, home: entry.domains?.primary || null });
    if (!def) continue;
    if (typeof check === "function" && check(def) === false) continue;
    const own = entry.ownCrafts && typeof entry.ownCrafts === "object" && !Array.isArray(entry.ownCrafts) ? { ...entry.ownCrafts } : {};
    if (own[def.id] && isWholeCraft(own[def.id])) continue;
    own[def.id] = { ...def, observedAs: forWhat, gainedDay: today };
    entry.ownCrafts = own;
    say(forWhat, own[def.id]);
    kept.push(own[def.id]);
  }
  return kept;
}
/** A half-made craft goes, and whatever pointed at it points at what it really was; with nothing to point at, the row goes too. Changes `entry`. */
function putRight(entry, half, to) {
  if (to?.id !== half.id) { const own = { ...entry.ownCrafts }; delete own[half.id]; if (Object.keys(own).length) entry.ownCrafts = own; else delete entry.ownCrafts; }
  const n = Number(entry.practised?.[half.id]) || 0;
  if (n && to?.id !== half.id) { const p = { ...entry.practised }; delete p[half.id]; if (to) p[to.id] = Math.max(Number(p[to.id]) || 0, n); if (Object.keys(p).length) entry.practised = p; else delete entry.practised; }
  for (const [w, id] of Object.entries(entry.seenAs || {})) if (id === half.id) entry.seenAs[w] = to ? to.id : NO_CRAFT;
  const row = abilityListOf(entry).find(a => (a?.abilityId || a) === half.id); if (!row || to?.id === half.id) return;
  const has = to && abilityListOf(entry).some(a => (a?.abilityId || a) === to.id);
  entry.abilities = abilityListOf(entry).flatMap(a => ((a?.abilityId || a) !== half.id ? [a] : to && !has ? [{ ...(typeof a === "object" ? a : { level: 1 }), abilityId: to.id }] : []));
}
/** What they were seen doing is said by the craft's own name from then on, and a manner is not listed among their skills. Changes `entry`. */
function reword(entry, words, to) {
  if (!Array.isArray(entry.skillsObserved)) return;
  entry.skillsObserved = [...new Set(entry.skillsObserved.flatMap(s => (wordsOf1151(s) !== words ? [s] : to?.name ? [to.name] : [])))];
}

/** ⛔ GROWTH. Erik: "as the NPC grows they should gain levels and skills just like the PC."
 *
 *  ⚠️ THE HONEST VERSION OF THIS IS SMALL AND I AM NOT MAKING IT BIGGER. An NPC gains a craft when the
 *  story has shown them doing something new — that is what `skillsObserved` records — and the growth step
 *  is turning an observation into a kit entry once it matches something real.
 *
 *  ⛔ IT DOES NOT INVENT CRAFTS. An unmatched observation returns as a REQUEST — "this person has been seen
 *  doing something the catalogue cannot express" — which is a prompt to author, not licence to mint. That
 *  is the difference between growing a character and hallucinating one. */
/** ✅ R37 — GROWTH WRITES. What the story has SHOWN a person doing (`skillsObserved`, matched to a real craft) becomes a
 *  craft on their record at RANK 1 (`{ abilityId, level: 1, gainedDay }`), never above an authored rank and never a
 *  `closed` craft. `growthFor` stays the reader (a view); this is the one writer, run by the tick, and it returns what
 *  it gained so the world can say so — a gained craft is news. Idempotent: a craft already on the record is skipped. */
export function commitGrowth(entry, catalog = {}, { day = null, cfg = {} } = {}) {
  if (!entry || typeof entry !== "object") return [];
  // ⚠️ A prose map in `abilities` is not overwritten with a list (CCODE-413): growth waits rather than destroy what was written.
  if (entry.abilities != null && !Array.isArray(entry.abilities)) return [];
  const g = growthFor(entry, catalog, { day, cfg });
  const have = new Set(abilityListOf(entry).map(a => String(a?.abilityId || a || "").toLowerCase()));
  const closed = new Set((g.closed || []).map(s => String(s).toLowerCase()));
  const gained = [];
  for (const c of g.crafts || []) {
    const id = String(c?.id || "").toLowerCase();
    if (!id || have.has(id) || closed.has(id)) continue;
    const p899 = Number(entry.practised?.[c.id]) || 0;   // CCODE-899: seen again before the tick wrote it, it starts at the rank practised
    entry.abilities = [...(entry.abilities || []), { abilityId: c.id, level: Math.min(Math.max(1, num(cfg.practisedRankCap, 3)), 1 + Math.floor(p899 / Math.max(1, num(cfg.sightingsPerRank, 1)))), gainedDay: day }];
    have.add(id);
    gained.push(c);
  }
  return gained;
}

export function growthFor(entry, catalog = {}, { day = null, cfg = {} } = {}) {
  const level = derivedLevel(entry, { day, cfg });
  const capacity = Math.max(1, Math.round(level / Math.max(1, num(cfg.craftsPerLevels, 2))));
  // ⛔ SPEC_progressive_sheets §2 — growth ADDS above an authored list and never prunes below it. The
  // default `limit: 8` here cut an authored 17 to 8; capacity bounds the observed additions, not the floor.
  const { crafts, unmatched, authored } = craftsOf(entry, catalog, { limit: capacity });
  return {
    level,
    crafts,
    capacity,
    // ⚠️ THE FLOOR IS WHAT A HUMAN WROTE; ROOM IS HOW MUCH THE STORY MAY STILL ADD. An authored sheet above
    // formula has room 0 and that is CORRECT, not an error — §2's Pell case (17 crafts, capacity 14).
    floor: authored.length,
    room: Math.max(0, capacity - crafts.length),
    // ⛔ §5 / Q5 — `closed: [...]` is an AUTHORED ABSENCE: this person will not learn these. Reader before
    // field: nobody authors it yet, and the moment someone does the kit honours it (see kitFor).
    closed: Array.isArray(entry?.closed) ? entry.closed.map(String) : [],
    // what the story has shown that the catalogue cannot yet express
    wantsAuthoring: unmatched,
    // ⚠️ NAMED SO IT IS ACTIONABLE: a person the story keeps showing doing one thing has one thing.
    thin: crafts.length <= 1 && (entry?.met || 0) > num(cfg.thinAfterMeetings, 3),
  };
}

// ══════════════════════════════════════════════════════════════════════════════════════════════════
// ⛔ CCODE-249 — THE SAME MECHANICS AS A PC. Erik: "I want NPCs using the same set of skills available to
// PCs — that's how they harm or restore… they use the same game mechanics. The roles part likely just sets
// which ones they have when met and which ones they learn as they grow."
//
// ⚠️ SO `contributions` WAS THE WRONG ABSTRACTION AND THIS REPLACES ITS JOB. An NPC does not "bring
// RESTORE" — an NPC KNOWS `chord_of_mending`, and mending is what that craft does. The families were a
// summary standing in for a kit, and a summary cannot be resolved in a round.
//
// ⛔ AND THE KIT IS DRAWN THE WAY A PC'S IS, by the same function. `domainAccess` decides what a place on
// the circle opens; `creationPool` is the creation screen asking that question. An NPC asking it too is not
// a parallel system — it is the SAME system with a different character in it.
//
// ⚠️ PERMANENCE IS ALREADY BUILT AND I ALMOST REBUILT IT. Erik: "likely only when you have interacted with
// them enough to make them permanent." `generate.js` has carried `TIER_SCHEMA` — fresh → established (3) →
// nominated (8) — since SNG-216, with each tier listing what it OWES. A sheet is the next thing an
// established person owes, and `unearnedDepth` will name anyone who lacks one.

/** ⛔ IS THIS PERSON PERMANENT ENOUGH TO HAVE A SHEET? ⚠️ A face in a crowd does not get one, and that is
 *  not stinginess — it is that a stranger with attributes is a stranger the engine has opinions about. */
export function isPermanent(entry, { at = 3 } = {}) {
  const tier = entry?._gen?.tier || null;
  if (tier === "established" || tier === "nominated") return true;
  // authored people are permanent by construction — somebody wrote them down
  if (entry?.authored === true || entry?.schemaVersion != null) return true;
  return num(entry?._gen?.engagementScore, num(entry?.met, 0)) >= num(at, 3);
}

/** ⛔ THE KIT — real catalogue crafts, drawn by the SAME rule a player's are.
 *
 *  Three sources, in the order Erik described:
 *    1. WHAT HAS BEEN SEEN — `skillsObserved` matched to real crafts. The story is the first authority.
 *    2. WHAT THEIR DOMAINS OPEN — the same `domainAccess` question the creation wheel asks.
 *    3. ⚠️ AND NOTHING ELSE. A craft nobody has seen them use and their domains do not open is a craft
 *       they do not have. The role SEEDS the domains; it does not hand out abilities directly.
 *
 *  ⛔ CAPPED BY LEVEL, exactly as a PC is. `skillCapacity` is the same table. */
/** The highest tier a level-L character may hold under `leveling.tierUnlockBands` — the PC's own table. Pure. */
export function topTierFromBands(level, bands) {
  let top = 1;
  for (const [t, b] of Object.entries(bands || {})) if (Number(b?.start) <= Number(level)) top = Math.max(top, Number(t) || 1);
  return top;
}

export function kitFor(entry, { catalog = {}, traditionIndex = null, domainAccess = null,
  day = null, cfg = {}, capacity = null,
  // ✅ Erik 2026-09-11: the PC's tier bands (`leveling.tierUnlockBands`). Absent, the old ceil(level / 5) cap stands.
  tierBands = null } = {}) {
  const level = derivedLevel(entry, { day, cfg });
  const formula = Math.max(1, num(capacity, Math.max(1, Math.round(level / Math.max(1, num(cfg.craftsPerLevels, 2))))));
  const seen = craftsOf(entry, catalog, { limit: formula });
  // ⛔ SPEC_progressive_sheets §2 — the cap is the formula OR the authored count, whichever is higher. Pell
  // is L27 with 17 crafts and a capacity of 14; the old `slice(0, cap)` dropped three she was written with.
  const cap = Math.max(formula, (seen.authored || []).length);
  const kit = [...seen.crafts];
  // ⛔ §5 — NEVER INVENT THE ABSENCES. An authored `closed` list is a fact about the person; the domain draw
  // below may not hand it back. (Veth has no bone_lance, set_hand or reaping_sickle, and those are her.)
  const closed = new Set((Array.isArray(entry?.closed) ? entry.closed : []).map(String));

  // ✅ ERIK 2026-09-11: "NPCs should have 3 domain access just like PCs... that's the way you get to a balanced kit."
  // The draw read the PRIMARY ring only (plus adjacent/open) and took crafts in CATALOGUE ORDER until the cap, so a kit
  // was whatever tradition the catalogue happened to list first. It now reads all three domains the way `domainAccess`
  // grants them to a PC (the secondary to its tier cap, the tertiary to its) and fills BALANCED: a harm craft from each
  // domain, then one read, one guard, one hide, then round-robin across the domains. ⚠️ Still NEAR GROUND: acquired and
  // cross-circle crafts come only from the story (`skillsObserved`). ⛔ AND THE TIER CAP IS THE PC'S when the caller
  // hands the bands — under ceil(level / 5) a level-21 person held a T5 a PC reaches at 48.
  const domains = entry?.domains || null;
  if (domains && typeof domainAccess === "function") {
    const bandsNow = tierBands || cfg?.tierUnlockBands || null;
    const topTier = bandsNow ? topTierFromBands(level, bandsNow) : Math.max(1, Math.ceil(level / 5));
    const BANDS = ["primary", "secondary", "tertiary", "adjacent", "open"];
    const byBand = Object.fromEntries(BANDS.map(b => [b, []]));
    for (const ab of Object.values(catalog || {})) {
      if (!ab?.id || abilityTier(ab) > topTier) continue;
      if (kit.some(k => k.id === ab.id) || closed.has(ab.id)) continue;
      let v = null;
      try { v = domainAccess(ab, abilityTier(ab), domains, traditionIndex); } catch { v = null; }
      if (v?.allowed && byBand[v.band]) byBand[v.band].push(ab);
    }
    for (const b of BANDS) byBand[b].sort((x, y) => abilityTier(y) - abilityTier(x) || String(x.id).localeCompare(String(y.id)));
    const inKit = (ab) => kit.some(k => k.id === ab.id);
    const has = (ab, list) => (ab.functions || []).some(f => list.includes(f));
    const take = (ab) => { if (ab && kit.length < cap && !inKit(ab)) kit.push(ab); };
    const pool = () => BANDS.flatMap(b => byBand[b]);
    const HARM = ["strike", "break"], READ = ["reveal", "foresee", "track"], GUARD = ["shield", "ward", "resist"], HIDE = ["conceal", "deceive"];
    for (const b of ["primary", "secondary", "tertiary"]) take(byBand[b].find(ab => has(ab, HARM) && !inKit(ab)));
    take(pool().find(ab => has(ab, READ) && !inKit(ab)));
    take(pool().find(ab => has(ab, GUARD) && !inKit(ab)));
    take(pool().find(ab => (ab.obscure === true || has(ab, HIDE)) && !inKit(ab)));
    const at = Object.fromEntries(BANDS.map(b => [b, 0]));
    for (let moved = true; moved && kit.length < cap;) {
      moved = false;
      for (const b of BANDS) {
        while (at[b] < byBand[b].length && inKit(byBand[b][at[b]])) at[b]++;
        if (at[b] < byBand[b].length && kit.length < cap) { kit.push(byBand[b][at[b]++]); moved = true; }
      }
    }
  }
  return {
    level, capacity: cap, crafts: kit.slice(0, cap),
    fromStory: seen.crafts.map(c => c.id),
    wantsAuthoring: seen.unmatched,
    // ⛔ NAMED SO IT IS ACTIONABLE: a permanent person with no domains cannot draw a kit at all, and that
    // is a gap in the record rather than a person with no talents.
    needsDomains: !domains,
    floor: (seen.authored || []).length,
    closed: [...closed],
  };
}

/** ⛔ WHAT THIS PERSON CAN DO IN A ROUND — as verbs, read off their actual crafts. ⚠️ THIS IS THE HONEST
 *  REPLACEMENT FOR `contributions`: not a family summary, but the functions their kit really carries, which
 *  is the same thing `playerBattleSkills` reads off a PC. */
export function battleSkillsFor(entry, opts = {}) {
  const { crafts, level } = kitFor(entry, opts);
  const rankOf = (id) => Math.max(1, Number(abilityListOf(entry).find(a => (a?.abilityId || a) === id)?.level) || 1);
  const out = [];
  for (const ab of crafts) {
    for (const fn of (ab.functions || [])) {
      // ✅ ERIK 2026-09-11 (the eight stats): the sub this craft rolls for this verb, as the player's row carries it
      const sub = ab.subAttributeByFunction?.[fn] || craftSubAttribute(ab, fn, opts?.rules?.craftSubAttributes);
      // ⛔ DUEL_pell_vs_veth §C.2 — the RANK rides beside the tier, so the roll's rank term and the dice's tier
      // term stop sharing one field. An authored `abilities[]` entry names it; an observed craft is rank 1.
      out.push({ id: ab.id, function: fn, name: ab.name || ab.id, tier: abilityTier(ab), rank: rankOf(ab.id),   // CCODE-341d: a THIRD shape of the levelReq-as-tier defect — assigning it to a field NAMED tier
        attribute: ab.attribute || "practical", ...(sub ? { subAttribute: sub } : {}), energyCost: ab.energyCost ?? null });
    }
  }
  // ⛔ AND THE PLAIN STRIKE, because the PC gets one and an NPC is not a different kind of thing. This is
  // the line that makes "Pell fights too" true without any authoring at all.
  // ✅ R47 (Erik 2026-09-05): "the same for any NPC" — the bare strike is for the most basic sheet, and a kit whose crafts
  // carry a free touch already has a zero-cost move.
  // ✅ R50 (Erik 2026-09-25) NARROWS IT PER FUNCTION, and this line follows for the reason the comment above it
  // already gives: an NPC is not a different kind of thing. ⛔ The whole-kit form took the strike away from anyone
  // whose floors were reads or mends — a Reader, an Attendant, a healer — which is the corner Erik hit as a
  // player. ⚠️ ONLY THE HARM HALF APPLIES HERE: this menu has never minted a guard, so there is no second
  // question to ask. ⬜ Extending R50 to this line is mine, not Aevi's words; flagged to her in the po note.
  const npcFloors = freeFloorVerbs(crafts, { cfg: opts?.rules?.energy });
  const npcHarms = new Set(opts?.sb?.persistentEffects?.attackFunctions || ["strike", "break"]);
  if (entry?.canStrike !== false && entry?.incorporeal !== true && ![...npcFloors].some(v => npcHarms.has(v))) {
    out.push({ id: "_strike", function: "strike", name: "a plain strike", tier: 1, attribute: "physical", fallback: true });
  }
  return { skills: out, level };
}

/** ✅ ERIK 2026-09-11 (Q3): "they should and can use weapons and items. These things need to be on their npc sheets."
 *  WHAT A PERSON CARRIES, as an inventory the fight reads exactly as it reads a PC's (`wieldBonusFor`, the drink).
 *    1. `inventory` — items authored as items (ids, `{ item: id }`, or objects), resolved against the catalogue
 *    2. `gear` — the record's prose ("a boarding cutlass with a wrapped grip"). A line that names a catalogue item (its
 *       id, a parenthesised id, or its name) IS that item; otherwise `npcStanding.gearWords` classifies it by the words
 *       that name a weapon or a guard, and a line no word names ("a redsail token") carries nothing into a fight
 *    3. neither authored → `npcStanding.defaultLoadout`, a person's ordinary kit, until content says otherwise.
 *  ⚠️ An authored `gear` that names nothing usable ("no weapon at all") is a FACT about the person: no default. Pure. */
export function npcGear(entry, { items = null, cfg = {} } = {}) {
  const cat = items || {};
  const byName = new Map(Object.values(cat).filter(i => i && i.name).map(i => [String(i.name).toLowerCase(), i]));
  const words = cfg?.gearWords || {};
  const asItem = (x) => {
    if (!x) return null;
    if (typeof x === "object") {
      if (x.item) return cat[x.item] ? { ...cat[x.item], qty: x.qty ?? 1 } : null;
      return x.id && cat[x.id] ? { ...cat[x.id], ...x } : { ...x };
    }
    const s = String(x).trim(); if (!s) return null;
    if (cat[s]) return { ...cat[s] };
    const a = s.indexOf("("), b = a >= 0 ? s.indexOf(")", a + 1) : -1;
    const inner = a >= 0 && b > a ? s.slice(a + 1, b).trim() : null, head = a >= 0 ? s.slice(0, a).trim() : s;
    if (inner && cat[inner]) return { ...cat[inner] };
    if (cat[head]) return { ...cat[head] };
    if (byName.has(s.toLowerCase())) return { ...byName.get(s.toLowerCase()) };
    const tokens = new Set(s.toLowerCase().split(/[^a-z]+/).filter(Boolean));
    const tags = Object.entries(words).filter(([, ws]) => (Array.isArray(ws) ? ws : []).some(w => tokens.has(String(w).toLowerCase()))).map(([t]) => t);
    if (!tags.length) return null;
    return { name: s, kind: tags.some(t => t === "armor" || t === "shield") && tags.length === 1 ? "armor" : "weapon", bonusTags: tags, fromGear: true };
  };
  const authored = [...(Array.isArray(entry?.inventory) ? entry.inventory : []), ...(Array.isArray(entry?.gear) ? entry.gear : [])];
  const src = authored.length ? authored : (Array.isArray(cfg?.defaultLoadout) ? cfg.defaultLoadout : []);
  const out = [];
  for (const x of src) { const it = asItem(x); if (it) out.push({ qty: 1, ...it }); }
  return out;
}

/** ⛔ CCODE-273 / AEVI's SPEC_summoned_sheets, WITH ERIK'S ADDITION — WHAT ARRIVES WHEN YOU SUMMON.
 *
 *  Erik: *"let's let CCode help with the summon stats. He worked on some NPC character sheets — this would
 *  be a LITE VERSION of that."* And Aevi, revising her own spec: *"`synthSheet` builds a FOE from a threat
 *  band. That is an opponent, and a summoned thing is not always an opponent — `raised_hand` sets a CREW
 *  THAT HAULS."*
 *
 *  ⚠️ SO IT IS `sheetFor` WITH THE LEVEL COMING FROM SOMEWHERE ELSE. Erik's rule: base it off the caster.
 *  ⛔ THE LITE PART, EXPLICITLY: no `craftsOf`, no `growthFor`, no `kitFor`, no `isPermanent`. A summoned
 *  thing has no growth arc, no inventory and no reputation — it arrives, it does a thing, it comes apart.
 *
 *  ⛔ AND THE GAP IS NOT FIXED — ERIK'S RULING. Aevi asked whether `driven_shade` rising −1 → 0 → +1 with
 *  rank was too much for a thing a player made. He said fine, *"but i would also tie it to how well you
 *  succeeded at the skill and if you crit."*
 *  ⚠️ THAT IS THE BETTER DESIGN AND IT CHANGES WHAT THE FIELD MEANS. An authored `tierGap` was a promise
 *  about the craft; now it is a FLOOR the roll can beat. A shade raised on a bare success is the shade the
 *  craft promises; one raised on a crit is worse than its maker — and that is a thing that HAPPENED at the
 *  table rather than a number sitting in a file. */
export function summonGap(ability, { rank = 1, degree = "success", cfg = {} } = {}) {
  const authored = ability?.summon?.tierGap;   // §182: tierGap lives under summon; the top-level fallback read nothing
  // a per-rank ladder is authored as an array or an object keyed by rank; a bare number is flat
  let base = 0;
  if (Array.isArray(authored)) base = num(authored[Math.max(0, num(rank, 1) - 1)], num(authored[authored.length - 1], 0));
  else if (authored && typeof authored === "object") base = num(authored[String(num(rank, 1))], 0);
  else base = num(authored, 0);
  // ⚠️ THE ROLL MOVES IT, AND ONLY UPWARD FROM A CLEAN SUCCESS. A partial gives you less than the craft
  // promises; a crit gives you more. ⛔ FAILURE IS NOT MODELLED HERE — a failed summon summons nothing, and
  // returning a weak sheet for it would be the engine inventing a consolation prize.
  const byDegree = { crit_success: num(cfg.critGap, 1), success: 0, partial: num(cfg.partialGap, -1) };
  const shift = num(byDegree[String(degree)], 0);
  return { gap: base + shift, base, shift, degree,
    why: shift > 0 ? "a crit — it comes back stronger than the craft promises"
      : shift < 0 ? "a partial — it comes back thinner than it should"
      : "as the craft promises" };
}

/** ⛔ THE SHEET ITSELF. `sheetFor` unchanged underneath — this only decides the LEVEL and then stops.
 *  ⚠️ NO CRAFTS, NO GROWTH, NO KIT, NO PERMANENCE. Aevi listed those exclusions and they are the whole
 *  difference between a summon and a companion. */
export function summonSheetFor(ability, casterLevel, { rank = 1, degree = "success", cfg = {}, entry = null } = {}) {
  const g = summonGap(ability, { rank, degree, cfg });
  const level = Math.max(1, num(casterLevel, 1) + g.gap);
  const rec = { ...(entry || {}), id: entry?.id || ability?.id, name: entry?.name || ability?.name,
    role: entry?.role || ability?.summon?.role || "" };
  // `sheetFor` reads `leansOf` off the record, so a raised hand ends up physical and a driven shade
  // physical-and-mental without this function knowing either of those words.
  // §177: `count` is a per-rank ladder on the authored blocks (1 → 3 → a crew) — read like tierGap; a flat number stays flat.
  const ca = ability?.summon?.count;
  const count = Array.isArray(ca) ? num(ca[Math.max(0, num(rank, 1) - 1)], num(ca[ca.length - 1], 1))
    : ca && typeof ca === "object" ? num(ca[String(num(rank, 1))], 1) : num(ca, 1);
  const sheet = sheetFor(rec, { cfg, levelOverride: level });
  // ═════ §48.5 · A RAISED BODY IS UNDEAD TO THE ARITHMETIC, AND IT WAS NOT ═════
  // ⛔ MEASURED 2026-10-04: `affinityOf` reads `sheet.affinity[type]`, and THE WORD `affinity` APPEARED IN
  // THIS FILE ZERO TIMES. So every crew a player raised through `set_hand` or `given_errand` was minted ALIVE
  // to the damage path — a mending mended it, Wither did not rot it, cold bit it. ⚠️ THE READER WAS LIVE AND
  // THE WRITER WROTE NOTHING, which is the four-doors failure in the one subsystem whose whole point is an
  // inverted body. Typed healing (CCODE-316) has inverted a mending on a `vitality: vulnerable` sheet since
  // August and had nothing to invert it ON.
  //
  // ⛑ THREE WAYS IT CAN BE TOLD, in order, and NONE of them is a hardcoded ability id — a list of two craft
  // names here would be an instance pin that goes stale the first time Aevi authors a third raising:
  //   1. the entry IS an authored undead creature (`class: narrowed_dead`) — 4 of those exist today;
  //   2. the craft DECLARES it (`summon.raises`/`summon.undead`) — ⚠️ 0 crafts declare it today, and the two
  //      that raise bodies are `set_hand` and `given_errand`. One authored word each closes that, and it is
  //      Aevi's word, not mine. Reported, not invented.
  //   3. the craft AUTHORS the affinity outright (`summon.affinity`) — which wins over any derivation.
  const declaresRaise = ability?.summon?.raises === true || ability?.summon?.undead === true;
  const entryIsUndead = String(entry?.class || "") === "narrowed_dead";
  const authoredAff = ability?.summon?.affinity && typeof ability.summon.affinity === "object" ? ability.summon.affinity : null;
  let affinity = sheet.affinity || entry?.affinity || null;
  let undeadWhy = null;
  if (entryIsUndead) {
    const u = undeadAffinity({ ...(entry || {}), affinity: affinity || entry?.affinity }, { cfg });
    affinity = u.affinity; undeadWhy = u.why;
  } else if (declaresRaise) {
    // ⛑ FRESHLY RAISED IS `set`: the shell is intact, so `decay: vulnerable` — rotting it destroys what is in
    // it. A crew raised this morning is the most rottable undead in the world and that is not a special case.
    const floor = freshRaisedAffinity({ kind: ability?.summon?.undeathKind || "mindless" });
    affinity = { ...floor, ...(affinity || {}) };
    undeadWhy = "freshly raised — the shell is intact, so a mending burns it and Wither destroys it";
  }
  if (authoredAff) affinity = { ...(affinity || {}), ...authoredAff };
  return {
    ...sheet, level, summonedBy: ability?.id || null, gap: g,
    count: Math.max(1, count),
    duration: ability?.summon?.duration ?? null,
    contributions: ability?.summon?.contributions || null,
    ...(affinity && Object.keys(affinity).length ? { affinity } : {}),
    ...(undeadWhy ? { undead: true, undeadWhy } : {}),
  };
}

/** ⛔ THE FIRST LIVE CALLER THIS MODULE HAS EVER HAD, and it is deliberately one that READS.
 *
 * ⚠️ AEVI PROPOSED MINTING A SHEET AND NOT WIRING IT TO COMBAT. That builds a writer with no reader on
 * purpose — the shape that hid `folkAccessible`, `backlashRung`, `holdings`, `sectFlavour`,
 * `local_layouts` and this very module for weeks. ⛔ A SHEET NOBODY READS IS NOT SAFE, IT IS INVISIBLE.
 *
 * ✅ SO THE FIRST CALLER IS THE NARRATOR. If a sheet is wrong here, the GM says something odd about a
 * person and NOTHING RESOLVES DIFFERENTLY — no damage, no roll, no state. That is what makes it the
 * cheapest possible place to be wrong in public, and 395 lines that have never run need exactly that
 * before anything mechanical depends on them.
 *
 * ⚠️ AUTHORED FIRST, DERIVED OTHERWISE, and the line says which — a narrator told a derived guess and an
 * authored fact in the same voice would treat them the same.
 */
export function sheetsForGM(people = [], { catalog = {}, day = null, cfg = {}, roleAttributes = null, maxCrafts = 4, withYou = null, tierBands = null } = {}) {
  const lines = [];
  for (const entry of people) {
    if (!entry?.id && !entry?.name) continue;
    const sheet = sheetFor(entry, { day, cfg, roleAttributes });
    const { skills } = battleSkillsFor(entry, { catalog, day, cfg });
    // ⚠️ ONE ROW PER CRAFT, NOT PER FUNCTION. `battleSkillsFor` emits an entry per function, so Pell's
    // 17 crafts arrive as 32 rows — useful to a resolver, unreadable in a prompt.
    const byCraft = new Map();
    for (const sk of skills) {
      if (sk.id === "_strike") continue;
      if (!byCraft.has(sk.id)) byCraft.set(sk.id, { name: sk.name, fns: [] });
      byCraft.get(sk.id).fns.push(sk.function);
    }
    const beside = !!withYou?.has?.(entry.id), shown = beside ? Math.max(maxCrafts, 10) : maxCrafts;   // CCODE-1151: somebody who travels with them is asked what they can do
    const crafts = [...byCraft.values()].slice(0, shown)
      .map(c => `${c.name} (${c.fns.slice(0, 3).join("/")})`);
    const more = byCraft.size - crafts.length;
    // ⚠️ THE LINE SAYS WHICH. A tier-only person (the 70 on the legends roster) gets their level from an AUTHORED
    // tier floor, not from what the player has seen — telling the narrator otherwise would understate a legend.
    const how = sheet.authored ? "authored" : (entry?.tier && entry?.level == null ? "by their standing in the world" : "as the story has shown them");
    const lean = sheet.leans?.length ? `, ${sheet.leans.slice(0, 2).join(" then ")}` : "";
    lines.push(`- ${sheet.name} — level ${sheet.level} (${how})${lean}`);
    if (crafts.length) lines.push(`    knows: ${crafts.join(" · ")}${more > 0 ? ` and ${more} more` : ""}`);
    // ⛔ CCODE-1151: and the rest of what they were trained in, by its real names. Cevaine was asked for a healing craft, and the storyteller was shown nine made-up ones and none of her people's
    const trained = peoplesCrafts(entry, { catalog, day, cfg, tierBands, most: beside ? 12 : 4 });
    if (trained.length) lines.push(`    and can be shown using, from their people's training: ${trained.map(ab => `${ab.name} (${(ab.functions || []).slice(0, 3).join("/")})`).join(" · ")}`);
    // ⛔ SPEC_progressive_sheets §1/§4 — `growthFor` had no caller in play; this is it, and it READS. What the
    // story has shown that the catalogue cannot express reaches the narrator as a fact about the RECORD,
    // which is the mechanical answer to “ironsense gets overdone”: the model stops reaching for one word
    // because the block says the word is all the record holds. Nothing resolves differently.
    const g = growthFor(entry, catalog, { day, cfg });
    if (g.wantsAuthoring.length) lines.push(`    seen doing, not yet a craft anyone can resolve: ${g.wantsAuthoring.slice(0, 3).join(" · ")}`);
    if (g.thin) lines.push(`    (the record is thin — one thing to reach for — not the person)`);
    // ⛔ WHAT THEY BRING, AND WHAT THEY CANNOT. `canStrike: false` is an authored fact about a body and
    // the only thing that suppresses the HARM default — a narrator that does not know it will have a
    // scholar swinging.
    // ⚠️ `_canStrikeWhy` IS AN AUTHOR'S NOTE, NOT NARRATOR VOICE — it is working-paper prose full of
    // markers and belongs to Aevi, not to a prompt. `physicality` is the sentence a narrator can use.
    if (entry.canStrike === false) lines.push(`    cannot strike${entry.physicality ? ` — ${String(entry.physicality).split(/(?<=[.!?])s/)[0]}` : " — an authored fact about this person, not a rule about their kind"}`);
  }
  return lines.join("\n");
}

/** ⛔ CCODE-1128: THE RANK A PERSON REACHES INTO DEATH WITH, as the death panel has always asked it (a fifth of their derived level, at least 1). One function,
 *  so the panel, the fallen record and the storyteller ask the same question. Pure. */
export const deathRankFor = (day, cfg = {}) => (n) => { try { return Math.max(1, Math.round((derivedLevel(n, { day, cfg }) || 1) / 5)); } catch { return 1; } };
