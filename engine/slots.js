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
export const ORDERS = { today: "as it is today", slots: "in fixed slots", cheap: "in fixed slots, and what changes every turn after the cached part",
  scene: "in five tiers: the scene as it opened, cached, and what changed since it began after that" };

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

/* ⛔ CCODE-935 (Aevi's prompt diet §3 and §4, Q47; cost lockdown §6, Q46). Erik, 2026-12-16: "make it scene based... cached with only deltas being dynamic on top...
 * reconciled after each scene". THE SCENE ORDER: what is cached cannot change inside a scene, because it is a copy taken at the scene's first beat.
 *   1 · the rules: GM_SYSTEM alone, byte for byte the same for everybody (gmTurn puts it first). Nothing built from a save joins it: names are rendered per
 *       character, and one byte of difference there would write the whole of the rules again, for everyone.
 *   2 · the character, led by the three sections that are the same for everybody (what makes a quest, the peoples' ids, the Repair panel).
 *   3 · the place.  4 · the scene, as it opened.
 *   5 · now: SINCE THIS SCENE BEGAN, then what is built fresh for this beat. Never cached.
 * Tiers 2 to 4 are taken at the scene's first beat and held until it ends. Anything in them that changes after that is told in SINCE THIS SCENE BEGAN, as it
 * now reads. A tier whose changes outgrow it is taken again, and so is every tier after it (they are written again anyway). Where a row goes is only cost:
 * the copy and its changes say the same thing wherever a row stands. */
/** A section's heading, checked first: rows that carry more than one section, and the two halves of the character. */
const TIER_HEAD = [["WHAT MAKES A QUEST", 1], ["RECOVERY GUIDE", 2], ["CHARACTER, NOW", 5], ["CHRONICLE", 4], ["LOCAL REPUTATION", 4], ["HOW THE SCENE BEFORE ENDED", 5], ["THIS SCENE SO FAR", 5]];
/** Rows by tier (§4's table, and the rows it doesn't name by what each is built from). A row not here goes by `changes`: static 2, scene 4, turn 5. */
export const TIER_ROWS = {
  1: ["traditionVocab", "repairPanelDetail"],
  2: ["character", "ratingDetail", "wishesDetail", "readAloudDetail", "abilityLawDetail", "commandDetail", "schoolsDetail", "legendsPursuableDetail", "homeDetail"],
  3: ["location", "lore", "region", "registerDetail", "seasonalDetail", "seats", "worldArcsDetail", "arcMoodDetail", "bearingsDetail", "powersHereDetail", "housesHereDetail",
      "holdsNearDetail", "mapHere", "groundDetail", "livingWorldDetail", "sharedCanonDetail", "sovereignMark", "wakesDetail", "presenceDetail", "npcSeedDetail",
      "availableEncounters", "waygateDetail", "archDetail", "latentArcsDetail", "benchDetail"],
  // Q48 (Aevi's churn finder, 12-16): what is won or lost between scenes is here, so taking the scene again never writes the character or the place again
  4: ["moneyDetail", "standingDetail", "inventoryDetail", "evolvedItemsDetail", "companionsDetail", "toolkitDetail", "worthHereDetail", "newsDetail", "questsDetail", "structuredQuestsDetail", "codexDetail", "placeMemoryDetail", "factsDetail", "claimsDetail",
      "heldDetail", "npcRegistryDetail", "couldBeHereDetail", "hungerDetail", "sheetsDetail", "passingDetail", "feastDetail", "serviceDetail", "takenDetail", "fallenSelfDetail", "fallenDetail", "mintedUnmetDetail", "caseDetail", "namesTakenDetail", "choiceWaysDetail", "traditionMotiveDetail",
      "traditionArcDetail", "npcErrandsDetail", "jobsDetail", "journeyDetail", "journeyUnderwayDetail", "passageDetail", "debtsDetail", "holdingsDetail", "carriedDetail", "assignmentsDetail",
      "caravansDetail", "bandsJoinedDetail", "travelersHereDetail", "reachableDeadDetail", "undeadDetail", "nemesisDetail", "threatToPlayer", "guardiansDetail", "agesMissingDetail",
      "companionLivesDetail", "emergenceDetail", "masteryDetail", "invitationsDetail", "worldMovedOnDetail", "teacherDetail"],
  5: ["lastSceneDetail", "veilDetail", "waygateTruthDetail", "legendDetail", "anomalyDetail"],
};
const TIER_OF_ROW = Object.fromEntries(Object.entries(TIER_ROWS).flatMap(([n, keys]) => keys.map(k => [k, Number(n)])));
/** Where a section with no row was before, if no row is found for it. */
const TIER_OF_PART = { system: 2, world: 3, scene: 4, state: 4, player: 5 };
const headOf = (text) => String(text || "").trimStart().split("\n")[0].replace(/^#+\s*/, "").trim();

/** Which tier a section of the prompt belongs in. `from` is the part it was built in. Pure. */
export function tierOf(text, ctx, rows, from = "world") {
  const head = headOf(text);
  if (head === "CHARACTER") return 2;
  for (const [h, n] of TIER_HEAD) if (head.startsWith(h)) return n;
  const row = rowFor(text, ctx, rows);
  if (!row) return TIER_OF_PART[from] ?? 5;
  return TIER_OF_ROW[row.key] ?? ({ static: 2, scene: 4 }[row.changes] || 5);
}

/** A section's name, for the changes: its heading, up to its first aside. */
export const sectionName = (text) => headOf(text).split(/ \(| — /)[0].slice(0, 80).trim() || "(a section with no heading)";
/** What a line is about, so a line that changed is told once, as it now reads, and not as one gone and one new: up to its first separator. */
const lineKey = (line) => { const k = line.replace(/^[\s\-•·*]+/, "").split(/ — | \(|: | \[|, /)[0].trim().slice(0, 48); return k.length >= 3 ? k : null; };
const clampLine = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

/** What changed in one section, line by line: each line as it now reads, and "no longer:" for a line that went with nothing in its place. → [lines]. Pure. */
export function sectionChanges(was, now) {
  const a = String(was).split("\n").filter(l => l.trim()), b = String(now).split("\n").filter(l => l.trim());
  const left = new Map(); for (const l of a) left.set(l, (left.get(l) || 0) + 1);
  const added = []; for (const l of b) { const n = left.get(l) || 0; if (n) left.set(l, n - 1); else added.push(l); }
  const all = [...left].flatMap(([l, n]) => Array(n).fill(l)), goneKeys = new Set(all.map(lineKey).filter(Boolean)), addedKeys = new Set(added.map(lineKey).filter(Boolean));
  let gone = all.filter(l => !addedKeys.has(lineKey(l)));                               // the same thing, told once, as it now reads
  const unpaired = added.filter(l => !goneKeys.has(lineKey(l)));
  if (gone.length && gone.length === unpaired.length && gone.length <= 3) gone = [];    // a line put in another's place
  return [...added, ...gone.map(l => `no longer: ${clampLine(l.replace(/^[\s\-•·*]+/, ""), 240)}`)];
}

/** What changed in one tier since its copy was taken: by section, a section new since then whole, one gone named. → text ("" when nothing). Pure. */
export function tierChanges(was = [], now = []) {
  const byName = (list) => { const m = new Map(); for (const t of list) { let n = sectionName(t), i = 2; while (m.has(n)) n = `${sectionName(t)} #${i++}`; m.set(n, t); } return m; };
  const w = byName(was), n = byName(now), out = [];
  for (const [name, text] of n) {
    if (!w.has(name)) { out.push(`### ${name} (new since it was copied)\n${text.split("\n").slice(1).join("\n").trim() || headOf(text)}`); continue; }
    if (w.get(name) === text) continue;
    const lines = sectionChanges(w.get(name), text);
    if (lines.length) out.push(`### ${name}\n${lines.map(l => (/^\s*[-•·*]/.test(l) ? l.trim() : `- ${l.trim()}`)).join("\n")}`);
  }
  for (const name of w.keys()) if (!n.has(name)) out.push(`### ${name}: gone since it was copied, and what it said no longer holds`);
  return out.join("\n");
}

export const SINCE_HEAD = "## SINCE THIS SCENE BEGAN (each part above is as it stood when it was copied: at this scene's first beat, or before it for the character. This is what has changed since, as it now reads. Where this and the parts above disagree, this wins)";
const sizeOf = (list) => list.reduce((s, t) => s + t.length + 2, 0);
/** A tier is taken again when what changed in it outgrows a quarter of it (and never under 4,000 characters): reading the changes every beat would cost more. */
export const RETAKE = { floor: 4000, share: 0.25 };

/** THE SCENE ORDER. `parts` is `tierParts(ctx, "scene")`; `held` what the last telling of this scene kept (or null); `fresh` that this is the scene's first beat;
 *  `key` whose scene it is and `where` where. → { character, place, scene, now, player, held, taken } with each tier a list of sections: `held` is for the next
 *  beat, `taken` the tiers copied again this beat ([] on most beats). Pure: the same parts and the same copy give the same prompt. */
export function sceneTiers(parts, ctx, rows, held = null, { fresh = false, key = null, where = null } = {}) {
  const built = { 1: [], 2: [], 3: [], 4: [], 5: [] }, player = [];
  for (const from of ["system", "world", "scene", "state"]) for (const text of parts[from] || []) built[tierOf(text, ctx, rows, from)].push(text);
  for (const text of parts.player || []) { const n = tierOf(text, ctx, rows, "player"); (n === 5 ? player : built[n]).push(text); }
  built[2] = [...built[1], ...built[2]];   // the rules every character shares lead the character's tier, in the order they were built
  const same = !!held && !fresh && held.key === key && held.where === where;
  // ⛔ CCODE-1103 (Q55 ask 1, Aevi's scene-order cache asks): A MOVE OR A NEW SCENE KEEPS THE CHARACTER'S TIER. It took 2, 3 and 4 again whenever `where` changed or
  //  a scene began, so the biggest cached part was written again on every walk. The same character keeps theirs as it was copied; what changed in it is told in
  //  SINCE, and it is copied again when that outgrows RETAKE, as on any beat. The place and the scene are copied again.
  const keep = !same && !!held && held.key === key && Array.isArray(held.tiers?.[2]);
  const tiers = same ? { ...held.tiers } : { 2: keep ? held.tiers[2] : built[2], 3: built[3], 4: built[4] }, since = [], taken = same ? [] : keep ? [3, 4] : [2, 3, 4];
  for (const k of [2, 3, 4]) {
    if (taken.includes(k)) continue;
    const c = tierChanges(tiers[k], built[k]);
    if (c.length > Math.max(RETAKE.floor, RETAKE.share * sizeOf(tiers[k]))) { for (const j of [2, 3, 4]) if (j >= k && !taken.includes(j)) { tiers[j] = built[j]; taken.push(j); } break; }
    if (c) since.push(c);
  }
  taken.sort((p, q) => p - q);
  const block = since.length ? `${SINCE_HEAD}\n${since.join("\n")}` : "";
  return { character: tiers[2], place: tiers[3], scene: tiers[4], now: [block, ...built[5]].filter(Boolean), player, held: { key, where, tiers }, taken };
}
