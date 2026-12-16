/* Singularity — engine/slots.js
 *
 * CCODE-827 (Aevi's architecture §17): THE SAME KIND OF PIECE, ALWAYS IN THE SAME PLACE.
 * Erik, 2026-12-14: "deliver that back in pieces that are the same type of pieces in the same locations."
 * Every row of the registry says which slot it belongs in (`slot`) and how often it changes (`changes`). A row that is part of what is sent fresh every turn also
 * says its own words (`say`), so a new piece of context is a new row and never a line added by hand in gm.js.
 *
 * ⛔ CCODE-869 — ERIK HAS SAID SO (2026-12-15: "if you need to restructure the prompt to make cachine effective please do so"): `cheap` is every game's order. A developer's
 * page still tells a turn the other ways: `?slots=0` as it was ("today"), `?slots=1` with the last part in slot order and nothing else moved.
 * Before: TODAY'S ORDER STAYS THE DEFAULT, word for word, until the two have been compared on the real GM and Erik has said so.
 * This file has no imports, and nothing in it reaches the GM but the order.
 */

/** The places, first to last. A row's `slot` is one of these. */
export const SLOTS = {
  world: "the place and the world: where it is, when it is, what stands here",
  people: "the people: the character and what is theirs, who is here, what they want",
  so: "what is already so: the record, the open work, what is still to come",
  rolled: "what the engine has already decided: the roll, what a craft showed, what must happen now",
  telling: "how to tell it: pacing, what has been said that way before, how the character thinks",
  words: "what the player did and said, always last",
};
/** How often a row changes. `static`: never in a save. `scene`: with the place, the scene, or something won, lost or learned. `turn`: in most turns. */
export const CHANGES = { static: "never in a save", scene: "when the scene or the story changes it", turn: "nearly every turn" };
/** The orders there are to compare, by the name the log keeps them under. */
export const ORDERS = { today: "as it is today", slots: "in fixed slots", cheap: "in fixed slots, and what changes every turn after the cached part" };

/** The last part as it has stood until now: the order the blocks were shipped in. ⛔ The default, until the comparison is in; it goes when the slots become the default. A row that isn't here stands before the player's words. */
const TODAY = ["opLossNote", "timeLabel", "itemAdvance", "resolution", "askAlongDetail", "travelDirective", "readInDetail", "foreseenDetail", "claimReadDetail", "lieMadeDetail", "whichOneDetail", "namesTakenDetail", "truthsDetail", "comingDetail", "caseDetail", "caseEndDetail", "comingAskDetail", "notSeenDetail", "ideaDetail", "moneyToldDetail", "framesUsedDetail", "choiceWaysDetail", "mindHeldDetail", "foeMindDetail", "npcMindDetail", "pairDetail", "placeSlipDetail", "diceRulesDetail", "exactWords", "playerInput"];
const stood = (key) => { const i = TODAY.indexOf(key); return i < 0 ? TODAY.indexOf("exactWords") - 0.5 : i; };
const slotAt = (row) => Object.keys(SLOTS).indexOf(row.slot);

/** The part that is sent fresh every turn, put together from the rows that say their own words. → [{ key, slot, text }], in `order`. Pure. */
export function lastPart(rows, ctx, order = "today") {
  const said = rows.filter(r => r.say && ctx?.[r.key]).map(r => ({ key: r.key, slot: r.slot, at: slotAt(r), text: r.say(ctx[r.key], ctx) })).filter(x => x.text).sort((a, b) => stood(a.key) - stood(b.key));
  return (order === "today" ? said : said.sort((a, b) => a.at - b.at)).map(({ key, slot, text }) => ({ key, slot, text }));   // sort keeps today's order within a slot
}

/** Which row a block of the prompt came from: one whose heading the row names (`heads`), or the one whose words it carries. → the row, or null. Pure. */
export function rowFor(text, ctx, rows) {
  const t = String(text || ""), head = t.trimStart().replace(/^#+\s*/, "");
  let best = null, long = 0;
  for (const r of rows) {
    if (r.heads?.some(h => head.startsWith(h))) return r;
    const v = ctx?.[r.key]; if (typeof v === "string" && v.length > long && t.includes(v)) { best = r; long = v.length; }
  }
  return best;
}

/** `?slots=2`: what never changes goes up with the rules, and what changes nearly every turn comes after everything that is cached. A block no row is found for stays where it was.
 *  Nothing is added and nothing is left out. → { system, world, scene, state, now }. Pure. */
export function byChange(tiers, ctx, rows) {
  const out = { system: [...tiers.system], world: [], scene: [], state: [], now: [] };
  for (const tier of ["world", "scene", "state"]) for (const text of tiers[tier]) {
    const how = rowFor(text, ctx, rows)?.changes;
    out[how === "static" ? "system" : how === "turn" ? "now" : tier].push(text);
  }
  return out;
}

/** The comparison's own count, per order: turns told, and what went wrong in them. Changes `log` (the save's) and returns it. */
export function noteOrder(log, order, found = {}, at = new Date().toISOString()) {
  const l = log || { since: at, by: {} }; if (!ORDERS[order]) return l;
  const b = l.by[order] = l.by[order] || {};
  for (const [k, n] of Object.entries(found)) if (Number(n)) b[k] = (b[k] || 0) + Number(n);
  return l;
}

/** What one telling cost to read, off the reply's own count. A telling that came back on a second ask has no count, and is left out of the cost. Pure. */
export const costOf = (used) => (used ? { costed: 1, plain: used.input_tokens, read: used.cache_read_input_tokens, kept: used.cache_creation_input_tokens } : {});

/** The count as it is read: how much of what was sent came from the cache, what a telling cost to read beside today's price of plain text, and how often each thing went wrong. Pure. → null with nothing told. */
export function ordersSaid(log) {
  const rows = Object.entries(log?.by || {}).filter(([k, b]) => ORDERS[k] && b.turns).map(([order, b]) => {
    const sent = (b.plain || 0) + (b.read || 0) + (b.kept || 0);
    return { order, turns: b.turns, fromCache: sent ? Math.round(100 * (b.read || 0) / sent) : null,
      cost: sent && b.costed ? Math.round(((b.plain || 0) + 2 * (b.kept || 0) + 0.1 * (b.read || 0)) / b.costed) : null,   // in plain tokens: an hour's keeping costs twice a token sent, and reading it back a tenth
      // CCODE-923 (Aevi's costs spec): written to the cache per telling, and per telling after a session's first (the spec's target: under 3k)
      wrote: b.costed ? Math.round((b.kept || 0) / b.costed) : null, wroteMid: b.midCosted ? Math.round((b.midKept || 0) / b.midCosted) : null,
      checked: b.checked || 0, against: b.against || 0, out: b.out || 0, again: b.again || 0, money: b.money || 0, list: { with: b.list_with || 0, without: b.list_without || 0, same: b.list_same || 0 } };
  });
  return rows.length ? { since: log.since, rows, better: log.better || null, pairs: log.pairs || [] } : null;
}
