// engine/travelers.js — SNG-595: A FELLOW TRAVELER IS A PERSON THE WORLD HAS A RECORD OF.
//
// ⛔ ERIK 2026-09-16: "Courtney's PC Adelheid asked Edvar Crane about Silas and the gm doesn't seem to be able
// to follow the details of that story. How much crosses the worlds?"
//
// ⚑ MEASURED, ON THE LIVE STORES AND ON HER SAVE, BEFORE A LINE OF THIS WAS WRITTEN:
//   · WHAT CROSSES — region crisis stages (max-wins); one frozen canon card per person, clipped to 90 characters
//     in the prompt (Edvar Crane is one of the 15, and he is in the shared world at all because SILAS made him
//     real, on Silas's day 13); and news headlines — top five by band per pass, one hop at a time, last eight
//     shown.
//   · WHAT DOES NOT — relationships. Every person is a per-save copy. Edvar in Silas's save: bond +5, met twelve
//     times, commissioned as his agent. Edvar in Adelheid's: −1, met once, never heard of the cascade.
//   · AND THE LEDGER'S READER OPENED ONE FILE. `fetchLedger(0)` read `world/ledger/<this month>.json` and nothing
//     else, so 15 of Silas's 23 public deeds — all of July: Millbrook, Warden Coll, Edvar's commission, and
//     "downstream wells clear in a week or two" — had not been read by anyone since the first of August.
//   · AND NOTHING TOLD THE GM THAT "SILAS WEIR" IS A PLAYER.
//
// ⚠️ SO THE GM HAD NOTHING, AND BUILT HIM OUT OF WHAT WAS IN FRONT OF IT. A Halvex Coil murmur in her news block
// ("tuning instruments he does not play") became Silas "with tuning instruments at the sluice-turn"; her own
// Harmonic terrace became "a Harmonic stationed at the Heights"; and a contamination his own record says he
// helped CLOSE became one he may have CAUSED — written into her codex as fact and into Mara's errand as a manhunt.
//
// ⛑ THE PRODUCER EXISTED. The ledger IS the world's public record of what travelers did, and it was only ever
// read as NEWS — by month, by recency, by distance. Nothing read it BY PERSON, which is the one question a player
// is asking when they say a name. This module is that reader, and it carries the one fact no store carried at
// all: the name belongs to somebody else's character, and their story is not the GM's to invent.
//
// ⚠️ PURE. The IO lives in `worldtick.syncTravelers` and `sync.fetchLedgerAll`; the collapse of double-logged
// beats is injected (it lives in worldtick.js, and importing that here would make a cycle of a leaf).

import { normName, givenName, smartClamp } from "./namematch.js";
import { tierForArc, tierRank } from "./legends.js";
import { relationOf } from "./presence.js";
import { walkingDays } from "./worldmap.js";   // CCODE-367: a community is not a town
import { RATING_ORDER } from "./playerprofile.js";   // CCODE-966: a card carries only a rating there is

/** ⛔ WHAT A TRAVELER PUBLISHES ABOUT THEMSELVES — and it is deliberately small.
 *
 *  Enough to RECOGNISE the name and speak of them truthfully: who they are, what people they come from, how
 *  far along they are. ⚠️ NEVER where they are standing, what they carry, who they are bonded to, or anything
 *  else from the save. The save is theirs; the ledger is what the world saw; this card is only the key that
 *  joins a spoken name to the second. */
export function travelerCard(character, { playerKey = null, now = Date.now(), where = null, rating = null } = {}) {
  if (!character?.id || !String(character?.name || "").trim()) return null;
  const card = {
    id: String(character.id),
    name: String(character.name).trim(),
    playerKey: playerKey || character.playerKey || null,
    level: Number(character.level) || 1,
  };
  if (character.origin) card.origin = String(character.origin);
  // CCODE-763 (Aevi's F82): and their trade, so that another player's GM can tell them from somebody it makes up.
  if (character.background) card.background = String(character.background);
  // ⛔ PRONOUNS ONLY WHEN SOMEONE SAID THEM. A player's character carries no pronoun field today, and the
  // SNG-594 rule stands: a person's pronouns are not the engine's to derive.
  if (character.pronouns) card.pronouns = String(character.pronouns);
  // ⛔ CCODE-963 (§29): and the rating this player's profile allows. ⚑ CCODE-966 (P168): only a rating there is (`RATING_ORDER`), since this
  // card leaves the save for every other player; anything else is left off.
  if (rating && RATING_ORDER.includes(String(rating))) card.rating = String(rating);
  // ⛔ CCODE-1156: somebody in the dark can't be met, and somebody picked up from another character's own people is a person in that one's story, not another traveler beside them
  if (character.status === "dead") card.down = true;
  if (character.released) card.released = true;   // CCODE-1157: they are a person of the world now, met as one
  if (character.carriedFrom?.characterId) card.carriedFrom = String(character.carriedFrom.characterId);
  // ⛔ CCODE-359 — AND WHERE THEY ARE, at the grain a meeting needs. Erik: "Silas is about to come back to Millbrook to check on
  // everything - it would be great to have Adelheid and he meet." ⚠️ This reverses SNG-595's "no position" on his word: two
  // people cannot meet if neither world knows the other is there. A community and a place — never coordinates, never a route.
  // ⚑ CCODE-909 (Erik, 12-15: "i need to be able to teleport to exactly where he is"): a place only this player's game made goes up as
  // that place's own record (`placeCardOf`), where it lies included, so another world can measure the walk and go there. The place's
  // position, never the person's, and never a route.
  if (where && (where.communityId || where.settlementId)) card.where = { ...where };
  card.updatedAt = new Date(Number(now) || Date.now()).toISOString();
  return card;
}

/** ⛔ CCODE-359 — WHERE A CHARACTER IS, AT THE GRAIN A MEETING NEEDS.
 *
 *  ⚑ Adelheid stands at `gen-mara-wells-store`; Silas would arrive at `millbrook`. Different ids — and the SAME community,
 *  `valley.millbrook`, with the store's `parentId` pointing at the town. So the meeting key is the COMMUNITY, and the
 *  settlement is the top-most ancestor that still shares it: a shop, a garden and a square in one town are one "here".
 *  Pure — `locations` is the reader's own content, so a place only this character's world knows still resolves. */
/** ⛔ CCODE-367 — HOW FAR "THE SAME TOWN" REACHES. Measured: `valley.millbrook` holds Archive Hollow, nine days' walk from the square,
 *  and Echo River Crossing, 0.9; `domain.deepwood` spans twenty-three. A community is a web of places, not a town. */
export const TOWN_WALK_DAYS = 0.5;

/** ⛔ CCODE-909 (Erik, 12-15, Splarf looking for Brynjar: "his screen shows that I'm nearby but mine doesn't show him… i need to be able to teleport to exactly where he is").
 *  A place a player's own game made up in play (`character.generated.location`) is in nobody else's world. Brynjar stood on "The Coast Road Toward The Mudrun", a day from The
 *  Crossing; his game could measure the walk to Splarf, and Splarf's could neither measure it back nor go there. So the card carries THAT PLACE'S OWN RECORD: what anybody
 *  standing there would see, and where it lies, so another game can measure the walk and take the place in. ⚠️ It is the place's, never the character's: nothing of the save. Pure. */
const PLACE_CARD = ["name", "regionId", "appearance", "descriptionSeed", "tags", "connections", "dangerLevel", "_mintedAs", "tier", "role", "parentId", "kind"];
export function placeCardOf(rec) {
  if (!rec?.name) return null;
  const out = {};
  for (const k of PLACE_CARD) {
    const v = rec[k]; if (v == null || v === "") continue;
    out[k] = typeof v === "string" ? smartClamp(v, 400) : Array.isArray(v) ? v.slice(0, 8).map(x => (typeof x === "string" ? smartClamp(x, 80) : x)) : v;
  }
  const w = rec.worldPos;
  if (w && Number.isFinite(Number(w.colatitude)) && Number.isFinite(Number(w.longitude))) out.worldPos = { colatitude: Number(w.colatitude), longitude: Number(w.longitude), depth: Number(w.depth) || 0, ...(w.derivedFrom ? { derivedFrom: String(w.derivedFrom) } : {}) };
  return out;
}

export function whereOf(character, locations = {}, { worldDay = null } = {}) {
  const id = character?.currentLocationId;
  if (!id) return null;
  const loc = locations?.[id] || null;
  // a place with no position to measure trusts its community, as it did before
  const within = (a, b) => { const d = (a && b) ? walkingDays(a, b) : null; return d == null || d <= TOWN_WALK_DAYS; };
  // ⛑ A COMMUNITY IS NAMED FOR ITS TOWN — `valley.millbrook` is Millbrook — so when that place exists, it is the settlement.
  // ⚠️ Measured before this: climbing the parents made Millbrook "The Disputed Zone — Fringe" (no community, so nothing
  // stopped the climb) and then "Echo River Crossing" (Millbrook's parent, filed in the SAME community). Neither is what a
  // person in the square would call where they are.
  // ⛔ CCODE-367: …but only when that town is within a short walk. Before this, Archive Hollow was "in Millbrook" and a traveler
  // there was "here" to one in the square.
  let town = loc?.communityId ? locations?.[String(loc.communityId).split(".").pop()] : null;
  if (town && !within(loc, town)) town = null;
  let top = town || loc, guard = 0;
  // Failing a town of that name, climb — but only through ancestors of the SAME community, and only as far as a short walk.
  while (!town && top?.parentId && locations?.[top.parentId] && guard++ < 8) {
    const up = locations[top.parentId];
    if (!loc?.communityId || up.communityId !== loc.communityId || !within(loc, up)) break;
    top = up;
  }
  const made = character?.generated?.location?.[id] ? placeCardOf(loc || character.generated.location[id]) : null;   // CCODE-909
  return {
    locationId: id, placeName: loc?.name || null, communityId: loc?.communityId || null,
    settlementId: top?.id || id, settlementName: top?.name || loc?.name || null,
    sinceWorldDay: Number.isFinite(Number(worldDay)) && worldDay !== null ? Number(worldDay) : null,
    ...(made ? { place: made } : {}),
  };
}
/** Where a card's place lies, for a game that may not have it: its own record if this game has one, else the place the card carries (CCODE-909). Pure. */
export function placeOfCard(c, locations = {}) {
  const id = c?.where?.locationId; if (!id) return null;
  return locations?.[id] || (c.where.place?.worldPos ? { id, ...c.where.place } : null);
}

/** The key two travelers meet on: the settlement (CCODE-367 — a community can span days of walking), or the community of a card
 *  that predates it. */
export function meetKey(where) {
  return where?.settlementId || where?.communityId || null;
}

/** ⚠️ HOW OLD "LAST SEEN" MAY BE and still mean "here". Real time, because the card is stamped in real time and a player who
 *  closed the game three days ago is not in Millbrook in any sense a meeting can use. */
export const PRESENCE_FRESH_MS = 3 * 24 * 60 * 60 * 1000;
/** A card is re-published this often while its player keeps playing in one place, so "last seen" stays true. */
/** How far "nearby" reaches when nobody is in this town: the play screen's line and the GM's. */
export const NEARBY_WALK_DAYS = 3;
export const PRESENCE_REFRESH_MS = 6 * 60 * 60 * 1000;

/** The OTHER travelers in the same community as `where`, seen recently — most recent first. */
/** ⛔ CCODE-761 (Aevi's Vell) — AN OLDER COPY OF THE SAME CHARACTER IS THE SAME PERSON. Vell has two cards under two ids, so she was told that Vell was in
 *  town and offered a shared scene with her. Same id, or the same player AND the same name; a player's other characters are other people. PURE. */
export function isSelfCard(card, self, selfId = null) {
  if (!card) return false;
  if (card.id === (selfId ?? self?.id ?? null)) return true;
  if ((card.carriedFrom && card.carriedFrom === (selfId ?? self?.id ?? null)) || (self?.carriedFrom?.characterId && self.carriedFrom.characterId === card.id)) return true;   // CCODE-1156: the other half of somebody who carried on is in this story already, as a person
  const nm = (x) => String(x?.name || "").trim().toLowerCase();
  return !!self?.playerKey && !!nm(self) && card.playerKey === self.playerKey && nm(card) === nm(self);
}

export function travelersHere(index, { selfId = null, self = null, where = null, now = Date.now(), withinMs = PRESENCE_FRESH_MS } = {}) {
  const key = meetKey(where);
  if (!key) return [];
  const t = Number(now) || Date.now();
  return Object.values(index?.travelers || {})
    .filter(c => c?.id && !c.down && !c.released && !isSelfCard(c, self, selfId) && c.where && meetKey(c.where) === key && (t - (+new Date(c.updatedAt) || 0)) <= withinMs)
    .sort((a, b) => (+new Date(b.updatedAt) || 0) - (+new Date(a.updatedAt) || 0));
}

/** ⛔ AEVI 2026-12-12 (P34, Erik: "There already is a meet up feature. You can see who's in the area… modify it so it's more user
 *  friendly"). `travelersHere` answers "who is in THIS town"; a player who wants to meet a friend's character needs "where are they,
 *  and how far". This lists the OTHER players' fresh characters with their place and the walk from here, nearest first.
 *
 *  ⚑ MEASURED 12-12: Vell's own player had a second, older card ("char-mxkh5ytu", the same name and player), so the play screen told
 *  Vell that Vell was in town (F76). A character is not another traveler to herself — so a card with this player's key AND this
 *  character's name is skipped too, not only this id.
 *  ⚠️ PURE. `walkingDays` is a straight walk over `worldPos`, not a route: the journey planner (which knows roads and gates the
 *  character has heard of) gives the real figure when the player asks for the way. A place with no position gives `days: null`. */
export function travelersNear(index, { selfId = null, selfPlayerKey = null, selfName = null, selfCarries = null, fromLocationId = null, locations = {},
  now = Date.now(), withinMs = PRESENCE_FRESH_MS, maxDays = Infinity } = {}) {
  const t = Number(now) || Date.now();
  const from = locations?.[fromLocationId] || null;
  return Object.values(index?.travelers || {})
    .filter(c => c?.id && !c.down && !c.released && c.where?.locationId && !isSelfCard(c, { playerKey: selfPlayerKey, name: selfName, carriedFrom: selfCarries }, selfId)
      && (t - (+new Date(c.updatedAt) || 0)) <= withinMs)
    .map(c => {
      const to = placeOfCard(c, locations);   // ⛔ CCODE-909: a place only their game made is measured by the record they carry
      const days = (from && to) ? walkingDays(from, to) : null;
      return { ...c, days: Number.isFinite(days) ? days : null };
    })
    .filter(c => c.days == null ? maxDays === Infinity : c.days <= maxDays)
    // ⛔ AEVI 12-12: ONE CARD PER CHARACTER. A player who remade a character leaves the old card in the index
    // (same player, same name, another id), and Erik saw "Vell Saumblau" listed twice in two places. Keep the newest.
    .filter((c, _i, arr) => !arr.some(o => o !== c && o.playerKey && o.playerKey === c.playerKey
      && String(o.name || "").trim().toLowerCase() === String(c.name || "").trim().toLowerCase()
      && ((+new Date(o.updatedAt) || 0) > (+new Date(c.updatedAt) || 0) || ((+new Date(o.updatedAt) || 0) === (+new Date(c.updatedAt) || 0) && String(o.id) > String(c.id)))))
    .sort((a, b) => (a.days ?? Infinity) - (b.days ?? Infinity));
}

/** "2 hours ago", in the words a person would use. */
export function agoWords(ms) {
  const m = Math.max(0, Math.round((Number(ms) || 0) / 60000));
  if (m < 2) return "just now";
  if (m < 60) return `${m} minutes ago`;
  const h = Math.round(m / 60);
  if (h < 36) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

/** One line per traveler here, for the player and for the GM alike — what anyone in town could honestly say. */
export function travelerHereLine(c, { now = Date.now(), days = true } = {}) {   // CCODE-758 (F16): the player's line keeps one clock; the world-day is for the GM
  const w = c?.where || {};
  const at = w.placeName && w.placeName !== w.settlementName ? `at ${w.placeName}` : "about the place";
  return `${c.name} is in ${w.settlementName || "this place"}${days && w.sinceWorldDay != null ? ` (since world-day ${w.sinceWorldDay})` : ""} — last seen ${at}, ${agoWords((Number(now) || Date.now()) - (+new Date(c.updatedAt) || 0))}`;
}

/** ⛔ CCODE-359 — ANOTHER TRAVELER IS HERE. Null when nobody is. */
export function travelersHereForGM(index, { character = null, where = null, now = Date.now(), origins = [], locations = null } = {}) {
  const here = travelersHere(index, { selfId: character?.id || null, self: character, where, now });
  const who = (c) => {
    const origin = (origins || []).find(o => o?.id === c.origin)?.name, trade = String(c.background || "").replace(/[-_]+/g, " ");
    return `Another traveler — a player's character, level ${c.level}${trade ? `, ${/^[aeiou]/i.test(trade) ? "an" : "a"} ${trade}` : ""}${origin ? `, of ${origin}` : ""}.`;
  };
  // ⛔ CCODE-763 (Aevi's F82) — AND WHO IS A SHORT WALK AWAY. Vell went looking for "a lawspeaker asking for a Verist to read his seal", a true account of Halvard on
  // the same terrace; her GM knew of no such character and made one up, so two players each met a stranger in place of the other.
  const near = locations && character?.currentLocationId ? travelersNear(index, { selfId: character.id, selfPlayerKey: character.playerKey, selfName: character.name, selfCarries: character.carriedFrom || null,
    fromLocationId: character.currentLocationId, locations, now, maxDays: NEARBY_WALK_DAYS }).filter(c => c.days != null && !here.some(h => h.id === c.id)) : [];
  if (!here.length && !near.length) return null;
  return [...here.slice(0, 3).map(c => `- ${travelerHereLine(c, { now })}. ${who(c)}`),
    ...near.slice(0, 2).map(c => `- NOT HERE, BUT NEAR: ${c.name} was last seen at ${c.where.placeName || c.where.settlementName || "a place nearby"}, ${c.days < 0.5 ? "a short walk" : `about ${Math.round(c.days * 10) / 10} days' walk`} away. ${who(c)}`)].join("\n");
}

/** ⚠️ A TICK THAT CHANGES NOTHING WRITES NOTHING. `updatedAt` is when the card was stamped, not a change. */
export function cardChanged(prev, next, { now = Date.now(), refreshMs = PRESENCE_REFRESH_MS } = {}) {
  if (!next) return false;
  if (!prev) return true;
  if (["name", "playerKey", "level", "origin", "background", "pronouns", "rating", "down", "released", "carriedFrom"].some(k => (prev[k] ?? null) !== (next[k] ?? null))) return true;   // CCODE-963: a rating too
  // ⛔ CCODE-359: a move is a change; so is a presence that has gone stale while its player is still here, playing.
  if ((prev.where?.locationId ?? null) !== (next.where?.locationId ?? null) || meetKey(prev.where) !== meetKey(next.where)) return true;
  if (!!prev.where?.place !== !!next.where?.place) return true;   // CCODE-909: a card that now carries its place goes up at once, not in six hours
  return !!next.where && ((Number(now) || Date.now()) - (+new Date(prev.updatedAt) || 0)) > refreshMs;
}

/** The merge body for `pushMergedFile`: ONE KEY PER CHARACTER, the same union-safe shape as `arcs.byActor`, so
 *  two travelers publishing at once re-merge rather than clobber. Idempotent. */
export function mergeTravelerCard(remote, card) {
  const travelers = (remote && remote.travelers && typeof remote.travelers === "object") ? { ...remote.travelers } : {};
  if (card?.id) travelers[card.id] = card;
  return { schemaVersion: 1, travelers };
}

/** The `YYYY-MM` a moment falls in — UTC, exactly as `appendLedger` names the file it writes. */
export function ledgerMonthOf(when) {
  const d = new Date(when);
  return Number.isFinite(+d) ? d.toISOString().slice(0, 7) : null;
}

/** ⛔ WHICH LEDGER FILES A READ "SINCE" MUST OPEN.
 *
 *  ⚠️ THE OLD READER OPENED ONLY THIS MONTH'S, whatever `since` said. A player who last looked at 23:00 on the
 *  31st and came back at 01:00 on the 1st had every row written in between filtered as "already read" — it was
 *  newer than `since` and sat in a file nobody opened — and `lastSharedReadAt` then moved past it forever.
 *
 *  ⛑ A character that has NEVER read keeps today's behaviour exactly: this month only. Handing a brand-new
 *  character a year of other people's history as fresh news is a different change, and not one anybody asked for. */
export function ledgerMonthsSince(since, now = new Date(), { maxMonths = 12 } = {}) {
  const cur = ledgerMonthOf(now);
  if (!cur) return [];
  const s = since ? new Date(since) : null;
  if (!s || !Number.isFinite(+s) || +s <= 0 || +s > +new Date(now)) return [cur];
  const out = [];
  let y = s.getUTCFullYear(), m = s.getUTCMonth();
  for (let guard = 0; guard < 600; guard++) {
    const key = `${y}-${String(m + 1).padStart(2, "0")}`;
    out.push(key);
    if (key >= cur) break;
    m++; if (m > 11) { m = 0; y++; }
  }
  return out.slice(-Math.max(1, Number(maxMonths) || 12));
}

// A name appears in a text as WHOLE WORDS — "Mara" is never inside "Maren", "Coll" never inside "Collier".
function hasWords(haystack, needle) {
  if (!needle || needle.length < 4) return false;
  return new RegExp(`(^| )${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`).test(haystack);
}

/** ⛔ WHO A LEDGER ROW IS ABOUT, AS A KEY RATHER THAN AS PROSE. Aevi's finding (`SPEC_aevi_ledger_names_and_npc
 *  _promotion.md`): *"the reader keyed by PERSON reads these"* — and measured over all three months, **not one of
 *  the fifty rows carries a person key of any kind.** So the pipe is whole and the payload is anonymous.
 *
 *  ⚠️ THE CASE THAT PROVES IT. Courtney's row reads *"A wayhouse healer named a patient whose pulse has worsened
 *  overnight"*. At that moment her own registry held `sister-vreni` — "Sister Vreni", *"Wayhouse sister from the
 *  pass road wayhouse"*. ⛑ The writer had her, with the very role it then paraphrased, and dropped her; the next
 *  GM to read that row invented a Vreni, because nothing told it there already was one.
 *
 *  ⛔ TWO KINDS OF EVIDENCE, AND THEY ARE LABELLED, because they are not equally strong:
 *   • `named`   — the prose says their name, matched by `hasWords`, THE READER'S OWN MATCHER. A writer that
 *                 matched differently from the reader would hand back a key the reader would not have made.
 *   • `present` — they were in the scene this beat. ⚠️ Weaker on purpose: a row about a boar names nobody and is
 *                 not about the woman standing there. Kept because it is the ONLY thing that can rescue a row
 *                 written by role, and `why` lets a reader weigh it rather than having to trust it.
 *  ⛑ PURE, and deliberately here rather than in app.js: this and `peopleInTheirStory` must use one matcher, or
 *  the writer and the reader disagree about who a row is about. */
export function ledgerPeopleFor({ what = "", registry = {}, presentNames = [] } = {}) {
  const text = normName(what);
  const present = new Set((presentNames || []).map(n => normName(n)).filter(Boolean));
  const out = [];
  const seen = new Set();
  for (const r of Object.values(registry || {})) {
    if (!r?.id || !r?.name || seen.has(r.id)) continue;
    const k = normName(r.name);
    if (!k) continue;
    const named = hasWords(text, k) || (r.aliases || []).some(a => hasWords(text, normName(a)));
    const here = present.has(k);
    if (!named && !here) continue;
    seen.add(r.id);
    out.push({ id: r.id, name: String(r.name).trim(), role: r.role ? String(r.role).slice(0, 80) : null, why: named ? "named" : "present" });
  }
  // the ones the words actually name come first, and the list is capped: a row is a sentence, not a census
  return out.sort((a, b) => (a.why === b.why ? 0 : a.why === "named" ? -1 : 1)).slice(0, 6);
}

/** ⛔ THE OTHER TRAVELERS THESE WORDS NAME.
 *
 *  Full name as whole words, or the GIVEN name alone — because nobody says "Silas Weir" twice in a conversation.
 *  ⚠️ BUT A GIVEN NAME IS A WEAK KEY IN THIS WORLD, and SNG-166 measured why: Mara was met by four characters.
 *  So a given name counts only when it is UNIQUE among the travelers and belongs to NOBODY this character already
 *  knows — "Silas" means the traveler, unless there is a Silas in her own registry, in which case she means him.
 *  And a traveler whose full name is shared by someone she knows is that person, not a player. */
export function namedTravelers(text, index, { selfId = null, self = null, registry = null } = {}) {
  const words = normName(text);
  if (words.length < 4) return [];
  const cards = Object.values(index?.travelers || {}).filter(c => c?.id && c.name && !c.released && !isSelfCard(c, self, selfId));
  const known = Object.values(registry || {}).map(n => n?.name).filter(Boolean);
  const knownFull = new Set(known.map(normName));
  const knownGiven = new Set(known.map(givenName).filter(Boolean));
  const givenCount = new Map();
  for (const c of cards) { const g = givenName(c.name); givenCount.set(g, (givenCount.get(g) || 0) + 1); }
  const out = [];
  for (const c of cards) {
    const full = normName(c.name), g = givenName(c.name);
    if (knownFull.has(full)) continue;
    const byFull = hasWords(words, full);
    const byGiven = !byFull && g !== full && givenCount.get(g) === 1 && !knownGiven.has(g) && hasWords(words, g);
    if (byFull || byGiven) out.push(c);
  }
  return out;
}

/** ⛔ A TRAVELER'S PUBLIC RECORD — their deeds on the shared ledger, EVERY month, oldest first.
 *
 *  ⚠️ `hidden` never crosses, as it never has. ⚠️ AND NEITHER DOES `unseen`, and that is a new line, not an old
 *  one: an unseen deed happened with nobody watching, so while news may carry THAT it happened, nobody in the
 *  world can know WHO did it — and this is a record keyed by who. Attributing it would be the GM knowing what
 *  no person could. */
export function travelerDeeds(ledger, travelerId, { collapse = null, withhold = null } = {}) {
  const seen = new Set();
  const rows = [];
  for (const e of Array.isArray(ledger) ? ledger : []) {
    if (!e || e.who !== travelerId || !String(e.what || "").trim()) continue;
    if (e.visibility === "hidden" || e.visibility === "unseen") continue;
    // ⛑ THE FAMILY FLOOR, INJECTED: ledger rows carry no rating, so the caller that knows the viewer decides.
    if (typeof withhold === "function" && withhold(String(e.what))) continue;
    const key = `${e.at}::${e.what}`;               // one write read twice (the live July file has one) is one deed
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push(e);
  }
  const collapsed = typeof collapse === "function" ? collapse(rows) : rows;
  const wd = (e) => Number.isFinite(Number(e.worldDay)) ? Number(e.worldDay) : Infinity;
  return [...collapsed].sort((a, b) => wd(a) - wd(b) || String(a.at).localeCompare(String(b.at)));
}

/** Where a deed happened, in words — the place's own name when this world has it, otherwise its id made
 *  readable. ⚠️ Never "gen-waygate": a slug in a sentence the GM will read aloud is a slug in the fiction. */
export function placeWords(where, locations = {}) {
  if (!where) return null;
  const named = locations?.[where]?.name;
  if (named) return named;
  const words = String(where).replace(/^gen-/, "").replace(/[-_]+/g, " ").trim();
  return words ? words.replace(/\b\w/g, c => c.toUpperCase()) : null;
}

/** ⛔ WHO IN THIS CHARACTER'S WORLD WAS PART OF THE TRAVELER'S STORY.
 *
 *  Two kinds of evidence, both public, neither guessed:
 *    · NAMED IN A DEED — the ledger row says their name.
 *    · MADE REAL THROUGH THEIR STORY — the shared canon record's provenance names the traveler as the one whose
 *      play promoted this person into the world. That is Edvar and Silas exactly: Edvar Crane exists in the shared
 *      world BECAUSE of Silas, and no store said so to anyone but the library page.
 *  People in the scene come first — they are the ones being asked. */
export function peopleInTheirStory(traveler, deeds, { sceneNames = [], registry = {}, canon = [] } = {}) {
  const scene = [...new Set((sceneNames || []).map(n => String(n || "").trim()).filter(Boolean))];
  const sceneSet = new Set(scene.map(normName));
  const people = new Map();   // normName -> { name, here, deeds: [], madeReal }
  const consider = (name, here) => {
    const k = normName(name);
    if (!k || k.length < 4 || k === normName(traveler?.name) || people.has(k)) return;
    people.set(k, { name: String(name).trim(), here, deeds: [], madeReal: false });
  };
  for (const n of scene) consider(n, true);
  for (const r of Object.values(registry || {})) if (r?.name) consider(r.name, sceneSet.has(normName(r.name)));
  // ⛔ THE KEY FIRST, THE PROSE SECOND (CCODE-461). A row that carries `people[]` says who it is about; matching
  // its prose is a guess at what the writer already knew. ⚠️ The fallback is not optional and never expires: the
  // fifty rows written before this existed carry no key at all, and a reader that only understood the new shape
  // would have quietly emptied the shared world's whole history on the day it shipped.
  const idOf = new Map();
  for (const r of Object.values(registry || {})) if (r?.id && r?.name) idOf.set(r.id, normName(r.name));
  for (const [k, p] of people) {
    for (const d of deeds) {
      const keyed = Array.isArray(d.people) && d.people.length;
      const hit = keyed
        ? d.people.some(x => (x?.id && idOf.get(x.id) === k) || (x?.name && normName(x.name) === k))
        : hasWords(normName(d.what), k);
      if (hit) p.deeds.push(d);
    }
  }
  const ids = new Map(Object.values(registry || {}).filter(r => r?.id && r?.name).map(r => [r.id, normName(r.name)]));
  for (const v of Array.isArray(canon) ? canon : []) {
    const rec = v?.record || v;
    if (rec?._canon?.provenance?.characterId !== traveler?.id) continue;
    const k = ids.get(rec.id) || normName(rec.name);
    if (people.has(k)) people.get(k).madeReal = true;
  }
  return [...people.values()].filter(p => p.deeds.length || p.madeReal)
    .sort((a, b) => (b.here - a.here) || (b.madeReal - a.madeReal) || (b.deeds.length - a.deeds.length));
}

/** ⛔ THE BLOCK. Empty unless the words name another player's character — a block that costs nothing on the turns
 *  that ask nothing, which is the same bargain `recallForGM` made for places.
 *
 *  ⚠️ THE VIEW NAMES WHAT IT LEFT OUT (SNG-334). A traveler with sixty deeds does not get sixty lines; they get
 *  every deed that names somebody here, then the most recent, and a count of the rest — because a windowed record
 *  that reads as complete is how a GM decides a quiet stretch was empty. */
export function travelersForGM(text, { index = null, ledger = [], canon = [], character = null, sceneNames = [],
  locations = {}, origins = [], bands = null, collapse = null, withhold = null, limit = 2, maxDeeds = 12 } = {}) {
  const named = namedTravelers(text, index, { selfId: character?.id || null, self: character, registry: character?.npcRegistry || null }).slice(0, limit);
  if (!named.length) return "";
  const out = [];
  const myBand = character ? tierRank(tierForArc(character.level, bands), bands) : null;
  for (const t of named) {
    const deeds = travelerDeeds(ledger, t.id, { collapse, withhold });
    const tier = tierForArc(t.level, bands);
    const rel = relationOf(myBand, tierRank(tier, bands));
    const origin = (origins || []).find(o => o?.id === t.origin)?.name || null;
    out.push(`- ${t.name} — ANOTHER TRAVELER: a player's character, not one of yours. Level ${t.level} · ${tier}${rel ? ` — ${rel.say}` : ""}.`);
    out.push(`  ${origin ? `Of ${origin}. ` : ""}${t.pronouns ? `Pronouns: ${t.pronouns}.` : "Pronouns not recorded — use the name."}`);
    const people = peopleInTheirStory(t, deeds, { sceneNames, registry: character?.npcRegistry || {}, canon });
    if (people.length) {
      out.push(`  People in THIS story who were part of theirs:`);
      for (const p of people.slice(0, 6)) {
        const why = [p.madeReal ? `came into the wider world through ${t.name}'s story — they know each other` : null,
          p.deeds.length ? `named in ${p.deeds.length} of their deeds` : null].filter(Boolean).join("; ");
        out.push(`    · ${p.name} ${p.here ? "[IN THIS SCENE — first-hand]" : "[known to this character]"} — ${why}`);
      }
    }
    if (!deeds.length) {
      out.push(`  Their public record: EMPTY. The world has seen nothing of theirs — anyone here who has not met them does not know them.`);
      continue;
    }
    // every deed that names someone here, then the most recent, never more than maxDeeds
    const keep = new Set(people.flatMap(p => p.deeds));
    for (const d of [...deeds].reverse()) { if (keep.size >= maxDeeds) break; keep.add(d); }
    const shown = deeds.filter(d => keep.has(d)).slice(-maxDeeds);
    const left = deeds.length - shown.length;
    out.push(`  Their public record — ${deeds.length} deed${deeds.length === 1 ? "" : "s"} the world saw, oldest first${left ? ` (${left} not shown)` : ""}:`);
    for (const d of shown) {
      const when = Number.isFinite(Number(d.worldDay)) ? `world-day ${d.worldDay}` : "undated";
      const where = placeWords(d.where, locations);
      const who = people.filter(p => p.deeds.includes(d)).map(p => p.name);
      out.push(`    · [${when}${where ? ` · ${where}` : ""}] ${smartClamp(d.what, 220)}${who.length ? `  ← ${who.join(", ")}` : ""}`);
    }
    const last = deeds[deeds.length - 1];
    out.push(`  Last on record: ${Number.isFinite(Number(last.worldDay)) ? `world-day ${last.worldDay}` : "undated"}${placeWords(last.where, locations) ? `, near ${placeWords(last.where, locations)}` : ""}.`);
  }
  return out.join("\n");
}
