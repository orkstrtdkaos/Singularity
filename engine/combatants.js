// engine/combatants.js — CCODE-247. WHO IS IN A CONTEST, AND WHAT THEY BRING TO IT.
//
// ⛔ ERIK, CORRECTING MY FIRST VERSION: "the answer to should they be allowed to fight in battles is YES —
// as they are able. Obviously some of them are more geared toward that than others… however, they support,
// heal, distract, etc. — so they literally are part of the fights anyway."
//
// ⚠️ MY FIRST VERSION ASKED A YES/NO QUESTION AND THAT WAS THE ERROR. I measured that six of nine
// companions say "cannot fight" and concluded they were bystanders. They are not bystanders — they are
// PARTICIPANTS WHO DO NOT SWING. Sprig heals, Hush conceals, Ember distracts, Aevi analyses. The tags were
// on the records the whole time and I read them as flavour.
//
// ⛔ SO THE QUESTION IS NOT WHETHER AN ENTITY FIGHTS. IT IS WHAT IT CONTRIBUTES.
// Measured across the nine: 30 assist tags, mapping onto the eight function families — and NOT ONE OF THEM
// MAPS TO `HARM`. That is the whole finding. Everyone is in the fight; almost nobody is in it by hitting.
//
// ⚠️ AND THEY ARE ENTITIES, SOMETIMES PEOPLE — Erik's correction, kept in the vocabulary here. A swarm of
// nanite-motes is not a person and the code should not call it one.
//
// ⛔ THE POPULATION ERIK ACTUALLY MEANT: recruited NPCs. "the main population I was talking about were my
// NPCs that JOIN my party — THEY need to be able to fight with me… that's what makes the more difficult
// things in the game much easier or even possible." That roster already exists — `engine/company.js`,
// COMPANY_ROLES including `ally` — and my first version never read it. It does now.

// R36 FOR A HUMAN: a party member's CRAFTS say what they bring to a contest. `familiesOfAbility` is the same
// reader the ability system uses, so a warder reads as PROTECT here for exactly the reason it does everywhere else.
import { familiesOfAbility } from "./functions.js";
// ⛔ CCODE-420: someone OUT ON A JOB is not at the fight — asked of the leaf module, so the fight never imports the dice
import { awayOnJob } from "./jobstate.js";

const num = (v, d = 0) => (v == null || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));

/** ⛔ WHAT AN ENTITY BRINGS TO A CONTEST, from the tags its record already carries.
 *
 *  ⚠️ THE MAP IS CONTENT-SHAPED AND INJECTABLE. These defaults are a floor, not a ruling — the moment
 *  `assistTagFamilies` is authored it wins. Thirty tags is an authoring vocabulary, not an engine one, and
 *  hardcoding it here would make every future tag an engine change.
 *
 *  ⛔ `HARM` IS ABSENT FROM EVERY DEFAULT ON PURPOSE, because it is absent from all thirty authored tags.
 *  An entity that swings says so with a role or a tag that means it; nothing infers a weapon. */
/** ⛔ OCCUPATIONS THAT ARE ALREADY A DECLARATION OF VIOLENCE. ⚠️ Injectable, and deliberately short: this
 *  is not "jobs that sound tough", it is jobs whose WHOLE FUNCTION is standing between something and
 *  someone. A blacksmith is strong and is not on this list. */
export const DEFAULT_FIGHTING_ROLES = ["warden", "guard", "soldier", "reaver", "hunter", "sentinel",
  "marshal", "champion", "duelist", "blade"];

/** ⛔ SNG-583 (Aevi's queue §3: "INFLUENCE is only intimidate·distract·talk where KNOW has 13, so it is
 *  under-reachable even when tags exist") — AND THE MEASUREMENT FOUND THE BIGGER HALF OF IT.
 *
 *  ⚑ THE AUTHORED VOCABULARY IS 46 TAGS AND THIS MAP REACHED 30. Sixteen tags — 60 occurrences across the
 *  content pack — translated to NO family whatsoever: `bargain`, `travel`, `reveal`, `read-people`,
 *  `read-a-fight`, `make`, `hold`, `lead`, `bind`, `misdirect`, `move`. Authored, loaded, and read by
 *  nobody: the four-doors defect, in the vocabulary itself rather than in a wire.
 *
 *  ⛑ TWELVE MAP PLAINLY AND ARE MAPPED HERE. `bargain` and `lead` and `read-people` and `misdirect` are
 *  INFLUENCE by the plain meaning of the family's name — no judgement call is being smuggled in.
 *
 *  ⚠️ AND THREE ARE NOT MINE TO DECIDE: `empower`, `summon`, `teach`. None of the six families is their
 *  obvious home, and a guess here would make the tag mean whatever the first reader assumed. ⬜ Aevi's, and
 *  §234 names them rather than letting them stay silently inert.
 *
 *  ⛑ `strike` and `break` are deliberately absent: HARM is the DEFAULT for anyone with hands (Erik, twice),
 *  so a tag for it would add nothing anyone lacks.
 *
 *  ⛔ HONEST ABOUT THE SIZE OF THE WIN: 13 tagged records gain a family they did not have. INFLUENCE's
 *  headcount does not move at all — `talk` appears 38 times and was already carrying it. The value here is
 *  that twelve authored tags stop being decoration, not that the matrix suddenly reads differently. */
export const DEFAULT_TAG_FAMILIES = {
  RESTORE: ["mend", "heal", "tend", "comfort", "warm", "grow"],
  PROTECT: ["guard", "watch", "conceal", "dark", "green", "hold", "bind"],
  KNOW: ["analyze", "study", "investigate", "scout", "track", "sense-danger", "deathsense",
    "sense-precursor", "precursor-lore", "precursor", "recall", "learn", "light", "reveal", "read-a-fight"],
  INFLUENCE: ["intimidate", "distract", "talk", "bargain", "read-people", "lead", "misdirect"],
  SHAPE: ["craft", "make"],
  MOVE: ["navigate-wilds", "carry", "travel", "move"],
};

/** ⛔ THE TAGS HARM ALREADY COVERS, named so §234 can tell "inert" from "redundant by design". */
export const HARM_BY_DEFAULT_TAGS = ["strike", "break"];

/** ⬜ AUTHORED, AND WAITING ON A RULING RATHER THAN ON CODE. None of the six families is the obvious home
 *  for these, and guessing would make the tag mean whatever the first reader assumed.
 *
 *  ⚠️ THE LIST IS HERE, BESIDE THE VOCABULARY IT BELONGS TO, so §234 can tell a tag nobody has ruled on
 *  from a tag somebody forgot. ⛑ It is a CEILING: it may shrink when Aevi maps one, and a new inert tag
 *  fails the gate instead of joining the list quietly. A "pending" list that grows is a silence with
 *  paperwork. */
export const PENDING_FAMILY_TAGS = ["empower", "summon", "teach"];

/** ⛔ SNG-541c (Aevi, on Erik: "Mara Wells is a town leader, so I'm certain she has the ability to treat with
 *  others") — THE EVIDENCE WAS SITTING RIGHT THERE AND NOTHING TRANSLATED IT.
 *
 *  ⚑ MEASURED ACROSS EVERY SAVE: 128 registry people, and ZERO of them carry `assistTags` — only the nine
 *  authored companions do. So `contributionsOf` answered HARM for all 128, and Mara Wells, "Millbrook civic
 *  manager", "calm authority", "information economy — shares just enough to create interest", read as a person
 *  whose contribution is violence. ⚠️ 87 of the 128 carry `skillsObserved` — 368 entries of the GM's own prose
 *  about what it watched them DO — and no reader turned any of it into a family.
 *
 *  ⛑ SO THE PROSE IS READ. `role`, `description` and `skillsObserved` are matched against a stem vocabulary,
 *  and it is ADDITIVE ONLY: a family can be found this way, never taken away. (Erik, on a neighbouring ruling:
 *  "let's not put rules in place that stop good play.")
 *
 *  ⚠️ AND THE VOCABULARY IS TUNED AGAINST THE CORPUS, NOT GUESSED. My first draft put KNOW on 73 of 128
 *  because "read", "watch", "notice" and "sense" are everywhere in prose — a family that matches everyone ranks
 *  nobody. Tightened to specific stems it sits at 30, most people carry one or two families, and 25 still derive
 *  NOTHING, which is the honest answer for a person the GM has told us nothing about.
 *
 *  ⛔ IT IS A DEFAULT, NOT A RULING: pass `familySignals` from content to replace it entirely, the same way
 *  `tagFamilies` already overrides the tag map. The stems are a starting corpus and they are Aevi's to own. */
export const DEFAULT_FAMILY_SIGNALS = {
  INFLUENCE: ["committee", "council", "civic", "politic", "negotiat", "broker", "terms", "accord", "diplomat",
    "persuad", "speech", "speak", "authority", "leader", "elder", "steward", "envoy", "delegate", "mediat",
    // ⚠️ "charm" IS GONE: it matched Pell on "reacts to competence over CHARM" — a sentence saying charm does
    // NOT work on her. A stem that reads a negation as evidence is worse than a stem that finds nothing.
    "bargain", "command", "rally", "vouch", "intimidat", "keeper of difficult", "manager"],
  KNOW: ["analy", "study", "investigat", "scout", "track", "lore", "recall", "scholar", "archiv",
    "records", "accountant", "pattern recognition", "synthes", "reads the", "reading a", "deathsense"],
  // ⚠️ THE COMPOUNDS ARE LISTED BECAUSE THE BOUNDARY RULE CORRECTLY MISSES THEM: "smith" does not start a
  // word inside "blacksmith". The rule is right and the vocabulary owes it the forms people actually write.
  SHAPE: ["smith", "blacksmith", "goldsmith", "forge", "craft", "build", "make", "repair", "engineer",
    "mason", "carpent", "weav", "filtration", "construct", "fabricat", "shape", "wright", "shipwright"],
  RESTORE: ["heal", "mend", "tend", "physician", "medic", "comfort", "nurse", "restor", "cure"],
  PROTECT: ["guard", "warden", "shield", "protect", "sentry", "watchman", "defend", "escort"],
  MOVE: ["messenger", "runner", "courier", "carry", "haul", "travel", "navigat", "guide", "relay", "ferry", "ride"],
  SUSTAIN: ["supply", "supplies", "logistic", "provision", "quartermaster", "store", "stock", "victual",
    "farm", "mill", "granary", "feed", "water", "sustain", "upkeep", "ditch", "irrigat"],
  HARM: ["fight", "strike", "duel", "soldier", "warrior", "blade", "spear", "sword", "hunt", "kill", "war"],
};

/** ⛑ THE FAMILIES THE GM'S OWN PROSE ARGUES FOR. Pure, additive, and EMPTY IS A REAL ANSWER — a person nobody
 *  has watched do anything is not a person who is good at nothing, they are a person we have not seen yet. */
/** ⛔ A STEM MATCHES AT A WORD BOUNDARY, NEVER ANYWHERE INSIDE A WORD. Found by tracing why Calvar read as a
 *  diplomat: the stem "mediat" matched inside "moving IMMEDIATEly to planning".
 *
 *  ⚠️ A BARE `includes` OVER PROSE WILL FIND A STEM IN THE MIDDLE OF AN UNRELATED WORD FOREVER, and the
 *  result looks like a judgement rather than an accident — which is exactly how a heuristic earns distrust it
 *  cannot shake. ⛑ Written without a single escape on purpose: this file has eaten `\b` twice in patching, and
 *  an escaped boundary that silently becomes a BACKSPACE byte is a bug that passes every check but the one
 *  that matters. Walking the indices needs no escapes and cannot be mangled. */
function hasStem(text, stem) {
  const w = String(stem || "").toLowerCase().trim();
  if (!w) return false;
  const WORDY = /[a-z0-9]/;
  for (let i = text.indexOf(w); i !== -1; i = text.indexOf(w, i + 1)) {
    if (i === 0 || !WORDY.test(text[i - 1])) return true;
  }
  return false;
}

export function familiesFromEvidence(record, { familySignals = null } = {}) {
  const map = familySignals || DEFAULT_FAMILY_SIGNALS;
  const bits = [record?.role, record?.description, ...(Array.isArray(record?.skillsObserved) ? record.skillsObserved : [])]
    .filter(Boolean).join(" ").toLowerCase();
  if (!bits) return [];
  const out = [];
  for (const [family, stems] of Object.entries(map)) {
    if ((stems || []).some(w => hasStem(bits, w))) out.push(family);
  }
  return out;
}

/** The families an entity can act in. ⚠️ EMPTY IS A REAL ANSWER — an entity with no tags contributes
 *  nothing mechanical yet, which is a prompt to author rather than a reason to exclude it.
 *
 *  ⛔ `evidence: true` ALSO READS THE PROSE (SNG-541c). ⚠️ IT IS OFF BY DEFAULT, and that default is a
 *  restraint rather than an oversight: `contingentsFromPeople` uses this to build FIGHTS, and turning it on
 *  there changes the composition of every contingent in the game — 103 of 128 people stop being anonymous
 *  bodies and become named contributors. That was a balance change to combat, so it waited on a ruling.
 *
 *  ✅ AND THE RULING CAME (Erik, 2026-09-14): "contingents from people seems to be headed the right
 *  direction… these aren't just bodies that can hit something — they have skills and abilities they can
 *  bring to bear." ⛑ BOTH FIGHT CALLERS NOW PASS IT — `caravan.js` for an escort and `holdings.js` for a
 *  watch — and each quotes him at the call site. The default stays off because a DEFAULT is the right place
 *  for a restraint: a new caller should have to decide, not inherit. */
/** ⛔ CCODE-265 — DOES THE WORLD SATISFY A NAMED EXCEPTION? Returns the override that lifts a flat
 *  `canStrike: false`, or null.
 *
 *  ⚠️ `when` GRAMMAR IS DELIBERATELY TINY: `item@stage`. One shape, checkable, and it names a thing the
 *  player had to BUILD. Widening it later is a decision; guessing at it now would make the field mean
 *  whatever the first caller wanted.
 *
 *  ⛔ AND IT FAILS CLOSED. `stageOf` is injected — this module knows nothing about item evolution and must
 *  not learn — so a caller that cannot answer the question gets `null` and the companion stays non-striking.
 *  Aevi's spec asks that an override naming a condition the world cannot satisfy "fails loudly"; the loud
 *  half is a gate over the corpus, because failing loudly IN PLAY would mean throwing during a fight.
 */
export function liftedBy(record, { stageOf = null } = {}) {
  const list = record?.canStrikeOverrides;
  if (!Array.isArray(list) || !list.length || typeof stageOf !== "function") return null;
  for (const ov of list) {
    const m = /^([a-z0-9_\-]+)@(\d+)$/i.exec(String(ov?.when || "").trim());
    if (!m) continue;                       // an unparseable condition lifts nothing
    let at = null;
    try { at = stageOf(m[1]); } catch { at = null; }
    if (Number.isFinite(Number(at)) && Number(at) >= Number(m[2])) return { ...ov, item: m[1], stage: Number(m[2]), at: Number(at) };
  }
  return null;
}

export function contributionsOf(record, { tagFamilies = null, fightingRoles = null, stageOf = null, evidence = false, familySignals = null } = {}) {
  const map = tagFamilies || DEFAULT_TAG_FAMILIES;
  const tags = new Set((record?.assistTags || []).map(t => String(t).toLowerCase()));
  const out = [];
  for (const [family, list] of Object.entries(map)) {
    if ((list || []).some(t => tags.has(String(t).toLowerCase()))) out.push(family);
  }
  // ⛑ AND THE PROSE, WHERE THE CALLER ASKS FOR IT. Additive: a family the tags already found is not added
  // twice, and nothing the tags found is ever removed.
  if (evidence) for (const f of familiesFromEvidence(record, { familySignals })) if (!out.includes(f)) out.push(f);
  // ⛔ WHO BRINGS HARM — AND ERIK CORRECTED ME TWICE HERE, IN THE SAME DIRECTION BOTH TIMES.
  //
  // First I asked whether a companion could fight at all. Then I gated HARM behind a FIGHTING OCCUPATION,
  // and he answered: "um... Pell fights too... she uses a spear, hammer, shortsword, brigandine." A
  // blacksmith with a spear is a person with a spear.
  //
  // ⛔ AND THE ENGINE ALREADY AGREED WITH HIM. `playerBattleSkills` gives every character `_strike` — "A
  // plain strike" — with no craft, no role and no weapon required. ANYONE WITH HANDS CAN SWING. I had
  // built a permission system for something the game has never asked permission for.
  //
  // ⚠️ SO HARM IS THE DEFAULT AND THE EXCEPTIONS ARE AUTHORED. "As they are able" cuts this way: Pell is
  // able, Veth is able, Siol is able. A swarm of nanite-motes is not, and a carrion bird is not, and those
  // are facts about a BODY rather than about a job.
  // ⛔ CCODE-265 / AEVI's SPEC_roster_defaults_are_not_ceilings — `canStrike: false` IS A STARTING STATE,
  // NOT A CEILING. Erik: "Cellaceron has created a Waystaff that Aevi can merge into and use to express her
  // will (strike with power) — that seems not only legit but exactly the type of creative adaptation that we
  // should empower and encourage."
  // ⚠️ AEVI CANNOT FIGHT AS A SWARM AND THAT SHOULD STAY TRUE. It is a statement about a cloud of motes with
  // nothing to swing — not a rule that no arrangement of the world could ever let her express force.
  // ⛔ THE EXCEPTION MUST BE EARNED AND NAMED, NEVER A FLAG ANYONE CAN SET. `canStrikeOverrides[].when` names
  // a condition the WORLD has to satisfy — today `item@stage`, which is gated behind a bond band and a
  // co-use count that took months of play. An override whose condition cannot be checked is REFUSED, not
  // assumed true: a permission that fails open is not a permission.
  const flatCannot = record?.canStrike === false || record?.incorporeal === true || record?.noStrike === true;
  const lifted = flatCannot ? liftedBy(record, { stageOf }) : null;
  const cannot = flatCannot && !lifted;
  if (!cannot && !out.includes("HARM")) out.push("HARM");

  // ⚠️ A WEAPON, A FIGHTING ROLE OR THE `ally` ROLE DO NOT GRANT HARM — everyone already has it. They
  // mark someone as GOOD at it, which is a different question and belongs to the sheet, not the roster.
  const roleText = [record?.role, ...(record?.roles || []), ...(record?.titles || [])]
    .filter(Boolean).map(r => String(r).toLowerCase()).join(" · ");
  // ⚠️ WORD BOUNDARIES, NOT SUBSTRINGS. MARROW — "an Ashwarden-touched carrion bird" — came out a
  // fighter on an earlier version because "Ashwarden" CONTAINS "warden": a tradition name matching an
  // occupation. A regex over prose finds words, not facts, and I did it an hour after gating against it.
  const martial = (fightingRoles || DEFAULT_FIGHTING_ROLES).some(w =>
    new RegExp("\\b" + w + "\\b").test(roleText))
    // ⛔ CCODE-259 — `roles: ["ally"]` WAS HERE AND IT MADE THE WHOLE FLAG MEANINGLESS. That value is what
    // the COMPANY roster writes when someone joins you; every single company member carries it. So this line
    // marked everyone martial, including Calvar — a past-sixty filtration engineer with a drafting-pen
    // callus, in Erik's own save. ⚠️ "ALLY" IS A RELATIONSHIP, NOT A ROLE IN A FIGHT, and conflating them
    // undid the exact distinction this module exists to draw. Erik: "some of them are more geared toward
    // that than others and for some it would be that they just aren't geared that way."
    || (record?.inventory || []).some(i => String(i?.kind || "").toLowerCase() === "weapon")
    || record?.combatant === true;
  if (martial && !out.includes("MARTIAL")) out.push("MARTIAL");
  return out;
}

/** ⚠️ PARTICIPATION IS NOT A BOOLEAN AND THIS IS THE FUNCTION THAT SAYS SO. An entity ACTS if it brings
 *  anything at all — healing is acting, distracting is acting. The old `canAct` asked whether it could
 *  swing, which excluded six of nine from a fight they were already in. */
export function canAct(record, opts = {}) {
  return contributionsOf(record, opts).length > 0;
}

/** ⛔ AND WHAT HAPPENS WHEN ONE IS TAKEN OUT — Erik: "for each we would need to determine what happens
 *  when they're taken out, like anything else."
 *
 *  ⚠️ THE ENGINE OWNS THE STATE; THE CONSEQUENCE IS AUTHORED. `downedEffect` on the record says what their
 *  absence costs — a lost bond grant, a lost contribution, a scene beat. Absent, they simply stop
 *  contributing, which is the honest floor: something is lost and nothing is invented. */
export function downEntity(entity, { why = null, day = null } = {}) {
  if (!entity) return null;
  entity.downed = { why: why || "taken out", day };
  return entity;
}

export function isDowned(entity) { return !!entity?.downed; }

/** What the side still brings once the casualties are counted. ⚠️ A DOWNED HEALER IS A LOST CAPABILITY,
 *  and the point of naming it is that the player can SEE what went out of the fight with them. */
export function standingContributions(allies = [], opts = {}) {
  const lost = [], live = new Set();
  for (const a of allies) {
    const c = contributionsOf(a.record || a, opts);
    if (isDowned(a)) lost.push({ id: a.id, name: a.name, contributions: c });
    else for (const f of c) live.add(f);
  }
  return { families: [...live], lost };
}

/** A sheet good enough to be HIT. ⚠️ Deliberately minimal — a target needs attributes to resist with, a
 *  health pool, and nothing else. A full combat sheet is what `combatant: true` would need and this is not
 *  that: giving a non-combatant a fighter's statline would be inventing the thing the content refuses. */
export function presenceSheet(record, { level = 1, sb = null } = {}) {
  const a = record?.attributes || {};
  const base = Math.max(1, num(level, 1));
  const fill = (k, d) => Math.max(1, num(a[k], d));
  return {
    id: record?.id || null,
    name: record?.name || record?.id || "a companion",
    level: base,
    // a bystander resists with what they have; absent, a modest floor that scales with the character they
    // travel with, because a companion of a level-9 character is not a level-1 bystander
    attributes: {
      physical: fill("physical", Math.max(1, Math.round(base / 2))),
      mental: fill("mental", Math.max(1, Math.round(base / 2))),
      social: fill("social", Math.max(1, Math.round(base / 2))),
      practical: fill("practical", Math.max(1, Math.round(base / 2))),
    },
    subAttributes: record?.subAttributes || {},
    health: num(record?.health, base * 2),
    maxHealth: num(record?.maxHealth, base * 2),
    conditions: record?.conditions || [],
    skills: [],
  };
}

/** ⛔ EVERYONE ON THE PLAYER'S SIDE OF A CONTEST, with what each may do.
 *
 *  ⚠️ THE PLAYER IS ALWAYS FIRST AND ALWAYS PARTICIPATES. Everyone else is present by default and
 *  participates only where the content says so. */
/** ⛔ CCODE-272 / ERIK — SOME OF THEM GET OUT OF THE FIGHT ENTIRELY.
 *
 *  *"we need to make a way to allow for certain entities/party members to avoid a combat altogether. Marrow
 *  might take flight and stay above the fray for example, or Calvar might dive for cover and hide."*
 *
 *  ⚠️ THIS IS NOT `canStrike: false` AND IT IS NOT `downed`. A companion who cannot swing is still
 *  STANDING THERE being swung at — that is the whole reason interception exists. Withdrawing is the third
 *  thing: present in the scene, out of the exchange, and NOT A TARGET.
 *
 *  ⛔ AND IT IS CHARACTERISTIC, NOT GENERIC. Erik named the manner for each of them and the manner is the
 *  point: Marrow goes UP, Calvar goes DOWN. A shared "hides" would flatten two different creatures into one
 *  behaviour and lose the only interesting part, so `withdraws` authors HOW.
 *
 *  ⚠️ CAPABILITY, NOT AUTOMATIC. An entity that always withdrew would never be at risk and never need
 *  protecting; one that cannot is a hostage. `auto: true` is for something with no choice about it — a thing
 *  that bolts — and absent means it is a decision taken in the round (`record.withdrawn`). */
export function withdrawalOf(record) {
  const w = record?.withdraws;
  if (!w) return null;
  if (typeof w === "string") return { manner: w, auto: false };
  return { manner: w.manner || "gets clear", auto: w.auto === true, ...(w.why ? { why: w.why } : {}) };
}

/** ⚑ R36 FOR A HUMAN: what a character's KIT does is what they bring. Their crafts' families ARE their contribution
 *  families — a person who carries three warding crafts is a warder, and nothing had to be tagged to say so. Pure; an
 *  absent catalog or an empty kit returns nothing, and the caller falls back to HARM. */
export function familiesOfKit(record, catalog = null, fnIndex = null) {
  if (!catalog) return [];
  const out = new Set();
  for (const a of (record?.abilities || [])) {
    const def = catalog[a?.abilityId || a];
    if (!def) continue;
    for (const f of (familiesOfAbility(def, fnIndex) || [])) if (f) out.add(f);
  }
  return [...out];
}

export function alliesOf(character, { companions = {}, npcs = {}, tagFamilies = null, company = null, stageOf = null, catalog = null, fnIndex = null, party = null } = {}) {
  // ⚠️ CCODE-265: `stageOf` rides through to `contributionsOf` or the override is reader-only — the exact
  // defect the override exists to fix, reproduced one level up.
  //
  // ⛔ CCODE-402 — AND `evidence` RIDES THROUGH TOO, WHICH IS THE SAME DEFECT A THIRD TIME. SNG-541c built the prose reader, ruled it
  // (Erik 2026-09-14: "these aren't just bodies that can hit something — they have skills and abilities they can bring to bear") and
  // wired it into the two fight callers by hand. This door — the party, the roster, the champions panel and the skill-battle seat —
  // never passed it, so THE SAME PERSON ANSWERED DIFFERENTLY DEPENDING ON WHICH SCREEN ASKED: Pell Ran Marsh brings SUSTAIN to a
  // caravan escort and did not bring it to the party she is standing in.
  //
  // ⚑ MEASURED across the 21 allies on the 16 saves: none of them was HARM-only (the authored companions carry real `assistTags`), and
  // TWO gain one family each — Pell + SUSTAIN, Veth (Stillwater) Ondra + SHAPE. Small, and additive by construction: the prose reader
  // can only find a family, never take one away. ⚠️ THE DOCUMENTED RESTRAINT IS THAT A NEW CALLER MUST DECIDE RATHER THAN INHERIT, so
  // this is decided here and named here: a person's families are a fact about the person, not about the screen.
  const opts = { tagFamilies, stageOf, evidence: true };
  // ⛔ CCODE-555 — THE PERSON'S OWN RECORD, WHEREVER IT LIVES. This read only the `npcs` map the caller injected, and
  // of the four callers TWO passed `{ ...CONTENT.npcs, ...character.npcRegistry }` while two passed `CONTENT.npcs`
  // alone. ⚠️ Almost everybody you meet in play lives ONLY in the character's registry — measured on Loki, 3 of his
  // 4 travelling companions have no CONTENT record — so for those two callers they arrived as the bare company entry:
  // `name` fell through to the raw id, `championsNow` built a champion sheet with no attributes or crafts, and the
  // folded-line narration read "HARM" for people whose crafts say otherwise.
  // ⛑ One rule, in the one place that has `character` — and IT IS A MERGE PER PERSON, not per map. ⚠️ I tried both
  // whole-map orders first and MEASURED what each cost. Registry-over-content dropped Pell from six contribution
  // families to two and Veth-Ondra from six to four, because a registry record for a person who is ALSO authored is a
  // thinner copy — met, bonded, hurt — and replacing the whole record throws the authored `assistTags` away.
  // Content-over-registry made this function disagree with the party tab, which merges the other way.
  // ⛔ THE PARTY TAB HAS BEEN PAYING THAT COST ALL ALONG: it injects `{ ...CONTENT.npcs, ...registry }`, so Pell has
  // been reading as HARM+SHAPE on the party screen while the champions panel read all six of her families.
  // ⛑ A person is the authored record WITH what play has written onto it. Per id, authored first, played over it.
  const people = (() => {
    const reg = character?.npcRegistry || {};
    const out = { ...(npcs || {}) };
    for (const id of Object.keys(reg)) out[id] = out[id] ? { ...out[id], ...reg[id] } : reg[id];
    return out;
  })();
  // ⛑ …AND THE FAMILIES ARE THE UNION OVER BOTH RECORDS. The rule twenty lines up is that the prose reader may only
  // FIND a family, never take one away — and a merged record CAN take one away, because a `description` or `role`
  // written in play replaces the authored one a family was found in. Measured: that is what cost Pell SUSTAIN.
  const famUnion = (id, rec) => {
    const seen = new Set(contributionsOf(rec, opts));
    for (const src of [npcs?.[id], character?.npcRegistry?.[id]]) {
      if (!src || src === rec) continue;
      for (const f of contributionsOf(src, opts)) seen.add(f);
    }
    return [...seen];
  };
  const out = [{
    id: character?.id || "player", name: character?.name || "you", kind: "player",
    // ⛔ CCODE-259 — THE PLAYER IS A COMBATANT BY DEFINITION AND THIS LINE SAID OTHERWISE. It listed only
    // HARM, so a roster print of Erik's own party put SILAS in the "cannot swing" column — a level-30
    // character whose two best crafts are lethal braids he minted himself.
    // ⚠️ ERIK, ON EXACTLY THIS: "just because silas isn't physical doesn't mean he doesn't fight... he's
    // lethal." MARTIAL here has never meant "has a high physical" — it means this one fights on purpose,
    // and the person the whole contest is built around always does.
    // ⛔ CCODE-261 — `isPlayer` IS A FLAG, NOT AN ID COMPARISON, and that distinction is the whole bug.
    // Downstream code asked `target.id !== "player"`. Every gate I wrote used `id: "player"` so it passed;
    // a REAL character carries `id: "char-mrhs8286"`, so on Erik's actual save every one of those checks
    // missed the player and treated Silas as an ordinary ally — his own blows routed to him as if he were
    // someone else, and "it is going for SILAS" printed beside "not you".
    // ⚠️ THE FIXTURES AGREED WITH EACH OTHER AND DISAGREED WITH THE GAME. Third time today.
    isPlayer: true,
    present: true, canAct: true, contributions: ["HARM", "MARTIAL"], record: character, sheet: character,
    downed: character?.downed || null,
  }];
  const level = num(character?.level, 1);

  for (const c of (character?.companions || [])) {
    const def = companions?.[c?.id || c] || (typeof c === "object" ? c : null);
    if (!def) continue;
    // ⛔ AND A COMPANION'S RECORD IS THE AUTHORED ONE, NOT THE REGISTRY'S. I folded the registry in here too and
    // MEASURED WHAT IT COST: Pell fell from six contribution families to two and Veth-Ondra from six to four, because
    // a registry record for an authored companion is a THINNER copy — met, bonded, hurt — and spreading it over the
    // def drops the `assistTags` the def carries. ⛑ Nothing is lost by leaving it out: a companion's live state
    // rides on the character's own `companions` entry (`...c`), which is what `withdrawalOf` and `withdrawn` read.
    const rec = { ...def, ...(typeof c === "object" ? c : {}) };
    const contrib = contributionsOf(rec, opts);
    out.push({
      id: def.id, name: def.name || def.id, kind: "companion",
      // ⛔ CCODE-272: WITHDRAWN READS AS NOT PRESENT, deliberately, because `chooseTarget`,
      // `targetableAllies` and the interception chooser ALL already filter on `present` — so one field makes
      // every consumer honour it at once. A parallel `withdrawn` flag would have had to be added to each of
      // them, and the one that got missed would be the one that swung at someone in the air.
      // ⛔ CCODE-420: and so does being OUT ON A JOB — the same one field, for the same reason
      // ⛔ CCODE-555: …and so does the player TELLING THEM TO HANG BACK. `allyOrders[id].holdBack` was written by a
      // button and read by nothing, so the order never became the fact and the label never flipped.
      present: !(withdrawalOf(rec)?.auto === true) && rec.withdrawn !== true && !awayOnJob(character, def.id) && !heldBack(character, def.id),
      ...(heldBack(character, def.id) ? { heldBack: true } : {}),
      ...(awayOnJob(character, def.id) ? { awayOn: awayOnJob(character, def.id).job?.label || "a job" } : {}),
      ...(withdrawalOf(rec) ? { withdrawal: withdrawalOf(rec) } : {}),
      canAct: contrib.length > 0, contributions: contrib,
      record: rec, sheet: presenceSheet(rec, { level }), downed: rec.downed || null,
    });
  }

  // ⛔ THE RECRUITED ROSTER — the population Erik actually meant. `engine/company.js` has held this since
  // SNG-126 and my first version never read it: "the main population I was talking about were my NPCs that
  // JOIN my party — THEY need to be able to fight with me." An entry carrying the `ally` role brings HARM.
  for (const e of (company || character?.company || [])) {
    if (!e || e.leftDay) continue;                       // the departed are not in the fight
    // ⛔ CCODE-449 — ONE PERSON, ONE SEAT. A companion who is also on the company roster (Marrow, on Silas's save) was seated twice under
    // one id: a foe's pick saw her twice, and the count read a party of three as four. The company entry's roles and what they bring join
    // the seat she already has.
    const seated = out.find(a => a && !a.isPlayer && e.npcId && String(a.id) === String(e.npcId));
    if (seated) {
      const npc0 = people[e.npcId] || {};
      seated.roles = [...new Set([...(seated.roles || []), ...(e.roles || [])])];
      seated.contributions = [...new Set([...(seated.contributions || []), ...famUnion(e.npcId, { ...npc0, ...e, roles: e.roles || [] })])];
      seated.canAct = seated.contributions.length > 0;
      continue;
    }
    const npc = people[e.npcId] || {};
    const rec = { ...npc, ...e, roles: e.roles || [] };
    const contrib = famUnion(e.npcId, rec);
    out.push({
      id: e.npcId, name: npc.name || e.npcId, kind: "company", roles: e.roles || [],
      // ⛔ CCODE-272: WITHDRAWN READS AS NOT PRESENT, deliberately, because `chooseTarget`,
      // `targetableAllies` and the interception chooser ALL already filter on `present` — so one field makes
      // every consumer honour it at once. A parallel `withdrawn` flag would have had to be added to each of
      // them, and the one that got missed would be the one that swung at someone in the air.
      // ⛔ CCODE-420: and so does being OUT ON A JOB
      // ⛔ CCODE-555: …and so does the player's own order to keep out of it (`allyOrders[id].holdBack`)
      // CCODE-1159 (P180): and somebody who stayed behind when the character went on isn't in this fight
      present: !(withdrawalOf(rec)?.auto === true) && rec.withdrawn !== true && !awayOnJob(character, e.npcId) && !heldBack(character, e.npcId) && !(e.staysAt?.locationId && e.staysAt.locationId !== character.currentLocationId),
      ...(heldBack(character, e.npcId) ? { heldBack: true } : {}),
      ...(awayOnJob(character, e.npcId) ? { awayOn: awayOnJob(character, e.npcId).job?.label || "a job" } : {}),
      ...(withdrawalOf(rec) ? { withdrawal: withdrawalOf(rec) } : {}),
      canAct: contrib.length > 0, contributions: contrib,
      record: rec, sheet: presenceSheet(rec, { level }), downed: e.downed || null,
    });
  }

  // ⛔ SPEC_party_mode_phase2 §6 / R36 — A PARTY MEMBER IS NOT A STUB. This branch hardcoded
  // `contributions: ["HARM", "MARTIAL"]` for every human ally, which is R36's defect unfixed for the one
  // population it matters most for: real players. ⚠️ **A HUMAN'S SHEET IS THEIR CRAFTS** — what their kit
  // DOES is what they bring — so a warder reads PROTECT and a mender reads RESTORE.
  //
  // ⚠️ MEASURED, AND NOT ALL OF IT IS A GIFT. `targeting.js` finds a healer by RESTORE, so a mender who
  // was invisible to that policy is now findable by it; and MARTIAL is no longer handed out, so a person
  // reads as dangerous only where `contributionsOf`'s existing rule says so — a weapon, a fighting role, or
  // an authored `combatant`. That is the point. The old line said a bare-handed scholar looked exactly as
  // dangerous as Pell with her spear, and being read correctly is what R36 asked for, not being read well.
  //
  // ⚑ AND IT DEGRADES HONESTLY. With no catalog handed in, or a member who is a bare {id, name} with no
  // crafts, HARM is the default exactly as before — "anyone with hands can swing" — so a caller that has
  // not adopted this sees what it saw yesterday.
  // The roster is HANDED IN, or falls back to the character. `character.party` was the only reader of a
  // field nothing in this repo ever wrote — the party lives on the shared SCENE — and a fight roster is not
  // save state, so the caller passes it for the length of the contest and nothing is persisted.
  for (const p of (party || character?.party || [])) {
    if (!p) continue;
    // `presence` is what a shared-scene member carries (party.js `presenceOf`); `sheet` is what a local or
    // test-built ally carries. Either is a sheet, both merge over the record, and a bare {id, name} still works.
    const own = (p.sheet && typeof p.sheet === "object" && p.sheet) || (p.presence && typeof p.presence === "object" && p.presence) || null;
    const rec = own ? { ...p, ...own } : p;
    const fromCrafts = catalog ? familiesOfKit(rec, catalog, fnIndex) : [];
    const tagged = contributionsOf(rec, opts);
    const contrib = [...new Set([...fromCrafts, ...tagged])];
    out.push({
      id: p.id || p.characterId || null, name: p.name || p.id || "an ally", kind: "party",
      // a human party member is a player too — same rule as above.
      isPlayer: true,   // a human party member is a player too
      // a person with no crafts on record is not a bystander — anyone with hands can swing, which is why
      // HARM is the floor and canAct does not ride on the kit reading anything at all.
      present: p.present !== false, canAct: p.canAct !== false && !p.downed,
      contributions: contrib.length ? contrib : ["HARM"],
      record: rec, sheet: presenceSheet(rec, { level: Number(rec.level) || level }),
      downed: p.downed || null,
    });
  }
  // ⛔ CCODE-814: whoever you are fighting isn't beside you. Silas crossed hammers with Pell, and Pell stood in his own line: her hand was in his blows at herself.
  const foe = character?.customEncounters?.[character?.activeEncounter?.defId]?.opponent;
  return foe ? out.filter(a => a.isPlayer || !((foe._person && a.id === foe._person) || (foe.name && a.name === foe.name))) : out;
}

/** ⛔ CCODE-555 (BUG_aevi_20260928, Erik in play) — "let them hang back, or keep out of it. They don't seem to do
 *  anything." ⚠️ `allyOrders[id].holdBack` had ONE hit in the whole tree and it was the write: the card's label and
 *  every fight reader ask `present === false`, and nothing turned the order into the fact.
 *
 *  ⛑ Exported so a surface can ask the question without building a roster — but `alliesOf` is the one place that
 *  applies it, for the reason its own comment gives: one field makes every consumer honour it at once. PURE. */
export function heldBack(character, id) {
  return !!(id && character?.allyOrders && character.allyOrders[id] && character.allyOrders[id].holdBack);
}

/** ⛔ WHO CAN BE HIT. The set interception cares about — and it is deliberately WIDER than who can fight,
 *  because the person who cannot answer is the one who most needs someone in front of them. */
export function targetableAllies(character, opts = {}) {
  return alliesOf(character, opts).filter(a => a.present);
}

/** Who actually declares. ⚠️ A contest that let a non-combatant declare would be putting a healer who
 *  "cannot fight" into the initiative order — the content says no and this is where that is honoured. */
export function actingAllies(character, opts = {}) {
  // ⚠️ THE DOWNED DO NOT ACT. Erik asked what happens when one is taken out; at minimum they stop
  // contributing, and `standingContributions` names what went out of the fight with them.
  return alliesOf(character, opts).filter(a => a.present && a.canAct && !isDowned(a));
}

/** ⚠️ THE HONEST STATE OF THE ROSTER, for a report rather than a rule: how many travel with you, how many
 *  can act, and how many are present-but-defenceless. The last number is the one that makes interception
 *  worth having, and it should be visible rather than inferred. */
export function rosterSummary(character, opts = {}) {
  const all = alliesOf(character, opts);
  const acting = all.filter(a => a.canAct).length;
  return {
    total: all.length,
    acting,
    defenceless: all.length - acting,
    byKind: all.reduce((m, a) => ({ ...m, [a.kind]: (m[a.kind] || 0) + 1 }), {}),
  };
}
