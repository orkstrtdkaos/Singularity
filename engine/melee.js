import { renownBandOf } from "./recurrence.js";   // ⛔ CCODE-562: `renownBand` had thirteen readers and no writer — the band is derived from the deeds that were always there
// engine/melee.js — CCODE-251. DIFFERENT LEVELS OF RESOLUTION FOR DIFFERENT SCALES OF FIGHT.
//
// ⛔ ERIK, AND HE EXPLICITLY DID NOT DECIDE THIS: "it would be amazing if we could have everyone doing full
// turns mechanically behind the scenes and the pc playing into and being a casualty of that melee... but we
// might be able to simplify things at certain levels... like if we have more than 3 party members the rest go
// into a melee flow that isn't as specific... then if we have a legion, how does that work? we need different
// levels of resolve for these levels of battle or contest." — and: "we should think this through and test it."
//
// ⚠️ SO THE TEST IS THE POINT, AND IT IS A SPECIFIC TEST. An abstraction is only a SIMPLIFICATION if it
// produces what the full simulation produces. If the melee flow kills allies at a different rate than
// resolving all of them would have, it is not a shortcut — IT IS A DIFFERENT GAME WEARING A SHORTCUT'S NAME,
// and the party that drops into it is playing by rules the party of three never faced.
//
// ⛔ THEREFORE THIS MODULE IS CALIBRATED, NOT INVENTED, AND THE CALIBRATION IS AGAINST `battleRound` ITSELF.
// `scripts/scale_fidelity.mjs` measures ONE combatant through the real engine, hands the compression nothing
// but that measurement and a count, and checks the prediction against K real rounds. Worst divergence over
// K = 1..50 is 1.0% on the mean and 1.2% on the spread.
//
// ⚠️ ITS FIRST VERSION WAS A MIRROR AND I NEARLY SHIPPED IT: the "ground truth" was a formula I wrote in the
// same file as the compression, from the same pieces, so it agreed to 0.1% and proved only that I can add.
// A check that agrees with itself is this project's most persistent defect and it is usually mine.

const num = (v, d = 0) => (v == null || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));

/** ⛔ THE TIERS. Erik named the boundaries — "more than 3 party members", "a legion" — and these are his
 *  numbers, not mine. Content-dialled so they are his to move without an engine change. */
export const MELEE_TIERS = [
  { id: "duel",     max: 1,   resolve: "full",     why: "one ally: today's contest, untouched" },
  { id: "skirmish", max: 3,   resolve: "full",     why: "everyone takes a real turn — Erik's ≤3" },
  { id: "melee",    max: 12,  resolve: "mixed",    why: "you and those you bring forward act; the rest resolve as an exchange" },
  { id: "legion",   max: Infinity, resolve: "mass", why: "units, not people — and you are one figure inside it" },
];

/** Which model a contest of this size uses. ⚠️ COUNTS COMBATANTS, NOT ALLIES — a party of two against forty
 *  is a legion fight, and calling it a skirmish because the party is small would be the whole error. */
export function resolutionTier(allyCount, foeCount = 1, { tiers = null } = {}) {
  const n = Math.max(num(allyCount, 0), num(foeCount, 0));
  const table = tiers || MELEE_TIERS;
  return table.find(t => n <= t.max) || table[table.length - 1];
}

/** ⛔ CCODE-271 / ERIK'S RULING — HOW MANY YOU CAN LEAD IS EARNED, NOT A SETTING.
 *
 *  He chose [C] and then improved it: *"as a player gains notoriety tier, hero, epic, etc... they will be
 *  higher level and more capable with deeds stacking up... that will allow them to own or build more holds
 *  and have more party members they can include and have act with them — for now 3 is a good number to set
 *  as the goal, with 1 party member that you get to have take turns per x number of levels... maybe based
 *  on social skills?"*
 *
 *  ⚠️ SO THE PARTY IS A REWARD, NOT A CONFIGURATION. A fixed 3 — my original guess — gave a level-1
 *  character the same battle line as a level-30 one, which is the opposite of a development arc.
 *
 *  ⛔ AND `presence` IS ALREADY THE RIGHT STAT. I did not have to invent a command score: its own authored
 *  description in `progression.js` reads *"Command and inspiration — leading, being heeded, holding a
 *  room."* Erik's "maybe based on social skills?" points exactly at it. A second ladder called Leadership
 *  would be two names for one thing.
 *
 *  THREE EARNED SOURCES, each separately legible at the table:
 *    · LEVEL      — his "1 per x number of levels": you have simply done this longer
 *    · PRESENCE   — you can hold a room, so you can hold a line
 *    · RENOWN     — his "notoriety tier, hero, epic": people follow someone they have heard of
 *
 *  ⚠️ THE CAP IS A GOAL, NOT A LAW. Erik: "for now 3 is a good number to set AS THE GOAL." Content-dialled
 *  so raising it later is an authoring decision rather than an engine change — and the comment says so,
 *  because a number with no note beside it becomes a law by silence. */
export function commandSlots(character, { cfg = {}, renownBand = null } = {}) {
  // ⛔ DERIVED WHEN NOBODY HANDS ONE IN. Every caller sourced this from `character.renownBand` — a field written by
  // NOTHING in the repo and present on 0 of 16 saves — so RENOWN, one of Erik's three earned sources, has never once
  // granted anybody a slot. ⚠️ The renown itself was always real: `renownScore` sums deed weights, Loki's is 32, and the
  // engine's own thresholds put "legendary" at 30. He was owed this slot, and the band he named in the fiction was one
  // dead field away from working. ⛑ The argument stays, as an OVERRIDE — which also repairs the three call sites that
  // never passed it and quietly under-reported the same character's command.
  const band = renownBand || renownBandOf(character, { thresholds: cfg.renownThresholds || null });
  const maxNamed = Math.max(1, num(cfg.maxNamed, 3));
  const per = Math.max(1, num(cfg.levelsPerSlot, 10));
  const presenceAt = num(cfg.presenceForSlot, 7);
  const renowned = new Set(cfg.renownBandsForSlot || ["renowned", "legendary"]);

  const level = num(character?.level, 1);
  const presence = num(character?.subAttributes?.presence, num(character?.attributes?.social, 0));

  const earned = [];
  const byLevel = Math.floor(level / per);
  if (byLevel > 0) earned.push({ from: "level", n: byLevel, why: `level ${level}` });
  if (presence >= presenceAt) earned.push({ from: "presence", n: 1, why: `presence ${presence} — you can hold a room` });
  if (band && renowned.has(String(band))) earned.push({ from: "renown", n: 1, why: `${band} — people follow someone they have heard of` });

  const extra = earned.reduce((a, e) => a + e.n, 0);
  // ⛔ +1 IS ALWAYS YOU. A character who can bring nobody forward still takes their own turn; a slot count
  // that could reach zero would delete the player from their own fight.
  const slots = Math.max(1, Math.min(maxNamed, 1 + extra));
  return { slots, capped: 1 + extra > maxNamed, maxNamed, earned,
    why: slots >= maxNamed ? `you lead ${slots} — the most anyone leads for now`
      : `you lead ${slots}: yourself${extra ? " and " + extra + " more" : ", and nobody else yet"}` };
}

/** ⛔ CCODE-272 / ERIK — WHO FILLS THE SLOTS IS A PLAYER CHOICE, AND IT IS SWAPPABLE.
 *
 *  *"Named companions folded into the aggregate still feel like people... it's just that you only have so
 *  much focus... if you want to have them be turn by turned you just swap them out with someone else — so
 *  this needs to be a UI pick."*
 *
 *  ⛔ THAT ANSWERS THE QUESTION NO SIMULATION COULD. I asked whether folding Veth into the aggregate makes
 *  her feel like equipment; the answer is that it does not, BECAUSE THE FOLD IS REVERSIBLE AND CHOSEN. A
 *  companion who is not narrated this round is one you decided not to bring forward, which is a statement
 *  about your attention rather than about her.
 *
 *  ⚠️ SO THE ENGINE OWES A STABLE, HONEST ANSWER TO "who is forward", and the UI owes the picking. This
 *  returns both halves: who acts, and who is present-but-not-narrated — because the second list is the one
 *  a player needs to see to know what they gave up.
 *
 *  `chosen` is the player's pick, in order. ⛔ INVALID PICKS ARE DROPPED, NOT HONOURED: someone who has
 *  withdrawn, gone down, or is not on the roster cannot be brought forward, and silently keeping them would
 *  spend a slot on nobody. */
/** ⛔ SNG-588 (Erik, in play) — "clicking 'bring forward' on vessin doesn't appear to do anything" and
 *  "I didn't see any actions from the folded party." ⚑ THOSE ARE ONE DEFECT, AND IT IS THE FIFTH TWO-READERS
 *  BUG THIS WEEK: the panel computed the forward/folded split ONE way and the engine that resolves the round
 *  computed it ANOTHER.
 *
 *  ⚠️ MEASURED ON HIS SAVE. Loki is level 7 with presence 4, so `commandSlots` gives him ONE slot — himself.
 *  The panel called `bringForward(all, { slots: 1 })`, which puts the player in the only slot and can never
 *  admit anyone else, so every pip was inert and Vessin and Cy both drew as folded. ⛑ MEANWHILE THE ENGINE
 *  ASKED A DIFFERENT QUESTION: two allies present is a `skirmish`, `actingSlots` returns Infinity, and
 *  EVERYONE WAS ALREADY FORWARD — which is Erik's own ruling of 2026-09-12, "3 or fewer combatants in your
 *  party means everyone acts and no one is folded."
 *
 *  ⛔ SO THE PANEL WAS CONTRADICTING HIS RULING ON SCREEN, and the missing fold contributions were not
 *  missing at all: nobody was folded, so there was nothing to contribute. Both halves of what he saw follow
 *  from the two readers, and neither is visible if you only read one of them.
 *
 *  ⛑ THIS IS THE ONE COMPUTATION. `encounters.js` resolves the round from it and the panel draws from it, so
 *  the picture and the fight can no longer disagree. Pure; `lead` and the present count are injected. */
export function lineSplit(allies = [], { chosen = null, lead = null, presentCount = null } = {}) {
  const all = allies || [];
  const named = Math.max(1, num(lead?.slots, 1));
  // ⛔ CCODE-492 — `Number(null) === 0` AND `Number.isFinite(0)` IS TRUE, so this guard took the VALUE branch
  // with zero whenever a caller omitted the count, and the fallback below it could never run. ⚠️ A party of six
  // then read as `present = 0`, `resolutionTier(0, 1)` floors at one combatant, the tier came back `duel`, and
  // `lineSplit` answered "everyone acts — a party this size leaves nobody folded" for ANY party size.
  // ⛑ IT WAS LATENT, NOT LIVE: all three production callers pass `presentCount`, so nobody's fight was wrong.
  // But the documented fallback was dead code, and the next caller to leave it out would have been told the
  // party is empty. `== null` asks the question the parameter's own default asks.
  const present = presentCount == null
    ? all.filter(a => a && a.present !== false && !a.isPlayer && a.kind !== "player").length
    : Math.max(0, num(presentCount, 0));
  const t = actingSlots(resolutionTier(present, 1), { namedLimit: named });
  const slots = t === Infinity ? Infinity : Math.min(named, t);
  const split = bringForward(all, { chosen, slots });
  // ⚑ AND THE PANEL NEEDS TO SAY *WHY* THE PIPS CANNOT MOVE, which is a different fact from who is forward:
  // at a full-resolve tier everyone acts and the pick is moot; below it, the pick is real but bounded by the
  // slots you lead. ⚠️ `lead.why` has said "yourself, and nobody else yet" since CCODE-276 and nothing
  // rendered it — an authored explanation with no reader, next to a control nobody could work.
  return { ...split, slots, everyoneActs: t === Infinity, namedLimit: named,
    why: t === Infinity
      ? "everyone acts — a party this size leaves nobody folded"
      : (lead?.why || `you lead ${slots}`) };
}

export function bringForward(allies = [], { chosen = null, slots = 1 } = {}) {
  const live = (allies || []).filter(a => a && a.present !== false && !a.downed);
  // §177: a full-resolve tier passes Infinity — everyone comes forward. num() reads a non-finite as absent and would have made it ONE,
  // folding everyone but one in exactly the fights where everyone acts; the §177 check caught it before it played.
  const n = slots === Infinity ? Infinity : Math.max(1, num(slots, 1));
  const byId = new Map(live.map(a => [a.id, a]));
  const out = [];
  // ⚠️ THE PLAYER IS ALWAYS FORWARD AND DOES NOT SPEND A PICK. They are the one whose attention this models.
  const you = live.find(a => a.isPlayer || a.kind === "player");
  if (you) out.push(you);
  for (const id of (chosen || [])) {
    if (out.length >= n) break;
    const a = byId.get(id);
    if (a && !out.includes(a)) out.push(a);
  }
  // ⛔ FILL FROM THOSE WHO CAN ACT, not from the roster order. An unfilled slot handed to someone who cannot
  // swing is a slot wasted on a beat that will say "they do nothing".
  if (out.length < n) {
    for (const a of live) {
      if (out.length >= n) break;
      if (!out.includes(a) && a.canAct !== false) out.push(a);
    }
  }
  const forward = out.slice(0, n);
  const folded = live.filter(a => !forward.includes(a));
  const withdrawn = (allies || []).filter(a => a && a.present === false);
  return {
    forward, folded, withdrawn,
    // ⚠️ NAMED, because "two others are helping" is a number and "Veth and Pell are in it" is a party.
    why: folded.length
      ? `${forward.map(a => a.name).join(", ")} act; ${folded.map(a => a.name).join(", ")} are in the melee`
      : `${forward.map(a => a.name).join(", ")} act`,
  };
}

/** ⛔ HOW MANY GET A REAL TURN. In `melee`, Erik's shape: you, plus the ones you bring forward. Everyone
 *  else is IN the fight — they are simply not narrated blow by blow.
 *  ⚠️ `namedLimit` NOW COMES FROM `commandSlots` WHERE A CHARACTER IS AVAILABLE. It stays a parameter so the
 *  tier table can still be reasoned about without one. */
export function actingSlots(tier, { namedLimit = 3 } = {}) {
  if (tier.resolve === "full") return Infinity;
  if (tier.resolve === "mixed") return namedLimit;
  return 1;   // in a legion you are one figure; the rest is the tide
}

/** Effective offensive and defensive weight of one combatant. ⚠️ DELIBERATELY THE SAME INPUTS `rollSide`
 *  uses — attribute + level — because an aggregate built from DIFFERENT numbers than the full simulation
 *  could never converge on it, and the whole claim of this module is that the two agree. */
export function combatWeight(c, { attr = "physical" } = {}) {
  const sheet = c?.sheet || c || {};
  const at = sheet.attributes || {};
  const best = Math.max(num(at[attr]), num(at.physical), num(at.mental), num(at.social), num(at.practical));
  return { attack: best + num(sheet.level, 1) / 2, soak: num(sheet.soak, 0), health: num(sheet.health, 10) };
}

/** ⛔ THE COMPRESSION, AND THE ONE PIECE OF MATHS THAT MATTERS.
 *
 *  K combatants each rolling once is a SUM of K independent rolls. Its MEAN scales with K; its SPREAD scales
 *  with √K, not K. ⚠️ THE OBVIOUS SHORTCUT — "one roll with K times the bonus" — gets the average right and
 *  the variance catastrophically wrong: it makes a big melee far swingier than the fight it replaces, so a
 *  party that crosses Erik's threshold of 3 would start seeing wipes and routs that the same party one member
 *  smaller never saw. THAT is the failure this function exists to avoid, and it is why the spread is √K.
 *
 *  Returns an exchange: what each side put out, and what got through. */
export function meleeExchange(sideA, sideB, { rng = Math.random, attr = "physical", spreadPer = 3 } = {}) {
  const roll = (side) => {
    const ws = side.map(c => combatWeight(c, { attr }));
    const k = Math.max(1, ws.length);
    const mean = ws.reduce((s, w) => s + w.attack, 0);
    // √K spread — the honest compression of K independent rolls, not K× of one.
    const spread = spreadPer * Math.sqrt(k);
    // Irwin–Hall-ish: two draws average toward the middle, which is what a sum of many rolls does.
    const jitter = ((rng() + rng()) - 1) * spread;
    return { mean, out: mean + jitter, soak: ws.reduce((s, w) => s + w.soak, 0) / k, count: k };
  };
  const a = roll(sideA), b = roll(sideB);
  const net = a.out - b.out;
  return {
    a, b, net,
    // what actually reaches each side, blunted by that side's AVERAGE soak — average, because the aggregate
    // is a statement about the group, and picking one member's armour to stand for all of them would lie.
    toB: Math.max(0, Math.round((a.out - b.out) - b.soak)),
    toA: Math.max(0, Math.round((b.out - a.out) - a.soak)),
    winner: net > 0 ? "a" : net < 0 ? "b" : null,
  };
}

/** ⛔ WHO IN THE CROWD ACTUALLY BLED. An aggregate that never names a casualty is a number, not a fight —
 *  Erik: "the pc playing into and being a casualty of that melee." The pool lands on real members, weighted
 *  toward whoever is least able to take it, so the crowd behaves like people rather than like a health bar.
 *  ⚠️ SPREADS RATHER THAN CONCENTRATES: one aggregate blow should not vaporise the softest ally in a round
 *  that, resolved fully, would have been eight separate ordinary hits. */
export function distributeCasualties(side, pool, { rng = Math.random, maxSharePer = 0.5, order = null } = {}) {
  const live = side.filter(c => !c.downed);
  if (!live.length || pool <= 0) return { hits: [], downed: [], unspent: pool };
  // ⛔ CCODE-318 — WHO THE POOL REACHES, AND IT IS NO LONGER ALWAYS THE SOFTEST. Softest-first is a
  // sensible melee rule and it was the ONLY rule, so the aggregate played EVERY foe as if it were hunting
  // your healer. Measured in CCODE-308: against a brute that fights whoever fights it, the shortcut still
  // killed the mender 92% of the time while the fight it replaces killed her 0%.
  //
  // ⚠️ THE HOOK, NOT THE POLICY. `melee.js` stays a leaf module and knows nothing about targeting; the
  // caller supplies the ordering it is already using for the blow. ⚠️ ABSENT IS TODAY — with no `order`
  // the soak sort runs exactly as it always has.
  const ordered = typeof order === "function" ? (order(live) || live) : null;
  const queue = ordered && ordered.length ? ordered : live.slice().sort((x, y) => combatWeight(x).soak - combatWeight(y).soak);
  const cap = Math.max(1, Math.round(pool * maxSharePer));
  const hits = [], downed = [];
  let left = pool;
  for (const c of queue) {
    if (left <= 0) break;
    const w = combatWeight(c);
    const share = Math.min(left, Math.max(1, Math.round(cap * (0.5 + rng() * 0.5))));
    left -= share;
    hits.push({ id: c.id, name: c.name, amount: share });
    if (share >= w.health) downed.push({ id: c.id, name: c.name });
  }
  return { hits, downed, unspent: Math.max(0, left) };
}

/** ⛔ CCODE-279 — AND WHAT THE MENDERS ARE FOR. `bandGaps` named `lossesArePermanent` and nothing acted on
 *  it, which would have made one of the three consequences a label — the defect this whole session has been
 *  about, committed inside the fix for it.
 *
 *  ⚠️ A BAND WITH RESTORE GETS PEOPLE BACK BETWEEN CLASHES. Not all of them, and never past the number it
 *  started with: these are the walking wounded returning to the line, not resurrection. A band without
 *  menders keeps exactly what it has left, forever, which is the whole reason to spend four places on them.
 *
 *  ⛔ AND RECOVERY IS CAPPED BY WHO IS DOING THE MENDING. Four menders cannot put a hundred back on their
 *  feet, so the rate scales with the RESTORE contingent rather than with the band — otherwise a token
 *  healer would heal an army and composition would stop mattering again one layer down. */
export function recoverBand(band, { days = 1, cfg = {}, infirmary = null } = {}) {
  if (!band || band.condition === "broken") {
    return { band, back: 0, why: band?.condition === "broken" ? "they are broken — nobody is coming back to this" : "nothing to recover" };
  }
  const cs = contingentsOf(band);
  // ⛔ CCODE-434 (SNG-627 `healing`): an infirmary where the band stands mends as `infirmaryMenders` of their own would — ⚠️ UNAUTHORED, two
  // stand in — so a band with no menders of its own is no longer beyond help when it is brought somewhere that can help it
  const fromInfirmary = infirmary ? Math.max(0, num(cfg.infirmaryMenders, 2)) : 0;
  const menders = cs.filter(c => c.does.includes("RESTORE")).reduce((a, c) => a + c.n, 0) + fromInfirmary;
  if (!menders) return { band, back: 0, why: "nobody mends them — what this cost, it cost for good" };
  const lost = Math.max(0, num(band.losses, 0));
  if (!lost) return { band, back: 0, why: "nobody to bring back" };
  const per = Math.max(0, num(cfg.recoveredPerMenderPerDay, 0.5));
  const back = Math.min(lost, Math.floor(menders * per * Math.max(0, num(days, 1))));
  if (back <= 0) return { band, back: 0, why: "too few hands, too little time" };
  // ⚠️ THEY COME BACK TO THE CONTINGENTS THEY LEFT, proportionally — a band does not recover as an
  // undifferentiated pool, and putting them all back in the spears would quietly reshape it every campaign.
  const total = Math.max(1, cs.reduce((a, x) => a + x.n, 0));
  const healed = cs.map(c => ({ ...c, n: c.n + Math.round(back * (c.n / total)) }));
  const head = healed.reduce((a, c) => a + c.n, 0);
  const hurt = head ? (lost - back) / (head + (lost - back)) : 0;
  return {
    band: { ...band, losses: lost - back, count: head, condition:
        hurt > num(cfg.wornAt, 0.25) ? "worn" : (lost - back) > 0 ? "blooded" : "fresh",
      ...(band.contingents ? { contingents: healed } : {}) },
    back, why: `${back} come back to the line — ${menders} mending${fromInfirmary ? `, the infirmary at ${infirmary} among them` : ""}`,
  };
}

/** ⛔ SNG-659 §1 (ERIK) — WHAT ONE FIGURE CAN REACH. "There are lots of skills that can hit multiple targets or
 *  zones… so it SHOULD matter who the defenders are."
 *
 *  ⚠️ NOTHING IN THE ENGINE HAS EVER READ A CRAFT'S REACH. `mechanic.targets` is carried by 149 crafts and
 *  `mechanic.area` by 14, and `craftmechanics.js` lists both as EXTENDABLE — a dimension an `extend` may grow —
 *  and that is the whole of it. A defender whose `burning_ones` hits six was the same figure as one who throws
 *  a single punch.
 *
 *  ⛑ THREE KINDS, because they move a clash three different ways (Aevi's §1b):
 *    · HARM, many  — takes enemy figures out of the fight; raises this figure's own weight
 *    · GUARD, many — our figures don't fall; absorbs the first losses (so it is a `bloodBand` rule, not a tide one)
 *    · BOLSTER, many — our figures fight better; +1 quality to up to N allies
 *
 *  ⚠️ AND `area` IS A ZONE, NOT A COUNT. Aevi proposed area N ≈ 2N figures. Exactly one craft in the corpus
 *  carries BOTH fields and so states the ratio itself — `keening`, area 5 and targets 6 — so the default is
 *  1.2 and it is a dial. ⬜ Her "prose areas" clause has no population: all 14 authored areas are numeric.
 *
 *  Returns `{ reach, kind, craftId }` or null. */
export function craftReach(craft, { cfg = {} } = {}) {
  if (!craft) return null;
  const m = craft.mechanic || {};
  const areaToFigures = num(cfg.areaToFigures, 1.2);
  const targets = Math.max(num(m.targets, 0), ...(craft.tree || []).map(n => num(n?.imposes?.targets, 0)));
  const area = num(m.area, 0) > 0 ? Math.round(num(m.area, 0) * areaToFigures) : 0;
  const reach = Math.max(targets, area);
  if (reach <= 1) return null;
  // ⛑ THE KIND IS THE SHAPE, and the shapes are the catalogue's own vocabulary — not a list I invented.
  // ⚠️ `shape`, NOT `shapes`. My first cut wrote `craft.shape || craft.shapes` out of caution, and §182 — the
  // reverse schema gate — red on the next run: `shapes` is a field no craft authors and the schema forbids, so
  // the fallback was a branch that could never be taken. Caution that invents a field is not caution.
  const shapes = new Set([].concat(craft.shape || []).map(s => String(s)));
  const kind = shapes.has("guard") ? "guard"
    : (shapes.has("bolster") || shapes.has("setup")) ? "bolster"
    : (shapes.has("damage") || shapes.has("strike") || shapes.has("hobble")) ? "harm"
    : null;
  return kind ? { reach, kind, craftId: craft.id || null } : null;
}

/** ⛔ WHAT ONE NAMED FIGURE IS WORTH IN A CLASH — quality, and what their best many-target craft reaches.
 *
 *  ⚠️ THE TWO LITERAL READINGS OF "counts as up to N figures' worth" BOTH FAIL, measured against §1d:
 *    · herself + (N−1) SOLDIERS → the lone epic holds 0% against a target of two-in-three. Each extra target is
 *      worth a riffraff whoever is swinging, which is not what Erik asked for.
 *    · N of HER → every row 100%. That is the "one wizard beats an army every time" §1c.4 exists to prevent.
 *  ⛑ So each extra target is worth a FRACTION of her own quality: `q × (1 + (reach−1) × reachWeight)`, and the
 *  fraction is a dial. Measured over the four numbered targets, 0.4 fits best (error 0.69 against 1.59 at 0.2).
 *
 *  ⛔ AND SUSTAIN IS THE LIMIT, NOT A DECORATION (§1c.4): "a clash lasts exchanges, not one swing, so a caster
 *  who empties early fades." Energy pays for `floor(energy / energyCost)` wide exchanges out of `exchanges`;
 *  the rest are fought at single reach, and the figure's weight is the average. An epic with energy for ONE use
 *  holds 0% where the same epic with energy for three holds 61% — the dial that stops this being a superpower.
 *
 *  Returns `{ quality, weight, reach, kind, craftId, uses, said }`. */
export function figureWeight(quality, { crafts = [], energy = 0, catalogue = {}, enemies = 0, cfg = {} } = {}) {
  const q = Math.max(1, num(quality, 1));
  const out = { quality: q, weight: q, reach: 1, kind: null, craftId: null, uses: 0, said: null };
  const exchanges = Math.max(1, Math.round(num(cfg.exchanges, 3)));
  const k = num(cfg.reachWeight, 0.4);
  let best = null;
  for (const id of crafts) {
    const craft = catalogue[id];
    const r = craftReach(craft, { cfg });
    if (!r) continue;
    // ⚠️ THE BEST ONE OF EACH KIND, and harm decides the weight; guard and bolster are applied to the SIDE.
    const cost = Math.max(1, num(craft.energyCost, num(craft.mechanic?.energyCost, 1)));
    const cand = { ...r, energyCost: cost, name: craft.name || id };
    if (!best || cand.reach > best.reach) best = cand;
    if (r.kind !== "harm") continue;
    if (!out.craftId || r.reach > out.reach) { out.reach = r.reach; out.kind = "harm"; out.craftId = r.craftId; out._cost = cost; out._name = cand.name; }
  }
  if (best && !out.craftId) { out.reach = best.reach; out.kind = best.kind; out.craftId = best.craftId; out._cost = best.energyCost; out._name = best.name; }
  if (out.kind !== "harm") return out;   // a guard or a bolster does not raise its OWN weight
  // capped by how many enemies are actually there: six targets against three raiders is three
  // ⚠️ AND THE RESULT REPORTS WHAT WAS USED, NOT WHAT WAS CARRIED. My first cut left `reach` at the craft's
  // own number while the weight and the receipt used the capped one — two different reaches in one answer, and
  // a gate that asked "was it capped?" read the uncapped field and passed. `craftReach` keeps the craft's.
  const reach = enemies > 0 ? Math.max(1, Math.min(out.reach, Math.round(enemies))) : out.reach;
  out.craftReach = out.reach;
  out.reach = reach;
  const wide = q * (1 + (reach - 1) * k);
  const uses = Math.max(0, Math.min(exchanges, Math.floor(num(energy, 0) / out._cost)));
  out.uses = uses;
  out.weight = Math.round(((uses * wide + (exchanges - uses) * q) / exchanges) * 100) / 100;
  out.said = uses > 0
    ? `${out._name} reaches ${reach}${uses < exchanges ? `, until the energy for it runs out` : ""}`
    : `${out._name} reaches ${reach}, and there is no energy left for it`;
  return out;
}

/** ⛑ WHAT A GUARD ABSORBS (§1c.2): "up to N allies take the guarding figure's quality as a floor on their
 *  losses — the first losses on the guarded side are absorbed."
 *
 *  ⚠️ CAPPED AT A SHARE OF WHAT WOULD HAVE BEEN LOST, because uncapped it is not a floor, it is immunity:
 *  measured, a heroic guard took a six-strong line from 1.80 average losses to 0.00 — a guard winning a fight
 *  it is meant to SURVIVE. At half, the line loses 1.00 of 1.80 at six strong and 2.00 of 3.26 at forty: fewer
 *  at every scale, never none. Aevi's own target for the row is "holds noticeably LONGER", not "wins more". */
export function guardAbsorb(contingents = [], { cfg = {} } = {}) {
  let cover = 0, quality = 0;
  for (const c of contingents) {
    if (!c || c.guardReach == null) continue;
    cover += Math.max(0, num(c.guardReach, 0));
    quality = Math.max(quality, num(c.quality, 1));
  }
  if (!cover || !quality) return 0;
  const heads = contingents.reduce((a, c) => a + num(c.count ?? c.n, 0), 0);
  return Math.min(quality, Math.max(0, Math.min(cover, heads - 1)));
}

/** ⛔ A LEGION IS NOT A BIGGER MELEE, and treating it as one is the trap. At this scale the individual roll
 *  stops meaning anything: the tide is decided by weight of numbers and the PC is ONE FIGURE inside it.
 *
 *  ⚠️ SO WHAT DOES THE PLAYER ACTUALLY DO? They cannot out-damage a legion, and a model where they can is
 *  not a legion. What they CAN do is shift it by a BOUNDED amount — hold a line, break a flank, kill the
 *  thing giving orders. `heroSwing` is that bound, and it is deliberately small relative to the tide and
 *  deliberately non-zero: a player who cannot move the battle is watching a cutscene, and a player who
 *  decides it alone did not need the legion.
 *
 *  ⛔ AND THE TIDE CAN TAKE THEM REGARDLESS. Erik: "being a casualty of that melee." A won battle that
 *  cannot cost you anything personally is a number going up. */
export function legionClash(ours, theirs, { rng = Math.random, heroSwing = 0, heroTier = null, cfg = {} } = {}) {
  // ⛔ `count` OR `n` — AND THE ENGINE ONLY EVER SENT `n`. This read `u.count` alone, while
  // `contingentsFromPeople` returns `{n: 40, …}`, `bandStrength` returns `{n, …}` and the hold raid builds
  // `{n, quality}` raiders — so every contingent from a real band defaulted to a count of ONE.
  // ⚠️ MEASURED: forty against sixty and ONE against sixty both read tide 0.00. Identical.
  // ⚑ The tests never caught it because every one of them writes the contingents by hand and spells the
  // field `count`; every caller in the game spells it `n`. The model was validated on a path nothing takes.
  // ⛑ Accepting both repairs all three production callers at once and cannot break a caller that says `count`.
  // ⛔ SNG-659 §1 — AND A CONTINGENT MAY STATE ITS OWN WEIGHT. A named figure whose craft reaches six is
  // not one body's worth of the tide, and `n × quality` cannot say so. `weight` is the whole contingent's
  // contribution; absent, it is exactly `n × quality`, which is every caller that has not been taught.
  const strength = (units) => units.reduce((s, u) => s + (u.weight != null ? num(u.weight, 0) : num(u.count ?? u.n, 1) * num(u.quality, 1)), 0);
  const us = strength(ours), them = strength(theirs);
  // ⛔ CCODE-321 / ERIK 2026-08-30 — A MYTHICAL IS BOTH, AND THE RULING IS THAT BOTH IS THE ANSWER:
  // "a Mythical, like the other tiers, is both a DIFFERENT KIND OF THING (status that reflects how much
  // influence and impact they can make) as well as a very high level, fully skilled and powered
  // individual… units and bands and parties that draw the personal attention of a Mythical are at GREAT
  // RISK… they are not the same as a Hero tier."
  //
  // ⚠️ AND THE LADDER ALREADY EXISTS. `arc_response.attentionByTier` is literally a table of how much
  // ATTENTION each rung commands — mythic 3 · legendary 2 · epic 1 · heroic 0.5 · riffraff 0.25 — which is
  // Erik's "how much influence and impact they can make", already written down and already canon since
  // SNG-280. ⛔ SO THIS INVENTS NO VOCABULARY: the cap is the epic baseline scaled by the rung's own
  // weight. A Mythical bends a battle SIX TIMES what a Heroic does, which is the distinction he drew.
  //
  // ⚠️ ABSENT IS TODAY. No tier means weight 1, which is exactly the 0.15 that shipped — every existing
  // caller and every existing gate is untouched.
  const base = num(cfg.heroSwingCap, 0.15);
  // ⛔ CCODE-325 — THE CAPABILITY LADDER, NOT THE ATTENTION ONE. Erik: notable/regional/heroic “are
  // INCREASING CAPABILITIES” and they sat at an identical 0.5 in `attentionByTier`, which is read by
  // `worldtick` as an ARC BUDGET and is correct there. ⚠️ Two facts, two tables; `attentionByTier` remains
  // the fallback so a caller that has not adopted the split behaves exactly as it did.
  const ladder = cfg.capabilityByTier || cfg.attentionByTier || {};
  const weight = heroTier ? num(ladder[String(heroTier)], 1) : 1;
  // ⚠️ ROUNDED — 0.15 × 3 is 0.44999999999999996 in binary floating point, and a receipt that says that
  // about a Mythical reads as a bug rather than a ruling.
  const cap = Math.max(0, Math.round(base * weight * 1000) / 1000);
  const swing = Math.max(-cap, Math.min(cap, num(heroSwing, 0)));
  const ratio = us / Math.max(1, them);
  const luck = (rng() + rng() + rng()) / 3;            // massed engagements are LESS swingy, not more
  // ⛔ CCODE-278 — `ratio - 1` WAS ASYMMETRIC AND IT MADE EVERY OUTNUMBERED BAND ROUT INSTANTLY. It is
  // bounded below at −1 and unbounded above, so DEFEAT SATURATED TWICE AS FAST AS VICTORY: outnumbered 2:1
  // gave −0.50, outnumbering 2:1 gave +1.00. A band at 2:3 odds — not even a scale gap, just worse numbers —
  // read as −0.33 and routed on contact.
  // ⚠️ FOUND BY PLAYING IT, not by reading it: forty of the Stillwater Watch met sixty and broke in four
  // clashes without ever having a bad round.
  // ⛔ `(us − them) / (us + them)` IS SYMMETRIC AND BOUNDED [−1, 1]. 40 v 60 now reads "giving ground";
  // 20 v 60 still routs. The outcome bands did not need touching — they were never the problem.
  const edge = (us - them) / Math.max(1, us + them);
  const tide = edge + swing + (luck - 0.5) * num(cfg.legionVariance, 0.3);
  const outcome = tide > 0.25 ? "breakthrough" : tide > 0.05 ? "gaining" : tide > -0.05 ? "grinding"
    : tide > -0.25 ? "giving ground" : "rout";
  return {
    outcome, tide: Math.round(tide * 100) / 100, ratio: Math.round(ratio * 100) / 100,
    heroSwing: swing, heroMattered: Math.abs(swing) > 0.01 && Math.sign(tide) !== Math.sign(tide - swing),
    // ⛔ PERSONAL RISK IS A FUNCTION OF THE TIDE, NOT OF YOUR OWN ROLL — that is what "casualty of the
    // melee" means, and it is the whole reason a legion is not a duel with bigger numbers.
    // ⚠️ AND IT HAS A FLOOR, BECAUSE MY FIRST VERSION RETURNED ZERO FOR A BATTLE GOING WELL. A gate I wrote
    // in the same hour — "you can die in a battle you are winning" — caught it. A 3:1 rout in your favour is
    // still four hundred people swinging weapons in a field you are standing in; a model that makes winning
    // SAFE turns Erik's line into decoration and turns the legion into a scoreboard you watch.
    personalRisk: Math.max(num(cfg.legionFloorRisk, 0.12), Math.min(1, 0.5 - tide)),
  };
}

/** ⛔ THE ONE PIECE OF MATHS THAT MATTERS, ISOLATED SO IT CAN BE TESTED AGAINST THE REAL ENGINE.
 *
 *  K combatants each taking a turn is a SUM of K independent rounds. Its MEAN scales with K; its SPREAD
 *  scales with √K, NOT K. ⚠️ THE OBVIOUS SHORTCUT — "one roll with K times the bonus" — gets the average
 *  right and the variance catastrophically wrong: it makes a big melee far swingier than the fight it
 *  replaces, so a party that crosses Erik's threshold of 3 starts seeing wipes and routs that the same party
 *  one member smaller never saw. THAT is the failure this function exists to avoid.
 *
 *  ⛔ IT IS GIVEN ONLY A SINGLE COMBATANT'S MEASURED BEHAVIOUR AND A COUNT. It does not get to look at the
 *  K-combatant answer, which is what makes `scripts/scale_fidelity.mjs` a real test rather than a mirror. */
export function predictAggregate(singleRound, k) {
  const n = Math.max(1, num(k, 1));
  return { mean: num(singleRound?.mean) * n, sd: num(singleRound?.sd) * Math.sqrt(n), count: n };
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// CCODE-275 / ERIK — AN ENCOUNTER CONTAINS SCALES; IT IS NOT AT ONE.
//
// ⛔ "every encounter could have 1, some or all of the types of battle... even if you're in the middle of
// your army you might have to duel an assassin... so 1 v army isn't a contest, but the encounter scenario
// would drive the details. my party vs guards on a castle wall might be a fair fight... but if they open
// the gates to let a unit of cavalry charge it turns lopsided fast, unless I use some majorly big powers or
// prepared ground traps."
//
// ⚠️ THAT CORRECTS `resolutionTier`, WHICH PICKS ONE TIER FROM A HEADCOUNT. A headcount cannot know that the
// assassin reaching you is a DUEL happening inside a LEGION battle — and the duel is the part you play.
// THE SCENARIO DECIDES, and the scenario is authored.
//
// ⛔ AND THE SECOND HALF IS THE MORE IMPORTANT ONE: 1 v army IS NOT A CONTEST. Not a hard roll — not a roll.
// The answer to being overmatched is not better dice, it is CHANGING THE SITUATION: a big enough power, or
// ground you prepared. That is the same shape as `trivializes` (SNG-230 §7c, "the right kit VOIDS a
// challenge's premise") pointed the other way — there, kit makes a hard thing easy; here, preparation makes
// an impossible thing contestable.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════

/** The scales, smallest first. ⚠️ THESE ARE THE SAME RUNGS AS `MELEE_TIERS` and must stay so — two ladders
 *  for one idea is how a system grows two names for one thing. */
export const SCALES = ["individual", "party", "unit", "legion"];
export function scaleRank(s) { const i = SCALES.indexOf(String(s)); return i < 0 ? 0 : i; }

/** ⛔ WHAT SCALES ARE IN PLAY. Authored on the encounter — `theatres: [{ scale, who, opensOn }]` — because
 *  Erik's whole point is that the SCENARIO drives it. Falls back to a single theatre derived from the
 *  headcount, so every existing encounter behaves exactly as it does today.
 *  ⚠️ `opensOn` IS THE CAVALRY. A theatre that opens partway through is how "they open the gates" becomes a
 *  mechanic rather than narration — the fight was fair, and then it was not. */
export function theatresOf(def, { round = 1, allyCount = 1, foeCount = 1 } = {}) {
  const authored = def?.theatres;
  if (!Array.isArray(authored) || !authored.length) {
    return [{ scale: resolutionTier(allyCount, foeCount).id === "legion" ? "legion"
      : resolutionTier(allyCount, foeCount).id === "melee" ? "party" : "individual",
      who: def?.opponent?.name || "them", derived: true, open: true }];
  }
  return authored.map(t => ({
    scale: String(t.scale || "individual"), who: t.who || def?.opponent?.name || "them",
    opensOn: num(t.opensOn, 1),
    open: num(round, 1) >= num(t.opensOn, 1),
    why: t.why || null,
  }));
}

/** ⛔ IS THIS A CONTEST AT ALL? Erik: "1 v army isn't a contest."
 *
 *  ⚠️ A GAP OF ONE IS A HARD FIGHT AND STAYS A ROLL — a party against a unit is lopsided, not hopeless, and
 *  making it unwinnable would delete the fights people actually want to have. TWO OR MORE is the wall.
 *
 *  ⛔ AND THIS RETURNS A SITUATION, NOT A MODIFIER. The whole ruling is that you do not out-roll an army;
 *  handing back "-40 to your chance" would be the same mistake in a politer form. */
export function overmatchOf(yours, theirs, { cfg = {} } = {}) {
  const gap = scaleRank(theirs) - scaleRank(yours);
  const wallAt = Math.max(1, num(cfg.overmatchGap, 2));
  if (gap < 1) return { overmatched: false, gap, why: "an even meeting, or you have the weight" };
  if (gap < wallAt) return { overmatched: false, gap, hard: true,
    why: `they outweigh you — this is a hard fight, not an impossible one` };
  return { overmatched: true, gap,
    why: `${theirs} against ${yours} is not a contest — no roll wins this`,
    // ⚠️ NAMED HERE so the refusal arrives WITH its answers. A wall with no door on it is a cutscene.
    answers: ["a power big enough to change the ground", "ground you prepared before they came", "not being there"] };
}

/** ⛔ WHAT MAKES AN OVERMATCH CONTESTABLE AGAIN — Erik's two, and only his two.
 *
 *  ⚠️ MIRRORS `trivializes` DELIBERATELY: it reads what the character HAS against what the situation ASKS,
 *  and answers with a state rather than a number. A third route invented here would be me adding a way to
 *  beat an army that Erik did not name.
 *
 *  `powers` — craft ids or magnitudes big enough to answer a scale. `ground` — prepared-ground keys
 *  (traps, a chokepoint, a fortification) laid BEFORE this. */
export function answersOvermatch(overmatch, { powers = [], ground = [], cfg = {} } = {}) {
  if (!overmatch?.overmatched) return { answered: true, by: null, why: "there is nothing to answer" };
  const need = Math.max(1, num(overmatch.gap, 2));
  const bigEnough = (powers || []).filter(p => num(p?.scaleAnswer, num(p?.magnitude, 0)) >= need);
  const prepared = (ground || []).filter(Boolean);
  if (bigEnough.length) {
    return { answered: true, by: "power", using: bigEnough.map(p => p.id || p.name || "a working"),
      why: `${bigEnough[0].name || bigEnough[0].id} is big enough to change what this is` };
  }
  if (prepared.length) {
    return { answered: true, by: "ground", using: prepared.map(g => g.id || g.name || String(g)),
      why: `the ground was prepared — ${prepared.map(g => g.name || g.id || g).join(", ")}` };
  }
  return { answered: false,
    why: `nothing you are holding answers ${overmatch.gap} scales of difference`,
    // ⛔ AND THE HONEST THIRD OPTION IS ALWAYS THERE. Erik's list, verbatim, ends with not being there.
    remaining: "leave, or be swept up in it" };
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// CCODE-278 / ERIK — A BAND: THE THING THAT MAKES THE UNIT RUNG REAL.
//
// ⛔ "around when you're hitting the named npc party member cap you're likely to have enough of a following
// to have a band or unit that would operate in the simplified sense... that allows for you to go into
// larger battles and operate against other units... nearing end game you'll have multiple units and legions
// and armies."
//
// ⚠️ IT LIVES HERE AND NOT IN `holdings.js`, AND I CHECKED BEFORE DECIDING. A holding is a PLACE — it has a
// `locationId`, a steward, an obligation, and a condition that drifts between thriving and failing. A band
// MOVES and its failure mode is casualties. Forcing them into one record would have made `locationId`
// meaningless on half the rows, which is the opposite of the reason holdings has one record for two kinds.
//
// ⛔ AND IT LIVES IN THIS FILE RATHER THAN A NEW ONE BECAUSE `legionClash` IS ITS ONLY CONSUMER. Two modules
// that only talk to each other are one module with a seam in it — and I built a duplicate death ladder this
// week by reaching for a new file before looking.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════

/** ⚠️ CONDITION MOVES BOTH WAYS, like a holding's — a band that has been through something is not simply
 *  smaller, it is DIFFERENT, and a one-way counter would make every campaign a slow bleed. */
export const BAND_CONDITIONS = ["fresh", "blooded", "worn", "broken"];

/** ⛔ CAN YOU EVEN RAISE ONE? The same three sources as `commandSlots`, deliberately — Erik tied the band to
 *  the same arc as the named-companion cap, and a second ladder would let a character command a unit while
 *  being unable to lead three people.
 *  ⚠️ AND A HOLDING COUNTS. "you'll own or build more holds" — a post is where a following comes from. */
export function canRaiseBand(character, { cfg = {}, renownBand = null } = {}) {
  const lead = commandSlots(character, { cfg, renownBand });
  // ⛔ THE GUARD USED TO READ `!== "failed"`, WHICH IS NOT IN THIS VOCABULARY. Holdings run on
  // `CONDITIONS = ["failing", "strained", "holding", "thriving"]`; "failed" is the QUEST vocabulary,
  // borrowed across. ⚠️ SO THE FILTER MATCHED NOTHING AND A COLLAPSING POST COUNTED AS FULLY AS A THRIVING
  // one — a string that looks like a guard and excludes nothing, which is how a vacuous check hides.
  // ⚠️ Inert today (no save holds anything yet) and wrong the moment one does.
  const holds = (character?.holdings || []).filter(h => h && h.condition !== "failing").length;
  const need = Math.max(1, num(cfg.bandAtSlots, 3));
  const ready = lead.slots >= need || holds >= Math.max(1, num(cfg.bandAtHoldings, 2));
  return { ready, slots: lead.slots, holdings: holds,
    why: ready
      ? (lead.slots >= need ? "you lead enough people that others follow them" : "your holdings can raise a following")
      : `you lead ${lead.slots} and hold ${holds} — not yet a following` };
}

/** ⛔ CCODE-510 · ERIK, IN PLAY 2026-09-25 — CAN THIS BAND BE WIELDED YET?
 *
 *  *"I want players to be able to form and name a band... but just like a legion that can't be wielded yet, it
 *  doesn't function until the requirements are met."*
 *
 *  ⚠️ THE GATE MOVED FROM THE NAMING TO THE WIELDING. `canRaiseBand` used to refuse the RAISE, so a player who
 *  named their people in a scene got nothing at all — measured in Loki's own play: he named the Churn-Revellers,
 *  the name landed in his deeds, quests, codex and established facts, and `bands` stayed empty. A name recorded
 *  in five places and refused in the one that matters is worse than a refusal, because nothing says why.
 *
 *  ⛑ THIS IS `formLegion`'S SHAPE, which Erik named: forming costs nothing, and a formation on paper "is a plan
 *  and is nowhere" until it is called. A band that is not yet answered stands in the record, on the tab, with what
 *  it would take written beside it.
 *
 *  ⚠️ ONE DERIVATION FOR EVERY DOOR. Calling, sending, mustering and clashing all ask THIS, so the tab's
 *  explanation and the refusal at each door are the same sentence. Returns `{ ready, why }`. Pure. */
export function bandReady(character, { cfg = {}, renownBand = null } = {}) {
  const gate = canRaiseBand(character, { cfg, renownBand });
  return { ready: !!gate.ready, slots: gate.slots, holdings: gate.holdings,
    why: gate.ready ? gate.why : `${gate.why} — they are yours by name, and they do not answer yet` };
}

/** Raise one. ⚠️ A BAND IS `{count, quality}` PLUS PROVENANCE, because that is exactly what `legionClash`
 *  consumes — the record and the resolver were designed against each other rather than bolted together.
 *  ⛑ CCODE-510: NAMING IS ALWAYS ALLOWED (Erik's ruling). What a band can DO is gated by `bandReady`. */
const bandWord = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").replace(/^the-/, "");
/** CCODE-1147 (Aevi's Q68, R): the band a telling means: its id, or its id or name said a little differently ("the-fellowship-of-the-fell-pell"). Only ever one; null when none or two answer. Pure. */
export function bandNamed(bands = [], ref = "", name = null) {
  const all = (bands || []).filter(b => b?.id), exact = all.find(b => b.id === String(ref || "")); if (exact) return exact;
  const want = [ref, name].map(bandWord).filter(w => w.length > 2), hit = all.filter(b => want.some(w => w === bandWord(b.id) || w === bandWord(b.name)));
  return hit.length === 1 ? hit[0] : null;
}
export function raiseBand(character, { id, name = null, count = 20, quality = 1, from = null, day = 0 } = {}) {
  if (!id) return { ok: false, why: "a band needs a name to be called by" };
  const list = character.bands || (character.bands = []);
  if (list.some(b => b.id === id)) return { ok: false, why: `${name || id} is already yours` };
  // ⛔ CCODE-435: an explicit 0 is honoured — the button raises a unit that "stands empty until somebody joins it", and Math.max(1, …)
  // gave it one nobody, whom `addContingent` then made real beside the first person who joined (count 2: Pell, and a head called "The Test")
  const band = { id, name: name || id, count: Math.max(0, num(count, 20)),
    quality: Math.max(1, num(quality, 1)), from, condition: "fresh", raisedDay: num(day, 0), losses: 0 };
  list.push(band);
  return { ok: true, band };
}

/** ⛔ CCODE-279 / ERIK — A BAND IS NOT A NUMBER. "Band's should have something that measures their
 *  capability better than raw numbers... what threat level do they add up to - are they mixed units so they
 *  can attack ranged and ward and heal, or are they all cavalry? How can we structure this to give it some
 *  logical complexity while maintaining simplicity?"
 *
 *  ⚠️ THE ANSWER IS THAT BOTH VOCABULARIES ALREADY EXIST AND I DID NOT HAVE TO INVENT EITHER.
 *    · WHAT THEY CAN DO → `contributionsOf`'s families (HARM · MARTIAL · PROTECT · RESTORE · KNOW · …), the
 *      same words a companion is described with. A band and a companion answer the same question.
 *    · WHAT THEY ADD UP TO → `threatBand`, the game's existing RELATIVE ladder. "What threat level" is
 *      already a question this game answers; answering it a second way here would be two ladders.
 *
 *  ⛔ SO THE COMPLEXITY IS ONE FIELD: `contingents`. A band is groups of people who each do something.
 *  Simple to author, and it produces the three consequences below with no further machinery.
 *
 *  ⚠️ A FLAT `{count, quality}` BAND STILL WORKS — it reads as a single martial contingent, so nothing
 *  authored before this changes. */
export function contingentsOf(band) {
  const list = band?.contingents;
  if (Array.isArray(list) && list.length) {
    // ⛔ `npcId` RIDES THROUGH. It is the difference between "one of quality 2 who shapes" and "Pell Ran Marsh", and the
    // normaliser used to drop it — so a band composed of real people read back as anonymous bodies to every consumer, the
    // Fellowship roster included. ⚠️ The combat maths does not read it and does not have to; identity is not a modifier.
    // ⛔ CCODE-404 — AND `from` RIDES THROUGH FOR THE SAME REASON `npcId` DOES, which my own first test of the muster caught: the
    // bound on raising hands at a place is that place's authored capacity, so the heads must remember where they were raised or the
    // bound can never be checked again. Dropping it here read every mustered head back as having come from nowhere.
    // ⛔ CCODE-409 — AND `kind`, `wards` AND `crafts` RIDE THROUGH, carried here BEFORE anything reads them rather than after a reader
    // found them missing: this normaliser dropped `npcId` once and `from` this morning, and each time every consumer read the unit
    // as if the field did not exist.
    return list.map(c => ({ n: Math.max(0, num(c?.n, 0)), quality: Math.max(0, num(c?.quality, 1)),
      does: (c?.does || ["MARTIAL"]).map(String), what: c?.what || null, npcId: c?.npcId || null, from: c?.from || null,
      kind: c?.kind ? String(c.kind) : null, wards: Array.isArray(c?.wards) ? c.wards.map(String) : [],
      crafts: Array.isArray(c?.crafts) ? c.crafts.map(String) : [],
      // ⛔ CCODE-445 — AND `kit` RIDES THROUGH, before anything reads it, for the reason every field above had to: a writer that rebuilds
      // contingents through this normaliser would otherwise strip every sword it handed out.
      ...(c?.kit && typeof c.kit === "object" ? { kit: c.kit } : {}) }));
  }
  return [{ n: Math.max(0, num(band?.count, 0)), quality: Math.max(0, num(band?.quality, 1)),
    does: ["HARM", "MARTIAL"], what: band?.name || null }];
}

/** ⛔ WHAT A BAND CAN DO — the union of its contingents. A band of all cavalry answers exactly one
 *  question, and that is a REAL WEAKNESS rather than a flavour note: see `bandGaps`. */
/** ⛔ SPEC_npc_sheet_architecture §4 — A UNIT IS COMPOSED OF ITS PEOPLE. Erik: "how many NPCs with skills
 *  does a unit have, what skills with wards and types, how many simple soldiers."
 *
 *  ⚠️ THE DOWNWARD HALF WAS ALREADY BUILT. `bandThreat` collapses a band to one number and is already
 *  sub-linear — `sqrt(effective) × scale` — so a hundred peasants never out-threaten an epic. ⛔ WHAT WAS
 *  MISSING IS THE WAY UP: a contingent was an anonymous count with declared families, and nothing could
 *  build one from people who actually exist.
 *
 *  ✅ SO THIS IS THE UPWARD DIRECTION, AND IT NEEDS NO NEW AGGREGATION. Each named person becomes a
 *  contingent of one carrying their REAL contribution families; everyone else folds into one anonymous
 *  block. `bandCan`, `bandStrength`, `bandGaps` and `bandThreat` then work unchanged — which is the
 *  reconciliation: the two sheet systems are the two directions of one ladder.
 *
 *  ⚠️ RESOLVERS ARE INJECTED because this file has no imports and should not gain any — `contributionsOf`
 *  lives in combatants.js and `sheetFor` in npcsheet.js, and a band does not need to know either module.
 *
 *  ⛔ QUALITY IS `1 + floor(level/10)`, DELIBERATELY FLAT. A level-27 smith is worth three soldiers, not
 *  twenty-seven: `bandStrength` multiplies quality by count, so anything steeper would let one named
 *  person out-weigh a company and make the unit layer a way to smuggle a hero into a headcount. */
export function contingentsFromPeople(people = [], { contributionsOf = null, levelOf = null, qualityOf = null,
  craftsOf = null, energyOf = null, catalogue = null, enemies = 0, cfg = {} } = {}) {
  const named = [], plain = [];
  for (const p of people) {
    if (!p) continue;
    const does = (contributionsOf ? contributionsOf(p) : (p.contributions || [])).filter(Boolean);
    // ⚠️ HARM ALONE IS THE DEFAULT EVERY RECORD CARRIES — it says nothing about them. Someone whose only
    // family is the default is a soldier, however named, and belongs in the anonymous block.
    const distinctive = does.filter(d => d !== "HARM");
    if (distinctive.length) named.push({ p, does });
    else plain.push(p);
  }
  const out = named.map(({ p, does }) => {
    // ⛔ SNG-657 §2 — A CALLER MAY STATE THE QUALITY IT HAS ALREADY RULED. `levelOf` means a LEVEL and this
    // function turns it into a quality with `1 + floor(lvl/10)`; a caller that has computed a RUNG (1–7, the
    // scale a raid leader rides at) would have it divided by ten and land back on 1. ⚠️ That is exactly what
    // happened: the defender change measured as NO CHANGE across all 29 powers until this door existed.
    const stated = qualityOf ? Number(qualityOf(p)) : null;
    const lvl = Math.max(1, Number(levelOf ? levelOf(p) : p.level) || 1);
    const quality = Number.isFinite(stated) && stated > 0 ? Math.max(1, Math.round(stated)) : 1 + Math.floor(lvl / 10);
    // ⛔ SNG-659 §1 — AND WHAT THEY CAN REACH. Without `craftsOf` this is exactly the line above it, which is
    // every caller that has not been taught; with it, a figure whose craft hits six is worth more than a body.
    const row = { n: 1, quality, does, what: p.name || p.id || "one of yours", npcId: p.id || null };
    if (craftsOf && catalogue) {
      const w = figureWeight(quality, { crafts: craftsOf(p) || [], energy: energyOf ? energyOf(p) : 0, catalogue, enemies, cfg });
      if (w.kind === "harm" && w.weight > quality) { row.weight = w.weight; row.reach = w.reach; row.craftId = w.craftId; row.said = w.said; }
      // ⛑ GUARD AND BOLSTER DO NOT RAISE THEIR OWN BEARER. A guard absorbs the side's first losses
      // (`guardAbsorb`, read where losses are actually taken) and a bolster lifts other people, below.
      else if (w.kind === "guard") { row.guardReach = w.reach; row.craftId = w.craftId; row.said = w.said; }
      else if (w.kind === "bolster") { row.bolsterReach = w.reach; row.craftId = w.craftId; row.said = w.said; }
    }
    return row;
  });
  // ⛔ AND THE SIMPLE SOLDIERS ARE COUNTED, NOT DROPPED. Erik asked for the number explicitly, and a unit
  // that reports only its notables is a unit whose losses land on nobody.
  if (plain.length) out.push({ n: plain.length, quality: 1, does: ["HARM", "MARTIAL"], what: "rank and file" });
  // ⛔ SNG-659 §1c.3 — A BOLSTER LIFTS THE PEOPLE AROUND IT: up to N allies fight at +1 quality. Applied
  // LAST, over the finished set, because it is a fact about the side and not about its bearer — and it reaches
  // the rank and file too, which is most of what a line is.
  const bolster = out.reduce((a, c) => a + (Number(c.bolsterReach) || 0), 0);
  if (bolster > 0) {
    let left = bolster;
    for (const c of out) {
      if (left <= 0) break;
      if (c.bolsterReach) continue;                       // it does not bolster itself
      const heads = Math.max(1, Number(c.n) || 1);
      const lift = Math.min(heads, left); left -= lift;
      const q = Math.max(1, Number(c.quality) || 1);
      // a contingent that states a weight has it raised in the same proportion, so the two readings agree
      if (c.weight != null) c.weight = Math.round((c.weight * ((q + 1) / q)) * 100) / 100;
      c.bolstered = lift;
      c.quality = lift >= heads ? q + 1 : q;              // a partly-lifted block keeps its own rung and says so
      if (c.weight == null && lift > 0 && lift < heads) c.weight = (heads - lift) * q + lift * (q + 1);
    }
  }
  return out;
}

/** ⚠️ WHAT A UNIT IS MADE OF, in the words Erik asked the question in. Reads the contingents rather than
 *  the people, so it describes a hand-authored band and a composed one identically. */
export function unitComposition(band) {
  const cs = contingentsOf(band);
  const skilled = cs.filter(c => c.n > 0 && c.does.some(d => d !== "HARM" && d !== "MARTIAL"));
  const bodies = cs.reduce((a, c) => a + c.n, 0);
  const families = {};
  for (const c of cs) if (c.n > 0) for (const d of new Set([...c.does, ...kitGives(c)])) families[d] = (families[d] || 0) + c.n;   // CCODE-445
  // ⛔ CCODE-409 — "the legion will have a combination of the things a band is built from. Wards skills etc." Kinds, wards and crafts
  // are unioned exactly as families are, and a LEGION reads its parts' through `resolvedUnit` like everything else — so a legion of a
  // shieldwall band and an archer band reports both kinds and every ward either brings, without a line of legion-specific code.
  const kinds = {};
  for (const c of cs) if (c.n > 0 && c.kind) kinds[c.kind] = (kinds[c.kind] || 0) + c.n;
  return {
    bodies,
    withSkills: skilled.reduce((a, c) => a + c.n, 0),
    simpleSoldiers: bodies - skilled.reduce((a, c) => a + c.n, 0),
    families,
    named: cs.filter(c => c.n === 1 && c.what).map(c => c.what),
    kinds,
    wards: [...new Set(cs.filter(c => c.n > 0).flatMap(c => c.wards || []))],
    crafts: [...new Set(cs.filter(c => c.n > 0).flatMap(c => c.crafts || []))],
  };
}

/** ⛔ CCODE-445 — WHAT THEIR KIT GIVES THEM TO DO: shields on at least `givesAt` of the heads (stamped on the kit entry from the armory's
 *  table when it was handed out — this file takes no imports) and they PROTECT. Read by `bandCan` itself, so a lone band's losses
 *  (`bloodBand` reads the raw unit) and a legion's (the resolved one) hear the same shields. Pure. */
export function kitGives(c) { // registry:internal — read by bandCan and unitComposition in this file
  const heads = Math.max(0, num(c?.n, 0));
  if (!heads || !c?.kit || typeof c.kit !== "object") return [];
  const out = [];
  for (const k of Object.values(c.kit)) {
    if (!k?.gives) continue;
    if (Math.min(heads, Math.max(0, num(k.n, 0))) / heads >= num(k.givesAt, 0.5)) out.push(String(k.gives));
  }
  return out;
}

/** ⛔ CCODE-445 — WHAT THEY CARRY, AS THEIR QUALITY: each kit entry lifts the body of hands by the share of heads it outfits times its
 *  worth — twenty hands with twelve swords are lifted by 12/20 of a sword. ⚠️ It rides in `resolvedContingents` beside the leader's lift
 *  (CCODE-406), so strength, threat and a clash read it with no new argument, and the STORED contingent is never changed — a lift
 *  written back would compound. Pure. */
export function kitLift(c) {
  const heads = Math.max(0, num(c?.n, 0));
  const kit = c?.kit && typeof c.kit === "object" ? Object.values(c.kit).filter(Boolean) : [];
  if (!heads || !kit.length) return c;
  const q = kit.reduce((a, k) => a + (Math.min(heads, Math.max(0, num(k.n, 0))) / heads) * Math.max(0, num(k.q, 0)), 0);
  return { ...c, quality: Math.max(0, num(c.quality, 1)) + Math.round(q * 1000) / 1000 };
}

/** What a unit's hands carry, summed by kind across its contingents — never more of a kind than there are heads to carry it. Pure. */
/* ═════ A LEVY IS SPLIT AND COMBINED, AND NOBODY IS GIVEN A NAME ═════
 *
 * ⛔ ERIK: *"The raised hands need to be individual units I can apply to various tasks (split or combined)."*
 * ⛔ ERIK, overruling the PO's first answer: *"I don't want raised hands or soldiers to have names in general. Not even
 * when they get assigned to a job."* ⛑ So these two functions mint NOTHING. No name pool is read, no registry person is
 * made, and a split unit is described by what it IS — a hand, from somewhere, of some quality, good at something.
 * Only the story can turn one into a person, through the GM's ordinary npc write.
 */

/** ⛑ WHAT A LEVY ROW SAYS WHEN IT HAS NO NAME — "3 hands · raised at Millbrook · quality 2 · good at clearing".
 *  ⚠️ A NAMED CONTINGENT IS NOT ONE OF THESE and answers its own name, because the whole point of the rule is that the
 *  two are different kinds of row. PURE. */
export function unitLabel(cg, { locations = null, holdings = null, nameOf = null } = {}) {
  if (!cg) return "";
  if (cg.npcId) return String(nameOf ? nameOf(cg.npcId) : (cg.what || cg.npcId));
  const n = Math.max(0, num(cg.n, 0));
  const noun = cg.kind ? String(cg.kind) : (n === 1 ? "hand" : "hands");
  const bits = [`${n} ${noun}`];
  if (cg.from) {
    const where = (holdings || []).find(h => h && h.id === cg.from)?.name
      || locations?.[cg.from]?.name || null;
    if (where) bits.push(`raised at ${where}`);
  }
  if (num(cg.quality, 0) > 0) bits.push(`quality ${num(cg.quality, 1)}`);
  const does = (Array.isArray(cg.does) ? cg.does : []).filter(x => String(x) !== "MARTIAL");
  if (does.length) bits.push(`good at ${does.map(x => String(x).toLowerCase()).join(", ")}`);
  return bits.join(" · ");
}

/** ✅ AEVI, B0 (2026-10-09, from Erik in play: *"I don't see a clear way to add people to my band"*): *"Fold the hands into one line.
 *  For example, '26 hands from five holds · quality 1 · harm'. The per-pile tools (Outfit, Split, Combine) open from that line."*
 *  ⛔ CCODE-724 · MEASURED: each pile of hands drew a row of six controls, so with five piles the band's own buttons began about
 *  2,400 px down a 2,600 px page. ⛑ What the piles ARE, summed: how many, what they are called when every pile is called the same
 *  thing, how many holds they were raised at (the hold's name when it is one), their quality (a range when they differ) and what
 *  they are good at. Named people are not hands and are not counted. PURE. */
const COUNT_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
export function handsLine(contingents, { locations = null, holdings = null } = {}) {
  const piles = (Array.isArray(contingents) ? contingents : []).filter((c) => c && !c.npcId && num(c.n, 0) > 0);
  if (!piles.length) return "";
  const n = piles.reduce((a, c) => a + num(c.n, 0), 0);
  const kinds = [...new Set(piles.map((c) => (c.kind ? String(c.kind) : "")))];
  const noun = kinds.length === 1 && kinds[0] ? kinds[0] : (n === 1 ? "hand" : "hands");
  const bits = [`${n} ${noun}`];
  const froms = [...new Set(piles.map((c) => c.from).filter(Boolean))];
  if (froms.length === 1) {
    const where = (holdings || []).find((h) => h && h.id === froms[0])?.name || locations?.[froms[0]]?.name || null;
    if (where) bits[0] += ` from ${where}`;
  } else if (froms.length > 1) bits[0] += ` from ${COUNT_WORDS[froms.length] || froms.length} holds`;
  const qs = piles.map((c) => num(c.quality, 0)).filter((q) => q > 0);
  if (qs.length) { const lo = Math.min(...qs), hi = Math.max(...qs); bits.push(lo === hi ? `quality ${lo}` : `quality ${lo}–${hi}`); }
  const does = [...new Set(piles.flatMap((c) => (Array.isArray(c.does) ? c.does : [])).filter((x) => String(x) !== "MARTIAL").map((x) => String(x).toLowerCase()))];
  if (does.length) bits.push(does.join(", "));
  // ⛑ how many groups, only when it says something the holds did not: two piles from one hold (a split) are "two groups"
  if (piles.length > Math.max(1, froms.length)) bits.push(`${COUNT_WORDS[piles.length] || piles.length} groups`);
  return bits.join(" · ");
}

/** ⛔ SPLIT A LEVY — peel `take` heads off into a row of their own, so they can be sent somewhere else.
 *
 *  ⚠️ IT NAMES NOBODY. The new row carries the same quality, the same verbs, the same ward and the place they were
 *  raised, and no name at all; Erik ruled that explicitly and twice.
 *  ⚠️ AND THE KIT DIVIDES RATHER THAN DUPLICATING. `kit` is `{ gear: { n } }` clamped by the contingent's own `n`, so
 *  splitting without dividing it would have handed the same swords to both halves — ten hands with ten swords split into
 *  one and nine would have carried eleven.
 *  → { ok, index, from, to } or { ok: false, why }. Mutates the band. */
export function splitContingent(band, index, { take = 1 } = {}) {
  const list = Array.isArray(band?.contingents) ? band.contingents : null;
  const cg = list?.[index];
  if (!cg) return { ok: false, why: "no such group" };
  if (cg.npcId) return { ok: false, why: "they are one person already" };
  const have = Math.max(0, Math.round(num(cg.n, 0)));
  const n = Math.max(1, Math.round(num(take, 1)));
  if (have < 2) return { ok: false, why: "there is only one of them" };
  if (n >= have) return { ok: false, why: `there are only ${have} — take fewer` };

  // ⛑ the kit goes with the people, up to what the split takes and never more than exists
  const kit = {};
  const keptKit = {};
  for (const [key, k] of Object.entries(cg.kit || {})) {
    const held = Math.min(Math.max(0, num(k?.n, 0)), have);
    const goes = Math.min(n, held);
    if (goes > 0) kit[key] = { ...k, n: goes };
    if (held - goes > 0) keptKit[key] = { ...k, n: held - goes };
  }
  const piece = { ...cg, n, ...(Object.keys(kit).length ? { kit } : {}) };
  if (!Object.keys(kit).length) delete piece.kit;
  const rest = { ...cg, n: have - n, ...(Object.keys(keptKit).length ? { kit: keptKit } : {}) };
  if (!Object.keys(keptKit).length) delete rest.kit;

  list.splice(index, 1, rest, piece);
  band.count = list.reduce((a, x) => a + Math.max(0, num(x?.n, 0)), 0);
  return { ok: true, index: index + 1, from: have, to: [have - n, n],
    said: `${n} of the ${have} stand apart now. Nobody is named — they are ${unitLabel(piece)}.` };
}

/** ⛑ WHAT FOLDING TWO GROUPS TOGETHER WOULD COST, before anybody does it. → { alike, loses: […] }. PURE.
 *  ⚠️ A CONTINGENT IS UNIFORM BY CONSTRUCTION — one `n`, one quality, one list of verbs — so merging two unlike ones
 *  MUST lose something, and the player should read what before they press it rather than after. */
export function combineCost(x, y) {
  if (!x || !y) return { alike: false, loses: ["there is nothing to fold"] };
  const loses = [];
  const qx = num(x.quality, 1), qy = num(y.quality, 1);
  if (qx !== qy) loses.push(`they all drop to quality ${Math.min(qx, qy)}`);
  const vx = [...(x.does || [])].sort(), vy = [...(y.does || [])].sort();
  const lostVerbs = [...new Set([...vx, ...vy])].filter(v => !(vx.includes(v) && vy.includes(v)));
  if (lostVerbs.length) loses.push(`only what they all do is kept (${lostVerbs.map(v => String(v).toLowerCase()).join(", ")} goes)`);
  const wx = [...(x.wards || [])].sort(), wy = [...(y.wards || [])].sort();
  const lostWards = [...new Set([...wx, ...wy])].filter(w => !(wx.includes(w) && wy.includes(w)));
  if (lostWards.length) loses.push(`a ward only some of them carry stops protecting the group (${lostWards.join(", ")})`);
  if (String(x.kind || "") !== String(y.kind || "")) loses.push("they stop being one named kind");
  // ⛔ `from` IS NOT DECORATION — `quarteringOf` reads it to decide which hold houses them, and a group with none is
  // HOMELESS and boarded at a crystal a head a pass. Measured in play: folding 3 into 10 made all thirteen homeless at
  // 13 a pass, a tax the player never asked for. So the LARGER part's home is kept and the row says so, rather than
  // nulling a field whose absence costs money.
  if (String(x.from || "") !== String(y.from || "")) {
    const big = num(x.n, 0) >= num(y.n, 0) ? x : y;
    loses.push(big.from
      ? `they are all counted as raised where the larger part was, and are quartered there`
      : `no hold keeps them, so they must be boarded`);
  }
  return { alike: loses.length === 0, loses };
}

/** ⛔ …AND COMBINE TWO GROUPS, which is the other half of Erik's *"split or combined"* — and, 2026-10-01, *"make sure
 *  you add a way to merge hands as well as split them."*
 *
 *  ⚠️ IT USED TO REFUSE ANYTHING NOT ALIKE, and he would never have seen it: all five levies in his save are raised at
 *  DIFFERENT holds, so the control only appeared after he had split something. A merge you can only reach by undoing a
 *  split is not a merge.
 *  ⛑ SO UNLIKE GROUPS FOLD TOO, AND EVERY LOSS GOES DOWNWARD: the LOWER quality, because merging may never conjure; the
 *  verbs and wards they ALL share, because claiming the whole group can do what half of them can is a lie a fight would
 *  then act on; and no single place raised them. The kit sums — the gear is still there.
 *  ⛔ A PERSON IS STILL NEVER FOLDED IN: a named contingent is one row for a reason.
 *  → { ok, index, lost } or { ok: false, why }. Mutates the band. */
export function combineContingents(band, a, b) {
  const list = Array.isArray(band?.contingents) ? band.contingents : null;
  const x = list?.[a], y = list?.[b];
  if (!x || !y || a === b) return { ok: false, why: "pick two different groups" };
  if (x.npcId || y.npcId) return { ok: false, why: "a person is not a group to fold in" };

  const cost = combineCost(x, y);
  const keepBoth = (p, q) => [...(p || [])].filter(v => (q || []).includes(v));
  const kit = {};
  for (const src of [x, y]) for (const [key, k] of Object.entries(src.kit || {})) {
    const held = Math.min(Math.max(0, num(k?.n, 0)), Math.max(0, num(src.n, 0)));
    if (!held) continue;
    kit[key] = kit[key] ? { ...kit[key], n: num(kit[key].n, 0) + held } : { ...k, n: held };
  }
  const merged = {
    ...x,
    n: Math.max(0, num(x.n, 0)) + Math.max(0, num(y.n, 0)),
    // ⛔ DOWNWARD, ALWAYS. A merge that raised anybody's quality or claimed a verb half of them lack would be
    // conjuring, and the fight reads these fields as the truth about the group.
    quality: Math.min(num(x.quality, 1), num(y.quality, 1)),
    does: keepBoth(x.does, y.does).length ? keepBoth(x.does, y.does) : ["MARTIAL"],
    wards: keepBoth(x.wards, y.wards),
    kind: String(x.kind || "") === String(y.kind || "") ? (x.kind || null) : null,
    // ⛔ THE LARGER PART'S HOME, not null. `quarteringOf` reads `from` to decide which hold houses them; nulling it
    // made the whole merged group homeless and charged board, which is a penalty nobody asked for. Keeping the home of
    // the larger part is the one answer that is nearly true and does not cost the player money for tidying up.
    from: String(x.from || "") === String(y.from || "") ? (x.from || null)
      : ((num(x.n, 0) >= num(y.n, 0) ? x.from : y.from) || null),
    crafts: keepBoth(x.crafts, y.crafts),
    ...(Object.keys(kit).length ? { kit } : {}),
  };
  if (!Object.keys(kit).length) delete merged.kit;
  // ⛑ the sentence on the row follows what actually happened, rather than a stored label that would go stale
  if (!merged.kind && !merged.from) delete merged.what;
  const lo = Math.min(a, b), hi = Math.max(a, b);
  list.splice(hi, 1);
  list.splice(lo, 1, merged);
  band.count = list.reduce((acc, z) => acc + Math.max(0, num(z?.n, 0)), 0);
  return { ok: true, index: lo, lost: cost.loses,
    said: cost.alike
      ? `They stand together again — ${unitLabel(merged)}.`
      : `They stand together now — ${unitLabel(merged)}. ${cost.loses.join("; ")}.` };
}

export function kitSummary(contingents) {
  const by = new Map();
  for (const c of contingents || []) for (const k of Object.values(c?.kit || {})) {
    if (!k?.gear) continue;
    const n = Math.min(Math.max(0, num(k.n, 0)), Math.max(0, num(c.n, 0)));
    const cur = by.get(k.gear) || { gear: k.gear, one: k.one || k.gear, many: k.many || k.gear, n: 0 };
    cur.n += n;
    by.set(k.gear, cur);
  }
  return [...by.values()].filter(x => x.n > 0);
}

export function bandCan(band) {
  const out = new Set();
  for (const c of contingentsOf(band)) if (c.n > 0) for (const d of [...c.does, ...kitGives(c)]) out.add(d);   // CCODE-445: and what their kit gives
  return [...out];
}

/** ⛔ CCODE-404 (Erik: "Recruiting into the band next please. I want to have a source of workers and guards as well as a way to raise
 *  geneal troops… on the way to having a legion.") — PUTTING SOMEBODY IN A UNIT.
 *
 *  ⚑ MEASURED FIRST, and almost all of it was already here: `raiseBand`, `contingentsOf`, `unitComposition`, `bandStrength`,
 *  `bandThreat`, `bandGaps`, `legionClash` and `bloodBand` are written and calibrated. What did not exist was any way for a PLAYER to
 *  put a person or a body of hands into one — `raiseBand` had exactly one caller, a GM op, and `contingentsOf`, `unitComposition` and
 *  `bandGaps` had NO caller outside the tests. Silas has commanded a band of six since day 16, with one gap costing him 1.4× losses,
 *  and no screen has ever said either thing.
 *
 *  ⚠️ IT WRITES CONTINGENTS, NEVER `count`. A flat `{count, quality}` band reads as one martial contingent by `contingentsOf`'s own
 *  fallback, so the first recruit into a flat band must MAKE that implicit contingent real before adding beside it — otherwise the
 *  people already in it vanish the moment somebody joins. ⛔ That is the whole reason this lives here rather than in the caller.
 *
 *  ⚠️ AND A PERSON IS ONE PERSON. `n` is forced to 1 for a named recruit, and the same `npcId` cannot stand in one unit twice;
 *  whether they stand in ANOTHER unit is the caller's question, because only the caller can see the other units. Pure. */
export function addContingent(band, spec = {}) {
  if (!band || typeof band !== "object") return { ok: false, why: "no such unit" };
  const npcId = spec.npcId ? String(spec.npcId) : null;
  const n = npcId ? 1 : Math.max(0, Math.round(num(spec.n, 0)));
  if (!n) return { ok: false, why: "nobody to add" };
  const quality = Math.max(1, Math.round(num(spec.quality, 1)));
  const wards = [...new Set((Array.isArray(spec.wards) ? spec.wards : []).map(String).filter(Boolean))];
  const crafts = [...new Set((Array.isArray(spec.crafts) ? spec.crafts : []).map(String).filter(Boolean))];
  // ⛔ CCODE-409 — A WARD IS PROTECTION, so a contingent that brings one PROTECTS: that is the whole mechanical meaning a ward has at
  // this scale, and it is what lifts `bandGaps`' unwarded 1.4× off a formation. ⚠️ Written into `does` explicitly rather than inferred
  // by every reader, so the stored contingent says what it does and no reader has to remember to look at `wards` as well.
  const does = [...new Set([...(Array.isArray(spec.does) ? spec.does : ["HARM", "MARTIAL"]).map(String), ...(wards.length ? ["PROTECT"] : [])].filter(Boolean))];
  if (!does.length) return { ok: false, why: "nothing they do" };
  // ⛔ THE IMPLICIT CONTINGENT IS MADE REAL FIRST — see the note above.
  if (!Array.isArray(band.contingents) || !band.contingents.length) {
    const had = Math.max(0, Math.round(num(band.count, 0)));
    band.contingents = had ? [{ n: had, quality: Math.max(1, Math.round(num(band.quality, 1))),
      does: ["HARM", "MARTIAL"], what: band.name || null }] : [];
  }
  if (npcId && band.contingents.some(c => c && c.npcId === npcId)) return { ok: false, why: "they already stand in it" };
  const c = { n, quality, does, ...(spec.what ? { what: String(spec.what).slice(0, 80) } : {}),
    ...(npcId ? { npcId } : {}), ...(spec.from ? { from: String(spec.from) } : {}),
    ...(spec.kind ? { kind: String(spec.kind).trim().slice(0, 32) } : {}),
    ...(wards.length ? { wards } : {}), ...(crafts.length ? { crafts } : {}) };
  band.contingents = [...band.contingents, c];
  // ⚠️ `count` IS THE STORED COPY OF A DERIVED VALUE, and `unitsOf` already prefers the derived head for exactly that reason. It is
  // kept in step here anyway, because `raiseBand` wrote it and an authored band may still carry it — a stale one would be read by
  // anything that has not been moved over yet.
  band.count = band.contingents.reduce((a, x) => a + Math.max(0, num(x?.n, 0)), 0);
  return { ok: true, band, contingent: c };
}

/** ⛔ CCODE-409 (Erik: "cavalry and archers... that type of thing... a dragon") — SAY WHAT A CONTINGENT IS. A kind is a LABEL over the
 *  parts, on his choice of the two shapes offered: `kind: "archers"` is bookkeeping, and everything mechanical comes from the families,
 *  wards and crafts it carries. So "archers" is HARM at reach because their crafts reach, and "cavalry" is MOVE and HARM because they
 *  carry both — never because of the word. ⚠️ Nothing here can make a contingent bigger or better: `n`, `quality`, `npcId` and `from`
 *  are not editable, because relabelling hands is a description and resizing them would be conjuring. Pure over the band. */
export function editContingent(band, index, patch = {}) {
  if (!band || !Array.isArray(band.contingents)) return { ok: false, why: "no such unit" };
  const i = Math.round(num(index, -1));
  const cur = band.contingents[i];
  if (!cur) return { ok: false, why: "no such contingent" };
  const next = { ...cur };
  if ("kind" in patch) { const k = String(patch.kind || "").trim().slice(0, 32); if (k) next.kind = k; else delete next.kind; }
  if (Array.isArray(patch.wards)) { const w = [...new Set(patch.wards.map(String).filter(Boolean))]; if (w.length) next.wards = w; else delete next.wards; }
  if (Array.isArray(patch.crafts)) { const k = [...new Set(patch.crafts.map(String).filter(Boolean))]; if (k.length) next.crafts = k; else delete next.crafts; }
  if (Array.isArray(patch.does)) next.does = [...new Set(patch.does.map(String).filter(Boolean))];
  if ((next.wards || []).length && !next.does.includes("PROTECT")) next.does = [...next.does, "PROTECT"];   // a ward is protection
  if (!next.does.length) return { ok: false, why: "they have to do something" };
  band.contingents = band.contingents.map((c, j) => (j === i ? next : c));
  return { ok: true, band, contingent: next };
}

/** ⛔ HOW MANY ANONYMOUS HEADS IN THIS UNIT WERE RAISED AT THAT PLACE. The bound on mustering is the place's own authored capacity, so
 *  the bound has to be checkable again later — which means the heads must remember where they came from. ⚠️ Named people are not
 *  counted: a person who works for you is not a head of capacity, they are a person who agreed. Pure. */
export function musteredFrom(band, holdingId) {
  if (!band || !holdingId) return 0;
  const want = String(holdingId);
  return contingentsOf(band).reduce((a, c) => a + (!c.npcId && String(c.from || "") === want ? Math.max(0, num(c.n, 0)) : 0), 0);
}

/** ⚠️ WHAT THEY ARE WORTH. Count × quality across the contingents, times the condition multiplier — a
 *  worn band is the same people, slower and warier, so condition multiplies rather than subtracting. */
export function bandStrength(band, { cfg = {} } = {}) {
  const mult = { fresh: 1, blooded: num(cfg.bloodedMult, 0.9), worn: num(cfg.wornMult, 0.7), broken: num(cfg.brokenMult, 0.3) };
  const m = num(mult[String(band?.condition || "fresh")], 1);
  const cs = contingentsOf(band);
  const count = cs.reduce((a, c) => a + c.n, 0);
  const raw = cs.reduce((a, c) => a + c.n * c.quality, 0);
  return { count, quality: count ? (raw / count) * m : 0, effective: Math.round(raw * m),
    can: bandCan(band), contingents: cs.length };
}

/** ⛔ WHAT THEY ADD UP TO, IN THE GAME'S OWN UNITS. `threatBand` is relative by construction — the same
 *  company is a real fight at level 5 and beneath notice at level 20 — so a band's threat is read AGAINST
 *  someone. ⚠️ THAT IS THE POINT: "what threat level do they add up to" has no absolute answer, and
 *  inventing one here would be a second ladder disagreeing with the first.
 *
 *  ⚠️ SQUARE ROOT, for the same reason the melee compression uses one: doubling a body of people does not
 *  double what it can do to ONE CHARACTER — it doubles what it can do to another body of people. A linear
 *  read would make a hundred militia strictly more dangerous to a hero than any single foe. */
export function bandThreat(band, { cfg = {} } = {}) {
  const st = bandStrength(band, { cfg });
  return { power: Math.round(Math.sqrt(Math.max(0, st.effective)) * num(cfg.bandThreatScale, 6)),
    effective: st.effective, can: st.can };
}

/** ⛔ WHAT THEY CANNOT DO, AND WHAT IT COSTS — the consequence that earns the extra field. Erik: "are they
 *  mixed units so they can attack ranged and ward and heal, or are they all cavalry?"
 *
 *  ⚠️ THREE GAPS, EACH WITH ONE CONSEQUENCE, AND NO MORE THAN THAT. A wargame's worth of unit types would
 *  buy detail nobody reads; three answerable questions buy a decision about who to recruit.
 *    · no RESTORE → losses do not come back between clashes. You bleed permanently.
 *    · no PROTECT → the same tide takes more of them.
 *    · no KNOW    → nobody reads the ground, so they meet what comes as it comes. */
export function bandGaps(band, { cfg = {} } = {}) {
  const can = new Set(bandCan(band));
  const gaps = [];
  if (!can.has("RESTORE")) gaps.push({ missing: "RESTORE", effect: "lossesArePermanent",
    why: "nobody mends them — what this costs, it costs for good" });
  if (!can.has("PROTECT")) gaps.push({ missing: "PROTECT", effect: "lossMultiplier",
    value: num(cfg.unwardedLossMult, 1.4), why: "nothing shields them — the same tide takes more of them" });
  if (!can.has("KNOW")) gaps.push({ missing: "KNOW", effect: "blindToTheField",
    why: "nobody is reading the ground — they meet what comes as it comes" });
  return gaps;
}

/* ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
 * CCODE-405 — THE LEGION. Erik's ruling, in his own words: "They keep their identity. And they gain a legion tag... which legion are
 * they in. Where is the legion located... is it camped or dispersed to forage in the region… Soldiers cost to call together for a
 * campaign or mission... but you should be able to build the legion (identify who and how many from where) without incurring the cost."
 *
 * ⛑ AND THE CONTAINER WAS ALREADY DECIDED, by `fellowship.js`'s own header on his 2026-09-12 ruling: "A legion is a UNIT WHOSE
 * CONTINGENTS ARE THE CONTINGENTS OF SEVERAL BANDS, with `formedFrom` naming them… I HAVE NOT BUILT THE FORMING." `unitsOf` has
 * carried `formedFrom` since, marked EMPTY TODAY. So a legion lives in `character.bands` beside the bands — it IS a unit — and
 * nothing needed a new home.
 *
 * ⛔ THE PARTS KEEP THEIR PEOPLE, WHICH IS WHAT "THEY KEEP THEIR IDENTITY" HAS TO MEAN MECHANICALLY. A legion owns NO contingents of
 * its own; its strength, make-up and gaps are RESOLVED from its parts at read time. That is not a stylistic choice:
 *   · two copies of one contingent would double-count every head in every clash;
 *   · and `bloodBand` is pure — it returns a new unit — so losses stored on a legion would never reach the bands that took them.
 * ⚠️ Therefore losses are apportioned to the PARTS (`bloodUnit`), and each part bleeds under ITS OWN gaps: a band with no shieldwall
 * loses more inside the legion than the one standing beside it, which is the composition decision surviving at the larger scale.
 *
 * ⛔ AND A UNIT ON PAPER IS NOT A UNIT IN THE FIELD. "Build the legion without incurring the cost" makes that a state, not a policy:
 * an uncalled unit is a plan — who and how many, from where — and it is nowhere, costs nothing and cannot be given a posture. Calling
 * it is the moment it becomes real, and the moment it is paid for.
 * ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */

/** ⚑ WHERE A CALLED UNIT STANDS. Erik: "is it camped or dispersed to forage in the region." Two postures, because he named two, and
 *  each is a real trade the engine can already express: concentrated and fed from the purse, or spread out and living off the ground. */
export const UNIT_POSTURES = ["camped", "dispersed"];

/** ⛔ CCODE-406 (Erik) — "Legions have commanders and unit captains. Those positions should grant bonuses... like a scaled up band."
 *  A band's leader is its CAPTAIN; a legion's is its COMMANDER. His words, and they are stored under his words so the GM narrates
 *  them correctly. `"player"` means the character themself, who is the commander of most things they raise.
 *
 *  ⛔ AND THE BONUS IS LEVEL-BASED ON HIS RULING: "Build level based for now and crafts can add to it later... or decrease it if
 *  opposing." ⚑ IT IS NOT A NEW LADDER: `contingentsFromPeople` already rates a person at `1 + floor(level/10)` — "DELIBERATELY FLAT.
 *  A level-27 smith is worth three soldiers, not twenty-seven" — so a leader's bonus is that same step without the base, which makes a
 *  level-35 captain +3 and a level-9 captain +0. ⚠️ Content-dialled (`leaderStep`), so it is Erik's to move without an engine change.
 *
 *  ⬜ THE SEAM HE NAMED, LEFT OPEN AND NOT FAKED: crafts add to this later, or subtract when the craft is an OPPOSING commander's.
 *  There is no parameter for it yet, because a parameter nothing fills is a reader with no writer and reads to the next author as a
 *  built system. When the commander line exists (`the_gathering`, `raise_banner`, `lead_the_line`, `command_field` — Aevi's request,
 *  still unauthored), the craft term is added HERE and every consumer below picks it up unchanged.
 *  ⚠️ AND OPPOSITION ALREADY BITES WITHOUT IT: both sides' bonuses ride in the strengths `legionClash` compares, so a commander facing
 *  a better commander is already worse off — what the crafts will add is a bonus that reaches ACROSS, not the fact of opposition. */
export const LEADER_ROLE = { legion: "commander", band: "captain" };
export function leaderOf(unit) {
  if (!unit) return null;
  const isLegion = Array.isArray(unit.formedFrom) && unit.formedFrom.length > 0;
  const id = isLegion ? unit.commander : unit.captain;
  return id ? { id: String(id), role: isLegion ? "commander" : "captain" } : null;
}

/** What that position is worth, from the leader's level alone. Returns 0 with no leader, no level, or no lookup — a bonus nobody can
 *  price is not a bonus. `levelOf` is INJECTED because this file has no imports and must not gain any. Pure. */
export function leaderBonusOf(unit, { levelOf = null, cfg = {} } = {}) {
  const who = leaderOf(unit);
  if (!who || typeof levelOf !== "function") return 0;
  const step = Math.max(1, num(cfg.leaderStep, 10));
  const lvl = num(levelOf(who.id), 0);
  const ladder = Math.max(0, Math.floor(lvl / step));
  // ⛔ AND A LEADER CAN AT MOST DOUBLE WHAT HE ALREADY HAS. ⚑ MEASURED BEFORE CAPPING IT: an uncapped ladder took a band of six at
  // quality 2 from 12 effective to 30 under a level-35 captain, and this file's own idiom for a LARGE effect is 1.4× (`unwardedLossMult`)
  // — so a 2.5× swing from one appointment was out of scale with everything around it, and a bigger swing than the shield wall.
  // ⚠️ THE CEILING IS THE UNIT'S OWN QUALITY, not a constant I picked: a commander makes the most of the troops he has and cannot make
  // raw hands into veterans. It scales with the unit, needs no invented number, and states as one sentence.
  // ⬜ The crafts Erik named are what will reach PAST this ceiling — which is what makes them worth authoring.
  const cs = contingentsOf(unit);
  const heads = cs.reduce((a, c) => a + Math.max(0, num(c.n, 0)), 0);
  const base = heads ? Math.floor(cs.reduce((a, c) => a + Math.max(0, num(c.n, 0)) * Math.max(0, num(c.quality, 1)), 0) / heads) : 1;
  return Math.max(0, Math.min(ladder, Math.max(1, base)));
}

/** The bands a unit is formed from, in the order it names them. ⚠️ A missing part is skipped rather than faked — a legion whose band
 *  was disbanded elsewhere is smaller, not broken. Pure. */
export function legionParts(bands, unit) {
  const from = Array.isArray(unit?.formedFrom) ? unit.formedFrom.map(String) : [];
  if (!from.length) return [];
  const by = new Map((bands || []).filter(b => b && b.id).map(b => [String(b.id), b]));
  return from.map(id => by.get(id)).filter(Boolean);
}

/** ⛔ A UNIT'S CONTINGENTS, RESOLVED: its own, plus every part's. This is the one reader every consumer of strength, threat,
 *  composition and gaps must go through for a legion, because the legion stores none of its own. Pure. */
export function resolvedContingents(bands, unit, { levelOf = null, cfg = {} } = {}) {
  // ⛔ CCODE-406 — THE LEADER'S BONUS RIDES IN THE CONTINGENTS' QUALITY, and that is deliberate: `bandStrength`, `bandThreat`,
  // `unitComposition` and `legionClash` all read contingents, so every one of them picks the bonus up without gaining a parameter
  // somebody can forget to pass. ⚠️ A bonus delivered as a new argument to four readers is four chances to ship it half-wired, which
  // is the defect this project finds most often (CCODE-402 was exactly that, one level up).
  const lift = (cs, by) => (by > 0 ? cs.map(c => ({ ...c, quality: Math.max(0, num(c.quality, 1)) + by })) : cs);
  const parts = legionParts(bands, unit);
  // ⛔ CCODE-877 — A PERSON STANDING IN A UNIT IS AS GOOD AS THEY ARE TODAY, by the band's own rule (`1 + floor(level / 10)`, the way
  // `contingentsFromPeople` turns a level into a quality). The stored figure was a photograph, and `standInBand` photographed the LEVEL:
  // Marrow, level 64, stood in Silas's band at quality 63. With `levelOf` handed in, the stored figure is only the fallback.
  // ⚠️ A PERSON IS ONE: a pile of hands that names where it came from is still a pile, and keeps the quality it was raised at.
  const named = (cs) => (typeof levelOf === "function" ? cs.map(c => { if (!c?.npcId || num(c.n, 1) > 1) return c; const l = num(levelOf(c.npcId), 0); return l > 0 ? { ...c, quality: 1 + Math.floor(l / 10) } : c; }) : cs);
  const kitted = (cs) => named(cs).map(c => kitLift(c));   // ⛔ CCODE-445: what they carry rides the quality too, part by part, before any leader's lift
  if (!parts.length) return lift(kitted(contingentsOf(unit)), leaderBonusOf(unit, { levelOf, cfg }));
  // ⚑ "LIKE A SCALED UP BAND": each part is lifted by its OWN captain, and the whole formation again by the legion's commander — so a
  // legion of well-captained bands under a good commander is worth more than the same heads under nobody, at both scales.
  const commander = leaderBonusOf(unit, { levelOf, cfg });
  const own = Array.isArray(unit?.contingents) && unit.contingents.length ? kitted(contingentsOf(unit)) : [];
  const fromParts = parts.flatMap(p => lift(kitted(contingentsOf(p)), leaderBonusOf(p, { levelOf, cfg })));
  return lift([...own, ...fromParts], commander);
}

/** ⛔ A UNIT-SHAPED OBJECT CARRYING THE RESOLVED CONTINGENTS, so `bandStrength`, `bandThreat`, `unitComposition` and `bandGaps` read a
 *  legion without a single one of them changing — which is exactly what the design claimed and is worth holding it to. Pure. */
export function resolvedUnit(bands, unit, opts = {}) {
  return unit ? { ...unit, contingents: resolvedContingents(bands, unit, opts) } : unit;
}

/** ⛔ FORM ONE. The parts stay in `character.bands` and gain `inLegion` — Erik's "legion tag... which legion are they in" — and the
 *  legion is a unit with `formedFrom` and no contingents of its own.
 *  ⚠️ IT COSTS NOTHING AND IT IS NOWHERE, on his ruling: building the legion is identifying who and how many from where. A place and
 *  a posture arrive with the CALL. Refuses a band that already stands in another legion, and a legion of nothing. Pure over `bands`. */
export function formLegion(bands, { id, name = null, from = [], day = 0 } = {}) {
  const list = Array.isArray(bands) ? bands : [];
  if (!id) return { ok: false, why: "a legion needs a name to be called by" };
  if (list.some(b => b && String(b.id) === String(id))) return { ok: false, why: `${name || id} already stands` };
  const want = [...new Set((from || []).map(String))];
  const parts = want.map(w => list.find(b => b && String(b.id) === w)).filter(Boolean);
  if (parts.length < 2) return { ok: false, why: "a legion is formed from two or more bands" };
  const taken = parts.filter(p => p.inLegion);
  if (taken.length) return { ok: false, why: `${taken.map(p => p.name || p.id).join(" and ")} already stand${taken.length === 1 ? "s" : ""} in a legion` };
  const held = parts.filter(p => Array.isArray(p.formedFrom) && p.formedFrom.length);
  if (held.length) return { ok: false, why: "a legion cannot be formed from another legion" };
  const legion = { id: String(id), name: name || String(id), formedFrom: parts.map(p => String(p.id)),
    condition: "fresh", raisedDay: num(day, 0), losses: 0, posture: null, locationId: null, called: null };
  const next = list.map(b => (parts.includes(b) ? { ...b, inLegion: String(id) } : b));
  return { ok: true, bands: [...next, legion], legion };
}

/** ⛔ CCODE-406 — APPOINT ONE. ⚠️ A LEADER MUST BE SOMEBODY WHO IS ACTUALLY THERE: the player, or a person standing in the unit (for a
 *  legion, in any of its bands). A commander who is not with the formation is a bonus from nowhere, and `levelOf` would price a
 *  stranger. `null` clears the position. Pure over `bands`. */
export function setUnitLeader(bands, id, npcId) {
  const list = Array.isArray(bands) ? bands : [];
  const i = list.findIndex(b => b && String(b.id) === String(id));
  if (i < 0) return { ok: false, why: "no such unit" };
  const unit = list[i];
  const isLegion = Array.isArray(unit.formedFrom) && unit.formedFrom.length > 0;
  const field = isLegion ? "commander" : "captain";
  if (npcId == null) return { ok: true, unit: { ...unit, [field]: null }, bands: list.map((b, j) => (j === i ? { ...b, [field]: null } : b)) };
  const who = String(npcId);
  const standing = new Set(resolvedContingents(list, unit).map(c => c.npcId).filter(Boolean).map(String));
  if (who !== "player" && !standing.has(who)) return { ok: false, why: "a leader has to be one of the people standing in it" };
  const next = { ...unit, [field]: who };
  return { ok: true, unit: next, role: field, bands: list.map((b, j) => (j === i ? next : b)) };
}

/** ⛔ AND TAKING IT APART RELEASES THEM WHOLE — their people, their condition and their losses were never moved, so there is nothing
 *  to restore. That is the other half of "they keep their identity". Pure over `bands`. */
export function disbandLegion(bands, id) {
  const list = Array.isArray(bands) ? bands : [];
  const legion = list.find(b => b && String(b.id) === String(id) && Array.isArray(b.formedFrom) && b.formedFrom.length);
  if (!legion) return { ok: false, why: "no such legion" };
  const parts = new Set(legion.formedFrom.map(String));
  return { ok: true, why: `${legion.name} stands down — ${parts.size} bands, as they were`,
    bands: list.filter(b => b !== legion).map(b => (parts.has(String(b.id)) ? (({ inLegion, ...rest }) => rest)(b) : b)) };
}

/** ⛔ WHAT CALLING THEM COSTS. Erik: "Soldiers cost to call together for a campaign or mission." ⚠️ HE DID NOT GIVE A NUMBER, so this
 *  does not invent one: it reads `callCostPerHead` where a martial rule authors it, and otherwise falls back to the ALREADY AUTHORED
 *  `wagePerHand` (3) on the stated reason that a soldier called for a campaign is paid what a hand asked to come and work is paid.
 *  `authored` says which it used, so a screen can say so and Aevi can overrule it with one number. Pure. */
export function callCostOf(bands, unit, { cfg = {}, wagePerHand = null, trainedAt = null } = {}) {
  const heads = resolvedContingents(bands, unit).reduce((a, c) => a + Math.max(0, num(c.n, 0)), 0);
  const authored = Number.isFinite(Number(cfg.callCostPerHead));
  const base = authored ? Math.max(0, num(cfg.callCostPerHead, 0)) : Math.max(0, num(wagePerHand, 0));
  // ⛔ CCODE-430 (SNG-627 `training`): CALLED WHERE THEY CAN BE WORKED UP, THEY COST LESS. `trainedCallMult` is the dial — ⚠️ UNAUTHORED, so
  // three-quarters stands in and SAYS it stands in (4 a head becomes 3): Erik said "perhaps at less cost" and gave no number.
  const multAuthored = Number.isFinite(Number(cfg.trainedCallMult));
  const mult = multAuthored ? Math.max(0, Math.min(1, Number(cfg.trainedCallMult))) : 0.75;
  const perHead = trainedAt ? Math.max(0, Math.round(base * mult)) : base;
  return { heads, perHead, total: heads * perHead, authored,
    trained: trainedAt ? { where: trainedAt.where || null, feature: trainedAt.feature || null, was: base, mult, multAuthored } : null,
    why: authored ? "the martial rules set what a head costs to call"
      : "no martial rule sets this yet — a called head is paid what a working hand is paid" };
}

/** ⛔ CALL THEM TOGETHER: the moment a plan becomes a unit in the field. It takes a PLACE and a POSTURE because that is what being in
 *  the field means, and it refuses a posture the rules do not name. ⚠️ The cost is charged by the CALLER, which holds the purse — this
 *  records what was paid so the receipt is on the unit and not only in a log. Pure over `bands`. */
/** ⛔ CCODE-453 — THE BAND DIALS, ONE BUILDER FOR THE APP AND THE TICK: the skill battle's melee block, Aevi's authored `rules.martial`
 *  (CCODE-409b: "twelve band dials, each now a ruling with a reason"), and the ladders Erik ruled in `resolution.json`. This was `meleeCfg`
 *  in app.js alone — so a band bled in the world tick (a mission gone wrong) would have bled on the defaults while the app used hers. Pure. */
export function bandDialsOf(content) {
  const r = content?.rules || {};
  const martial = Object.fromEntries(Object.entries(r.martial || {}).filter(([k]) => !k.startsWith("_") && !["note", "id", "kind", "schemaVersion"].includes(k)));
  return {
    ...(content?.skillBattle?.engine?.melee || {}),
    ...martial,
    ...(r.capabilityByTier ? { capabilityByTier: r.capabilityByTier } : {}),
    ...(r.attentionByTier || r.arcResponse?.attentionByTier ? { attentionByTier: r.attentionByTier || r.arcResponse.attentionByTier } : {}),
  };
}

/** ⛔ CCODE-453 — THE BAND SOMEONE WENT WITH ON A MISSION, or null: a person by id, a band's hands as `unit:<band>:<i>`. A mission names
 *  who went (`mission.went`) — those who stayed (at your side, on a charge of their own, at their post) are not away; a mission that names
 *  nobody is the whole band. Pure. */
export function onMissionWith(bands, memberId) {
  const key = String(memberId || "");
  if (!key) return null;
  for (const b of Array.isArray(bands) ? bands : []) {
    if (!b?.mission) continue;
    const went = Array.isArray(b.mission.went) ? b.mission.went.map(String) : contingentsOf(b).map((c, i) => (c.npcId ? String(c.npcId) : `unit:${b.id}:${i}`));
    if (went.includes(key)) return b;
  }
  return null;
}

export function callUnit(bands, id, { day = 0, locationId = null, posture = "camped", paid = 0, ready = null } = {}) {
  // ⛔ CCODE-510 — A BAND YOU HAVE NAMED BUT NOT YET EARNED DOES NOT COME WHEN CALLED. The caller passes
  // `bandReady`'s answer rather than the character, so this stays pure and there is one derivation, not two.
  if (ready && ready.ready === false) return { ok: false, why: ready.why };
  const list = Array.isArray(bands) ? bands : [];
  const i = list.findIndex(b => b && String(b.id) === String(id));
  if (i < 0) return { ok: false, why: "no such unit" };
  if (list[i].mission) return { ok: false, why: `${list[i].name || id} is away on a mission — recall them first` };   // CCODE-453
  const awayPart = legionParts(list, list[i]).find(p => p && p.mission);   // …and a legion is not whole while one of its bands is away
  if (awayPart) return { ok: false, why: `${awayPart.name || awayPart.id}, one of its bands, is away on a mission — recall them first` };
  if (list[i].called) return { ok: false, why: `${list[i].name || id} is already called` };
  if (!UNIT_POSTURES.includes(String(posture))) return { ok: false, why: `a unit is ${UNIT_POSTURES.join(" or ")}, not ${posture}` };
  const unit = { ...list[i], called: { day: num(day, 0), paid: Math.max(0, num(paid, 0)) },
    locationId: locationId ? String(locationId) : null, posture: String(posture) };
  return { ok: true, unit, bands: list.map((b, j) => (j === i ? unit : b)) };
}

/** Send them home: the plan survives, the place and the posture do not. Nothing is refunded — they were paid. Pure over `bands`. */
export function standDown(bands, id) {
  const list = Array.isArray(bands) ? bands : [];
  const i = list.findIndex(b => b && String(b.id) === String(id));
  if (i < 0) return { ok: false, why: "no such unit" };
  if (!list[i].called) return { ok: false, why: `${list[i].name || id} was never called` };
  const unit = { ...list[i], called: null, posture: null, locationId: null };
  return { ok: true, unit, bands: list.map((b, j) => (j === i ? unit : b)) };
}

/** ⚑ AND THE POSTURE, once it is in the field. Refuses one the rules do not name, and refuses a unit still on paper — a plan cannot
 *  be camped anywhere. Pure over `bands`. */
export function setUnitPosture(bands, id, posture, { ready = null } = {}) {
  if (ready && ready.ready === false) return { ok: false, why: ready.why };   // CCODE-510
  const list = Array.isArray(bands) ? bands : [];
  const i = list.findIndex(b => b && String(b.id) === String(id));
  if (i < 0) return { ok: false, why: "no such unit" };
  if (!list[i].called) return { ok: false, why: "it has not been called together yet" };
  if (!UNIT_POSTURES.includes(String(posture))) return { ok: false, why: `a unit is ${UNIT_POSTURES.join(" or ")}, not ${posture}` };
  const unit = { ...list[i], posture: String(posture) };
  return { ok: true, unit, bands: list.map((b, j) => (j === i ? unit : b)) };
}

/** ⛔ WHAT A CLASH COSTS A UNIT, ROUTED TO WHOEVER ACTUALLY HAS THE PEOPLE. For a band it is `bloodBand`, unchanged.
 *
 *  ⛔ FOR A LEGION, ERIK RULED IT MID-BUILD AND CORRECTED ME: "a shield wall unit should be able to protect other units. Just like a
 *  band." My first cut handed the tide to each part separately, so each bled under ITS OWN gaps — which meant a shield wall band
 *  protected nobody but itself, and bringing one into a legion bought the legion nothing. ⚑ THE LEGION'S GAPS GOVERN: the loss rate is
 *  computed once from the RESOLVED unit, exactly as a band's is computed once from its contingents, so one part's PROTECT covers the
 *  whole formation and the 1.4× unwarded multiplier lifts off every band in it. A legion is a band one scale up, which is his phrase.
 *
 *  ⚠️ AND THE PARTS STILL KEEP THEIR IDENTITY, which is the earlier half of his ruling: the pooled loss is apportioned by head-count,
 *  and each band's own CONDITION is then read from its own cumulative losses. So a small band inside a big legion can be worn while
 *  the legion is merely blooded, and it carries that out of the campaign. The legion's condition is the worst of its parts.
 *  ⚠️ `bloodBand` is pure and returns a NEW unit, which is why losses must be written to the parts here rather than onto the legion:
 *  a legion that stored them would be the only record of people its bands still think they have. Pure over `bands`. */
export function bloodUnit(bands, id, tide, { cfg = {} } = {}) {
  const list = Array.isArray(bands) ? bands : [];
  const unit = list.find(b => b && String(b.id) === String(id));
  if (!unit) return { ok: false, why: "no such unit", bands: list };
  const parts = legionParts(list, unit);
  if (!parts.length) {
    const r = bloodBand(unit, tide, { cfg });
    return { ok: true, bands: list.map(b => (b === unit ? r.band : b)), lost: r.lost, results: [r], why: r.why };
  }
  // ⛔ ONE ROLL FOR THE FORMATION, under the formation's own gaps — this is the shield wall reaching the whole legion.
  const whole = bloodBand(resolvedUnit(list, unit), tide, { cfg });
  const lost = num(whole.lost, 0);
  const heads = parts.map(p => contingentsOf(p).reduce((a, c) => a + Math.max(0, num(c.n, 0)), 0));
  const total = Math.max(1, heads.reduce((a, n) => a + n, 0));
  const worst = ["fresh", "blooded", "worn", "broken"];
  const bled = parts.map((p, i) => {
    const share = Math.min(heads[i], Math.round(lost * (heads[i] / total)));
    const cs = contingentsOf(p);
    const inPart = Math.max(1, cs.reduce((a, c) => a + c.n, 0));
    const next = cs.map(c => ({ ...c, n: Math.max(0, c.n - Math.round(share * (c.n / inPart))) }));
    const left = next.reduce((a, c) => a + c.n, 0);
    const losses = num(p.losses, 0) + share;
    // ⚠️ ITS OWN CONDITION, FROM ITS OWN HISTORY — the part's identity is what it has been through, not what the legion averaged.
    const hurt = (heads[i] + num(p.losses, 0)) ? losses / (heads[i] + num(p.losses, 0)) : 0;
    const condition = left === 0 || hurt > num(cfg.brokenAt, 0.5) ? "broken"
      : hurt > num(cfg.wornAt, 0.25) ? "worn"
      : share > 0 || p.condition !== "fresh" ? "blooded" : "fresh";
    return { ...p, count: left, losses, condition, ...(p.contingents ? { contingents: next } : {}) };
  });
  const byId = new Map(bled.map(b => [String(b.id), b]));
  const condition = bled.reduce((w, b) => (worst.indexOf(b.condition) > worst.indexOf(w) ? b.condition : w), "fresh");
  const rolled = { ...unit, losses: num(unit.losses, 0) + lost, condition };
  return { ok: true, lost, results: [whole], condition, gaps: whole.gaps,
    bands: list.map(b => (byId.has(String(b.id)) ? byId.get(String(b.id)) : (b === unit ? rolled : b))),
    why: lost === 0 ? `${unit.name} comes through it whole` : `${unit.name} loses ${lost} across ${parts.length} bands` };
}

/** ⚠️ WHAT A CLASH COSTS THEM. Erik's tide decides the battle; this decides what it did to the people who
 *  fought it. ⛔ AND A BAND CAN BREAK WITHOUT BEING DESTROYED — that is the difference between a unit and a
 *  health bar, and it is the state a commander actually has to manage. */
export function bloodBand(band, tide, opts = {}) {
  const { cfg = {} } = opts;
  if (!band) return { band, lost: 0 };
  const t = num(tide, 0);
  // ⛔ CCODE-279 — READ THE COUNT FROM THE CONTINGENTS, NOT FROM A TOP-LEVEL FIELD A COMPOSED BAND DOES NOT
  // HAVE. My first version kept `num(band.count, 0)` here, so a band described by contingents had a count of
  // ZERO: it lost nobody and was BROKEN on contact, every time. New representation, consumer still reading
  // the old field — the same defect as every other one this week, and it would have read as "bands are
  // fragile" rather than as a bug.
  const head = contingentsOf(band).reduce((a, c) => a + c.n, 0);
  // ⛔ CCODE-279 — AN UNWARDED BAND LOSES MORE FOR THE SAME TIDE. This is the consequence that makes
  // composition a decision rather than a description: a band of pure cavalry hits hard and bleeds hard.
  const gaps = bandGaps(band, { cfg });
  const unwarded = gaps.find(g => g.effect === "lossMultiplier");
  const rate = Math.max(0, num(cfg.lossPerTide, 0.12)) * (unwarded ? num(unwarded.value, 1.4) : 1);
  // losing costs more than winning, and a rout costs most
  const share = t >= 0 ? rate * (1 - Math.min(0.8, t)) : rate * (1 + Math.min(2, -t) * 1.5);
  // ⛔ SNG-659 §1c.2 — A GUARD ABSORBS THE FIRST LOSSES, capped at a share of them (see `guardAbsorb`):
  // uncapped it is immunity rather than a floor, and the measured line took zero losses at every scale.
  const raw = Math.min(head, Math.round(head * share));
  const absorbCap = Math.max(0, Math.min(1, num(cfg.guardAbsorbShare, 0.5)));
  const lost = Math.max(0, raw - Math.min(num(opts?.absorb, 0), Math.floor(raw * absorbCap)));
  const left = Math.max(0, head - lost);
  // ⚠️ `hurt` IS CUMULATIVE — losses so far against everyone who has ever stood in this band. A band that
  // has bled twice is closer to breaking than one taking its first losses, which is what makes a campaign
  // different from a series of unrelated fights.
  const hurt = head ? (num(band.losses, 0) + lost) / (head + num(band.losses, 0)) : 0;
  const condition = left === 0 ? "broken"
    : hurt > num(cfg.brokenAt, 0.5) ? "broken"
    : hurt > num(cfg.wornAt, 0.25) ? "worn"
    : lost > 0 || band.condition !== "fresh" ? "blooded" : "fresh";
  // ⚠️ AND THE LOSSES COME OFF THE CONTINGENTS, proportionally — a band that loses forty people has lost
  // forty SOMEBODIES, and taking them off a top-level count would let a band keep its menders forever while
  // its spears evaporated.
  const cs = contingentsOf(band);
  const total = Math.max(1, cs.reduce((a, x) => a + x.n, 0));
  const bled = cs.map(c => ({ ...c, n: Math.max(0, c.n - Math.round(lost * (c.n / total))) }));
  return { band: { ...band, count: left, losses: num(band.losses, 0) + lost, condition,
      ...(band.contingents ? { contingents: bled } : {}) },
    lost, condition, gaps, broke: condition === "broken" && band.condition !== "broken",
    why: lost === 0 ? `${band.name} comes through it whole`
      : condition === "broken" ? `${band.name} breaks — ${lost} lost and the rest will not hold`
      : `${band.name} loses ${lost}` };
}

