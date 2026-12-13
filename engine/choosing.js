// choosing.js — CCODE-803 · THE CHOICES ARE THE CHARACTER'S OWN THINKING (Aevi's `po/SPEC_aevi_agent_architecture.md`, §14). Erik, 2026-12-13: "The choices presented reflect the character's mind and
// abilities. A physical character would think of physical options of increased challenge because that's what they're good at... an intellectual the opposite."
//
// The rule asked for variety and never said whose: a smith and an archivist in the same doorway were offered the same four. This works out, in code, what this one would reach for: what they are strongest
// in, the crafts most likely to land HERE, what their days are made of, what moves them, what they have no means for, and who beside them might think of something else. The GM writes the list from it.
//
// ⛔ THEIR `tendencies` ARE NOT READ HERE. They count the tags of the choices somebody picked, out of the choices they were offered: on 12-13 fourteen of nineteen characters, a war leader and a warden
// among them, had "cerebral" in their top three. Fed back into the list, that makes everybody more alike. Who they are is in what was written of them.
// ⛔ The list is what they'd think of, never what they may do: anything typed resolves as it always has.

import { smartClamp } from "./namematch.js";

const arr = x => (Array.isArray(x) ? x.filter(Boolean) : []);
const line = s => (/[.!?…"”]$/.test(s) ? s : `${s}.`);
const words = (s, n) => smartClamp(String(s || "").replace(/\s+/g, " ").trim(), n);
const plain = s => String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** After this many turns without an idea from somebody beside them, one is asked for. */
export const IDEA_EVERY = 2;

/** What they are strongest in and weakest in, among the eight. The strongest are the top two, and a third that ties with the second; nobody whose eight are all alike has either. Pure. */
export function strongest(subs) {
  const all = Object.entries(subs || {}).filter(([, v]) => Number.isFinite(Number(v))).map(([k, v]) => [k, Number(v)]).sort((a, b) => b[1] - a[1]);
  if (all.length < 4 || all[0][1] === all.at(-1)[1]) return { strong: [], weak: [] };
  const second = all[1][1], strong = all.filter(([, v], i) => v > all.at(-1)[1] && (i < 2 || (i === 2 && v === second)));
  return { strong, weak: all.slice(-2).filter(([, v]) => v <= strong[0][1] - 2) };
}

/** What this character would think with. `crafts`: the ones they hold, each with the `chance` it has here (null where that can't be told). `beside`: who is with them and could have an idea. Pure. */
export function waysOfThinking(character, { background = null, crafts = [], missing = [], beside = [] } = {}) {
  const bio = character?.bio && typeof character.bio === "object" ? character.bio : {};
  return {
    name: character?.name || "the character", ...strongest(character?.subAttributes),
    best: arr(crafts).filter(c => c.id && Number.isFinite(c.chance)).sort((a, b) => b.chance - a.chance).slice(0, 3),
    work: [background?.name || words(character?.background, 40).replace(/[-_]+/g, " "), words(background?.gmHint || background?.description, 170), words(bio.livelihood, 170)].filter(Boolean),
    moves: words(bio.motivation, 200),
    missing: arr(missing).slice(0, 4), beside: arr(beside).slice(0, 4), due: (Number(character?._ideaAgo) || 0) >= IDEA_EVERY,
  };
}

/** The same, as the GM is told it. Null when there is nothing to say. Pure. */
export function waysForGM(w) {
  if (!w) return null;
  const say = l => l.map(([k, v]) => `${k} ${v}`).join(", ");
  const lines = [
    w.strong.length ? `- GOOD AT: ${say(w.strong)}.${w.weak.length ? ` Poor at: ${say(w.weak)}.` : ""}` : null,
    w.best.length ? `- CRAFTS MOST LIKELY TO LAND HERE: ${w.best.map(c => `${c.name} [${c.id}] ${Math.round(c.chance)} in 100`).join("; ")}.` : null,
    w.work.length ? `- THEIR DAYS ARE MADE OF: ${w.work.map(s => line(s[0].toUpperCase() + s.slice(1))).join(" ")} This work, with nobody against them, is "easy" or "very easy" for them, however fine it is.` : null,
    w.moves ? `- WHAT MOVES THEM: ${line(w.moves)}` : null,
    w.missing.length ? `- NO CRAFT FOR: ${w.missing.join(", ").toLowerCase()}.` : null,
    w.beside.length ? `- BESIDE THEM, and may think of what they wouldn't: ${w.beside.map(b => `${b.name} [${b.id}]`).join(", ")}.${w.due ? " It has been a while: one of this turn's choices is an idea of theirs." : ""}` : null,
  ].filter(Boolean);
  return lines.length ? lines.join("\n") : null;
}

/** Whose idea each choice is, made sure of: "reach", or somebody who is there (by id or by name) with what they say. Anything else is the character's own, and has no mark. Changes the choices; returns how
 *  many are somebody else's and how many a reach. */
export function cleanFrom(choices, beside = []) {
  let theirs = 0, reach = 0;
  for (const c of arr(choices)) {
    const f = plain(c.from), who = f ? arr(beside).find(b => [b.id, b.name, String(b.name).split(/\s+/)[0]].some(x => plain(x) === f)) : null, says = words(c.says, 140).replace(/^["“”]+|["“”]+$/g, "");
    delete c.from; delete c.says;
    if (who) { c.from = { id: who.id, name: who.name }; if (says) c.says = says; theirs++; } else if (f === "reach") { c.from = "reach"; reach++; }
  }
  return { theirs, reach };
}

/** The list that came back, held against who it was for, for the dev report: is it led by what they are good at, is the hardest of it in their own field, and does a companion get a word in? Changes
 *  `character`. Nothing acts on it. */
const BANDS = ["very easy", "easy", "normal", "hard", "very hard"];
export function noteChoices(character, choices, ways, { theirs = 0, reach = 0 } = {}) {
  const own = arr(choices).filter(c => !c.from && !c.encounterId && c.label); if (!character || !arr(choices).length) return null;
  if (arr(ways?.beside).length) character._ideaAgo = theirs ? 0 : (Number(character._ideaAgo) || 0) + 1;
  if (!own.length || !ways?.strong?.length) return null;
  const good = new Set(ways.strong.map(([k]) => k)), crafts = new Set(ways.best.map(c => c.id)), fits = c => good.has(c.subAttribute) || crafts.has(c.abilityId);
  const top = Math.max(...own.map(c => BANDS.indexOf(c.difficulty))), log = character._choiceFit || { turns: 0, choices: 0, fitting: 0, hardestFits: 0, withCompany: 0, theirs: 0, reach: 0 };
  return character._choiceFit = { turns: log.turns + 1, choices: log.choices + own.length, fitting: log.fitting + own.filter(fits).length, hardestFits: log.hardestFits + (top < 0 || own.some(c => BANDS.indexOf(c.difficulty) === top && fits(c)) ? 1 : 0),
    withCompany: log.withCompany + (arr(ways.beside).length ? 1 : 0), theirs: log.theirs + theirs, reach: log.reach + reach };
}
