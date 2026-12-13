/**
 * fight_words.js: what a move typed in the player's own words is (CCODE-799; Aevi's F182 / P60).
 *
 * A typed move that named no craft used to be swung as a plain strike, whatever it said: stepping back and daring somebody to come closer was fought as an attack, at once and with no telling.
 * The panel's own line promises that the fight "resolves whatever you try", so the words are read for what they DO: one of the character's crafts, or one of the plain things anybody can do. The
 * choice then goes through the turn like a card does: it is shown, it can be changed, and it is told. One small call reads them; with no answer code reads them, and when neither can tell, the
 * player picks and their words are kept.
 */
import { callClaude, parseLooseJSON } from "./claude.js";
import { smartClamp } from "./namematch.js";

/** What anybody can do without a craft, each as the fight's own verb. Plain moves are tier 1 and cost what a plain strike costs. */
export const PLAIN = {
  strike: { attribute: "physical", name: "A plain strike", is: "hurt them with whatever is in your hands", words: /\b(?:hit|strike|punch|stab|slash|cut|swing|shoot|attack|kick|lunge|thrust|charge|throw(?! (?:sand|dust|dirt|salt|ash)))\b/i },
  shield: { attribute: "physical", name: "Cover up", is: "block, parry or brace: take what is coming on something", words: /\b(?:block|parry|guard|brace|cover up|shield|fend)\b/i },
  move: { attribute: "physical", name: "Change your ground", is: "step, dodge, circle, climb, back off a little, put something between you", words: /\b(?:step|dodge|circle|back (?:away|off|up)|move|climb|jump|leap|roll|duck|sidestep|retreat|put .{1,40} between)\b/i },
  conceal: { attribute: "practical", name: "Get out of sight", is: "hide, put out the light, slip behind something", words: /\b(?:hide|out of sight|behind cover|douse|put out the|slip behind|into the shadows?)\b/i },
  deceive: { attribute: "social", name: "Trick them", is: "feint, bluff, lie, lure them into a mistake", words: /\b(?:feint|bluff|pretend|trick|lure|fake|lie to|mislead|bait)\b/i },
  command: { attribute: "social", name: "Face them down", is: "threaten, dare, order, warn, stare them down", words: /\b(?:threaten|dare|order|warn|demand|stare|face (?:him|her|them|it) down|shout|roar)\b/i },
  persuade: { attribute: "social", name: "Talk to them", is: "reason with them, ask, offer, calm them", words: /\b(?:ask|tell|offer|plead|beg|reason with|talk|speak|say|calm|explain|apologi[sz]e|bargain)\b/i },
  hinder: { attribute: "practical", name: "Get in their way", is: "trip, shove, grab, tangle, throw sand, foul their weapon", words: /\b(?:trip|shove|push|grab|tackle|tangle|wrestle|disarm|knock .{1,30} (?:away|aside|loose)|throw (?:sand|dust|dirt|salt|ash))\b/i },
};
const LOOK = /\b(?:watch|study|look (?:at|for|over)|size (?:him|her|them|it) up|read (?:him|her|them|it)|listen)\b/i;
const EXITS = { leave: { is: "leave the fight altogether: run, flee, get away", words: /\b(?:run (?:away|for it)|flee|escape|break away|get (?:away|out of here))\b/i },
  yield: { is: "give up: surrender, yield, lay down arms", words: /\b(?:surrender|yield|give up|lay down my|drop my (?:weapon|sword|knife|blade|staff))\b/i } };

/** A plain move as the fight panel's list holds one. `plain` and `fallback` both say it is nobody's craft. */
export const plainMove = fn => PLAIN[fn] && { id: `_plain_${fn}`, function: fn, tier: 1, attribute: PLAIN[fn].attribute, name: PLAIN[fn].name, plain: true, fallback: true };
const bare = fn => ({ strike: "_strike", shield: "_guard" })[fn];

/** Everything the words could be, in order: the moves the panel offers (each with its place on that list), the plain moves it doesn't, and the two ways out. Pure. */
export function movesToReadFrom(skills, { catalog = {} } = {}) {
  const have = skills || [], on = id => have.some(s => s.id === id);
  const said = new Set(), what = s => { const d = catalog[s.id]?.description || catalog[s.id]?.summary; if (!d || said.has(s.id)) return s.finds ? `find ${s.finds}` : String(s.id).startsWith("_") && !s.itemMove && PLAIN[s.function]?.is || ""; said.add(s.id); return smartClamp(String(d), 110); };
  return [...have.map((s, at) => ({ at, fn: s.function, name: s.name, craft: !String(s.id).startsWith("_"), what: what(s) })),
    ...Object.keys(PLAIN).filter(fn => !on(`_plain_${fn}`) && !(bare(fn) && on(bare(fn)))).map(fn => ({ plain: fn, fn, name: PLAIN[fn].name, what: PLAIN[fn].is })),
    ...Object.keys(EXITS).map(exit => ({ exit, name: exit === "leave" ? "Break away" : "Yield", what: EXITS[exit].is }))];
}

const escaped = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The craft the words name outright, when that craft does one thing: nothing to ask. The longest name wins ("Keystone Blow" over "Keystone"). Pure. */
export function namedMove(text, moves) {
  const hits = moves.filter(m => m.craft && m.name && new RegExp(`(?:^|[^\\p{L}])${escaped(m.name)}(?![\\p{L}])`, "iu").test(text)).sort((a, b) => b.name.length - a.name.length);
  const top = hits.filter(m => m.name === hits[0].name);
  return top.length === 1 ? top[0] : null;
}
/** Code's own reading: what they DO first, with anything said aloud left out of it. Null when no word of it is a move. Pure. */
export function readByWords(text, moves) {
  const named = moves.filter(m => m.craft && m.name && String(text).toLowerCase().includes(m.name.toLowerCase()));
  const did = String(text).replace(/["“][^"”]*["”]?/g, " "), quiet = !did.replace(/[^\p{L}]/gu, "");
  if (named.length) return named[0];
  if (quiet) return moves.find(m => m.fn === "persuade" && !m.craft) || null;   // nothing but speech
  const at = re => { const m = re.exec(did); return m ? m.index : Infinity; };
  const tries = [...Object.entries(EXITS).map(([exit, e]) => [at(e.words) - 0.5, m => m.exit === exit]), ...Object.entries(PLAIN).map(([fn, p]) => [at(p.words), m => m.plain === fn || (!m.craft && m.fn === fn && !m.exit)]), [at(LOOK), m => !m.craft && m.fn === "reveal"]];
  const [first, is] = tries.sort((a, b) => a[0] - b[0])[0];
  return first === Infinity ? null : moves.find(is) || null;
}

/** The question. Pure. */
export function moveAsk(text, moves, { foe = "their opponent", you = "the character" } = {}) {
  const system = `A player in a turn-based contest has typed what their character does. You say which move on a numbered list it is. You don't judge whether it would work, and you add nothing.
- Go by what the words DO. A weapon that is only mentioned, held up or pointed isn't a strike, and neither is daring somebody to come closer.
- A craft only when the words name it or plainly use what it does. Otherwise one of the plain moves.
- When they do two things, choose the one the moment turns on: usually the one aimed at the other side.
- Leaving or yielding only when they mean to end it, not when they step back to fight from better ground.
Reply with one JSON object and nothing else: {"move": 12}. If it is none of them, {"move": 0}.`;
  return { system, user: `${you}, facing ${foe}: ${smartClamp(text, 600)}\n\nTHE MOVES:\n${moves.map((m, i) => `${i + 1}. ${m.name}${m.craft ? ` (a craft), to ${m.fn}` : ""}${m.what ? `: ${m.what}` : ""}`).join("\n")}` };
}
/** Its answer: a move on the list, `false` for "none of them", null when there is no answer in it. Pure. */
export function readMove(raw, moves) {
  let o = raw; if (typeof raw === "string") { try { o = parseLooseJSON(raw); } catch { return null; } }
  const n = Number(o?.move); return !Number.isInteger(n) || n < 0 || n > moves.length || o?.move == null ? null : n === 0 ? false : moves[n - 1];
}
/** Read the words. Never throws and never waits past `wait`. `{ move, by }`: the move (null when nobody can tell) and who read it. */
export async function readFightWords(text, moves, { call = callClaude, wait = 7000, ...who } = {}) {
  const named = namedMove(text, moves); if (named) return { move: named, by: "name" };
  let timer = null;
  try {
    const { system, user } = moveAsk(text, moves, who);
    const raw = await Promise.race([call([{ role: "user", content: user }], { task: "fight-move", system }), new Promise((_, no) => { timer = setTimeout(() => no(new Error("no answer in time")), wait); })]);
    const said = readMove(raw, moves);
    if (said !== null) return { move: said || null, by: "read" };
  } catch (err) { console.warn("[fight] the typed move was read by code:", err?.message || err); } finally { clearTimeout(timer); }
  return { move: readByWords(text, moves), by: "words" };
}
