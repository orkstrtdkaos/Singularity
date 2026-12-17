// hungers.js — CCODE-1115 · THE FAIR HUNGERS (Aevi's Q53, `po/SPEC_fair_hungers.md` session (a), part 1; Erik 12-17 13:41 and 13:50).
// Some people in the world are not people. They look like the loveliest person in the room, they are kind and useful, and they lie, to walk the character somewhere they can
// be robbed, owed, cut off or hurt, because they are hungry and can't stop. A careful player catches them by noticing what doesn't fit.
//
// ⛔ THE HIDDEN BLOCK NEVER RIDES ON A PERSON'S RECORD (CCode's point 2). It lives in a store only the storyteller's block reads: `CONTENT.hungers` for the authored ones
//  (`lore/fair_hungers.json`, by the id of the person it belongs to), `character.hungers[id].block` for one made in play. So no card, page, codex, seat or canon line can print it: there is nothing on the record to print.
// ⛔ THE TELLS ARE FIXED WHEN THE HUNGER IS MADE (point 1, §1). A telling shows one by its NUMBER (`hungerOps`), never a new seam; one not on the list is refused.
// ⛔ THE LADDER IS A RECORD, NOT PROSE (point 3). Where they stand with THIS player is the player's own (`character.hungerSeen`); a refuted claim of theirs drops it a rung.

const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const plain = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export const HUNGER = { ladder: ["help", "owe", "rescue", "isolate", "lure"], tellsMin: 3, tellsMax: 5 };

/** "Oren, under-archivist on the night shift" → "Oren": the name the mask goes by. Pure. */
export const maskName = (mask) => String(mask || "").split(/,|;| who | - | — /)[0].trim();
/** A hidden block, held to its shape: the ladder its own (or the default), the tells as written, three to five. Null when it isn't one. Pure. */
export function blockOf(h) {
  if (!h || typeof h !== "object" || !h.mask || !arr(h.tells).length) return null;
  const order = arr(h.ladder?.order).filter(r => HUNGER.ladder.includes(r)), tells = arr(h.tells).map(String).slice(0, HUNGER.tellsMax);
  return { kind: h.kind || null, mask: String(h.mask), nature: h.nature || "", feeds: h.feeds || "", lure: h.lure || "", tells, satisfiedBy: arr(h.satisfied_by || h.satisfiedBy),
    ladder: order.length ? order : HUNGER.ladder, startsAt: HUNGER.ladder.includes(h.ladder?.at) ? h.ladder.at : (order[0] || "help") };
}
/** Loads the authored ones (`lore/fair_hungers.json`): the doc, and each notable's hidden block in its own store, by the id of the person it belongs to. ⛔ The loader writes
 *  no person: a notable is met when a person record of that id exists (authored in `npcs/`), and only then does the block attach. Changes `content`; returns how many. */
export function installHungers(content, doc) {
  if (!content || !doc || typeof doc !== "object") return 0;
  content.fairHungers = doc; content.hungers = content.hungers || {};
  let n = 0;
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
  return (all[id] = all[id] || { rung: block?.startsAt || "help", shown: [], back: 0 });
}
/** Who here is one: by the names the scene has, against the people on record and the authored ones. Pure: a prompt is never what changes a save. */
export function hungersHere(character, content, names = []) {
  const want = new Set(arr(names).map(plain)), out = [];
  const pool = [...Object.values(character?.npcRegistry || {}), ...Object.values(content?.npcs || {})];
  for (const p of pool) {
    if (!p?.id || out.some(o => o.id === p.id)) continue;
    const b = hungerOf(content, character, p.id); if (!b) continue;
    if (![p.name, maskName(b.mask), ...(p.aliases || [])].some(n => n && want.has(plain(n)))) continue;
    out.push({ id: p.id, name: p.name || maskName(b.mask), block: b, seen: character?.hungerSeen?.[p.id] || { rung: b.startsAt, shown: [], back: 0 } });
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
    `- THE TELLS, fixed and the only ones: ${b.tells.map((t, i) => `(${i + 1}) ${t}`).join(" ")}${seen.shown.length ? `. Shown to ${you} so far: ${seen.shown.map(n => `(${n})`).join(", ")}` : `. None shown to ${you} yet`}.`,
    b.satisfiedBy.length ? `- What else would feed them, if anyone found out (never offered by you): ${b.satisfiedBy.join("; ")}` : null,
  ].filter(Boolean).join("\n");
  return `${here.map(one).join("\n\n")}
HOW TO TELL THEM: they are lovely by the local idea of lovely, kind and useful, a step ahead of what ${you} needs. Never say what they are, never narrate that they lie, and never have them make a villain's speech. Show a tell only as what a careful eye could catch, and not every time; never a seam that isn't on the list. What their mask says that matters goes in as a claim with "truth": "false" and "speakerBelieves": false, like anyone's. When ${you} sees through a rung (a claim refuted, a tell named aloud, a refusal), they drop back a rung and try another way. Trust is their food: the more ${you} believes them, the further they get.
Emit "hungerOps": [{"who": "their id", "rung": "the rung they are on after this beat", "tell": the number of a tell this telling showed, or null}] whenever a rung moved or a tell showed.`;
}

/** The storyteller's `hungerOps`, kept: a rung only from their ladder, a tell only by a number on their list. Changes `character`; returns `{ kept, refused }`. */
export function applyHungerOps(character, content, ops = [], { day = null } = {}) {
  const kept = [], refused = [];
  for (const o of arr(ops)) {
    const pool = [...Object.values(character?.npcRegistry || {}), ...Object.values(content?.npcs || {})];
    const p = pool.find(x => x?.id === o.who) || pool.find(x => plain(x?.name) && plain(x.name) === plain(o.who));
    const b = p ? hungerOf(content, character, p.id) : null;
    if (!b) { refused.push({ who: o.who, why: "nobody by that id is one" }); continue; }
    const s = seenOf(character, p.id, b), rung = String(o.rung || "").toLowerCase().trim(), tell = o.tell == null || o.tell === "" ? null : Number(o.tell);
    if (rung && !b.ladder.includes(rung)) refused.push({ who: p.id, why: `"${rung}" isn't on their ladder (${b.ladder.join(", ")})` });
    else if (rung && rung !== s.rung) { s.rung = rung; s.day = day; kept.push({ who: p.id, rung }); }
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
    const s = seenOf(character, f.saidBy, b), i = b.ladder.indexOf(s.rung);
    f.hungerBack = true; s.back = (Number(s.back) || 0) + 1;
    if (i > 0) { s.rung = b.ladder[i - 1]; s.day = day; }
    dropped.push({ who: f.saidBy, rung: s.rung });
  }
  return dropped;
}
