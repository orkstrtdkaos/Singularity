// foemind.js — CCODE-814 · A MIND FOR SOMEBODY YOU FIGHT (Aevi's `po/SPEC_aevi_agent_architecture.md`, §11a). Erik: "I can't wait to apply thinking to nemesis and opponents."
// Until now a foe was `opponentPolicy`: momentum, the round, its last verb, its wind. Somebody you know fought you exactly as "the aggressor" does. Here they are asked, once a turn, what they want out of
// this fight, which of THEIR OWN moves they try, what would make them stop, and what they hide.
//
// ⛔ THE DICE STAY THE ENGINE'S. The mind chooses WHAT the foe tries, never whether it lands, and only from the moves on its sheet, and never how hard they go at it (`foeChose`, `skill_battle.js`): an answer that is no move of theirs is nobody's, and the policy chooses as ever.
// ⛔ ONLY SOMEBODY ON RECORD. A beast, a band or "the hooded stranger" has no life for a mind to be about, and the engine moves them as it always has.
// ⛔ NOBODY WAITS FOR IT. It is asked when a turn opens, while the player reads and picks. One that comes back after the player has moved is still why they fight, and no longer what they do this turn.
// ⛔ WHAT THEY HIDE IS WON, NEVER TOLD. The GM is handed it under the same ban as any mind's secret, and the player's own READ of them in the fight is what brings it out (`foeRead`).
// ⛑ THEY REMEMBER. How a fight ended, what they wanted of it and what hurt them is kept (`character.fought`), and it is in what they know the next time, whether they meet you with a blade or a cup.

import { callClaude, parseLooseJSON } from "./claude.js";
import { smartClamp } from "./namematch.js";
import { personRecordFor } from "./npcsheet.js";
import { whatTheyKnow, keepNames, ENDED } from "./npcmind.js";

export const FOE = { wait: 15000, words: 200, fights: 3, people: 24, seen: 4, moves: 12 };

const plain = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const num = v => (Number.isFinite(Number(v)) ? Number(v) : null);

/** WHO FIGHTS WITH A MIND OF THEIR OWN: the person this fight is against, when they are on record, as one whole record. Null for a beast, a band, a door or somebody nobody has written down. `npcs` are the
 *  people the world was made with. Pure. */
export function whoFights(character, def, { npcs = {} } = {}) {
  const o = def?.opponent; if (!o || def.type !== "duel" || o.static) return null;
  const same = n => n?.name && [n.name, ...(n.aliases || [])].some(x => plain(x) === plain(o.name)), reg = Object.entries(character?.npcRegistry || {}).map(([id, p]) => ({ ...p, id: p?.id || id }));
  const met = reg.find(p => o._person && p.id === o._person) || reg.find(same), made = Object.entries(npcs).map(([id, p]) => ({ ...p, id: p?.id || id })).find(p => (o._person || met?.id ? p.id === (o._person || met.id) : same(p)));
  const who = met || made; if (!who || /^(?:dead|gone)/i.test(who.status || "")) return null;
  return { ...personRecordFor(who, { npcs }), id: who.id, name: who.name };
}

/** A verb of the fight, as somebody would say it of themselves. */
const VERB = { strike: "hit them", break: "break their guard or what they hold", bind: "hold them fast", hinder: "get in their way", shield: "put up a guard", ward: "ward yourself", resist: "brace and bear it", move: "move, and change the ground between you", command: "make them do as you say", deceive: "fool them", conceal: "hide what you are doing",
  restore: "mend yourself", heal: "mend yourself", mend: "put right what is broken", empower: "gather your strength", sustain: "outlast them", foresee: "see what they will do", reveal: "read them" };
const tierOf = s => (num(s.tier) || 1) * 10 + (num(s.rank) || 1);
/** THE MOVES THEY CHOOSE FROM: their best at each thing a fight is made of, and a second way to strike and to guard, each from a craft of its own where they have one. ⛔ A person of the world carries sixty (every
 *  verb of every craft), and a list of the first twelve had no blow in it. At most `FOE.moves`. Pure. */
export function theirMoves(skills = []) {
  const able = [...(skills || [])].filter(s => VERB[s?.function]).sort((a, b) => tierOf(b) - tierOf(a)), out = [], take = f => { const of = able.filter(s => s.function === f && !out.includes(s)), s = of.find(x => !out.some(o => o.name === x.name)) || of[0]; if (s && out.length < FOE.moves) out.push(s); };
  for (const f of ["strike", "break", "shield", "bind", "strike", "hinder", "move", "ward", "command", "deceive", "resist", "restore", "heal", "conceal", "empower", "sustain", "foresee", "reveal", "mend"]) take(f);
  return out;
}
const letter = i => "abcdefghijklmnopqrstuvwxyz"[i];
const some = (part, words) => { const p = num(part); return p == null ? null : words[p >= 0.85 ? 0 : p >= 0.55 ? 1 : p >= 0.3 ? 2 : 3]; };

/** WHAT THEY CAN SEE OF THE FIGHT, as lines. ⛔ Their own body they feel; the player's they only see: how hurt they look, and whether they are tiring, never a number. Pure. */
export function theFight(character, def, state = {}) {
  const you = character?.name || "the traveler", sheet = state.opponentSheet || {}, most = num(def?.opponent?.health) || num(sheet.maxHealth) || num(sheet.health), wind = num(sheet.maxEnergy) || num(sheet.energy);
  const body = some((num(state.opponentHealth) ?? most) / most, ["You are hardly touched", "You are hurt, and it doesn't slow you yet", "You are badly hurt", "You can't take much more"]), breath = some((num(state.opponentEnergy) ?? wind) / wind, ["and you are fresh", "and you have wind left", "and you are tiring", "and you are nearly spent"]);
  const theirs = some((num(character?.health) ?? 1) / (num(character?.maxHealth) || num(character?.health) || 1), [`${you} looks hardly touched`, `${you} is hurt`, `${you} is badly hurt`, `${you} can hardly stand`]), tired = num(character?.maxEnergy) && character.energy / character.maxEnergy < 0.3 ? ", and is tiring" : "";
  const m = -(num(state.momentum) || 0), round = num(state.round) || 1, saw = (state.foeSaw || []).slice(-FOE.seen);
  // ⛔ The engine's own line for a fight the player began ("You have committed to violence against…") is a warning to the player, and it is said of a practice bout too. What they saw is that the player came at them, and how.
  const began = /^You have committed to violence against/.test(def?.setup || "") ? `${you} came at you${def.lethal ? "" : `, and as far as you can tell isn't trying to kill you`}.` : def?.setup ? `How it began, as it was put to ${you} (who is "you" in it): ${smartClamp(def.setup, 260)}` : "";
  return [`THE FIGHT: you are fighting ${you}${def?.lethal ? ", and one of you may die of it" : ""}. ${began}`.trim(),
    round <= 1 && !saw.length ? "It has only just begun." : `It has gone ${round - 1} round${round === 2 ? "" : "s"}. ${m >= 3 ? `You have the upper hand.` : m <= -3 ? `${you} has the upper hand.` : "Neither of you has the upper hand."}`,
    [body, breath].filter(Boolean).join(", ") + ".", `${theirs}${tired}.`,
    saw.length ? `HOW IT HAS GONE, oldest first:\n${saw.map(s => `- ${you} tried ${s.they}; you tried ${s.you}. ${s.won === "foe" ? "You had the better of it." : s.won === "player" ? `${you} had the better of it.` : "It was even."}${s.hurtYou ? " You were hurt." : ""}${s.hurtThem ? ` You hurt ${you}.` : ""}`).join("\n")}` : null].filter(Boolean).join("\n");
}

/** One exchange, as both of them saw it, kept on the fight's own state. Changes `state`. `r` is the round's receipt, `decl` what the player declared. */
export function foeSaw(state, r, decl) {
  if (!state || !r?.oppDecl || !decl) return;
  state.foeSaw = [...(state.foeSaw || []), { they: String(decl.name || decl.function || "something").slice(0, 60), you: String(r.oppDecl.name || r.oppDecl.function || "something").slice(0, 60), won: r.roundWinner === "player" ? "player" : r.roundWinner === "opponent" ? "foe" : "even",
    ...(num(r.damage?.amount) > 0 && r.damage.side === "opponent" ? { hurtYou: true } : {}), ...(num(r.damage?.amount) > 0 && r.damage.side === "player" && !r.damage.onId ? { hurtThem: true } : {}) }].slice(-12);
}

/** The question. `know` is what `npcmind.whatTheyKnow` needs. Pure. */
export function foeAsk(character, person, { def, state = {}, ratingLine = "", ...know } = {}) {
  const you = character?.name || "the traveler", { text } = whatTheyKnow(character, person, know), moves = theirMoves(state.opponentSheet?.skills);
  const system = `You are ${person.name}, one person in a story, and you are in a fight. You are not its narrator and you are nobody else.
Decide what YOU want out of this fight, and what you try next.
- You know only what is written below. What isn't there, you don't know: never make up a place, an event, or help that is coming.
- Fight as who you are, with your own reasons. You may want to win, to live, to teach, to humble them, to protect somebody, to buy time, or to be done with it. Not everybody wants to win.
- You choose what you try. How it goes is not yours to say, and neither is anything ${you} does, says or feels.
- Pick your move from your own list, by its letter. Think about what they have shown you, and how you are.
- Keep every answer short: at most 25 words each. Plain words.${ratingLine ? `\n- ${String(ratingLine).replace(/^#+\s*/, "").replace(/\s+/g, " ").trim()}` : ""}
Reply with one JSON object and nothing else:
{"wants": "what you want out of this fight", "feels": "what you feel", "move": "the letter of the move you try", "plan": "what you are working towards beyond this exchange, or empty", "says": "what you might say across it, in your own words, or empty", "stops": "what would make you stop fighting, or empty", "hides": "what you don't want ${you} to see: a hurt, a weakness, what you are really after, or empty"}`;
  const user = `${text}\n\n${theFight(character, def, state)}\n\nYOUR MOVES:\n${moves.map((s, i) => `${letter(i)}) ${s.name || s.function}: ${VERB[s.function] || s.function}`).join("\n")}\n\nWhat do you want, and what do you try?`;
  return { system, user, moves };
}

/** Their answer, bounded. Null when there is no mind in it. `tries` is one of their own moves by name and verb, or absent. Pure. */
export function readFoe(raw, { moves = [] } = {}) {
  const o = typeof raw === "string" ? parseLooseJSON(raw) : raw, t = k => { const s = typeof o?.[k] === "string" ? smartClamp(o[k].replace(/\s+/g, " ").trim(), FOE.words) : ""; return /^(?:nothing|none|no|empty|null|n\/a)\.?$/i.test(s) ? "" : s; };
  const l = String(o?.move || "").trim().toLowerCase().match(/^\(?([a-z])(?:\)|\.|:|\s|$)/)?.[1], s = l ? moves["abcdefghijklmnopqrstuvwxyz".indexOf(l)] : moves.find(x => x.name && plain(x.name) === plain(o?.move));
  const m = { wants: t("wants"), feels: t("feels"), plan: t("plan"), says: t("says"), stops: t("stops"), hides: t("hides"), ...(s ? { tries: { function: s.function, name: s.name || s.function } } : {}) };
  return m.wants || m.tries ? m : null;
}

/** Ask them. Never throws, and never goes on longer than `wait`. */
export async function askFoe(character, person, ask = {}, { call = callClaude, wait = FOE.wait, now = () => Date.now() } = {}) {
  const at = now(); let meta = null, timer = null;
  const done = more => ({ id: person.id, who: person.name, ms: now() - at, read: meta?.usage ? (meta.usage.input_tokens || 0) + (meta.usage.cache_creation_input_tokens || 0) + (meta.usage.cache_read_input_tokens || 0) : 0, wrote: meta?.usage?.output_tokens || 0, model: meta?.model || null, ...more });
  try {
    const { system, user, moves } = foeAsk(character, person, ask);
    const raw = await Promise.race([call([{ role: "user", content: user }], { task: "npc-mind", who: person.name, system, onMeta: m => { meta = m; } }), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`no answer in ${Math.round(wait / 1000)} seconds`)), wait); })]);
    const mind = readFoe(raw, { moves }); if (!mind) return done({ mind: null, error: "the answer had no mind in it" });
    const { tries, ...words } = mind, kept = keepNames(words, { given: user, known: ask.known || [], offers: ask.offers || [] });
    return done({ mind: { ...kept.mind, ...(tries ? { tries } : {}) }, changed: kept.changed });
  } catch (err) { return done({ mind: null, error: smartClamp(String(err?.message || err), 160) }); } finally { clearTimeout(timer); }
}

/** WHAT A READ OF THEM IN THE FIGHT WINS, by how well it went (the fight's own ladder, 0 to 3): how they feel, then what they want and what would stop them, then what they are working towards and hide. It stays
 *  known for the rest of the fight. Changes `state`; returns the lines that are new, for the player. */
export function foeRead(state, tier = 0) {
  const m = state?.foeMind; if (!m || !(tier >= 1)) return [];
  const got = [["feels", "Feels", 1], ["wants", "Wants", 2], ["stops", "Would stop for", 2], ["plan", "Is working towards", 3], ["hides", "Is hiding", 3]].filter(([k, , t]) => m[k] && tier >= t), had = state.foeKnown || {};
  const fresh = got.filter(([k]) => had[k] !== m[k]); if (got.length) state.foeKnown = { ...had, ...Object.fromEntries(got.map(([k]) => [k, m[k]])) };
  return fresh.map(([k, label]) => `${label}: ${m[k]}`);
}
/** What the player has read of them so far in this fight, as rows. Pure. */
export const foeKnown = state => [["wants", "Wants"], ["feels", "Feels"], ["stops", "Would stop for"], ["plan", "Is working towards"], ["hides", "Is hiding"]].filter(([k]) => state?.foeKnown?.[k]).map(([k, label]) => ({ label, text: state.foeKnown[k] }));

/** What the GM is handed while the fight goes on, and once more when it is `over`. Pure. */
export function foeForGM(state, { over = false } = {}) {
  const m = state?.foeMind; if (!m) return null;
  const out = state.foeKnown?.hides && state.foeKnown.hides === m.hides;
  return [`${m.name}, worked out apart, from only what they know:`, m.wants && `- wants out of this fight: ${m.wants}`, m.feels && `- feels: ${m.feels}`, m.plan && `- is working towards: ${m.plan}`, m.says && `- might say: "${m.says.replace(/^["“]|["”]$/g, "")}"`, m.stops && `- would stop for: ${m.stops}`,
    m.hides && (out ? `- hides: ${m.hides} (The character's read of them has won this: let it be seen.)` : `- hides: ${m.hides} ⛔ NEVER state this. A sign of it may show, and only the character's read of them brings it out.`),
    over ? `The fight is over, as you were given it: this is what they had wanted of it, so tell how it ends for somebody who wanted that. It decides nothing for the character.`
      : `Tell the fight as one with somebody who wants this, in your own words and voice. WHAT THEY DID AND HOW IT WENT ARE THE ENGINE'S, as you were given them: this is only why. If what would stop them happens, they may hold back, speak or lower their guard in the telling; the fight is over only when the engine says so. It decides nothing for the character.`].filter(Boolean).join("\n");
}

/** THE FIGHT IS OVER, AND THEY WILL REMEMBER IT. Kept by person, the last few fights of each. Changes `character`; returns what was written. ⛔ Written whether or not they had a mind in it: that they fought is so. */
export function rememberFight(character, person, { outcome, state = {}, day = null, place = null } = {}) {
  if (!character || !person?.id || !ENDED[outcome]) return null;
  const saw = state.foeSaw || [], most = (won, k) => { const n = {}; for (const s of saw.filter(x => x.won === won)) n[s[k]] = (n[s[k]] || 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || null; };
  const f = { day, how: outcome, ...(place ? { place } : {}), ...(state.foeMind?.wants ? { wanted: state.foeMind.wants } : {}), ...(most("player", "they") ? { hurtBy: most("player", "they") } : {}), ...(most("foe", "you") ? { worked: most("foe", "you") } : {}) };
  const all = { ...(character.fought || {}), [person.id]: [...(character.fought?.[person.id] || []), f].slice(-FOE.fights) };
  character.fought = Object.fromEntries(Object.entries(all).sort(([, a], [, b]) => (a.at(-1)?.day ?? 0) - (b.at(-1)?.day ?? 0)).slice(-FOE.people));
  return f;
}
