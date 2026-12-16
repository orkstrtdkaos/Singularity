// company.js — SNG-126: NPC party members with ROLES, unified into one "company." Erik ruled UNIFY:
// companion / trainer / liaison / partner / ally are ROLES a person in your company holds, and roles
// STACK freely on one NPC. Each role wires to the system that ALREADY implements it — companionBonus,
// the SNG-100b teacher gate, standingWithPeople, the SNG-108 partner bond — so this SURFACES + BINDS
// what exists rather than forking a second party system. Pure (reads the npc registry).
//
// Catalog companions (Huginn) stay in `character.companions` and keep their existing path (role
// = companion, beast). THIS module owns the NPC-people half: a `character.company` roster of recruited
// registry NPCs, each `{ npcId, roles[], teaches, liaisonFor, joinedDay }`.

import { relationshipBand, isPartnerAdjacent, findExistingNpc } from "./npcs.js";
import { companyPlaces } from "./ladder.js";
import { abilityTier } from "./skilltree.js";
import { smartClamp } from "./namematch.js";
import { absoluteWorldDay } from "./worldtime.js";   // ⛔ CCODE-878: a person minted by a join is dated on the world clock
const worldToday = () => { try { return absoluteWorldDay(); } catch { return null; } };

export const COMPANY_ROLES = ["companion", "trainer", "liaison", "partner", "ally"];
const RECRUIT_BANDS = ["devoted", "ally"]; // CCODE-511: a bond this strong earns a NAMED PLACE at your side (relationshipBand)
const ADVERSE_BANDS = ["enemy", "hostile"];  // CCODE-511: who will not travel with you whatever a scene says
const LIAISON_MULT = 1.5;                  // a liaison speeds reputation with their people

export function ensureCompany(character) {
  if (character && !Array.isArray(character.company)) character.company = [];
  return character;
}

/** ⛔ CCODE-511 · ERIK, IN PLAY 2026-09-25 — THE BOND GATES BEING BROUGHT FORWARD, NOT BEING HERE.
 *
 *  *"The bond level should only gate who you can bring forward (the ones you can select preferred skills for
 *  etc.) while anyone who joins you for whatever reason in the story can and should be reflected in your party
 *  list and CAN help in fights — or can hide behind you."*
 *
 *  ⚠️ THIS TEST USED TO GATE JOINING, and measured across all 16 saves it admitted 39 of 133 people met — so
 *  94 people the story could send along were refused, and Brynjar (the character Erik is playing) had 0 of 5.
 *  The log already carries a hand-written repair for it: "Ragnar and Maret back in his company (Erik’s
 *  request). They walked with him from the Stillhold to the Marchward on day 1 in the story, but no join was
 *  ever recorded." When a save has to be repaired by hand to say what the story said, the rule is wrong.
 *
 *  ⛑ SO IT IS RENAMED TO WHAT IT NOW GATES. Being brought FORWARD is the privileged tier — a named place in
 *  a fight, a stance, a starred craft — and that is what closeness buys.
 *  ⚠️ THE PREDICATE ONLY. `fellowship.canBringForward` is the GATE and has owned that question since
 *  CCODE-453; it consults this. Two functions called `canBringForward` would be two answers. Pure. */
export function bondAllowsForward(npcEntry) {
  if (!npcEntry) return false;
  // ✅ ERIK 2026-09-12: "If someone swears to you - they're IN... you don't have to build up rapport with them to do that." A sworn
  // bond IS the consent this gate was built to look for — Maren swore at the shrine and still had to climb a band to be askable.
  if (npcEntry.bondType === "sworn" || npcEntry.kin === "sworn" || npcEntry.bondStage === "sworn") return true;
  // ⛔ AN UNRECORDED BOND IS NOT A LOW BOND. Measured on the live saves: Sable and Ravel travel with Loki and
  // NEITHER record carries a `relationship` at all — `Number(undefined) || 0` would read that as neutral and
  // refuse them a place they already hold. Across every save, 7 people actually travel with someone and only 4
  // carry a bond this can read. ⚠️ `companyPlaces` states the principle in its own note: "ejecting someone a
  // player has travelled with to satisfy a rule introduced after the fact is the cruellest possible reading of
  // a cap." ⛑ A RECORDED low bond refuses; silence leaves it to the fiction, which is what put them there.
  const bond = Number(npcEntry.relationship);
  if (!Number.isFinite(bond)) return true;
  return RECRUIT_BANDS.includes(relationshipBand(bond));
}

/** ⛔ AND WHO MAY COME ALONG AT ALL: anybody you have met who is not set against you. Erik’s ruling — the
 *  story decides who walks with you, and the sheet records it.
 *  ⚠️ NOT "EVERYONE": a person who is hostile does not travel with you because a scene said so, and
 *  `relationshipBand` already names that rung. Every rung above it is the fiction’s call, not a threshold’s. */
export function isRecruitable(npcEntry) {
  if (!npcEntry) return false;
  if (npcEntry.status && ["dead", "departed", "missing"].includes(String(npcEntry.status))) return false;
  // ✅ ERIK 2026-09-12: "If someone swears to you - they're IN." A vow outranks the band on BOTH doors — it
  // earned the named place before CCODE-511 and it still opens the road now, which keeps every save that had a
  // sworn enemy travelling with them answering as it did.
  if (npcEntry.bondType === "sworn" || npcEntry.kin === "sworn" || npcEntry.bondStage === "sworn") return true;
  // ⚠️ BOTH ADVERSE RUNGS. `relationshipBand` runs enemy · hostile · wary · neutral · friendly · ally ·
  // devoted, and my first cut excluded only "hostile" — so an ENEMY could travel with you. Measured, not
  // assumed: -10 and -7 are enemy, -5 and -4 are hostile.
  // ⛑ THIS IS DELIBERATELY THE WORKING BAR (`canBeAskedToWork`, §130): Erik's ruling makes travelling take
  // the same bar as being asked to work, and what is earned is the NAMED PLACE, not the road.
  return !ADVERSE_BANDS.includes(relationshipBand(Number(npcEntry.relationship) || 0));
}

/** The roles an NPC's authored record offers when recruited: always `ally`; `trainer` if it teaches a
 *  tradition; `liaison` if it represents a people. (partner is NEVER offered here — it is derived from
 *  the SNG-108 bond, which enforces the minor floor.) Pure over a catalog record. */
export function offeredRoles(npcCatalog = {}) {
  const roles = ["ally"];
  if (npcCatalog.teaches) roles.push("trainer");
  if (npcCatalog.liaisonFor) roles.push("liaison");
  return roles;
}

/** Recruit a known NPC into the company with one or more roles (they STACK). `partner` is refused here
 *  (bond-derived only). Returns the company entry. */
/** ⛔ SNG-355 — THE ONE PLACE "WHO IS WITH ME" IS ANSWERED. Departure stopped being deletion (a member
 *  who travelled with you for twenty days and left should be REMEMBERED as having left, not erased), which
 *  means `character.company` now holds history as well as present. Aevi named the consequence as the one
 *  real regression risk in the ticket: "companyRoster() must then filter on active membership, or every
 *  past ally comes back as a current one."
 *
 *  ⚠️ FIVE CALL SITES READ THIS ARRAY — the roster, the trainer set, the liaison map, the teacher
 *  block, and standing's drip. Filtering at each would be five chances to forget; a SIXTH reader added
 *  later would be a certainty. So every one goes through here, and a former member cannot leak into a
 *  present-tense answer by omission. */
export function activeCompany(character) {
  return (character?.company || []).filter(m => m && !m.leftDay);
}

/** ⛔ CCODE-932 (Aevi's P157/F381) — WHO STAYED BEHIND. Motet said "No. Not this road", and the journey card still read "with Marrow, Sol Tidewell and Motet Tidewell",
 *  three horses to hire, because a road took everybody in the line. Somebody of the company can now stay where they are while the character goes on: still of the
 *  company and still an ally, but not walking with them. `staysAt` on their company entry says where. Being there again, they walk with the character again. */
export const stayedAway = (m, hereId) => !!m?.staysAt?.locationId && m.staysAt.locationId !== hereId;
/** Who of the company walks with the character now: the company, less anybody who stayed somewhere else. */
export function withYou(character) { return activeCompany(character).filter(m => !stayedAway(m, character?.currentLocationId)); }
/** Who of the company stayed somewhere else: `[{ npcId, name, locationId, placeName, day }]`. */
export function stayedBehind(character, nameOf = id => character?.npcRegistry?.[id]?.name || id) {
  return activeCompany(character).filter(m => stayedAway(m, character?.currentLocationId))
    .map(m => ({ npcId: String(m.npcId), name: nameOf(m.npcId), locationId: m.staysAt.locationId, placeName: m.staysAt.placeName || null, day: m.staysAt.day ?? null }));
}
/** Whether somebody walking with them goes on the road ahead. The player's tick decides (`picked`, by id); with none, yes, unless their last word about going was no. */
export function goesOnRoad(character, npcId, picked = null, day = null) {
  if (picked && Object.prototype.hasOwnProperty.call(picked, String(npcId))) return !!picked[String(npcId)];
  return !turnedYouDown(character?.npcRegistry?.[npcId], day);
}
/** The ids of those walking with them who stay when the road begins. */
export function roadStays(character, picked = null, day = null) {
  return withYou(character).map(m => String(m.npcId)).filter(id => !goesOnRoad(character, id, picked, day));
}
/** The road begins: whoever stays is left where the character stands, and whoever goes walks with them, wherever they had stayed before. A no to the road is spent
 *  by going on it. Changes the company; returns the names of those who stayed. */
export function leaveBehind(character, stay = [], { day = null, placeName = null } = {}) {
  const here = character?.currentLocationId || null, off = new Set((stay || []).map(String)), left = [];
  for (const m of withYou(character)) {
    const rec = character?.npcRegistry?.[m.npcId];
    if (here && off.has(String(m.npcId))) { m.staysAt = { locationId: here, day, ...(placeName ? { placeName } : {}) }; left.push(rec?.name || String(m.npcId)); continue; }
    delete m.staysAt;
    if (rec?.wontCome?.road) delete rec.wontCome;
  }
  return left;
}
/** A step away from where somebody stayed takes them along: the character came back for them. */
export function takeAlongFrom(character, hereId) {
  for (const m of activeCompany(character)) if (hereId && m?.staysAt?.locationId === hereId) delete m.staysAt;
}
/** …as the storyteller is told it, beside what it knows of them. "" for anybody else. */
export function stayedForGM(character, npcId, locations = {}) {
  const m = activeCompany(character).find(x => String(x.npcId) === String(npcId));
  if (!stayedAway(m, character?.currentLocationId)) return "";
  const at = locations?.[m.staysAt.locationId]?.name || m.staysAt.placeName || "the place the character left them";
  return ` STAYED BEHIND at ${at}${m.staysAt.day != null ? ` on day ${m.staysAt.day}` : ""} when the character went on: still of their company, but not here and not on the road with them.`;
}

/** ⛔ CCODE-511 — THE TWO TIERS OF A PARTY, derived in ONE place so the tab, the fight and the GM agree.
 *
 *  ⛑ Erik: closeness buys a NAMED PLACE, not entry. `forward` are the ones you can bring forward — bonded
 *  close enough (`canBringForward`) and within the places your rapport and level have earned
 *  (`companyPlaces`). `alongside` is everybody else who travels with you: they are in the party list, they are
 *  in the fight as they are able, and they can keep out of it.
 *
 *  ⚠️ A PLAYER’S OWN PICK WINS where they have made one (`character.forwardPicks`), so the order below is a
 *  DEFAULT and never an override — the forward pick has been a UI control since CCODE-272 and this must not
 *  quietly take it back. Returns `{ forward, alongside, places, why }`. Pure. */
export function forwardCompany(character, { ladder = null, registry = null } = {}) {
  const reg = registry || character?.npcRegistry || {};
  const members = activeCompany(character);
  const places = ladder ? companyPlaces(ladder, character) : members.length;
  // ⚠️ A MEMBER WITH NO RECORD IS UNMEASURED, NOT UNWORTHY. 3 of the 7 people travelling with anyone in
  // this game exist only as a `company` entry — Sable and Ravel walk with Loki and have no person record in
  // the registry, the content, or the companions. That is a minting gap worth closing, and until it is, a
  // silence must not cost them the place the story gave them.
  const able = members.filter(m => (reg[m.npcId] ? bondAllowsForward(reg[m.npcId]) : true));
  const picked = Array.isArray(character?.forwardPicks) ? character.forwardPicks.map(String) : [];
  const chosen = [];
  for (const id of picked) { const m = able.find(x => String(x.npcId) === id); if (m && !chosen.includes(m)) chosen.push(m); }
  for (const m of able) { if (chosen.length >= places) break; if (!chosen.includes(m)) chosen.push(m); }
  const forward = chosen.slice(0, places);
  const alongside = members.filter(m => !forward.includes(m));
  return { forward, alongside, places,
    why: `${forward.length} of ${members.length} come forward — you can bring ${places}${places === 1 ? "" : " at a time"}, and closeness is what earns a named place` };
}

/** Those who travelled with you and no longer do — history, kept. This is what makes "the road may cross
 *  again" (already in the copy) a statement the system can act on: rejoining reads the old record rather
 *  than minting a stranger. */
export function formerCompany(character) {
  return (character?.company || []).filter(m => m && m.leftDay);
}

/** ⛔ CCODE-555 (BUG_aevi_20260928, Erik in play) — "when I try to add my other allies to my party, it says they
 *  refuse. Is that because they are not next to me?" It is not: location is read nowhere on this path. TWO defects
 *  sat on top of each other, and the second one made the button useless for EVERYBODY.
 *
 *  ⛔ 1 · THE RETURN SHAPE. This returned the company ENTRY, and the CCODE-524 picker — the one he used — asks
 *  `if (!r?.ok)`. An entry has no `ok`, so the guard fired on every SUCCESS: the person joined, the alert said "They
 *  will not come.", and the `return` skipped `saveCharacter`, so the join was discarded as well. Two sides of one
 *  call disagreeing about the shape, and the failure mode is that success reads as refusal.
 *  ⛑ So the contract is now `{ ok, entry, why }` — what the newest caller already expects — and ALL FOUR call sites
 *  moved with it, because a truthy `{ ok: false }` would make the three that test truthiness read a refusal as a join.
 *
 *  ⛔ 2 · THE CAP IS ON THE NAMED PLACE, NOT ON THE JOIN. Erik, CCODE-511: *"The bond level should only gate who
 *  you can bring forward… while anyone who joins you for whatever reason in the story can and should be reflected in
 *  your party list."* `forwardCompany` has derived that since CCODE-511; this function was still refusing the join
 *  underneath it. ⚠️ MEASURED ON HIS SAVE: Loki travels with four and has three places, so EVERY new join was
 *  refused — 7 of the first 8 people the picker offered him — and the sentence blamed the person.
 *
 *  ⛑ IT NEVER EJECTS, which was always right: a save whose rapport no longer covers its company keeps everyone.
 *  And a rejoin is not a new place — someone walking back into a party they already belong to is returning to one.
 *
 *  Returns `{ ok, entry, why, placed: "forward"|"line", places, rejoined, already }`. `placed` is READ from
 *  `forwardCompany`, never recomputed, so the picker's sentence and the party tab cannot disagree. */
export function recruit(character, npcId, { roles = ["ally"], teaches = null, liaisonFor = null, day = null, ladder = null } = {}) {
  ensureCompany(character);
  // ⚠️ THE ONE REFUSAL LEFT, and it is a caller's mistake rather than a rule: there is nobody to recruit. Every
  // other gate belongs to the caller (`canBringForward` runs before the Bands button, for instance) — and a REASON
  // comes back rather than a bare null, because a null became "They will not come." on screen.
  if (!npcId) return { ok: false, entry: null, why: "There is nobody there to ask.", placed: null, places: null };
  const existing = character.company.find(m => m.npcId === npcId);
  const rejoining = !!(existing && existing.leftDay);
  const already = !!(existing && !existing.leftDay);
  const clean = [...new Set(roles.map(String).filter(r => COMPANY_ROLES.includes(r) && r !== "partner"))];
  let entry = character.company.find(m => m.npcId === npcId);
  if (!entry) { entry = { npcId, roles: [], teaches: null, liaisonFor: null, joinedDay: day }; character.company.push(entry); }
  // ⚠️ REJOINING READS THE OLD RECORD. The departure is cleared but `joinedDay` and any prior roles
  // stand, so someone who walks back into the party is the person you knew, not a stranger with their name.
  if (entry.leftDay) { entry.rejoinedDay = day; delete entry.leftDay; delete entry.departedWhy; }
  const rec848 = character?.npcRegistry?.[npcId]; if (rec848?.wontCome && !rec848.wontCome.band) delete rec848.wontCome;   // ⛔ CCODE-848 (F254): somebody walking with you has not refused to
  entry.roles = [...new Set([...entry.roles, ...clean])];
  // ⛔ SNG-355 §1c — THE FALLBACK LIVES HERE, NOT AT THE CALL SITE, because there are now two callers
  // (the button and the GM op) and a fallback written at one of them is a fallback the other lacks.
  //
  // The caller reads `teaches` from CONTENT.npcs — the AUTHORED catalog — so a GENERATED NPC returns {}
  // and the teacher role is silently dropped at the moment of joining. Erik calls Veth-Ondra his teacher;
  // his save says `teaches: null` and `character.teachers` is `{}`. ⚠️ THE CURRICULUM MACHINERY IS REAL
  // AND REACHES NOTHING: curriculumFor, teachersForGM and teacherOfferReady all read a field nothing ever
  // populated for the people who actually travel with you. Generated NPCs live in the character's own
  // registry, so that is the second place to look.
  const fromRegistry = character?.npcRegistry?.[npcId]?.teaches || null;
  if (teaches || fromRegistry) entry.teaches = teaches || fromRegistry;
  if (!teaches && fromRegistry) entry.roles = [...new Set([...entry.roles, "trainer"])];
  if (liaisonFor) entry.liaisonFor = liaisonFor;
  // ⛑ WHICH OF THE TWO TIERS THEY LANDED IN, asked of the function that OWNS the answer. A second derivation here
  // would be the party tab and the picker disagreeing about where somebody stands, which is the defect class this
  // whole fix is about.
  const fwd = ladder ? forwardCompany(character, { ladder }) : null;
  const inLine = !!fwd && !fwd.forward.some(m => String(m.npcId) === String(npcId));
  return {
    ok: true, entry, rejoined: rejoining, already,
    placed: inLine ? "line" : "forward", places: fwd ? fwd.places : null,
    why: inLine
      ? `They walk with you and stand in the line — you can bring ${fwd.places} forward, and closeness is what earns a named place.`
      : null,
  };
}

/** Leave the company — remove the membership and, with it, its benefits (the teacher gate closes for
 *  high tiers not yet taken; a liaison's speed ends). Already-learned crafts stay (Law 14). Returns true
 *  if a member was removed. */
export function partCompany(character, npcId, { day = null, why = null } = {}) {
  ensureCompany(character);
  // ⛔ SNG-355 — DEPARTURE IS A STATUS, NOT A DELETE. This was `filter(m => m.npcId !== npcId)`: the
  // history went with them. Erik: "the story had let some of them depart while still remaining in my
  // party." The state could not hear a departure, and when it finally did, it erased the person instead of
  // recording that they left. Both halves are the same missing idea — that leaving is an EVENT.
  const entry = (character.company || []).find(m => m.npcId === npcId && !m.leftDay);
  if (!entry) return false;
  // ⛔ 2026-09-12 (Erik: "it didn't clear them from the sidebar"): the ✕ called this with no day, this wrote leftDay: null, and every
  // roster reads leftDay — a null departure is a present member. A parting is truthy on the day it happens whatever the caller knew:
  // the character's own clock day when no world-day was given. §173.
  entry.leftDay = day ?? entry.leftDay ?? (Number.isFinite(Number(character?.clock?.day)) ? Number(character.clock.day) : 1);
  entry.departedWhy = why || entry.departedWhy || null;
  return true;
}

/** The unified NPC-company roster: each recruited member with its roles + benefits, PLUS partner-adjacent
 *  NPCs (SNG-108) folded in with derived partner/ally roles even if never formally recruited — they are
 *  already at your side. Pure over the npc registry. Returns [{npcId,name,roles,teaches,liaisonFor,bond,band,bondType}]. */
export function companyRoster(character, { rules = null } = {}) {
  ensureCompany(character);
  const reg = character?.npcRegistry || {};
  const byId = {};
  const mk = (id, n) => ({ npcId: id, name: n.name || id, roles: [], teaches: null, liaisonFor: null, bond: Number(n.relationship) || 0, band: relationshipBand(Number(n.relationship) || 0), bondType: n.bondType || null, recruited: false });
  for (const m of activeCompany(character)) {
    const n = reg[m.npcId] || {};
    const e = byId[m.npcId] = mk(m.npcId, n);
    e.roles = [...m.roles]; e.teaches = m.teaches || null; e.liaisonFor = m.liaisonFor || null; e.recruited = true;
    if (stayedAway(m, character?.currentLocationId)) e.stayedAt = { ...m.staysAt };   // CCODE-932: still an ally, staying where they were left
  }
  for (const [id, n] of Object.entries(reg)) {
    if (!isPartnerAdjacent(n, rules)) continue;
    const e = byId[id] || (byId[id] = mk(id, n));
    if (!e.roles.includes("partner")) e.roles.unshift("partner");
    if (!e.roles.includes("ally")) e.roles.push("ally");
  }
  return Object.values(byId);
}

/** The traditions the company can TEACH — the trainer role wired to the teacher gate (SNG-100b). A Set. */
export function trainerFor(character) {
  ensureCompany(character);
  const set = new Set();
  for (const m of activeCompany(character)) if (m.roles.includes("trainer") && m.teaches) set.add(m.teaches);
  return set;
}

/** The liaison factions → their standing-gain multiplier while they travel with you. { [people]: mult }. */
export function liaisonFactions(character, { multiplier = LIAISON_MULT } = {}) {
  ensureCompany(character);
  const out = {};
  for (const m of activeCompany(character)) if (m.roles.includes("liaison") && m.liaisonFor) out[m.liaisonFor] = multiplier;
  return out;
}

/** The standing-gain multiplier for a given people (1 if no liaison for them). */
export function liaisonMultiplierFor(character, people, opts = {}) {
  return liaisonFactions(character, opts)[people] || 1;
}

const ROLE_BADGE = { companion: "🐾", trainer: "⚔", liaison: "🤝", partner: "♥", ally: "🫂" };
/** A short badge string for a role list (UI convenience; pure). */
export function roleBadges(roles = []) {
  return roles.map(r => ROLE_BADGE[r] ? `${ROLE_BADGE[r]} ${r}` : r).join(" · ");
}

/** SNG-175 §3: THE TEACHER'S CURRICULUM — what they can teach, and the order THEY would teach it.
 *
 *  Erik has held a Radiant teacher and a bound Ashwarden teacher and been taught nothing. `teaches`
 *  was authored on exactly ONE NPC as a bare tradition string, so "what can my teacher teach me?"
 *  had no answer in the data — only "which tradition are they of."
 *
 *  ANSWERING THE PO'S Q4 BEFORE AUTHORING ANYTHING: the ordering is already implied and needs no
 *  content pass. All 285 abilities carry `levelReq`, every tradition declares its own `abilities`,
 *  `tierOf` turns one into the other, and `combinationsAvailableFor` already answers the braid
 *  question. So the DEFAULT curriculum is derived, and a teacher authors only their DEVIATIONS —
 *  which is exactly the part that is characterisation. Two teachers of one tradition walk it
 *  differently because they disagree about what comes first, not because someone typed out two
 *  full syllabi.
 *
 *  Pure. `teacherOrder` is the NPC's optional authored path (ability ids, best first).
 */
export function curriculumFor(character, traditionId, { catalog = {}, traditionIndex = null, teacherOrder = null, known = null } = {}) {
  if (!traditionId) return null;
  const trad = traditionIndex?.byId?.[traditionId];
  const ids = (trad?.abilities || []).filter(id => catalog[id]);
  if (!ids.length) return null;

  const held = known || new Set((character?.abilities || []).map(a => a.abilityId));
  const level = character?.level || 1;
  const order = Array.isArray(teacherOrder) ? teacherOrder.filter(id => ids.includes(id)) : [];
  // The teacher's own path first, then everything else by tier — the derived spine.
  const rank = (id) => {
    const i = order.indexOf(id);
    if (i >= 0) return i;                                   // the teacher's declared judgement wins
    return order.length + abilityTier(catalog[id]);
  };
  const sorted = [...ids].sort((a, b) => rank(a) - rank(b));

  const shape = (id) => ({
    id, name: catalog[id]?.name || id, tier: abilityTier(catalog[id]),
    held: held.has(id),
    reachable: !held.has(id) && (catalog[id]?.levelReq || 1) <= level + 1   // within reach, not merely listed
  });
  const all = sorted.map(shape);
  // What they would offer NEXT: the first thing not yet held that the character could actually take.
  const next = all.find(x => !x.held && x.reachable) || all.find(x => !x.held) || null;
  return {
    tradition: traditionId,
    traditionName: trad?.name || traditionId,
    all,
    taught: all.filter(x => x.held).length,
    remaining: all.filter(x => !x.held).length,
    next,
    // §3.2: the path is the TEACHER'S. Say so, so the player reads a character rather than a shop.
    pathIsTheirs: order.length > 0
  };
}

/** SNG-175 §3.3 + §3.6: what the GM needs to have a teacher OFFER the next step, and to name the
 *  braids that tradition opens. Teachers appeared in NONE of the 47 GM context rows before this —
 *  the gate existed, the initiative did not, which is why two bonded teachers taught nothing.
 *  `combosFor(traditionId)` is injected so this stays pure and skilltree-agnostic. */
export function teachersForGM(character, { catalog = {}, traditionIndex = null, npcs = {}, combosFor = null } = {}) {
  ensureCompany(character);
  const seen = new Set();
  const lines = [];
  const consider = (traditionId, whoName, npcId) => {
    if (!traditionId || seen.has(traditionId)) return;
    seen.add(traditionId);
    const c = curriculumFor(character, traditionId, {
      catalog, traditionIndex, teacherOrder: npcs[npcId]?.curriculum || null
    });
    if (!c) return;
    const braids = typeof combosFor === "function" ? (combosFor(traditionId) || []).slice(0, 2) : [];
    const bits = [`${whoName} can teach ${c.traditionName} — ${c.taught} of ${c.all.length} already yours.`];
    if (c.next) bits.push(c.next.reachable
      ? `The next step they would choose: ${c.next.name} (tier ${c.next.tier})${c.pathIsTheirs ? " — their own ordering" : ""}. OFFER it when the moment fits; a "not yet" from them is a real answer.`
      : `Nothing they teach is within reach yet — ${c.next.name} needs more growing.`);
    if (braids.length) bits.push(`Braids this opens: ${braids.map(b => b.name || b.id || b).join(", ")}.`);
    lines.push("- " + bits.join(" "));
  };
  // a bound, willing teacher (markTeacher) and a company trainer are both teachers
  for (const [tid, t] of Object.entries(character?.teachers || {})) {
    if (t && t.met && t.willing) consider(tid, npcs[t.npcId]?.name || "Your teacher", t.npcId);
  }
  for (const m of activeCompany(character)) {
    if (m.roles.includes("trainer") && m.teaches) consider(m.teaches, npcs[m.npcId]?.name || "A trainer with you", m.npcId);
  }
  return lines.length ? lines.join("\n") : "";
}

/** SNG-195 G2: the ONE present teacher whose next step is within reach right now — a company trainer
 *  (always travelling with you) or a bonded, willing teacher present in THIS scene — as structured data
 *  for the engine gate (roomForATeacherOffer) and the flip-to-instruction block. Returns null when no
 *  present teacher has a REACHABLE next step: a "not yet" is a real answer, so an out-of-reach next step
 *  does not count as room. This is what makes the teacher initiate instead of waiting to be asked. */
export function teacherOfferReady(character, { catalog = {}, traditionIndex = null, npcs = {}, combosFor = null, sceneNpcNames = [] } = {}) {
  ensureCompany(character);
  const present = sceneNpcNames.map(n => String(n).toLowerCase());
  const here = (npcId) => { const nm = String(npcs[npcId]?.name || "").toLowerCase(); return !!nm && present.some(s => s.includes(nm) || nm.includes(s)); };
  const candidates = [];
  for (const m of character.company) { // company trainers travel WITH the character — always present
    if (m.roles.includes("trainer") && m.teaches) candidates.push({ tid: m.teaches, npcId: m.npcId });
  }
  for (const [tid, t] of Object.entries(character?.teachers || {})) { // a bonded, willing teacher counts only when in THIS scene
    if (t && t.met && t.willing && here(t.npcId)) candidates.push({ tid, npcId: t.npcId });
  }
  for (const cand of candidates) {
    const c = curriculumFor(character, cand.tid, { catalog, traditionIndex, teacherOrder: npcs[cand.npcId]?.curriculum || null });
    if (c && c.next && c.next.reachable) {
      const braids = typeof combosFor === "function" ? (combosFor(cand.tid) || []).slice(0, 2).map(b => b.name || b.id || b) : [];
      return { name: npcs[cand.npcId]?.name || "Your teacher", traditionName: c.traditionName, nextStep: c.next.name, tier: c.next.tier, pathIsTheirs: !!c.pathIsTheirs, braids };
    }
  }
  return null;
}

/** ⛔ SNG-355 §1a — THE GM CAN FINALLY SAY IT. `recruit()` and `partCompany()` both worked and were
 *  called from exactly two places, both `btn.onclick` behind a `confirm()`. So the entity that NARRATES the
 *  story — the one that says "Calvar clasps your arm and turns back toward the March" — had no mechanism
 *  to record that it happened. Erik: "the story had let some of them depart while still remaining in my
 *  party." This is not a new story capability; it is letting the state hear one already being spoken.
 *
 *  ⚠️ ENTRY NEEDS CONSENT, EXIT DOES NOT, AND THE ASYMMETRY IS DELIBERATE. Joining is a commitment the
 *  player assents to, so a GM-proposed join returns a PENDING offer the button path confirms. Leaving is
 *  the story's to decide — Aevi: "a departure that requires the player's permission is not a departure."
 *
 *  Returns { departed:[], proposed:[], notes:[] }. Departures are applied; joins are only proposed. */
/** ⛔ SNG-390 — HOW MANY PLACES ARE AT YOUR SIDE, and the ladder has said so since it shipped:
 *  rapport 1 "Someone will travel with you", 4 "⚑ COMPANY: a second place at your side", 7 a third,
 *  10 a fourth. Nothing enforced it, so `companyCapacity` was a pool the ladder PAID INTO and no reader
 *  ever spent — the same finding as SNG-380 §1c, one field over.
 *
 *  ⚠️ ENFORCED ON JOIN, NEVER RETROACTIVELY. An existing save with more companions than its rapport
 *  now allows keeps every one of them: ejecting someone a player has travelled with to satisfy a rule
 *  introduced after the fact is the cruellest possible reading of a cap. It only ever refuses a NEW one,
 *  and it says why — an unexplained refusal is indistinguishable from a bug. */
export function applyPartyOps(character, ops = [], { day = null, registry = null, ladder = null } = {}) {
  ensureCompany(character);
  const out = { departed: [], proposed: [], declined: [], notes: [] };
  const reg = registry || character?.npcRegistry || {};
  const nameOf = (id) => reg[id]?.name || id;
  for (const raw of Array.isArray(ops) ? ops : []) {
    const op = String(raw?.op || "").toLowerCase();
    const npcId = String(raw?.npcId || raw?.id || "").trim();
    if (!npcId) continue;
    if (op === "depart") {
      // ⚠️ ONLY SOMEONE ACTUALLY WITH YOU CAN LEAVE. Without this a GM can "depart" a stranger and mint
      // a departure record for a person who was never in the party — history invented rather than kept.
      const active = activeCompany(character).some(m => m.npcId === npcId);
      if (!active) continue;
      if (partCompany(character, npcId, { day, why: raw?.why || null })) {
        out.departed.push({ npcId, why: raw?.why || null });
        out.notes.push(`${nameOf(npcId)} is no longer travelling with you${raw?.why ? ` — ${raw.why}` : ""}.`);
      }
    } else if (op === "decline") {
      // CCODE-797: they were asked along and said no. It stands for a while, so the ＋ doesn't go over their head.
      const who = findExistingNpc(reg, npcId, String(raw?.name || ""));
      if (!who) continue;
      if (activeCompany(character).some(m => m.npcId === who.id)) {   // ⛔ CCODE-932 (P157): somebody with you who won't come on the road ahead stays when it begins
        who.wontCome = { day, why: smartClamp(String(raw?.why || ""), 160) || null, rel: Number(who.relationship) || 0, road: true };
        out.notes.push(`${who.name || who.id} won't come on the road ahead${who.wontCome.why ? ` — ${who.wontCome.why}` : ""}. When you set out, they stay.`);
        continue;
      }
      // ⛔ CCODE-848 (Aevi's F254): "Tonight, yes. After the last bell" is not a no. Motet's was filed as one, and the GM went on being told she refused after she had walked up with Maren. A not yet that names when is kept as
      // their word to come (`later`, which the beat writes into what is to come), and a no they gave before it is gone.
      const when = smartClamp(String(raw?.when || "").replace(/\s+/g, " ").trim(), 120);
      if (when && !/^(?:never|no|not|none|nothing|n\/a|-)\b/i.test(when)) { if (!who.wontCome?.band) delete who.wontCome; out.later = [...(out.later || []), { npcId: String(who.id), name: who.name || who.id, when, why: smartClamp(String(raw?.why || ""), 160) || null }]; continue; }
      who.wontCome = { day, why: smartClamp(String(raw?.why || ""), 160) || null, rel: Number(who.relationship) || 0 };
      out.declined.push({ npcId: String(who.id), name: who.name || who.id, why: who.wontCome.why });
    } else if (op === "join") {
      // ⛔ CCODE-514 · SNG-658 §4.3 — A JOIN MUST POINT AT A PERSON. Erik, in play: "i asked the GM to add
      // Estry to my party and he agreed, but it didn't do anything functionally." Estry is registered as
      // `younger-visitor` (a stable id minted before she was named), so a join written against "estry" matched
      // nobody and the op evaporated — the GM had agreed and the sheet disagreed silently.
      // ⚠️ AND THE SAME HOLE LEFT THREE ORPHANS in the live saves: company entries for `sable` and `ravel`
      // beside registry records under `taken-person` and `steady-voice-woman`. A member with no person record
      // has no crafts in a fight, no bond, and no face.
      // ⛑ `findExistingNpc` is this repo's own resolver — id, then name, then alias, then true name — so the
      // op lands on the person the rest of the game already knows, whatever the GM called them.
      const resolved = findExistingNpc(reg, npcId, String(raw?.name || "")) || null;
      const personId = resolved?.id ? String(resolved.id) : npcId;
      if (activeCompany(character).some(m => m.npcId === personId)) { if (reg[personId]?.wontCome?.road) delete reg[personId].wontCome; continue; }   // already with you; and coming on the road after all (CCODE-932)
      // ⚠️ THE CAP COUNTS PROPOSALS TOO. Two joins in one turn against one free place would both pass
      // a check against the CURRENT roster and put the player one over without either op being wrong.
      // ✅ CCODE-511 · ERIK’S RULING — THE CAP NO LONGER REFUSES THE JOIN. It used to: "X would travel with
      // you, but you can keep N at your side." ⚠️ That made the sheet argue with the story, and the story is
      // what decides who walks beside you. The cap now decides who can be brought FORWARD (`companyPlaces`,
      // read by `forwardCompany`), which is the tier closeness actually buys — a named place, a stance, a
      // starred craft. Everyone else travels with you, helps in a fight as they are able, or keeps out of it.
      const places = ladder ? companyPlaces(ladder, character) : Infinity;
      if (activeCompany(character).length + out.proposed.length >= places) {
        out.notes.push(`${nameOf(personId)} travels with you — you can bring ${places} forward${places === 1 ? "" : " at a time"}, so they stand with the rest until that widens.`);
        out.beyondForward = [...(out.beyondForward || []), { npcId: personId, name: nameOf(personId), places }];
      }
      // ⚠️ AND AN UNKNOWN PERSON IS RECORDED, NOT DROPPED. If nothing resolves, the join still names somebody
      // the fiction put beside the character — so a minimal record is minted rather than leaving a member with
      // nobody behind them. `_mintedByJoin` says where it came from, because a record with no provenance is one
      // nobody can review (SNG-658 §2.4: never a silent default).
      if (!resolved && !reg[personId]) {
        character.npcRegistry = character.npcRegistry || {};
        character.npcRegistry[personId] = {
          id: personId,
          name: String(raw?.name || "").trim() || personId.replace(/[-_]+/g, " ").replace(/\b\w/g, c => c.toUpperCase()),
          role: raw?.why ? String(raw.why).slice(0, 80) : null,
          relationship: 0, status: "active", met: 1,
          firstMet: day != null ? { day, worldDay: worldToday() } : null, mintedWorldDay: worldToday(),
          history: [], knownFacts: [], skillsObserved: [],
          _mintedByJoin: { day, why: "a join named somebody the registry did not hold" },
        };
        out.notes.push(`${nameOf(personId)} is written down — they were travelling with you before the sheet knew them.`);
        out.minted = [...(out.minted || []), personId];
      }
      out.proposed.push({ npcId: personId, name: nameOf(personId), roles: Array.isArray(raw?.roles) ? raw.roles : ["ally"], why: raw?.why || null });
    }
  }
  return out;
}

// ═══ ASKED, NOT ADDED (CCODE-797; Aevi's F172, P58) ═══
// Ilse said no in the telling, and the ＋ beside her name would still have put her in the company. Erik, 12-13: "The + should somehow ask the person... maybe it adds the request in as part of your next beat and action."
// So a tap waits on the save, goes to the GM with whatever the player does next, and the person answers in that telling. Their answer is the one that counts.

/** ⛔ CCODE-848 (Aevi's F254): …and once they have come, nothing on their record says they refused. A not yet that was kept (`along`), or a promise of theirs kept at the very hour their no named ("only after the last bell
 *  tonight"), takes the no off. Changes the character; returns how many. */
export function cameAnyway(character) {
  const reg = character?.npcRegistry || {}, low = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(); let n = 0;
  for (const e of Array.isArray(character?.toCome) ? character.toCome : []) {
    const who = e?.came === "kept" && e.owes?.id && e.owes.id !== "you" ? reg[e.owes.id] : null, no = who?.wontCome; if (!no || no.band) continue;
    const due = low(e.due); if (e.along || (due.length > 4 && ` ${low(no.why)} `.includes(` ${due} `))) { delete who.wontCome; n++; }
  }
  return n;
}
/** How many days of the world a no stands, unless they come to think better of you first. */
export const NO_STANDS = 3;
export const turnedYouDown = (entry, day = null, { band = false } = {}) => {
  const no = entry?.wontCome; if (!no || !!no.band !== band) return false;   // CCODE-843: not wanting to stand in a band is not a no to the road
  if (day != null && no.day != null && day <= no.day) return true;   // CCODE-806 (P58): a fight watched together made Ilse like her one better, and she was back on the list the same evening. A no holds for its day, whatever else the day brings
  return (Number(entry.relationship) || 0) <= (Number(no.rel) || 0) && (day == null || no.day == null || day - no.day < NO_STANDS);
};
/** …as the GM is told it, so that the telling and the choices don't ask again tomorrow's question tonight. "" when there is none. */
export const noForGM = (entry, me, day = null) => (turnedYouDown(entry, day, { band: !!entry?.wontCome?.band }) ? ` ASKED TO ${entry.wontCome.band ? `STAND IN ${me}'S BAND, ${entry.wontCome.band}` : entry.wontCome.road ? `GO ON THE ROAD AHEAD WITH ${me}` : `TRAVEL WITH ${me}`}, THEY SAID NO${entry.wontCome.why ? `: ${smartClamp(entry.wontCome.why, 160).replace(/[.\s]+$/, "")}` : ""}. It still stands: don't offer asking them again.` : "");

// ⛔ CCODE-843 (Aevi's F247, F248): one question could wait, so asking Corv quietly dropped the one to Ilse; a band took anybody in at a tap, strangers too; and what the player asked in words of their own was
// no ask at all. Up to three wait together now, a band asks through the same door, and the words count.
/** How many people can be asked in one beat. */
export const ASKS_AT_ONCE = 3;
const everyAsk = character => [character?.askingAlong].flat().filter(a => a?.npcId);
const keepAsks = (character, l) => { if (l.length) character.askingAlong = l; else delete character.askingAlong; };
/** Somebody is to be asked along, with the next thing the player does: to walk with them, or (`band`: { id, name }) to stand in a band of theirs. `said`: the player's own words ask it. Changes `character`; returns
 *  the ask, or null when they wouldn't come or three are waiting already. */
export function askAlong(character, npcId, { at = null, band = null, said = false, via = null } = {}) {
  const who = character?.npcRegistry?.[npcId], id = String(npcId); if (!who || !isRecruitable(who)) return null;
  // ✅ CCODE-844: `via` { npcId, name }, somebody the player sent carried the question, and the answer comes back with them, wherever the player is by then
  const others = everyAsk(character).filter(a => a.npcId !== id && (via ? a.via : a.at === at)); if (others.length >= ASKS_AT_ONCE) return null;
  const ask = { npcId: id, name: who.name || id, at, ...(band?.id ? { band: { id: String(band.id), name: band.name || String(band.id) } } : {}), ...(said ? { said: true } : {}), ...(via?.name ? { via: { ...(via.npcId ? { npcId: String(via.npcId) } : {}), name: String(via.name).slice(0, 60) } } : {}) };
  keepAsks(character, [...others, ask]);
  return ask;
}
/** …and left after all. With nobody named, every one that is waiting. Changes `character`. */
export const askLeft = (character, npcId = null) => keepAsks(character, everyAsk(character).filter(a => a.sent || (npcId != null && a.npcId !== String(npcId))));
/** The asks that are waiting, while they still make sense: in the place they were meant for, to somebody who could come and hasn't. Pure. */
export function asksNow(character, at = null) {
  const withMe = new Set(activeCompany(character).map(m => String(m.npcId)));
  return everyAsk(character).filter(a => (a.via || a.at === at) && isRecruitable(character.npcRegistry?.[a.npcId]) && (a.band || !withMe.has(a.npcId)));
}
/** The asks go with this beat (`how`: `told` alone, `round` at a table), or (null) the telling failed and nobody has heard them: what was only in the player's words goes with the words. Changes `character`. */
export function asksSent(character, at, how) {
  if (how) { for (const a of asksNow(character, at)) a.sent = how; return; }
  for (const a of everyAsk(character)) delete a.sent;
  keepAsks(character, everyAsk(character).filter(a => !a.said));
}
/** What is left once a beat is told: nothing for somebody who isn't here any more, and nothing that was only in words already said. Changes `character`. */
export const asksTidied = (character, at) => { const l = asksNow(character, at); keepAsks(character, everyAsk(character).filter(a => a.sent || (!a.said && l.includes(a)))); };
const andAll = l => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`);
/** What the player does, with the asks said beside it. One already in the words, or that is the whole act, is not said twice. Pure. */
export function withAsk(words, asks) {
  const l = [asks].flat().filter(a => a && !a.alone && !a.said && !a.via); if (!l.length) return words;
  const groups = new Map(); for (const a of l) { const what = a.band ? `stand in ${a.band.name}` : "walk with me"; groups.set(what, [...(groups.get(what) || []), a.name]); }
  return `${String(words || "").trim().replace(/[.!,;]+$/, "") || "I wait"}, and I ask ${[...groups].map(([what, names]) => `${andAll(names)} to ${what}`).join(", and ")}`;
}
const ASKS_TO_COME = /\b(?:ask|invite|beg|urge)\w*\b[^.!?]{0,60}?\b(?:to|if|whether)\b[^.!?]{0,30}?\b(?:come(?:s)?(?=\s*(?:$|[.,;!?"”]|with\b|along\b|too\b|and\b))|(?:walk|travel|ride|go|stand)s? (?:along )?with (?:me|us|you)\b|joins? (?:me|us|you)\b)|\b(?:come|walk|travel|ride) (?:along )?with (?:me|us)\b|\bjoin (?:me|us)\b/i;
const NOT_ASKING = /\b(?:not|never|don['’]t|won['’]t|can['’]t|didn['’]t|without)\s+(?:\w+\s+){0,2}$/i;
/** Who the player's own words ask to come with them, out of these people: "find Corv Quarrie… and ask if he'll come". The last of them named before the asking. An id, or null. Pure. */
export function askedInWords(words, people = []) {
  const w = String(words || ""), m = ASKS_TO_COME.exec(w); if (!m || NOT_ASKING.test(w.slice(0, m.index))) return null;
  const upTo = w.slice(0, m.index + m[0].length + 40).toLowerCase(), end = m.index + m[0].length; let best = null;
  for (const p of people) for (const n of [p?.name, String(p?.name || "").split(/\s+/)[0]]) {
    if (!n || n.length < 3) continue;
    const re = new RegExp(`(^|[^\\p{L}])${n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "gu");
    for (const x of upTo.matchAll(re)) { const far = x.index <= end ? end - x.index : 1000 + x.index - end; if (!best || far < best.far) best = { id: p.id, far }; }
  }
  return best ? String(best.id) : null;
}
/** The asks, for whoever tells the beat. Pure. */
export function askAlongForGM(character, at = null) {
  const l = asksNow(character, at); if (!l.length) return null;
  const me = character.name || "the character", one = l.length === 1 ? l[0].name : null;
  const asked = a => { const who = character.npcRegistry[a.npcId], sworn = [who.bondType, who.kin, who.bondStage].includes("sworn");
    if (a.via) return `${a.via.name} comes back from carrying ${me}'s question to ${a.name} (npcId "${a.npcId}"): ${a.band ? `will they stand in ${a.band.name}, the band that fights under ${me}?` : `will they come and travel with ${me}?`} ${a.name}'s answer comes back with ${a.via.name}, and is told in this beat.${sworn ? ` ${a.name} is sworn to ${me}.` : ""}`;
    return `${a.said ? `In what they do, ${me} asks` : a.alone ? `${me} asks` : `As they do this, ${me} also asks`} ${a.name} (npcId "${a.npcId}") ${a.band ? `to stand in ${a.band.name}, the band that fights under ${me}: to be counted one of them, not to travel at ${me}'s side` : "to travel with them"}${a.said ? "." : ": a plain question, said aloud. Nothing was rolled for it."}${sworn ? ` ${a.name} is sworn to ${me}.` : ""}`; };
  return `${l.map(asked).join("\n")}
${one || "EACH OF THEM"} ANSWERS IN THIS TELLING, in words of their own, out of who they are: what they want and fear, what they would be leaving, how things stand with ${me}, and what they have already said in this story. If they turned it down a moment ago they still mean it, unless something has changed. Yes, no, and "not until..." are all good answers.
Then record it with exactly one op${one ? "" : " for each of them"}. A yes: ${l.map(a => `"partyOps" {"op":"join","npcId":"${a.npcId}","why":"..."}`).join(" or ")}, and the engine seats them at once, so don't tell the player to confirm it. A no: ${l.map(a => `{"op":"decline","npcId":"${a.npcId}","why":"their reason, in one short sentence about them"}`).join(" or ")}. A not yet, that names when they will come ("tonight, after the last bell"): the same op with "when", that hour or moment in their words. It is kept as their word to come, not as a no. If they truly can't be asked just now, show that, and send neither.`;
}
/** A reason the GM noted down, as a sentence about them: one with nobody in it ("Cannot feel her way there", Aevi's F180) is given them. Pure. */
export function asSentence(why, name) {
  const w = String(why || "").trim().replace(/^because\s+/i, "").replace(/[.\s]+$/, ""); if (!w) return "";
  const who = /^(?:the|a|an)\s/i.test(name) ? name : String(name).split(/\s+/)[0];
  const said = /^(?:can(?:no|')t|cannot|will|won't|would|wouldn't|has|hasn't|had|is|isn't|was|does|doesn't|did|didn't|must|needs|wants|fears|feels|refuses|believes|thinks|knows|owes|prefers|trusts)\b/i.test(w) ? `${who} ${w[0].toLowerCase()}${w.slice(1)}` : w;
  return `${said[0].toUpperCase()}${said.slice(1)}${/[!?"”]$/.test(said) ? "" : "."}`;
}
/** The beat is told: what they said is done, for every ask that went with it (`how`: `told` or `round`). `out` is what `applyPartyOps` made of the turn. A yes needs no second yes from the player, who asked. `sheetOf(id)` is
 *  their authored sheet, `seat(ask)` puts somebody in the band they were asked into and says how that went. Changes `character` and `out`; returns each answer and the line that says it. */
export function answerAlong(character, out, { how = null, day = null, ladder = null, sheetOf = () => null, seat = null } = {}) {
  const heard = everyAsk(character).filter(a => how == null || a.sent === how); if (!heard.length) return [];
  keepAsks(character, everyAsk(character).filter(a => !heard.includes(a)));
  return heard.map(a => {
    const rec = character.npcRegistry?.[a.npcId], name = rec?.name || a.name, yes = (out?.proposed || []).find(p => String(p.npcId) === a.npcId), no = (out?.declined || []).find(p => String(p.npcId) === a.npcId), said = { npcId: a.npcId, ...(a.band ? { band: a.band.id } : {}) };
    if (yes) {
      out.proposed = out.proposed.filter(p => p !== yes);
      out.notes = (out.notes || []).filter(n => !String(n).startsWith(`${yes.name} travels with you`));   // said below, once
      let r = a.band ? seat?.(a) || { ok: false, why: `${a.band.name} isn't there to stand in.` } : null;
      if (!r) { const sheet = sheetOf(a.npcId); const got = recruit(character, a.npcId, { roles: offeredRoles(sheet || {}), teaches: sheet?.teaches || null, liaisonFor: sheet?.liaisonFor || null, day, ladder }); if (!got.ok) return { ...said, answer: null, line: got.why }; r = got; }
      if (!r.ok) return { ...said, answer: null, line: r.why };
      delete rec.wontCome;
      if (a.via && !a.band) return { ...said, answer: "yes", line: `${a.via.name} brings back ${name}'s yes. ${name} walks with you now.` };
      return { ...said, answer: "yes", line: a.band ? `${name} stands in ${a.band.name} now.` : `${name} walks with you now${r.placed === "line" ? `, in the line. You can bring ${r.places} forward, and closeness is what earns a named place` : ""}.` };
    }
    const later = (out?.later || []).find(p => String(p.npcId) === a.npcId);   // CCODE-848 (F254): a not yet, with when
    if (later && !no) return { ...said, answer: "later", line: `${name} will ${a.band ? `stand in ${a.band.name}` : "come with you"} ${later.when.replace(/[.\s]+$/, "")}.` };
    if (no) {
      if (a.band && rec?.wontCome) rec.wontCome.band = a.band.name;
      return { ...said, answer: "no", line: `${name} won't ${a.band ? `stand in ${a.band.name}` : "come with you"} for now.${no.why ? ` ${asSentence(no.why, name)}` : ""}` };
    }
    return { ...said, answer: null, unread: a, line: "" };   // ⛔ CCODE-846 (F249): no op is not no answer: the telling is read for it after the beat (`answerRead`)
  });
}

/** ⛔ CCODE-846 (Aevi's F249) — AN ASK THE TELLING ANSWERED IN WORDS. Asked in her own words, Sol said yes in the telling ("I'll walk you down"), and the line above it said she
 *  hadn't: the GM sent no op, so there was nothing to read. The telling is read for it instead, once, on the cheap model, after the beat. A yes seats them as an op would have;
 *  a no is a no; anything else says plainly that it couldn't be recorded, and never that they said nothing. */
export const unansweredLine = (name) => `${name}'s answer couldn't be recorded. You can ask again.`;
/** What the cheap model is asked: one passage, and for each person, what they were asked. Pure. */
export function askReadOf(asks, told, me = "the player") {
  const who = asks.map(a => `- ${a.name} (npcId ${a.npcId}): ${a.band ? `will they stand in ${a.band.name}, the band that fights under ${me}?` : `will they come and travel with ${me}?`}`).join("\n");
  return { system: "You read one passage of a story and say how a question in it was answered. Answer only with JSON.",
    user: `${me} asked:\n${who}\n\nThe passage:\n"""\n${String(told || "").slice(0, 6000)}\n"""\n\nFor each person: "yes" if in the passage they plainly agree, "no" if they plainly refuse, "unclear" if they don't answer or leave it open. Reply as JSON: {"answers":[{"npcId":"...","said":"yes|no|unclear"}]}` };
}
/** What came back, one answer for each ask; anything unreadable is "unclear". Pure. */
export function answersReadFrom(raw, asks) {
  let j = raw && typeof raw === "object" ? raw : null;
  if (!j) { try { j = JSON.parse(String(raw || "").match(/\{[\s\S]*\}/)?.[0] || "null"); } catch { j = null; } }
  const list = Array.isArray(j?.answers) ? j.answers : [];
  return asks.map(ask => { const r = list.find(x => String(x?.npcId) === String(ask.npcId)); return { ask, said: r?.said === "yes" || r?.said === "no" ? r.said : "unclear" }; });
}
/** What was read, done: the asks are put back and answered as `answerAlong` answers an op, so a yes seats them the one way it always does. `opts` as `answerAlong`'s.
 *  Changes `character`; returns each answer and its line. */
export function answerRead(character, results, opts = {}) {
  const read = results.filter(r => r.said === "yes" || r.said === "no");
  keepAsks(character, [...everyAsk(character), ...read.map(r => ({ ...r.ask, sent: "read" }))]);
  const out = { proposed: read.filter(r => r.said === "yes").map(r => ({ npcId: r.ask.npcId, name: r.ask.name })), declined: read.filter(r => r.said === "no").map(r => ({ npcId: r.ask.npcId })), notes: [] };
  const said = read.length ? answerAlong(character, out, { ...opts, how: "read" }) : [];
  return [...said, ...results.filter(r => !read.includes(r)).map(r => ({ npcId: r.ask.npcId, answer: null, line: unansweredLine(character?.npcRegistry?.[r.ask.npcId]?.name || r.ask.name) }))];
}
