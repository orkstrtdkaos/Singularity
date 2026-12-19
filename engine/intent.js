// intent.js — SNG-145: INTENT CONFIRMATION FOR COSTLY ACTS (Law 9 extended into
// the play loop). Character creation already works this way: choices accumulate,
// nothing commits until the player confirms. This module brings the same shape to
// any in-play act with irreversible or world-scale cost.
//
// THE ESCROW SHAPE (no turn is ever held mid-flight — applyTurn is synchronous):
// nothing is rolled, spent, or committed until the player answers. The engine
// gates BEFORE the act (onChoice, pre-dice) or BEFORE propagation (the shared
// ledger), never after the narration — so a decline never contradicts fiction.
//   - harm:        a lethal-harmRung ability is DECLARED → gate before the roll.
//   - departure:   a travel intent crosses a REGION boundary → gate before the GM
//                  is called (the always-emit moveTo contract is never touched).
//   - irreversible: a world-scale ledgerEvent with impactsLocal reaches ANOTHER
//                  player → the event holds in escrow; narration stands, the
//                  shared-world propagation waits for confirm.
// LENIENT BY CONSTRUCTION: a dropped confirmation, closed tab, or timeout commits
// NOTHING — and nothing is the gentle branch (the target lives, the character
// stays, the event never propagates). The gate never kills by inaction.
//
// THE GATE MUST BE RARE (the SNG-043/077 lesson: a hint that fires every turn is
// a hint nobody reads): three triggers only, each deduped — harm once per
// encounter/scene, departure only on a real region crossing, irreversible only on
// impactsLocal. All gates fail OPEN on missing data (a null regionId is "no
// gate", never "a boundary").

export const INTENT_KINDS = ["harm", "departure", "irreversible"];
 // registry:internal

/** PURE. Should a harm gate fire for this declared action? Fires when any used
 *  ability's harmRung is `lethal`, the player hasn't already answered (rung
 *  carried on the choice), and this encounter/scene hasn't asked yet.
 *  `askedKey` scopes the dedupe: never twice in one encounter (spec §2). */
/** PURE. The harm rung an ability actually carries AT THE RANK THE CHARACTER HOLDS.
 *  SNG-147c moved the canonical rung per-rank into `ab.tree[]` ({rank, grants, harmRung, …});
 *  the top-level `harmRung` is the ability's ceiling. Gating on the ceiling would fire on a
 *  rank-1 use of a craft that only turns lethal at rank 3 — a false gate, and this gate is only
 *  honest if it is rare. Falls back to the top-level rung when no per-rank entry exists. */
export function rungAtRank(ab, level = 1) {
  if (!ab) return null;
  const entry = (ab.tree || []).find(t => Number(t.rank) === Number(level));
  return entry?.harmRung ?? ab.harmRung ?? null;
}

export function harmGateFor(abilityIds, catalog, askedKey, asked = {}, ownedLevels = {}) {
  if (!abilityIds?.length) return null;
  if (askedKey && asked?.[askedKey]) return null;
  const lethal = abilityIds.map(id => catalog?.[id])
    .find(ab => ab && rungAtRank(ab, ownedLevels?.[ab.id] ?? 1) === "lethal");
  if (!lethal) return null;
  return {
    kind: "harm",
    act: `${lethal.name} is a killing craft — this cast can END a life.`,
    cost: "A death is permanent in this world: it travels as deeds, reputation, and consequence.",
    options: [
      { id: "incapacitate", label: "Put them down, not out" },
      { id: "lethal", label: "End it" }
    ],
    default: "incapacitate",
    askedKey: askedKey || null
  };
}

// SNG-188 §4: a label whose GOVERNING (leading) verb is a speech verb is DISCUSSING a journey, not
// making it — "announce travel plans to Cairnhold" is not "travel to Cairnhold" however many places
// it names. Anchored at the start (optionally after I/I'll/let's/we) so it reads the governing verb.
// CCODE-159: the verb list gained the REMOTE half. It held 21 face-to-face verbs and not one verb of
// reaching someone who is elsewhere — in a world with shadow-slates, a Hub relay, and a bird that
// carries mail. "update Warden Coll" was not travel, not talking-about-travel, and so fell through
// into travel by default. write · send · message · brief · report · relay · update · dispatch ·
// notify · reply · respond · answer · pass/get word.
const SPEECH_ACT = /^\s*(?:i(?:'?ll|'?m|'?d| will| am| would)?\s+(?:want to |going to |plan to |mean to |need to )?|let'?s\s+|we(?:'?ll| will)?\s+)?(announc\w*|tell\w*|say|saying|said|speak\w*|talk\w*|confid\w*|discuss\w*|propos\w*|promis\w*|mention\w*|explain\w*|suggest\w*|reassur\w*|admit\w*|confess\w*|declar\w*|inform\w*|warn\w*|ask|asking|asks|chat\w*|whisper\w*|shar\w*|writ\w*|send\w*|sent|messag\w*|brief\w*|report\w*|relay\w*|updat\w*|dispatch\w*|notif\w*|repl\w*|respond\w*|answer\w*)\b/i;

// CCODE-159: a LIGHT-VERB WRAPPER in front of the real verb. The anchor above reads the GOVERNING verb,
// which is right — "go to Millbrook and tell her" is travel, not speech — but Erik's line opened
// "TAKE THE OPPORTUNITY TO update Warden Coll", so the governing verb was "take" and the anchor read a
// wrapper instead of the act. Stripped first, repeatedly, so the anchor sees what the sentence is
// actually about. Deliberately narrow: only phrasings that carry no meaning of their own.
const LIGHT_PREAMBLE = /^\s*(?:i(?:'?ll|'?d|'?m| will| want to| need to)?\s+)?(?:tak(?:e|ing)\s+(?:the\s+opportunity|a\s+moment|a\s+chance|the\s+time|time)\s+to|try(?:ing)?\s+to|attempt(?:ing)?\s+to|decid(?:e|ing)\s+to|choos(?:e|ing)\s+to|opt(?:ing)?\s+to|mak(?:e|ing)\s+sure\s+to|be\s+sure\s+to|go\s+ahead\s+and|see\s+(?:if|whether)\s+(?:i|we)\s+can)\s+/i;

/** PURE. Is this action label a SPEECH act rather than travel itself? SNG-188 §4 — the code belt
 *  behind the parser prompt: a `travelTo` the model set on "announce/confide/discuss … travel plans"
 *  is caught here before buildTravelDirective can force a move. Reads the governing verb, after
 *  stripping any light-verb wrapper in front of it (CCODE-159). */
export function isSpeechAct(label) {
  let s = String(label || "").trim();
  for (let i = 0; i < 3 && LIGHT_PREAMBLE.test(s); i++) s = s.replace(LIGHT_PREAMBLE, "").trim();
  return SPEECH_ACT.test(s);
}

// CCODE-159: the CHANNEL, named anywhere in the sentence — not anchored, because "pull the slate from my
// kit and write to Coll" leads with neither a speech verb nor a travel verb. A named channel is
// positive evidence that the character intends to reach someone WITHOUT going to them.
const REMOTE_CHANNEL = /\b(?:shadow[-\s]?(?:slate|sheet|tablet)|send\s+(?:a\s+)?(?:message|word|note|letter|bird)|sends?\s+word|get\s+word\s+to|pass\s+word\s+to|writ(?:e|ing)\s+(?:to|back)|by\s+(?:bird|raven|courier|messenger)|via\s+the\s+(?:relay|hub)|through\s+the\s+relay|hub\s+relay|by\s+letter)\b/i;

/** PURE. Does this action reach someone WHO IS ELSEWHERE, by a named channel? CCODE-159 — the third
 *  bucket. `isSpeechAct` covers talking to someone in the room and talking ABOUT a journey; neither
 *  describes writing to a man two regions away. A remote contact is never travel, so it suppresses a
 *  `travelTo` the parser set — UNLESS the same words also carry a real travel phrase ("walk to the
 *  mill and send word to Coll" genuinely goes to the mill), which the caller checks. */
export function isRemoteContact(text) {
  return REMOTE_CHANNEL.test(String(text || ""));
}

// SNG-228: signals that a `travelTo` names a PERSON, not a place. TITLES that precede a name, and verbs that
// almost always take a person as their object (you CATCH/CONFRONT/GREET a person, not a road). "find/reach/
// stop" are excluded — they take places too, so they can't disambiguate. Twin of SPEECH_ACT.
const PERSON_TITLE = "warden|clerk|clerk-warden|lord|lady|ser|sir|captain|elder|master|mistress|guard|scout|keeper|reverend|dame|goodman|goodwife|councillor|magistrate";
const PERSON_VERB = "catch|confront|intercept|greet|warn|question|corner|speak to|talk to|meet with|apprehend";

/** PURE. A trusted `travelTo` that resolves to NO real place — is it actually a PERSON, not a destination?
 *  The code belt behind the §3a parser prompt, twin of isSpeechAct (the SNG-188 belt). A person is signalled
 *  by: a match in the NPC registry, a TITLE before the name in the action's words, or a person-only VERB
 *  reaching them. Returns { isPerson, destId } — destId is the person's PLACE when it's recoverable from a
 *  registered NPC's status (§3c: travel THERE, not to the person), else null (a person with no known place is
 *  never a destination — never mint a phantom person-place). A plain new PLACE returns { isPerson:false }.
 *  ctx: { npcRegistry:{}, locations:{} }. */
export function personDestination(ref, action = {}, ctx = {}) {
  const name = String(ref || "").trim(); if (!name) return { isPerson: false };
  const esc = name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const eq = (a, b) => { a = String(a || "").toLowerCase().trim(); b = String(b || "").toLowerCase().trim(); return !!a && !!b && (a === b || a.includes(b) || b.includes(a)); };
  const npc = Object.values(ctx.npcRegistry || {}).find(n => n && (eq(n.name, name) || (n.aliases || []).some(a => eq(a, name))));
  const words = `${action.label || ""} ${action.exactWords || ""}`.toLowerCase();
  const titled = new RegExp(`\\b(?:${PERSON_TITLE})\\s+${esc}\\b`).test(words);
  const reached = new RegExp(`\\b(?:${PERSON_VERB})\\b[^.!?]*\\b${esc}\\b`).test(words);
  if (!npc && !titled && !reached) return { isPerson: false };
  // §3c: recover WHERE a registered person is, from their status prose (best-effort) — travel to the PLACE.
  if (npc && npc.statusNote) {
    const sn = String(npc.statusNote).toLowerCase();
    // ⛑ CCODE-689 (place names, N4): a place's old names find it too, and a name is found as a whole word — "Wend" lost its
    // article in the renames, and a bare substring would find it inside "wending"
    const at = Object.values(ctx.locations || {}).find(l => placeNamesOf(l).some(n => n.length > 3 && wholeWordIn(sn, n)));
    if (at) return { isPerson: true, destId: at.id };
  }
  return { isPerson: true, destId: null };
}

/** SNG-246 Fix A (Erik ruled: option c, with b as the fallback) — WHO is the player committing harm against?
 *  The old harmGateFor knew only that a craft could kill, never at whom, so the engine could not mint a fight
 *  without INVENTING an opponent — the same guess that once minted a person as a travel destination
 *  (seam_travelTo_is_place). This resolves the target from what the player actually chose, never from thin air:
 *    1. an explicit target on the choice (targetNpcId / targetName) — the strongest signal;
 *    2. a REGISTERED npc whose name or alias appears in the choice label or the player's own words.
 *  Returns null when nothing resolves — and null is the whole point: the caller then falls back to a directive
 *  rather than fighting a phantom. Pure; mirrors personDestination's matching so both agree on what a person is.
 */
export function harmTargetFor(action = {}, ctx = {}) {
  const reg = ctx.npcRegistry || {};
  const byId = (id) => { const n = reg[id] || Object.values(reg).find(x => x && x.id === id); return n || null; };
  // 1. the choice named them outright
  const explicit = action.targetNpcId ? byId(action.targetNpcId) : null;
  if (explicit) return { id: explicit.id, name: explicit.name, threat: explicit.threat ?? null, source: "explicit" };
  if (action.targetName) {
    const t = String(action.targetName).trim();
    if (t) return { id: null, name: t, threat: null, source: "explicit-name" };
  }
  // 2. a registered person the player's own words point at
  const words = `${action.label || ""} ${action.exactWords || ""}`.toLowerCase();
  if (!words.trim()) return null;
  const eq = (a) => { a = String(a || "").toLowerCase().trim(); return a.length > 2 && words.includes(a); };
  const hit = Object.values(reg).find(n => n && (eq(n.name) || (n.aliases || []).some(eq)));
  if (hit) return { id: hit.id, name: hit.name, threat: hit.threat ?? null, source: "registry" };
  return null;
}

/** PURE. Is moving from → to a CONSEQUENTIAL move, or an ordinary step across the room?
 *  ⛔ CCODE-158 — THIS IS THE ONE DEFINITION, AND IT EXISTS BECAUSE THERE WERE TWO. `departureGateFor`
 *  held this test inline and guarded the door where the PLAYER asks to travel; the `moveTo` applier
 *  guarded nothing at all, so the GM could relocate a character whose action was never a journey.
 *  Erik's turn — "update Warden Coll", a message written on a slate from a ridge two regions away —
 *  arrived at Coll's office because the second door had no idea what the first one considered a
 *  departure. Both doors now ask THIS function, so they cannot drift apart again.
 *  FAILS CLOSED: an unresolvable origin or destination is the case where the engine knows LEAST about
 *  the consequence of moving, so it counts as consequential. Consequential = crossing a region, or a
 *  journey to a place not directly connected to where they stand. An adjacent place in the same
 *  region is an ordinary step and is not (acceptance §2: a real departure is not a nag). */
export function isConsequentialMove(fromId, toId, locations) {
  if (!toId) return true;                 // no resolved destination — the engine knows least; treat as real
  if (fromId === toId) return false;      // not a move at all
  const here = locations?.[fromId], there = locations?.[toId];
  const fromRegion = here?.regionId || here?.region || null;
  const toRegion = there?.regionId || there?.region || null;
  if (!there || !fromRegion || !toRegion) return true;      // §4.2 fail closed
  if (fromRegion !== toRegion) return true;                 // a region crossing is always a departure
  return !(here.connections || []).includes(toId);          // same region: a step is fine, a journey is not
}

/** PURE. Should a departure gate fire for this travel intent? SNG-188: travel is OFFERED, never
 *  imposed (§4.1, the same contract lethal encounters carry). The gate now FAILS CLOSED — an
 *  unresolvable origin or destination is the case where the engine knows LEAST about the consequence
 *  of moving, so it ASKS rather than skipping (the old fail-OPEN here is exactly why Silas was
 *  relocated: his origin, an unrecorded warden post, did not resolve). It gates any CONSEQUENTIAL
 *  move (see isConsequentialMove — shared with the moveTo applier since CCODE-158) while an adjacent
 *  step in the same region proceeds without a prompt. Returns null only when there is no travel
 *  intent, or the move is an ordinary adjacent step. The gate runs BEFORE the GM is called. */
/** ⛔ A DESTINATION GUESSED FROM THE WORDS, WHEN NOTHING NAMED ONE. The trusted paths come first in
 *  `travelIntentOf` — an explicit `travelTo` from the parser, then a real travel phrase ("head back to X").
 *  This is the last resort: the beat is TAGGED travel and no phrase resolved, so the words are scanned for
 *  any place the world knows.
 *
 *  ⛔ AND A PLACE NAME CAN BE A COMMON NOUN, WHICH IS HOW THIS STRANDED A PLAYER (CCODE-464). "approach the
 *  wayhouse from the blind side" matched `the_wayhouse` — "The Wayhouse", the ONLY location in the corpus
 *  whose whole name is a bare common noun, sitting in another region 168 days away — while the wayhouse the
 *  fiction meant was The Kindly Rest, down the hill. It raised a departure gate for a five-month journey,
 *  and the scan took the FIRST match in object order, which is not a choice at all.
 *
 *  ⛑ SO A GUESS STAYS IN THE REGION THE CHARACTER IS STANDING IN. Somebody who truly means to leave it says
 *  so, and the two trusted paths carry that. A weak guess is not a licence to begin a journey of months —
 *  and when the words name only places elsewhere, the honest answer is that there is no travel intent here,
 *  not that there is one to the first row that matched. PURE. */
/** ⛑ CCODE-689: every name a place answers to, lowercased — its name, then its old names (`aliases`). */
function placeNamesOf(l) {
  return [l?.name, ...(Array.isArray(l?.aliases) ? l.aliases : [])].map(n => String(n || "").toLowerCase().trim()).filter(Boolean);
}
/** ⛑ CCODE-689: `n` stands in `hay` as a whole word or phrase, not inside a longer word. */
export function wholeWordIn(hay, n) {
  const esc = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}\\p{N}])${esc}($|[^\\p{L}\\p{N}])`, "u").test(hay);
}
/** ⛔ CCODE-789 (Aevi's F160) — WHAT SOMEBODY ELSE DID IS NOT WHERE I AM GOING. "Ask quietly what she saw go into the hall" was read as her setting out for
 *  a hall. The words after an asking, a telling or a watching, from the "what", "who" or "whether" on, are taken out before a journey is looked for; what
 *  comes after a "then" is the player's own again. PURE. */
export function ownMoves(text) {
  return String(text || "").replace(/\b((?:ask|tell|told|say|said|wonder|learn|find out|hear|heard|see|saw|seen|watch|know|remember|explain|describe|show|check|read|work out|guess)\w*\b[^.;!?]*?)\b(?:what|who|whom|whose|which|whether|if|where|why|how|when)\b[^.;!?]*?(?=[.;!?]|,?\s+(?:and\s+)?then\b|$)/gi, "$1");
}
/** ⛔ CCODE-789 — DOES A GUESS FROM A FEW WORDS REALLY NAME THIS PLACE? "The hall" is part of The Hall of Mirrors, which was 607 days away and which she had never
 *  heard of, and it held every choice on the page. The whole name (or the part before its dash, or an old name) will do for a place the character knows,
 *  one in the region they stand in, or one written as a name. A part of a name will do only for a place they know, here or written as a name. PURE. */
export function guessHolds(cand, loc, { known = false, near = false } = {}) {
  const said = String(cand || ""), named = /\p{Lu}/u.test(said.replace(/^the\s+/i, ""));
  const whole = placeNamesOf(loc).flatMap(n => [n, n.split(/\s+[—–-]\s+|,/)[0]]).map(n => n.replace(/^the\s+/, "").trim()).some(n => n && wholeWordIn(said.toLowerCase(), n));
  return whole ? named || known || near : known && (near || named);
}
export function guessedDestination(text, locations = {}, hereId = null) {
  const hay = String(text || "").toLowerCase();
  if (!hay) return null;
  const here = locations?.[hereId] || null;
  const hereRegion = here?.regionId || here?.region || null;
  const hits = [];
  // ⛑ CCODE-689 (place names, N4): a place's old names find it too, as whole words; the place is named by its name now
  for (const l of Object.values(locations || {})) {
    const len = Math.max(0, ...placeNamesOf(l).filter(n => n.length > 2 && wholeWordIn(hay, n)).map(n => n.length));
    if (len) hits.push({ l, len });
  }
  if (!hits.length) return null;
  // the longest name that matched, so "The Kindly Rest" beats a shorter name inside it
  const local = hits.filter(({ l }) => (l.regionId || l.region) && hereRegion && (l.regionId || l.region) === hereRegion)
    .sort((a, b) => b.len - a.len)[0];
  return local ? local.l.name : null;   // named a place, but not one around here: no departure on a guess
}

/** ⛔ CCODE-749 (Aevi's F53) — THE HOUSE TWO DOORS DOWN IS NOT A JOURNEY. A door, a house or a yard the world has no record of was asked about as
 *  "hours on the road", then offered again as somewhere to arrive while the telling already stood on its threshold. A building is somewhere
 *  WITHIN where you are, unless the player's own words say otherwise. Only ever asked of a place with no record. */
const A_BUILDING = /\b(?:doors?|doorstep|threshold|house|home|cottage|rooms?|kitchen|yard|garden|stables?|barn|cellar|loft|attic|porch|steps|stairs|shop|stall|workshop|counter|bench|well|fire|hearth|alley|lane|gate)\s*$/i;
/** ⛔ CCODE-812 (Aevi's F204): …and so is the lit shed at the foot of the stair. Maren had read her way down to it, the telling had put its lamp in front of her, and going down to it raised "a real journey… hours on the road". A shed or a hut
 *  is never a town. A hall, a mill or a tower may be, so those have to be in what was just told, and not told of as days away. */
const A_SMALL_PLACE = /\b(?:doors|houses|shops|stalls|sheds?|huts?|shacks?|lean-to|courtyards?|corridor|passage|landing|jetty|piers?|docks?|quays?|wharf|boathouse|storehouse|storeroom|outhouse|workroom|stairwell|arcade|niche|ledge|bend)\s*$/i;
const A_PLACE_IN_TOWN = /\b(hall|inn|tavern|alehouse|common house|wayhouse|mill|forge|smithy|chapel|shrine|temple|tower|market|square|bridge|granary|library|school|baths?|gatehouse|infirmary|archive|registry|orchard|grove|pool|spring|cave|cellars?|cut|wall|steps|terrace)s?\s*$/i;
function inWhatWasTold(ref, shown) {
  const head = (A_PLACE_IN_TOWN.exec(ref) || [])[1]; if (!head) return false;
  return String(shown || "").split(/(?<=[.!?])\s+/).some(s => wholeWordIn(s.toLowerCase(), head.toLowerCase()) && !/\b(?:days?|weeks?|miles?|leagues?|valleys?|another|hours?)\b/i.test(s));
}
/** ⛔ CCODE-821 (Aevi's F219): …and a shed is a shed whatever comes after it. "The Net Menders' Shed Above The Walk" ended in "walk", so nothing here knew it for one, and going up a ladder raised "a real journey… hours on the road".
 *  What follows "above the", "by the", "at the foot of the" says where in town it is. Not when that is itself somewhere else ("the docks at the capital"). */
const WHERE_IN_TOWN = /^(.+?),?\s+(?:above|below|beneath|beside|by|near|nearest|next to|behind|under|underneath|over|past|at|on|off|along|outside|inside|opposite|across from|(?:at|by|near) the (?:foot|top|head|end|back|edge|corner) of)\s+(?:the|your|my|our|his|her|their|its|this|that|[\p{L}'’-]+['’]s)\s+(.+)$/iu;
const ELSEWHERE = /\b(?:city|town|village|capital|valley|coast|border|pass|island|isle|province|region|kingdom|frontier|mountains?)\s*$/i;
const nounOf = r => { const m = WHERE_IN_TOWN.exec(r); return m && !ELSEWHERE.test(m[2]) ? m[1].trim() : r; };
/** ⛔ CCODE-971 (Aevi's P109, F410): WHERE THE FAR WORDS ARE LOOKED FOR. Maren's "One more crossing before my road", said aloud, made the ferry landing a journey:
 *  a far word anywhere in the act counted. What is in quotation marks is somebody speaking, not where they go; and only the part of the sentence that names
 *  the place says how far it is. "Take the road to Millbrook" still names a road. Pure. */
function farPart(words, ref) {
  const said = String(words || "").replace(/[“"][^”"]*[”"]/g, " ");
  const key = (String(ref || "").toLowerCase().match(/[\p{L}-]{3,}/gu) || []).filter(x => x !== "the").pop();
  if (!key) return said;
  const parts = said.split(/[.;!?\n]+|,\s*(?:and|then|but)\s+|\s+(?:and then|then|before|after)\s+/i);
  return parts.find(p => wholeWordIn(p, key)) ?? said;
}
const FAR_WORDS = /\b(?:ride|road|roads|journey|travel|days?|miles|leagues|sail|fly|set out|leave town|another (?:town|village|city)|next (?:town|village|city))\b/i;
/** ⛔ CCODE-839 (Aevi's F234) — WHAT IS BESIDE SOMEBODY IN THE SCENE IS IN THE SCENE. "Go to Carol's lamp" raised "Set out for Carol's Lamp? … Travel takes hours on the road", with Carol at the lit end of the same shed. So what belongs to somebody who is here is near,
 *  and so is any plain thing the last telling showed, unless it was told of as far off. A name ("Emberfall") isn't a plain thing: it has to have been written small. */
const ones = s => String(s || "").replace(/^the\s+/i, "").split(/\s+/).filter(x => x.length > 2);
function besideSomebody(ref, people) {
  const m = /^(?:the\s+)?(.+?)['’]s?\s+(.+)$/i.exec(ref); if (!m || ELSEWHERE.test(m[2])) return false;
  const who = m[1].toLowerCase(); return (people || []).some(p => { const name = String(p || "").toLowerCase(); return name === who || ones(name).includes(who); });
}
function aThingShown(ref, shown) {
  const last = (/([\p{L}-]{3,})\s*$/u.exec(ref) || [])[1]?.toLowerCase(); if (!last || ELSEWHERE.test(last)) return false;
  return String(shown || "").split(/[.!?]+["”’]?\s+|\n+/).some(s => wholeWordIn(s, last) && !/\b(?:days?|weeks?|miles?|leagues?|valleys?|another|hours?|far|distant)\b/i.test(s));
}
export function isNearStep(ref, words = "", shown = "", people = []) {   // `shown`: the last telling and the setting; `people`: who is in the scene
  const r = String(ref || "").trim().replace(/\s+(?:where|that|which|who|whose)\s+\p{Ll}.*$/u, ""), w = String(words || "");   // CCODE-1163: "the salt landing where the barges tie up" is a landing
  if (!r || FAR_WORDS.test(farPart(w, r))) return false;
  if ([r, nounOf(r)].some(n => A_BUILDING.test(n) || A_SMALL_PLACE.test(n) || inWhatWasTold(n, shown) || aThingShown(n, shown)) || besideSomebody(r, people)) return true;
  return /\b(?:next door|doors? down|across the (?:lane|street|yard|way|square|hall|room)|down the (?:lane|street|hall|stairs)|up the (?:lane|street|stairs|steps)|upstairs|downstairs|round the corner|around the corner)\b/i.test(w);
}

/** ⛔ CCODE-761 (Aevi's Vell 49–50) — WORDS THAT TAKE THE ROAD WITHOUT NAMING WHERE IT GOES. Vell's journey to the Heights was planned and waiting on its
 *  card when the narrator also offered "Walk the hubward road and use the hours to ask Quill…". She took it; the telling walked her out of town, and the
 *  engine, which had heard no destination, left her in her room. ⛑ Only ever asked while a journey is planned or stopped on the road, so the words can
 *  mean one thing. "Read the road", "watch the road" and "the road home" are not it: the verb has to carry the feet. PURE. */
const TAKES_THE_ROAD = /(?:^|[.,;:!?]\s*|\b(?:and|then|to|we|i|let's|us)\s+)(?:(?:set(?:ting)?\s+(?:out|off|forth))|(?:(?:walk|take|follow|start|head|continue|climb|ride|travel)(?:\s+(?:on|off|out|down|up|along|onto|by))?\s+(?:the|this|that|our)\s+(?:[\w'’-]+\s+){0,3}?(?:road|path|trail|track|way|pass|highway)\b(?!\s+(?:back|home|in|into)\b))|(?:(?:walk|press|keep|travel|ride|journey|move)\s+(?:on|onward|onwards|walking|moving|going)\b)|(?:leave\s+(?:the\s+)?(?:town|village|city|settlement)\b)|(?:(?:begin|start|take\s+up)\s+(?:the|our|my)\s+(?:journey|walk|climb|road)\b))/i;
export function takesTheRoad(words = "") {
  return TAKES_THE_ROAD.test(String(words || "").trim());
}

/** ⛔ CCODE-761 — THE ROOM IS LEFT WHEN THE SCENE GOES OUTDOORS. The header said "Vell's copyist's room" over "Outdoors on the hubward road" and again over
 *  "Outdoors in Plainyard". True when the setting opens out of doors and does not name the room. A yard or a garden names itself, and stays. PURE. */
export function leftTheRoom(setting, room) {
  const s = String(setting || "").trim().toLowerCase(), r = String(room || "").toLowerCase().replace(/^the\s+/, "").trim();
  if (!s || !r || wholeWordIn(s, r)) return false;
  return /^(?:outdoors|outside|out of doors|in the open|on the (?:[\w'’-]+\s+){0,3}(?:road|path|trail|track))\b/.test(s);
}

/** A setting that puts them under a roof: it opens "Indoors" or "Inside", or is inside something without opening out of doors. */
const INDOORS = /^(?:indoors|inside|within)\b|^(?!outdoors|outside|out of doors|in the open)[^.]*\binside\b/i;
const roomPlain = (s) => String(s || "").toLowerCase().replace(/[’']s\b|[’']/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/^the /, "");
/** A room's own words: "Pell's Tar Kettle" is its tar kettle, whoever has it. */
const roomWords = (name) => { const s = String(name || ""), own = roomPlain(s.replace(/\b\p{Lu}[\p{L}]*[’']s\b/gu, " ")).split(" ").filter(w => w.length > 2 && !/^(?:the|and|of|in|at|on)$/.test(w)); return own.length ? own : roomPlain(s).split(" ").filter(w => w.length > 2); };
/** The kinds of spot a scene can open in, whole or with what is round it. */
const A_SPOT = /\b(?:house|home|cottage|room|kitchen|yard|garden|stable|barn|cellar|loft|attic|porch|shop|stall|workshop|shed|sheds|hut|shack|lean-to|courtyard|corridor|passage|jetty|pier|dock|quay|wharf|boathouse|storehouse|storeroom|hall|inn|tavern|alehouse|mill|forge|smithy|chapel|shrine|temple|tower|market|square|library|school|bath|baths|gatehouse|infirmary|archive|registry|orchard|grove|arcade|street|lane|alley|stair|stairs|steps)\b/i;
/** ⛔ CCODE-837 (F48, Maren at the tar kettle) — WHICH ROOM THE HEADER SHOULD NAME. It let go of one only when a scene opened "outdoors", so going from one shed to the next kept the first: the header said the net-menders' shed, and the
 *  GM was told she was inside it, with the kettle three sheds off ticking beside her. → the room to show (one of `known`, or `room` itself), or null for the place with no room.
 *  `said`: what the reply calls the spot, null for the open, undefined when it didn't say. ⛑ Without it the setting answers: the room it names; else the one on the header, until the setting opens in some other building. Pure. */
export function roomNow(setting, room, known = [], said = undefined) {
  // ⛔ CCODE-851 (Aevi's F273, P91): "no room" was read as "in the open", so going through the sealed slot lost it under "Indoors, thirty paces inside the opened seam
  // beneath the hillside…", and the header flickered between the slot and Tide Steps with Maren kneeling in one spot. Indoors, the setting answers instead.
  if (!said && said !== undefined && INDOORS.test(String(setting || "").trim())) said = undefined;
  const list = (known || []).filter(r => r?.name), text = ` ${roomPlain(setting)} `, inText = (w) => text.includes(` ${w} `);
  const of = (name) => { const n = roomPlain(name), w = roomWords(name); return list.find(r => roomPlain(r.name) === n) || list.find(r => { const x = roomWords(r.name); return x.length && w.length && (x.every(y => w.includes(y)) || w.every(y => x.includes(y))); }) || null; };
  // ⛔ CCODE-849 (Aevi's P90, F266, F48's family): "in the open" kept the room only when its whole name stood in the setting word for word, so "…at the foot of the sealed
  // slot in the rock", on the hillside, lost "the sealed slot on the hillside" at every reopening. Every word of its name there is the test the next branch already uses.
  if (said !== undefined) { if (!said) return room && (inText(roomPlain(room.name)) || roomWords(room.name).every(inText)) ? room : null; const r = of(said); return r || (room && roomPlain(room.name) === roomPlain(said) ? room : null); }
  if (!String(setting || "").trim()) return room || null;
  if (room && (inText(roomPlain(room.name)) || roomWords(room.name).every(inText))) return room;
  if (room && leftTheRoom(setting, room.name)) return null;
  if (!room) return null;   // the setting alone puts nobody in a room: entering one is a step the story takes
  if (roomWords(room.name).some(w => w.length > 3 && !A_SPOT.test(w) && inText(w))) return room;   // CCODE-839 (F48 again): "the quiet wall of the Public Arcade… a row of low desks" is still the Ledger Desks, and a reload said the arcade
  const other = list.filter(r => r.slug !== room.slug && roomWords(r.name).length > 1 && roomWords(r.name).every(inText)).sort((a, b) => roomWords(b.name).length - roomWords(a.name).length)[0];
  if (other) return other;
  const opens = ` ${roomPlain(String(setting).replace(/^\s*(?:indoors|inside)\s*[,.;:—]\s*/i, "").split(/[,.;:—]/)[0])} `;   // CCODE-851: "Indoors, in the inn's common room" opens in the inn
  return A_SPOT.test(opens) && !roomWords(room.name).some(w => opens.includes(` ${w} `)) ? null : room;
}

/** ⛔ CCODE-749 (Aevi's F41, F48) — THE TELLING WENT SOMEWHERE AND THE HEADER DID NOT. A scene whose setting names a recorded place other than the one
 *  on the header: the narrator is asked to settle it next beat. Null when the setting also names where they are, or anywhere that holds it.
 *  ⛔ CCODE-811: A NAME HAS A CAPITAL. "At the foot of the lower switchback" had the narrator asked every turn whether Vell had gone to Switchback, with the op that would take her there; so did "the wayhouse",
 *  "root-ridges crossing at intervals", "light thinning through the window" and "where Branch has stopped". */
export function placeSlip(setting, hereId, locations = {}) {
  const hay = String(setting || "").toLowerCase(), here = locations?.[hereId];
  if (!hay || !here) return null;
  const part = l => [...placeNamesOf(l), ...String(l?.name || "").toLowerCase().split(/\s+[—–-]\s+/)].map(s => s.replace(/^the\s+/, "").trim()).filter(n => n.length > 4);
  const near = new Set([hereId, here.parentId, here.parent, here.communityId].filter(Boolean)), text = String(setting);
  const named = n => { for (let i = hay.indexOf(n); i >= 0; i = hay.indexOf(n, i + 1)) if (text[i] !== hay[i] && wholeWordIn(hay.slice(Math.max(0, i - 1), i + n.length + 1), n)) return true; return false; };
  if (part(here).some(n => wholeWordIn(hay, n))) return null;
  let best = null, len = 0;
  for (const [id, l] of Object.entries(locations)) {
    if (near.has(id) || l?.parentId === hereId || l?.parent === hereId) continue;
    const whole = String(l?.name || "").toLowerCase().replace(/^the\s+/, "").trim();
    const hit = Math.max(0, ...part(l).filter(named).map(n => n.length));
    if (hit > len && (named(whole) || part(l).filter(n => n !== whole).every(named))) { best = { id, name: l.name }; len = hit; }
  }
  return best;
}

export function departureGateFor(travelIntent, character, locations) {
  if (!travelIntent || (!travelIntent.destId && !travelIntent.ref)) return null; // not a travel intent
  const here = locations?.[character?.currentLocationId];
  const there = travelIntent.destId ? locations?.[travelIntent.destId] : null;
  const fromRegion = here?.regionId || here?.region || null;
  const toRegion = there?.regionId || there?.region || null;
  const destName = travelIntent.name || there?.name || travelIntent.ref || "there";
  const pretty = (r) => String(r).replace(/_/g, " ");
  const ask = (act, cost) => ({
    kind: "departure", act, cost,
    options: [{ id: "go", label: `Take the road to ${destName}` }, { id: "stay", label: "Stay here for now" }],
    default: "stay"
  });

  // §4.2 FAIL CLOSED — origin or destination the engine cannot resolve is a reason to ASK, not to skip
  // asking. Name what it could not pin down, so the choice is honest rather than a silent relocation.
  if (!there || !fromRegion || !toRegion) {
    return ask(
      `Set out for ${destName}? ${!there ? "The way there isn't certain from here" : "where you stand isn't fixed on the map"} — leaving is a real journey, so it is yours to choose.`,
      "Travel takes hours on the road, and the scene here ends."
    );
  }

  // §5 same-region travel is still travel. The CONSEQUENTIAL test lives in isConsequentialMove
  // (CCODE-158) so this gate and the moveTo applier share one definition of a real departure.
  const crossing = fromRegion !== toRegion;
  if (!isConsequentialMove(character?.currentLocationId, travelIntent.destId, locations)) return null;

  return ask(
    crossing
      ? `${destName} lies in ${pretty(toRegion)} — beyond ${pretty(fromRegion)}. Set out?`
      : `${destName} is a journey from here, not a step across the room. Set out?`,
    "Leaving is a real journey: hours on the road, and the scene here ends."
  );
}

/** PURE. Validate a GM-emitted offerIntent op (the fiction-recognized cases the
 *  engine's declared-ability gates can't see — a strangling in freetext, a
 *  point-of-no-return the GM names). Repair-not-wish discipline: bad shape → null
 *  (no gate), never a guessed gate. */
export function sanitizeOfferIntent(raw) {
  if (!raw || typeof raw !== "object") return null;
  const kind = INTENT_KINDS.includes(raw.kind) ? raw.kind : null;
  if (!kind) return null;
  const options = (Array.isArray(raw.options) ? raw.options : [])
    .filter(o => o && o.id && o.label)
    .slice(0, 4)
    .map(o => ({ id: String(o.id).slice(0, 40), label: String(o.label).slice(0, 120) }));
  if (options.length < 2) return null;
  const def = options.some(o => o.id === raw.default) ? raw.default : options[options.length - 1].id;
  return {
    kind,
    act: String(raw.act || "").slice(0, 300) || "Something with real cost is about to happen.",
    cost: String(raw.cost || "").slice(0, 300),
    options,
    default: def,
    fromGM: true
  };
}

/** PURE. The directive the GM receives once an intent is confirmed — appended to
 *  the resolution so narration honors the choice. */
export function intentNoteFor(gate, optionId) {
  const opt = (gate?.options || []).find(o => o.id === optionId);
  const label = opt?.label || optionId;
  if (gate?.kind === "harm") {
    return optionId === "lethal"
      ? `INTENT CONFIRMED — LETHAL: the player chose to kill ("${label}"). The blow may end the target; narrate honestly at the rating, and record the death's weight.`
      : `INTENT CONFIRMED — SUBDUE: the player chose to spare ("${label}"). The target SURVIVES this beat — put them down, not out; no narration may kill them.`;
  }
  return `INTENT CONFIRMED: the player chose "${label}". Proceed within that choice — nothing else was decided for them.`;
}

/** PURE. Split a turn's ledger events into {pass, hold}: impactsLocal events
 *  reach ANOTHER player's area, so they wait in escrow for the player's confirm
 *  (SNG-145 trigger 3). Ordinary events pass straight through. */
export function splitLedgerEvents(events) {
  const pass = [], hold = [];
  for (const e of events || []) (reachesBeyond(e) ? hold : pass).push(e);
  return { pass, hold };
}
/** ⛔ CCODE-974 (Aevi's P171): "🌍 This would reach beyond you" came for a name left at a door as surety for a horse. The card is for what somebody else would
 *  notice. True when the storyteller marked it (`true`, or "true" said as words), unless what it says is an ordinary deal (a promise, hire, purchase, loan,
 *  debt, surety) with nothing broken, loosed or killed in it: a broken bridge still reaches. Pure. */
const A_DEAL = /\b(?:promis\w*|hire[sd]?|hiring|rent(?:s|ed)?|bought|buys?|purchas\w*|sold|sells?|paid|pays?|loan\w*|lent|lend\w*|borrow\w*|surety|pledge[sd]?|deposit\w*|bargain\w*|deal|debt\w*|owe[sd]?|wages?|fee|fare|left (?:her|his|their|a|my) name)\b/i;
const A_CHANGE = /\b(?:broke|broken|break[s]?|destroy\w*|burn\w*|kill\w*|slain|slew|dead|death|died|collaps\w*|flood\w*|plague\w*|war|warband|army|crown\w*|overthr\w*|toppl\w*|ruin\w*|razed|freed|loosed|unleash\w*|curse[sd]?|blight\w*|fell|fallen|drained|poison\w*|closed|sealed|unsealed|opened the|bridge|siege)\b/i;
export function reachesBeyond(e) {
  if (!e || !(e.impactsLocal === true || e.impactsLocal === "true")) return false;
  const what = String(e.what || "");
  return !(A_DEAL.test(what) && !A_CHANGE.test(what));
}
