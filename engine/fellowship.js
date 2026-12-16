// engine/fellowship.js — WHO HAS THROWN IN WITH YOU, WHICH BAND THEY STAND IN, AND WHERE THEY ARE.
//
// ⛔ ERIK 2026-09-12, THE RULING THIS FILE IS SHAPED BY: "Silas has a band right now under the Fellowship of the Fell... but he'll
// likely have other bands as he adventures... so don't make everything about a single band. And we'll need to be able to form them
// into a legion later." ⚠️ SO THERE IS NO `theBand` ANYWHERE IN HERE. Every function takes or returns UNITS, plural, addressed by
// id; nothing indexes `bands[0]`; and every row carries the unit it belongs to, so a roster of three bands reads as three bands.
//
// ⛑ AND THE LEGION NEEDS NO NEW CONTAINER, which is the long-game answer: `engine/group.js` already draws the distinction Erik is
// reaching for — "a legion is deep; a band is broad and thin... a legion may have ZERO KNOW coverage" — and `legionClash` already
// resolves one. A legion is therefore a UNIT WHOSE CONTINGENTS ARE THE CONTINGENTS OF SEVERAL BANDS, with `formedFrom` naming them.
// `contingentsOf`, `bandCan` and `bandStrength` are already written against contingents and would not change a line. ⚠️ I HAVE NOT
// BUILT THE FORMING: an engine export with no caller is a test-only export, `wiring_audit` ratchets those, and a panel that offers
// to form a legion before the forming exists is exactly the message-claiming-a-mechanism defect this project keeps catching.
//
// ⛔ SPEC_SNG-541 (Aevi 2026-09-12) — THE POOL IS A VIEW, NOT A CONTAINER: "every member of the Fellowship who is not in `company`
// today. Nothing to migrate, nothing to keep in sync, and no way for the two lists to disagree." Membership is being IN a band;
// posture is being AT YOUR SIDE. The two are independent, which is why Silas's save read as broken: six sworn, nobody beside him.
//
// PURE. Every function reads the character and content and returns data; the writers stay `recruit`/`partCompany` in company.js.
import { contingentsOf, bandCan, bandStrength, resolvedUnit, legionParts, leaderOf, leaderBonusOf, kitSummary, onMissionWith } from "./melee.js";   // CCODE-405/406 · CCODE-445: a legion reads through its parts, and its leader is priced
import { unitCarriedSubstrate } from "./substrate.js";   // CCODE-408: what it carries that moves the ground
import { activeCompany, bondAllowsForward, withYou, stayedAway } from "./company.js";
import { companyPlaces } from "./ladder.js";
import { derivedLevel, authoredFor } from "./npcsheet.js";
import { walkingDays, bearingBetween } from "./worldmap.js";

const num = (v, d = null) => (Number.isFinite(Number(v)) ? Number(v) : d);
const arr = (v) => (Array.isArray(v) ? v : []);

/** ⛔ AEVI'S §4: "Families read as verbs, not tags. `SHAPE/HARM` on a card is a database. 'shapes and harms' is a person." */
const FAMILY_VERBS = {
  SHAPE: "shapes", HARM: "harms", PROTECT: "protects", KNOW: "knows",
  RESTORE: "restores", MOVE: "moves", INFLUENCE: "sways", SUSTAIN: "sustains",
};

/** The verbs for a `does` list, joined as a person rather than a record. ⚠️ TWO IS THE LIMIT IN A ROW (her rule: "a row that lists
 *  everything ranks nothing"); a caller asks for more only in a detail view. An unknown family is dropped, never printed raw. */
function familyVerbs(does = [], limit = 2) {
  const verbs = arr(does).map(d => FAMILY_VERBS[String(d || "").toUpperCase()]).filter(Boolean);
  const shown = limit > 0 ? verbs.slice(0, limit) : verbs;
  if (!shown.length) return null;
  if (shown.length === 1) return shown[0];
  return shown.slice(0, -1).join(", ") + " and " + shown[shown.length - 1];
}

/** ⛔ THE DERIVED HEADCOUNT, NEVER `band.count`. Aevi: "never print `count: 6` to a player. It is six people and they have names" —
 *  and the deeper reason is the one she ruled on the energy counts the same day: a stored copy of a derived number is a staleness
 *  generator. `melee.js` learned this already ("my first version kept num(band.count, 0) here"). The contingents are the truth. */
function unitHead(unit) {
  return contingentsOf(unit).reduce((a, c) => a + Math.max(0, num(c.n, 0)), 0);
}

/** Every unit you command, normalised and PLURAL. ⚠️ Returns [] for a character with no bands rather than a fabricated one. */
/** ⛔ CCODE-406 — WHAT ONE PERSON'S LEVEL IS, ONCE. ⚑ Caught on the screen: the leader picker offered "Pell Ran Marsh level 9" while
 *  the roster two lines above it said level 35, because `derivedLevel` needs its context — the day, the MERGED `rules.npcStanding`
 *  bag, and the authored record beside the registry one — and my new lookup passed none of it.
 *  ⚠️ `memberRows`'s own comment records this trap exactly: reading `rules.resolution.npcStanding` instead of the merged
 *  `rules.npcStanding` makes `tierFromRole` return null and collapses everyone to level 1, and Erik caught that within an hour.
 *  Passing NO cfg is the same trap in its worst form — so there is now one function, and every surface asks it. */
export function levelOfPerson(character, id, { content = {}, worldDay = null, cfg = null } = {}) {
  if (!id) return 0;
  if (String(id) === "player") return num(character?.level, 0) || 0;
  // ⛔ CCODE-408 (Erik: "I saw Marengo at a low level in the band screen") — A COMPANION STANDS AT THE LEVEL OF THE CHARACTER THEY
  // TRAVEL WITH. ⚑ Maren (Marrow) Ossitide — a legendary Ashwarden warden, travelling with a level-33 Silas — priced at 15 on the band
  // screen, and the other EIGHT companions priced at 0: `content.companions` was never a source here, so a companion only had a level
  // at all if they happened to also be a registry record, and that record carries no `level` or `tier` to derive one from.
  // ⚠️ THE RULE IS NOT MINE. `presenceSheet` already states it where companions fight: "a modest floor that scales with the character
  // they travel with, because a companion of a level-9 character is not a level-1 bystander." This is that rule, reaching the roster.
  // ⚠️ An authored level on the companion still wins — none of the nine carries one today, and the day one does it is theirs.
  const npcs = content?.npcs || {};
  const sheetCfg = cfg || content?.rules?.npcStanding || content?.rules?.resolution?.npcStanding || {};
  // ⛔ CCODE-411 — THE AUTHORED FIGURE IS FOUND THE WAY THE FIGHT FINDS IT, by `authoredFor`, not by the registry's id alone. ⚑ Halvex
  // Coil is filed on Loki's save as `churn-revel-orchestrator`, and Fendt on Usnea's as `fendt-filtration-engineer`: `npcs[id]` found
  // no authored record for either, so the roster priced them from the registry copy while the fight priced the man.
  const derivedOf = (entry) => num(derivedLevel(entry, { day: worldDay, cfg: sheetCfg, authored: authoredFor(entry, { npcs }) || npcs[id] || null }), 0) || 0;
  const travels = (character?.companions || []).some(x => String(x?.id || x) === String(id));
  if (travels) {
    const def = content?.companions?.[id] || null;
    const own = num(def?.level, 0) || num(character?.npcRegistry?.[id]?.level, 0) || 0;
    if (own) return own;
    // ⛔ CCODE-451 (Erik: "silas' save has Maren at lvl 33 but she's actually in the mid 60s") — A COMPANION WHO IS ALSO A PERSON IS AT
    // LEAST THEMSELVES. The character's level is a FLOOR (CCODE-408: "a companion of a level-9 character is not a level-1 bystander"), and
    // this branch returned the floor before asking who she is: her registry record resolves, by alias, to the authored legendary warden
    // (`maren_ossitide`), whose own derived level on world day 81 is 63. The higher of the two, so the floor still holds for the eight
    // companions who are nobody's record.
    const entry = character?.npcRegistry?.[id] || null;
    return Math.max(entry ? derivedOf(entry) : 0, num(character?.level, 0) || 0);
  }
  const entry = character?.npcRegistry?.[id] || npcs[id] || character?.generated?.npc?.[id] || null;
  if (!entry) return 0;
  return derivedOf(entry);
}

export function unitsOf(character, { cfg = null, content = null, worldDay = null } = {}) {
  const all = arr(character?.bands);
  // ⛔ CCODE-406 — THE LEVEL LOOKUP THE BONUS IS PRICED FROM, supplied HERE because this is the one reader every surface goes through.
  // ⚠️ `melee.js` takes it injected (it has no imports and must not gain any), which means a caller that forgets it silently gets NO
  // bonus — so it is wired at the single door rather than at each of the four readers that would have to remember.
  const levelOf = (id) => levelOfPerson(character, id, { content: content || {}, worldDay, cfg: content?.rules?.npcStanding || null });
  const lopts = { levelOf, cfg: cfg || {} };
  return all.filter(b => b && (b.id || b.name)).map(b => ({
    id: String(b.id || b.name),
    name: b.name || String(b.id),
    seatId: b.from || null,          // where the unit was raised, and its seat until something says otherwise
    quality: num(b.quality, 1),
    condition: b.condition || "fresh",
    raisedDay: num(b.raisedDay, null),
    losses: num(b.losses, 0),
    // ⛔ CCODE-405 — A LEGION OWNS NO CONTINGENTS, so every derived number here reads the RESOLVED unit: its own plus every part's.
    // ⚠️ `memberRows` below still walks the STORED contingents, which is what keeps a legion's people from being listed twice — once
    // under their band and once under the legion they stand in. The aggregate is resolved; the roster is not.
    head: unitHead(resolvedUnit(all, b, lopts)),
    can: bandCan(resolvedUnit(all, b, lopts)),
    worth: bandStrength(resolvedUnit(all, b, lopts), {}),
    resolved: resolvedUnit(all, b, lopts),       // the unit-shaped object a strength/gap reader must be handed
    // ⛔ CCODE-406 (Erik): "Legions have commanders and unit captains. Those positions should grant bonuses... like a scaled up band."
    leader: (() => { const w = leaderOf(b); return w ? { ...w, level: levelOf(w.id) } : null; })(),
    leaderBonus: leaderBonusOf(b, lopts),        // ⚠️ the PART's own captain; a legion's commander is priced on the legion row
    // ⛔ CCODE-408 — what it carries that moves the ground: its people's auras and the artifacts it holds, summed and itemised. A
    // LEGION is priced over its resolved contingents, because its people are in its parts.
    carried: unitCarriedSubstrate(b, { items: content?.items || {}, companions: content?.companions || {},
      contingents: resolvedContingentsFor(all, b, lopts), aurasOff: character?.aurasOff || null }),
    formedFrom: arr(b.formedFrom).map(String),   // ⛑ NO LONGER EMPTY: the bands this legion is formed from (CCODE-405)
    stance: ["cautious", "balanced", "aggressive"].includes(String(b.stance)) ? String(b.stance) : "balanced",   // ⛔ CCODE-448: how its turn is cut
    mission: b.mission && typeof b.mission === "object" ? { ...b.mission } : null,   // ⛔ CCODE-453: away, and on what
    parts: legionParts(all, b).map(p => ({ id: String(p.id), name: p.name || String(p.id), condition: p.condition || "fresh" })),
    // ⛔ ERIK'S LEGION TAG — "they gain a legion tag... which legion are they in". Set on a band that stands in one, null otherwise.
    inLegion: b.inLegion ? String(b.inLegion) : null,
    isLegion: arr(b.formedFrom).length > 0,
    // ⛔ AND WHERE IT STANDS, which is only a question once it has been CALLED: a unit on paper is a plan and is nowhere.
    called: b.called || null,
    posture: b.posture || null,
    locationId: b.locationId || null,
    // ⛔ CCODE-360: OTHER PLAYERS' CHARACTERS WHO CHOSE TO JOIN — beside the contingents, never among them, so no strength,
    // threat or clash ever counts them.
    travelers: arr(b.travelers).filter(t => t && t.characterId),
    unit: b,
  }));
}

/** The resolved contingent list a carried-power reading needs — a legion's people live in its parts. */
function resolvedContingentsFor(all, b, lopts) {
  return resolvedUnit(all, b, lopts)?.contingents || [];
}

/** ⛔ ONE ROW PER STANDING, ACROSS EVERY UNIT — the roster Erik asked for: "everyone listed with their level and primary functions."
 *  A contingent with an `npcId` is a PERSON (name, level, whereabouts); one without is HANDS (n of them, what they do, and no
 *  invented identity). ⚠️ Both belong on the roster: a band is people and bodies by construction, and a roster that hid the bodies
 *  would under-report the very unit it describes. Each row names its unit, so the plural case needs no grouping logic. */
function memberRows(character, { content = {}, worldDay = null, cfg = null, includeHands = true } = {}) {
  const npcs = content?.npcs || {};
  const reg = character?.npcRegistry || {};
  const side = new Set(withYou(character).map(m => m.npcId));   // ⛔ CCODE-932: somebody who stayed behind is not at your side
  const stayed = new Map(activeCompany(character).filter(m => stayedAway(m, character?.currentLocationId)).map(m => [String(m.npcId), m.staysAt]));
  // ⛔ THE MERGED BAG, NOT THE RAW SUB-BLOCK. `rules.npcStanding` is where `state.js` merges the authored
  // `tier_signals` table in; `rules.resolution.npcStanding` is the file's own copy and carries `tierFloor`
  // WITHOUT the signals. Reading the wrong one made `tierFromRole` return null for everyone, so every person
  // with no authored level collapsed to 1 — Aldric and Dara read level 1 on Erik's screen and he caught it in
  // an hour. ⚠️ `scripts/npc_pipeline.mjs` records this exact trap in its own header and I walked into it anyway.
  const sheetCfg = cfg || content?.rules?.npcStanding || content?.rules?.resolution?.npcStanding || {};
  const rows = [];
  for (const u of unitsOf(character)) {
    for (const [ci, c] of contingentsOf(u.unit).entries()) {
      const id = c.npcId ? String(c.npcId) : null;
      if (!id) {
        if (!includeHands || !(num(c.n, 0) > 0)) continue;
        rows.push({
          kind: "hands", id: null, unitId: u.id, unitName: u.name, n: num(c.n, 0), name: null,
          what: c.what || null, does: arr(c.does), verbs: familyVerbs(c.does), level: null,
          atSide: false, quality: num(c.quality, u.quality),
          // ⛔ CCODE-409 — WHAT THEY ARE, and WHICH contingent this is: a row that can be relabelled has to say where it lives, or an
          // edit would land on whichever contingent happened to match first.
          unitKind: c.kind || null, wards: arr(c.wards), crafts: arr(c.crafts), contingentIndex: ci,
        });
        continue;
      }
      const entry = reg[id] || npcs[id] || { id };
      const authored = npcs[id] || null;
      rows.push({
        kind: "person", id, unitId: u.id, unitName: u.name, n: num(c.n, 1),
        name: entry.name || authored?.name || id,
        what: c.what || entry.role || null,
        does: arr(c.does), verbs: familyVerbs(c.does),
        level: levelOfPerson(character, id, { content, worldDay, cfg: sheetCfg }),   // CCODE-406: the one answer, so no two surfaces disagree
        atSide: side.has(id),
        quality: num(c.quality, u.quality),
        entry, authored, seatId: u.seatId, ...(stayed.has(id) ? { stayed: stayed.get(id) } : {}),
      });
    }
  }
  return rows;
}

/** ⛔ THE POOL IS A VIEW (Aevi's §1): sworn, and not at your side today. No third container, so the two lists cannot disagree. */
export function poolRows(character, opts = {}) { return memberRows(character, opts).filter(r => !r.atSide); }

/** …and its other half: sworn AND here. ⚠️ A person can be at your side without being in a band; that is `activeCompany`'s list and
 *  deliberately not this one. This answers "who of my bands walks with me", which is the question the roster header asks. */
export function atSideRows(character, opts = {}) { return memberRows(character, opts).filter(r => r.atSide); }

/** ⛔ WHERE THEY ARE, WITH THE BASIS NAMED — Erik: "it should list where those people are located currently, if not in my vicinity."
 *  The chain is honest and each rung says which rung it is, because the one thing worse than not knowing where someone is, is being
 *  told confidently: at your side (a fact) → last seen (a fact with a date) → an authored home → the unit's seat → where you met.
 *  ⚠️ NO INVENTED POSITION: a row with nothing behind it says so. Distance and direction use the world's own words
 *  (hubward/outward/spinward/widdershins, via `bearingBetween`), never a compass this setting does not have. */
export function wherePerson(row, { locations = {}, generated = {}, holdings = [], hereId = null, worldDay = null } = {}) {
  if (row?.atSide) return { line: "here, with you", basis: "at your side", locationId: hereId || null, days: 0 };
  const e = row?.entry || {};
  const pick = row?.stayed?.locationId ? { id: row.stayed.locationId, basis: "stayed behind", day: num(row.stayed.day, null) }   // ⛔ CCODE-932: where you left them
    : e.lastSeen?.locationId ? { id: e.lastSeen.locationId, basis: "last seen", day: num(e.lastSeen.day, null) }
    : row?.authored?.homeLocation ? { id: row.authored.homeLocation, basis: "home" }
    : row?.seatId ? { id: row.seatId, basis: "with the band" }
    : e.firstMet?.locationId ? { id: e.firstMet.locationId, basis: "where you met", day: num(e.firstMet.day, null) }
    : null;
  if (!pick) return { line: "you do not know where they are", basis: "nothing on the record", locationId: null, days: null };
  const where = placeOf(pick.id, { locations, generated, holdings });
  const seat = pick.basis === "with the band";
  // ⚠️ A PLACE THAT RESOLVES TO NOTHING IS NOT A PLACE TO PRINT. The slug is the one thing a player must never be shown, so an
  // unresolvable id degrades to the fact that survives it: they are with their band, or you simply do not know.
  if (!where) return { line: seat ? "with the band" : "you do not know where they are", basis: seat ? pick.basis : "nothing that resolves", locationId: null, days: null };
  const stale = pick.basis === "last seen" && pick.day != null && worldDay != null && worldDay - pick.day >= 14
    ? ` (as of day ${pick.day})` : "";
  if (hereId && (where.id === hereId || where.posId === hereId)) {
    return { line: `here at ${where.name}${stale}`, basis: pick.basis, locationId: where.id, days: 0 };
  }
  const from = hereId ? (locations?.[hereId] || generated?.[hereId] || null) : null;
  const days = from && where.pos ? walkingDays(from, where.pos) : null;
  const bear = from && where.pos ? bearingBetween(from, where.pos) : null;
  const far = days == null ? "" : `, ${dayWord(days)}${bear?.phrase ? ` ${bear.phrase}` : ""}`;
  return {
    line: `${seat ? "with the band at" : pick.basis === "stayed behind" ? "stayed at" : "at"} ${where.name}${far}${stale}`,
    basis: pick.basis, locationId: where.id, bearing: bear?.phrase || null,
    days: days == null ? null : Math.round(days * 10) / 10,
  };
}

/** ⛔ A PLACE IS THREE THINGS HERE, AND THE ROSTER NEEDS ALL THREE: an authored location, a place the fiction minted
 *  (`character.generated.location` — where a good half of Silas's world lives), or A HOLDING OF YOURS. The band's seat reads
 *  `the-fell-pell`, which is a HOLDING id standing at Millbrook, so resolving against `locations` alone printed the slug straight
 *  at the player. ⚠️ The display name and the point to measure from are returned separately, because a holding is named in its own
 *  right and located at somewhere else. Returns null when the id resolves to nothing, which the caller must then not print. */
function placeOf(id, { locations = {}, generated = {}, holdings = [] } = {}) {
  if (!id) return null;
  const loc = locations?.[id] || generated?.[id] || null;
  if (loc) return { id, name: loc.name || id, posId: id, pos: loc };
  const hold = arr(holdings).find(h => h && h.id === id);
  if (!hold) return null;
  const at = hold.locationId ? (locations?.[hold.locationId] || generated?.[hold.locationId] || null) : null;
  return { id, name: hold.name || id, posId: hold.locationId || null, pos: at, isHolding: true };
}

/** ⚠️ A DIFFERENT PLACE IS NEVER "no distance at all". Measured on Silas's save, the walk from Whistling Woman Post to Millbrook
 *  rounds to zero days — true, and a sentence that then reads "at Millbrook, no distance at all" tells a player their man is both
 *  elsewhere and here. Under a day is `within the day`, which is the fact and reads like one. */
function dayWord(days) {
  const raw = Math.max(0, num(days, 0));
  if (raw < 0.75) return "within the day";
  const d = Math.round(raw);
  const words = ["", "one day", "two days", "three days", "four days", "five days", "six days", "seven days"];
  return words[d] || `${d} days`;
}

/** ⛔ CAN THEY COME FORWARD — the refusal WITH ITS REASON, because `recruit` returns a bare `null` over the cap, and a button that
 *  fails silently is the defect I shipped in the holds screen a week ago. ⚠️ THE CAP IS ERIK'S (3 by level 10, 6 not long after)
 *  and `companyPlaces` already reads it; this only says so in words a player can act on. */
export function canBringForward(character, row, { ladder = null } = {}) {
  if (!row || row.kind !== "person") return { ok: false, why: "hands stay with their band" };
  if (row.atSide) return { ok: false, why: `${row.name} is already at your side` };
  const away = onMissionWith(character?.bands, row.id);   // ⛔ CCODE-453: those who went — not those who stayed
  if (away) return { ok: false, why: `${row.name} is away with ${away.name || "the band"} on a mission` };
  // ⛔ CCODE-511 · ERIK, IN PLAY 2026-09-25: "The bond level should only gate who you can bring forward (the
  // ones you can select preferred skills for etc.) while anyone who joins you for whatever reason in the story
  // can and should be reflected in your party list and CAN help in fights — or can hide behind you."
  // ⛑ THIS IS WHERE THE BOND BELONGS, and it is the only place it now sits. `isRecruitable` used to refuse
  // the JOIN on the same test — 39 of 133 people met across all 16 saves, and 0 of 5 for the character Erik was
  // playing — so the story kept sending people the sheet would not record.
  const rec = character?.npcRegistry?.[row.id] || null;
  if (rec && !bondAllowsForward(rec)) {
    return { ok: false, bond: true,
      why: `${row.name} travels with you and stands in the line — a named place at your side is what closeness earns` };
  }
  const places = ladder ? companyPlaces(ladder, character) : null;
  const taken = activeCompany(character).length;
  if (places != null && taken >= places) {
    return { ok: false, why: `${taken} of ${places} places at your side are taken — someone steps back before ${row.name} steps up`, places, taken };
  }
  return { ok: true, places, taken };
}

/** The header line for a roster of any size. ⛔ COUNT-FREE IN AEVI'S SENSE: it says "six sworn, two here" — her own words — derived
 *  from the rows every time and never from a stored `count`. One unit names itself; several are counted as bands, because that IS
 *  the fact a player needs the day it stops being one. */
export function rosterLine(character, opts = {}) {
  const units = unitsOf(character);
  if (!units.length) return "You command no bands.";
  const rows = memberRows(character, opts);
  const people = rows.filter(r => r.kind === "person");
  const hands = rows.filter(r => r.kind === "hands").reduce((a, r) => a + r.n, 0);
  const here = people.filter(r => r.atSide).length;
  // ⛔ CCODE-405: the things you COMMAND are the top-level units — a legion and a band that stands outside one. Counting the parts
  // as well would report a legion of two bands as three commands.
  const top = units.filter(u => !u.inLegion);
  const lead = top.length === 1 ? top[0].name : `${wordFor(top.length)} ${top.some(u => u.isLegion) ? "commands" : "bands"}`;
  const withHands = hands > 0 ? ` and ${wordFor(hands)} hands` : "";
  return `${lead} — ${wordFor(people.length)} sworn${withHands}, ${here ? `${wordFor(here)} here` : "none of them here"}`;
}

function wordFor(n) {
  const words = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  return words[Math.max(0, num(n, 0))] || String(n);
}

/** ⛔ ONE LINE ABOUT A UNIT, for the panel's per-band heading: what it is worth and what it is FOR. ⚠️ "six strong" is derived
 *  from the contingents every render; the stored `count` is never read and never shown. */
export function unitLine(u) {
  const can = arr(u?.can).length ? arr(u.can).map(f => FAMILY_VERBS[f] || String(f).toLowerCase()).join(", ") : "nothing named yet";
  const led = u?.leader ? `, ${u.leader.role === "commander" ? "commanded" : "captained"}` : "";
  // ⛔ CCODE-405 — AND WHETHER IT IS REAL YET. Erik: "you should be able to build the legion… without incurring the cost", so a unit
  // that has not been called is a PLAN: it is nowhere, it costs nothing, and saying "camped" of it would be a lie about a mechanism.
  const standing = u?.called ? `${u.posture === "dispersed" ? "dispersed to forage" : "camped"}` : "on paper — not yet called together";
  return `${wordFor(u?.head)} strong, ${u?.condition || "fresh"}${led}, ${standing} — it ${can}`;
}

/** ⛔ THE GM'S VIEW, and the reason it lives here: `gm_registry` printed `${b.name} (${b.condition}, ${b.count})` — the stored copy
 *  again, in the one place the GM reads what you command. It now reads the derived head and says what each unit is FOR, which is
 *  what a GM needs in order to narrate a band being used. ⚠️ One line per unit, so three bands cost three lines, not a paragraph. */
export function rosterForGM(character, opts = {}) {
  const units = unitsOf(character);
  if (!units.length) return [];
  const rows = memberRows(character, opts);
  return units.map(u => {
    const mine = rows.filter(r => r.unitId === u.id);
    const named = mine.filter(r => r.kind === "person");
    const here = named.filter(r => r.atSide);
    const can = u.can.length ? u.can.map(f => FAMILY_VERBS[f] || String(f).toLowerCase()).join(", ") : "nothing named";
    const kit = kitSummary(u.resolved?.contingents || []);   // ⛔ CCODE-445: what the armory handed them
    // ⛔ CCODE-448: the stance decides who does what on its turn — the GM narrates a band by it
    const stanceSaid = { cautious: "cautious — it reads and guards before it strikes", aggressive: "aggressive — it strikes and breaks first" }[u.stance] || null;
    return `${u.name} — ${wordFor(u.head)} strong, ${u.condition}; it ${can}`
      + (named.length ? ` · ${named.map(r => `${r.name}${r.atSide ? " (with you)" : ""}`).join(", ")}` : "")
      + (here.length ? "" : " · none of them at your side")
      + (kit.length ? ` · carrying ${kit.map(k => `${k.n} ${k.n === 1 ? k.one : k.many}`).join(", ")}` : "")
      + (stanceSaid ? ` · its stance: ${stanceSaid}` : "")
      + (u.mission ? (() => {   // ⛔ CCODE-453: where it went, and who went
        const went = new Set((u.mission.went || []).map(String));
        const gone = [...named.filter(r => went.has(String(r.id))).map(r => r.name)];
        const hands = mine.filter(r => r.kind === "hands" && went.has(`unit:${u.id}:${r.contingentIndex}`)).reduce((a, r) => a + r.n, 0);
        if (hands) gone.push(`${hands} hands`);
        // ⚠️ NOT "the band is not here": those who stayed stand where this same line places them. Only the ones who went are away.
        return ` · AWAY ON A MISSION: ${u.mission.said || u.mission.kind}${gone.length ? ` — gone: ${gone.join(", ")}, who are not here` : ""}; the band cannot be called until they are back`;
      })() : "")
      + (u.travelers.length ? ` · travelers who chose to join: ${u.travelers.map(t => t.name).join(", ")} (players' characters — never voice or command them)` : "");
  });
}
