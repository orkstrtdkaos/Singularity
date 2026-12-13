// names.js — SNG-182. One name, one home. Everything else resolves it.
//
// Erik: "a variable being called so that it pulls the name once it knows the ID, that way you don't
// have to update a shit ton of prose… most of our entire game here would benefit from using
// functions and variables such as this."
//
// The renames exposed it; the defect is general. IDS ARE STABLE AND NAMES ARE NOT, and every place
// prose spells a name instead of resolving it is a copy that will drift. Measured before building:
// **57 ad-hoc "look the record up by id, take .name, fall back to the id" sites** across app.js and
// engine/ — 52 of them for traditions alone, and the region lookup written out twice verbatim. There
// was no resolver; there were fifty-seven of them.
//
// ANSWERING THE PO'S Q3 — resolution belongs at RENDER/ASSEMBLY, not at content load. Load is
// simpler, but SNG-111's progressive naming is PER-CHARACTER: the same NPC id is "the dock-master"
// to someone who has not learned the name and "Sorel" to someone who has. Baking a name at load
// throws that away permanently. Assembly also happens to be exactly where §2.5 needs it — the model
// is handed resolved names and never sees a token.
//
// NOT a template language (§4). Name resolution only. The moment it grows conditionals it becomes a
// second program nobody can test.

// ⛔ SNG-552 §6 (Aevi) — "EVERY OUTCOME NAMES THE WRONG PLAYER. Cellaceron is the one deciding, so his permanent
// world fact will read 'Silas Weir rewrote the facility's instruction.' On screen today."
//
// ⚑ MEASURED, and the count is not the interesting part — 13 effect strings carry the name, not 5. What matters is
// WHICH: two of the three files record things SILAS ACTUALLY DID (he made the first waygate; he left a second
// unfinished work in his hollow) and those are CANON, correct, and must not be templated away. ⛔ THE LIVE DEFECT IS
// NARROWER AND SHARPER: an UNRESOLVED outcome — the one Cellaceron is standing at — pre-written with another
// player's name, so whoever takes it inherits Silas's history. ⚠️ A blanket fix would have rewritten real history
// into anonymous prose, which is SNG-546's near-miss in different clothes.
//
// ⛑ SO THE ENGINE GAINS THE TOOL AND THE CONTENT STAYS AEVI'S. `{{player:name}}` resolves to whoever is actually
// deciding. A finished outcome keeps its name because the name is the fact; a pending one names the actor.
const KINDS = ["loc", "region", "npc", "tradition", "item", "ability", "player"];

/** Where each kind's records live in the CONTENT bag, and how to read a name off one. Kept as data
 *  so adding a kind is a row, not a branch. */
const SOURCES = {
  loc: (c) => c?.locations || {},
  region: (c) => Object.fromEntries((c?.regions || []).map(r => [r.regionId || r.id, r])),
  npc: (c) => c?.npcs || {},
  tradition: (c) => c?.traditionIndex?.byId || {},
  item: (c) => c?.items || {},
  ability: (c) => c?.abilities || {},
  // ⚠️ THE PLAYER IS NOT IN THE CONTENT BAG — they are the one reading it. This source is deliberately empty and
  // `nameOf` answers the kind before it ever gets here, because a player is per-character state and the whole
  // reason token resolution cannot happen at content load (SNG-111's argument, one kind over).
  player: () => ({})
};

/** The display name for one id. Returns null when the id resolves to nothing — the caller decides
 *  whether that is a loud failure (authored prose) or a quiet fallback (a generated reference). */
export function nameOf(kind, id, content = {}, opts = {}) {
  if (!KINDS.includes(kind) || !id) return null;
  // ⛑ SNG-552 §6: the acting character, by whatever they are actually called. `{{player:name}}` in authored prose
  // becomes the person who took the decision — so an outcome written once reads truly for everyone who reaches it.
  // ⚠️ NULL WHEN THERE IS NO CHARACTER, never a guess and never a placeholder: the caller decides whether an
  // unresolvable token is a loud failure or a quiet fallback, and that judgement is not this function's to make.
  if (kind === "player") return opts.character?.name || null;
  const rec = SOURCES[kind](content)[id];
  if (!rec) return null;
  // SNG-111: a per-character override — what THIS character calls them, if they have learned it.
  // This is why resolution cannot happen at load time.
  const known = opts.character?.npcRegistry?.[id];
  if (kind === "npc" && known && !known.nameUnknown && known.name) return known.name;
  return rec.name || rec.label || null;
}

const TOKEN = /\{\{\s*(\w+)\s*:\s*([\w.-]+)\s*\}\}/g;

/** Replace every `{{kind:id}}` token in a string with the current display name.
 *
 *  An unresolvable token is the `loreRefs` lesson applied in advance: `.filter(Boolean)` swallowed
 *  every miss there and 84 of 95 locations delivered nothing for months. So a miss is NEVER silently
 *  blanked and NEVER shown raw to a player — it is reported to `onMissing` (CI fails on it) and, at
 *  runtime, degrades to the id in a readable form so the sentence still means something.
 */
export function renderNames(text, content = {}, opts = {}) {
  if (typeof text !== "string" || !text.includes("{{")) return text;
  const onMissing = typeof opts.onMissing === "function" ? opts.onMissing : null;
  return text.replace(TOKEN, (raw, kind, id) => {
    const name = nameOf(kind, id, content, opts);
    if (name) return name;
    if (onMissing) onMissing({ kind, id, raw });
    // ⚠️ SNG-552 §6: the id-as-fallback reads as nonsense for a PLAYER token — "{{player:name}} did it" degraded to
    // "name did it". Every other kind's id IS a readable thing ("echo_river_crossing"); a player's is a field label.
    // ⛑ "they" is the least invention available and stays grammatical wherever the sentence put the name.
    if (kind === "player") return "they";
    // readable degradation — never the raw token, never an empty hole
    return String(id).replace(/_/g, " ");
  });
}

/** Every token in a string, for CI and for tooling. Pure. */
export function tokensIn(text) {
  const out = [];
  if (typeof text !== "string") return out;
  for (const m of text.matchAll(TOKEN)) out.push({ kind: m[1], id: m[2], raw: m[0] });
  return out;
}

/** Walk any authored structure and collect its tokens with a path, so a CI failure can say WHERE. */
export function collectTokens(value, path = "") {
  const out = [];
  if (typeof value === "string") { for (const t of tokensIn(value)) out.push({ ...t, path }); return out; }
  if (Array.isArray(value)) { value.forEach((v, i) => out.push(...collectTokens(v, `${path}[${i}]`))); return out; }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) out.push(...collectTokens(v, path ? `${path}.${k}` : k));
  }
  return out;
}

/** Resolve every string in a structure. Used at prompt assembly so the model is handed names and
 *  never token syntax (§2.5), and by any render surface that shows authored prose. */
export function renderNamesDeep(value, content = {}, opts = {}) {
  if (typeof value === "string") return renderNames(value, content, opts);
  if (Array.isArray(value)) return value.map(v => renderNamesDeep(v, content, opts));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = renderNamesDeep(v, content, opts);
    return out;
  }
  return value;
}

export const NAME_KINDS = KINDS;

// ─────────────────────────────────────────────────────────────────────────────
// SNG-431 §1 — ONE NAMER.
//
// Aevi's finding, and it is the whole ticket: *"there is no point in the system where a person gets a
// name."* Three paths mint people and each has its own defensible fallback:
//
//   GM narration → npcRegistry   writes whatever the model put in the field   → "Boy (name unknown)"
//   mintFigure   (worldtick.js)  writes an EPITHET, sets provisional:true      → "the one who outlived
//                                                                                Cinder Vael, the Wright
//                                                                                Who Would Not Stop"
//   backfill.js                  does not name at all
//
// ⚠️ EACH FALLBACK IS RIGHT ON ITS OWN. `mintFigure`'s comment is correct — *"the engine mints the slot
// and the story; naming is authorship"* — and an unnamed person is a legitimate thing for the GM to
// narrate. ⛔ THE GAP IS THAT NOTHING EVER CAME BACK TO AUTHOR, and `worldtick.js` does not import this
// file. So the ask is not three better fallbacks; it is one function all three call.
//
// This is that function. It answers exactly one question — *what goes in the `name` field* — and it has
// three answers, in order:
//   1. The fiction named them. Keep it.
//   2. The WORLD is minting them and pools exist. Draw a name in grain.
//   3. Nobody named them and nothing can. Then the field must not PRETEND to hold a name: keep the
//      descriptive words as a label and set `nameUnknown`, which `nameOf` above already reads and which
//      nothing has ever written. (A reader with no writer — the fourth door, again.)

/** ⛔ THE PLACEHOLDER SHAPE, ONE DEFINITION. This regex is Aevi's gate verbatim, and the writer below and
 *  the test that polices it import the SAME constant — a gate spelling out its own copy of the rule is a
 *  gate that stays green while the writer drifts. */
export const PLACEHOLDER_NAME = /unknown|unnamed|placeholder|\(name/i;

/** ⛔ A ROLE WEARING A NAME FIELD. `PLACEHOLDER_NAME` above catches a model writing the literal word
 *  "unknown" — it does NOT catch the thing the model actually does, which is to put what somebody IS where
 *  their name goes: "Hostel-keeper", "The Messenger", "Waystation morning runner".
 *
 *  ⚠️ MEASURED BEFORE IT WAS BUILT, over all 104 people in the live saves, because a detector that fires on
 *  the wrong rows renames somebody real. Three signals, and the union catches 16 and spares every one of
 *  the actual names — Sister Vreni, Warden Coll, Keeper Ilma, Mara Wells, Pell Ran Marsh all survive:
 *    1. it opens with an article        — "The Stranger", "A Mason"
 *    2. every word of it is in the ROLE — "Hostel-keeper" against "Keeper of the Marchward hostel"
 *    3. a lower-case word mid-name      — "Waystation morning runner", "Redline duelist". A person's name is
 *                                         Title Case throughout; a description is not. Particles are exempt,
 *                                         so "Vessin Tallow-bark" and "Pell Ran Marsh" are safe.
 *  ⛔ AND IT IS NOT `nameIsUnknown` (npcs.js), WHICH ALREADY EXISTS AND MUST NOT BE USED HERE: that one
 *  matches the bare words `warden|keeper|stranger|…`, so it calls "Warden Coll" and "Keeper Ilma" unnamed.
 *  Harmless where it is used — swapping a display label — and ruinous at the door that MINTS a name. PURE. */
const NAME_PARTICLE = new Set(["of", "the", "a", "an", "and", "de", "du", "van", "von", "der", "al", "ap", "bin", "ibn"]);
const nameWords = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/[\s-]+/).filter(w => w.length > 2);
export function looksLikeRole(name, role = "") {
  const n = String(name || "").trim();
  if (!n) return false;
  if (/^(the|a|an)\s+/i.test(n)) return true;
  const words = n.split(/\s+/);
  if (words.length > 1 && words.slice(1).some(w => /^[a-z]/.test(w) && !NAME_PARTICLE.has(w.toLowerCase()))) return true;
  const inRole = new Set(nameWords(role));
  const mine = nameWords(n);
  return mine.length > 0 && inRole.size > 0 && mine.every(w => inRole.has(w));
}

/** ⛔ A NAME THAT LONG IS A SENTENCE (Aevi). Applies to what the ENGINE mints — authored names are
 *  authorship, and three of them are longer on purpose. */
import { givenNamePastTitle, tooLike, asFamily } from "./namematch.js";   // ⛑ SNG-638: ONE definition of "their given name", never a second

export const MINTED_NAME_MAX = 40;

/** The engine's `originKind` vocabulary is not quite the pools' — `vacancy_filled` is the worldtick key,
 *  `vacancy` is the authored one. Mapped here rather than renamed at either end: `vacancy_filled` is also
 *  the key into `personalVerbsByOrigin`, so renaming it would silently empty that pool. */
export const ORIGIN_KIND_ALIAS = { vacancy_filled: "vacancy" };

/** True when this string is a disclaimer — or a ROLE — wearing a name field. ⚠️ `role` is optional and the
 *  test is strictly weaker without it: signal 2 needs something to compare against. Callers that have the
 *  role must pass it, or "Hostel-keeper" reads as a name. */
export function isPlaceholderName(s, role = "") {
  const t = String(s || "").trim();
  return !t || PLACEHOLDER_NAME.test(t) || looksLikeRole(t, role);
}

/** A resolved name as a person would SAY it mid-sentence. Aevi: *"a double article on a raw id, and the id
 *  is shown to a player… must not prepend 'the' to a name that already has one."*
 *
 *  ⚠️ SO IT PREPENDS NOTHING. Names in this world carry their own article or refuse one — "The Ceaseless"
 *  has one, "Millbrook" does not — and a template that supplies the article gets exactly one of the two
 *  wrong. It only lower-cases the leading "The", because "of the Ceaseless" is the authored line and "of
 *  The Ceaseless" is a title dropped into a sentence. `nameOf` is the id half of the same fix. */
export function asSpoken(name) {
  const s = String(name || "").trim();
  if (!s) return "";
  return /^The\s/.test(s) ? `the ${s.slice(4)}` : s;
}

/** What is left of a placeholder once the disclaimer is removed: "Boy (name unknown)" → "Boy",
 *  "Unknown farmer" → "Farmer", "Unknown (east bank traveler)" → "East bank traveler". Falls back to the
 *  role, and only then to a word. Never title-cases past the first letter — this is a LABEL for a person
 *  whose name is unknown, not a name, and "The Boy Sweeping The Cookhouse" is neither. */
function descriptorLabel(raw, role, max) {
  let s = String(raw || "");
  s = s.replace(/\([^)]*\b(?:unknown|unnamed|placeholder)\b[^)]*\)/gi, " "); // a parenthetical that IS the disclaimer
  s = s.replace(/[()[\]]/g, " ");                                            // any bracket left is punctuation
  s = s.replace(/\b(?:name\s+)?(?:unknown|unnamed|placeholder)\b/gi, " ");
  s = s.replace(/\s+/g, " ").replace(/^[\s,;:—–-]+|[\s,;:—–-]+$/g, "").trim();
  const label = s || String(role || "").trim();
  if (!label) return "Someone";
  return (label.charAt(0).toUpperCase() + label.slice(1)).slice(0, max);
}

/** ⛔ SNG-432: A POOL ENTRY IS EITHER A STRING OR `{text, tone}`. Aevi marked all 146 bynames dark/formal/
 *  plain, and this reader filtered on `typeof x === "string"` — so every byname pool read as EMPTY the
 *  moment her content landed and nobody could be named at all. ⚠️ The §1 gates caught it loudly (36 of 36
 *  figures provisional), which is the whole reason they exist. Both shapes are accepted: `given` is still
 *  strings, and a pool authored either way keeps working. */
const entriesOf = (p) => (Array.isArray(p) ? p : []).map(x =>
  typeof x === "string" ? { text: x.trim(), tone: null }
    : (x && typeof x.text === "string" ? { text: x.text.trim(), tone: x.tone || null } : null)
).filter(e => e && e.text);

const poolFor = (pools, group, key) => {
  const g = pools?.[group] || {};
  return entriesOf((key && g[key]) || g._default || []);
};

/** ⛔ SNG-432 — WHICH TONE AN ORIGIN REACHES FOR (Aevi). A survivor is named for what it cost; a successor
 *  holds an office now and the name is half a title; someone who stepped into a gap nobody planned gets
 *  whatever people started calling them. */
const ORIGIN_TONE = { casualty_survivor: "dark", faction_leaderless: "formal", vacancy: "plain" };

/** The want a figure of this origin carries. Aevi: *"`wants` MUST BE A WANT, NOT AN ORIGIN."* Today it
 *  holds the origin sentence, so a figure's stated desire reads "of the the_ceaseless; watched X called
 *  out, and outlived them" — while `origin` sits right there as its own field, already populated. */
export function mintedWants(originKind, pools) {
  const key = ORIGIN_KIND_ALIAS[originKind] || originKind || "_default";
  const w = pools?.wants || {};
  return w[key] || w._default || null;
}

/** Draw a name IN GRAIN from the authored pools: a given name from the figure's own tradition, and a
 *  byname built from that tradition's own craft-words.
 *
 *  ⛔ THE SHAPE IS ERIK'S, and Aevi got it wrong twice before he named it: NAME + THE + SHORT NOUN PHRASE.
 *  No verb, no "who", no clause. *Gandalf the White · Pell the Iron Hammer · Sera Voight the Ashvow.*
 *  THE TEST IS WHETHER IT CAN BE SHOUTED ACROSS A BATTLEFIELD.
 *
 *  Two-part first ("Sera the Ashvow"), which is `_howToUse` exactly. The three-part form — Erik's own
 *  "Silas Weir the Necro-Wright" — is the OVERFLOW, reached only once the two-part space for a tradition
 *  is spent, with the family name drawn from the `_default` given pool (Vail, Holt, Ravel, Dane read as
 *  surnames, and Aevi's own repair is that shape). So collisions ESCALATE rather than collide, and a world
 *  that runs long does not end up with two Sera the Ashvows.
 *
 *  Returns null when the pools cannot supply a name — the caller keeps whatever fallback it had. A namer
 *  that invents out of nothing is the same authorship gap one layer down.
 */
/** ⛑ CCODE-487 — A MIDDLE NAME, WHICH IS NOT ALLOWED TO ECHO EITHER OF THE OTHER TWO. "Anthel Anthel
 *  Vantrel" is not a name, and neither is "Verity Verity". Deterministic in `seed` so the same person minted
 *  twice from the same draw gets the same whole name. Returns "" when the people has no middle pool, and the
 *  name is then two parts — an absent pool is not a defect, it is a people Aevi has not written middles for. */
function middleFor(middles, given, family, seed) {
  if (!middles.length) return "";
  const g = String(given || "").toLowerCase(), f = String(family || "").toLowerCase();
  const start = Math.abs(Math.floor(seed)) % middles.length;
  for (let i = 0; i < middles.length; i++) {
    const m = middles[(start + i) % middles.length].text;
    const lower = String(m).toLowerCase();
    if (lower !== g && lower !== f) return m;
  }
  return "";
}

export function mintedName({ tradition = null, originKind = "_default", pools = null,
                             rng = Math.random, taken = [] } = {}) {
  const givens = poolFor(pools, "given", tradition);
  const bynames = poolFor(pools, "byname", tradition);
  if (!givens.length || !bynames.length) return null;
  // ⛔ CCODE-487 — THE SURNAMES ARE A `family` POOL NOW (SNG-639). They were `given._default` — eight given
  // names doing duty as surnames for the whole world, which is why "Sera Vail" and a second Sera could not be
  // told apart for long. Aevi authored 436 family names across all 27 peoples, so a surname is now
  // TRADITION-CORRECT as well as plentiful: a Marcher is Brandt or Voss, not whatever the default held.
  // ⚠️ AND THE OLD SOURCE IS NOT KEPT AS A FALLBACK. I wrote it that way first — fall back to `given._default`
  // when a people has no family pool — and that is the hack this change exists to remove: borrowing given names
  // as surnames is what put "Sera Vail" and eight shared surnames on the whole world. A people with no family
  // pool now gets an honest two-part name instead of a borrowed one.
  const surnames = poolFor(pools, "family", tradition);
  // ⛑ A MIDDLE NAME IS PART OF A WHOLE NAME AND NOT PART OF WHAT ANYONE SAYS. Erik: "they get a full name,
  // first, middle and last, and/or a title." So it is drawn here and carried on `fullName`; `name` stays what
  // the player HEARS, which is the contract `npcs.js` already documents on the record.
  const middles = poolFor(pools, "middle", tradition);
  const used = new Set((taken || []).map(n => String(n || "").trim().toLowerCase()).filter(Boolean));
  // ⛔ SNG-638 N4 — A WHOLE-NAME CHECK DOES NOT CATCH A GIVEN-NAME COLLISION, and that is the hole. Measured:
  // with "Sera Vail" already in the registry, the wright pool cheerfully minted "Sera the Scaffold" — two
  // Seras, and `used` saw two different strings. Erik: "so they can be distinct."
  // ⛑ AEVI'S §2 RULE IS THE ONE IMPLEMENTED: "a given name may repeat in the world only behind a distinct
  // family name." So a FRESH given name is preferred, and a repeat is allowed only when the second part has
  // not already been paired with that given name.
  // ⚠️ IT MUST BE ALLOWED TO REPEAT, because the pools are small: 5–8 given names a tradition, 67 in the
  // whole world, and sixteen of twenty-seven traditions have no given pool at all and fall through to
  // `_default`'s eight. A hard refusal would run out after eight people and then name nobody.
  const takenGiven = new Set((taken || []).map(n => givenNamePastTitle(n)).filter(Boolean));
  const pairKey = (first, second) => `${String(first || "").toLowerCase()}|${String(second || "").toLowerCase()}`;
  const takenPairs = new Set((taken || []).map(n => {
    const w = String(n || "").trim().split(/\s+/).filter(Boolean);
    return w.length > 1 ? pairKey(givenNamePastTitle(n), w[w.length - 1]) : null;
  }).filter(Boolean));
  const fits = (s) => s.length <= MINTED_NAME_MAX && !used.has(s.toLowerCase());
  const freshGiven = (first) => !takenGiven.has(String(first || "").toLowerCase()) && !tooLike(first, taken || []);   // CCODE-795: and nobody a reader would mix up with somebody (Corv, Corvin)
  const unpaired = (first, second) => !takenPairs.has(pairKey(first, second));
  const key = ORIGIN_KIND_ALIAS[originKind] || originKind || "";
  const salt = String(key).length;
  const gi = Math.floor(rng() * givens.length) + salt;
  const bi = Math.floor(rng() * bynames.length) + salt;
  const si = Math.floor(rng() * surnames.length);
  // ⛔ SNG-432 — THE ORIGIN NOW SHARPENS THE BYNAME, because the tone is marked. It could not before: I said
  // position does not carry it and left the draw unsharpened rather than invent an ordering, and Aevi marked
  // all 146 entries dark/formal/plain in reply.
  //
  // ⚠️ PREFER, NOT REQUIRE — her rule, and the ordering IS the rule: the tone-matching entries of this
  // tradition come first, then the REST OF THE SAME TRADITION. "A tradition-correct name of the wrong tone
  // beats a generic one of the right tone every time: the tradition is who they are, the tone is only how
  // they came to it." Nothing falls through to `_default` while the tradition has any entry at all — and
  // some traditions have only one tone on purpose (churnfolk are all plain, and that is authored, not a gap).
  const rot = (arr, n) => arr.map((_, i) => arr[(((n % arr.length) + arr.length) % arr.length + i) % arr.length]);
  const wantTone = ORIGIN_TONE[key] || null;
  const pref = wantTone ? bynames.filter(b => b.tone === wantTone) : [];
  const rest = wantTone ? bynames.filter(b => b.tone !== wantTone) : bynames;
  const ordered = [...(pref.length ? rot(pref, bi) : []), ...(rest.length ? rot(rest, bi) : [])];
  // ⛔ CCODE-487 — A FAMILY NAME FIRST, AND THE ORDER IS THE WHOLE OF THIS CHANGE. These two blocks used to
  // run the other way round: the two-part form ("Coll the Makefast") was tried first and it ALWAYS fits, so the
  // three-part block below was UNREACHABLE. ⚠️ That meant merging Aevi's 436 family names changed NOTHING for a
  // minted person — the pool was authored, registered, loaded and read by a branch nothing could reach. Measured
  // before this swap: every one of five peoples minted four figures and not one carried a surname.
  // ⛑ AND IT IS WHY ORDINARY PEOPLE HAD NO SURNAME EITHER. `personName` composes the plain name a player hears
  // as given + surname, so with the surname always null the hostel-keeper was "Ravel" and never "Ravel Holt".
  // ⚑ Erik: "When people surface in the future, they get a full name, first, middle and last, and/or a title."
  // The fullest form that fits the cap is the name; the two-part form is the fallback for a people with no family
  // pool, or a byname so long that three parts will not fit — and both passes still try a fresh given name first.
  for (const strict of [true, false]) {
    for (let s = 0; s < surnames.length; s++) {
      const fam = surnames[(si + s) % surnames.length].text;
      for (const by of ordered) {
        for (let g = 0; g < givens.length; g++) {
          const first = givens[(gi + g) % givens.length].text;
          if (first === fam) continue;
          if (strict && !freshGiven(first)) continue;
          if (!strict && !unpaired(first, fam)) continue;
          const cand = `${first} ${fam} ${by.text}`;
          if (fits(cand)) {
            const mid = middleFor(middles, first, fam, si + s);
            return { name: cand, given: first, surname: fam, byname: by.text, tone: by.tone, givenReused: !strict,
              middle: mid, fullName: [first, mid, fam].filter(Boolean).join(" ") };
          }
        }
      }
    }
  }
  // ⛑ AND THE TWO-PART FALLBACK: no family pool for this people, or the whole thing would not fit the cap.
  for (const strict of [true, false]) {
    for (const by of ordered) {
      for (let g = 0; g < givens.length; g++) {
        const first = givens[(gi + g) % givens.length].text;
        if (strict && !freshGiven(first)) continue;
        if (!strict && !unpaired(first, by.text)) continue;
        const cand = `${first} ${by.text}`;
        if (fits(cand)) return { name: cand, given: first, surname: null, byname: by.text, tone: by.tone, givenReused: !strict,
          middle: null, fullName: first };
      }
    }
  }
  return null;   // genuinely exhausted
}

/** CCODE-795 (Aevi's §9, "name them") — NAMES READY FOR SOMEBODY NEW, from the pools of the people of this country, that nobody in the story has and nobody would mix up with one they have. Whoever tells the
 *  story is handed these before they need one, because a name already read can't be taken back. `known` are whole names, `from` is where in the pool to begin (so it isn't the same three every time). A
 *  people's dozen runs out in a long story; the common pool is next, and then there are fewer. Returns `[{ given, family, name }]`. Pure. */
export function offerNames({ pools = null, tradition = null, known = [], n = 3, from = 0 } = {}) {
  const out = [], has = new Set(known.map(x => givenNamePastTitle(x)).filter(Boolean));
  for (const people of [...new Set([tradition, null])]) {
    const givens = poolFor(pools, "given", people), families = poolFor(pools, "family", people);
    for (let i = 0; i < givens.length && out.length < n; i++) {
      const given = givens[(from + i) % givens.length].text, family = families.map((_, j) => families[(from + i * 5 + j) % families.length].text).find(f => !asFamily(`${given} ${f}`, known)) || null;
      if (has.has(given.toLowerCase()) || given === family || out.some(o => o.given === given) || tooLike(given, [...known, ...out.map(o => o.given)])) continue;
      out.push({ given, family, name: [given, family].filter(Boolean).join(" ") });
    }
  }
  return out;
}

/** ⛔ SNG-638 N2 — A FAMILY NAME TO TELL TWO PEOPLE OF THE SAME NAME APART. Draws from the same surname
 *  source `mintedName` uses and refuses a pair that already exists, so a second Maren is never "Maren Vasse"
 *  when the first one is.
 *  ✅ AND THE CONTENT ARRIVED (SNG-639, CCODE-487). The note that stood here said this could only be two parts
 *  because `rules.mintedNames` had no `family` pool and no `middle` pool, so the "surnames" were the eight
 *  entries of `given._default`, reused for the whole world. There are now 436 family names across 27 peoples,
 *  so a surname is drawn from the RIGHT PEOPLE's pool and a completed name is a name that people bears.
 *  ⚠️ AND NOT FROM `given._default` ANY MORE, EVEN AS A FALLBACK: borrowing given names as surnames is the
 *  hack the family pool replaces. With no family pool there is no family name, and the caller is told the name
 *  is a known duplicate — which is honest, where a borrowed surname only looked like an answer.
 *  Returns "" when nothing unpaired is left. PURE. */
export function familyNameFor({ pools = null, tradition = null, given = "", taken = [], rng = Math.random } = {}) {
  const surnames = poolFor(pools, "family", tradition);
  if (!surnames.length) return "";
  const g = String(given || "").toLowerCase();
  const pairs = new Set((taken || []).map(n => {
    const w = String(n || "").trim().split(/\s+/).filter(Boolean);
    return w.length > 1 ? `${givenNamePastTitle(n)}|${w[w.length - 1].toLowerCase()}` : null;
  }).filter(Boolean));
  const start = Math.floor(rng() * surnames.length);
  for (let i = 0; i < surnames.length; i++) {
    const fam = surnames[(start + i) % surnames.length].text;
    if (String(fam).toLowerCase() === g) continue;                  // "Vail Vail" is not a name
    if (pairs.has(`${g}|${String(fam).toLowerCase()}`)) continue;   // that pair is already somebody
    return fam;
  }
  return "";
}

/** ⛔ THE ONE NAMER. Every path that creates a person calls this and takes what it returns.
 *
 *  @param proposed  what the caller already has, if anything — the GM's `name`, or null
 *  @param role      what they are; used only when nobody named them
 *  @param pools     `rules.mintedNames`. Absent, this never invents a name.
 *  @returns {{name:string, nameUnknown:boolean, minted:boolean, byname?:string}}
 */
export function personName({ proposed = "", role = "", pools = null, tradition = null,
                            originKind = "_default", rng = Math.random, taken = [], max = 60,
                            nameNotYetLearned = false } = {}) {
  const raw = String(proposed || "").trim();
  if (raw && !isPlaceholderName(raw, role)) {
    // ⛔ SNG-638 N2 — A BARE GIVEN NAME THAT IS ALREADY SOMEBODY ELSE'S GETS A FAMILY NAME. Erik: "when
    // people surface in the future, they get a full name … so they can be distinct." Aevi's §1 named this
    // line as the reason a one-word name survives: it kept whatever the GM wrote, and "Maren" is legal.
    // ⚠️ ONLY WHEN IT COLLIDES, AND THE ARITHMETIC IS WHY. Her N2 asks for every bare name to be completed
    // unconditionally. Measured first: there is NO `family` pool and NO `middle` pool — the surname source
    // is the EIGHT entries of `given._default`. Completing every one-word name would hand eight surnames to
    // a whole world and produce "Maren Vail", "Aldric Vail", "Renn Vail" — collisions made prettier instead
    // of rarer, and a world that reads as one family. So the completion is spent exactly where distinctness
    // is at stake, and a one-word name nobody else has stays what the fiction called them.
    const oneWord = !/\s/.test(raw);
    const g = oneWord ? givenNamePastTitle(raw) : "";
    const clash = g && (taken || []).some(x => givenNamePastTitle(x) === g);
    if (!clash) return { name: raw.slice(0, max), nameUnknown: false, minted: false };
    const fam = familyNameFor({ pools, tradition, given: g, taken, rng });
    if (fam) {
      // ⛑ CCODE-487: the completed name gets a middle as well, on `fullName` only — what the fiction said
      // aloud stays what the player hears, and the middle is the part of a whole name nobody says.
      const mids = poolFor(pools, "middle", tradition);
      const mid = middleFor(mids, raw, fam, String(raw).length + String(fam).length);
      return { name: `${raw} ${fam}`.slice(0, max), given: raw, surname: fam, middle: mid || undefined,
        fullName: [raw, mid, fam].filter(Boolean).join(" ") || undefined, nameUnknown: false, minted: false, completedWith: fam };
    }
    // ⬜ THE POOL RAN OUT, AND SAYING SO BEATS INVENTING. Eight surnames is eight; the caller is told the
    // name it got is a known duplicate so a surface can ask, rather than a silent second Maren.
    return { name: raw.slice(0, max), nameUnknown: false, minted: false, duplicateGiven: g };
  }
  const m = pools ? mintedName({ tradition, originKind, pools, rng, taken }) : null;
  // ⛔ ERIK'S RULING (CCODE-462): "WHETHER OR NOT THE PC LEARNS THEIR NAME, THEY'LL HAVE ONE." So when the
  // caller says the player has not learned it, the minted name is the person's TRUE name and what the
  // player calls them stays the descriptor — the character does not magically know a stranger's name
  // because the engine invented one. ⛑ `nameUnknown` then means what it has always meant and what
  // `nameOf` already reads, and the existing reveal path moves the true name into `name` when it is earned.
  // ⚠️ Default false, because the other three callers mint PUBLIC figures whose names the world says aloud.
  if (m && nameNotYetLearned) {
    // ⚠️ A BYNAME IS EARNED, AND THIS PERSON HAS NOT EARNED ONE. `mintedName` composes "Ravel the Late
    // Arrival" because it exists to name FIGURES — people the world has started telling stories about. The
    // hostel-keeper you met an hour ago is Ravel, or Ravel Holt; an epithet on them reads as a myth nobody
    // told. ⛑ So the plain name is taken from the parts, and the full one is the fallback when the plain
    // form would collide with somebody already in this registry — uniqueness is what `taken` bought.
    const plain = [m.given, m.surname].filter(Boolean).join(" ").trim();
    const clash = plain && (taken || []).some(x => String(x).toLowerCase() === plain.toLowerCase());
    // ⛑ CCODE-487: and the WHOLE name travels with them even while the player knows none of it — that is
    // Erik's "whether or not the PC learns their name, they'll have one", now with a middle in it.
    return { name: descriptorLabel(raw, role, max), trueName: (plain && !clash ? plain : m.name), byname: m.byname,
      middle: m.middle || undefined, fullName: m.fullName || undefined, nameUnknown: true, minted: true };
  }
  if (m) return { name: m.name, byname: m.byname, middle: m.middle || undefined, fullName: m.fullName || undefined, nameUnknown: false, minted: true };
  return { name: descriptorLabel(raw, role, max), nameUnknown: true, minted: false };
}

/* ═════ SNG-643 §5 · C17 — A WHOLE NAME, AND WHO MAY LEARN IT ═════
 *
 * ✅ ERIK: *"The Unbound might be what everyone refers to them as, but underneath it they have a name — the GM knows
 * it even if it might never be used. There are crafts that use names."*
 *
 * ⛑ THREE RULES DECIDE THE FORM, and they are Aevi's: a PERSON has given/middle/family on `fullName` — including
 * everyone who *became* something, because the lore says Sovereigns are "things that BECAME" and each of them had a
 * name before. A BEING that is not a person has a `trueName` instead, and a Precursor's name IS its nature, so there
 * is nothing under it. And `name` never changes: it stays whatever people say.
 *
 * ⛔ `nameKnown` DECIDES WHO MAY LEARN IT: `world` (people know it) · `few` (scholars, kin, the old) · `gm` (hidden;
 * the GM knows it and name-crafts can reach it). ⚠️ AND A HIDDEN NAME MAY NEVER ENTER `aliases` — Aevi's reason is
 * exact: the player's own speech would match it, and the game would answer to a name they were never told.
 */

/** ⛔ WHAT THIS CHARACTER MAY BE SHOWN of a figure's whole name.
 *
 *  Returns `{ name, whole, kind, known, why }` — `name` is always what people say, `whole` is the whole name ONLY if
 *  this character may see it. ⛑ `whole: null` with a `why` is the common answer and the caller must be able to render
 *  it without guessing: there IS a name, and it is not theirs yet.
 *
 *  ⚠️ `few` IS NOT `world`. It means scholars, kin and the old — not the player by default — so it reads as hidden
 *  until learned, exactly like `gm`. The difference is who can TELL them, which is the fiction's business. PURE. */
export function wholeNameFor(rec, character = null) {
  if (!rec) return { name: null, whole: null, kind: null, known: null, why: "nobody" };
  const spoken = rec.name || rec.id || null;
  const whole = rec.fullName || rec.trueName || null;
  const kind = rec.fullName ? "fullName" : rec.trueName ? "trueName" : null;
  if (!whole) return { name: spoken, whole: null, kind: null, known: null, why: "they have no other name" };
  const known = String(rec.nameKnown || "world");
  const learned = !!(character?.namesKnown && typeof character.namesKnown === "object" && character.namesKnown[rec.id]);
  if (known === "world" || learned) {
    return { name: spoken, whole, kind, known, why: learned && known !== "world" ? "you learned it" : "people know it" };
  }
  return { name: spoken, whole: null, kind, known,
    why: known === "gm" ? "nobody says it, and you have not learned it" : "only scholars, kin and the old know it" };
}

/** ⛑ LEARNING ONE. A name-craft (the Unlit's Veil-received true name, Vessa's trade) or the fiction handing it over.
 *  Returns true only the first time. MUTATES.
 *  ⛔ IT WRITES `namesKnown` AND NOTHING ELSE — never `aliases`, which is the one thing Aevi ruled out by name. */
export function learnWholeName(character, id, { day = null, how = null } = {}) {
  const key = String(id || "");
  if (!character || !key) return false;
  if (!character.namesKnown || typeof character.namesKnown !== "object" || Array.isArray(character.namesKnown)) {
    const was = Array.isArray(character.namesKnown) ? character.namesKnown : [];
    character.namesKnown = {};
    for (const x of was) character.namesKnown[String(x)] = true;   // an older save's array form is kept
  }
  if (character.namesKnown[key]) return false;
  character.namesKnown[key] = { day: Number(day) || null, how: how ? String(how) : null };
  return true;
}

/* ⛔ THERE WAS A `matchableNames` HERE, AND THE WIRING AUDIT WAS RIGHT TO REFUSE IT.
 *
 * It expressed Aevi's rule as a function — "a hidden whole name must not be matchable against the player's own
 * speech" — and had NO CALLER: `findExistingNpc` matches the REGISTRY, where a great figure's AUTHORED `fullName`
 * does not live, so there was nothing for it to guard.
 *
 * ⛑ The rule is kept where it bites instead: §375 asserts over the WHOLE corpus that no `nameKnown: "few"` or
 * `"gm"` figure has its whole name in `aliases`. One statement of a rule, in the place that can enforce it.
 * ⚠️ If a matcher ever reads authored records, it must ask `wholeNameFor` first — that is what this note is for.
 */
