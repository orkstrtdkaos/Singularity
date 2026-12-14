// devreport.js — ⛔ THE PLAY/DEV INSTRUMENT: WHAT PLAY ALREADY KNOWS, COLLECTED AND SENT WHERE IT CAN BE READ.
//
// ⛑ ERIK, 2026-09-13: "make them a robust Play/Dev that generates the data you would need to find and fix anything that is
// misfiring or not wired along the way" — and then, decisively: "I don't want to have to copy and paste anything... so make
// it so the outputs go back to the repo for you to read as needed."
//
// ⛔ THE DESIGN COMES STRAIGHT FROM ONE DAY'S BUGS, AND THEY ALL HAVE THE SAME SHAPE: every one was a WIRING FACT THE
// RUNNING GAME ALREADY KNEW AND NOBODY COLLECTED.
//
//   `moveTo 20 ✓0`           an outcome badge wired on one branch, so its number could never rise
//   `companionOps`           an op the model invented; silently discarded, and the player told it worked
//   ops inside the narration a reply that parsed, with its ops trapped in a string
//   "Done." with no op       a claim nothing checked
//   `pendingCompanyOffers`   written every time, read by nothing — and company.js had SAID SO since SNG-390
//   `partyOps` 3/369         a real op with no prose block, so the model never reached for it
//   `age` 0/53, `sex` 6/54   gates whose answers nobody ever collected
//
// ⚠️ NOT ONE of those needed a new measurement to be DETECTABLE. They needed someone to look. This looks, every session,
// and writes the answer to a file in the repo — so the loop is: Erik plays, the file lands, I read it with git.
//
// ⛔ IT IS A SEPARATE FILE FROM THE SAVE, ON PURPOSE. The character record is 1.38MB and every write uploads all of it
// (SNG-550); telemetry is counts, not content, and it must never become another reason that file grows. It is also
// DEV-ONLY at the writer, so a player build produces nothing and sends nothing.

/** Every top-level turn key the engine actually dispatches. ⚠️ Passed IN rather than imported, so this module never
 *  becomes a second copy of the vocabulary — `SALVAGEABLE_OPS` plus the few non-salvageable ones remains the one list. */
export function unknownOpsIn(turn, vocabulary) {
  if (!turn || typeof turn !== "object") return [];
  const known = vocabulary instanceof Set ? vocabulary : new Set(vocabulary || []);
  const out = [];
  for (const [k, v] of Object.entries(turn)) {
    if (k.startsWith("_") || known.has(k)) continue;
    if (v == null) continue;
    if (Array.isArray(v) && !v.length) continue;
    if (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length) continue;
    out.push(k);
  }
  return out;
}

/** ⛔ HOW MANY RECORDS ACTUALLY CARRY EACH FIELD. This is the census that would have made "age 0 of 53" and
 *  "sex 6 of 54" visible the day those gates were written, instead of the day a minor reached a romance track.
 *  ⚠️ A gate whose answer nobody collects is not a gate, it is a wall — and this is how you see the wall. */
export function fieldCoverage(records, fields) {
  const rows = Object.values(records || {}).filter(r => r && typeof r === "object");
  const out = { n: rows.length, fields: {} };
  for (const f of fields) {
    out.fields[f] = rows.filter(r => {
      const v = r[f];
      if (v == null || v === "") return false;
      if (Array.isArray(v)) return v.length > 0;
      if (typeof v === "object") return Object.keys(v).length > 0;
      return true;
    }).length;
  }
  return out;
}

/* ── CCODE-832 · WHERE THE CODE SENT AN ACT, AND WHERE IT TURNED OUT TO BELONG (Aevi's agent architecture, §21) ──
 * Erik, 2026-12-14: an agent can be plain code, and the orchestrator stays code "until a played moment says otherwise". This counts those moments.
 * ⛔ An act goes one of three ways: told as a scene, taken as setting out, or taken as a fight. It is MISSED only when play itself showed it: the player said
 * they weren't going anywhere, or the telling set out (or opened a fight) that the player's own words had asked for and the code hadn't seen.
 * ⚠️ A telling that sets out when nobody asked is the telling's doing, and is counted apart (`unasked`). A log, and nothing acts on it. */
export const ROUTES = { scene: "told as a scene", journey: "taken as setting out", battle: "taken as a fight" };
const MISSES_KEPT = 12;
/** One more act sent somewhere. `to`: a key of ROUTES. */
export function sentTo(log, to) {
  const l = log || {}; if (!ROUTES[to]) return l;
  return { ...l, acts: (l.acts || 0) + 1, sent: { ...(l.sent || {}), [to]: (l.sent?.[to] || 0) + 1 } };
}
/** …and one that belonged somewhere else. `asked: false`: nobody's words asked for it, so the code was right and the telling wasn't. */
export function missedRoute(log, { sent, was, said = "", day = null, asked = true } = {}) {
  const l = log || {}; if (!ROUTES[sent] || !ROUTES[was] || sent === was) return l;
  if (!asked) return { ...l, unasked: (l.unasked || 0) + 1 };
  return { ...l, missed: (l.missed || 0) + 1, last: [...(l.last || []), { day, sent, was, said: String(said || "").slice(0, 160) /* prose-cap-ok: a log line for a developer */ }].slice(-MISSES_KEPT) };
}
/** The counts as anybody reads them, or null when no act has been sent anywhere. `enough`: whether there are the fifty acts her rule is about. `holds`: under 1 in 50, so the code stays. */
export function routeSaid(log) {
  const acts = log?.acts || 0; if (!acts) return null;
  const missed = log.missed || 0;
  return { acts, sent: { scene: 0, journey: 0, battle: 0, ...(log.sent || {}) }, missed, unasked: log.unasked || 0, enough: acts >= 50, holds: missed * 50 < acts, oneIn: missed ? Math.round(acts / missed) : null, last: [...(log.last || [])].reverse() };
}

/** The whole report, derived from the save plus the small tallies play keeps. Pure — no I/O, no globals,
 *  so the suite can build one from a fixture and assert its shape without a browser or a network. */
export function buildDevReport(character, { build = null, vocabulary = [], promptRows = null, promptBlocks = null, orders = null, nameTags = null, placeNames = null, contentCounts = null, field = null } = {}) {
  const c = character || {};
  // ⛔ SNG-547 O5: a dropped axis is a CONTRACT failure — the model answered the shape wrongly and the turn
  // read as clean. It belongs beside the op-emission counts, which is the other place this report says "the
  // machinery ran and something the machinery needed never arrived."
  const axesDropped = Array.isArray(c._axesDropped) ? c._axesDropped.slice(-20) : [];
  const handoverRefused = Array.isArray(c._handoverRefused) ? c._handoverRefused.slice(-20) : [];
  const emitted = c._opEmitted || {};
  const ledger = c._opLedger || {};
  const turns = c._opTurns || 0;
  const known = [...new Set(vocabulary)];

  // ⛔ NEVER EMITTED IN N TURNS is the signature that matters — a built op the model never reaches. It is only
  // meaningful against a denominator, so the denominator travels with it and a 0-turn character says nothing.
  const never = known.filter(op => !(emitted[op] > 0)).sort();

  // ⚠️ OUTCOMES ARE INSTRUMENTED FOR A HANDFUL OF OPS, and the report must not imply otherwise: an op with no
  // ledger row is UNMEASURED, which is a different fact from "applied zero times" (SNG-551's false zero).
  const outcomes = {};
  for (const [op, row] of Object.entries(ledger)) {
    if (op.startsWith("_")) continue;
    outcomes[op] = { applied: row.applied || 0, rejected: row.rejected || 0, lastWhy: row.lastWhy || null,
      // the two counters do not share a start (SNG-179 vs SNG-190), so say when they cannot be compared
      exceedsEmissions: ((row.applied || 0) + (row.rejected || 0)) > (emitted[op] || 0) };
  }

  return {
    schemaVersion: 1,
    id: "dev_report",
    at: new Date().toISOString(),
    build,
    // ⛔ CCODE-457 — WHAT THE GROUND UNDER THE PLAYER IS MADE OF, read off the one field evaluator. null when the
    // world's numbers are not loaded this session, which is a different fact from "the ground is empty here".
    field,
    character: { id: c.id || null, name: c.name || null, playerKey: c.playerKey || null, level: c.level ?? null,
      rev: c.rev ?? null, day: c.clock?.day ?? null, turns,
      // ⛔ SNG-560: WHEN THE COUNTING STARTED. Without it every zero in this report is ambiguous — "never happened" and
      // "never happened since we began looking" are different findings, and only one of them is a defect. A save older
      // than the counter says so here, and `countsCoverWholeLife` is the flag that makes a zero safe to act on.
      countingSince: c._opCountingSince || null,
      countsCoverWholeLife: !!c._opCountingSince && !!c.createdAt && c._opCountingSince <= c.createdAt },
    // ⛔ SNG-547 O5: the contract failures nobody heard. A dropped axis means the model answered the SHAPE
    // wrongly — `{"axes": {"spectrumId": "mechanical_spiritual"}}`, the placeholder returned literally — and
    // the turn still read as clean, because the guard that kept the dice safe said nothing on its way past.
    // ⛔ SNG-578: and the hand-overs that were ASKED FOR and refused. ⚠️ Without this, `carries: 0` reads as
    // "the GM never tries" when it may equally be "the GM tries and the engine says no" — and those two call
    // for opposite fixes: a sharper directive, or a repair.
    contract: { axesDropped, axesDroppedN: axesDropped.length,
      handoverRefused, handoverRefusedN: handoverRefused.length },
    // CCODE-788: names the GM used without having been shown them, out of how many tellings read. A log, and nothing acts on it.
    names: c._namesTold || null,
    // CCODE-793: the trial of a mind for one person: how often, how long, what it read and wrote, and the turns told both ways.
    minds: c._mindTrial || null,
    // CCODE-816: what people would have done about what they want while the days went by. Logged, and nothing acts on it.
    steps: c.ownSteps || null,
    // CCODE-798: the Canon keeper's: how often, how long, what it read and wrote, how many truths it handed over and how many of those no other block would have told the GM, and its last few lists.
    keeper: c._keeperTrial || null,
    // CCODE-819: tellings held against the record after they were told: how many, what went against it, how many of those lines the GM had never been told (`untold`), and what the check said that code threw out. A log, and nothing acts on it.
    continuity: c._continuity || null,
    // CCODE-823 (§19): what came to its end, read off the record: how many, how each came out, and (`days`) how much was open on each of the last days, by kind, so a long story can be held against a short one.
    ends: c._ends || null,
    // CCODE-838 (§26): how people came to think of the character: every move with the want behind it, what held one back, what the GM suggested that wasn't taken, and what asking cost. Dev eyes: a want here may be one they hide.
    regard: c._regard ? (({ quests, n, ...rest }) => rest)(c._regard) : null,
    // CCODE-824 (§18): the questions the story left open, and what was decided of each: a mystery, a promise, a mood, or the same as another; where it leads and why; clues found, and clues told that aren't on any file. Never an answer.
    cases: c._cases || null,
    // CCODE-803: the choices, held against who they were for: how many lead with what the character is good at, whether the hardest is in their own field, and how often a companion gets a word in.
    choices: c._choiceFit || null,
    // CCODE-809: how many tellings were asked not to make the comparison the last few made, how many made it anyway, and money the engine had to move because the telling did and the GM's ops didn't.
    telling: c._framesTold || c._moneyMoved || c._toldShort || c._wordsTold ? { frames: c._framesTold || null, money: c._moneyMoved || null, short: c._toldShort || null, words: c._wordsTold || null } : null,   // CCODE-825: `words`, the house words told, and how many had no plain word beside them the first time
    // CCODE-795: what play has written on people's sheets, by rule, newest last.
    sheets: (c.sheetChanges || []).slice(-30),
    ops: {
      emitted, outcomes, never,
      neverCount: never.length,
      knownCount: known.length,
      // ⛔ AN OP THE MODEL INVENTED. `companionOps` was discarded in silence while the player was told it worked;
      // a name here is either a missing op or a contract that cannot be found, and both are worth knowing.
      unknown: c._opUnknown || {},
      // ⚠️ OPS FILED IN THE PROSE — recovered now (SNG-557), and still a defect worth counting: it means the
      // contract's shape did not reach the model on that turn.
      inProse: c._opInProse || {},
      emptyClaims: (ledger._emptyClaim?.rejected) || 0,
    },
    // ⛑ THE GATES, AND WHETHER ANYONE HAS ANSWERED THEM.
    coverage: {
      // ⚡ SNG-562 — THE SUB-FIELD PATTERN, WHICH IS WHY THESE ARE THE FIELDS COUNTED. Measured across 41 people on a
      // level-33 save: plain strings 93%, string arrays 63-85%, enums 7-15%, and the two that take a NESTED OBJECT
      // (`deed`, `carries` -> `inventory`) EXACTLY ZERO, though both are wired end to end and read back into the prompt.
      // ⚠️ `inventory` is the R45c BEARER RECORD, the other end of `carries`; without it in this list the only evidence
      // for whether the contract change worked would be me asking again.
      npcRegistry: fieldCoverage(c.npcRegistry, ["age", "sex", "gender", "pronouns", "role", "description",
        "bondType", "relationship", "status", "knownFacts", "skillsObserved", "deeds", "domains", "inventory"]),
      inventory: fieldCoverage(Object.fromEntries((c.inventory || []).map((it, i) => [it?.id || i, it])), ["customName", "aliases", "kind", "description"]),
    },
    // ⛔ WHICH PROMPT ROWS EVER FIRE. A row that never produces content is a block the GM has never once been
    // told — the prompt-side twin of an op that never fires, and just as invisible without a count.
    // ⛑ SNG-560: what happened the last time the never-fired ops were given an occasion. A verdict of `no-op` is the
    // `pendingCompanyOffers` shape — an op that applies cleanly and writes nothing — and `threw` is a live defect.
    fireTests: c._fireTests || null,
    promptRows: promptRows || null,
    promptBlocks: promptBlocks || null,   // CCODE-821: how often each part of the prompt changes, and how much of it from the top is what was sent last turn
    orders: orders || null,   // CCODE-827: the orders the prompt has been put in, and for each how many tellings, what they cost to read, how much came from the cache, and how often something went wrong; `better`, the votes on one turn told both ways
    placeNames: placeNames || null,   // CCODE-837: places said, against the map
    nameTags: nameTags || null,   // CCODE-822: how many of the names in a telling say who they are
    route: routeSaid(c._routes),   // CCODE-832 (§21): how many acts the code sent to a scene, a journey or a fight, how many of those belonged elsewhere (`missed`), and the last few of them in the player's words
    world: contentCounts || null,
  };
}
