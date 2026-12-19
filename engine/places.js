// places.js — location permanence. Each place remembers what happened there:
// durable changes, things left behind, discoveries, visit history. The GM proposes
// typed placeUpdates for changes that should OUTLIVE the scene; the engine stores
// them per-location and feeds them back on every return visit.

import { smartClamp, normName } from "./namematch.js"; // SNG-152 + SNG-176
import { applyCodexUpdates } from "./codex.js"; // SNG-199 §5: reaching a place writes the codex — direct, never injected

// SNG-154: the sub-place cap was an inline 12. It is load-bearing (unbounded interiors would grow
// the save the way unbounded scene history did in CCODE-02), so it stays a cap — but it is named
// here, and raised: a real interior tier nests (Millbrook → the Edge District → the Inn → a booth)
// and Millbrook was ALREADY at 12 with the truncation bug hiding collisions behind shared slugs.
const CAPS = { notes: 12, flags: 10, subPlaces: 24 };

/** SNG-152/154: a sub-place's IDENTITY slug, derived from the FULL name — never
 *  from a truncated one (two long names sharing a 40-char prefix used to collapse
 *  into one record). A very long slug is bounded, but distinctness is preserved by
 *  a deterministic hash suffix of the full name — same name, same slug, forever. */
export function subPlaceSlug(fullName) { // registry:internal
  let slug = String(fullName).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  if (slug.length > 60) {
    let h = 0;
    for (let i = 0; i < fullName.length; i++) h = (h * 31 + fullName.charCodeAt(i)) >>> 0;
    slug = slug.slice(0, 52).replace(/-$/, "") + "-" + h.toString(36);
  }
  return slug;
}

/** SNG-154. Find the place a name is a SUB-PLACE of, anywhere in placeMemory. This is what makes
 *  promotion parent-preserving: when the GM turns "the Low Lamp Inn" from a room inside the Edge
 *  District into a location of its own, the new location must remember it is still IN the Edge
 *  District. Returns { parentId, slug } or null. Pure. */
/** ⛔ CCODE-971 (Aevi's P173): `here`, the place they stand in, is looked in first: a room of this town is this town's, whichever other place holds a
 *  room of that name. */
/* ═════ ⛔ CCODE-1163 (Aevi's P173; Erik, 12-18: "yes a new place should be made by the game") — ONE PLACE, HOWEVER LONG ITS NAME ═════
 * "The Far Landing", "The Far Landing Of The Chain Ferry", "The Far Bank Of The Chain Ferry" and "the far landing where Aubade keeps the chain" are one landing. The second was made as a town of its own a day and a half off, and Maren was
 * stranded in it for five sessions. A name is its own words and what is said about it after them ("of…", "where…", "by…"): two are one place when their own words agree and what is said about them doesn't quarrel. */
const SAID_OF_IT = /\s+(?:where|that|which|who|whose|with|by|beside|near|of|at|on|in|under|above|below|across|beyond|behind|over|from|to)\s+/i;
const BY_THE_WATER = /^(?:landing|bank|shore|side|apron|quay|wharf|jetty)s?$/, LITTLE = /^(?:the|a|an|of|and|his|her|their|its|old|is|are)$/;
const plainWords = (x) => String(x || "").toLowerCase().replace(/[’']s\b|[’']/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter(Boolean);
/** A name as its own words and what is said of it. "The Far Landing Of The Chain Ferry" → `{ own: ["far", "landing"], said: ["chain", "ferry"] }`. Pure. */
export function nameParts(name) {
  const t = String(name || "").replace(/^\s*the\s+/i, ""), m = SAID_OF_IT.exec(t), own = plainWords(m && m.index > 0 ? t.slice(0, m.index) : t).filter(w => w !== "the"), said = m && m.index > 0 ? plainWords(t.slice(m.index + m[0].length)).filter(w => !LITTLE.test(w)) : [];
  return { own, said };
}
/** ⛔ ARE THESE TWO NAMES ONE PLACE? Two words of its own at least ("the landing" is any town's), the same ones, where a landing, a bank and a quay are one kind of thing; and what is said of them agrees, or is said of one only. Pure. */
export function samePlaceName(a, b) {
  const x = nameParts(a), y = nameParts(b); if (!x.own.length || !y.own.length) return false; if (plainWords(a).filter(w => w !== "the").join(" ") === plainWords(b).filter(w => w !== "the").join(" ")) return true;
  if (x.own.length < 2 || x.own.length !== y.own.length) return false; const last = x.own.length - 1; if (!x.own.every((w, i) => w === y.own[i] || (i === last && BY_THE_WATER.test(w) && BY_THE_WATER.test(y.own[i])))) return false;
  return !x.said.length || !y.said.length || x.said.filter(w => y.said.includes(w)).length * 2 >= Math.min(x.said.length, y.said.length);
}
/** The room of this place a name means, however it is told: `{ slug, name }`, or null when none does, or more than one might. Pure. */
export function roomMeant(rooms, ref) {
  const list = Object.entries(rooms || {}).filter(([, r]) => r?.name), want = subPlaceSlug(String(ref || "")); if (!want) return null;
  const exact = list.find(([slug, r]) => slug === want || subPlaceSlug(r.name) === want); if (exact) return { slug: exact[0], name: exact[1].name };
  const hits = list.filter(([, r]) => samePlaceName(r.name, ref)); return hits.length === 1 ? { slug: hits[0][0], name: hits[0][1].name } : null;
}

export function findSubPlaceParent(character, nameOrSlug, { here = null } = {}) {
  const want = subPlaceSlug(String(nameOrSlug || ""));
  if (!want) return null;
  const all = Object.entries(character?.placeMemory || {}), first = here && character?.placeMemory?.[here] ? [[here, character.placeMemory[here]], ...all.filter(([id]) => id !== here)] : all;
  for (const [locId, p] of first) {
    const subs = p?.subPlaces || {};
    if (subs[want]) return { parentId: subs[want].parentId || locId, slug: want };
    for (const [slug, sp] of Object.entries(subs)) {
      if (subPlaceSlug(sp?.name || "") === want) return { parentId: sp.parentId || locId, slug };
    }
    if (here && locId === here) { const room = roomMeant(subs, nameOrSlug); if (room) return { parentId: subs[room.slug].parentId || locId, slug: room.slug }; }   // CCODE-1163: a room of this town by a longer name, before anything of another's
  }
  return null;
}

export function notePlaceVisit(character, locationId, day = null, name = null) {
  character.placeMemory = character.placeMemory || {};
  const first = !character.placeMemory[locationId];
  const p = character.placeMemory[locationId] || (character.placeMemory[locationId] = { visits: 0, notes: [], flags: {} });
  p.visits += 1;
  p.lastVisit = day;
  // SNG-199 §5: the FIRST arrival writes the codex — the place half of "the codex knows who you met."
  // Cairnhold was walked and never recorded because only a volunteered GM codexUpdate could write it.
  // Once per place; resolveTopic dedupes; the topic cap holds inside applyCodexUpdates. `name` is
  // optional (callers pass the location's display name); without it the id prettifies.
  if (first) {
    const label = name ? String(name) : String(locationId).replace(/[_-]+/g, " ").replace(/\b\w/g, ch => ch.toUpperCase());
    try { applyCodexUpdates(character, [{ entityId: locationId, label: smartClamp(label, 60), kind: "place", fact: "you have walked here" }], { day }); }
    catch { /* the codex is a mirror — never let it break a visit */ }
  }
  return p;
}

export function applyPlaceUpdates(character, locationId, updates = [], ctx = {}) {
  character.placeMemory = character.placeMemory || {};
  const p = character.placeMemory[locationId] || (character.placeMemory[locationId] = { visits: 1, notes: [], flags: {} });
  const notes = []; // SNG-154: containment corrections, surfaced never silent
  for (const u of (updates || []).slice(0, 4)) {
    if (u.note) {
      const note = `[d${ctx.day ?? "?"}] ${smartClamp(String(u.note), 300)}`; // SNG-152
      if (!p.notes.includes(note)) p.notes = [...p.notes, note].slice(-CAPS.notes);
    }
    if (u.subPlace && (u.subPlace.name || typeof u.subPlace === "string")) {
      // SNG-152/154: IDENTITY comes from the FULL name — deriving the slug from a
      // truncated name made two long names collapse into one record (truncation was
      // MANUFACTURING duplicate places). Display name clamps on a word boundary;
      // an over-long slug keeps distinctness via a deterministic hash suffix.
      const fullName = String(u.subPlace.name || u.subPlace);
      const name = smartClamp(fullName.replace(/\s+(?:where|that|which|who|whose)\s+\p{Ll}.*$/u, ""), 120);   // CCODE-1163: what is said of a new room in small letters isn't its name
      const slugAsSaid = subPlaceSlug(fullName);
      // SNG-154 CONTAINMENT: a sub-place belongs to a place, and until now that was inferred
      // per-write from wherever the engine last believed the character was standing — which is how
      // the back booth (inside the Low Lamp Inn) got filed under the Old Switchback, and how four
      // cooperage places landed inside the Inn. The GM may now NAME the parent; a named parent that
      // isn't where we think we are means a moveTo was missed, so we honour the fiction and record
      // it under the named place, flagging it rather than silently trusting the stale location.
      const named = u.subPlace.parent ? String(u.subPlace.parent) : null;
      // ⛔ CCODE-971 (Aevi's P173, F409): A NAMED PARENT IS LOOKED FOR AMONG THE ROOMS OF THE PLACE THEY ARE IN FIRST. "The Net-Lofts" in "the far landing" went
      // into the ghost town `gen-the-far-landing-of-the-chain-ferry`, because that name found it before the room of Wellspring called The Far Landing. A room
      // inside a room of this town belongs to the town, and says which room it is in (`within`).
      const sameRoom = (a, b) => { const k = s => String(s || "").toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9]+/g, " ").trim(); return !!k(a) && k(a) === k(b); };
      const roomHere = named ? Object.values(p.subPlaces || {}).find(s => sameRoom(s?.name, named)) || roomMeant(p.subPlaces, named) : null;
      const namedId = named && !roomHere ? (ctx.resolveLocationId ? ctx.resolveLocationId(named, ctx.locations || {}) : null) : null;
      const mismatched = !!(named && namedId && namedId !== locationId);
      const host = mismatched
        ? (character.placeMemory[namedId] || (character.placeMemory[namedId] = { visits: 1, notes: [], flags: {} }))
        : p;
      const hostId = mismatched ? namedId : locationId;
      host.subPlaces = host.subPlaces || {};
      const slug = host.subPlaces[slugAsSaid] ? slugAsSaid : roomMeant(host.subPlaces, fullName)?.slug || slugAsSaid;   // ⛔ CCODE-1163: never a second time under a longer name
      if (host.subPlaces[slug] || Object.keys(host.subPlaces).length < CAPS.subPlaces) {
        const prev = host.subPlaces[slug] || {};
        host.subPlaces[slug] = {
          name: prev.name || name,
          parentId: hostId,                       // EXPLICIT containment — never re-inferred
          day: prev.day ?? ctx.day ?? null,
          // SNG-555: FIRST SEEN and LAST SEEN are different facts and there was only one field. `day` is the day this room
          // was first recorded and never moved again, so a room entered on day 7 and lived in through day 12 still reads
          // "day 7" -- which makes it impossible to ask "was I in here recently?", the exact question a resumed scene needs.
          lastSeen: ctx.day ?? prev.lastSeen ?? prev.day ?? null,
          visited: prev.visited || u.subPlace.visited !== false,
          note: u.subPlace.note ? smartClamp(String(u.subPlace.note), 200) : prev.note || "", // SNG-152
          ...(roomHere ? { within: roomHere.name } : prev.within ? { within: prev.within } : {}),   // CCODE-971: a room inside a room of this town
          ...(named && !namedId && !roomHere ? { parentUnresolved: smartClamp(named, 60) } : {}) // named a place we don't know — keep the claim
        };
        if (mismatched) notes.push(`"${name}" was placed in ${namedId} (the fiction named it), not ${locationId}`);
        // ⛔ SNG-555 — RECORDING THAT A ROOM EXISTS IS NOT RECORDING THAT YOU ARE IN IT.
        // Erik walked Usnea into Orla's workshop, reloaded, and the game put him back outside. Both interiors were already
        // on the record — `Amber Lath Wayhouse — Upstairs East Room` and `Edge District Lane — Orla's patch`, visited and
        // correctly parented — and the record still could not say which one he was STANDING IN. `currentLocationId` names
        // the PARENT, deliberately: the moveTo contract says a sub-place is not a destination. So the only trace of the
        // interior was free text in `sceneState.setting`, which the model rewrites every beat. ⚠️ THE PLACE SURVIVED THE
        // RELOAD AND THE POSITION DID NOT — eleven rooms known at that location, and no answer to "which one".
        // ⛑ A VISIT IS A MOVE INTO, and the write that marks a room visited is the only moment that knows it.
        if (host.subPlaces[slug].visited) host.lastEntered = { slug, name: host.subPlaces[slug].name, day: ctx.day ?? null };
      }
    }
    if (u.flag && typeof u.flag === "object") {
      for (const [k, v] of Object.entries(u.flag).slice(0, 2)) {
        if (Object.keys(p.flags).length < CAPS.flags || k in p.flags) {
          p.flags[String(k).slice(0, 40)] = typeof v === "boolean" ? v : smartClamp(String(v), 120); // SNG-152
        }
      }
    }
  }
  if (notes.length) p._containmentNotes = notes.slice(-4);
  return p;
}

/** How far a telling may take them on its own say, in days: across the water or over the hill. Anything longer is a road, with its days and its bread. */
export const TOLD_THERE_DAYS = 1.5;
/** ⛔ CCODE-1163 (F451): a telling sent them to a place and the engine kept them where they stood: kept for the card, so a short way already told isn't paid for and told again. Pure → `{ destId }` or undefined. */
export const tellingTookThem = (destId, days) => (destId && Number.isFinite(Number(days)) && days != null && Number(days) <= TOLD_THERE_DAYS ? { destId } : undefined);

/** CCODE-828 (§19b): a telling happened here on this day. It is the place the telling began in: one they walked to in it was told without anybody knowing how long they had been gone. Changes the save. */
export function markSeen(character, locationId, day) { const p = character?.placeMemory?.[locationId]; if (p && day != null) p.seen = day; return p || null; }
/** HOW LONG THEY HAVE BEEN GONE: `{since, days, left}`, or null when they were here a moment ago or never. `left`: they were somewhere else in between, and didn't just let the days go by here. A save from before this has the rooms' own days. Pure. */
export function awayFrom(character, locationId, day) {
  const all = character?.placeMemory || {}, seenAt = p => p?.seen ?? Object.values(p?.subPlaces || {}).reduce((m, s) => (Number.isFinite(s?.lastSeen) && (m == null || s.lastSeen > m) ? s.lastSeen : m), null), since = seenAt(all[locationId]);
  if (since == null || day == null || day <= since) return null;
  const left = Object.entries(all).some(([id, p]) => id !== locationId && seenAt(p) != null && seenAt(p) >= since), days = day - since;
  return left || days >= 2 ? { since, days, left } : null;
}
/** ⛔ COMING BACK READS THE GAP: the same place, so many days older. Null when there is none. Pure. */
export function backForGM(character, locationId, day) {
  const g = awayFrom(character, locationId, day); if (!g) return null;
  const you = character?.name || "The character", n = `${g.days} day${g.days === 1 ? "" : "s"}`;
  return `${g.left ? `${you} was last here on day ${g.since}, ${n} ago` : `${n} have gone by here since the last telling, on day ${g.since}`}. It is the same place, ${n} older: the same people at the same work, and the same doors. What they were in the middle of then is done or further on. Show one small thing that has changed. Don't start anything from scratch that was begun here.`;
}

/** History block for the GM on arrival/each turn: what THIS character knows
 *  changed here. The GM must honor these as established fact. */
/** SNG-555: the sub-place this character was last recorded entering HERE, or null. ⚠️ This is place MEMORY, so after
 *  leaving and returning it means "where you were last time" — the live answer lives on the scene, which is cleared on
 *  every real move. Both matter and they are not the same fact; `standingIn` below is the one that is true right now. */
export function lastEnteredSubPlace(character, locationId) {
  const le = character?.placeMemory?.[locationId]?.lastEntered;
  return le && le.slug ? le : null;
}

/** ⛔ CCODE-761 — THE ROOM ENTERED *THIS BEAT*, or null. `lastEntered` is memory: it goes on naming a room long after the character has walked out, and
 *  the turn read it as news, so every beat at that town put Vell back in her copyist's room. `before` is the `lastEntered` object as it stood before the
 *  beat's place updates; each entry writes a fresh object, so walking back into the same room is still an entry. PURE. */
export function enteredThisBeat(character, locationId, before) {
  const le = lastEnteredSubPlace(character, locationId);
  return le && le !== before ? le : null;
}

export function placeMemoryForGM(character, locationId, { standingIn = null } = {}) {
  const p = character.placeMemory?.[locationId];
  if (!p || (!p.notes.length && !Object.keys(p.flags).length && !Object.keys(p.subPlaces || {}).length && p.visits <= 1)) return null;
  const parts = [`Visits: ${p.visits}${p.lastVisit != null ? ` (last: day ${p.lastVisit})` : ""}`];
  // ⛔ SNG-555 — SAY WHERE THEY ARE STANDING, FIRST. The block below lists every room known here; before this line it
  // listed them all equally and the prompt had no way to say which one the character is IN. A model reading eleven
  // interiors with no position picks one — usually the one it wrote about most — which is how a reload put Usnea back
  // outside a workshop she was inside of. ⚠️ It is stated as a fact to honour, not a hint, because it IS the record.
  if (standingIn?.name) parts.unshift(`STANDING IN: ${standingIn.name} — a named spot INSIDE this location. The character is INSIDE it right now; open the beat there and do not put them back outside it unless the fiction walks them out.`);
  if (p.notes.length) parts.push(`Durable changes & discoveries:\n${p.notes.map(n => `  - ${n}`).join("\n")}`);
  const flags = Object.entries(p.flags);
  if (flags.length) parts.push(`Standing facts: ${flags.map(([k, v]) => `${k}=${v}`).join(", ")}`);
  const subs = Object.values(p.subPlaces || {});
  if (subs.length) parts.push(`Known places within: ${subs.map(sp => `${sp.name}${sp.visited ? "" : " (heard of only)"}${sp.note ? ` — ${sp.note}` : ""}`).join("; ")}`);
  return parts.join("\n");
}

/** SNG-176: RECALL — the places the player's own words name, found anywhere in the save.
 *
 *  Erik asked where his mother's house was and the GM had nothing. The record almost certainly
 *  existed; it was simply out of scope from wherever he was standing. Every world block the GM gets
 *  is keyed to the CURRENT location, and present-location scoping is exactly wrong for memory — a
 *  mother's house, a hometown, a grave are precisely the places you are NOT standing in when you
 *  speak of them.
 *
 *  This is SELECTION, not volume (§3): the question says which records matter, so the block stays
 *  small. Deterministic name matching, no model call — `namematch` already resolves entities the
 *  same way everywhere, and a Haiku round-trip would add latency to buy worse recall.
 *
 *  Searches locations, their sub-places, and the character's place memory. Known places return with
 *  their remembered detail; a place the player NAMES that is REAL but unvisited returns marked
 *  route-unknown (RUNNING_FIXES A5), so the GM confirms it exists rather than denying authored content.
 *  Returns [] when the turn names nothing.
 */
export function recallPlaces(character, text, { locations = {}, limit = 3, isKnown = null } = {}) {
  const words = String(text || "").trim();
  if (words.length < 3) return [];
  const known = typeof isKnown === "function" ? isKnown : (() => true);
  const knownHits = [], subHits = [], farHits = [];
  const seen = new Set();

  // A phrase matches a record when the record's NAME appears in what the player said. Matching the
  // other way round would let a two-word place name swallow the sentence.
  const mentions = (name) => {
    const n = normName(name);
    if (!n || n.length < 4) return false;
    return normName(words).includes(n);
  };

  for (const [locId, loc] of Object.entries(locations)) {
    // ⛑ CCODE-689 (place names, N4): a place the player names by an old name is still that place
    if (!loc?.name || seen.has(locId) || ![loc.name, ...(Array.isArray(loc.aliases) ? loc.aliases : [])].some(mentions)) continue;
    seen.add(locId);
    const mem = character?.placeMemory?.[locId];
    if (mem || known(locId)) {
      knownHits.push({ key: locId, kind: "location", name: loc.name, locationId: locId, known: true,
        detail: placeMemoryForGM(character, locId) || (mem ? null : "heard of, never visited") });
    } else {
      // RUNNING_FIXES A5: the player NAMED a place that EXISTS in the atlas but this character has not
      // been to. Whether they KNOW of it is a different question from whether it is REAL — and the two
      // were collapsed, so the GM answered "not in the world" for authored, manifested, connected
      // locations (The Blocklands). Surface it as real-but-route-unknown so the GM confirms it exists
      // and says the way is not yet known — never denies authored content the player already paid for.
      farHits.push({ key: locId, kind: "location", name: loc.name, locationId: locId, known: false, detail: null });
    }
  }

  for (const [locId, p] of Object.entries(character?.placeMemory || {})) {
    for (const sp of Object.values(p?.subPlaces || {})) {
      if (!sp?.name || !mentions(sp.name)) continue;
      const key = `${sp.parentId || locId}/${subPlaceSlug(sp.name)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const parentId = sp.parentId || locId;
      const parent = locations[parentId];
      subHits.push({ key, kind: "sub-place", name: sp.name, locationId: parentId, known: true,
        detail: `within ${parent?.name || parentId}${sp.visited ? "" : " (heard of only)"}${sp.note ? ` — ${sp.note}` : ""}` });
    }
  }
  // Known places (richer detail) and named sub-places first, then the real-but-unknown named places —
  // so a far place the player mentioned never crowds out somewhere they actually remember.
  return [...knownHits, ...subHits, ...farHits].slice(0, limit);
}

/** Render recalled places for the GM prompt. Empty string when the turn named nothing — a block
 *  that costs nothing on the turns that ask nothing is what makes §3's budget work. Places the
 *  character KNOWS render with their detail; places the player NAMED that are REAL but unvisited
 *  (RUNNING_FIXES A5) render under an explicit instruction so the GM confirms they exist and says the
 *  way is unknown — absence from the character's memory is never rendered as absence from the world. */
export function recallForGM(character, text, opts = {}) {
  const hits = recallPlaces(character, text, opts);
  if (!hits.length) return "";
  const lines = [];
  for (const h of hits.filter(h => h.known !== false)) lines.push(`- ${h.name} (${h.kind}): ${h.detail || "known of, nothing recorded yet"}`);
  const far = hits.filter(h => h.known === false);
  if (far.length) {
    lines.push(`NAMED BY THE PLAYER — REAL PLACES THIS CHARACTER HAS NOT BEEN TO. These EXIST in the world; the character does not know the way. Confirm each is real and that the route is not yet known (offer to seek it) — NEVER say it does not exist or is "not a named location":`);
    for (const h of far) lines.push(`- ${h.name}`);
  }
  return lines.join("\n");
}

/* ═══ R28 (ERIK 2026-09-02) — AUTHORED GROUND IS CANON; THE GENERATOR FILLS THE REST.
 *
 * ⛔ `local_layouts.json` HAS BEEN AUTHORED, VALIDATED AND UNREAD SINCE 2026-08-14. 18 of 135 places,
 * 84 placed sites, 6 extent features — and its only consumer was the test that reported it disagreeing
 * with the generator. ⚠️ Deferring to it by switching that test off would have DROPPED 18 hand-authored
 * layouts rather than promoting them.
 *
 * ⚠️ THIS IS THE SAME SHAPE THE REGION TIER ALREADY USES. `region_maps.json` gives 4 of 38 regions an
 * authored layer over generated ground, and app.js overlays it with `fromCentre(bearing, km)`. Its own
 * comment says the frame is "the same frame localMap uses one tier down" — this is that tier.
 *
 * ⛔ AND IT IS NOT A MAP. There is no place-level canvas — the app has a world globe and a region map and
 * nothing below. ⚠️ THE AUTHORED GROUND DOES NOT NEED ONE TO BE LOAD-BEARING: a bearing and a distance
 * are a sentence, and the narrator is the surface that has always been there. A well at the centre and a
 * river 2.2 miles southwest is something the GM can say; it does not have to be something a player
 * clicks.
 *
 * ⚠️ THE OTHER 117 PLACES GET NOTHING, AND THAT IS THE DOMINANT CASE. It must read as deliberate rather
 * than broken — so this returns null rather than inventing a layout, exactly as the region tier does. */
const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];

/** ⚠️ A BEARING IS A NUMBER AND A DIRECTION IS A WORD. The authored file writes 0..360 in some entries and
 *  -180..180 in others — the same convention split content_ci had to handle — so it is normalised here
 *  rather than at every call site. */
export function compassOf(bearing) {
  const b = ((Number(bearing) || 0) % 360 + 360) % 360;
  return COMPASS[Math.round(b / 45) % 8];
}

/** ⚠️ METRES BELOW A MILE, MILES ABOVE IT — nobody says "3540 metres" about a river they walk to. */
function span(metres) {
  const m = Number(metres) || 0;
  if (m < 1000) return `${Math.round(m / 10) * 10} m`;
  const mi = m / 1609.34;
  return `${mi < 10 ? mi.toFixed(1) : Math.round(mi)} mi`;
}

/** ⛔ R28 — THE AUTHORED GROUND OF ONE PLACE, as the GM should hear it, or null where none is authored.
 *  ⚠️ `_measured` IS DELIBERATELY NOT READ. It is the generator's record of the same terrain, kept for
 *  the drift handshake; the ruling is that the AUTHORED figures are the ones in play, so a river
 *  distance the generator computes differently stops mattering here. */
export function authoredGroundFor(locationId, layouts) {
  const L = layouts && layouts[locationId];
  if (!L || (!(L.sites || []).length && !(L.extent || []).length)) return null;
  const lines = [];
  for (const f of L.extent || []) {
    if (!f?.name) continue;
    // ⚠️ THE SAME RULE THE SITES USE. "The Village (built) — 0 m north" is not a sentence; a feature
    // that IS the centre is at the centre.
    const fm = Number(f.fromMetres);
    const where = !Number.isFinite(fm) ? ""
      : fm < 25 ? " — at the centre"
      : ` — ${span(fm)} ${compassOf(f.bearing)}`;
    lines.push(`${f.name}${f.kind ? ` (${f.kind})` : ""}${where}`);
  }
  for (const s of L.sites || []) {
    if (!s?.name) continue;
    const lm = s.localMap || {};
    // ⚠️ THE CENTRE IS A PLACE, NOT A DISTANCE OF ZERO. "0 m north" is not a sentence.
    const at = (Number(lm.metres) || 0) < 25
      ? "at the centre"
      : `${span(lm.metres)} ${compassOf(lm.bearing)} of centre`;
    lines.push(`${s.name} — ${at}`);
  }
  if (!lines.length) return null;
  return { radiusMetres: L.radiusMetres ?? null, lines,
    text: `${lines.map(l => "- " + l).join("\n")}` };
}

/** ⛔ THE GM BLOCK. Authored where authored exists; SILENT everywhere else — 117 of 135 places have no
 *  layout and a narrator told "no ground is recorded" would start apologising for the world. */
export function groundForGM(locationId, layouts) {
  const g = authoredGroundFor(locationId, layouts);
  if (!g) return "";
  const head = g.radiusMetres ? `Within about ${span(g.radiusMetres)} of the centre:` : "The ground here:";
  return `${head}\n${g.text}`;
}
