// inventory.js — items as first-class objects the character can access and USE.
// Storage shape on character.inventory: {id?, name, kind, qty, description?, effects?,
// bonusTags?, consumable?, image?, aliases?}. Legacy saves held plain strings — normalize
// migrates them losslessly (additive-schema law: old saves keep working).
//
// SNG-BATCH-7 Phase 3: RESOLVE incoming items against the stack the SAME way the codex
// resolves entities — by id, catalog-name, custom name, alias, then fuzzy name-match — so
// GM phrasing variants ("a waterskin" / "the waterskin") collapse onto one stack instead
// of forking. Catalog re-link happens on any resolvable name, not just at normalize.

import { shownFacts } from "./claims.js";
import { namesMatch, resolveByName, smartClamp, normName } from "./namematch.js"; // SNG-152 · SNG-660 §2: a gear line is addressed by its TEXT, and text needs normalising
import { grantSummary, madeAtLevelOf } from "./earnedpower.js"; // SNG-251 §2c: the item's mechanical sheet, one line · SNG-659 §2b: ONE reader of `madeAtLevel`

// ⛔ CCODE-168: THE ONE ITEM-KIND VOCABULARY, because there were two copies of a five-entry whitelist and
// content ships SEVEN kinds. Every `focus`, `relic` and `armor` item in the game — 11 of the 37 shipped —
// was counted in the bag and rendered nowhere, and a GM-conferred one was silently flattened to "misc".
// Erik found it the only way it can be found: "I don't see my shadow tablet in my inventory", with the
// header saying 27 and twenty-six tiles on screen.
// ⚠️ ORDER IS DISPLAY ORDER. Anything not listed still renders — see `itemKindsIn` — because a whitelist
// that silently swallows what it does not recognise is what caused this.
export const ITEM_KINDS = ["weapon", "armor", "tool", "focus", "consumable", "quest", "relic", "trinket", "misc"];

/** The kinds actually present in a bag, in display order, with unlisted ones kept rather than dropped.
 *  ⛔ A CENSUS, NOT A WHITELIST: an item whose kind nobody thought of is still the player's item. */
export function itemKindsIn(inventory = []) {
  const present = [...new Set(inventory.map(i => i?.kind).filter(Boolean))];
  return [...ITEM_KINDS.filter(k => present.includes(k)), ...present.filter(k => !ITEM_KINDS.includes(k))];
}

/** The plural heading for a kind — "focuss" and "armors" are not words. */
const KIND_PLURAL = { focus: "focus items", armor: "armour", armour: "armour", misc: "misc", relic: "relics", trinket: "trinkets" };
export function itemKindLabel(kind) { return KIND_PLURAL[kind] || `${kind}s`; }

/** Find the existing stack an incoming item belongs to (id → name/custom/alias → fuzzy). */
export function resolveInventoryItem(character, incoming, catalog = {}) {
  const inv = character.inventory || [];
  const id = typeof incoming === "object" ? (incoming.id || null) : null;
  if (id) { const byId = inv.find(m => m.id === id); if (byId) return byId; }
  const name = typeof incoming === "string" ? incoming : (incoming?.name || "");
  if (!name) return null;
  // exact name / custom name first (cheap, precise)
  const exact = inv.find(m => m.name.toLowerCase() === name.toLowerCase() || (m.customName || "").toLowerCase() === name.toLowerCase());
  if (exact) return exact;
  // then fuzzy against name + customName + aliases (drifted phrasings)
  // ⛔ SNG-547 (Aevi's O4) — AND THE HEAD OF A COMPOUND NAME IS A NAME. A spear the fiction named in a forge ended up carrying
  // `customName: "Memory — The Dual Spear"`, and a player typing the one word the story actually gave it — *Memory* — resolved to
  // NOTHING, because every match here wanted the whole string. ⚠️ The head is the part a person says: a name before its em-dash,
  // colon or comma, and a parenthetical gloss dropped ("Waymarker (father's)" → "Waymarker"). Exact matching over MORE names,
  // which is her ruling — "do not put fuzzy matching in the model… give it the aliases and let it match exactly" — applied to the
  // engine's own resolver as well.
  const heads = (m) => [m.customName, m.name, ...(m.aliases || [])].filter(Boolean).flatMap(s => {
    const t = String(s);
    const out = [t];
    const head = t.split(/\s+[—–-]\s+|[:,]/)[0].trim();
    if (head && head.length >= 3 && head !== t) out.push(head);
    const bare = t.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim();
    if (bare && bare !== t) out.push(bare);
    return out;
  });
  const q = name.toLowerCase();
  const byHead = inv.find(m => heads(m).some(h => h.toLowerCase() === q));
  if (byHead) return byHead;
  return resolveByName(name, inv, {
    getLabel: m => m.name,
    getAliases: m => heads(m)
  });
}

function recordItemAlias(it, name) {
  if (!name || name.toLowerCase() === it.name.toLowerCase()) return;
  it.aliases = it.aliases || [];
  if (!it.aliases.some(a => a.toLowerCase() === name.toLowerCase())) it.aliases = [...it.aliases, String(name).slice(0, 60)].slice(-4);
}

/** Normalize a character's inventory in place: strings → item objects,
 *  known names re-linked to the catalog so they regain effects/bonuses.
 *  CCODE-161: the re-link also consults each catalog item's AUTHORED ALIASES. A world object people say
 *  more than one way ("shadow tablet" / "shadow sheet" / "shadow slate" — Erik's ruling: one object,
 *  three names) was only re-linkable under its canonical name, so a save holding an alternate kept a
 *  bare `{kind:"misc"}` stub with no description, no tags, and no way to know what it was. */
// ⛔ CCODE-843 (Aevi's U56): a thing written into a pack by name alone ("Writing Case", misc, nothing more) was never told it is the Writing Case everybody else carries, so nobody could say what it is for. A bare name
// that IS a catalogue item's is that item; anything somebody has said about it since (a description, a name of its own, a history) leaves it alone.
const onlyAName = it => it && typeof it === "object" && !it.id && it.name && !["description", "customName", "provenance", "effects", "bonusTags", "grants", "evoStageName", "madeAtLevel"].some(k => it[k] && (!Array.isArray(it[k]) || it[k].length));
const asCatalogued = (it, catalog) => { const cat = onlyAName(it) ? Object.values(catalog).find(c => c?.name && c.name.toLowerCase() === String(it.name).toLowerCase()) : null; return cat ? { ...it, ...Object.fromEntries(Object.entries(fromCatalog(cat, it.qty || 1)).filter(([, v]) => v !== undefined)) } : it; };
export function normalizeInventory(character, catalog = {}) {
  const byName = {};
  for (const it of Object.values(catalog)) {
    byName[it.name.toLowerCase()] = it;
    for (const a of it.aliases || []) if (!byName[String(a).toLowerCase()]) byName[String(a).toLowerCase()] = it;
  }
  character.inventory = (character.inventory || []).map(entry => {
    if (typeof entry !== "string") return asCatalogued(entry, catalog);
    const cat = byName[entry.toLowerCase()];
    return cat ? fromCatalog(cat) : { id: null, name: entry, kind: "misc", qty: 1 };
  });
  // merge duplicate stacks of the same name
  const merged = [];
  for (const it of character.inventory) {
    const existing = merged.find(m => m.name.toLowerCase() === it.name.toLowerCase());
    if (existing) existing.qty += it.qty || 1;
    else merged.push({ ...it, qty: it.qty || 1 });
  }
  character.inventory = merged;
  return character;
}

/** CCODE-161: `aliases` rides through. The instance shape has ALWAYS carried aliases and the resolver has
 *  always read them (recordItemAlias writes drifted GM phrasings there) — but this destructure dropped
 *  the AUTHORED ones on the way in, so a content alias was a writer with no reader: you could name three
 *  ways to say a thing and the game would understand exactly one of them. */
export function fromCatalog(catItem, qty = 1) {
  const { id, name, kind, description, effects, bonusTags, consumable, image, aliases, madeAtLevel } = catItem;
  // ⛑ SNG-659 §2b.4 — an AUTHORED relic or legend-gear item carries its own made-at level, and this
  // destructure is the door it comes through. A field the catalogue declares and this line omits is a field
  // the game does not have.
  const made = madeAtLevelOf({ madeAtLevel });
  return { id, name, kind, qty, description, effects, bonusTags, consumable, image,
    ...(made != null ? { madeAtLevel: made } : {}),
    ...(aliases?.length ? { aliases: [...aliases] } : {}) };
}

// CCODE-161: bump when a NEW item gains an `establishedBy` block, so existing saves get one more pass.
// ⚠️ Deliberately its OWN flag rather than a BACKFILL_VERSION bump: runBackfill re-credits XP from the
// activity spine, so raising ITS version to reclaim an item would hand every character in the game a
// second helping of experience. A repair must not ride a wish's version number.
export const ITEM_RECLAIM_VERSION = 1;

/** ⛔ CCODE-161 — AN ITEM THE FICTION CONFERRED THAT THE ENGINE NEVER WROTE DOWN. Silas made a Shadow
 *  Tablet in play, gave its pair to Warden Coll, and carried it for two days of story — and it was never
 *  in his inventory. It lived as prose inside two NPC records, under two different names. So when he
 *  typed "update Warden Coll", the intent parser (which is handed the inventory as the character's
 *  affordances) saw no way to reach a man two regions off, and the turn became a journey.
 *  This gives it back — TRACE-GATED, the same standard grantStoryItem is held to: the item is authored
 *  in content with an `establishedBy.trace`, and a character receives it ONLY if their OWN durable
 *  record shows it. No trace, no grant; that is what keeps a repair from becoming a wish. Idempotent by
 *  its own version flag. Story items only — never effects, never power. Returns what it claimed. */
export function reclaimEstablishedItems(character, catalog = {}) {
  if (!character || (character.itemReclaimVersion || 0) >= ITEM_RECLAIM_VERSION) return [];
  const reg = Object.values(character.npcRegistry || {});
  const record = [
    ...(character.chronicle || []).map(c => typeof c === "string" ? c : (c?.text || c?.summary || "")),
    ...reg.flatMap(n => [...(n.history || []), ...(n.knownFacts || []), n.statusNote || ""]),
    ...shownFacts(character).map(f => f?.text || ""),   // CCODE-764: somebody SAYING it was given is no trace of it
    ...Object.values(character.codex?.topics || {}).flatMap(t => [t?.label, ...(t?.facts || []).map(f => f?.text || f)]),
    ...Object.values(character.placeMemory || {}).flatMap(p => (p?.changes || []).map(c => c?.text || c))
  ].join(" \n ").toLowerCase();
  const claimed = [];
  for (const cat of Object.values(catalog || {})) {
    const traces = cat?.establishedBy?.trace;
    if (!Array.isArray(traces) || !traces.length) continue;
    if (resolveInventoryItem(character, cat, catalog)) continue;          // they already hold it
    const hit = traces.find(t => String(t).length > 3 && record.includes(String(t).toLowerCase()));
    if (!hit) continue;                                                    // no trace — never granted
    // ⚠️ Hand addItem the catalog ID, not an object. The object branch builds a fresh item and only
    // consults the catalog to decide whether to KEEP the id — so `{id, name}` arrives as a "misc" stub
    // with no description, no tags and no aliases, a hollow copy of an item the game already has whole.
    // The string branch goes through fromCatalog and gets the real thing.
    addItem(character, cat.id, catalog);
    claimed.push({ id: cat.id, name: cat.name, trace: hit });
  }
  character.itemReclaimVersion = ITEM_RECLAIM_VERSION;
  return claimed;
}

/** Add an item — from catalog id, plain name, or a GM-proposed object (clamped).
 *
 *  `opts.distinct` SKIPS the fuzzy stack-resolver. The resolver exists so drifted GM phrasings ("a
 *  waterskin" / "the waterskin") collapse onto one stack — right for a mention, catastrophic for a
 *  deliberate SPLIT. SNG-251 §2d found this the hard way: `namesMatch("Memory's Shadow-Twin", "Memory")`
 *  is TRUE, so deriving the shadow-twin merged it INTO its own parent — one stack of qty 2, wearing the
 *  child's custom name. The player would have lost the spear the whole ticket is about. A caller that
 *  KNOWS it is minting a new thing says so, and the resolver is not consulted. */
/** ⛔ R22 — WHAT AN OBJECT MAY GRANT. Deliberately narrow: a craft, or a people. A tome, a precursor
 *  artifact, a quest item and a miracle grant are the SAME MECHANISM wearing different prose, so the
 *  field is keyed on what is granted rather than on the word `tome`. */
export function normalizeGrants(g) {
  if (!g || typeof g !== "object") return undefined;
  const craft = typeof g.craft === "string" ? g.craft.slice(0, 80) : null;
  const people = typeof g.people === "string" ? g.people.slice(0, 80) : null;
  if (!craft && !people) return undefined;
  return { ...(craft ? { craft } : {}), ...(people ? { people } : {}) };
}

/** ⛔ R22 — THE WRITER `character.tomes` NEVER HAD. The field had a reader in `acquirable` and nothing
 *  anywhere wrote it, so "a willing teacher of this people, OR THEIR TOME" was teacher-only in practice.
 *
 *  ⚠️ ACCESS, NOT ACQUISITION. Holding the object opens the door; the character still pays the skill
 *  points, still meets the level, still has the breadth. R22: "the object removes the ACCESS barrier,
 *  never the COST." Idempotent — carrying two copies of a tome grants nothing twice. Returns what it
 *  opened, so the caller can say so out loud rather than the player noticing later. */
export function applyObjectGrants(character, item) {
  const g = item?.grants;
  if (!g || !character) return { craft: null, people: null };
  const out = { craft: null, people: null };
  if (g.craft) {
    character.grantedAccess = character.grantedAccess || [];
    if (!character.grantedAccess.includes(g.craft)) { character.grantedAccess.push(g.craft); out.craft = g.craft; }
  }
  if (g.people) {
    character.tomes = character.tomes || [];
    if (!character.tomes.includes(g.people)) { character.tomes.push(g.people); out.people = g.people; }
  }
  return out;
}

export function addItem(character, incoming, catalog = {}, opts = {}) {
  let item;
  if (typeof incoming === "string") {
    const cat = catalog[incoming] || Object.values(catalog).find(c => c.name.toLowerCase() === incoming.toLowerCase());
    item = cat ? fromCatalog(cat) : { id: null, name: incoming.slice(0, 60), kind: "misc", qty: 1 };
  } else {
    item = {
      id: catalog[incoming.id] ? incoming.id : null,
      name: String(incoming.name || "curious object").slice(0, 60),
      kind: ITEM_KINDS.includes(incoming.kind) ? incoming.kind : "misc",   // CCODE-168: the shared vocabulary, so a GM-conferred focus/relic/armour is not flattened
      qty: Math.max(1, Math.min(10, incoming.qty | 0 || 1)),
      description: incoming.description ? smartClamp(String(incoming.description), 400) : undefined, // SNG-152
      effects: clampEffects(incoming.effects),
      bonusTags: Array.isArray(incoming.bonusTags) ? incoming.bonusTags.slice(0, 4).map(String) : undefined,
      consumable: !!incoming.consumable,
      // ⛔ R22 (ERIK 2026-09-01) — ONE MECHANISM. "Tomes are just a flavor way of describing an object
      // that grants a skill when you have the skill points to use for it. We can dress them up as
      // precursor artifacts — quest items — miracle grants… So one mechanism."
      // ⚠️ THE OBJECT REMOVES THE ACCESS BARRIER, NEVER THE COST. `addItem` builds from a whitelist, so
      // an ungated field would be silently dropped — which is how a grant becomes an item that promises
      // a craft and confers nothing.
      grants: normalizeGrants(incoming.grants),
      // ⛔ CCODE-388: GOODS KEEP WHAT KIND OF GOODS THEY ARE, and a worth band — `priceOf` reads both, so a load bought at one Reach can be
      // sold at another's price. Validated: an id-shaped goods kind, and only a band a trader can price.
      goods: /^[a-z][a-z0-9_]{1,39}$/.test(String(incoming.goods || "")) ? String(incoming.goods) : undefined,
      worth: ["trivial", "useful", "valuable", "precious"].includes(incoming.worth) ? incoming.worth : undefined,
      // ⛔ SNG-659 §2b.1 — THE LEVEL IT WAS MADE AT. `addItem` builds from a whitelist, so an ungated field is
      // dropped in silence (the note above says so of grants, and it is true of every field): without this
      // line an authored relic's level would never survive the trip into a pack. An item with none reads the
      // bearer's level, which is today's behaviour for every item in every existing save.
      // ⛔ SNG-660 §2b.4 — AND A CAP, WHERE THE CALLER KNOWS ONE. A relic found in a road-side ruin cannot
      // have been made at level 95; the place's danger rung is the ceiling. A caller that states no cap gets
      // today's behaviour, and a relic that came from a PERSON is not capped here at all — their own level is
      // the honest number and it arrived with a name attached.
      madeAtLevel: (() => { const m = madeAtLevelOf(incoming); if (m == null) return undefined;
        const cap = Number(opts?.maxMadeAt); return Number.isFinite(cap) && cap > 0 ? Math.min(m, Math.round(cap)) : m; })(),
      image: incoming.image
    };
  }
  item = asCatalogued(item, catalog);
  // SNG-BATCH-7 Phase 3: resolve to an existing stack (fuzzy), not just exact-name
  const existing = opts.distinct ? null : resolveInventoryItem(character, item, catalog);
  if (existing) {
    existing.qty += item.qty;
    recordItemAlias(existing, item.name); // remember the drifted phrasing
    if (!existing.id && item.id) Object.assign(existing, fromCatalog(catalog[item.id] || item, existing.qty)); // late catalog re-link
    if (item.grants && !existing.grants) existing.grants = item.grants;   // R22: a merged stack keeps the grant
    applyObjectGrants(character, existing);
    return existing;
  }
  if (character.inventory.length < 30) character.inventory.push(item);
  // ⛔ R22 — THE OBJECT OPENS THE DOOR THE MOMENT IT IS HELD. Applied on BOTH exits of addItem: an item
  // that merges into an existing stack still carries its grant, and wiring only this path would mean a
  // second copy of a tome silently granted nothing. `applyObjectGrants` is idempotent, so both are safe.
  applyObjectGrants(character, item);
  return item;
}

/** SNG-BATCH-7 Phase 3 reconcile: collapse duplicate stacks a pre-resolver save forked
 *  (fuzzy name/custom/alias match), summing quantities + catalog-relinking. Idempotent.
 *  Returns [{into, absorbed, qty}]. */
/** ⛔ SNG-660 §2 (ERIK: "2. Yes.") — A LEGEND'S GEAR, BECOMING THE THING SOMEBODY FINDS.
 *
 *  Legends carry `gear` as PROSE — "a crown he did not take", "a sword given to him by someone who regretted
 *  it". There is no item until one enters the world, and CCODE-520 left the matching gap open in its own
 *  ledger row: *a GM-found relic cannot yet state its made-at level*.
 *
 *  ⛑ AEVI'S ANSWER IS BETTER THAN STATING ONE: the level comes from the PERSON whose gear it was, so nobody
 *  has to judge it. `madeAtLevel` is their derived level; `provenance` names them.
 *
 *  ⚠️ MEASURED: 58 of 70 legends carry gear, 210 lines in all — a real population, and rare by construction
 *  because each line enters the world ONCE. That is why the line is REMOVED from their `gear` as it leaves:
 *  §2b.2, "so the same crown can't be handed over twice".
 *
 *  ⛔ AND IT IS BORN EMPTY (§2b.3). "A found crown is a vessel for power, not a finished weapon." Its grants
 *  start at nothing and fill through the evolution beat, up to the ceiling its made-at level allows — which is
 *  exactly what SNG-659 §2 built the ceiling for.
 *
 *  ⛔ THE LINE IS ADDRESSED BY ITS TEXT, NOT BY A POSITION. Driving this caught it immediately: taking
 *  `gear[0]` moves what was at 1 down to 0, so an op carrying `gearIndex: 1` — composed from a prompt built
 *  before the removal — takes the WRONG LINE, and takes it successfully. ⚠️ A positional reference into a list
 *  the door itself shortens is a reference to whatever happens to be there. An index is still accepted for a
 *  caller holding the list, but text wins and text that matches nothing is refused.
 *
 *  `levelOf` is handed in so this stays pure: the caller owns the sheet and the catalogue.
 *  Returns `{ ok: true, item, from }` or `{ ok: false, why }`. */
export function gearIntoWorld(character, person, which, { levelOf = null, catalog = {}, day = null } = {}) {
  if (!character || !person) return { ok: false, why: "nobody to take it from" };
  const pid = String(person.id || person.name || "");
  // ⛔ AND THE TAKING SURVIVES A RELOAD. `person.gear = [...]` persists for a REGISTRY npc, whose record lives in
  // the save — and NOT for an authored one, whose roster record is content reloaded fresh every session. So the
  // item was in the save and the taking was not, and the same crown could be handed over again tomorrow.
  // ⛑ The ledger is on the CHARACTER, which is the thing that gets written down.
  const took = (character.gearTaken && typeof character.gearTaken === "object") ? character.gearTaken : null;
  const already = (pid && took && Array.isArray(took[pid])) ? took[pid].map(x => normName(String(x))) : [];
  const gear = Array.isArray(person.gear) ? person.gear : [];
  if (!gear.length) return { ok: false, why: `${person.name || person.id} carries nothing that could pass on` };
  let i = -1;
  if (typeof which === "string" && which.trim()) {
    const want = normName(which);
    i = gear.findIndex(g => normName(String(g)) === want);
    if (i < 0) i = gear.findIndex(g => normName(String(g)).startsWith(want) || want.startsWith(normName(String(g))));
    if (i < 0) return { ok: false, why: `${person.name || person.id} has nothing answering to "${String(which).slice(0, 60)}"` };
  } else if (Number.isInteger(Number(which))) {
    i = Number(which);
    if (i < 0 || i >= gear.length) return { ok: false, why: `${person.name || person.id} has no such thing` };
  } else {
    return { ok: false, why: "name which of their things it is" };
  }
  const line = String(gear[i] || "").trim();
  if (!line) return { ok: false, why: "that line of their gear is blank" };
  if (already.includes(normName(line))) return { ok: false, why: `${person.name || person.id} already gave that up \u2014 look in your own pack for it` };
  // ⛑ THE PROSE IS THE ITEM (§2b.3): the gear line is its name and its description seed. A line often carries
  // its own clause — "a rewriting stylus that edits what it touches — a dagger's reach" — so the NAME is the
  // head of it and the whole line is the description.
  const head = line.split(/\s+[—-]\s+|,\s+/)[0].trim() || line;
  const lvl = levelOf ? Math.max(1, Math.round(Number(levelOf(person)) || 1)) : null;
  const who = person.name || person.id;
  const item = addItem(character, {
    name: head.slice(0, 60),
    kind: ITEM_KINDS.includes(person.gearKind) ? person.gearKind : "misc",
    description: line,
    // ⛔ THE WHOLE POINT: the ceiling reads the level of whoever MADE or CARRIED it, not the hand holding it.
    ...(lvl ? { madeAtLevel: Math.min(100, lvl) } : {}),
  }, catalog, { distinct: true });
  if (!item) return { ok: false, why: "it would not fit in your pack" };
  item.provenance = smartClamp(`${who}'s. ${line}`, 160);
  if (person.tradition) item.tradition = String(person.tradition);
  item.fromPerson = String(person.id || "");
  // ⚠️ ONCE, AND ONLY ONCE. The line leaves their gear as the item enters the world, so the same crown
  // cannot be handed over twice — and a person who has given everything away has an empty `gear`, honestly.
  person.gear = [...gear.slice(0, i), ...gear.slice(i + 1)];
  if (pid) {
    if (!character.gearTaken || typeof character.gearTaken !== "object") character.gearTaken = {};
    character.gearTaken[pid] = [...(Array.isArray(character.gearTaken[pid]) ? character.gearTaken[pid] : []), line];
  }
  return { ok: true, item, from: { id: person.id || null, name: who, line, madeAtLevel: lvl, day } };
}

export function dedupeInventory(character, catalog = {}) {
  const inv = character.inventory || [];
  const merged = [];
  let changed = true;
  while (changed) {
    changed = false;
    outer:
    for (let i = 0; i < inv.length; i++) {
      for (let j = i + 1; j < inv.length; j++) {
        const a = inv[i], b = inv[j];
        const match = (a.id && a.id === b.id) || namesMatch(a.name, b.name) ||
          (a.aliases || []).some(x => namesMatch(x, b.name)) || (b.aliases || []).some(x => namesMatch(x, a.name));
        if (!match) continue;
        // primary: cataloged beats uncataloged, then larger stack
        const [p, s] = ((a.id ? 1 : 0) * 100 + a.qty) >= ((b.id ? 1 : 0) * 100 + b.qty) ? [a, b] : [b, a];
        p.qty += s.qty;
        recordItemAlias(p, s.name);
        if (s.customName && !p.customName) p.customName = s.customName;
        if (!p.id && s.id) Object.assign(p, fromCatalog(catalog[s.id] || s, p.qty));
        inv.splice(inv.indexOf(s), 1);
        merged.push({ into: p.name, absorbed: s.name, qty: p.qty });
        changed = true;
        break outer;
      }
    }
  }
  return merged;
}

/** Player names an item (agency, no GM involvement). Original name kept as subtitle. */
export function nameItem(character, originalName, customName) {
  const it = findItem(character, originalName);
  if (!it) return false;
  it.customName = String(customName).slice(0, 40).trim() || undefined;
  return true;
}

/** ⛔ SNG-547: `findItem` is what every GM item op resolves through, and it wanted the WHOLE name — so an op naming the spear
 *  *Memory* could not find the spear called "Memory — The Dual Spear". It shares one resolver with the player's own typing now;
 *  there is no reason those two should ever disagree about what a thing is called. */
export function findItem(character, name) {
  if (!name) return null;
  return resolveInventoryItem(character, { name: String(name) });
}

export function displayName(item) {
  return item.customName ? `${item.customName}` : item.name;
}

// SNG-114: a non-consumable's "Use in scene" deserves a real verb, not the canned "I use my X here".
// An item may declare authored `uses: [{label, prompt}]`; otherwise these kind-defaults give common items
// meaningful options with no hand-authoring. `{item}` is substituted with the display name.
const ITEM_USE_DEFAULTS = {
  weapon: [{ label: "Ready it", prompt: "I ready my {item} and make my intent plain" }, { label: "Strike with it", prompt: "I strike with my {item}" }],
  tool: [{ label: "Put it to work", prompt: "I put my {item} to work on what is in front of me" }, { label: "Show it to someone", prompt: "I show them my {item} and what it is for" }],
  quest: [{ label: "Present it", prompt: "I present my {item}" }, { label: "Examine it closely", prompt: "I examine my {item} closely for anything I missed" }],
  tome: [{ label: "Read from it", prompt: "I read from my {item}" }, { label: "Show a passage", prompt: "I show them a passage from my {item}" }],
  misc: [{ label: "Put it to use", prompt: "I find a use for my {item} here" }]
};

// SNG-121: PINNED items are the sidebar quick-access set; everything else lives in the full Inventory view.
function defaultPinnedKind(it) { return it.kind === "weapon" || it.consumable === true || it.kind === "consumable" || (Array.isArray(it.uses) && it.uses.length > 0); }

/** Fill a never-pinned character's initial pinned set by kind (weapon + consumables + anything with authored
 *  uses), ONCE. After the player pins/unpins anything (`_pinsInitialized`), defaults never touch it again. */
export function ensurePins(character) {
  if (!character || character._pinsInitialized) return character;
  const inv = character.inventory || [];
  if (!inv.some(i => i.pinned)) for (const it of inv) if (defaultPinnedKind(it)) it.pinned = true;
  character._pinsInitialized = true;
  return character;
}

/** Toggle an item's sidebar pin (and mark the character as having made an explicit choice). Returns the new state. */
export function togglePin(character, name) {
  const it = (character?.inventory || []).find(i => i.name === name || i.customName === name);
  if (!it) return null;
  it.pinned = !it.pinned;
  character._pinsInitialized = true;
  return it.pinned;
}

export function pinnedItems(character) { return (character?.inventory || []).filter(i => i.pinned); }

/** SNG-114: the meaningful "use in scene" options for an item — authored `item.uses[]` wins; else the
 *  kind-defaults above (Q3). Pure; `{item}` → the display name. Empty array only for a kind with no default. */
export function itemUses(item = {}, displayNm = null) {
  const nm = displayNm || item.customName || item.name || "item";
  const sub = s => String(s || "").replace(/\{item\}/g, nm);
  if (Array.isArray(item.uses) && item.uses.length) return item.uses.slice(0, 5).map(u => ({ label: String(u.label || "").slice(0, 40), prompt: sub(u.prompt || u.label).slice(0, 160) }));
  return (ITEM_USE_DEFAULTS[item.kind] || ITEM_USE_DEFAULTS.misc).map(d => ({ label: d.label, prompt: sub(d.prompt) }));
}

export function removeItem(character, name, qty = 1) {
  const idx = character.inventory.findIndex(m => m.name.toLowerCase() === String(name).toLowerCase() || (m.customName || "").toLowerCase() === String(name).toLowerCase());
  if (idx === -1) return false;
  character.inventory[idx].qty -= qty;
  if (character.inventory[idx].qty <= 0) character.inventory.splice(idx, 1);
  return true;
}

/** SNG-137: EVOLVE an owned item's story as the fiction earns it — description / a truer name / provenance /
 *  tags / a new use grow past the shop-fresh line (Memory the spear that drinks a death). Bounded to OWNED
 *  items (never creates one); it DEEPENS the item, it does NOT inflate power (qty untouched, effects stay
 *  clamped). Returns [{name, changed:[fields]}]. */
export function applyItemUpdates(character, ops = [], opts = {}) {
  const applied = [];
  for (const op of (ops || []).slice(0, 6)) {
    const it = findItem(character, op?.name || op?.customName || "");
    if (!it) continue; // an unowned item is never created through an update — only add creates
    const changed = [];
    const before = { description: it.description || "", evoStage: it.evoStage || 0 };
    if (op.description != null) { it.description = smartClamp(String(op.description), 400); changed.push("description"); } // SNG-152
    if (op.customName != null && String(op.customName).trim()) { it.customName = String(op.customName).slice(0, 60); changed.push("name"); }
    // ⛔ SNG-547 (Aevi's O3): "When the fiction names an object, the object's record takes the name — or takes it AS AN ALIAS,
    // which is safer and loses nothing." A poetic or uncertain name should not overwrite what a thing is called, and the alias is
    // read by `resolveInventoryItem` and now by the intent parser — so a player can call a thing what they call it.
    // ⚠️ ADDED, NEVER REPLACED, and capped the way `resolveInventoryItem` already caps its own alias list.
    if (Array.isArray(op.aliases) && op.aliases.length) {
      const add = op.aliases.map(a => String(a || "").trim().slice(0, 60)).filter(Boolean);
      const have = new Set([it.name, it.customName, ...(it.aliases || [])].filter(Boolean).map(s => s.toLowerCase()));
      const fresh = add.filter(a => !have.has(a.toLowerCase()));
      if (fresh.length) { it.aliases = [...(it.aliases || []), ...fresh].slice(-6); changed.push("aliases"); }
    }
    if (op.provenance != null) { it.provenance = smartClamp(String(op.provenance), 160); changed.push("provenance"); } // SNG-152
    if (Array.isArray(op.bonusTags)) { it.bonusTags = op.bonusTags.map(t => String(t).slice(0, 24)).slice(0, 4); changed.push("tags"); }
    if (op.addUse && op.addUse.label) { it.uses = [...(it.uses || []), { label: String(op.addUse.label).slice(0, 40), prompt: String(op.addUse.prompt || op.addUse.label).slice(0, 160) }].slice(-5); changed.push("use"); }
    if (op.effects) { const fx = clampEffects(op.effects); if (fx) { it.effects = fx; changed.push("effects"); } } // still clamped — evolution, not inflation

    // SNG-251 §2c: EARNED POWER, recorded explicitly. This is the line gm.js:88 used to forbid outright
    // ("it does NOT grant new power") — the ban that left Erik's bound rune-threads with nowhere to live.
    // The rule is now "no UNEARNED power": a grant lands only when the caller supplies the earned-power
    // context (ceiling + a fiction cite), so the GM's path and the player's own evolve action are held to
    // the same bar, and the ceiling is Erik's §4 function of level + craft rank rather than a flat cap.
    if (op.grants && opts.ceiling && typeof opts.foldGrants === "function") {
      // ⛔ SNG-659 §2b.2 — THE CEILING IS PER ITEM NOW, and this function is handed a LIST of ops about
      // DIFFERENT items. A single ceiling VALUE would measure a master's artifact against whatever item the
      // caller happened to build it for, so `ceiling` may be a function of the item. A plain value still
      // works, which is what a caller with one item in hand passes.
      const fold = opts.foldGrants(it.grants || [], op.grants, typeof opts.ceiling === "function" ? opts.ceiling(it) : opts.ceiling);
      if (fold.added.length || fold.replaced.length) {
        it.grants = fold.grants;
        changed.push("grants");
        if (fold.refused.length) applied.refused = [...(applied.refused || []), ...fold.refused.map(g => ({ item: it.customName || it.name, grant: g.name }))];
      }
    }
    // The evolution STAGE — the item's own count of how far the story has carried it (SNG-215 evoStage is
    // read by equipmentBonus, so this is a real mechanical step, not a label).
    if (op.evoStageName != null && String(op.evoStageName).trim()) { it.evoStageName = String(op.evoStageName).slice(0, 60); changed.push("stage"); } // prose-cap-ok: a stage NAME, not prose
    if (op.evolved || changed.includes("grants") || op.evoStageName != null) it.evoStage = Math.max(1, (it.evoStage || 1) + (op.evolved || changed.includes("grants") ? 1 : 0));

    // SNG-251 §2b: IMAGE INVALIDATION. applyItemUpdates has always rewritten `description`, and nothing
    // ever told the image it was stale — so a spear that grew runes kept showing its runeless picture,
    // which is half of what Erik reported. Bust the cache key ONLY on a real evolution (per OQ2's lean:
    // a grant, a stage, or a materially rewritten description), never on a tiny tweak, so an ordinary
    // provenance edit does not spend a generation. The OLD image is not deleted — it stays in the gallery
    // as history; this only moves the CURRENT view forward.
    const materially = changed.includes("grants") || changed.includes("stage")
      // NOT a cap — neither slice is stored; it compares the opening of the old and new description to tell a
      // real rewrite from a touch-up, so a comma edit never spends an image generation.
      || (changed.includes("description") && String(it.description).slice(0, 120) !== before.description.slice(0, 120)); // prose-cap-ok: a comparison prefix, not a stored cap
    if (materially) {
      it.imageStamp = (Number(it.imageStamp) || 0) + 1;   // the cache-key bust
      it.imagePrompt = op.imagePrompt ? smartClamp(String(op.imagePrompt), 300) : (it.description || it.imagePrompt);
      it.imageDirty = true;
      changed.push("image");
    }
    if (changed.length) applied.push({ name: it.customName || it.name, changed });
  }
  return applied;
}

/** SNG-251 §2d: DERIVE a linked child item — the split that Memory's shadow-twin is.
 *
 *  Erik: "now to show the shadow twin as its own item I can call — the GM fails to do so." There was no
 *  path at all: `itemUpdates` evolves ONE item and `addItem` creates an unlinked one, so a split could only
 *  ever be prose. This makes it two real items that know about each other.
 *
 *  DERIVED IS NOT LESSER (Erik corrected Aevi's first spec on exactly this). The child gets its OWN grants
 *  under the SAME economy as the parent — complementary, often stronger in its own domain. Nothing here
 *  scales a child down, and that absence is deliberate: the "echo at reduced strength" default is the thing
 *  the guard bans. Returns { item, parent } or null. */
export function deriveItem(character, op = {}, opts = {}) {
  const parent = findItem(character, op?.parent || op?.from || "");
  if (!parent || !op?.name) return null;
  if (opts.canDerive && !opts.canDerive(parent).ok) return null;
  const child = addItem(character, {
    name: String(op.name).slice(0, 60), // prose-cap-ok: an item name
    kind: op.kind || parent.kind || "misc",
    description: op.description ? smartClamp(String(op.description), 400) : parent.description,
    bonusTags: Array.isArray(op.bonusTags) ? op.bonusTags : undefined,
    consumable: false,
    qty: 1
    // `distinct` is load-bearing: a split's child is NAMED for its parent ("Memory's Shadow-Twin"), and the
    // fuzzy resolver reads that as the same item. Without this the derive merges the child into the parent.
  }, opts.catalog || {}, { distinct: true });
  if (!child || child === parent) return null;
  if (op.customName) child.customName = String(op.customName).slice(0, 60); // prose-cap-ok: a name
  child.derivedFrom = parent.customName || parent.name;
  child.provenance = smartClamp(String(op.provenance || `Split from ${parent.customName || parent.name}.`), 160);
  if (op.imagePrompt) child.imagePrompt = smartClamp(String(op.imagePrompt), 300);
  child.imageStamp = 1; child.imageDirty = true;         // §2b: a new item is a new picture, always
  child.evoStage = 1;
  // ⛑ SNG-659 §2b.1 — A SPLIT IS WORK, so the child carries the level it was made at. ⛔ And DERIVED IS NOT
  // LESSER (Erik corrected Aevi's first spec on exactly this): a shard struck from a relic made at 90 does not
  // become a trinket because the hand that struck it is level 31, so the child takes the HIGHER of the two.
  {
    const made = Math.max(madeAtLevelOf(parent) || 0, Math.max(1, Number(character?.level) || 1));
    if (made > 1) child.madeAtLevel = Math.min(100, made);
  }
  if (op.grants && opts.ceiling && typeof opts.foldGrants === "function") {
    // its OWN sheet, measured against its OWN made-at level — never scaled down
    const fold = opts.foldGrants([], op.grants, typeof opts.ceiling === "function" ? opts.ceiling(child) : opts.ceiling);
    if (fold.grants.length) child.grants = fold.grants;
  }
  parent.derived = [...(parent.derived || []), child.customName || child.name].slice(0, 4);
  return { item: child, parent };
}

function clampEffects(fx) {
  if (!fx || typeof fx !== "object") return undefined;
  const out = {};
  if (fx.health) out.health = Math.max(-10, Math.min(15, fx.health | 0));
  if (fx.energy) out.energy = Math.max(-10, Math.min(25, fx.energy | 0));
  return Object.keys(out).length ? out : undefined;
}

/** Consume a consumable: apply its effects, decrement stack. Returns applied deltas or null. */
/** ⛔ CCODE-973 (Aevi's P166, F393): FOOD EATEN IN THE STORY LEAVES THE PACK. Maren shared out her Salt Fish and Bread and ate; it was told as eaten, and the
 *  item, and its +15 energy, stayed in the pack. The consumables the act says THEY eat, drink or share out ("I eat…", "we share out…", "Eat the…"), by name,
 *  when the telling has somebody eating or drinking and the storyteller took none of it away (`removed`). Not "she drinks" (a draught given is the giver's
 *  own business: Last Gift), not a question, not "later" or "if". At most two. → the items. Pure. */
const EATS = "(?:eat|eats|ate|drink|drinks|drank|share|shares|shared|split|splits|hand round|hands round|pass round|passes round|finish|finishes|finished|devour|devours|devoured|swallow|swallows|swallowed|gulp|gulps|gulped|quaff|quaffs|quaffed|sip|sips|sipped|chew|chews|chewed|tuck into|tucks into|dig into|break out|breaks out|open|opens)";
const I_EAT = new RegExp(`(?:^|\\b(?:i|we|and|then|us|let s|lets)\\s+)(?:\\w+ly\\s+)?${EATS}\\b`);
const TOLD_EATEN = /\b(?:eat|eats|ate|eaten|eating|drink|drinks|drank|drunk|drinking|share|shares|shared|sharing|split|chew|chews|chewed|swallow|swallows|swallowed|bite|bites|mouthful|mouthfuls|meal|crumbs|gone|finished|tastes?)\b/;
const NOT_EATING = /\b(?:don t|do not|didn t|did not|won t|will not|refuse|refuses|later|tomorrow|for the road|if|would|could|should|might|save|saves|keep|keeps|offer|offers|ask|asks)\b/;
const flat = (s) => String(s || "").toLowerCase().replace(/[’']/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
const FOOD_STOP = new Set(["the", "and", "of", "a", "an", "with", "for", "some", "small", "large", "day", "days", "s", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "twelve", "fourteen", "twenty", "week", "weeks", "fortnight", "month"]);
export function eatenInStory({ act = "", narration = "", inventory = [], removed = [] } = {}) {
  if (/\?\s*["'”’]?\s*$/.test(String(act || "").trim())) return [];
  const told = String(narration || "").split(/(?<=[.!?…])\s+/).map(flat).some(s => TOLD_EATEN.test(` ${s} `) && !/\b(?:don t|do not|didn t|did not|won t|will not|refuse|refuses)\b/.test(s));
  if (!told) return [];
  const gone = new Set((removed || []).map(r => flat(typeof r === "string" ? r : r?.name)).filter(Boolean));
  const said = String(act || "").split(/(?<=[.!?;…])\s+|\n+/).map(flat).filter(s => I_EAT.test(s) && !NOT_EATING.test(s));
  if (!said.length) return [];
  const named = (it, s) => {
    const name = flat(it.customName || it.name), words = name.split(" ").filter(w => w.length > 2 && !FOOD_STOP.has(w) && !/^\d+$/.test(w));
    if (!name || ` ${s} `.includes(` ${name} `)) return !!name;
    const head = words.at(-1), have = words.filter(w => ` ${s} `.includes(` ${w} `) || ` ${s} `.includes(` ${w}s `));
    return !!head && have.includes(head) && have.length >= Math.min(2, words.length);
  };
  return (inventory || []).filter(it => it?.consumable && !gone.has(flat(it.name)) && !gone.has(flat(it.customName)) && said.some(s => named(it, s))).slice(0, 2);
}
export function consumeItem(character, name) {
  const item = findItem(character, name);
  if (!item || !item.consumable) return null;
  const fx = item.effects || {};
  if (fx.health) character.health = Math.max(0, Math.min(character.maxHealth, character.health + fx.health));
  if (fx.energy) character.energy = Math.max(0, Math.min(character.maxEnergy, character.energy + fx.energy));
  removeItem(character, name, 1);
  return fx;
}

/** Equipment bonus for an action: the BEST-matching item's bonus, not a sum over every
 *  broadly-tagged item in the bag (SNG-044 — the right tool helps; a bag of tools does not help
 *  more). Only the top `equipmentBonusTopN` contributors (default 1) count; the total cap stays
 *  a backstop. `helpers` names which item(s) actually aided, so the roll receipt can say so.
 *  Data-driven from rules.baseChance. */
/** SNG-339 — TRAINING, THE OTHER HALF OF THE SAME QUESTION.
 *
 *  Aevi found that `character.skills` is read by resolve.js and WRITTEN BY NOTHING. It is worse than that:
 *  `action.skillId` has no writer either, and no vocabulary exists for it — so the term is not dormant, it is
 *  STRUCTURALLY UNREACHABLE. Up to 10 points per rank that no character could ever hold.
 *
 *  ⛔ IT KEYS ON THE ACTION TAGS THE GAME ALREADY HAS. `equipmentBonus` matches `item.bonusTags` against the
 *  action's tags, and 53 of those tags are already authored across the item catalogue. Training answers the
 *  same question the tool does — "does what you bring help with THIS?" — so it reads the same vocabulary
 *  rather than inventing a ninth one nobody would keep in sync.
 *
 *  ⚠️ BEST SKILL ONLY, not the sum. Being trained in three things that all touch this action is not three
 *  times as good at it, and a summing version would make a broad character strictly better than a deep one at
 *  everything — which is the opposite of what a skill is for. Mirrors equipmentBonus's topN for the same reason.
 *
 *  Pure. Returns { bonus, trained } so the receipt can name what helped. */
/** SNG-339 §1/§3 — WHERE TRAINING COMES FROM, AND HOW IT GROWS.
 *
 *  ⛔ THE SHAPE AEVI ASKED FOR ("I will write the tables once CCode says what shape the granting code
 *  wants"). Content authors a flat map of ACTION TAG -> RANK against a background or tradition id:
 *
 *      rules.startingSkills = {
 *        byBackground: { orphan:  { stealth: 1, quiet: 1 }, ... },
 *        byTradition:  { umbral:  { stealth: 1 }, ... }
 *      }
 *
 *  The tags are the SAME 53 already authored across `item.bonusTags`, so a background's training and a
 *  trade's tools speak one vocabulary and an author can see at a glance that an orphan who is good at
 *  moving unseen and a cloak that helps you move unseen agree.
 *
 *  ⚠️ RANKS ADD ACROSS SOURCES BUT THE GRANT IS CAPPED. Erik's goal is that a competent character
 *  usually succeeds at a routine task, NOT that creation hands out a ceiling — a background and a tradition
 *  that both teach stealth make you notably good at it, not unbeatable at it.
 *
 *  ⛔ AND IT INVENTS NOTHING. An unlisted background grants nothing rather than a guess; Aevi's note that
 *  the orphan's ONLY two aptitudes are penalties is a content bug she is fixing, and the engine must not
 *  paper over it with an invented consolation. Pure: returns the map, writes nothing.
 */
export function startingSkills({ backgroundId = null, traditionId = null } = {}, rules = {}) {
  const cfg = rules?.startingSkills || {};
  const capRank = Number.isFinite(cfg.grantCap) ? cfg.grantCap : 2;
  const out = {};
  const merge = (table) => {
    for (const [tag, rank] of Object.entries(table || {})) {
      if (tag.startsWith("_")) continue;
      const r = Number(rank);
      if (!Number.isFinite(r) || r <= 0) continue;
      out[tag] = Math.min(capRank, (out[tag] || 0) + r);
    }
  };
  if (backgroundId) merge(cfg.byBackground?.[backgroundId]);
  if (traditionId) merge(cfg.byTradition?.[traditionId]);
  return out;
}

/** SNG-339 §3 — TRAINING GROWS BY DOING, or it is a creation-only stat that decays in relevance.
 *  Aevi: "level 29 with zero skills is the current end state."
 *
 *  ⚠️ IT COUNTS USES, NOT SUCCESSES. Rewarding only success means the character who is already good at a
 *  thing gets better at it and the one who is struggling never improves — which is precisely backwards for
 *  the problem this ticket exists to solve. Failing at something hard IS practice.
 *
 *  Mutates `character.skills` and returns the tag that ranked up, or null. */
export function practiceSkill(character, actionTags = [], rules = {}) {
  const cfg = rules?.startingSkills || {};
  const per = Number.isFinite(cfg.usesPerRank) ? cfg.usesPerRank : 25;
  const maxRank = Number.isFinite(cfg.maxRank) ? cfg.maxRank : 2;
  if (!character || !actionTags?.length) return null;
  character.skills = character.skills || {};
  character.skillUses = character.skillUses || {};
  let ranked = null;
  for (const tag of actionTags) {
    if (typeof tag !== "string" || !tag) continue;
    const uses = (character.skillUses[tag] = (Number(character.skillUses[tag]) || 0) + 1);
    const earned = Math.min(maxRank, Math.floor(uses / per));
    if (earned > (Number(character.skills[tag]) || 0)) { character.skills[tag] = earned; ranked = tag; }
  }
  return ranked;
}

export function skillBonus(character, actionTags = [], rules = {}) {
  const per = rules?.baseChance?.skillBonus ?? 10;
  const cap = rules?.baseChance?.skillBonusCap ?? 20;
  const skills = character?.skills || {};
  const hits = [];
  for (const t of actionTags || []) {
    const rank = Number(skills[t]) || 0;
    if (rank > 0) hits.push({ tag: t, rank, b: rank * per });
  }
  if (!hits.length) return { bonus: 0, trained: [] };
  hits.sort((a, z) => z.b - a.b);
  const best = hits[0];
  return { bonus: Math.min(cap, best.b), trained: [`${best.tag} ${best.rank}`] };
}

/** ⛔ CCODE-748: the action's tags that can earn a TOOL's help on this kind of roll — the lists are the rules file's (`baseChance.aid`). */
export function aidTags(actionTags = [], rules, attribute = null, where = null) {
  const a = rules?.baseChance?.aid; if (!a) return actionTags;
  const road = !attribute || (a.roadOn || []).includes(attribute);
  // ⛔ F37 (Erik, 2026-12-15: "long or thirsty legs only") — gear for the road helps on a long leg, not on a walk down a causeway or a ferry's
  // crossing: a `longOnly` tag counts only where `where.days` is `longDays` or more (a journey leg's plan says it). "weather" and "survival"
  // stay, for the dry country and the bad weather the GM names.
  const long = Number(where?.days) >= (Number(a.longDays) || 1);
  return (actionTags || []).filter(t => !(a.manner || []).includes(t) && (road || !(a.road || []).includes(t)) && (long || !(a.longOnly || []).includes(t)));
}

export function equipmentBonus(character, allTags = [], rules, attribute = null, where = null) {
  const actionTags = aidTags(allTags, rules, attribute, where);
  const per = rules.baseChance.equipmentBonus ?? 5;
  // ⛔ SNG-356 §1c — THE LADDER PAID INTO A FIELD NOTHING READ. `sub_attribute_ladder.json` authors
  // craft → `equipmentBonusCap`, and `applyLadderGrants` has been writing `character.equipmentBonusCap`
  // faithfully — while this line read the flat rules constant and ignored it. Every rank of craft bought a
  // cap no roll would ever consult: Silas at craft 9 is owed 11 and was capped at 10.
  // ⚠️ THE VALUES ARE STILL AUTHORED. The ladder's numbers stay Erik's and Aevi's, untouched; this only
  // makes the reader read the field the author writes. The rules constant remains the floor, so nothing
  // regresses for a character the ladder has not paid.
  const cap = Math.max(Number(rules.baseChance.equipmentBonusCap ?? 10), Number(character?.equipmentBonusCap || 0));
  const topN = Math.max(1, rules.baseChance.equipmentBonusTopN ?? 1);
  const contributors = [];
  for (const item of character.inventory || []) {
    if ((item.bonusTags || []).some(t => actionTags.includes(t))) {
      const b = per + (item.evoStage ? (item.evoStage - 1) * (rules.baseChance.evoStageStep ?? 2) : 0);
      contributors.push({ b, name: item.evoStageName || item.name });
    }
  }
  contributors.sort((a, z) => z.b - a.b);               // best tool first
  const chosen = contributors.slice(0, topN);            // only the best (or top-N), never the pile
  const bonus = Math.min(cap, chosen.reduce((s, c) => s + c.b, 0));
  return { bonus, helpers: chosen.map(c => c.name) };
}

/** One-line inventory summary for the GM prompt. */
export function inventoryForGM(character, { items = null } = {}) {
  if (!character.inventory?.length) return "empty-handed";
  // \u26d4 SNG-642 \u00a75 (C16) \u2014 AN ARTIFACT'S SHAPE REACHES THE NARRATOR, or it gets described as a nice ring. Its
  // `whatItDoes` and `whatItCosts` come off the CATALOGUE rather than the inventory line, because a line is a
  // reference and the prose lives on the definition. \u26d1 `items` absent \u2192 byte-identical to what this always did.
  // \u26d4 AND `feeds` NEVER GOES IN. The whole of \u00a74 is that using it makes you part of the supply line WITHOUT
  // KNOWING IT \u2014 a narrator told which hunger the ring serves will tell the player, one way or another.
  const shapeOf = (i) => {
    const def = (items && i?.id) ? items[i.id] : null;
    if (!def?.whatItDoes && !def?.whatItCosts) return "";
    const bits = [];
    if (def.whatItDoes) bits.push(`WHAT IT DOES: ${def.whatItDoes}`);
    if (def.whatItCosts) bits.push(`WHAT IT COSTS, and this is NOT optional \u2014 narrate it every time: ${def.whatItCosts}`);
    return `; ${bits.join(" ")}`;
  };
  // SNG-251 §2c: an evolved item's GRANTS ride into the GM's context. Without this the GM narrates a spear
  // it does not know has a shadow-harm focus and an ending-sense — the mechanics would exist on the sheet
  // and be invisible to the one party that has to describe them in play.
  return character.inventory.map(i =>
    `${i.customName ? `${i.customName} (their name for: ${i.name})` : i.name}${i.qty > 1 ? ` x${i.qty}` : ""} (${i.kind}${i.consumable ? ", consumable" : ""}${i.description ? ` — ${i.description}` : ""}${grantSummary(i) ? `; ${grantSummary(i)}` : ""}${i.active === false ? "; SWITCHED OFF at the character's word — its well or sink moves no ground until they switch it on" : ""}${shapeOf(i)})`
  ).join("; ");
}

// ---------- CCODE-43: items in a fight ----------
// Erik: "do I use my dagger, or my axe... my metal shield or my energy shield? Inventory becomes functional -
// throw a chemical at them or drink a potion." Two doors, both read off fields items ALREADY carry, so nothing
// needs re-authoring: bonusTags (what the thing is good for) and effects (what spending it does).

/** Which battle functions does this item quietly help? Read from its own bonusTags. Pure. */
export function itemCombatFunctions(item, cfg = {}) {
  const map = cfg.tagFunctions || {};
  const out = new Set();
  for (const t of (item?.bonusTags || [])) for (const fn of (map[String(t).toLowerCase()] || [])) out.add(fn);
  return [...out];
}

/** WIELDED: what you carry adds a NAMED line to the moves it suits — never a hidden fudge, and capped so a
 *  full pack cannot out-weigh a craft. Best-first, like equipmentBonus in normal play. Pure. */
export function wieldBonusFor(character, fn, cfg = {}) {
  const per = cfg.wieldBonusPerItem ?? 4, cap = cfg.wieldBonusCap ?? 8;
  // A CONSUMABLE is never a passive bonus — a flask you have not thrown is not helping you swing. It earns its
  // keep by being SPENT as a move (usableCombatItems), which is the whole point of making inventory functional.
  const helping = (character?.inventory || []).filter(i => (i.qty ?? 1) > 0
    && !(i.consumable || i.kind === "consumable")
    && itemCombatFunctions(i, cfg).includes(fn));
  if (!helping.length) return null;
  helping.sort((a, b) => (b.evoStage || 1) - (a.evoStage || 1));
  const value = Math.min(cap, helping.length * per);
  return { value, items: helping.map(i => i.customName || i.name), label: `wielding ${helping.map(i => i.customName || i.name).slice(0, 2).join(" + ")}` };
}

/** USED: the consumables you could spend as a MOVE this step — drink to restore, throw to harm. Pure. */
export function usableCombatItems(character, cfg = {}) {
  const out = [];
  for (const i of (character?.inventory || [])) {
    if ((i.qty ?? 1) <= 0) continue;
    const consumable = i.consumable || i.kind === "consumable";
    if (!consumable) continue;
    const eff = i.effects || {};
    const restores = Number(eff.energy) || Number(eff.health) || 0;
    const throwable = (i.bonusTags || []).some(t => ["thrown", "chemical", "flask", "bomb"].includes(String(t).toLowerCase()))
      || /oil|acid|flask|powder|dust|vial|bomb/i.test(i.name || "");
    if (restores > 0) out.push({ item: i, mode: "drink", restores: { energy: Number(eff.energy) || 0, health: Number(eff.health) || 0 },
      label: `Drink ${i.customName || i.name}`, note: `restores ${[Number(eff.energy) ? `${eff.energy}e` : "", Number(eff.health) ? `${eff.health} hp` : ""].filter(Boolean).join(" + ")}` });
    else if (throwable) out.push({ item: i, mode: "throw", label: `Throw ${i.customName || i.name}`, note: "harms THEM — spends the item" });
  }
  return out.slice(0, cfg.maxItemMovesShown ?? 6);
}

/** ⛔ SNG-521 AUTHORED TYPED SOAK ON ITEMS (`soakLayers[]` on `oiled_leathers`, `lattice_token`, …) AND NOTHING READ IT FOR THE
 *  PLAYER — the fight seat took `character.soak`, a field nothing writes. This is the reader. ⚠️ THE RULE IS THE ONE
 *  `equipmentBonus` ALREADY USES: what is in the pack counts (there is no equipped flag), BUT two coats are not two
 *  coats — per damage TYPE (or untyped) the single BEST layer stands, never a sum, so carrying three habits does not
 *  stack into immunity. Items author no `rank`; a layer defaults to rank 1 exactly as the damage block reads it. */
export function wornSoakLayers(character) {
  const best = new Map();   // key: type (or "*" for untyped) → the strongest layer of that type carried
  for (const item of character?.inventory || []) {
    for (const l of (Array.isArray(item?.soakLayers) ? item.soakLayers : [])) {
      const v = Number(l?.value) || 0; if (v <= 0) continue;
      const types = Array.isArray(l.types) ? l.types : (l.type ? [l.type] : null);
      const key = types ? types.slice().sort().join("+") : "*";
      const cur = best.get(key);
      if (!cur || v > cur.value) best.set(key, { rank: Math.max(1, Number(l.rank) || 1), value: v, ...(types ? { types } : {}), from: item.name || item.id });
    }
  }
  return [...best.values()];
}

/** The flat number, for a reader that takes one — the untyped layer, or 0. Typed layers answer only their type. */
export function wornSoak(character) {
  return wornSoakLayers(character).filter(l => !l.types).reduce((a, l) => Math.max(a, l.value), 0);
}
