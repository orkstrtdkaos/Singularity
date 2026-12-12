// held_world.js — CCODE-769 (po/SPEC_aevi_said_and_shown.md, session 5; Erik 2026-12-12).
// WHAT ONE PLAYER'S CRAFT MADE A WHOLE PEOPLE BELIEVE IS BELIEVED IN EVERYBODY'S GAME, AND ANYBODY'S VERIST CAN BREAK IT.
//   · ⛔ A CLAIM NEVER LEAVES THE GAME IT WAS MADE IN. One player's clerk lying is not the world's truth: not in the canon, not in the ledger.
//   · A lie a craft holds for a people or for the world (claims.js `reach`) goes into `held` in `world/canon/<region>.json` with the one thing
//     that breaks it and the days it ran.
//   · In another player's game it arrives as what those people SAY: a claim like any other, false, honestly believed. So everything that can
//     see through a claim already works on it, and the player is told no more than that.
//   · Whoever shows it isn't so breaks it for everyone, first one in; the one who made it hears who, and how.
// Pure record-keeping; worldtick.js `syncHeld` does the reading and writing.

import { basisOf, sameThing, toldAs, whoSaid, claimsOf, claimNamed, shownFacts, makeClaim } from "./claims.js";
import { ensureCanonStore, lensDecision, adaptView } from "./canon.js";

const WIDE = 4, KEPT = 60, HEARD_AT_ONCE = 2;

/** Is this only something that was SAID here, or a lie of the character's, or a thing a craft is hiding? Then it isn't news for the world. Pure. */
export function notForTheWorld(character, what) {
  // "Marr claims the registrar…" is a claim when he has in fact claimed it, though "claims the old mill" is not (claims.js `toldAs`)
  const m = /^\s*([^.!?;:,]{2,60}?)\s+(?:says|said|alleges|alleged|claims|claimed|insists|insisted|maintains|maintained)\b(?:\s+that\b)?\s+(.{8,})$/is.exec(String(what || "")), who = m && whoSaid(character, m[1], { known: true });
  return !!toldAs(what, character) || !!(who && claimNamed(character, { text: m[2] }, claimsOf(character).filter(f => f.saidBy === who.id))) || (character?.establishedFacts || []).some(f => (f.hidden || basisOf(f) !== "shown") && sameThing(f.text, what));
}

const stateOf = f => ({ open: "held", true_now: "true", faded: "faded" }[f.status] || "broken");
const sent = f => [f.status, f.lasts, f.breaksIf].join("|");

/** What this game has to tell the others: its far-reaching lies, and the ones of theirs that were broken, or made true, here. Pure. */
export function heldToSend(character, { worldDay = null, rating = null } = {}) {
  const by = { characterId: character?.id || null, name: character?.name || null }, all = character?.establishedFacts || [];
  const rows = all.filter(f => basisOf(f) === "held" && f.madeBy && f.reach >= WIDE && f.sent !== sent(f)).map(f => {
    const from = f.worldDay ?? worldDay, status = stateOf(f);
    return { f, row: { id: `${by.characterId}:${f.id}`, text: f.text, by, craft: f.madeBy, reach: f.reach, heldBy: f.heldBy || [], breaksIf: f.breaksIf || null, regionId: f.regionId || null, regionName: f.regionName || null, fromWorldDay: from,
      untilWorldDay: f.until != null && from != null ? from + Math.max(0, f.until - (f.day ?? f.until)) : null, rating, status, ...(status === "held" ? {} : { endedWorldDay: worldDay, endedBy: by, how: f.how || f.changed?.how || null }) } };
  });
  const ends = all.filter(f => f.shared && !f.sent && (["refuted", "exposed"].includes(f.status) || f.changed?.so))
    .map(f => ({ f, id: f.shared, status: f.changed?.so ? "true" : "broken", endedWorldDay: worldDay, endedBy: by, how: f.changed?.how || f.how || null }));
  return { rows, ends };
}

/** Fold that into the store. ⛔ What has ended stays ended, whoever says otherwise later: first one in. True when anything changed. */
export function foldHeld(store, { rows = [], ends = [] } = {}, { worldDay = null } = {}) {
  if (!store.held || typeof store.held !== "object" || Array.isArray(store.held)) store.held = {};
  const held = store.held, was = JSON.stringify(held);
  for (const { row } of rows) if (held[row.id] ? held[row.id].status === "held" : row.status === "held") held[row.id] = { ...row };
  for (const { id, status, endedWorldDay, endedBy, how } of ends) if (held[id]?.status === "held") Object.assign(held[id], { status, endedWorldDay, endedBy, how });
  for (const e of Object.values(held)) if (e.status === "held" && e.untilWorldDay != null && worldDay != null && e.untilWorldDay < worldDay) Object.assign(e, { status: "faded", endedWorldDay: e.untilWorldDay });
  const over = Object.values(held).filter(e => e.status !== "held").sort((a, b) => (a.endedWorldDay || 0) - (b.endedWorldDay || 0)).slice(0, Math.max(0, Object.keys(held).length - KEPT));
  for (const e of over) delete held[e.id];
  return JSON.stringify(held) !== was;
}

/** Take in what the world says: how this character's own lies have fared, and what people elsewhere have been made to believe.
 *  `viewer`: { level, minor } of whoever is playing; words past their rating are left out, because a softened lie is another lie. */
export function takeHeld(character, store, { worldDay = null, day = null, viewer = {} } = {}) {
  const held = ensureCanonStore(store || {}).held || {}, news = [], end = e => (e.how ? String(e.how).replace(/[.\s]+$/, "") : "it was seen for what it was");
  for (const f of character?.establishedFacts || []) {
    const own = basisOf(f) === "held" && f.reach >= WIDE, e = held[own ? `${character.id}:${f.id}` : f.shared];
    if (f.status !== "open" || (!own && !f.shared)) continue;
    if (!own && (!e || e.status === "faded")) { f.unheld = true; continue; }
    if (!e || e.status === "held" || e.endedBy?.characterId === character.id || f.changed) continue;
    const who = e.endedBy?.name || "Somebody";
    if (e.status === "broken") {
      Object.assign(f, { status: "refuted", settledDay: day, how: `${who} showed it: ${end(e)}` });
      if (own) news.push({ text: `What you made ${(f.heldBy || []).join(", ") || "people"} believe has come apart: "${f.text}" ${who} showed it wasn't so (${end(e)}).`, kind: "lie" });
    } else if (e.status === "true") {
      f.changed = { day, so: true, how: `${who}: ${end(e)}` };
      if (own) { Object.assign(f, { status: "true_now", settledDay: day }); delete f.until; news.push({ text: `What you made ${(f.heldBy || []).join(", ") || "people"} believe has become true: "${f.text}" That was ${who}'s doing (${end(e)}).`, kind: "lie" }); }
    }
    f.sent = own ? sent(f) : "world";
  }
  const fit = e => { const words = `${e.text} ${e.breaksIf || ""}`, seen = lensDecision(e.rating, viewer.level ?? 2, words, { viewerIsMinor: !!viewer.minor }); return seen === "show" || (seen === "adapt" && adaptView({ descriptionSeed: words }, e.rating).descriptionSeed === words); };
  const elsewhere = Object.values(held).filter(e => e.status === "held" && e.by?.characterId !== character?.id && e.text && fit(e) && !(e.untilWorldDay != null && worldDay != null && e.untilWorldDay < worldDay));
  return { news, elsewhere: elsewhere.map(({ id, text, craft, reach, heldBy, breaksIf, regionId, regionName, untilWorldDay }) => ({ id, text, craft, reach, heldBy, breaksIf, regionId, regionName, untilWorldDay })) };
}

/** Who says it, to somebody who has just come among them: the people it was told to, by the name it was told under. */
const believers = e => (e.heldBy || []).find(h => /\b(?:people|folk|everyone|everybody)\b/i.test(h)) || `The people of ${e.regionName || "these parts"}`;

/** They are where it is believed, so they hear it: the claims that are new to them here, at most two at a time. */
export function hearHeld(character, { regionId = null, day = null, worldDay = null, placeName = null } = {}) {
  const facts = character?.establishedFacts || (character ? (character.establishedFacts = []) : []), heard = [];
  for (const e of character?.worldState?.heldAbroad || []) {
    if (heard.length >= HEARD_AT_ONCE) break;
    if ((e.reach < 5 && (!e.regionId || e.regionId !== regionId)) || (e.untilWorldDay != null && worldDay != null && e.untilWorldDay < worldDay)) continue;
    if (facts.some(f => f.shared === e.id) || shownFacts(character).some(f => sameThing(f.text, e.text))) continue;
    const made = makeClaim(character, { text: e.text, saidBy: believers(e), truth: "false", speakerBelieves: true }, { day, placeName })?.claim;
    if (made) { Object.assign(made, { shared: e.id, craft: e.craft, ...(e.breaksIf ? { breaksIf: e.breaksIf } : {}) }); heard.push(made); }
  }
  return heard;
}
