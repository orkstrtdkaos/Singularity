// engine/workcredit.js — WHAT A PIECE OF WORK IS WORTH TO THE ONE WHO DID IT (CCODE-877)
//
// ⛔ ERIK'S RULING 5 (2026-12-15), on R37a's flat level per completion and per condition step: "It seems like it should depend on
// what they do. But we need to keep an eye on the trend to keep some sort of balance." The flat rate paid a legend for a village
// chore exactly what it paid a hand for the hardest work of their life. Now the work's own level is set against the person's, times
// how well it went, and one piece of work is worth at most `workWeightCap` levels (resolution.json `npcStanding`). The eye on the
// trend is `tests/balance_sim.mjs` §3, which prints who serves, how high, and from what.
//
// ⚠️ NO IMPORTS. The level formula (`npcsheet.derivedLevel`) and the four places work is done (jobs, errands and holds on the tick,
// champions, quest givers) all read this, and `quests.js` sits under `npcsheet.js` in the import graph: a helper with imports here
// would close a cycle.

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const dialsOn = (cfg) => num(cfg?.levelPerCompletion, 0) > 0 || num(cfg?.levelPerConditionStep, 0) > 0;

/** What R37a's flat rate pays a record: a level per completion and per condition step, by the authored dials. Pure. */
export function flatWorkOf(entry, cfg = {}) {
  return num(entry?.completions, 0) * num(cfg?.levelPerCompletion, 0) + num(entry?.conditionSteps, 0) * num(cfg?.levelPerConditionStep, 0);
}

/** The weight of one piece of work, in levels. `ratio` is the work set against the person (a champion's foe against them); without
 *  it, `workLevel / personLevel`; with neither, 1. `score` is how well it went, on the job dials' scale (a strong success 2, a
 *  success 1, a partial ½). `per` is the dial it pays at (a completion's, unless a hold's step says otherwise). Capped at
 *  `workWeightCap`. ⚑ A level-5 hand on a level-10 job: 2. The same job for a level-60 legend: about a sixth. Pure. */
export function workWeight({ ratio = null, workLevel = null, personLevel = null, score = 1, cfg = {}, per = null } = {}) {
  const rate = per != null ? num(per, 0) : num(cfg?.levelPerCompletion, 0);
  if (!(rate > 0)) return 0;
  const cap = num(cfg?.workWeightCap, 0) > 0 ? num(cfg.workWeightCap, 2) : 2;
  const s = Math.max(0, num(score, 1));
  const r = num(ratio, 0) > 0 ? num(ratio, 0)
    : num(workLevel, 0) > 0 && num(personLevel, 0) > 0 ? num(workLevel, 0) / Math.max(1, num(personLevel, 0)) : 1;
  return Math.round(rate * Math.min(cap, s * r) * 1000) / 1000;
}

/** Lands a weight on the person's record. `count` (`completions`, `conditionSteps`) stays R37a's tally of what was done; `workCredit`
 *  is the weighted sum their level reads, SEEDED on first use from what the flat rate had already paid, so nobody loses a level they
 *  had. A caller with no growth dials only counts, as before. Mutates; returns the weight landed. */
export function creditWork(rec, weight, { cfg = {}, count = null } = {}) {
  if (!rec || typeof rec !== "object") return 0;
  const on = dialsOn(cfg);
  if (on && rec.workCredit == null) rec.workCredit = flatWorkOf(rec, cfg);
  if (count) rec[count] = num(rec[count], 0) + 1;
  if (!on) return 0;
  const w = Math.max(0, num(weight, 0));
  rec.workCredit = Math.round((num(rec.workCredit, 0) + w) * 1000) / 1000;
  return w;
}

/** The work term of a level: whole levels of the weighted credit when the record carries one, else the flat rate (a record from
 *  before the ruling). An unauthored dial adds nothing either way. Pure. */
export function workLevels(entry, cfg = {}) {
  if (!dialsOn(cfg)) return 0;
  const c = entry?.workCredit;
  return c != null && Number.isFinite(Number(c)) ? Math.floor(num(c, 0) + 1e-9) : flatWorkOf(entry, cfg);
}
