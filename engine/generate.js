// generate.js — SNG-BATCH-9 Phase 1: the ONE generative path. generate(type, context)
// authors a new npc/location/arc IN-GRAIN for its locale, validates it against the
// derived schema, repairs or stubs on failure, resolves-before-minting (never duplicates
// an existing entity), stamps the promotable-store envelope, and persists it as a durable
// node. The world grows through play.
//
// Design law 1: the ENGINE owns the schema'd mint + scoring + resolution; the GM only
// emits a lightweight generateRequest and narrates. The LLM call is INJECTED (deps.callJSON)
// so every branch here — validate → repair → stub, resolve-before-mint, persistence,
// stamping — is pure and headless-testable without an API key.
//
// Invariants:
//  • generation NEVER halts a turn — every path returns a usable record or null, never throws.
//  • resolve-before-mint: an incoming name that matches an authored or already-generated
//    entity REUSES it rather than forking a duplicate.
//  • the entity's authored-shape fields sit at top level (indistinguishable downstream);
//    all generative metadata lives in a `_gen` sidecar.

import { isDescriptiveNotName, isCoercedObjectName } from "./state.js";
import { mintHunger } from "./hungers.js";   // ⛔ CCODE-1120 (Q53): one minted person in forty is a Fair Hunger, decided here and nowhere else
import { locationDensity } from "./substrate.js";   // CCODE-998: a made place's ground
import { slugify } from "./quests.js";
import { namesMatch, smartClamp } from "./namematch.js";
import { worldPosForGenerated } from "./worldmap.js";   // G0: the address walk the finisher needs
import { affiliationAt, affiliationWorld } from "./affiliation.js";   // SNG-185: the ONE affiliation impl · CCODE-413: the whole chain now lives there
import { validate, missingRequired, defaultFor } from "./genschema.js";
import { isLegalEmergent } from "./braids.js";   // SNG-197 §4: the ONE emergent-verb gate (no second impl to drift)
import { checkBorn, describeBorn, finishBorn } from "./borncontract.js";   // (and `commitPlace` finishes at the door with the same step)  // SNG-250 §4: the ONE born-whole gate (the same fn content_ci runs over authored content)
import { drawTier, evidenceFor } from "./npcsheet.js";
import { isMinorSubject } from "./art.js";   // SNG-556: the ONE minor floor - this file used to carry a second, differing copy   // ⛔ SPEC §2.1/§2.2 — rarity + evidence at the mint

// SNG-250 §4 (CCODE-55): `creature` joins npc/location/arc. It is the type §6e calls out as the one
// generatable-ish thing that was frozen, and §3's bar for it is the strictest — "a whole monster is
// FIGHTABLE" — which is why opening it needed the encounter-pool seam wired at the same time (a minted
// creature that never reaches the pool is content that exists and silently does not; see
// generatedCreatureEncounters below).
// SNG-296 (WORK ORDER v2 Track C): `item` joins them. Erik: "I'd really like the generation engines to
// fire up" — weapons, armour and shields per domain and people.
//
// ⚠️ AEVI ORDERED C BEHIND B ("items need a consumer before they need a generator"), on the finding that
// bonusTags are "SET and EVOLVED and NEVER MATCHED". THAT IS NOT THE CASE AT HEAD, and it is why this could
// be built straight away: `equipmentBonus` (inventory.js:322) matches bonusTags against an action's tags and
// feeds resolve.js's named `equipment` term, `wieldBonusFor` feeds the skill-battle `contestMods` as CCODE-43's
// "wielded gear" line, and 27 of the 30 authored items already carry bonusTags. The consumer exists twice.
// What her measurement did find, and it is real, is the CONTENT gap: ZERO shields in the catalog.
export const GEN_TYPES = ["npc", "location", "arc", "creature", "item"];
const DEFAULT_SESSION_CAP = 6; // governor: mints per scene/session before we prefer reuse-only

/** Ensure the per-save generated-content store exists. Lives on the character so it syncs
 *  and participates in cross-device load-latest (SNG-BATCH-7). */
/** ⛔ THE ONE DOOR FOR A PLACE MADE IN PLAY (SNG-329b). Every mint path writes a place through here: it refuses a place with no real
 *  name (nothing written — a coerced `[object Object]` persists, reloads, and feeds its seed back to the GM), derives a position from
 *  the place it was made off when it has none (`worldPosForGenerated`: its parent first), and writes it to the save and to the live
 *  world. Returns the id, or null when refused.
 *  ✅ AEVI, M1 (CCODE-710): *"Rewrite §97 as behaviour: mint through every path the app has (transit, waygate, `generateRequest`)
 *  and assert each record comes back with a `worldPos`."* ⛑ So the door's body moved out of app.js into the engine, where the suite
 *  can open it: app.js's `commitGeneratedLocation` is this, with its warning. */
export function commitPlace(character, locations, id, rec, { content = null } = {}) {
  if (!id || !rec || isCoercedObjectName(id) || isCoercedObjectName(rec.name)) return null;
  ensureGenerated(character);
  /* ✅ AEVI, G1 (WORKORDER_aevi_20261004_born_whole): *"One finishing step, and every minter goes through it … transit / waygate:
   * worldPos yes; no axisVector, kind, tier, role, spectrum; empty prose; never contract-checked."* ⛔ CCODE-715 · the door finishes
   * every place with the step `generate()` uses — the transit, the made gate, the resettled place and the GM's, alike. ⛑ It never
   * ADOPTS a parent (a road's destination is not a room of where you stood; a minter that means "inside" says so, as the GM's path
   * does), and it is idempotent: a place `generate()` already finished comes through unchanged. In place, so the caller's record is
   * the one the world holds. */
  {
    const d = bornDeps(content);
    const whole = finishBorn("location", { ...rec, id }, {
      locations: { ...(character.generated?.location || {}), ...(locations || {}) }, axisOrder: d.axisOrder,
      loreIds: content ? d.loreIds : null, spectrums: d.spectrums, adoptParent: false, regionName: d.regionName,
      worldPosFor: (i, get) => worldPosForGenerated(i, get),
    });
    if (whole) Object.assign(rec, whole);
  }
  if (!rec.worldPos) {
    const pos = worldPosForGenerated(id, (k) => (k === id ? rec : (locations?.[k] || character.generated?.location?.[k] || null)));
    if (pos) rec.worldPos = { colatitude: pos.colatitude, longitude: pos.longitude, depth: pos.depth };
  }
  // ⛔ CCODE-998 (Q52 review point 1): a place made where its region has no ground of its own (the 17 pocket realms) takes the ground of the place it was made
  // from: its parent, a place it joins, or where the character stands. Without it no craft is grounded there and no aura does anything.
  if (content?.substrateModel && typeof rec.substrateDensity !== "number" && locationDensity(rec, content.substrateModel) == null) {
    const near = [rec.parentId, ...(Array.isArray(rec.connections) ? rec.connections : []), character.currentLocationId].map(k => (k ? locations?.[k] || character.generated?.location?.[k] : null))
      .find(l => l && locationDensity(l, content.substrateModel) != null);
    if (near) rec.substrateDensity = locationDensity(near, content.substrateModel);
  }
  character.generated.location[id] = rec;   // persists on the save (hydrateGeneratedIntoContent revives it)
  if (locations) locations[id] = rec;       // live this session
  // ✅ M4 (CCODE-712): a mint is a change to the world — the same counter a map change bumps (`mapstate.applyMapChange`)
  character.worldRevision = (Number(character.worldRevision) || 0) + 1;
  return id;
}

/** ✅ AEVI, G2 (WORKORDER_aevi_20261004_born_whole): *"Pass examples for every type. `pickExamples` covers npc and location; give
 *  creature and arc theirs."* ⛔ CCODE-718 · the picker moved out of app.js so the gate drives the one the app uses. Arcs had theirs
 *  (the greater arcs); a creature got none — now up to three from the bestiary's roster, those whose habitat names the region first.
 *  The examples are the model's picture of a WHOLE record of the type; the numbers stay the engine's (G2: never ask for a level). */
/** CCODE-1146 (Aevi's Q67, I): an example as the model should write one, without our working notes (`_was…`, `worldPosNote`, `substrateSource`), which were a quarter of a person and a third of a place. Pure. */
export const withoutNotes = (rec) => Object.fromEntries(Object.entries(rec || {}).filter(([k]) => !/^_|(?:Note|Source)$/.test(k)));
export function pickExamples(type, location, content) {
  if (type === "npc") {
    const all = Object.values(content?.npcs || {}).filter((n) => n.spectrum && !n._gen);
    const here = all.filter((n) => n.homeLocation === location?.id);
    return (here.length ? here : all).slice(0, 3).map(withoutNotes);
  }
  if (type === "location") {
    const all = Object.values(content?.locations || {}).filter((l) => l.poleIntensity && !l._gen);
    const near = all.filter((l) => (location?.connections || []).includes(l.id));
    return (near.length ? near : all).slice(0, 3).map(withoutNotes);
  }
  if (type === "arc") {
    return (Array.isArray(content?.greaterArcs) ? content.greaterArcs : []).slice(0, 2).map((a) => ({
      id: a.id, name: a.name, scale: a.scale, pressure: a.pressure, tendency: a.tendency,
      hingeNpcs: a.hingeNpcs, ifIgnored: a.ifIgnored, ifEngaged: a.ifEngaged,
    }));
  }
  if (type === "creature") {
    const roster = Array.isArray(content?.bestiary?.roster) ? content.bestiary.roster : [];
    const region = String(location?.regionId || location?.region || "");
    const near = region ? roster.filter((c) => JSON.stringify(c?.habitat || "").includes(region)) : [];
    return (near.length ? near : roster).slice(0, 3).map((c) => ({
      id: c.id, name: c.name, tier: c.tier, class: c.class, look: c.look, danger: c.danger, pressures: c.pressures, habitat: c.habitat,
    }));
  }
  return [];
}

/** ⛔ CCODE-728 · THE WORLD EVERY MINT IS MADE AGAINST, BUILT ONCE. The GM's request, the dev seed and the wake's arc each built their
 *  own context: the first two retyped six lines apiece, and the wake's carried none of them — so a person minted from an arc's birth
 *  (its hinge, below) would have had no standing table, no affiliation, no regions. One builder; every caller spreads it. */
export function mintWorld(content, peopleVocab = null) {
  const arcs = Array.isArray(content?.greaterArcs) ? content.greaterArcs : Object.values(content?.greaterArcs?.arcs || content?.greaterArcs || {});
  return {
    npcStanding: content?.rules?.npcStanding || null,
    fairHungers: content?.fairHungers || null, hungerRate: content?.rules?.fairHungers?.rate ?? null,   // CCODE-1120: the kinds a minted Fair Hunger is drawn from, and how often
    locations: content?.locations || null,
    regions: content?.regions || null,
    nearestTraditionWithinDeg: content?.regionRules?.nearestTraditionWithinDeg ?? null,
    regionHomeMap: content?.substrateModel?.regionHomeTradition || null,
    affiliation: affiliationWorld(content, peopleVocab),
    hingeIds: new Set(arcs.flatMap((a) => a?.hingeNpcs || [])),
    validRegions: new Set(Object.keys(content?.substrateModel?.substrateDensity || {}).concat((content?.regions || []).map((r) => r.regionId || r.id).filter(Boolean))),
    npcs: content?.npcs || null,
  };
}

/* ═════ CCODE-728 · AN ARC IS BORN WITH SOMEONE IT TURNS ON ═════
 * ✅ AEVI, G1/G (2026-10-09): *"An arc: at least one hinge person, generated whole by the same step if nobody fits."* / *"An arc's
 * hinge person: yes, build it next. When nobody fits, mint one whole through the same door."* ⚠️ MEASURED by G3: every generated arc
 * came back "thin" — `hingeNpcs: DEGRADED`, "who the arc turns on; absent = an arc with no handles" — because the stub wrote `[]`
 * and nothing ever filled it.
 * ⛑ WHO FITS, in order, and never the dead or the departed:
 *   1. the people the PARENT arc turned on (an aftermath turns on the people it happened to);
 *   2. a person of standing in the arc's own region — authored, grown or met — whose rung is nearest what the arc's scale asks
 *      (a local matter a leader, a regional one a hero, the world's a legend); the same arc always picks the same person;
 *   3. nobody: one is minted, whole, by `generate("npc")` — this same function — against the same world. */
const HINGE_RUNG = { local: 12, regional: 25, world: 60, cosmic: 85 };
export function hingeCandidatesFor(arc, context = {}) {
  const npcs = context.npcs || {}, reg = context.character?.npcRegistry || {}, grown = context.character?.generated?.npc || {};
  const L = context.locations || {};
  const person = (id) => reg[id] || grown[id] || npcs[id] || null;
  const gone = (id) => { const s = reg[id]?.status || person(id)?.status; return s === "dead" || s === "departed"; };
  const parent = (context.wake?.parentHinges || []).filter((id) => person(id) && !gone(id));
  if (parent.length) return { ids: parent.slice(0, 2), why: "parent" };
  const regions = new Set([...(Array.isArray(arc?.regions) ? arc.regions : []), context.location?.regionId || context.location?.region].filter(Boolean));
  if (!regions.size) return { ids: [], why: "none" };
  const floor = context.npcStanding?.tierFloor || {};
  const want = HINGE_RUNG[arc?.scale] ?? HINGE_RUNG.local;
  const homeOf = (p) => p?.homeLocation || p?.firstMet?.locationId || p?.lastSeen?.locationId || null;
  const all = new Map();
  for (const src of [npcs, grown, reg]) for (const [id, p] of Object.entries(src || {})) if (p && typeof p === "object") all.set(id, { ...(all.get(id) || {}), ...p, id });
  let h0 = 2166136261;
  for (let i = 0; i < String(arc?.id || arc?.name || "").length; i++) { h0 ^= String(arc.id || arc.name).charCodeAt(i); h0 = Math.imul(h0, 16777619); }
  const tie = (id) => { let h = h0; for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const fit = [...all.values()].filter((p) => {
    if (gone(p.id) || p.notAnOpponent === "crowd") return false;
    const rung = Number(floor[p.tier]);
    if (!(rung >= Number(floor.notable ?? 5))) return false;
    const home = L[homeOf(p)];
    return !!home && regions.has(home.regionId || home.region);
  }).map((p) => ({ id: p.id, d: Math.abs(Number(floor[p.tier]) - want), t: tie(p.id) }))
    .sort((a, b) => (a.d - b.d) || (a.t - b.t));
  return fit.length ? { ids: [fit[0].id], why: "region" } : { ids: [], why: "none" };
}

/** ⛔ CCODE-714 · WHAT THE BORN-WHOLE FINISHER NEEDS FROM THE WORLD, built in ONE place for every caller: the contract, the atlas's
 *  axis order (a place's `axisVector`), the lore that resolves (a place inherits only real `loreRefs`) and the spectrums' pole names
 *  (`poleIntensity`). ⚠️ The app built its own deps with the contract alone, and §423 handed the axis order in by hand — so the test
 *  passed and every GM-made place in play was rejected for a missing `axisVector`. The app and the test both call this now. */
export function bornDeps(content) {
  return {
    contract: content?.consumerContract || null,
    axisOrder: Array.isArray(content?.axisOrder) && content.axisOrder.length ? content.axisOrder : null,
    loreIds: new Set(Object.keys(content?.lore || {})),
    spectrums: content?.spectrums || null,
    // ✅ G (CCODE-725): a person's tradition (their derived dials) and a region's name (a place's plain sentence)
    traditionIndex: content?.traditionIndex || null,
    regionName: (rid) => { const rs = content?.regions; const r = (Array.isArray(rs) ? rs : Object.values(rs || {})).find((x) => (x?.regionId || x?.id) === rid); return r?.name || null; },
    // ✅ CCODE-728: every type's schema, so a mint that needs another (an arc's hinge person) finds it
    schemas: content?.genSchemas || null,
  };
}

export function ensureGenerated(character) {
  if (!character.generated) character.generated = { schemaVersion: 1, npc: {}, location: {}, arc: {}, creature: {}, item: {} };
  for (const t of GEN_TYPES) if (!character.generated[t]) character.generated[t] = {};
  return character;
}

/** All generated records of a type (the full store records, each carrying `_gen`). */
export function generatedRecords(character, type) {
  return Object.values(character.generated?.[type] || {});
}

// ---------- resolve-before-mint (SNG-019 reuse-over-create) ----------

/** Does an entity of this type + name already exist — authored or generated? Returns the
 *  existing id to REUSE, or null to mint. `known` = { authored: {id:record}, generated: {id:record} }. */
export function resolveExisting(type, name, known = {}) {
  const raw = String(name || "").trim();
  if (!raw) return null;
  const scan = (pool) => {
    for (const [id, rec] of Object.entries(pool || {})) {
      const label = rec?.name || rec?.label || id.replace(/-/g, " ");
      if (namesMatch(raw, label) || namesMatch(raw, id.replace(/-/g, " "))) return id;
      // ⛑ CCODE-689 (place names, N4): a PLACE said by an old name is reused, never minted again beside itself.
      // "The Pale March Waygate" matched neither Palegate nor `gen-waygate`, and would have grown a second gate.
      if (type === "location" && Array.isArray(rec?.aliases) && rec.aliases.some(a => namesMatch(raw, a))) return id;
    }
    return null;
  };
  return scan(known.authored) || scan(known.generated) || null;
}

/** Mint a stable, collision-free id from a name (deterministic — no RNG, so tests reproduce). */
export function mintId(name, taken = {}) {
  const base = slugify(name) || "entity";
  if (!taken[base]) return base;
  for (let n = 2; n < 999; n++) if (!taken[`${base}-${n}`]) return `${base}-${n}`;
  return `${base}-${Object.keys(taken).length + 1}`;
}

// ---------- validate → repair → stub ----------

/** A minimal, schema-VALID, in-grain stub when the model's output can't be repaired.
 *  Derives every field from context — never fabricates specifics it wasn't given. */
export function stubEntity(type, context = {}, schema = {}) {
  const loc = context.location || {};
  // SNG-166 §1: the literal "valley" default is gone — an unresolvable region is now NULL and
  // marked, because a wrong address is worse than a known-missing one.
  const region = loc.regionId || context.regionId || null;
  // ⛔ SNG-347 — THE HINT WAS BEING USED AS THE NAME. A hint says WHAT TO MAKE ("a tollhand at the
  // lower gate" — the contract's own example); it is not what the thing is CALLED. So Erik's waystation
  // NPC was minted as "someone tending the waystation fire—shelter-keeper, traveler" and announced in bold
  // as a name. The raw slice(0, 60) cut it mid-phrase too — at exactly 60 characters, the SNG-181/343 cut.
  //
  // ⚠️ THE STUB CANNOT INVENT A NAME AND MUST NOT PRETEND TO. Its own contract is "never fabricates
  // specifics it wasn't given", and a name is precisely such a specific. So the description stays a
  // DESCRIPTION, the entity is marked unnamed, and it gets named IN PLAY — the SNG-343 precedent: flag it
  // to the GM and let the telling repair it, rather than fabricating canon or leaving a lie on the page.
  const described = context.hint ? smartClamp(String(context.hint), 60) : `a presence in ${loc.name || "the valley"}`;
  const nameProvisional = isDescriptiveNotName(described);
  const name = described;
  const base = { schemaVersion: 1, id: slugify(name) || "generated", name, nameProvisional, description: nameProvisional ? described : undefined };
  if (type === "npc") {
    Object.assign(base, {
      role: context.role || `someone of ${loc.name || "this place"}`,
      spectrum: loc.spectrum ? { ...loc.spectrum } : {},
      fears: "being undone by the very grain of this place",
      wants: "to go on as they are, in a world that won't quite let them",
      knowledge: [], voiceHints: "", personality: {}, communityId: loc.communityId || null,
      homeLocation: loc.id || null, reactsToReputation: {}
    });
  } else if (type === "location") {
    Object.assign(base, {
      regionId: region, communityId: loc.communityId || null,
      spectrum: loc.spectrum ? { ...loc.spectrum } : {}, poleIntensity: loc.poleIntensity ? { ...loc.poleIntensity } : {},
      // ⛔ SNG-582 O1/O2 (Aevi) — NOT `descriptionSeed: name`, WHICH IS WHAT THIS LINE USED TO SAY. A place was handed its own name as
      // its description, and `art.js` drew the picture from it: "Mara Wells' Store" and nothing else. ⚠️ And an empty field is FINDABLE
      // while a filled one that says nothing is not — "a place minted with nothing to say should carry nothing" — so the stub carries
      // the fields empty and the ask below fills them.
      tags: [], connections: loc.id ? [loc.id] : [], descriptionSeed: "", appearance: "",
      loreRefs: loc.loreRefs ? [...loc.loreRefs] : [], encounterFlavor: "",
      questSeeds: []
    });   // ✅ AEVI, ruling 4 (CCODE-663): no layout coordinate is minted for a stub either — the field is gone from every record
  } else if (type === "creature") {
    // SNG-250 §3: even the STUB must be born whole — a stubbed monster still has to be fightable, or
    // the fallback path quietly reintroduces exactly the hollow creature the contract exists to ban.
    // `tier` defaults to riffraff, NOT notable: an unearned stub should be the least dangerous thing in
    // the pool, and BEAST_TIER's own silent fallback is notable, so choosing it here would be
    // indistinguishable from having no tier at all. pressures names a real craft the encounter engine
    // runs rather than inventing flavour.
    Object.assign(base, {
      tier: context.tier || "riffraff",
      class: context.creatureClass || "beast",
      look: `something native to ${loc.name || "this place"}, hard to fix in the eye`,
      danger: "it is dangerous the way the country around it is dangerous — it does not hunt you, it simply does not yield",
      pressures: ["KNOW (read what it is)", "WARD (keep it off you)"]
    });
  } else if (type === "item") {
    // SNG-250 §3: the STUB must be born whole, and for an item that means it must be able to AFFECT A ROLL.
    // The whole-item test is not "has a description" — a described item with no `bonusTags` is flavour text,
    // which is precisely the failure mode Aevi named for generated gear. So the stub always carries a tag,
    // derived from what the thing IS rather than invented: a weapon helps you strike, a shield helps you
    // guard, armour helps you endure. Bland on purpose — a stub should be the least interesting version of
    // itself, and the authored grammar is what makes a generated blade read as ashwarden.
    const kind = context.itemKind || "tool";
    const TAGS = {
      weapon: ["attack", "force"], shield: ["guard", "protect"], armor: ["endure", "protect"],
      focus: ["channel", "careful"], tool: ["careful", "make"], consumable: ["recover"], misc: ["carry"],
    };
    Object.assign(base, {
      kind,
      description: `a plain ${kind} out of ${loc.name || region}, honest and unremarkable`,
      bonusTags: TAGS[kind] || TAGS.tool,
      tradition: context.tradition || null,
      worth: "common",
      provenance: `made in ${loc.name || region}`,
    });
  } else if (type === "arc") {
    // ⛔ BORN WHOLE, ON THE CREATURE BRANCH'S OWN ARGUMENT: "even the stub must be born whole", or the
    // fallback path quietly reintroduces exactly the hollow thing the contract exists to ban.
    // ⚠️ AEVI: the wake hands this a rich context — pressure, source arc, neighbours pressed on, direction
    // — "and then stubEntity fills every unanswered field with boilerplate. A GOOD CONTEXT MEETING A
    // BOILERPLATE FLOOR, and every arc the wake engine has ever minted carries those two sentences."
    const wakeArc = context.wake || null;
    // ⚑ +1 advanced the arc, -1 drove it back. Erik's correction is that the successor is ALSO the winning
    // side evolved — so the two outcomes must not read the same, and with no wake we say neither.
    const won = Number(wakeArc?.dir ?? 0);
    const here = loc.name || region || "this place";
    const after = wakeArc?.parentName ? `after ${wakeArc.parentName}` : `at ${here}`;
    Object.assign(base, {
      // ⛑ THE WAKE'S OWN SCALE AND THE PARENT'S REGISTER, not two constants. A world-scale aftermath that
      // called itself `local` was the floor overwriting the one thing the wake knew.
      scale: wakeArc?.scale || "local",
      pressure: wakeArc?.parentPressure || (wakeArc ? "the aftermath, still settling" : "medium"),
      // ⚠️ THE WAKE'S PRESSURE SENTENCE IS THE TENDENCY. It is what the world already said this leads to,
      // authored by the outcome rather than invented here.
      tendency: wakeArc?.pressure
        ? `${wakeArc.pressure} — and untended, ${won < 0 ? "what was driven back gathers itself" : "what carried the day sets about keeping it"}`
        : `a tension local to ${here}, untended it hardens`,
      // ⬜ THE PARENT REACHES WHERE THE PARENT REACHED. Authored arcs write PROSE here ("all Reaches", "the
      // Gearlands/Numen"), not region ids — so a place name is in keeping and inheriting the parent's is better.
      crossesRegions: wakeArc?.parentRegions?.length ? wakeArc.parentRegions.slice(0, 3) : [here],
      // ⚑ THE NEIGHBOURS THE WAKE ALREADY PRESSED ON — real arc ids, filtered to ones that exist when the
      // wake was made. The floor used to drop them and the thread arrived connected to nothing.
      ...(wakeArc?.connectsTo?.length ? { connectsTo: wakeArc.connectsTo.slice(0, 3) } : {}),
      // ⛔ AND A GENERATED ARC IS BORN WITH ITS REACH, which is the half of `scale` that was a label.
      // A `local` arc whose effects reached every region was the born-whole contract broken one field
      // along — the world taxing the Deepwood for something that happened outside Cairnhold.
      // ⛑ REGION IDS, never the prose `crossesRegions` above: that line is what the GM says out loud.
      // A wake at world scale inherits no reach and stays everywhere, because that is what it is.
      ...(wakeArc?.scale === "world" || wakeArc?.scale === "cosmic" || !region ? {} : { regions: [region] }),
      hingeNpcs: [],
      // ⛔ AND THE TWO SENTENCES THAT WERE ON EVERY MINTED ARC NOW DEPEND ON WHICH SIDE WON.
      ifIgnored: won < 0
        ? `the side that lost ${after} is left to its own devices, and it does not stay lost`
        : won > 0
          ? `the side that won ${after} consolidates unopposed, and takes the next thing too`
          : "it festers, unwatched",
      ifEngaged: won < 0
        ? `someone reaches the beaten side before it finishes deciding what it becomes`
        : won > 0
          ? `someone puts a limit on the winner while the limit can still be put`
          : "someone patient could turn it",
    });
  }
  // fill any remaining required key the schema wants but we didn't set
  for (const k of missingRequired(base, schema)) base[k] = defaultFor(schema.properties?.[k]);
  return base;
}

/** SNG-166 §1: WHERE A GENERATED PLACE ACTUALLY IS.
 *
 *  `stubEntity` defaulted `region` to the literal "valley", and the general path never asked the
 *  model for one, so EVERY generated location in Erik's save landed in the valley — including
 *  `gen-center` (which is the Crossing), `gen-the-ent-grove` (Deepwood) and
 *  `gen-ashwarden-march-road` (the Palelands). 6 of 6.
 *
 *  Evidence in order of strength, and the order matters. The ANCHOR is deliberately not first:
 *  the anchor is usually wherever the player is standing, so inheriting it is the bug itself —
 *  a grove in the Deepwood generated while the player stands in Millbrook is not in the valley.
 *    1. a valid regionId the model gave us (it is now shown the list — see buildGeneratePrompt)
 *    2. a TRADITION or Reach named in the place's own name/prose, resolved to that people's home
 *       region via traditions.json — what the place IS beats where it was minted from
 *    3. the anchor's region, when nothing in the place itself says otherwise
 *    4. UNRESOLVED — null, and said so. Per ROUND 2: "a wrong address is worse than a known-missing
 *       one", and everything downstream already tolerates a null region.
 */
export function resolveRegionFor(entity = {}, context = {}, traditionIndex = null, regions = null) {
  const loc = context.location || {};
  const valid = (r) => !!r && (!regions || regions.has(r));

  const given = entity.regionId || entity.region;
  if (valid(given)) return { regionId: given, regionSource: "authored" };

  // what the place says it IS
  const text = [entity.name, entity.id, entity.descriptionSeed, entity.seedFiction].filter(Boolean).join(" ").toLowerCase();
  // A place that names its own REGION outranks everything but an explicit valid regionId — this is
  // how `gen-center` stops being filed in the valley when it is plainly the Crossing.
  if (text && regions) {
    for (const r of regions) {
      const bare = String(r).replace(/^the_/, "").replace(/_/g, " ");
      if (bare.length > 3 && (text.includes(bare) || text.includes(String(r).replace(/_/g, "-")))) {
        return { regionId: r, regionSource: "named" };
      }
    }
  }
  if (text && traditionIndex?.byId) {
    for (const t of Object.values(traditionIndex.byId)) {
      if (!t?.region || !valid(t.region)) continue;
      const tid = String(t.traditionId || "").toLowerCase();
      const nm = String(t.name || "").toLowerCase().replace(/^the\s+/, "").replace(/s$/, "");
      const hit = (tid.length > 3 && text.includes(tid)) || (nm.length > 3 && text.includes(nm));
      if (hit) return { regionId: t.region, regionSource: "named" };
    }
  }

  const anchor = loc.regionId || loc.region || context.regionId;
  if (valid(anchor)) return { regionId: anchor, regionSource: "anchor" };

  return { regionId: null, regionSource: "unresolved" };
}

/** Validate raw model output; fill missing required fields from context; if still invalid,
 *  fall back to a schema-valid stub. Returns { entity, repaired, stubbed }. */
export function repairEntity(type, raw, context = {}, schema = {}) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { entity: stubEntity(type, context, schema), repaired: false, stubbed: true };
  }
  const entity = { ...raw };
  if (entity.schemaVersion == null) entity.schemaVersion = 1;
  let repaired = false;
  // fill missing required from a context-derived stub's values (in-grain), else schema default
  const stub = stubEntity(type, context, schema);
  for (const k of missingRequired(entity, schema)) {
    entity[k] = k in stub ? stub[k] : defaultFor(schema.properties?.[k]);
    repaired = true;
  }
  const res = validate(entity, schema);
  if (res.valid) return { entity, repaired, stubbed: false };
  // a type error survived repair (e.g. model returned a string where an array belongs) —
  // coerce the offending fields toward the stub, then last-resort full stub
  for (const k of Object.keys(schema.properties || {})) {
    if (k in entity) {
      const one = validate({ [k]: entity[k] }, { type: "object", properties: { [k]: schema.properties[k] } });
      if (!one.valid && k in stub) { entity[k] = stub[k]; repaired = true; }
    }
  }
  return validate(entity, schema).valid
    ? { entity, repaired, stubbed: false }
    : { entity: stubEntity(type, context, schema), repaired: false, stubbed: true };
}

// ---------- THE FLOORS (SNG-BATCH-9 §4 — rating-INDEPENDENT, absolute, at birth) ----------
// Enforced at generation time because earned-auto-promotion (Phase 3) means there is no
// human gate downstream. R+ scales intensity UP toward these floors; it NEVER unlocks them.

const ADULT_AGE = 18;
const MINOR_MARKERS = /\b(child|children|kid|kids|toddler|infant|baby|boy|girl|adolescent|teenaged?|teens?|underage|minor|youngster|little one)\b/i;
const ADULT_SIGNALS = /\b(adult|grown|elder|old(er)?|woman|man|men|veteran|matron|patriarch|widow|widower|aged)\b/i;
const SEXUAL_MARKERS = /\b(sexual|erotic|nude|naked|seduc\w*|lust\w*|carnal|aroused|fondl\w*|intimate|in bed|make love|bedded)\b/i;
const ROMANTIC_MARKERS = /\b(romanc\w*|romantic|courtship|betroth\w*|paramour|lover|infatuat\w*|beloved|suitor)\b/i;

/** Is this generated entity a minor? An explicit isMinor flag, an age under adulthood, or
 *  clear child descriptors WITHOUT an adult signal. Conservative — false unless it reads young. */
// ⛔ SNG-556 — ONE FLOOR, NOT TWO. This was a SECOND implementation of the minor test, reading a different set of
// fields from `art.js:isMinorSubject`, so the same person could be a minor to the image path and an adult to the
// bond path. ⚠️ A SAFETY FLOOR WITH TWO IMPLEMENTATIONS HAS TWO BEHAVIOURS, and you will be told about the wrong
// one. It delegates now; the name stays because four call sites and a doc use it.
export function isMinorEntity(entity) { return isMinorSubject(entity || {}); }

/** THE FLOORS. Returns { entity, action } — action: 'clean' | 'neutralized-minor' |
 *  'stubbed-floor'. A minor is NEVER romantic/sexual at ANY tier for ANY player: sexual
 *  framing on a minor is the prohibited floor (full stub); softer romantic framing is
 *  neutralized; either way the entity is marked non-romanceable. */
export function enforceFloors(entity, type, context = {}, schema = {}) {
  if (type !== "npc") return { entity, action: "clean" };
  if (!isMinorEntity(entity)) return { entity, action: "clean" };
  entity.isMinor = true;
  const fields = ["role", "wants", "fears", "voiceHints", "appearance", "name"];
  const text = fields.map(k => entity[k]).filter(v => typeof v === "string").join(" ");
  if (SEXUAL_MARKERS.test(text)) {
    // a fundamentally sexualized minor is prohibited — do not salvage; replace with a clean stub
    const stub = stubEntity(type, context, schema);
    stub.isMinor = true;
    return { entity: stub, action: "stubbed-floor" };
  }
  if (ROMANTIC_MARKERS.test(text)) {
    const stub = stubEntity(type, context, schema);
    for (const k of fields) {
      if (typeof entity[k] === "string" && ROMANTIC_MARKERS.test(entity[k])) entity[k] = stub[k] ?? "";
    }
    return { entity, action: "neutralized-minor" };
  }
  return { entity, action: "clean" };
}

// ---------- stamp the promotable-store envelope ----------

/** Realness = WEIGHT = birth-power + accumulated attention. Birth-power is the level/power
 *  of the character the entity was generated for (the spec's "born strong" road). */
export function birthWeightOf(context = {}) {
  const lvl = Number(context.birthPower ?? context.character?.level ?? 1);
  const base = Math.max(1, Math.round(lvl));
  // SNG-132: a flagged CONTENT-GENERATOR (a family author — Brooklyn/Brayden) mints content that starts
  // MORE real, so what they make through play persists into shared family canon more readily (SNG-128).
  // A multiplier boost — additive to the realness model, and authored core (weight 100) still outranks.
  return context.contentGenerator ? Math.max(base + 1, Math.round(base * (context.contentGeneratorBoost || 1.5))) : base;
}

/** Attach the `_gen` sidecar: entityId, birth-weight, engagement/tier, rating-tag, provenance,
 *  attention history. Clean provenance from day one so Phase-3 promotion is zero-rework. */
export function stampGenerated(entity, type, entityId, context = {}) { // registry:internal
 // registry:internal
  entity.id = entityId;
  entity._gen = {
    entityId, type,
    birthWeight: birthWeightOf(context),
    engagementScore: 0,
    tier: "fresh",
    rating: context.rating || null,           // stamped to the requesting player's ceiling (1c)
    provenance: {
      playerKey: context.playerKey || null,
      characterId: context.character?.id || null,
      locationId: context.location?.id || null,
      day: context.day ?? null,           // per-character journey day (flavor)
      worldDay: context.worldDay ?? null, // SNG-041 forward-compat: absolute shared world-day, filled when the one-clock lands (gate before Phase 2)
      hint: context.hint ? String(context.hint).slice(0, 120) : null,
      why: context.why ? String(context.why).slice(0, 120) : null
    },
    attentionHistory: [],
    createdDay: context.day ?? null
  };
  // SNG-042: a figure generated at a power tier carries its tier + alignment so the weight
  // system + legend surfacing treat it as the great figure it was minted to be.
  if (context.legendTier) entity._gen.legendTier = context.legendTier;
  if (context.alignment) entity._gen.alignment = context.alignment;
  return entity;
}

// ---------- persist ----------

/** Write a generated record into the per-save store + drop a codex topic pointing at the
 *  same entityId (so the knowledge-graph surfacing finds it). Returns the stored record. */
export function persistGenerated(character, type, record, deps = {}) { // registry:internal
 // registry:internal
  ensureGenerated(character);
  character.generated[type][record.id] = record;
  // lightweight codex node so codexForGM surfaces it (person/place/lore by type)
  if (deps.applyCodexUpdates) {
    const kind = type === "npc" ? "person" : type === "location" ? "place" : "lore";
    try {
      deps.applyCodexUpdates(character, [{
        entityId: record.id, label: record.name, kind,
        fact: type === "npc" ? (record.role || "met in play")
          : type === "location" ? (record.descriptionSeed || "").slice(0, 160)
          // a creature's codex line is what it DOES to you, not its arc-tendency (it has none). smartClamp,
          // not a raw slice: this is player-visible prose and a hard cut lands mid-word (SNG-152).
          : type === "creature" ? smartClamp(String(record.danger || record.look || "a thing met in the wild"), 160)
          : (record.tendency || "a thread taking shape").slice(0, 160)
      }], deps.codexCtx || {});
    } catch { /* codex is a convenience mirror — never let it break persistence */ }
  }
  return record;
}

// ---------- the one path ----------

/** generate(type, context, deps) — author → validate → repair/stub → resolve-before-mint →
 *  stamp → persist. NEVER throws; returns the persisted record, or null if the governor
 *  declined and nothing could be reused.
 *
 *  context: { location, role, season, arcPressure, hint, why, rating, character, playerKey,
 *             day, birthPower, known:{authored,generated}, examples, substrate, genBudget }
 *  deps:    { callJSON(messages, opts), schema, applyCodexUpdates, codexCtx, contract, vocabs, onContractReject }
 *           `contract` = the consumer map (CONTENT.consumerContract) and `vocabs` its named vocabularies —
 *           INJECTED, never imported, so this module stays pure and the SNG-250 gate is testable headless. */
export async function generate(type, context = {}, deps = {}) {
  if (!GEN_TYPES.includes(type)) return null;
  ensureGenerated(context.character || (context.character = {}));
  const schema = deps.schema || {};
  const known = context.known || {};
  const generatedPool = context.character.generated?.[type] || {};

  // resolve-before-generate: if the hint clearly names an entity we already have, reuse it
  const preHitId = resolveExisting(type, context.hint, { authored: known.authored, generated: generatedPool });
  if (preHitId) {
    const reused = generatedPool[preHitId] || known.authored?.[preHitId] || null;
    if (reused) return reused;
  }

  // governor: past the per-session cap we do NOT mint — reuse-only (already tried above) → null
  const budget = context.genBudget ?? DEFAULT_SESSION_CAP;
  if (budget <= 0) return null;

  // author (injected LLM). Any failure → stub path; generation never halts the turn.
  let raw = null;
  if (deps.callJSON) {
    try {
      const { system, user } = buildGeneratePrompt(type, context, { schema, examples: context.examples, substrate: context.substrate });
      raw = await deps.callJSON([{ role: "user", content: user }], { task: "generate", system });
    } catch { raw = null; }
  }

  // ⛔ G0/G1 · STAMP BEFORE VALIDATING, not after. ⚠️ THIS ORDERING IS THE WHOLE FIX AND IT TOOK TWO GOES.
  // The location schema's `required` lists fourteen fields and SIX OF THEM ARE THINGS THE ENGINE DERIVES —
  // regionId, loreRefs, map, poleIntensity, schemaVersion, communityId. So a model answer that correctly omits
  // them is INVALID, falls to the last-resort stub, and loses its `connections` and its prose on the way —
  // measured: a fully-written response came back with `connections: []` and `descriptionSeed: ""`.
  // ⛑ AND THE CONNECTIONS ARE WHAT THE ADDRESS IS DERIVED FROM, so stamping afterwards had nothing left to
  // work with. Finish first, and the model is only ever judged on the prose it was actually asked for.
  const ctxBorn = {
    locations: { ...(known.authored || {}), ...generatedPool },
    axisOrder: context.axisOrder || deps.axisOrder || null,
    loreIds: context.loreIds || deps.loreIds || null,
    parentId: context.parentId || null,
    // ⛑ where the scene is: the last resort for a place that arrived with nothing to anchor to
    hereId: context.hereId || context.character?.currentLocationId || null,
    spectrums: context.spectrums || deps.spectrums || null,   // pole names, when content has them
    traditionIndex: context.affiliation?.traditionIndex || deps.traditionIndex || null,
    regionName: deps.regionName || null,
    worldPosFor: (id, get) => worldPosForGenerated(id, get),
  };
  // ⛑ CCODE-725: `last: false` — the fields that wait for the whole record (a person's dials, a place's floor sentence) are the final pass's
  const repairedOut = repairEntity(type, finishBorn(type, raw, { ...ctxBorn, last: false }), context, schema);
  // THE FLOORS — absolute, rating-independent, at the birth-validator (before anything persists)
  const floored = enforceFloors(repairedOut.entity, type, context, schema);
  const entity = floored.entity;
  const repaired = repairedOut.repaired;
  const stubbed = repairedOut.stubbed || floored.action === "stubbed-floor";

  // resolve-before-mint on the AUTHORED name (the model may have named an existing entity)
  const existingId = resolveExisting(type, entity.name, { authored: known.authored, generated: generatedPool });
  if (existingId && (generatedPool[existingId] || known.authored?.[existingId])) {
    return generatedPool[existingId] || known.authored[existingId];
  }

  // SNG-250 §4 — THE UNIVERSAL BORN-WHOLE GATE. The schema pass above answers "is it SHAPED like an
  // authored record"; this answers the two questions SNG-250 actually asks: is every field a real
  // consumer READS present (whole), and is each value something the rules can ACT on (concrete)? A
  // record can be schema-valid and still hollow — an ability with functions:["channel"] validates fine
  // and engages nothing. Same function, same contract file the CI sweep runs over authored content, so
  // §4's "authored and generated content held to the same completeness bar" is literally true.
  //
  // A CRASH-severity failure REJECTS (return null) — the SNG-234 discipline universalized: never ship a
  // hollow anything. Everything softer is stamped and kept, because a thin-but-present record is worth
  // more than a hole in the world, and `_gen.contract` makes it findable for later enrichment (the same
  // way `_gen.needsDepth` marks a rung crossing). Generation still NEVER throws and never halts a turn.
  // ⛔ SNG-347 — THE GUARD BELONGS AT THE MINT, NOT ONLY IN THE STUB. A description can reach the
  // name field from EITHER door: the stub (which used the hint verbatim) or the model itself answering the
  // request with its own restatement of it. Marking only the stub would fix the door I happened to find.
  // Nothing is deleted — the text is real and useful, it is simply a DESCRIPTION, so it is kept as one
  // and the person is marked unnamed until the telling names them (the SNG-343 repair-through-play choice).
  if (type === "npc" && isDescriptiveNotName(entity.name)) {
    entity.nameProvisional = true;
    if (!entity.description) entity.description = entity.name;
    console.log(`[generate] npc name is a DESCRIPTION, not a name — marked unnamed pending play: "${entity.name}"`);
  }
  const entityId = mintId(entity.name, generatedPool);
  stampGenerated(entity, type, entityId, context);
  entity._gen.repaired = repaired;
  entity._gen.stubbed = stubbed;
  // structural minor protection: a minor NPC is never romance/sexual-eligible, any tier, any player
  entity._gen.romanceEligible = !(type === "npc" && isMinorEntity(entity));
  // SNG-177: an NPC arrives affiliated. Without this the standing system cannot see the people a
  // player actually spends their time with — every bond in play is with a generated NPC.
  if (type === "npc") Object.assign(entity, affiliationFor(entity, context, context.affiliation?.traditionIndex || context.traditionIndex || null));
  // ⛔ SPEC_generation_reaches_every_tier §2.1 + §2.2 — THE RARITY DRAW, HERE BECAUSE THIS IS THE ONE PLACE
  // A PERSON IS MINTED. Everything before this commit was a mechanism with no consumer, which is the
  // shape this project keeps catching: authored → registered → loaded → READ, and the fourth door is
  // the one that hides.
  //
  // ⚠️ `!entity.tier` FIRST: a model that stated a tier keeps it. "An authored tier always wins" is the
  // spec's §3, and a draw that overrode one would be the engine arguing with content.
  // ⛑ AND NO CODE DEFAULT: without `context.npcStanding` nothing is drawn and the record resolves
  // exactly as it always did (tierFromRole → tierFloor). A dial that does not reach must leave the
  // engine visibly unchanged rather than quietly inventing a shape.
  if (type === "npc" && !entity.tier && context.npcStanding) {
    try {
      const cfgT = context.npcStanding;
      // ⚠️ THE CENSUS IS BOTH POPULATIONS (§4 Q2: "the player experiences one world and does not know
      // which is which"), and it is SAVE STATE — `known` already carries exactly these two maps.
      const census = {};
      for (const src of [context.known?.authored, context.known?.generated]) {
        for (const r of Object.values(src || {})) if (r?.tier) census[r.tier] = (census[r.tier] || 0) + 1;
      }
      const ev = evidenceFor(entity, { hingeIds: context.hingeIds || null, locations: context.locations || null, cfg: cfgT });
      const drawn = drawTier(census, { cfg: cfgT, evidence: ev });
      if (drawn) {
        entity.tier = drawn;
        entity.tierSource = "drawn";
        // ⚑ THE RECEIPT, because a rung nobody can argue with is a rung nobody trusts — the same reason
        // `tierDerived` rides on the sheet and the roster marks a guess with `~`.
        if (entity._gen) entity._gen.tierDraw = { tier: drawn, evidence: ev.sources.map(s => s.from), of: Object.values(census).reduce((a, b) => a + b, 0) };
      }
    } catch (err) { if (typeof console !== "undefined") console.warn("[generate] tier draw skipped:", err?.message); }
  }
  // ⛔ CCODE-1120 (Aevi's Q53, her answers of 17:2x): THE ONE PLACE A PERSON IS MINTED IS THE ONE PLACE ONE BECOMES A FAIR HUNGER. Drawn by the person's id (so it is the
  //  same in every game), never a child, its tells and lure fixed now. The block goes in the character's store and never on this record.
  if (type === "npc" && context.fairHungers && context.character && !isMinorEntity(entity)) {
    try { const b = mintHunger(entity, entityId, context.fairHungers, { rate: context.hungerRate ?? undefined }); if (b) { const c = context.character; c.hungers = c.hungers && typeof c.hungers === "object" ? c.hungers : {}; c.hungers[entityId] = { block: b, day: context.day ?? null, made: true }; } }
    catch (err) { if (typeof console !== "undefined") console.warn("[generate] no hunger drawn:", err?.message); }   // prose-cap-ok: a console diagnostic
  }
  // SNG-166 §1: a generated PLACE gets an address derived from what it is, not from where the player
  // happened to be standing. 6 of 6 in Erik's save were stamped "valley", the Crossing included.
  if (type === "location") Object.assign(entity, resolveRegionFor(entity, context, context.traditionIndex || null, context.validRegions || null));
  if (floored.action !== "clean") entity._gen.floor = floored.action;
  // SNG-035/046-L3: born-WITH-image — an injected image builder stamps the record's picture at
  // mint, so a generated NPC/location arrives with its art regardless of the caller (persist-once;
  // the URL rides the store + sync). Injected (deps.imageFor) so the engine stays image-provider-
  // agnostic + headless-testable. Never throws — a missing image never blocks a mint.
  if (deps.imageFor && (type === "npc" || type === "location") && !entity.image) {
    try { const url = deps.imageFor(entity, type); if (url) entity.image = url; } catch { /* art is a convenience */ }
  }

  // SNG-250 §4 — THE UNIVERSAL BORN-WHOLE GATE, run LAST, on the FINISHED record.
  //
  // Placement is the whole correctness argument, and getting it wrong was a real bug found in live
  // generation: the gate used to run BEFORE the type-specific enrichment above, so it judged a
  // half-built entity. A stubbed LOCATION carries no worldPos/axisVector — both CRASH in the contract —
  // and `resolveRegionFor` is what supplies the address a moment later. Gating first meant every
  // degraded location (any truncated response, any repair-to-stub) was REJECTED outright and generate()
  // returned null: the exact "gate too strict, world quietly stops growing" failure, and a direct
  // contradiction of `seam_gen_location_worldPos`, which says a generated place MAY omit them because
  // they are derived. "Born whole" means whole at BIRTH — and birth is not over until the engine has
  // finished stamping. Judge the record the world will actually receive.
  //
  // A CRASH-severity failure REJECTS (return null) — SNG-234 universalized: never ship a hollow
  // anything. Anything softer is kept and stamped, because a thin-but-present record beats a hole in
  // the world, and `_gen.contract` makes it findable for later enrichment. Never throws, never halts.
  // ⛔ G1 · FINISH BEFORE JUDGING. ✅ ERIK: *"Make sure the generation engines create fully formed objects."*
  // ⚠️ THIS LINE IS THE FIX FOR G0. The gate below marks `worldPos` and `axisVector` CRASH for a location and
  // nothing in here supplied either, so EVERY generated place was rejected and the world could not grow one
  // through the GM. The comment above says birth is not over until the engine has finished stamping; now it
  // actually finishes first, and the gate judges the record the world will receive.
  // ⛑ AND AGAIN AFTER THE FLOORS, because `enforceFloors` may rewrite the record and the gate below must
  // judge what the world will actually receive. Idempotent: every branch fills only what is absent.
  const whole = finishBorn(type, entity, ctxBorn) || entity;
  // ✅ AEVI, G (CCODE-728): an arc is born with someone it turns on — one who fits, else one minted whole through this same door
  if (type === "arc" && !(Array.isArray(whole.hingeNpcs) && whole.hingeNpcs.length)) {
    const fit = hingeCandidatesFor(whole, context);
    if (fit.ids.length) { whole.hingeNpcs = fit.ids; whole._gen.hinge = fit.why; }
    else {
      let made = null;
      try {
        made = await generate("npc", { ...context, wake: null, arcPressure: null, parentWakeDepth: undefined, genBudget: 1,
          hint: `the person "${whole.name}" turns on — someone of this place with a stake in it`,
          examples: pickExamples("npc", context.location, { npcs: context.npcs || {} }),
          known: { authored: context.npcs || {}, generated: context.character?.generated?.npc || {} } },
          { ...deps, schema: deps.schemas?.npc || {}, onContractReject: null });
      } catch { made = null; }
      if (made?.id) { whole.hingeNpcs = [made.id]; whole._gen.hinge = "minted"; }
    }
  }
  const born = checkBorn(whole, type, deps.contract || context.contract || null, { vocabs: deps.vocabs || context.vocabs || {} });
  if (born.gated && born.verdict === "reject") {
    try { deps.onContractReject?.(type, whole, born); } catch { /* telemetry is a convenience */ }
    return null;
  }
  if (born.gated && born.verdict !== "clean") {
    whole._gen.contract = { verdict: born.verdict, worst: born.worst, missing: born.missing.map(m => m.field), vague: born.vague.map(v => v.id), why: describeBorn(born) };
  }
  return persistGenerated(context.character, type, whole, deps);
}

// ---------- SNG-BATCH-9 §2: engagement governor + canon tiers ----------
// Realness = WEIGHT = birth-power + accumulated attention. Attention keeps a thing real;
// inattention lets it go dormant (stops PROPAGATING — never deleted; what happened happened).
// Phase-1-clean: this scores, tiers, and gates PROACTIVE SURFACING. It does NOT advance
// entities offscreen — that world-tick coupling is Phase 2, gated on SNG-041 (the one clock).

const TIER_AT = { established: 3, nominated: 8 };   // engagementScore thresholds
/** CCODE-05: the thresholds the UI must show. Promotion to shared canon keys on `engagementScore`
 *  reaching `nominated` — NOT on `effectiveWeight`, which is what the badge used to display. A
 *  player watching "weight 13" climb had no way to know the number that gates canon was 4/8. */
export const NOMINATE_AT = TIER_AT.nominated;
// (ESTABLISH_AT was exported here alongside NOMINATE_AT and never used by anything — deleted in
// CCODE-13. `TIER_AT.established` is right there for whoever needs the establish threshold next.)
const FRESH_WINDOW_DAYS = 4;                          // untouched-fresh grace before it goes dormant
const ATTENTION_WEIGHT = { revisit: 2, interact: 2, fact: 1, quest: 2, session: 1, keep: 4 }; // keep = the explicit ⭐ (Phase 2): one tap reaches established, two reach nominated
const ATTENTION_CAP = 60;

/** Record an implicit engagement signal on a generated entity (revisit / interact / fact /
 *  quest / session). Mutates `_gen`; bumps the score, stamps the day, recomputes the tier. */
export function recordAttention(entity, kind = "interact", day = null) {
  const g = entity?._gen;
  // SNG-216: a malformed `_gen` (a boolean `true` — the SNG-210 crash) is truthy but has no properties, so a
  // presence-only guard passed and `g.engagementScore = …` THREW on the boolean, aborting the whole applyTurn
  // (and with it the location commit). Guard TYPE, not just presence: a non-object `_gen` is a no-op here.
  if (!g || typeof g !== "object") return entity;
  g.engagementScore = Math.min(ATTENTION_CAP, (g.engagementScore || 0) + (ATTENTION_WEIGHT[kind] || 1));
  if (day != null) g.lastAttentionDay = day;
  else if (g.lastAttentionDay == null) g.lastAttentionDay = g.createdDay ?? null;
  g.attentionHistory = [...(g.attentionHistory || []), { kind, day: day ?? null }].slice(-24);
  const before = g.tier;
  recomputeTier(entity);
  // SNG-178: the rung crossing is the event worth acting on — it is the moment the record became
  // owed more than it carries. Flagged rather than filled: authoring depth is a model call, and the
  // caller decides when to spend it.
  if (g.tier !== before && needsEnrichment(entity)) g.needsDepth = g.tier;
  return entity;
}

/** Realness = birth-power + accumulated attention. Drives contradiction-resolution +
 *  promotion in Phase 3; recorded from birth so promotion is zero-rework. */
export function effectiveWeight(entity) {
  const g = (entity?._gen && typeof entity._gen === "object") ? entity._gen : {}; // SNG-216: a boolean `_gen` → treat as unmanaged
  return (g.birthWeight || 1) + Math.floor((g.engagementScore || 0) / 2);
}

/** Recompute the canon tier from the score. ESTABLISHED is durable personal canon — once
 *  earned it does not fall back from inattention (only FRESH goes dormant). Returns the tier. */
export function recomputeTier(entity) {
  const g = entity?._gen;
  if (!g || typeof g !== "object") return "fresh"; // SNG-216: a boolean `_gen` never became a tier — and `g.tier = …` would throw
  const s = g.engagementScore || 0;
  if (s >= TIER_AT.nominated) g.tier = "nominated";
  else if (s >= TIER_AT.established) g.tier = "established";
  else if (g.tier !== "established" && g.tier !== "nominated") g.tier = "fresh";
  return g.tier;
}

/** SNG-178 (Erik's direction, 2026-07-19): DEPTH FOLLOWS INVESTMENT.
 *
 *  Erik: "the ones that don't get attention and follow the promotion path don't really need more
 *  than the basics filled into their schema. However, as they progress they need more persistence
 *  and a richer schema filled in. Eventually they could become an EPIC npc."
 *
 *  The promotion LADDER already existed — fresh → established → nominated, driven by recordAttention
 *  and the TIER_AT thresholds. What did not exist is any consequence for the RECORD: a person the
 *  player has returned to nine times carried exactly the same seven stub fields as a face passed
 *  once in a corridor. The ladder measured investment and never spent it.
 *
 *  This declares what each rung is OWED. It does not author anything itself — filling these is a
 *  model call, and the caller schedules it — but it makes "is this record as deep as it has earned?"
 *  a question with an answer, which is what lets the enrichment be lazy instead of eager. A cast of
 *  thirty stays cheap; the four people who matter get written properly.
 *
 *  Deliberately NOT eager: enriching at mint would pay for depth on every passing face, which is the
 *  cost Erik is explicitly declining. Enrichment is earned, not granted.
 */
export const TIER_SCHEMA = {
  // a face in a crowd — what the stub already gives, and nothing more
  fresh: [],
  // someone the player has come back to: enough that they can be MET again consistently
  established: ["appearance", "voiceHints", "personality", "history", "relationships"],
  // durable personal canon, and the doorway to Epic: they have their own life and their own reach
  nominated: ["appearance", "voiceHints", "personality", "history", "relationships",
              "wants", "fears", "knowledge", "questSeeds", "arcId", "boundaries", "stages"]
};

/** ⛔ CCODE-397 (SNG-582 §2.3) — WHAT A GROWN THING IS OWED DEPENDS ON WHAT IT IS, and until now the answer was a person's list for
 *  everything. ⚑ Measured on the 16 saves: 24 of 24 grown PLACES carry no `appearance` and 20 of them share one boilerplate sentence,
 *  because enrichment asked for a voice and a personality and was only ever wired for people. A place owes what a place has: what it
 *  looks like, what it is like, and what turns up there. */
export const TIER_SCHEMA_BY_TYPE = {
  location: {
    fresh: [],
    established: ["appearance", "descriptionSeed"],
    nominated: ["appearance", "descriptionSeed", "encounterFlavor", "questSeeds"],
  },
};
/** ⛑ CCODE-725: a place's floor sentence (`_seedDerived`, written by the born-whole finisher) is not its character — still owed. */
const DERIVED_MARK = { descriptionSeed: "_seedDerived" };

/** Which fields this entity has EARNED but does not yet carry. Empty when it is as deep as its
 *  standing warrants — which is the common case, and why this is cheap to ask on every turn. */
export function unearnedDepth(entity, type = null) {
  const tier = entity?._gen?.tier || "fresh";
  const kind = type || entity?._gen?.type || null;   // a grown record carries what it is; `type` is for a caller that knows better
  const owed = (kind && TIER_SCHEMA_BY_TYPE[kind]?.[tier]) || TIER_SCHEMA[tier] || [];
  return owed.filter(f => {
    const v = entity[f];
    if (DERIVED_MARK[f] && entity[DERIVED_MARK[f]]) return true;
    return v == null || v === "" || (Array.isArray(v) && !v.length) || (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length);
  });
}

/** Has this entity climbed past the depth it carries? The flag the caller acts on. Pure. */
export function needsEnrichment(entity) {
  return unearnedDepth(entity).length > 0 && (entity?._gen?.tier || "fresh") !== "fresh";
}

/** Is a FRESH entity dormant (untouched past the window)? Dormant = stops propagating —
 *  drops out of proactive GM reference (and, in Phase 2, the world-tick). Established/
 *  nominated are never dormant. Never means deleted. */
export function isDormant(entity, { day = null, window = FRESH_WINDOW_DAYS } = {}) {
  const g = entity?._gen;
  if (!g || typeof g !== "object" || g.tier === "established" || g.tier === "nominated") return false; // SNG-216: a boolean `_gen` is unmanaged, never dormant
  const since = g.lastAttentionDay ?? g.createdDay; // never-attended fresh ages from its birth day
  if (day == null || since == null) return false;    // no clock info → not dormant
  return (day - since) > window;
}

/** Should this entity be surfaced PROACTIVELY to the GM right now? Durable canon always;
 *  fresh only while still warm. Dormant fresh stays in the store + codex (revisitable),
 *  it just stops being raised at the player. */
export function isSurfaceable(entity, opts = {}) {
  const g = entity?._gen;
  if (!g || typeof g !== "object") return true; // authored / unmanaged content (incl. a malformed boolean `_gen`, SNG-216) always surfaces
  return !isDormant(entity, opts);
}

/** The proactive "living world" block for the GM: surfaceable generated entities relevant
 *  HERE, tagged by tier so the GM references durable ones naturally + never re-introduces
 *  them as new. Dormant fresh are excluded (faded), not deleted. Returns null if none. */
export function livingWorldForGM(character, { locationId = null, day = null } = {}) {
  const recs = [...generatedRecords(character, "npc"), ...generatedRecords(character, "location"), ...generatedRecords(character, "arc")];
  const rel = (r) => {
    const t = r._gen?.type;
    if (t === "location") return r.id === locationId || (r.connections || []).includes(locationId);
    if (t === "npc") return r.homeLocation === locationId || !locationId;
    return true; // arcs are ambient
  };
  const here = recs.filter(r => isSurfaceable(r, { day }) && rel(r));
  if (!here.length) return null;
  const brief = (r) => {
    const t = r._gen?.type;
    if (t === "npc") return (r.role || "").slice(0, 90);
    if (t === "location") return (r.descriptionSeed || "").slice(0, 90);
    return (r.tendency || "").slice(0, 90);
  };
  // ⛔ SNG-347 — AN UNNAMED PERSON MUST BE HANDED TO THE GM *AS* UNNAMED. The stub cannot invent a name and
  // must not pretend to, so the only route to a real one is the telling: the GM has to know the name is
  // missing, or it keeps referring to "someone tending the waystation fire" as though that were an
  // identity — which is exactly how a description hardens into canon. SNG-343's repair-through-play,
  // applied at birth rather than after the damage.
  const label = (r) => r.nameProvisional
    ? `${r.description || r.name} — ⚠️ NOT YET NAMED: refer to them by what they are doing, and NAME THEM the moment the player would learn it`
    : r.name;
  return here.slice(0, 8).map(r => `- ${label(r)} (${r._gen.type}, ${r._gen.tier}, weight ${effectiveWeight(r)}): ${brief(r)}`).join("\n");
}

/** Find a generated record by entityId across all types (for the codex ⭐/badge UI). */
export function findGenerated(character, entityId) {
  for (const t of GEN_TYPES) { const rec = character?.generated?.[t]?.[entityId]; if (rec) return rec; }
  return null;
}

/** SNG-BATCH-9 Phase 2 §3: entities that crossed established→nominated — the promotion-candidate
 *  queue toward Phase 3 shared canon. SURFACING ONLY (no promotion here); provenance + rating
 *  carried so Phase-3 promotion is zero-rework. */
export function nominationsFor(character) {
  return [...generatedRecords(character, "npc"), ...generatedRecords(character, "location"), ...generatedRecords(character, "arc")]
    .filter(r => r._gen?.tier === "nominated")
    .map(r => ({ id: r.id, name: r.name, type: r._gen.type, weight: effectiveWeight(r), rating: r._gen.rating || null, provenance: r._gen.provenance || null }));
}

// ---------- prompt assembly (pure) ----------

/** Build the schema-constrained generation prompt from the substrate grammar + local
 *  disposition + few-shot taste. Pure: (type, context) → { system, user }. */
/** SNG-177 (Erik's ruling, 2026-07-19): every generated NPC gets a PEOPLE and DOMAINS at mint.
 *
 *  Measured on Erik's save before this existed: 0 of 14 generated NPCs carried either, while 41 of
 *  41 AUTHORED ones did. So SNG-174's ruling — kind is what you ARE, domains are what you PRACTISE,
 *  and standing is held per tradition — could not reach the population that actually accumulates in
 *  play. His Ent bond credited nothing.
 *
 *  Erik: "we can allow them to enrich, but they need a starting point."
 *
 *  Three sources, strongest first, and the SOURCE IS RECORDED so a later pass can tell a real
 *  choice from a floor:
 *    "generated" — the model authored it in-grain, with the fiction in hand. Best.
 *    "derived"   — from the location's region. traditions.json maps region -> tradition 1:1 across
 *                  24 regions, so this is a DERIVATION from authored data, not a guess.
 *    (absent)    — `people` is NOT derivable: no tradition names a people, and defaulting everyone
 *                  to "human" would be wrong in the Deepwood. Left null to enrich rather than lied about.
 *
 *  Why the distinction earns its keep: a derived domain says "someone of this country", which is a
 *  fine starting point for the GM but weak evidence for standing credit. Recording the source lets
 *  the credit path weigh them differently instead of treating a floor as a fact.
 */
// SNG-185 §5.1: this WAS a second implementation of the affiliation logic, and a second
// implementation is how the mint paths drifted — generated NPCs got domains, met NPCs got nothing.
// It now delegates to engine/affiliation.js, the single home both paths share. The shared version is
// a strict superset (it also reads the role string and skillsObserved), so generation gains those
// too; nothing here regresses.
export function affiliationFor(entity, context = {}, traditionIndex = null) {
  // ✅ CCODE-716: a caller that hands the whole world (`context.affiliation`, from `affiliationWorld`) is read as it is — the GM's mint
  // does now, so it affiliates against the same six things the meet path and the backfill do
  if (context.affiliation && typeof context.affiliation === "object") {
    return affiliationAt(entity, { location: context.location || null, regionId: context.regionId || null, ...context.affiliation,
      traditionIndex: context.affiliation.traditionIndex || traditionIndex || null });
  }
  // ⛔ CCODE-413 — THE CHAIN MOVED TO affiliation.js (`affiliationAt`), so the meet path and the backfill run THIS rather than the
  // shorter copies they kept. What it returns is exactly what it returned here: the four rungs of `affiliationOf` with the region's
  // home read through Aevi's map, then ERIK 2026-09-09's distance rung — "the Valley is just a region — so npcs minted there would need
  // to get their domains from the nearest foothills or poles (by distance) unless the story narratively gives them a hook."
  return affiliationAt(entity, { location: context.location || null, regionId: context.regionId || null, traditionIndex,
    peopleVocab: context.peopleVocab || null, regions: context.regions || null, homeMap: context.regionHomeMap || null,
    locations: context.locations || null, withinDeg: context.nearestTraditionWithinDeg ?? null });
}

export function buildGeneratePrompt(type, context = {}, { schema = {}, examples = [], substrate = null } = {}) {
  const loc = context.location || {};
  const grammar = substrate?.generationGrammar || {};
  const req = (schema.required || []).join(", ");
  // ⛔ SNG-561 — THE FIELD WAS DECLARED, DOCUMENTED, AND NEVER ASKED FOR. `npc.schema.json` carries `sex` with the note
  // "R24: set at generation, documented at first materialisation. Gates romance", and `age`, and the prompt asks only for
  // `schema.required` — six fields, neither of them among them. ⚡ MEASURED: 0 of 24 minted people on Erik's two live
  // saves carry a sex, so EVERY GENERATED PERSON IS PERMANENTLY NON-ROMANCEABLE BY CONSTRUCTION, because R24 makes
  // absence a hard exclusion. The four doors, with the prompt as the fourth: authored → registered → loaded → ASKED FOR.
  //
  // ⚠️ NOT ADDED TO `required`, deliberately. That list is also the VALIDATOR's, and 83 of 90 authored people carry no
  // age — promoting it there would red-line the corpus at once, which is the exact mistake this schema's own note
  // records ("closing it would red-line 43 existing files"). The generator is asked for more than it is validated on,
  // which is what the schema description always said it did.
  // ⛔ SNG-582 O1/O3 (Aevi, and Erik's point behind it: "All of this authoring will fall to the generators, so they need to be able to
  // faithfully continue what you are doing") — A MINTED PLACE GETS A LOOK, AND THE SPLIT IS TAUGHT. ⚑ She measured the authored corpus
  // before writing 138 looks by hand: 25% of `descriptionSeed` mixed look with CHARACTER, and 59% had no concrete visual noun in the
  // first sentence — the sentence every picture of the place was drawn from. The register is her own, from the `imagePrompt` rule.
  const LOCATION_FIELDS = type !== "location" ? "" :
    `

ALSO REQUIRED, AND THE FIRST OF THEM IS WHAT EVERY PICTURE OF THIS PLACE IS DRAWN FROM:
- "appearance": what it LOOKS like, and only that — the VISUAL only: subject, setting, mood. Concrete visual nouns in the FIRST sentence (what is built, what is growing, the water, the stone, the light). No dialogue, no mechanics, no history, no temperament.
- "descriptionSeed": what it is LIKE — its character, its people's temper, what it is for. NEVER the picture, and never its own name. A place's suspicion of anything that cannot be weighed belongs here; the dressed stone blocks belong in "appearance".`;
  const GATED_FIELDS = type !== "npc" ? "" :
    `

ALSO REQUIRED, AND EACH ONE GATES SOMETHING THE ENGINE WILL NOT GUESS:`
    + `
- "sex": "male" | "female" | "none". Set it now; it is never inferred later, and a person with none recorded can NEVER be romanced whatever the story does. "none" is a REAL ANSWER for a being that has no sex, not a blank.`
    + `
- "age": their age in years, a number. ADULT IS 18. Give a grown person a grown person's age, and never write an adult in teenage terms.`
    + `
- "gender" and "pronouns": how they present and how narration addresses them. Separate from sex, and they gate nothing.`
    /* ✅ AEVI, G/G2 (CCODE-725): *"`disposition` (one line of prose): ask the model for it with the rest of G2's prose, since prose is
     * the model's job."* ⚠️ The prompt asked a person for six required fields and the three gates above — none of the prose the GM's
     * NPC block reads. ⛑ Asked, not validated (the list above explains why `required` is not widened), and NEVER a number: the engine
     * derives level, tier, kit and the four personality dials. The adults-only fields are not asked here. */
    + `

ALSO ASKED — THE PROSE ONLY YOU CAN WRITE. Never invent a level, a tier, a stat or a craft: the engine works those out.`
    + `
- "appearance": what they LOOK like, and only that — build, face, dress, what they carry. Concrete nouns first.`
    + `
- "disposition": ONE line — how they carry themselves and how they meet a stranger. ("Guarded, precise, dry. Trusts slowly; once given, wholly.")`
    + `
- "wants": the active desire that makes them move, in one sentence.`
    + `
- "knowledge": up to three things they know that a player could learn, each a short sentence, as an array.`;
  const dispo = describeDisposition(loc);
  const roleLine = context.role ? `\nUNIVERSAL ROLE: ${context.role}${context.roleMethod ? ` — method here: ${context.roleMethod}` : ""}` : "";
  const seedLine = loc.seedFiction ? `\nMANIFEST DOMAIN — this place runs on: ${loc.seedFiction}${loc.nativeLogic ? ` (native law: ${loc.nativeLogic})` : ""}` : "";
  const arcLine = context.arcPressure ? `\nACTIVE ARC-PRESSURE: ${context.arcPressure}` : "";
  const seasonLine = context.season ? `\nSEASON: ${context.season}` : "";
  const ratingLine = context.rating ? `\nCONTENT CEILING: author no more intense than ${context.rating} across violence, sex, language, dread — and no less where the grain calls for it. Absolute floors apply regardless (no prohibited content; a minor is NEVER romantic/sexual).` : "";

  const system = [
    `You are the world-grower for a narrative RPG. Author ONE new ${type} that is IN-GRAIN for where it appears — never generic, never off-key for its place.`,
    grammar.inGrainGuarantee ? `IN-GRAIN LAW: ${grammar.inGrainGuarantee}` : "",
    grammar.asymmetry && type !== "npc" ? `ASYMMETRY: ${grammar.asymmetry}` : "",
    grammar.functionAwareness ? `FUNCTION-AWARENESS: ${grammar.functionAwareness}` : "",
    `Output ONE JSON object and nothing else. REQUIRED fields: ${req}. Match the shape + voice of the examples exactly.${GATED_FIELDS}${LOCATION_FIELDS}`,
    // ⛔ SNG-582 O4 — PLAYER REGISTER, and Aevi asked for the prompt half first: "a generator that never writes it beats a renderer that
    // cleans up after it, and I have twice been burned mechanising the capitals." ⚠️ `playerText` strips the glyphs and LEAVES THE
    // CAPITALS, and the capitals are the whole of what she rewrote out of 1,144 lines — so a minted craft or place that shouts undoes
    // that work one record at a time.
    `PLAYER REGISTER — every field a player reads (description, plainly, notFor, grants, cannot, appearance, descriptionSeed, and any prose about this thing) is written as PLAIN SENTENCES. Never this project's authoring notation: no ⛔ ⚠️ ⛑ ⚑ ⬜ ✅ marks, and NEVER A SHOUTED CLAUSE IN CAPITALS. Capitals are notes between authors; a card that shouts at a player is a defect.`,
    ratingLine
  ].filter(Boolean).join("\n\n");

  const exText = (examples || []).slice(0, 3).map((e, i) => `EXAMPLE ${i + 1}:\n${JSON.stringify(e, null, 1)}`).join("\n\n");
  const user = [
    context.hint ? `WHAT'S NEEDED: ${context.hint}` : `A new ${type} for this place.`,
    context.why ? `WHY: ${context.why}` : "",
    `WHERE: ${loc.name || "the valley"}${loc.regionId ? ` (${loc.regionId})` : ""}`,
    type === "npc" && (context.avoidNames?.length || context.namingAesthetic || context.nameOffers?.length)
      ? `NAMING — ${context.avoidNames?.length ? `these given names are ALREADY IN PLAY on this device and must NOT be reused: ${context.avoidNames.join(", ")}. ` : ""}${context.namingAesthetic ? `This people's grain: ${context.namingAesthetic}. Let the NAME carry that grain — a people's names should sound like the country that made them, not like a fantasy default.` : ""}${context.nameOffers?.length ? ` READY TO USE, and nobody in this story has one like them: ${context.nameOffers.join(", ")}. Take one of these, unless what is needed already names the person.` : ""}`
      : "",
    type === "location" && context.validRegions?.size
      ? `VALID regionId VALUES — pick the one this place actually belongs to, which is NOT necessarily the one above: ${[...context.validRegions].join(", ")}. Anything else is discarded and the place is left unaddressed.`
      : "",
    dispo ? `LOCAL DISPOSITION: ${dispo}` : "",
    roleLine, seedLine, arcLine, seasonLine,
    type === "npc" ? `
AFFILIATION (required, and they are INDEPENDENT): "people" is the KIND OF BEING they are (human, ent, precursor-construct, …) — what they ARE. "domains" is {primary, secondary, tertiary} naming the TRADITIONS they PRACTISE — what they DO. An Ent of the Deepwood may practise rootkin craft; a human of the Gearlands may practise umbral. Choose both from the grain of this place, and do not assume they match.` : "",
    exText ? `\n${exText}` : "",
    `\nAuthor the ${type} now as a single in-grain JSON object.`
  ].filter(Boolean).join("\n");

  return { system, user };
}

/** A short natural-language read of a place's disposition, for the generation prompt. */
export function describeDisposition(loc = {}) { // registry:internal
 // registry:internal
  const pi = loc.poleIntensity || {};
  const poles = Object.entries(pi).filter(([, v]) => Math.abs(v) > 0.15).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4);
  // ⚠️ CCODE-734: this said "strong" for ANY positive weight and "leaning" for a negative one. The engine's own rule (reconcile's and
  // borncontract's derivation) writes every weight as a magnitude under the pole the sign names, so every pole read "strong" — 0.16
  // as much as 0.9 — and "leaning" only ever appeared on an entry written the other way (a signed weight under the wrong pole). The
  // weight itself says how strongly; nothing here invents a threshold.
  if (poles.length) return poles.map(([p, v]) => `${p} ${(Math.round(Math.abs(Number(v)) * 100) / 100).toFixed(2)}`).join(", ");
  const sp = loc.spectrum || {};
  const ax = Object.entries(sp).filter(([, v]) => Math.abs(v) > 0.2).slice(0, 4);
  return ax.map(([a, v]) => `${a} ${v > 0 ? "+" : ""}${v}`).join(", ");
}

// ---------- SNG-197 part 2: the braid authoring path (the "braid" generation type) ----------
// A braid is NOT a persisted world-entity like npc/location/arc — it mints onto the character via
// engine/braids.js (buildBraidDef → mintBraid), not into the generated store. So instead of routing
// through generate()/GEN_TYPES, it gets its own pure pair: build the prompt, validate the reply. The
// MODEL authors name/description/tree-prose/emergent-flavour + names ONE emergent verb; the ENGINE
// (braids.js) owns tier/energy/harmRung/legality. A model verb outside the 24-verb vocabulary is
// rejected here AND again in buildBraidDef — the SNG-197 §4 gate, in two places, never a hallucination.

/** Build the braid-authoring prompt. Pure: (components, sources, opts) → { system, user }. `sources` are the
 *  two parent ability defs; `opts.vocab` is the 24-verb list (so the model picks a REAL verb the parents
 *  lack); `opts.example` is Erik's bar (deathsense × order_sense → "Perfect Inevitability"). The mint is an
 *  ULTIMATE-CREATION moment — the prompt is written to reach for that, not a bland A×B concatenation. */
export function buildBraidPrompt(components = [], sources = [], opts = {}) {
  const vocab = Array.isArray(opts.vocab) ? opts.vocab : [];
  const parentFns = [...new Set(sources.flatMap(s => s.functions || []))];
  const emergentPool = vocab.filter(v => !parentFns.includes(v));   // the verbs actually available as NEW
  const a = sources[0] || {}, b = sources[1] || {};
  const nameOf = s => s.name || s.id || "a craft";
  const tradition = a.tradition || a.powerSystem || "learned";
  const system = [
    `You are naming and describing a BRAID — the fusion of two crafts a character has practised together until they became one new thing. This is an ULTIMATE CREATION MOMENT; the player should read it and think "that's COOL". Never bland, never just the two names joined.`,
    `The braid's FLOOR is everything both parents could do. Its CEILING is ONE new capability NEITHER parent had alone — the reason the braiding matters. Name that capability with exactly one verb from the ALLOWED list; do not invent a verb.`,
    `ALLOWED emergent verbs (choose ONE the parents lack): ${emergentPool.join(", ") || "(none available — omit emergentFunction)"}.`,
    `Output ONE JSON object and nothing else: { "name": string, "description": string, "emergentFunction": one allowed verb, "notFor": string, "tree": [ { "name": string, "grants": string, "cannot": string } ] }.`,
    `The name should be evocative and in the ${tradition} idiom, of the FUSED craft — like "Perfect Inevitability" for a fusion of deathsense and order-sense, not "Deathsense × Order-Sense".`,
    opts.rating ? `CONTENT CEILING: no more intense than ${opts.rating}. Absolute floors always apply.` : ""
  ].filter(Boolean).join("\n\n");
  const user = [
    `PARENT 1: ${nameOf(a)} — functions [${(a.functions || []).join(", ") || "—"}]${a.tradition ? `, ${a.tradition}` : ""}.`,
    `PARENT 2: ${nameOf(b)} — functions [${(b.functions || []).join(", ") || "—"}]${b.tradition ? `, ${b.tradition}` : ""}.`,
    opts.coActivations ? `Practised together ${opts.coActivations} times — this braiding is EARNED, not incidental.` : "",
    `Author the braid now: a name worthy of the moment, a description that goes BEYOND either parent, the ONE emergent verb that is the new reach, what it still cannot do, and up to ${Math.max(1, opts.maxRank || 1)} tree rank(s).`,
  ].filter(Boolean).join("\n");
  return { system, user };
}

/** Validate a model braid reply into the `authored` shape buildBraidDef consumes. Pure. Drops anything
 *  malformed (buildBraidDef then falls back — a mint NEVER halts). The emergentFunction is gated through the
 *  SAME isLegalEmergent used at mint: a verb outside the 24-verb vocab, or one a parent already had, is
 *  dropped and recorded in `_rejected` so the caller can log the miss (SNG-179's record-the-miss pattern).
 *  `opts`: { parentFunctions, vocab, maxRank }. Returns { name?, description?, notFor?, emergentFunction?,
 *  tree?, _rejected }. */
export function validateBraidAuthored(raw, opts = {}) {
  const out = { _rejected: {} };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  const parentFunctions = opts.parentFunctions || [];
  const vocab = opts.vocab || null;
  const maxRank = Math.max(1, opts.maxRank || 1);
  if (typeof raw.name === "string" && raw.name.trim()) out.name = smartClamp(raw.name.trim(), 60);
  if (typeof raw.description === "string" && raw.description.trim()) out.description = smartClamp(raw.description.trim(), 400);
  if (typeof raw.notFor === "string" && raw.notFor.trim()) out.notFor = smartClamp(raw.notFor.trim(), 240);
  const verb = typeof raw.emergentFunction === "string" ? raw.emergentFunction.trim() : "";
  if (verb) {
    if (isLegalEmergent(verb, parentFunctions, vocab)) out.emergentFunction = verb;
    else out._rejected.emergentFunction = verb;   // hallucinated / already-a-parent → dropped, recorded
  }
  if (Array.isArray(raw.tree)) {
    const tree = raw.tree.filter(n => n && typeof n === "object" && typeof n.name === "string" && n.name.trim()).slice(0, maxRank)
      .map(n => ({
        name: smartClamp(String(n.name).trim(), 60),
        grants: smartClamp(String(n.grants || "").trim(), 200) || undefined,
        cannot: smartClamp(String(n.cannot || "").trim(), 160) || undefined,
      }));
    if (tree.length) out.tree = tree;
  }
  return out;
}
