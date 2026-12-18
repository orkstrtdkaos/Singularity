// battlescene.js — CCODE-829 (§25 of Aevi's `po/SPEC_aevi_agent_architecture.md`): A FIGHT IS ONE MOMENT.
//
// Erik, 12-14: "every legendary has a description, but the conflicts have largely been a huge miss in terms of visualization." The words for
// a fight were cut out of two portraits, so two portraits were drawn beside each other. The two on record before this: "an austere orderer in
// hierarchical robes… and a half-corporeal being at the margins of flesh", and "a heat-scarred zealot… and a weather-cracked champion". Nobody
// in them does anything.
//
// So the words have a fixed shape now, and each part has its owner:
//   who they are   — on file (`look`, one line each), word for word the same in every picture of them. The code puts it in; no model rewrites it.
//   the moment     — who does what to whom, right now. From the line the world tells about the fight, and how it came out.
//   where they are — how close, who is higher, what is between them.
//   their power    — what it looks like when it works. On file too (`powerLook`), and fitted to the moment.
//   scale and cost — how big they are against each other, and what is already broken.
//
// The model fills the parts the file can't know. With no model, or no answer, the same shape is filled from the records. A picture that came
// back is looked at once before it is trusted: two people, touching, doing what was asked.
//
// No I/O here but the two calls, and both can be handed in.

import { callClaude, parseLooseJSON } from "./claude.js";
import { smartClamp } from "./namematch.js";
import { offTheThrone, plainForArt, onlyWhatIs } from "./art.js";   // CCODE-964: the rule moved to art.js, for every picture
export { onlyWhatIs };
import { figureLook, powerPhrase } from "./battleprompt.js";
/** ⛔ CCODE-1127 (Erik, 12-17 20:48: "the Two Who Are One are a man and a woman"): a look that is two people, "two…", "a pair who…" or "a man and a woman…", is two bodies, in a fight and in a portrait. Never "both hands" or "a pair of antlers". Pure. */
export const twoOf = (line) => /^\s*(?:two|a (?:pair|couple)(?!\s+of)|a (?:man|woman) and a (?:man|woman))\b/i.test(String(line || ""));

/** As many whole pieces of a line as there is room for, the first ones first: who wrote it put what matters most there. Pure. */
export const wholePieces = (s, n) => { let out = ""; for (const p of String(s || "").split(/,\s+/)) { if (out && out.length + p.length + 2 > n) break; out += `${out ? ", " : ""}${p}`; } return out; };
const one = (s, n) => smartClamp(String(s ?? "").replace(/[\n*_`]+/g, " ").replace(/\s+/g, " ").trim(), n).replace(/[\s.;,…]+$/, "");

const HOW = {
  killed: { tell: "B dies of this. Show the blow arriving, with B still falling.", beat: (a, b) => `${a} drives the last blow home and ${b} folds around it`, stand: "a stride apart, A over B, B going down on one knee" },
  wounded: { tell: "A drives B back. B is hurt and still standing.", beat: (a, b) => `${a} strikes ${b} full in the side and knocks them back a step`, stand: "an arm's length apart, A leaning in, B thrown onto the back foot" },
  stopped: { tell: "B attacks, and A stops it dead. Show B's blow caught and held.", beat: (a, b) => `${a} catches the blow of ${b} in mid-swing and holds it there`, stand: "face to face and chest to chest, A planted, B at full stretch" },
  stalemate: { tell: "Both push with everything, and they are equal. Show the two powers pressed against each other.", beat: (a, b) => `${a} and ${b} strain against each other, weapons locked between them`, stand: "face to face, feet dug in, leaning into each other at the same height" },
};
/** Two or three words for somebody, out of their own look, for the sentence that says what happens. Pure. */
export function shortLook(look) {
  const head = String(look || "").split(",")[0].trim().replace(/^(?:an?|the|two)\s+/i, "").replace(/\s+(?:past|of|in|with|half(?!-)|grown|turning|fading|moving|seen|through|wrapped|set|bent|about)\b.*$/i, ""), w = head.split(" ");
  return `the ${w.length > 3 ? w.slice(-3).join(" ") : head || "other"}`;
}
/** WHAT THE PICTURE IS MADE FROM, chosen by code. `a` did it and stands left; `b` had it done to them and stands right. `kept`: looks written down earlier for somebody whose file has none. Pure. */
export function battleFacts({ victim = {}, killer = {}, ability = null, place = "", placeLook = "", outcome = "killed", said = "", strike = null, kept = {} } = {}) {
  const who = (f, mine) => { const look = one(wholePieces(offTheThrone(plainForArt(f?.look || kept?.[f?.id] || "")), 200), 200), from = figureLook(f || {});
    return { id: f?.id || null, name: f?.name || "someone", look: look || one(from.look, 170) || "a fighter", filed: !!look, bodies: twoOf(look) ? 2 : 1, temper: one([f?.personality, f?.physicality].filter(x => typeof x === "string").join("; "), 160), power: one(onlyWhatIs(f?.powerLook || (mine && ability ? powerPhrase(ability, f) : f?.fightingStyle) || ""), 170) }; };
  return { a: who(killer, true), b: who(victim, false), how: HOW[outcome] ? outcome : "wounded", craft: ability ? one(`${ability.name}: ${ability.description || ability.narrationHints || ""}`, 260) : "", place: one(place, 60), placeLook: one(plainForArt(placeLook), 200), said: one(said, 300), strike: strike || null };
}

/** THE QUESTION: one instant, in five parts. Pure. */
export function battleAsk(f) {
  const want = [f.a, f.b].map((x, i) => (x.filed ? null : "ab"[i])).filter(Boolean);
  const system = `You stand in front of a fight and tell a painter about ONE INSTANT of it. The painter knows neither of them, reads no names, and paints exactly what you say.
You are told who the two are, how it came out, and the line the world tells about it. Choose the instant where it is decided: something lands, is caught, cracks or gives way. They are touching, or the power of one is touching the other.
Reply with one JSON object and nothing else:
"beat": at most 28 words. Who does what to whom in this instant, with one strong verb, and where it lands: on an arm, a shield, the chest, the ground. Call each of them by two or three words of their look, as "the tall bald man".
"stand": at most 20 words. How close they are, who is higher, what each one's body is doing: feet, knees, back, arms.
"power": at most 22 words. What A's power looks like as it arrives: its light, its colour, what it does to the air and the ground.
"answer": at most 18 words. What B's own power, weapon or guard looks like in the same instant.
"scale": at most 14 words. How big they are against each other, and against the place.
"cost": at most 18 words. What the fight has already broken, on the two of them and around them.
"body": at most 24 words, and only when one of them has a body that isn't a plain human shape (a half that is light or smoke, more limbs, no fixed form): what is there, said as what is there, as "below the ribs only streaming white light, floating above the ground". Otherwise "".
"faces": at most 20 words. Each one's face in this instant, as it is for who they are (their look and temper), never one shared scream.
"caption": at most 26 words, for the gallery, with their names: what A's power did to B, and what it cost B, in one plain sentence. The only part that names them.${want.length ? `\n${want.map(k => `"look_${k}"`).join(" and ")}: at most 32 words. ${want.map(k => k.toUpperCase()).join(" and ")} ${want.length > 1 ? "have" : "has"} no look on file, and this one will be kept: build, age, how many heads tall, face and hair, clothes, one mark, and what they hold.` : ""}
⛔ Only what can be seen. Say what is there: the painter paints every word, so "unhurt" paints a wound and "no helmet" paints a helmet. No names, no feelings, no history, no rules of a game.
⛔ It fits how the fight came out, and their looks as given. Each body is exactly as its look says: never feet, legs, a stance or a weight a look doesn't give them.`;
  const row = (k, x) => `${k}, on the ${k === "A" ? "left" : "right"}: ${x.look}.${x.temper ? ` Who they are: ${x.temper}.` : ""}${x.power ? ` When their power works: ${x.power}.` : ""}`;
  const user = [row("A", f.a), row("B", f.b), `HOW IT CAME OUT: ${HOW[f.how].tell}`, f.craft ? `WHAT A USED: ${f.craft}` : "", f.strike ? `IT WAS: ${String(f.strike).replace(/_/g, " ")}` : "", f.said ? `WHAT THE WORLD SAYS OF IT: ${f.said}` : "", f.place || f.placeLook ? `WHERE: ${[f.place, f.placeLook].filter(Boolean).join(". ")}` : ""].filter(Boolean).join("\n");
  return { system, user };
}
const PARTS = { beat: 200, stand: 150, power: 170, answer: 150, scale: 110, cost: 150, body: 170, faces: 150 };
/** The same shape from the records alone, for when nobody answers. Pure. */
export function plainBattle(f) {
  const h = HOW[f.how], said = h.stand.replace(/\bA\b/g, shortLook(f.a.look)).replace(/\bB\b/g, shortLook(f.b.look));
  return { beat: h.beat(shortLook(f.a.look), shortLook(f.b.look)), stand: said, power: f.a.power, answer: f.b.power, scale: "", cost: "the ground between them broken, dust and splinters in the air", body: "", faces: "" };
}
/** Words with no name in them: each of the two called by their look. Pure. */
export function inLooks(text, f) {
  const names = [f.a, f.b].map(x => [x, String(x.name).split(/[\s,]+/).filter(w => /^\p{Lu}/u.test(w) && w.length > 3 && !/^(?:The|Who|Last|With|From|Called|Master|Keeper)$/.test(w))]);
  const whole = [f.a, f.b].reduce((t, x) => t.split(x.name).join(shortLook(x.look)), String(text || ""));
  return names.reduce((t, [x, ns]) => ns.reduce((u, n) => u.replace(new RegExp(`(?<![\\p{L}])(?:the )?${n.replace(/[^\p{L}'’-]/gu, "")}(?![\\p{L}])`, "gu"), shortLook(x.look)), t), whole);
}
/** The answer, with no name in it and nothing that isn't there. What is missing comes from the records; with no moment in it, it is no answer. → { scene, looks } or null. Pure. */
export function readBattle(raw, f) {
  let o = raw; if (typeof raw === "string") { try { o = parseLooseJSON(raw); } catch { return null; } }
  const get = (k, n) => (typeof o?.[k] === "string" ? one(onlyWhatIs(inLooks(o[k], f).replace(/\bA(?=['’]s)|(?<=[\p{Ll},;] )A\b/gu, shortLook(f.a.look)).replace(/\bB\b/g, shortLook(f.b.look))), n) : "");
  const plain = plainBattle(f), scene = Object.fromEntries(Object.entries(PARTS).map(([k, n]) => [k, get(k, n) || plain[k] || ""])); if (get("beat", PARTS.beat).split(" ").length < 6) return null;
  const looks = {}; for (const k of ["a", "b"]) { const l = get(`look_${k}`, 190); if (!f[k].filed && f[k].id && l.split(" ").length >= 8) looks[f[k].id] = l; }
  // §32a: the gallery's caption keeps their names, so it is read as written
  const caption = typeof o?.caption === "string" ? one(o.caption, 220) : ""; if (caption && [f.a, f.b].some(x => caption.includes(String(x.name).split(/[\s,]+/)[0]))) scene.caption = /[.!?]$/.test(caption) ? caption : `${caption}.`;
  return { scene, looks };
}
/** THE WORDS, in the order a painter needs them: how many, the moment and the power in it, who is who, and then the rest, as much as there is room for. (Tried on the painter the game uses: a power told last was left out of the picture.) `again`: the first picture missed it, so the moment is said twice and the rest is left out. Pure. */
export function battleWords(scene, f, { again = false, max = 860 } = {}) {
  const up = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : ""), n = f.a.bodies + f.b.bodies, count = ["", "", "Two", "Three", "Four"][n] || "Two";
  // ⛔ AEVI §32 (Erik 12-15: "the choirmaster's lower half reappeared"): "seen whole" asked the painter to finish a body that is half light, and "furious" put one scream on both faces
  const lead = `${count} people fighting, caught at the instant it is decided, close together, seen from low down, each with exactly the body their own look gives them, cloth and dust flying`, who = [`On the left, ${f.a.look}`, `On the right, ${f.b.look}`];
  if (again) return [lead, up(scene.beat), ...who, up(scene.body), `They are in contact: ${scene.beat}`, up(scene.power)].filter(Boolean).join(". ");
  let out = [lead, up(scene.beat), up(scene.power), ...who, up(scene.body)].filter(Boolean).join(". ");
  for (const s of [scene.faces, scene.stand, scene.answer, f.place ? `Behind them, ${f.placeLook ? one(f.placeLook, 90) : f.place}` : "", scene.cost, scene.scale].filter(Boolean)) if (out.length + s.length + 2 <= max) out += `. ${up(s)}`;
  return out;
}

/** One fight, once: what was written of it is kept under the fight's own key, so that it is the same fight for ever. `cache` is the save's, and changes. Never throws. → { scene, facts, prompt, composed } */
export async function composeBattle(input, { key, cache = null, call = callClaude } = {}) {
  const kept = {}; for (const x of [input.killer, input.victim]) if (x?.id && typeof cache?.[`look:${x.id}`] === "string") kept[x.id] = cache[`look:${x.id}`];
  let f = battleFacts({ ...input, kept }); const at = `battle:${key}`, had = cache?.[at];
  // §32b: a scene written before a look was filed for one of them is written again, once: the Choirmaster's was written from "thinner than a person should be", and stood him on the balls of his feet
  if (had && typeof had === "object" && had.beat && Array.isArray(had._looks) && had._looks.join("|") === [f.a.look, f.b.look].join("|")) return { scene: had, facts: f, prompt: battleWords(had, f), composed: true };
  let got = null; try { const { system, user } = battleAsk(f); got = readBattle(await call([{ role: "user", content: user }], { task: "battle-scene", system }), f); } catch (err) { console.warn("[battle] told from the records:", err?.message); }
  if (!got) return { scene: plainBattle(f), facts: f, prompt: battleWords(plainBattle(f), f), composed: false };
  if (cache) { cache[at] = got.scene; for (const [id, l] of Object.entries(got.looks)) cache[`look:${id}`] = l; }
  if (Object.keys(got.looks).length) f = battleFacts({ ...input, kept: { ...kept, ...got.looks } });
  got.scene._looks = [f.a.look, f.b.look];   // §32b: what it was written from (the kept copy too): a look filed later writes it again
  return { scene: got.scene, facts: f, prompt: battleWords(got.scene, f), composed: true };
}

// ── LOOK BEFORE YOU KEEP ──
/** What somebody is asked who has the picture in front of them. Pure. */
export function lookAsk(scene, f) {
  return `This picture was drawn for a fight. What was asked for: ${scene.beat}. On the left ${shortLook(f.a.look)}, on the right ${shortLook(f.b.look)}.
Look at it, and reply with one JSON object and nothing else:
{"people": how many people are in it, "touching": true when they touch, or when the weapon or the power of one reaches the other, "beat": "yes" when this is what is happening in it, "nearly" when it is this fight with details off (another light, another grip, a blow that lands higher), "no" when something else is happening or one of the two is plainly somebody else, "wrong": "what is missing or badly drawn, in one line"}`;
}
/** → { ok, why } or null when there is no telling. "Nearly" is good enough: a painter is not a witness, and a redraw is for a picture of something else. Pure. */
export function readLook(raw, f) {
  let o = null; try { o = parseLooseJSON(String(raw || "")); } catch { return null; } if (!o || typeof o !== "object" || !Number.isFinite(Number(o.people))) return null;
  const want = f.a.bodies + f.b.bodies, n = Number(o.people), miss = [n < want ? `${n} of ${want} people` : "", o.touching === false ? "they don't touch" : "", o.beat === false || /^no\b/i.test(o.beat) ? "it isn't what happened" : ""].filter(Boolean);
  return { ok: !miss.length, missed: miss.length, why: miss.length ? [miss.join(", "), one(o.wrong, 160)].filter(Boolean).join(". ") : "" };
}
// ── LOOK AT A MOMENT (CCODE-985: §25's rule 5 for moments, Aevi's §34.3 point 8) ──
/** The moment's own first clause, which is what the look asks about: up to the first full stop, semicolon or long dash. Pure. */
export function momentClause(words) { return one(String(words || "").replace(/\s+/g, " ").trim().split(/(?<=[.;!?])\s|\s[—–]\s/)[0], 200); }
/** What somebody is asked who has the moment in front of them, with the reference of the person in it after it when there is one. Pure. */
export function momentAsk(words, { withRef = false } = {}) {
  return `This picture was drawn for a moment in a story. What was asked for: ${momentClause(words)}.${withRef ? " The second picture is a reference of the person who should be in it." : ""}
Look at ${withRef ? "the first picture" : "it"}, and reply with one JSON object and nothing else:
{"shows": "yes" when it shows that, "nearly" when it is that moment with details off, "no" when it is something else${withRef ? `, "same": true when the person in the reference is in it with the same face, false when they aren't` : ""}, "wrong": what is most wrong with it, in a few words, or ""}`;
}
/** → { ok, missed, why } or null when there is no telling. "Nearly" is good enough, as for a fight. With no reference, nobody is asked whether it's them. Pure. */
export function readMomentLook(raw, { withRef = false } = {}) {
  let o = null; try { o = parseLooseJSON(String(raw || "")); } catch { return null; } if (!o || typeof o !== "object" || o.shows == null) return null;
  const miss = [o.shows === false || /^no\b/i.test(String(o.shows)) ? "it isn't the moment" : "", withRef && o.same === false ? "it isn't the same person" : ""].filter(Boolean);
  return { ok: !miss.length, missed: miss.length, why: miss.length ? [miss.join(", "), one(o.wrong, 160)].filter(Boolean).join(". ") : "" };
}
/** Looks at one moment, the reference after it when there is one. Its own task, `moment-check`, so the door can leave it out at lean and minimal.
 *  Never throws; null is "couldn't look", or the door didn't. */
export async function lookAtMoment(image, words, { ref = null, call = callClaude } = {}) {
  if (!image?.data) return null;
  const pic = x => ({ type: "image", source: { type: "base64", media_type: x.type || "image/jpeg", data: x.data } }), withRef = !!ref?.data;
  try { return readMomentLook(await call([{ role: "user", content: [pic(image), ...(withRef ? [pic(ref)] : []), { type: "text", text: momentAsk(words, { withRef }) }] }], { task: "moment-check" }), { withRef }); }
  catch (err) { console.warn("[moment] nobody looked at it:", err?.message); return null; }
}

// ── LOOK AT A REFERENCE (CCODE-986, §25c: the auto-kept reference is the first good one, looked at) ──
/** What somebody is asked who has a figure made from a portrait in front of them, the portrait after it. Pure. */
export const figureAsk = () => `The first picture should be one person, the whole body from head to feet, on a plain ground: the same person as in the second picture.
Reply with one JSON object and nothing else:
{"people": how many people are in the first picture, "whole": true when the whole body is in it, "same": true when it is the same person as in the second picture, with the same face}`;
/** → { ok, why } or null when there is no telling. Pure. */
export function readFigureLook(raw) {
  let o = null; try { o = parseLooseJSON(String(raw || "")); } catch { return null; } if (!o || typeof o !== "object" || !Number.isFinite(Number(o.people))) return null;
  const miss = [Number(o.people) !== 1 ? `${Number(o.people)} people` : "", o.whole === false ? "not the whole body" : "", o.same === false ? "not the same person" : ""].filter(Boolean);
  return { ok: !miss.length, why: miss.join(", ") };
}
/** Looks at a figure beside the portrait it was made from. Never throws; null is "couldn't look". */
export async function lookAtFigure(image, portrait, { call = callClaude } = {}) {
  if (!image?.data || !portrait?.data) return null;
  const pic = x => ({ type: "image", source: { type: "base64", media_type: x.type || "image/jpeg", data: x.data } });
  try { return readFigureLook(await call([{ role: "user", content: [pic(image), pic(portrait), { type: "text", text: figureAsk() }] }], { task: "picture-check" })); }
  catch (err) { console.warn("[figure] nobody looked at it:", err?.message); return null; }
}

/** Looks at one picture. `image`: { data, type }, small and in base64. Never throws; null is "couldn't look". */
export async function lookAtBattle(image, scene, f, { call = callClaude } = {}) {
  if (!image?.data) return null;
  try { return readLook(await call([{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: image.type || "image/jpeg", data: image.data } }, { type: "text", text: lookAsk(scene, f) }] }], { task: "picture-check" }), f); }
  catch (err) { console.warn("[battle] nobody looked at it:", err?.message); return null; }
}
