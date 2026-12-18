// hungers.js — CCODE-1115, 1116 · THE FAIR HUNGERS (Aevi's Q53, `po/SPEC_fair_hungers.md` session (a), part 1; Erik 12-17 13:41 and 13:50).
// Some people in the world are not people. They look like the loveliest person in the room, they are kind and useful, and they lie, to walk the character somewhere they can
// be robbed, owed, cut off or hurt, because they are hungry and can't stop. A careful player catches them by noticing what doesn't fit.
//
// ⛔ THE HIDDEN BLOCK NEVER RIDES ON A PERSON'S RECORD (CCode's point 2). It lives in a store only the storyteller's block reads: `CONTENT.hungers` for the authored ones
//  (`lore/fair_hungers.json`, by the id of the person it belongs to), `character.hungers[id].block` for one made in play. So no card, page, codex, seat or canon line can print it: there is nothing on the record to print.
// ⛔ THE TELLS ARE FIXED WHEN THE HUNGER IS MADE (point 1, §1). A telling shows one by its NUMBER (`hungerOps`), never a new seam; one not on the list is refused.
// ⛔ THE LADDER IS A RECORD, NOT PROSE (point 3). Where they stand with THIS player is the player's own (`character.hungerSeen`); a refuted claim of theirs drops it a rung.

import { smartClamp } from "./namematch.js";   // CCODE-1124: prose is cut on a word, never mid-word
const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const plain = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export const HUNGER = { ladder: ["help", "owe", "rescue", "isolate", "lure"], tellsMin: 3, tellsMax: 5, trustMost: 10, rate: 1 / 40 };   // rate: CCODE-1120, one minted person in forty (Aevi 17:2x; Erik's to change, `rules.fairHungers.rate`)
/** ⛔ CCODE-1116 (Fable's N1): HOW FAR THE PLAYER TRUSTS THEM, from deeds, the way regard is (and regard is the other way round: what somebody thinks of the player). */
export const TRUST_DEEDS = { up: ["help accepted", "a debt taken", "a secret told", "followed somewhere"], down: ["a claim refuted", "a tell named", "a refusal"] };

/** "Oren, under-archivist on the night shift" → "Oren": the name the mask goes by. Pure. */
export const maskName = (mask) => String(mask || "").split(/,|;| who | - | — /)[0].trim();
/** A hidden block, held to its shape: the ladder its own (or the default), the tells as written, three to five. Null when it isn't one. Pure. */
export function blockOf(h) {
  if (!h || typeof h !== "object" || !h.mask || !arr(h.tells).length) return null;
  const order = arr(h.ladder?.order).filter(r => HUNGER.ladder.includes(r)), tells = arr(h.tells).map(String).slice(0, HUNGER.tellsMax);
  return { kind: h.kind || null, mask: String(h.mask), nature: h.nature || "", feeds: h.feeds || "", lure: h.lure || "", tells, satisfiedBy: arr(h.satisfied_by || h.satisfiedBy),
    ladder: order.length ? order : HUNGER.ladder, startsAt: HUNGER.ladder.includes(h.ladder?.at) ? h.ladder.at : (order[0] || "help") };
}
/** A person's id from their name. Pure. */
export const idOfName = (name) => String(name || "").toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "");
/** ⛔ CCODE-1120 (Aevi's answer 1, 17:2x): THE LEGEND'S TWO FACES. The person the player meets is the mask (`hunger.maskPerson`): its name, role, look, voice, knowledge and
 *  temper, at the legend's home, as plain a person as any. Nothing of what it is goes on the record. Pure. */
export function maskPersonRecord(legend, mp, { domains = null } = {}) {
  if (!mp?.name) return null;
  return { schemaVersion: 1, id: idOfName(mp.name), name: mp.name, role: mp.role || "", homeLocation: legend.homeLocation || null, tier: "notable", people: "human", spectrum: {}, fears: [], domains: mp.domains || domains || { primary: "valleyfolk" },
    ...(mp.sex ? { sex: mp.sex } : {}), ...(mp.gender ? { gender: mp.gender } : {}), ...(mp.pronouns ? { pronouns: mp.pronouns } : {}),   // CCODE-1127: a portrait draws the body from `sex`
    ...(mp.appearance ? { appearance: mp.appearance, description: mp.appearance } : {}), ...(mp.voiceHints ? { voiceHints: mp.voiceHints } : {}), ...(Array.isArray(mp.knowledge) ? { knowledge: mp.knowledge } : {}),
    ...(mp.personality ? { personality: mp.personality } : {}), ...(mp.imagePrompt ? { imagePrompt: mp.imagePrompt } : {}), ...(mp.placing ? { placing: mp.placing } : {}), ...(Array.isArray(mp.personalVerbs) ? { personalVerbs: mp.personalVerbs } : {}) };
}
/** Loads the authored ones (`lore/fair_hungers.json`): the doc, and each notable's hidden block in its own store, by the id of the person it belongs to. ⛔ The loader writes
 *  no notable: one is met when its record (authored in `npcs/`) exists. The legend's mask is the one person it makes, from `maskPerson` (CCODE-1120). Changes `content`; returns how many. */
export function installHungers(content, doc) {
  if (!content || !doc || typeof doc !== "object") return 0;
  content.fairHungers = doc; content.hungers = content.hungers || {}; content.npcs = content.npcs || {};
  let n = 0;
  // their crafts are those of the people already written at their home (the most common there), so nothing about them is invented here
  const L = doc.legend, homeFolk = Object.values(content.npcs).filter(n => n?.homeLocation && n.homeLocation === L?.homeLocation && n.domains?.primary).map(n => n.domains.primary);
  const most = homeFolk.sort((a, b) => homeFolk.filter(x => x === b).length - homeFolk.filter(x => x === a).length)[0] || null;
  const lb = blockOf(L?.hunger), mp = maskPersonRecord(L || {}, L?.hunger?.maskPerson, { domains: most ? { primary: most } : null });
  if (lb && mp) {   // CCODE-1120: the legend wears a person; the block is theirs, and says whose legend it is and what a full reveal shows
    content.hungers[mp.id] = { ...lb, authored: true, legendId: L.id, ...(L.hunger.reveal ? { reveal: String(L.hunger.reveal) } : {}) };
    if (!content.npcs[mp.id]) content.npcs[mp.id] = mp;
    n++;
  }
  for (const x of arr(doc.notables)) {
    const b = blockOf(x.hunger); if (!x?.id || !b) continue;
    content.hungers[x.id] = { ...b, authored: true, ...(x.localName ? { localName: String(x.localName) } : {}) };
    n++;
  }
  return n;
}

/** The hidden block for somebody, from wherever it is kept. Pure. */
export function hungerOf(content, character, id) { return (id && (content?.hungers?.[id] || character?.hungers?.[id]?.block)) || null; }
/** Where they stand with this player: their rung and the tells shown so far. Made the first time they are asked for. Changes `character`. */
export function seenOf(character, id, block) {
  const all = character.hungerSeen = character.hungerSeen && typeof character.hungerSeen === "object" ? character.hungerSeen : {};
  return (all[id] = all[id] || { rung: block?.startsAt || "help", at: Math.max(0, (block?.ladder || []).indexOf(block?.startsAt)), shown: [], back: 0, trust: 0, deeds: [] });
}
/** Who here is one: by the names the scene has, against the people on record and the authored ones. Pure: a prompt is never what changes a save. */
export function hungersHere(character, content, names = []) {
  const want = new Set(arr(names).map(plain)), out = [];
  const pool = [...Object.values(character?.npcRegistry || {}), ...Object.values(content?.npcs || {})];
  for (const p of pool) {
    if (!p?.id || out.some(o => o.id === p.id)) continue;
    const b = hungerOf(content, character, p.id); if (!b) continue;
    if (![p.name, maskName(b.mask), ...(p.aliases || [])].some(n => n && want.has(plain(n)))) continue;
    out.push({ id: p.id, name: p.name || maskName(b.mask), block: b, seen: character?.hungerSeen?.[p.id] || { rung: b.startsAt, at: Math.max(0, b.ladder.indexOf(b.startsAt)), shown: [], back: 0, trust: 0, deeds: [] } });
  }
  return out;
}

/** ⛔ THE STORYTELLER'S BLOCK, for one who is here: what they are, what they want, where they stand on their ladder with this player, the tells by number and which have
 *  shown, and how to say so. GM-only, and only when one is in the scene, so nobody else's prompt changes. Null when there is none. Pure. */
export function hungerForGM(here = [], you = "the character") {
  if (!here.length) return null;
  const one = ({ id, name, block: b, seen }) => [
    `${name} [${id}] IS NOT WHAT THEY SEEM. To ${you} and everyone else they are ${b.mask}. They are ${b.nature || "something that wears a person"}.${b.localName ? ` Where they are feared, people speak of ${b.localName}, never knowing it is them.` : ""}`,
    `- What they hunger for, and can't stop: ${b.feeds}`,
    `- Where they mean to walk ${you}: ${b.lure}`,
    `- Their ladder, in their own order: ${b.ladder.join(" → ")}. With ${you} they are at: ${seen.rung}. Help is useful and charming; owe piles it into a debt; rescue saves ${you} from a danger they arranged; isolate works on ${you}'s companions; lure is the place and the time.`,
    `- THE TELLS, fixed and the only ones: ${b.tells.map((t, i) => `(${i + 1}) ${t}`).join(" ")}${seen.shown.length ? `. Shown to ${you} so far: ${seen.shown.map(n => `(${n})`).join(", ")}` : `. None shown to ${you} yet`}.${nextTell(b, seen) ? ` A craft that sees through people, used on them and won, shows (${nextTell(b, seen)}), the first not yet shown, and never what they are.` : b.reveal ? ` Every tell has shown: a craft that sees through people, used on them and won, shows it whole: ${b.reveal}` : ""}`,   // reveal: CCODE-1120
    `- How far ${you} trusts them: ${Number(seen.trust) || 0}${arr(seen.deeds).length ? ` (${arr(seen.deeds).slice(-3).join("; ")})` : ""}. Trust is their food: they can climb no further than one rung past it, so from here they can reach ${b.ladder[Math.min(b.ladder.length - 1, Math.max(0, Number(seen.trust) || 0) + 1)]} and no higher.`,
    b.satisfiedBy.length ? `- What else would feed them, if anyone found out (never offered by you): ${b.satisfiedBy.join("; ")}` : null,
    seen.turned ? `- ⛔ TURNED with ${you}: ${seen.turned.as} (${seen.turned.how}). They don't lure ${you} now, and regard may climb honestly; the hunger is still theirs: they may slip, may ask for more, others may hunt them, and the town may not forgive ${you} for walking with them.` : null,   // CCODE-1124
  ].filter(Boolean).join("\n");
  return `${here.map(one).join("\n\n")}
HOW TO TELL THEM: they are lovely by the local idea of lovely, kind and useful, a step ahead of what ${you} needs. Never say what they are, never narrate that they lie, and never have them make a villain's speech. Show a tell only as what a careful eye could catch, and not every time; never a seam that isn't on the list. Most of what their mask says is true, or what they believe: a claim of that kind has "speakerBelieves": true. Only their few bare lies carry "truth": "false" and "speakerBelieves": false, so a craft that reads lies finds only those. When ${you} sees through a rung (a claim refuted, a tell named aloud, a refusal), they drop back a rung and try another way. Trust is their food: the more ${you} believes them, the further they get.
Emit "hungerOps": [{"who": "their id", "rung": "the rung they are on after this beat", "tell": the number of a tell this telling showed, or null, "trust": "up, down or null", "why": "the deed that moved ${you}'s trust: ${[...TRUST_DEEDS.up, ...TRUST_DEEDS.down].join(", ")}"}] whenever a rung moved, a tell showed, or ${you} trusted them more or less by a deed. If ${you} offers what else would feed them, add "turn": "fed, bargain or ally" and "how": what was offered. If ${you} reached their lure unprepared, add "lured": {"cost": "${LOSSES.join(", ")}", "what": "what was lost", "wayBack": "for a memory, how it could be found again"}: it costs, and play goes on.`;
}

/* ═════ ⛔ CCODE-1124 (Aevi's Q53, session (b) part 1; spec §3–§4) — TURNING, AND WHAT LOSING COSTS. A player who finds what else would feed one and offers it turns it:
 *  FED (it stops luring them), a BARGAIN, or an ALLY that keeps its nature. Only an offer that is one of its `satisfiedBy` turns it, and the record keeps the change with
 *  its how, never a silent rewrite. Reaching the lure unprepared costs something real and recoverable (§3): a purse, a debt with teeth, a companion's trust, a MEMORY, a
 *  wound. A memory taken is written into the record as gone, with a way back to find, and the storyteller never lets them recall it until it is found. ═════ */
export const TURNS = ["fed", "bargain", "ally"], LOSSES = ["purse", "debt", "trust", "memory", "wound"];
const words = (t) => new Set(plain(t).split(" ").filter(w => w.length > 3));
/** Whether an offer is one of what satisfies them: half the words of one of its lines, four letters or more, are in it. Pure. */
export function satisfies(block, offer) { const o = words(offer); return arr(block?.satisfiedBy).some(line => { const l = [...words(line)]; return l.length && l.filter(w => o.has(w) || [...o].some(x => x.startsWith(w.slice(0, 5)))).length / l.length >= 0.5; }); }
/** The first tell not yet shown to this player, by number; null when every one has shown. Pure. */
export function nextTell(block, seen) { for (let i = 1; i <= arr(block?.tells).length; i++) if (!arr(seen?.shown).includes(i)) return i; return null; }
/** ⛔ CCODE-1116 (N1): trust moved by one deed, one step, between 0 and `trustMost`. Changes `s`; returns the step taken. */
function trustBy(s, dir, why) {
  const d = dir === "up" ? 1 : dir === "down" ? -1 : 0; if (!d) return 0;
  const was = Number(s.trust) || 0; s.trust = Math.max(0, Math.min(HUNGER.trustMost, was + d)); s.deeds = [...arr(s.deeds), `${d > 0 ? "+" : "−"} ${smartClamp(String(why || (d > 0 ? "trusted" : "doubted")), 60)}`].slice(-6);
  return s.trust - was;
}
/** The storyteller's `hungerOps`, kept: a rung only from their ladder and no further than one past the player's trust, a tell only by a number on their list, and trust by a
 *  deed, one step. Changes `character`; returns `{ kept, refused }`. */
export function applyHungerOps(character, content, ops = [], { day = null } = {}) {
  const kept = [], refused = [];
  for (const o of arr(ops)) {
    const pool = [...Object.values(character?.npcRegistry || {}), ...Object.values(content?.npcs || {})];
    const p = pool.find(x => x?.id === o.who) || pool.find(x => plain(x?.name) && plain(x.name) === plain(o.who));
    const b = p ? hungerOf(content, character, p.id) : null;
    if (!b) { refused.push({ who: o.who, why: "nobody by that id is one" }); continue; }
    const s = seenOf(character, p.id, b), rung = String(o.rung || "").toLowerCase().trim(), tell = o.tell == null || o.tell === "" ? null : Number(o.tell);
    // ⛔ CCODE-1124 (§4): TURNED, only by an offer that is one of what feeds them some other way; kept with its how
    const turn = String(o.turn || "").toLowerCase().trim();
    if (turn) {
      if (!TURNS.includes(turn)) refused.push({ who: p.id, why: `"${turn}" isn't fed, bargain or ally` });
      else if (!satisfies(b, o.how)) refused.push({ who: p.id, why: `that offer ("${smartClamp(String(o.how || ""), 80)}") isn't one of what feeds them some other way; a turn needs one` });
      else { s.turned = { as: turn, how: smartClamp(String(o.how), 200), day }; s.changes = [...arr(s.changes), { what: `turned: ${turn}`, how: smartClamp(String(o.how), 200), day }].slice(-8); kept.push({ who: p.id, turned: turn }); }
    }
    // ⛔ CCODE-1124 (§3): REACHED THE LURE. What it cost is kept; a memory goes into the record as gone, with its way back
    const lost = o.lured && typeof o.lured === "object" ? o.lured : null;
    if (lost) {
      const cost = String(lost.cost || "").toLowerCase().trim();
      if (!LOSSES.includes(cost)) refused.push({ who: p.id, why: `a lure costs ${LOSSES.join(", ")}; "${cost}" isn't one` });
      else if (cost === "memory" && !(lost.what && lost.wayBack)) refused.push({ who: p.id, why: "a memory taken needs what it was of and a way back to find" });
      else {
        s.lured = [...arr(s.lured), { cost, what: smartClamp(String(lost.what || ""), 160), day }].slice(-4); kept.push({ who: p.id, lured: cost });
        if (cost === "memory") character.memoriesTaken = [...arr(character.memoriesTaken), { of: smartClamp(String(lost.what), 160), by: p.id, wayBack: smartClamp(String(lost.wayBack), 200), day }];
      }
    }
    if (o.found === true || /^true$/i.test(String(o.found ?? ""))) { const m = arr(character.memoriesTaken).find(x => x.by === p.id && !x.found); if (m) { m.found = { day }; kept.push({ who: p.id, found: m.of }); } }
    const moved = trustBy(s, String(o.trust || "").toLowerCase().trim(), o.why); if (moved) kept.push({ who: p.id, trust: s.trust });
    const cur = Number.isInteger(s.at) ? s.at : Math.max(0, b.ladder.indexOf(s.rung));
    let to = rung ? b.ladder.indexOf(rung, cur) : -1; if (rung && to < 0) to = b.ladder.indexOf(rung);
    if (rung && to < 0) refused.push({ who: p.id, why: `"${rung}" isn't on their ladder (${b.ladder.join(", ")})` });
    else if (rung && to > cur && s.turned) refused.push({ who: p.id, why: `they are ${s.turned.as === "ally" ? "an ally" : s.turned.as} with ${character?.name || "the character"} now, and don't lure them` });   // CCODE-1124
    else if (rung && to > cur && to > (Number(s.trust) || 0) + 1) refused.push({ who: p.id, why: `they can't reach ${rung} yet: ${character?.name || "the character"} trusts them ${Number(s.trust) || 0}, and they climb no further than one rung past it` });
    else if (rung && to !== cur) { s.rung = rung; s.at = to; s.day = day; kept.push({ who: p.id, rung }); }
    if (tell != null) {
      if (!Number.isInteger(tell) || tell < 1 || tell > b.tells.length) refused.push({ who: p.id, why: `tell ${o.tell} isn't one of theirs (1 to ${b.tells.length}); a seam is never made up` });
      else if (!s.shown.includes(tell)) { s.shown = [...s.shown, tell]; kept.push({ who: p.id, tell }); }
    }
  }
  return { kept, refused };
}
/** ⛔ SEEN THROUGH (§2): a refuted or exposed claim of theirs drops them a rung, once for each claim. Changes `character`; returns who dropped. */
export function seenThrough(character, content, updates = [], { day = null } = {}) {
  const dropped = [];
  for (const u of arr(updates)) {
    if (!/^(?:refute|expose)$/.test(String(u?.op || ""))) continue;
    const f = arr(character?.establishedFacts).find(x => x?.id && String(x.id) === String(u.id || "").trim().toLowerCase());
    if (!f || !/^(?:refuted|exposed)$/.test(f.status || "") || f.hungerBack) continue;
    const b = hungerOf(content, character, f.saidBy); if (!b) continue;
    const s = seenOf(character, f.saidBy, b), i = Number.isInteger(s.at) ? s.at : b.ladder.indexOf(s.rung);
    f.hungerBack = true; s.back = (Number(s.back) || 0) + 1; trustBy(s, "down", "a claim refuted");   // CCODE-1116 (N1): a claim refuted is trust lost, too
    if (i > 0) { s.at = i - 1; s.rung = b.ladder[i - 1]; s.day = day; }
    dropped.push({ who: f.saidBy, rung: s.rung });
  }
  return dropped;
}

/* ═════ ⛔ CCODE-1120 (Aevi's answers 2 and 3, 17:2x) — ONE MADE IN PLAY, AND ONE MONSTER IN EVERY GAME. At the one place a person is minted (`generate`), one in forty
 *  (`rules.fairHungers.rate`) is a Fair Hunger: its kind, three or four tells and a lure drawn from the kind's pools and FIXED there, as an authored one's are, so a tell can
 *  point at the lure only because the lure was decided first. The draw is seeded by the person's id, so the same person is the same in every game. The block goes in the
 *  character's store, never on the record, and to the shared `world/hungers/valley.json`. ═════ */
export const HUNGERS_FILE = "world/hungers/valley.json";
const seeded = (key) => { let h = 2166136261; for (const ch of String(key)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h / 4294967296; };
const draw = (list, key, n) => { const pool = arr(list).map(String), out = []; let i = 0; while (out.length < Math.min(n, pool.length) && i < 50) { const x = pool[Math.floor(seeded(`${key}|${i++}`) * pool.length)]; if (!out.includes(x)) out.push(x); } return out; };
/** The hidden block for a person just minted, or null (most are not). Pure: the same id draws the same in every game. */
export function mintHunger(entity, id, doc, { rate = HUNGER.rate } = {}) {
  const r = Number.isFinite(Number(rate)) ? Number(rate) : HUNGER.rate, kinds = Object.keys(doc?.kinds || {}).filter(k => !k.startsWith("_") && doc.kinds[k]?.tell_pool);
  if (!id || !entity?.name || !kinds.length || seeded(`hunger|${id}`) >= r) return null;
  const kind = kinds[Math.floor(seeded(`kind|${id}`) * kinds.length)], k = doc.kinds[kind], tells = draw(k.tell_pool, `tells|${id}`, 3 + (seeded(`n|${id}`) < 0.5 ? 1 : 0));
  const what = doc.naming?.by_hunger?.[kind] || "hunger";
  return blockOf({ kind, mask: `${entity.name}${entity.role ? `, ${String(entity.role).replace(/\.$/, "")}` : ""}`, nature: `a ${String(what).split(/[;(]/)[0].trim()} that wears ${entity.name}`, feeds: k.feeds,
    lure: draw(k.lures, `lure|${id}`, 1)[0] || "a place of their choosing near their home", tells, satisfied_by: k.satisfied_by, ladder: { order: k.ladder, at: arr(k.ladder)[0] } });
}
/** Two copies of the shared blocks made one: the first made stays (a monster is what it was made). Pure. */
export function mergeHungers(a = {}, b = {}) { const out = { ...(b || {}) }; for (const [id, h] of Object.entries(a || {})) if (!out[id]) out[id] = h; return out; }

/** ⛔ CCODE-1124 (§3): WHAT THE CHARACTER HAS LOST, for the storyteller on every beat until it is found: a memory taken, and the way back. Null when nothing is lost. Pure. */
export function takenForGM(character, { names = {} } = {}) {
  const lost = arr(character?.memoriesTaken).filter(m => !m.found), you = character?.name || "the character";
  if (!lost.length) return null;
  return `${lost.map(m => `- ${you} does not remember ${m.of}. It was taken (by ${names[m.by] || "somebody they met"}; never say so). The way back: ${m.wayBack}.`).join("\n")}
Never let ${you} recall it, or find anybody's mention of it ringing true, until they find the way back. When they do, the hungerOps line for whoever took it carries "found": true.`;
}
