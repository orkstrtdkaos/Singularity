/* engine/fallen.js — ⛔ CCODE-962 (spec §29, Aevi's answers §34.1): A DEATH IS AN EVENT, SO IT IS TOLD AS ONE.
 *
 * Erik, 12-15: "dying should be a bigger deal". A legend's death was one line in the news, the same size as a wound. It is a card now,
 * first in the news, built from the legend's own record (`fell`, CCODE-961) so every world tells the same death; and the fallen are
 * a list of their own, from the same records, because there is no Legends codex to hold them (§34.1 point 6).
 *
 * ⛑ WHAT THE CARD SAYS, AND WHAT IT NEVER SAYS:
 *   · who fell, and who did it: a killer nobody saw is "a hand nobody saw", whatever the record holds (§34.1 point 5);
 *   · where: "fell at" only at a real location, "fell in" for a region, and nothing for an id nobody can name (§34.1 point 4);
 *   · the craft, by its name; the day;
 *   · who rises: the successor who says whom they succeed, or "nobody yet" (§34.1 point 7);
 *   · the road back: how deep the dark is, and whether it is sealed.
 * §33.7's two halves (what it cost, and what it means for you) plug in below the card later.
 *
 * PURE. Reads the records and the names it is handed; writes nothing; draws nothing. The shared picture is CCODE-963's.
 * API: fellWhere · deathCardOf · deathCardHtml · fallenOf · fallenHtml · deathsFirst · fallenMarks · legendOfPerson · deathSceneKey · sharedRatingFloor
 * NEVER: names an unseen killer; prints a raw id where a name belongs; puts a marker on anything but a real location. */
import { deathStandingFor } from "./death.js";
import { bareName } from "./npcs.js";
import { normName } from "./namematch.js";
import { RATING_ORDER, RATING_LEVEL } from "./playerprofile.js";

const say = (v) => (v == null ? "" : String(v));
const isId = (s) => /^[a-z0-9]+(?:[_-][a-z0-9]+)+$/.test(String(s || ""));

/** Where they fell, in words, and whether a marker may stand there. `placeName`/`regionName` answer a display name or null. */
export function fellWhere(placeId, { placeName = () => null, regionName = () => null } = {}) {
  if (!placeId) return null;
  const at = placeName(placeId);
  if (at && !isId(at)) return { id: placeId, name: at, real: true, words: `fell at ${at}` };
  const inn = regionName(placeId);
  if (inn && !isId(inn)) return { id: placeId, name: inn, real: false, words: `fell in ${inn}` };
  return null;
}

/** The card for one death, from the record. `item` is a death news line ({ victimId, killerId?, unseen?, locationId?, abilityId?, worldDay });
 *  the legend's record wins where it says more, so a line from before CCODE-961 still gets what the record kept. */
export function deathCardOf(item, { roster = [], epicStatus = {}, minted = [], worldDay = null, rules = {}, characterId = null,
                                     placeName = () => null, regionName = () => null, powerName = () => null, wanted = [], careers = {} } = {}) {
  const id = item?.victimId || item?.loserId || null;
  if (!id) return null;
  const byId = new Map((roster || []).map(f => [f?.id, f]));
  const victim = byId.get(id);
  if (!victim?.name) return null;
  const rec = epicStatus?.[id] || null, fell = rec?.fell || null;
  const unseen = !!(item.unseen || fell?.unseen);
  // a character's kill names the character, and to themselves it is "you" even when nobody saw; a legend's names the legend;
  // nobody saw it, nobody is named
  const truth = fell?.killerId || rec?.killedBy || item.killerId || item.winnerId || null;
  const mine = !!(characterId && truth && truth === characterId);
  const killer = mine ? "you" : (unseen || !truth) ? null : fell?.byCharacter ? fell.byCharacter : (byId.get(truth)?.name || null);
  const where = fellWhere(fell?.placeId || item.locationId || null, { placeName, regionName });
  const craft = powerName(fell?.abilityId || item.abilityId || null);
  const day = fell?.day ?? rec?.diedWorldDay ?? item.worldDay ?? null;
  const heir = (minted || []).find(f => f?.succeeds === id) || null;
  const standing = rec?.status === "dead" ? deathStandingFor(rec, { currentDay: worldDay, rules }) : null;
  // a record not dead now: back from death only if it says so (a death the world's cooldown turned into a lesser blow never died)
  const road = rec && rec.status !== "dead" ? (rec.returnedFromDeath ? "came back from death" : null)
    : !standing ? null : standing.sealed ? "the way back is sealed" : `at ${standing.depthName}: the roads back still reach them`;
  // ⛔ CCODE-979 (Q18, §29 points 1 and 5): what they leave unfinished (their own want), the name the killer earns by it (only when this is the hardest
  // kill on their record, `career.bestFoe`, the "{FOE}'s End" a title is made from), and the road: who wants them back (`retrievalWanted`) and the odds
  // at the depth they lie (`rules.death.retrieval.byDepth`). Each only from the record; nothing is invented.
  const back = !!(rec && rec.status !== "dead");
  const unfinished = !back && typeof victim.wants === "string" && victim.wants.trim() ? victim.wants.trim() : null;
  const killerRec = !mine && !unseen && truth ? byId.get(truth) : null, best = killerRec ? careers?.[truth]?.bestFoe : null;
  const epithet = killerRec && best?.name && normName(best.name) === normName(victim.name) ? `${String(killerRec.name).split(",")[0]} is called ${String(victim.name).split(",")[0]}'s End` : null;
  const w = !back && standing && !standing.sealed ? (wanted || []).find(x => x?.deadId === id) || null : null;
  const odds = !back && standing && !standing.sealed ? Number((rules?.death?.retrieval?.byDepth || [])[standing.depth]) : NaN;
  const wantedBack = w?.byName ? `${w.byName} wants them back${Number.isFinite(odds) ? `: ${odds} in 100 at ${standing.depthName}, before craft or bond` : ""}` : null;
  return { id, name: victim.name, killer, unseen, where, craft, day,
           rises: heir?.name || null, risesId: heir?.id || null, road, unfinished, epithet, wantedBack };
}

/** The card as HTML. `esc` is the caller's escaper; `cue` is the caller's button (the fight, one tap away), or "". */
export function deathCardHtml(card, { esc = say, cue = "" } = {}) {
  if (!card) return "";
  const by = card.killer === "you" ? (card.unseen ? "by your hand, and nobody saw" : "by your hand")
    : card.unseen ? "by a hand nobody saw" : card.killer ? `by ${esc(card.killer)}` : "";
  const lines = [
    [by, card.where ? esc(card.where.words) : "", card.craft ? `with ${esc(card.craft)}` : ""].filter(Boolean).join(" · "),
    card.day != null ? `world-day ${esc(card.day)}` : "",
    card.unfinished ? `left unfinished: ${esc(card.unfinished)}` : "",
    `who rises: ${card.rises ? esc(card.rises) : "nobody yet"}`,
    card.epithet ? esc(card.epithet) : "",
    card.road ? esc(card.road) : "",
    card.wantedBack ? esc(card.wantedBack) : "",
  ].filter(Boolean);
  return `<div class="death-card"><div class="death-card-head">☠ <strong>${esc(card.name)}</strong> has fallen</div>`
    + lines.map(l => `<div class="death-card-line">${l}</div>`).join("") + (cue ? `<div class="death-card-cue">${cue}</div>` : "") + `</div>`;
}

/** The fallen, from the legends' records: every legend dead now, newest first, each as its card. */
export function fallenOf(ws, roster = [], opts = {}) {
  const st = ws?.epicStatus || {};
  const out = [];
  for (const [id, rec] of Object.entries(st)) {
    if (rec?.status !== "dead") continue;
    const card = deathCardOf({ victimId: id, worldDay: rec.diedWorldDay ?? rec.fell?.day ?? null }, { wanted: ws?.retrievalWanted || [], careers: ws?.figureCareer || {}, ...opts, roster, epicStatus: st, minted: ws?.mintedFigures || [] });
    if (card) out.push(card);
  }
  return out.sort((a, b) => (Number(b.day) || 0) - (Number(a.day) || 0) || a.name.localeCompare(b.name));
}

export function fallenHtml(list = [], { esc = say } = {}) {
  if (!list.length) return "";
  return `<div class="cs-block fallen-list"><h3 class="codex-title" style="font-size:15px">The fallen <span class="hint">— legends who have died, from the world's own record</span></h3>`
    + list.map(c => deathCardHtml(c, { esc })).join("") + `</div>`;
}

/** Deaths first, the rest in the order they came. */
export function deathsFirst(list = []) {
  const dead = (n) => n?.kind === "death" || n?.kind === "return";   // CCODE-979 (§29.5): "when one comes back, that's news of the same weight"
  return [...list.filter(dead), ...list.filter(n => !dead(n))];
}

/** ⛔ CCODE-979 (Q18, §29 point 3): THE WORLD REACTS. A legend dead in the last few world-days, where the character is now (the region they fell in, or
 *  the place they called home), is handed to the storyteller once a telling touches them: people who knew of them react as fits who they were to them.
 *  `cards`: `fallenOf`; `here`: { placeId, regionId }; `homeOf(id)` → their home place. At most two, newest first. Null with none. Pure. */
export function deathWordForGM(cards = [], { here = {}, worldDay = null, homeOf = () => null, regionOf = () => null, days = 3 } = {}) {
  if (!Number.isFinite(Number(worldDay))) return null;
  const at = (c) => c.where?.id || null, inRegion = (c) => !!here.regionId && (at(c) === here.regionId || regionOf(at(c)) === here.regionId);
  const near = (cards || []).filter(c => c && Number.isFinite(Number(c.day)) && Number(worldDay) - Number(c.day) >= 0 && Number(worldDay) - Number(c.day) <= days
    && (inRegion(c) || (here.placeId && (at(c) === here.placeId || homeOf(c.id) === here.placeId)))).slice(0, 2);
  if (!near.length) return null;
  return near.map(c => `WORD OF A DEATH: ${c.name} fell${c.killer && c.killer !== "you" ? ` to ${c.killer}` : c.killer === "you" ? " by the character's own hand" : ""}${c.where?.name ? ` ${c.where.real ? "at" : "in"} ${c.where.name}` : ""}, ${Number(worldDay) - Number(c.day) === 0 ? "today" : `${Number(worldDay) - Number(c.day)} day(s) ago`}.`
    + `${c.unfinished ? ` They leave unfinished: ${c.unfinished}` : ""} People here who knew of them react in this telling if it touches them (mourning, relief, a feast, a feud, as fits who they were to them); once, and not as a scene of its own.`).join("\n");
}

/** The places a marker may stand: real locations where somebody fell, with who. */
export function fallenMarks(list = []) {
  const at = new Map();
  for (const c of list) if (c?.where?.real) { if (!at.has(c.where.id)) at.set(c.where.id, []); at.get(c.where.id).push(c.name); }
  return at;
}

/** Which legend somebody met in play is: the same id (a person's id is kebab-case, a legend's snake_case), or the same bare name
 *  ("Sister Alder" is "Sister Alder, the Ward That Does Not Break"). Null when they are nobody on the roster. */
export function legendOfPerson(n, roster = []) {
  if (!n?.id && !n?.name) return null;
  const id = String(n.id || ""), under = id.replace(/-/g, "_");
  const hit = (roster || []).find(f => f?.id && (f.id === id || f.id === under));
  if (hit) return hit;
  const want = normName(bareName(n.trueName || n.name || ""));
  if (!want || want.length < 3) return null;
  return (roster || []).find(f => f?.name && normName(bareName(f.name)) === want) || null;
}

/** ⛔ CCODE-963 (§29, Aevi's §34.1 points 1 and 2) — ONE DEATH, ONE SCENE, FOR EVERYONE. The key is who died, who killed them and the day,
 *  and never the craft (each world named a different craft for one death, so each looked for a different "shared" picture). A killer
 *  nobody saw keys as "unseen", so the key never carries the name either. */
export function deathSceneKey({ victimId = null, killerId = null, day = null, unseen = false } = {}) {
  if (!victimId) return null;
  return `death:${victimId}:${unseen ? "unseen" : (killerId || "none")}:${day ?? "?"}`;
}

/** ⛔ CCODE-963 (Erik ruled 12-16: "yes to all three"; §34.1 point 2) — THE RATING A SHARED PICTURE IS DRAWN AT: the lowest any player in
 *  the shared world holds, read from the travellers' cards (each carries its profile's rating) and this player's own. ⛑ ON THE SAFE
 *  SIDE: a card that says no rating (a game from before this) counts as the lowest rating there is, until that player's game says. */
export function sharedRatingFloor(travelers = {}, own = null) {
  const lowest = RATING_ORDER[0];
  const levels = [own, ...Object.values(travelers || {}).map(c => (c && typeof c === "object" ? (c.rating || lowest) : null))]
    .filter(r => r && RATING_LEVEL[r] != null).map(r => RATING_LEVEL[r]);
  return levels.length ? RATING_ORDER[Math.min(...levels)] : lowest;
}
