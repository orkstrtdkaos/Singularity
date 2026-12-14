// ownsteps.js — CCODE-816 · PEOPLE ACT ON WHAT THEY WANT (Aevi's `po/SPEC_aevi_agent_architecture.md`, §11b). "With want steps she ACTS on them: her shop, her people, what she wants from Silas and for herself move on the
// world's clock whether Silas is home or not." A person of weight with a want of their own is asked, some days, whether they did anything about it. Usually they didn't.
//
// ⛔ LOGGED BEFORE IT IS LIVE. "Shadow first: log what would have moved for a week, then let it write events." A step is written down as what they WOULD have done (`shadow`), and the only one told of it is whoever did it, the next
// time they are asked, so that the log reads as one life. Not the GM, not the mind that speaks in a scene, not the record. When it goes live, every line logged before that stays a shadow.
// ⛔ THEY SAY WHAT THEY SET ABOUT, AND THE ENGINE SAYS HOW IT WENT. They answer with what is so if it comes off and what is so if it doesn't, and one die picks. A mind that tells its own success always has it.
// ⛔ ONE PERSON, ONE QUESTION. Never several in one call: each is told only what they know, and two people in one prompt know each other's secrets.
// ⛔ NEVER FOR THE PLAYER, AND NOBODY DIES OFFSTAGE. What the player's character does, says or feels is refused by code, and so is a death.
// ⛑ THE STORY'S DAYS, NOT THE CALENDAR'S. Nothing moves because somebody opened the game twice.

import { callClaude, parseLooseJSON } from "./claude.js";
import { smartClamp, givenNamePastTitle } from "./namematch.js";
import { whatTheyKnow, keepNames } from "./npcmind.js";
import { drivesOf, rungOf } from "./npcgrown.js";
import { seatOf } from "./npcs.js";
import { stems } from "./truth.js";

/** `rate`: how likely somebody on a rung is to be asked, for each day gone by. `most`: how many are asked at one go; whoever is left over is asked the next time. */
export const STEP = { rate: { significant: 0.1, close: 0.18, legend: 0.22 }, most: 2, wait: 15000, words: 240, log: 60, before: 3, chance: { easy: 80, fair: 60, hard: 35 }, perLevel: 0.5, levelCap: 15 };

const arr = x => (Array.isArray(x) ? x.filter(Boolean) : []);
const plain = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const say = (s, n = STEP.words) => smartClamp(String(s || "").replace(/\s+/g, " ").trim(), n);
const bare = s => String(s || "").replace(/[.\s]+$/, "");
const firstOf = n => { const g = givenNamePastTitle(n); return (g && String(n).split(/\s+/).find(w => w.toLowerCase().startsWith(g))) || n; };   // "Keeper Ilma" is Ilma, and not Keeper
const kept = character => character.ownSteps || (character.ownSteps = { log: [], days: {} });

// ── WHO ──
/** What somebody wants in life, as lines: what their sheet has, written or grown; failing that, the one line the world was made with. Pure. */
export function wantsOf(person, { drives = null, made = null, day = null, rung = null } = {}) {
  const own = arr(drivesOf(drives, person, { day, rung })?.wants); if (own.length) return own;
  return [].concat(made?.wants || []).filter(w => typeof w === "string" && w.trim());
}
/** WHOSE WANTS MAY MOVE TODAY, the longest waiting first, `STEP.most` at the most. A day is rolled for once; whoever comes up and isn't reached stays up. ⛔ Somebody met for the first time starts counting from that day, so an old save
 *  doesn't wake with forty people on the move. `now`: a developer asks, whatever the die says. Nobody under a command has wants of their own to act on. Changes the count on `character.ownSteps.days`; returns `{person, wants, days}`. */
export function whoMightMove(character, { today, npcs = {}, drives = {}, rungs = p => rungOf(p), worldDay = null, not = [], now = false, rng = Math.random } = {}) {
  if (!character || !Number.isFinite(today)) return [];
  const days = kept(character).days, out = [];
  for (const [id, p] of Object.entries(character.npcRegistry || {})) {
    const person = { ...p, id: p?.id || id }; if (!person.name || person.heldOf || person.heardOf || not.includes(person.name) || /^(?:dead|gone|departed)/i.test(person.status || "") || person.held?.depth === "commanded") continue;
    const rung = rungs(person), rate = STEP.rate[rung]; if (!rate) continue;
    const wants = wantsOf(person, { drives: drives[person.id] || null, made: npcs[person.id] || null, day: worldDay, rung }); if (!wants.length) continue;
    const d = days[person.id] || (days[person.id] = { since: today, rolled: today }); if (d.since > today) d.since = d.rolled = today;   // a clock put back
    const fresh = today - d.rolled; d.rolled = today;
    if (fresh > 0 && !d.due && rng() < 1 - (1 - rate) ** fresh) d.due = true;
    if (d.due || now) out.push({ person, rung, wants, days: Math.max(1, today - d.since) });
  }
  return out.sort((a, b) => b.days - a.days).slice(0, STEP.most);
}

// ── THE QUESTION ──
/** `beside`: they have been with the player all this while. `where`: the place they were last known to be. The rest is what `npcmind.whatTheyKnow` needs. Pure. */
export function stepAsk(character, { person, wants, days = 1 }, { beside = false, where = "", ratingLine = "", ...know } = {}) {
  const you = character?.name || "the traveler", { text, things } = whatTheyKnow(character, person, { ...know, place: null }), name = firstOf(person.name), span = days === 1 ? "A day has" : `${days} days have`;
  const system = `You are ${person.name}, one person in a story. You are not its narrator and you are nobody else.
${span} gone by. You have wants of your own. Decide whether you DID anything about one of them in that time, and what.
- Usually nobody does. People work, eat, sleep and wait. If nothing below gives you a reason and a chance, answer {"step": null}. That is the right answer most of the time.
- When you do, it is one thing, of the size one person can do in that time, with what they have. It follows from what is written below.
- You know only what is written below. What isn't there, you don't know: never make up a place, an event or a person. Somebody whose name isn't below, you call by what they are to you.
- It is only what YOU set about. You may go to somebody, ask them, make, mend, hide, find out, offer or refuse something. ${you} has no part in it: never say what they did, said, felt or agreed to, and never that you have asked, told, shown or given them anything. If you need them for it, what you did is make it ready, send word or go looking, and the rest is still to come.
- Nobody else's mind is yours either. If it was to somebody, "well" and "badly" say how it was left: what they know now, what they have from you, whether they would hear you out. Never what they decided, agreed to or will do.
- Nobody dies of it and no town is changed by it.
- It may not come off. Say what is so if it does, and what is so if it doesn't. The game decides which.
- Write it about yourself by name, as it would be told: "${name} went down to the…". At most 30 words each. Plain words.${ratingLine ? `\n- ${String(ratingLine).replace(/^#+\s*/, "").replace(/\s+/g, " ").trim()}` : ""}
Reply with one JSON object and nothing else: {"step": null}, or
{"step": {"want": the number of the want, "did": "what you set about", "hard": "easy, fair or hard for you", "well": "what is so now if it came off", "badly": "what is so now if it didn't", "with": ["anybody else who was in it, by name"], "where": "where you did it", "because": the number of the thing above that moved you, or null, "tells": "what ${you} could see or hear of you doing it, however it goes, or empty if you would keep it from them"}}`;
  const before = arr(character?.ownSteps?.log).filter(s => s.who === person.id).slice(-STEP.before).map(s => `- ${bare(s.did)}. ${s.so}`);
  const user = `${text}${before.length ? `\n\nWHAT YOU HAVE DONE ABOUT IT LATELY, and how it went. It is done: don't do it again.\n${before.join("\n")}` : ""}\n\n${beside ? `You have been with ${you} all this while, day and night. So you did it where the two of you were, in an hour or an evening: you didn't go off anywhere, and they haven't been away.` : `You and ${you} have been apart.${where ? ` You were at ${where}.` : ""}`}\n\nWHAT YOU WANT, by number:\n${wants.map((w, i) => `${i + 1}. ${smartClamp(w, 260)}`).join("\n")}\n\n${know.today != null ? `It is day ${know.today} now. ` : ""}${span} gone by. Did you do anything about one of these?`;
  return { system, user, things };
}

const NONE = /^(?:nothing|nobody|no one|none|no|empty|null|n\/a)\.?$/i, DEATH = /\b(?:dies|died|dead|kill(?:s|ed)?|murder(?:s|ed)?|slain|slew|corpse)\b/i;
const DOES = "said|says|told|tells|gave|gives|agreed|agrees|refused|refuses|promised|promises|kissed|kisses|came|comes|went|goes|took|takes|decided|decides|smiled|nodded|asked|asks|answered|answers|felt|feels|knows|knew|accepted|accepts|thanked|stayed|stays|left|laughed|let|lets";
/** Their answer, bounded: `{step}`, with `step` null when they did nothing, or `{refused}` when it was something they can't have done. Null when there is no answer in it. Pure. */
export function readStep(raw, { character = null, person = null, wants = [], things = [] } = {}) {
  const o = typeof raw === "string" ? parseLooseJSON(raw) : raw; if (!o || typeof o !== "object" || !("step" in o)) return null;
  const s = o.step; if (!s || typeof s !== "object") return { step: null };
  const t = k => { const x = typeof s[k] === "string" ? say(s[k]) : ""; return NONE.test(x) ? "" : x; };
  const step = { did: t("did"), well: t("well"), badly: t("badly"), tells: t("tells"), where: say(t("where"), 80), hard: STEP.chance[plain(s.hard)] ? plain(s.hard) : "fair", want: wants[Number(s.want) - 1] || null, with: arr(s.with).filter(n => typeof n === "string" && n.trim()).map(n => say(n, 60)).slice(0, 4) };
  if (!step.did || !step.well || !step.badly) return { step: null, refused: "it didn't say what they set about and how it might go" };
  if (!step.want) return { step: null, refused: "it named none of their wants" };
  const all = [step.did, step.well, step.badly].join(" "), me = String(character?.name || "").trim(), first = me.split(" ")[0], esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (DEATH.test(all)) return { step: null, refused: "somebody died of it" };
  if (first && new RegExp(`\\b(?:${esc(me)}|${esc(first)})\\s+(?:then |now |also |only |\\w+ly )?(?:${DOES})\\b`, "i").test(all)) return { step: null, refused: `it said what ${first} did` };
  if (first && new RegExp(`\\b(?:asked|told|showed|gave|handed|brought|offered|kissed|begged|pressed|confronted|persuaded|convinced) (?:${esc(me)}|${esc(first)})\\b(?!['’]s)`, "i").test(all)) return { step: null, refused: `it had already happened to ${first}` };
  if (/^(?:you|I)\b/i.test(step.did)) return { step: null, refused: "it wasn't told by name" };
  const because = things.find(x => x.n === Number(s.because)) || null; if (because) step.because = because.text;
  step.with = step.with.filter(n => plain(n) !== plain(person?.name) && plain(n) !== plain(me) && plain(n) !== plain(first));
  return { step };
}

/** Ask one of them. Never throws, and never goes on longer than `wait`. */
export async function askStep(character, who, ask = {}, { call = callClaude, wait = STEP.wait, now = () => Date.now() } = {}) {
  const at = now(); let meta = null, timer = null;
  const done = more => ({ id: who.person.id, who: who.person.name, ms: now() - at, read: meta?.usage ? (meta.usage.input_tokens || 0) + (meta.usage.cache_creation_input_tokens || 0) + (meta.usage.cache_read_input_tokens || 0) : 0, wrote: meta?.usage?.output_tokens || 0, model: meta?.model || null, ...more });
  try {
    const { system, user, things } = stepAsk(character, who, ask);
    const raw = await Promise.race([call([{ role: "user", content: user }], { task: "npc-step", who: who.person.name, system, onMeta: m => { meta = m; } }), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`no answer in ${Math.round(wait / 1000)} seconds`)), wait); })]);
    const r = readStep(raw, { character, person: who.person, wants: who.wants, things }); if (!r) return done({ error: "the answer had no step in it" });
    if (!r.step) return done({ step: null, ...(r.refused ? { refused: r.refused } : {}) });
    const { did, well, badly, tells, where } = r.step, names = keepNames({ did, well, badly, tells, where }, { given: user, known: ask.known || [], offers: ask.offers || [] });
    return done({ step: { ...r.step, ...names.mind }, changed: names.changed });
  } catch (err) { return done({ error: smartClamp(String(err?.message || err), 160) }); } finally { clearTimeout(timer); }
}

// ── WHAT COMES OF IT ──
/** HOW IT WOULD COME TO THE PLAYER (§11b). `intrudes`: it touches somebody who is with them, so it is done or said in front of them. `waits`: it crosses something they have in hand, and lands at the next pause. `lies`: it is there to be
 *  found. `here`: who is with the player, by name. `threads`: what they have in hand, as text; names alone (`people`: everybody's) don't cross one, because everybody's wants name somebody. Pure. */
export function howItLands(step, person, { here = [], threads = [], people = [] } = {}) {
  const near = here.map(plain); if ([person?.name, ...step.with].some(n => near.includes(plain(n)))) return "intrudes";
  const names = new Set(stems([person?.name, ...step.with, ...people].join(" . "))), mine = new Set(stems(`${step.did} ${step.well} ${step.badly}`, names));
  return threads.some(t => { const its = stems(t, names); return its.filter(w => mine.has(w)).length >= (its.length > 20 ? 3 : 2); }) ? "waits" : "lies";
}
/** THE DIE, AND THE LINE ON THE LOG. Whoever was asked starts counting again from today, whether or not they did anything. Changes `character.ownSteps`; returns the line, or null when they did nothing. */
export function settleStep(character, who, r, { today, shadow = true, lands = "lies", rng = Math.random, level = 1 } = {}) {
  const k = kept(character), d = k.days[who.person.id] || (k.days[who.person.id] = { since: today, rolled: today }); if (r.error) { k.failed = (k.failed || 0) + 1; return null; }   // nobody answered: still due
  d.since = d.rolled = today; delete d.due;
  k.asked = (k.asked || 0) + 1; k.ms = (k.ms || 0) + (r.ms || 0); k.read = (k.read || 0) + (r.read || 0); k.wrote = (k.wrote || 0) + (r.wrote || 0);
  if (!r.step) { if (r.refused) k.refused = [...arr(k.refused), { day: today, who: who.person.name, why: r.refused }].slice(-10); return null; }
  const s = r.step, chance = Math.round(STEP.chance[s.hard] + Math.min(STEP.levelCap, (Number(level) || 1) * STEP.perLevel)), roll = 1 + Math.floor(rng() * 100), went = roll <= chance, reg = Object.entries(character.npcRegistry || {}).map(([id, p]) => ({ ...p, id: p?.id || id })).filter(p => p.name);
  const e = { id: `step-${k.log.reduce((n, x) => Math.max(n, Number(String(x.id).slice(5)) || 0), 0) + 1}`, day: today, days: who.days, who: who.person.id, name: who.person.name, want: say(s.want, 160), did: s.did, so: went ? s.well : s.badly, went, roll, chance, ...(s.with.length ? { with: s.with.map(n => seatOf(n, reg)?.id || n) } : {}), ...(s.where ? { at: s.where } : {}), ...(s.tells ? { tells: s.tells } : {}), ...(s.because ? { because: s.because } : {}), lands, ...(shadow ? { shadow: true } : {}) };
  k.log = [...k.log, e].slice(-STEP.log);
  return e;
}
