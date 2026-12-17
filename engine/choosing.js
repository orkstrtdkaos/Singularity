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
import { swayStance } from "./mindheld.js"; // CCODE-808
import { stanceTable, stanceOf } from "./orderofbattle.js";   // one stance, in and out of a fight

const arr = x => (Array.isArray(x) ? x.filter(Boolean) : []);
const line = s => (/[.!?…"”]$/.test(s) ? s : `${s}.`);
const words = (s, n) => smartClamp(String(s || "").replace(/\s+/g, " ").trim(), n);
/** ⛔ CCODE-848 (Aevi, beside F259): what somebody says on a choice stops where a sentence stops. "She has never refused me, but I have…" was cut at 140 characters. Up to about `n`, or a little past it for the end of
 *  the one sentence it is in; only a single endless sentence is cut inside. Pure. */
export function sentencesOf(s, n = 140) {
  const t = String(s || "").replace(/\s+/g, " ").trim(); if (t.length <= n) return t;
  const ends = [...t.matchAll(/[.!?…]["'”’)]*(?=\s|$)/g)].map(m => m.index + m[0].length).filter(e => e >= 12);
  const within = ends.filter(e => e <= n + 30).at(-1), next = ends.find(e => e > n + 30 && e <= n + 80), at = within || next;
  return at ? t.slice(0, at) : words(t, n);
}
const plain = s => String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** After this many turns without an idea from somebody beside them, one is asked for. */
export const IDEA_EVERY = 2;

/** What they are strongest in and weakest in, among the eight. The strongest are the top two with whatever ties with the second; where more than four tie there, only what stands above them, for the first two
 *  of six alike are nothing but the order the sheet is written in. The weakest are found the same way from the bottom. Nobody whose eight are all alike has either. Pure. */
export function strongest(subs) {
  const all = Object.entries(subs || {}).filter(([, v]) => Number.isFinite(Number(v))).map(([k, v]) => [k, Number(v)]).sort((a, b) => b[1] - a[1]);
  if (all.length < 4 || all[0][1] === all.at(-1)[1]) return { strong: [], weak: [] };
  const FEW = 4, top = all[0][1], low = all.at(-1)[1], group = (edge, test) => { const g = all.filter(([, v]) => test(v, edge)); return g.length <= FEW ? g : all.filter(([, v]) => test(v, edge) && v !== edge); };
  return { strong: group(all[1][1], (v, e) => v >= e).filter(([, v]) => v > low), weak: group(all.at(-2)[1], (v, e) => v <= e).filter(([, v]) => v <= top - 2) };
}

/** What this character would think with. `crafts`: the ones they hold, each with the `chance` it has here (null where that can't be told). `beside`: who is with them and could have an idea. Pure. */
export function waysOfThinking(character, { background = null, crafts = [], missing = [], beside = [], day = null, kind = null, hard = -15, pairChance = null } = {}) {
  const bio = character?.bio && typeof character.bio === "object" ? character.bio : {}, lean = leaningNow(character), fresh = freshFrom(crafts, character, { day, kind }), tired = tiredLead(character);
  return {
    lean, fresh, braid: lean.lead === "new" ? untriedPair(crafts, fresh, character, pairChance) : null, tired: tired ? { id: tired, name: arr(crafts).find(c => c.id === tired)?.name || tired } : null,
    name: character?.name || "the character", ...strongest(character?.subAttributes),
    best: arr(crafts).filter(c => c.id && Number.isFinite(c.chance)).sort((a, b) => b.chance - a.chance).slice(0, 3),
    work: [background?.name || words(character?.background, 40).replace(/[-_]+/g, " "), words(background?.gmHint || background?.description, 170), words(bio.livelihood, 170)].filter(Boolean),
    moves: words(bio.motivation, 200),
    hard, safe: Number(character?._safeFor) || 0, missing: arr(missing).slice(0, 4), beside: arr(beside).slice(0, 4), due: (Number(character?._ideaAgo) || 0) >= IDEA_EVERY,
  };
}

/** The same, as the GM is told it. Null when there is nothing to say. Pure. */
export function waysForGM(w) {
  if (!w) return null;
  const say = l => l.map(([k, v]) => `${k} ${v}`).join(", ");
  const lines = [
    w.strong.length ? `- GOOD AT: ${say(w.strong)}.${w.weak.length ? ` Poor at: ${say(w.weak)}.` : ""}` : null,
    w.best.length ? `- CRAFTS MOST LIKELY TO LAND HERE: ${w.best.map(c => `${c.name} [${c.id}] ${Math.round(c.chance)} in 100`).join("; ")}.` : null,
    w.work.length ? `- THEIR DAYS ARE MADE OF: ${w.work.map(s => line(s[0].toUpperCase() + s.slice(1))).join(" ")} This work, with nobody against them, is "easy" or "very easy" for them, however fine it is; going for far more than the work asks is not. Mark such a choice "ownWork": "trade", or "routine" when they do it every day, and the rules make it so.` : null,
    boldLine(w),
    w.moves ? `- WHAT MOVES THEM: ${line(w.moves)}` : null,
    leanLine(w),
    w.missing.length ? `- NO CRAFT FOR: ${w.missing.join(", ").toLowerCase()}.` : null,
    w.beside.length ? `- BESIDE THEM, and may think of what they wouldn't: ${w.beside.map(b => `${b.name} [${b.id}]`).join(", ")}.${w.due ? ` It has been a while: one of this turn's choices is an idea of theirs, with what they say to ${w.name} for it.` : ` ⛔ They had one lately: no idea of theirs this turn, and no "from" with their name.`}` : null,
  ].filter(Boolean);
  return lines.length ? lines.join("\n") : null;
}

/** ⛔ CCODE-806 (Aevi's P64, on the real GM): NOTHING WAS EVER AMBITIOUS. Over three turns the hardest thing a ninth-level reader was offered in her own field landed 80 times in 100. The GM is told what "hard"
 *  would be for them in numbers, because it was guessing low, and after a few safe lists in a row it is told one is owed. */
export const SAFE_RUN = 2;
function boldLine(w) {
  const c = w.best[0], at = c ? Math.max(5, Math.round(c.chance + (Number(w.hard) || 0))) : null;
  if (!c && !w.strong.length) return null;
  return `- THE AMBITIOUS ONE: one choice goes for far more than the safe way gets (all of it at once, the far side, what nobody else would try), in what they are good at. It is "hard" or "very hard", and its label says what it would win.${at >= 35 ? `${at >= 50 ? " That is no long shot for them: with" : " With"} ${c.name}, "hard" still lands about ${at} in 100.` : ""}${w.safe >= SAFE_RUN ? ` ⛔ The last ${w.safe} lists had none, only safe things: this one has it.` : ""}`;
}

// ═══ HOW THE LIST LEANS (CCODE-807; Aevi's §14f) ═══
// Erik, 12-13: "We may want a mode selector so players can favor novel approaches, or have their best skill options first, or be aggressive or protective... like in the party battles. As an option... might keep
// the loop from being too repetitive." Two settings on the character, each with a middle that is the list as it was. The GM is told, and the ORDER is made sure of here, so it holds whatever the GM did.
// ⛔ It weighs; it never takes a choice away. A cautious character under attack is still offered the blow.

/** What the list leads with, and what each says on its button. */
export const LEADS = { best: { name: "My best", say: "what you’re strongest at comes first, and the ambitious one is always there" }, mix: { name: "A mix", say: "the list as the story finds it" }, new: { name: "Something new", say: "what you haven’t reached for lately comes first" } };
export const STANCE_SAYS = { cautious: "looking, guarding and mending come before striking", balanced: "no stance is favoured", aggressive: "striking, breaking and pressing come first" };
/** The two settings, whatever the save holds. Pure. */
export const leaningOf = character => ({ lead: Object.hasOwn(LEADS, character?.lean?.lead || "") ? character.lean.lead : "mix", stance: stanceOf(character?.lean?.stance) });
/** The same, for the list itself: a feeling that isn't theirs sets the stance while it has them (CCODE-808), and their own setting waits. Pure. */
export const leaningNow = character => { const l = leaningOf(character), st = swayStance(character); return st ? { ...l, stance: st, swayed: true } : l; };
/** A craft that has led this many turns running steps back a place, whatever the settings. */
export const LED_RUN = 3;
export const tiredLead = (character) => { const last = (Array.isArray(character?._choiceLed) ? character._choiceLed : []).slice(-LED_RUN); return last.length === LED_RUN && last[0] && last.every(x => x === last[0]) ? last[0] : null; };

/** The crafts they hold, could land here, and haven't reached for: never used, not for a week, or not in a place of this kind. At most four, the longest left first. Pure. */
export const QUIET_DAYS = 7, FAIR_CHANCE = 25;
/** ⛔ CCODE-809 (Aevi's F198): two crafts that each clear the floor are ONE act when joined, rolled as a new use (once at −15, R7 moved that cost to energy and risk in CCODE-864), and that led the list at under 20 in 100. "Could go either way" is the least that may
 *  open it: what is new is meant to be worth trying. */
export const EVEN_CHANCE = 40;
export function freshFrom(crafts, character, { day = null, kind = null } = {}) {
  const p = character?.practice || {}, led = new Set(arr(character?._choiceLed).slice(-LED_RUN));
  return arr(crafts).filter(c => c.id && Number.isFinite(c.chance) && c.chance >= FAIR_CHANCE && !led.has(c.id)).map(c => {
    const n = Number(p.uses?.[c.id]) || 0, at = p.lastUsed?.[c.id], gone = day != null && at != null ? day - at : null, seen = p.grounds?.[c.id];
    const [rank, why] = !n ? [4, "never used"] : gone != null && gone >= QUIET_DAYS ? [3, `not for ${gone} days`] : kind && Array.isArray(seen) && !seen.includes(kind) ? [2, `not in a ${String(kind).replace(/_/g, " ")} so far`] : n <= 3 ? [1, n === 1 ? "used once" : `used ${n} times`] : [0, ""];
    return { id: c.id, name: c.name, chance: c.chance, why, rank };
  }).filter(c => c.rank).sort((a, b) => b.rank - a.rank || b.chance - a.chance).slice(0, 4);
}
/** Two crafts they hold and have never used together: one of the likeliest here, with one they haven't reached for. `pairChance(a, b)` is what the two land at TOGETHER, as their button would say it. Null when every such pair
 *  has been tried, or is too long a shot. Pure. */
function untriedPair(crafts, fresh, character, pairChance = null) {
  const done = character?.practice?.coActivations || {}, tried = (a, b) => [[a, b], [b, a]].some(x => done[x.join("+")] || done[x.join("|")]);
  const able = arr(crafts).filter(c => c.id && Number.isFinite(c.chance) && c.chance >= FAIR_CHANCE).sort((a, b) => b.chance - a.chance);
  for (const f of arr(fresh)) for (const c of able.slice(0, 5)) if (c.id !== f.id && !tried(c.id, f.id) && (!pairChance || pairChance(c.id, f.id) >= EVEN_CHANCE)) return [{ id: c.id, name: c.name }, { id: f.id, name: f.name }];
  return null;
}

/** The settings as the GM is told them; nothing when both are in the middle and nothing has led too long. */
function leanLine(w) {
  const { lead, stance } = w.lean || {}, out = [];
  if (lead === "best") out.push("They want their best first: lead with one of the crafts above or a thing they are good at, and have the ambitious one on the list.");
  if (lead === "new") out.push(`They want something new: lead with what they haven't reached for lately, where it could really work here${w.fresh?.length ? `: ${w.fresh.map(c => `${c.name} [${c.id}] (${c.why})`).join("; ")}` : ""}.${w.braid ? ` Or two at once, never tried together: ${w.braid[0].name} and ${w.braid[1].name} ("abilityId": null, "comboAbilities": ["${w.braid[0].id}", "${w.braid[1].id}"]).` : ""} Or a way of going at it that their last few turns didn't have. What they always do comes after.`);
  if (stance === "cautious") out.push("They go carefully: lead with looking, warding, mending, waiting or a way out. Keep one bold one on the list.");
  if (stance === "aggressive") out.push("They go at things: lead with striking, breaking, pressing or taking. Keep one careful one on the list.");
  if (w.tired) out.push(`${w.tired.name} [${w.tired.id}] has led the list ${LED_RUN} turns running: not first this time.`);
  return out.length ? `- HOW THE LIST LEANS: ${out.join(" ")}` : null;
}

const BOLD = /^(attack|strike|fight|kill|threaten|press|risky|gamble|duel|break|force|seize|take|charge|ambush|challenge|confront|intimidate|provoke|bold|reckless|destroy|chase|demand)$/i;
const CAREFUL = /^(careful|cautious|guard|defend|defensive|ward|protect|shield|hide|wait|patient|calm|rest|retreat|flee|avoid|scout|observe|study|listen|watch|heal|mend|tend|help|plan|prepare|endure|de-?escalate)$/i;
/** How bold an approach is, from −1 (looks, wards, waits) to 1 (strikes, breaks, takes): by the order of battle's own weights for what its craft does, and by what the GM tagged it. Pure. */
export function boldness(choice, families = [], table = null) {
  const T = table || stanceTable(), by = arr(families).map(f => ((T.aggressive.w[f] ?? 1) - (T.cautious.w[f] ?? 1)) / 3), craft = by.length ? by.reduce((a, b) => a + b, 0) / by.length : 0;
  const tags = arr(choice?.intentTags || choice?.tags).map(String), told = tags.filter(t => BOLD.test(t)).length - tags.filter(t => CAREFUL.test(t)).length;
  return Math.max(-1, Math.min(1, craft + Math.max(-1, Math.min(1, told)) * 0.7));
}

/** The list put in the order the settings ask for. Only the character's OWN choices move, among the places they hold: an idea of somebody beside them, a reach, a fight on offer and a question for another
 *  player stay where they are. Nothing is added or taken away. `chanceOf(choice)`: what its button will say; "something new" never opens with a thing that is likely to go wrong. Changes the list; returns the craft
 *  that leads it ("" when no craft does). */
export function leadWith(choices, ways, { familiesOf = () => [], table = null, chanceOf = null } = {}) {
  if (!Array.isArray(choices) || !ways) return "";
  const at = choices.map((c, i) => i).filter(i => { const c = choices[i]; return c && c.label && !c.from && !c.encounterId && !c.emergenceId && !c.toPartner; }), crafts = c => [c.abilityId, ...arr(c.comboAbilities)].filter(Boolean);
  const { lead, stance } = ways.lean || {}, best = arr(ways.best).map(c => c.id), fresh = arr(ways.fresh).map(c => c.id), good = new Set(arr(ways.strong).map(([k]) => k)), place = (list, c, top) => { const n = crafts(c).map(id => list.indexOf(id)).filter(i => i >= 0); return n.length ? top - Math.min(...n) * 0.2 : 0; };
  const long = c => { const n = chanceOf ? chanceOf(c) : null; return Number.isFinite(n) && n < EVEN_CHANCE; };
  const worth = c => {
    let s = 0;
    if (lead === "best") s += Math.max(place(best, c, 3), good.has(c.subAttribute) ? 1.5 : 0);
    if (lead === "new") s += long(c) ? -1 : arr(c.comboAbilities).length > 1 ? 3.2 : Math.max(place(fresh, c, 3), crafts(c).length ? 0 : 1);
    if (stance === "cautious" || stance === "aggressive") s += boldness(c, crafts(c).flatMap(id => familiesOf(id) || []), table) * (stance === "aggressive" ? 2.5 : -2.5);
    return s;
  };
  at.forEach(i => { if (choices[i]._n == null) choices[i]._n = i; });   // the place the GM gave it, so a setting flipped back is the list as it was written
  let own = at.map(i => choices[i]).sort((a, b) => a._n - b._n);
  if (lead !== "mix" || stance !== "balanced") own = own.map((c, i) => ({ c, i, s: worth(c) })).sort((a, b) => b.s - a.s || a.i - b.i).map(x => x.c);
  else { const poor = new Set(arr(ways.weak).map(([k]) => k)), fits = c => good.has(c.subAttribute) || crafts(c).some(id => best.includes(id)), i = own[0] && !crafts(own[0]).length && poor.has(own[0].subAttribute) ? own.findIndex(fits) : -1; if (i > 0) own.unshift(...own.splice(i, 1)); }   // CCODE-806 (P65): what they are worst at doesn't open the list while something they are good at is on it
  if (ways.tired && own[0] && crafts(own[0])[0] === ways.tired.id) { const next = own.findIndex(c => crafts(c)[0] !== ways.tired.id); if (next > 0) own.unshift(...own.splice(next, 1)); }
  at.forEach((i, n) => { choices[i] = own[n]; });
  return own[0] ? crafts(own[0])[0] || "" : "";
}
/** The craft that led this turn, kept for the rule above. `again` when the same list was only put in another order. Changes `character`. */
export function noteLead(character, id, { again = false } = {}) { const l = Array.isArray(character._choiceLed) ? character._choiceLed : []; character._choiceLed = [...(again ? l.slice(0, -1) : l), id || ""].slice(-LED_RUN); }
/** Two crafts on one choice: only when they hold both. Done together it is something new, and is rolled as that. Changes the choices. */
export function cleanBraids(choices, held = []) {
  const mine = new Set(arr(held).map(String));
  for (const c of arr(choices)) {
    if (!("comboAbilities" in c)) continue;
    const two = [...new Set(arr(c.comboAbilities).map(String))].filter(id => mine.has(id));
    if (two.length === 2) { c.comboAbilities = two; c.abilityId = null; c.novel = true; } else { delete c.comboAbilities; if (!c.abilityId && two.length) c.abilityId = two[0]; }
  }
}

/** ⛔ CCODE-885 (Aevi's P116/F316: "Maren was offered Cutting Figure (Break, Hinder, Strike) to read which way a torn line was pulled, at its plain 6
 *  energy. The same act typed would cost 8 and risk more.") — A CRAFT OFFERED FOR WHAT IT DOESN'T DO IS A NEW USE. Only a pair was marked `novel`;
 *  one craft waited on the GM to say so. When the act's own words name what it is for (its `intentTags`, read to families through the craft verbs
 *  and the authored tag families: `familyOfTag`) and a craft they hold does none of that (`familiesOf`), it is a stretch, and priced as one: the
 *  rules' own default for one craft ("real"). A tag that names no family ("careful", "risky") decides nothing. Changes the choices; returns how many. */
// ⛔ AEVI P141 (F351): five of five Solved Route offers were marked new, tagged "scout" or "plan" (read as KNOW) for a craft that works the way through (MOVE); Physician's Tome
//  with "craft" (any careful work); Quiet the Room with "comfort" (read as RESTORE) to take the fear out of a quiet. A tag is a hint at what the act is for, so these read to
//  more than one family, and some to none; and an act whose words share a craft verb with what the rank held grants is that craft's own work.
const TAG_ALSO = { scout: ["MOVE"], plan: ["KNOW", "MOVE"], comfort: ["INFLUENCE"], calm: ["INFLUENCE"], reassure: ["INFLUENCE"] }, TAG_NONE = new Set(["craft", "careful", "risky"]);
//  The act's verb is the label's own first word ("Work out the way…"), held against every word of what the rank grants, both stemmed. A shared noun ("a line") decides nothing.
const stem = w => String(w || "").toLowerCase().replace(/(?:ing|ed|es|s)$/, "");
const headVerb = label => stem(String(label || "").replace(/^[\s"“]+/, "").replace(/^(?:i|then|quietly|carefully|slowly)\s+/i, "").match(/^[a-z]+/i)?.[0]);
export function markStretched(choices, { held = [], catalog = {}, familyOfTag = () => null, familiesOf = () => [], grantsOf = () => "" } = {}) {
  const mine = new Set(arr(held).map(String)); let n = 0;
  for (const c of arr(choices)) {
    if (!c?.abilityId || c.novel || arr(c.comboAbilities).length > 1 || !mine.has(String(c.abilityId))) continue;
    const ab = catalog[c.abilityId]; if (!ab) continue;
    const tags = arr(c.intentTags).map(t => String(t).toLowerCase().trim()).filter(t => !TAG_NONE.has(t));
    const want = new Set(tags.flatMap(t => [familyOfTag(t), ...(TAG_ALSO[t] || [])]).filter(Boolean)), has = new Set(arr(familiesOf(ab)));
    if (!want.size || !has.size || [...want].some(f => has.has(f))) continue;
    const verb = headVerb(c.label); if (verb && verb.length >= 3 && (String(grantsOf(ab, c.abilityId)).toLowerCase().match(/[a-z]+/g) || []).some(w => stem(w) === verb)) continue;
    c.novel = true; n++;
  }
  return n;
}

/** ⛔ AEVI P145 (F357, F361) — A CHOICE CARRIES THE CRAFT IT USES, OR NONE. "Ask her, as a keeper of closings, whether a seal like that was ever meant to be opened again ✦ Physician's
 *  Tome"; "Tell her what Marrow said… and offer to sit the dark out ✦ Attended End"; "Listen… with Feeling-Sense ✦ Under-Song"; and "Ask Motet what… ✦ Feeling-Sense" two beats after
 *  she said "I'd rather you asked". The craft sets the number and the price and takes the practice. When the label names a craft they hold, that is the craft. Words only (asking,
 *  telling, offering) with no looking in them carry no craft but one that moves people; and "Ask {somebody}" never carries one that reads a person, unless the label says it looks.
 *  `owned`: [{id, name}]. Changes the choices (`craftOff` keeps what came off); returns how many were changed. Pure. */
const SAYING = /^(?:ask|asks|tell|tells|say|says|offer|offers|explain|describe|share|answer|promise|thank|admit|confide|greet|question|put (?:it|this|that) to|let (?:her|him|them) know)\b/i;
const LOOKS = /\b(?:read|reads|reading|watch|watches|look|looks|study|studies|sense|senses|feel for|search|scan|listen for|mark how|note how|see whether|see if)\b/i;
const nameRx = n => new RegExp(`(?:^|[^a-z])${escRx(String(n).toLowerCase().replace(/[’']/g, "'"))}(?:[^a-z]|$)`);
export function fitOffered(choices, { owned = [], catalog = {}, familiesOf = () => [], readsPerson = () => false } = {}) {
  let n = 0;
  for (const c of arr(choices)) {
    const label = String(c?.label || "").replace(/^[\s"“]+/, ""), low = label.toLowerCase().replace(/[’']/g, "'"); if (!label || arr(c.comboAbilities).length > 1) continue;
    const named = arr(owned).filter(o => o?.name && String(o.name).length >= 4 && nameRx(o.name).test(low)).sort((a, b) => b.name.length - a.name.length)[0];
    if (named) { if (c.abilityId !== named.id) { if (c.abilityId) c.craftOff = c.abilityId; c.abilityId = named.id; delete c.novel; n++; } continue; }
    if (!c.abilityId) continue;
    const ab = catalog[c.abilityId], fams = arr(familiesOf(ab)), looks = LOOKS.test(label);
    const off = (/^ask\b/i.test(label) && readsPerson(ab) && !looks) || (SAYING.test(label) && !looks && !fams.includes("INFLUENCE"));
    if (!off) continue;
    c.craftOff = c.abilityId; delete c.abilityId; delete c.comboAbilities; delete c.spend; delete c.energyCost; delete c.novel; delete c.stretch; n++;
  }
  return n;
}
/** ⛔ CCODE-809 (Aevi's F201) — IS THAT THEIRS TO SAY, OR THE PLAYER'S QUESTION PUT IN THEIR MOUTH? "Ask Marrow what is ending on the stair" came back with Marrow saying "What is ending on the east stair?", and "Ask Hessa…" with
 *  Hessa saying "Does his face mean anything to you, Hessa?". Theirs when they don't speak to themselves by name, and when a choice that is asking THEM doesn't have them ask it. Pure. */
export function theirOwnWords(label, says, name) {
  const first = plain(String(name || "").split(/\s+/)[0]), s = ` ${plain(says)} `, l = plain(label); if (!first) return true;
  if (s.includes(` ${first} `) && !/\b(?:I|I['’]m|my name)\b/.test(String(says))) return false;
  return !(/^(?:ask|have|get|let|turn|go|say|put)\b/.test(l) && ` ${l} `.includes(` ${first} `) && /\?\s*$/.test(String(says).trim()) && !/\bI\b/.test(String(says)));
}
/** ⛔ CCODE-888 (Aevi's P112/F302) — A CHOICE THAT ASKS THEM DOESN'T CARRY THEIR ANSWER. "Ask Marrow… whether the one who tended it is still there" came with "Not gone. She is here, Maren, and she is tired." under it: the
 *  reply was on the button before the question was put. What they say to it is the telling's. True when the label puts a question to them by name; "Ask Marrow to look where it falls" is not one. Pure. */
/** ⛔ CCODE-1107 (Aevi's P159, F383): A FRIEND ASKED A PLAIN QUESTION IS NOT AGAINST YOU. "Ask Motet what she would need to know about a road… · Motet against you":
 *  she was answering a question she had invited. True when the act asks them a question, they are friendly or better, and nothing read in them is kept back or
 *  refused; then they are left off the dice. Somebody with a reason to stop it, hide it or refuse it is still named (Egan, for his club). Pure. */
export function answersAsFriend(label, rec) {
  if (!rec || !asksThem(label, rec.name) || (Number(rec.relationship) || 0) < 1) return false;
  return !arr(rec.readIn).some(x => x?.of === "hides" || x?.of === "refuses");
}
export function asksThem(label, name) {
  const first = plain(String(name || "").split(/\s+/)[0]); if (!first) return false;
  return new RegExp(`(?:^| )(?:ask|question|put (?:it|this|that) to|check with) ${first}(?: (?!to\\b)[a-z]+){0,2} (?:whether|what|who|whom|whose|where|why|how|if|about|which|when|is|are|was|were|does|did|do|can|could|would|will|has|have)\\b`).test(plain(label));
}
/** Whose idea each choice is, made sure of: "reach", or somebody who is there (by id or by name) with what they say. Anything else is the character's own, and has no mark. `due`: whether an idea of theirs was asked for; one
 *  that comes anyway stays on the list as the character's own (it came on 12 lists of 17, and about one in three was meant). Changes the choices; returns how many are somebody else's and how many a reach. */
export function cleanFrom(choices, beside = [], { due = true } = {}) {
  let theirs = 0, reach = 0;
  for (const c of arr(choices)) {
    const f = plain(c.from), who = f ? arr(beside).find(b => [b.id, b.name, String(b.name).split(/\s+/)[0]].some(x => plain(x) === f)) : null, says = sentencesOf(c.says, 140).replace(/^["“”]+|["“”]+$/g, "");
    delete c.from; delete c.says;
    if (who) { if (due && !theirs) { c.from = { id: who.id, name: who.name }; if (says && theirOwnWords(c.label, says, who.name) && !asksThem(c.label, who.name)) c.says = says; theirs++; } } else if (f === "reach") { c.from = "reach"; reach++; }
  }
  return { theirs, reach };
}

/** The list that came back, held against who it was for, for the dev report: is it led by what they are good at, is the hardest of it in their own field, and does a companion get a word in? Changes
 *  `character`. Nothing acts on it. */
const BANDS = ["very easy", "easy", "normal", "hard", "very hard"];
export function noteChoices(character, choices, ways, { theirs = 0, reach = 0 } = {}) {
  const own = arr(choices).filter(c => !c.from && !c.encounterId && c.label); if (!character || !arr(choices).length) return null;
  if (arr(ways?.beside).length) character._ideaAgo = theirs ? 0 : (Number(character._ideaAgo) || 0) + 1;
  if (!own.length) return null;
  const isHard = own.some(c => BANDS.indexOf(String(c.difficulty).replace(/_/g, " ")) >= 3); character._safeFor = isHard ? 0 : (Number(character._safeFor) || 0) + 1;   // how many lists running had nothing hard on them
  if (!ways?.strong?.length) return null;
  const good = new Set(ways.strong.map(([k]) => k)), crafts = new Set(ways.best.map(c => c.id)), fits = c => good.has(c.subAttribute) || crafts.has(c.abilityId);
  const top = Math.max(...own.map(c => BANDS.indexOf(String(c.difficulty).replace(/_/g, " ")))), log = character._choiceFit || { turns: 0, choices: 0, fitting: 0, hardestFits: 0, withCompany: 0, theirs: 0, reach: 0 };
  const craftOff = own.filter(c => c.craftOff && !c.abilityId).length;   // ⛔ AEVI P145: offered with a craft it didn't use, and given plain
  const against = own.filter(c => c.against && !/^(?:null|none|nobody|no one)$/i.test(String(c.against).trim())).length;   // ⛔ AEVI P137 (F347): how many offered choices name somebody against them, and in how many lists
  return character._choiceFit = { turns: log.turns + 1, choices: log.choices + own.length, fitting: log.fitting + own.filter(fits).length, hardestFits: log.hardestFits + (top < 0 || own.some(c => BANDS.indexOf(String(c.difficulty).replace(/_/g, " ")) === top && fits(c)) ? 1 : 0), hard: (log.hard || 0) + (isHard ? 1 : 0),
    withCompany: log.withCompany + (arr(ways.beside).length ? 1 : 0), theirs: log.theirs + theirs, reach: log.reach + reach, against: (Number(log.against) || 0) + against, craftOff: (Number(log.craftOff) || 0) + craftOff, listsAgainst: (Number(log.listsAgainst) || 0) + (against ? 1 : 0) };
}

// ⛔ CCODE-874 (Erik, U55: "The helper's." Aevi's playtest: "Ask Carol to set the rib" rolled on Maren's dice at a hidden 25 in 100, and the failure
// was told as Carol's hands slipping. A bonesetter setting a rib is her craft, not Maren's). WHO DOES THE WORK ROLLS IT.
const ASK_VERBS = "ask|asks|asking|have|has|having|let|lets|get|gets|bid|bids|beg|begs|need|needs|want|wants|leave it to";
const NOT_WORK = new Set(["tell", "say", "speak", "talk", "explain", "describe", "share", "answer", "recount", "repeat", "remember", "come", "join", "follow",
  "walk", "wait", "stay", "go", "leave", "sit", "rest", "listen", "be", "let", "give", "decide", "choose", "lead", "begin", "start", "meet", "stop",
  "what", "whether", "if", "about", "why", "how", "who", "where", "when", "for", "which", "me", "us", "you", "him", "her", "them", "it", "and", "or", "but"]);
const escRx = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// ⛔ CCODE-881 (Aevi's F320: "ask Marrow to go round the wall and find the oldest mark" was not read at all, because "go" is not work and the
// reader stopped there). Going, waiting or staying is how a person gets to the work: read on in the same clause to the verb joined by "and",
// "to" or "then". Not past a full stop, and never a word that only points ("to the river"); "come along" or "walk with me and talk" stays no work.
const MOVE_THEN = new Set(["go", "walk", "come", "follow", "leave", "wait", "stay", "sit", "lead"]);
const NOT_A_VERB = new Set(["the", "a", "an", "my", "his", "her", "their", "our", "its", "this", "that", "these", "those", "some", "any", "every", "each", "one", "two", "three", "there", "here",
  // and a direction is still the going ("there and back", "out and around"), not the work
  "back", "ahead", "along", "round", "around", "about", "out", "in", "up", "down", "over", "home", "away", "off", "on", "again", "forth"]);
const workAfterGoing = (rest) => {
  const clause = String(rest || "").split(/[.;!?]/)[0];
  for (const m of clause.matchAll(/\b(?:and|to|then)\s+(?:then\s+)?([a-z]+)/gi)) {
    const v = m[1].toLowerCase();
    if (m[1][0] !== v[0]) continue;   // a capital is a name or a place ("to Vell and back"), never the work
    if (!NOT_A_VERB.has(v) && !NOT_WORK.has(v)) return v;
  }
  return null;
};
/** The present person an act asks to do the work — "ask Carol to set the rib", "have Ilse read the wall", "let Marrow take the oars" — or null. A
 *  question ("ask Carol what…", "ask her whether…") and a favour of words or company ("ask Carol to tell me", "to come along") are not work: those stay the
 *  player's plain ask (U48). `people`: `{ id, name, aliases }`. Pure. */
/** ⛔ CCODE-896 (Aevi's P124/F325) — AN OFFERED "ASK THEM TO…" IS THEIR HANDS, NOT YOUR CRAFT. "Ask Motet to read the sill… ✦ Spoken Tally · 4 energy" was the player's craft and
 *  energy for Motet's reading, and "Ask Marrow whether… ✦ Attended End" rolled the player's copy of Marrow's own craft at 95: a craft on a choice means the helper is never asked.
 *  A choice that IS the asking (it starts with it) of somebody here, to do work or with a craft of their own, has the player's craft taken off and says whose hands; the
 *  craft stays as the one they reach for when it is theirs. Anything else is left as it is. `people`: `{ id, name, aliases }`; `catalog`: the crafts. Changes the choices. */
export function theirHands(choices, people = [], catalog = {}) {
  let n = 0;
  for (const c of arr(choices)) {
    const s = String(c?.label || "").replace(/^[\s"“]+/, ""); if (!s || !c.abilityId && !arr(c.comboAbilities).length) continue;
    const at = arr(people).find(p => [p?.name, ...arr(p?.aliases), String(p?.name || "").split(/[ ,(]/)[0]].some(x => x && String(x).length >= 3 && new RegExp(`^(?:${ASK_VERBS})\\s+(?:the\\s+)?${escRx(x)}\\b`, "i").test(s)));
    if (!at) continue;
    const def = catalog?.[c.abilityId], own = !!def && def.companionId != null && String(def.companionId) === String(at.id), asked = askedToDo(s, [at]);
    // ⛔ AEVI P131 again: a companion's own craft on a question put to them ("Ask Marrow whether it is willing to hold here…") isn't their work, and it isn't the player's craft to roll
    if (own && !asked && notTheirWork(s, at.name)) { delete c.abilityId; delete c.comboAbilities; delete c.spend; delete c.energyCost; delete c.novel; delete c.stretch; n++; continue; }
    if (!own && !asked) continue;   // "ask Carol what the fishers say" with your craft stays yours (U48)
    if (own) c.doneByCraft = c.abilityId;
    c.doneBy = at.name; delete c.abilityId; delete c.comboAbilities; delete c.spend; delete c.energyCost; delete c.novel; delete c.stretch; n++;
  }
  return n;
}
/** ⛔ CCODE-896 (Aevi's P125/F326) — AN INVITATION IS THE PLAYER'S ASKING. "Will you get your coat, and read it that line yourself?" came back as Corvane's work, his sheet rolled
 *  62, and he declined because HE failed. Asking somebody to come, to agree or to give their word is never their work this beat. Pure. */
const INVITES = /\b(?:get (?:your|his|her|their) (?:coat|cloak|things|boots|bag)|come (?:with|along|away|and see|back with)|will you come|would you come|join (?:me|us)|walk with (?:me|us)|follow me|give (?:me )?(?:your|his|her|their) word|do you agree|will you agree|promise me)\b/i;
export const invites = words => INVITES.test(String(words || ""));
/** ⛔ AEVI P131 (F334): "put her finger to the hook and say what her teacher's mark looked like" is a question, and "stand the count with you tomorrow" is her
 *  agreeing: neither is her work this beat. The rest of the asked clause ends in a word of speech, or puts it off to another time. Pure. */
const SAY_AFTER = /\b(?:and|then)\s+(?:then\s+)?(?:tell|say|speak|explain|describe|answer|recount|repeat|remember|share)\b/i, LATER = /\b(?:tomorrow|tonight|at first light|at dawn|at dusk|in the morning|come morning|next week|another day|some day|later on)\b/i;
export const askingNotWork = rest => SAY_AFTER.test(String(rest || "")) || LATER.test(String(rest || ""));
/** ⛔ AEVI P131 again (S59): "Ask Marrow plainly what it meant by 'made'…" and "Ask Marrow whether it is willing to hold here…" came back as Marrow's roll. `askedToDo` read them
 *  right; the storyteller's own `doneBy` was held only to `invites`. Whether words that name somebody the storyteller says does the work are the player's asking instead: an
 *  invitation; a question about THEM (what it meant, whether it is willing); or "ask them to…" that the same reading finds no work in. A question their craft answers about
 *  something else ("Ask Marrow whether the dead here were given their end", P124) is still theirs. Pure. */
const ABOUT_THEM = /^(?:\S+\s+){0,1}(?:it|its|it's|he|his|she|her|they|their|you|your)\b/i;
export function notTheirWork(words, name) {
  const s = String(words || ""), first = String(name || "").split(/[ ,(]/)[0]; if (!first) return false;
  if (invites(s)) return true;
  if (asksThem(s, name)) { const q = /\b(?:whether|what|who|whom|whose|where|why|how|if|which|when)\s+(.*)$/i.exec(s.slice(s.toLowerCase().indexOf(first.toLowerCase()) + first.length)); return !!q && (ABOUT_THEM.test(q[1]) || new RegExp(`^(?:\\S+\\s+){0,1}${escRx(first)}\\b`, "i").test(q[1])); }
  return new RegExp(`\\b(?:${ASK_VERBS})\\s+(?:the\\s+)?${escRx(first)}\\b`, "i").test(s) && !askedToDo(s, [{ id: "x", name }]);
}
export function askedToDo(words, people = []) {
  const s = String(words || "").replace(/\s+/g, " ");
  if (!s) return null;
  for (const p of people || []) {
    // the longest form of the name first, and the first form that is asked decides: "Carol Lyall to tell me" is not "Carol" asked to "Lyall"
    const names = [...new Set([p?.name, ...(p?.aliases || []), String(p?.name || "").split(/[ ,(]/)[0]].filter(n => n && String(n).length >= 3))].sort((a, b) => b.length - a.length);
    for (const n of names) {
      const m = new RegExp(`\\b(?:${ASK_VERBS})\\s+(?:the\\s+)?${escRx(n)}\\b(?:,[^,.;]{1,40},)?\\s+(?:[a-z]+ly\\s+)?(?:to\\s+)?([a-z]+)`, "i").exec(s);
      if (!m) {
        // ⛔ AEVI P153 (F374): "Send Bristle after the mare to turn her" is Bristle's work: the work after the sending, or the going after somebody itself
        const sent = new RegExp(`\\b(?:send|sends|sending)\\s+(?:the\\s+)?${escRx(n)}\\b`, "i").exec(s);
        if (!sent) continue;
        const rest = s.slice(sent.index + sent[0].length).split(/[.;!?]/)[0];
        if (askingNotWork(rest)) break;
        const v = workAfterGoing(rest) || (/^\s*(?:on\s+)?(?:after|ahead)\b/i.test(rest) ? "chase" : null);
        if (v) return { id: p.id || null, name: p.name, verb: v };
        break;
      }
      const rest = s.slice(m.index + m[0].length).split(/[.;!?]/)[0];
      if (askingNotWork(rest)) break;   // CCODE-914 (Aevi's P131)
      if (!NOT_WORK.has(m[1].toLowerCase())) return { id: p.id || null, name: p.name, verb: m[1].toLowerCase() };
      const then = MOVE_THEN.has(m[1].toLowerCase()) ? workAfterGoing(s.slice(m.index + m[0].length)) : null;   // CCODE-881
      if (then) return { id: p.id || null, name: p.name, verb: then };
      break;
    }
  }
  return null;
}
/** ⛔ CCODE-896 (Aevi's P124/F325) — THE WORK'S OWN VERB, READ TO WHAT IT DOES. Typed at the desk, "Marrow, read the pit" was Marrow's roll on plain hands, 48,
 *  because the act's tags were the speech's and "read" is no function's name. A word of work is read to the function it is (`read` → reveal, `set` → mend); failing
 *  that, to another of the same family. Never to "empower": a lift is never the work. */
const WORK_AS = { reveal: "read|reads|study|examine|inspect|look|check|search|find|seek|spot|see|decipher|interpret|identify|count|tally|measure|map|sense|hear|learn|test|weigh|judge|appraise|reveal",
  track: "track|trace|trail", foresee: "foresee|foretell|divine|predict|forecast|scry", heal: "heal|cure|treat|nurse|tend|bandage", mend: "mend|fix|repair|set|stitch|patch|splint", restore: "restore",
  shield: "shield|guard|protect|defend|cover|shelter", ward: "ward", resist: "resist|endure", strike: "strike|hit|attack|fight|stab|shoot|wound|kill", break: "break|smash|shatter", hinder: "hinder|slow|trip",
  make: "make|build|forge|craft|carve|brew|cook|sew|weave|bake", transform: "transform|shape|change", summon: "summon|call", persuade: "persuade|convince|sway", soothe: "soothe|calm",
  bargain: "bargain|haggle|trade", deceive: "deceive|distract|trick|lie", conceal: "conceal|hide", bind: "bind", command: "command|order", provoke: "provoke|goad|taunt",
  open: "open|unlock|pick", move: "move|carry|haul|lift|pull|push|fetch|bring|drag|row|climb", travel: "travel|ride|sail|steer", sustain: "sustain|feed|maintain" };
const FAMILY_OF = { reveal: "KNOW", track: "KNOW", foresee: "KNOW", heal: "RESTORE", mend: "RESTORE", restore: "RESTORE", shield: "PROTECT", ward: "PROTECT", resist: "PROTECT", strike: "HARM", break: "HARM", hinder: "HARM",
  make: "SHAPE", transform: "SHAPE", summon: "SHAPE", persuade: "INFLUENCE", soothe: "INFLUENCE", bargain: "INFLUENCE", deceive: "INFLUENCE", conceal: "INFLUENCE", bind: "INFLUENCE", command: "INFLUENCE", provoke: "INFLUENCE",
  open: "MOVE", move: "MOVE", travel: "MOVE", sustain: "SUSTAIN" };
const WORK_FN = (() => { const o = {}; for (const [fn, s] of Object.entries(WORK_AS)) for (const v of s.split("|")) o[v] = o[v] || fn; return o; })();
/** The function a word of work is, or null: "read" → "reveal". Pure. */
export const workFunction = v => WORK_FN[String(v || "").toLowerCase()] || null;
/** The helper's own action for the work: their best craft for it, at its rank, on its attribute; plain hands on the act's own attribute when they
 *  have none for it. A craft is for the work when its function is one of the act's tags or the verbs of its words ("mend", "heal", "open").
 *  Never a craft merely on the same attribute or in the same broad family: a lockpick is not for setting a rib, and neither is "empower".
 *  The player's background, gear and new uses are not theirs. Pure. */
export function helperAction(person, action = {}, { verbs = [], prefer = null, familyOf = null } = {}) {
  const tags = new Set([...(action.intentTags || []), ...(action.tags || []), ...verbs].map(t => String(t).toLowerCase()).filter(Boolean));
  const best = list => list.reduce((b, s) => (!b || (Number(s.rank) || 1) > (Number(b.rank) || 1) ? s : b), null);
  const skills = (person?.skills || []).filter(s => s && s.id !== "_strike"), fnOf = k => String(k.function || "").toLowerCase();
  // CCODE-896 (P124): the craft the choice already named, when it is theirs; then the work's own verb, read to what it does; then the act's tags, as before
  const work = verbs.map(workFunction).find(Boolean) || null, fam = work ? (familyOf?.(work) || FAMILY_OF[work]) : null, famOf = fn => familyOf?.(fn) || FAMILY_OF[fn] || null;
  // ⛔ AEVI P131 (F334): Harmonic Voice for remembering a mark, and for counting a cord when she has Wind-Band Count. Of two that could do it, the one whose name or
  //  words share a word with the act; on the looser matches (its family, the act's tags) with none that does, plain hands
  const said = [...new Set(verbs.concat(String(action.label || "")).flatMap(v => String(v).toLowerCase().match(/\p{L}{4,}/gu) || []))], stem = w => w.slice(0, 5);
  const shares = k => (`${k.name || ""} ${k.description || k.text || ""}`.toLowerCase().match(/\p{L}{4,}/gu) || []).some(w => said.some(x => stem(x) === stem(w)));
  const pick = (list, loose) => { if (!list.length) return null; const near = list.filter(shares); return near.length ? best(near) : loose && list.length > 1 ? null : best(list); };
  const s = (prefer && best(skills.filter(k => k.id === prefer))) || (work && pick(skills.filter(k => fnOf(k) === work), false))
    || (fam && pick(skills.filter(k => fnOf(k) !== "empower" && famOf(fnOf(k)) === fam), true)) || pick(skills.filter(k => tags.has(fnOf(k))), true);
  return { ...action, label: `${action.label || "the work"} — ${person?.short || person?.name || "their"}'s hands`,
    attribute: s?.attribute || action.attribute, subAttribute: s ? (s.subAttribute || null) : (action.subAttribute || null),
    abilityLevel: s ? Math.max(1, Number(s.rank) || 1) : 0, abilityId: null, comboAbilities: [], novel: false, ownWork: null,
    craft: s ? { id: s.id, name: s.name || s.id, rank: Math.max(1, Number(s.rank) || 1) } : null };
}
