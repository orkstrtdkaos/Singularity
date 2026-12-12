// twocraft.js — ⛔ CCODE-746 (ERIK, 2026-12-12, through Aevi's P23): NOW AND THEN, A CHOICE THAT USES TWO CRAFTS AT ONCE.
//
// Joining two crafts is a rare thing that comes from the player, and pays like it. "But some people just aren't as creative and might need a
// little bit of extra ideas sometimes. So… have it show up occasionally, as something interesting might suggest it, but not every single turn."
//
// ⛑ THE ENGINE KEEPS THE COUNT, because a model told "occasionally" does it every turn or never. The GM is invited only on a turn that is due
// one, may still decline when nothing fits, and a pair offered on any other turn becomes a one-craft choice. Pays what a typed pair pays.

/** At least this many turns between two offers. One in six at the very most; the GM passing on some of them makes it rarer. */
export const PAIR_GAP = 5;

const heldIds = c => new Set((c?.abilities || []).map(a => a.abilityId));

/** Is this turn due one? Never in a contest (it has its own moves), never with fewer than two crafts. */
export function pairInvited(character) {
  return !character?.activeEncounter && heldIds(character).size >= 2 && (Number(character?._sincePair ?? PAIR_GAP)) >= PAIR_GAP;
}

/** Make a turn's two-craft choices honest, in place, and keep the count. Returns how many stand (0 or 1). */
export function settlePairs(turn, character) {
  if (!Array.isArray(turn?.choices) || !turn.choices.length) return 0;
  const held = heldIds(character), due = pairInvited(character);
  let kept = 0;
  for (const c of turn.choices) {
    if (!c || !Array.isArray(c.comboAbilities)) continue;
    const ids = [...new Set(c.comboAbilities.map(String))].filter(id => held.has(id)).slice(0, 2);
    if (due && !kept && ids.length === 2) { Object.assign(c, { comboAbilities: ids, abilityId: null, novel: true, trivial: false }); kept++; continue; }
    c.abilityId = (held.has(c.abilityId) ? c.abilityId : ids[0]) || null;
    c.comboAbilities = [];
  }
  character._sincePair = kept ? 0 : Math.min(99, (Number(character._sincePair ?? PAIR_GAP)) + 1);
  return kept;
}

export const PAIR_PROMPT = `## TWO CRAFTS TOGETHER (allowed this turn; on most turns it is not)
If this moment genuinely invites two of their crafts at once, ONE of your choices may join them: "comboAbilities": ["id", "id"], "abilityId": null, and a label that says what the two do together that neither does alone. Pick the pair from the crafts they hold. If only one craft fits here, offer none: a forced pair is worse than no pair.`;
