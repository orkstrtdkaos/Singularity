/* Singularity — engine/regard.js
 *
 * CCODE-838 (SPEC_aevi_agent_architecture §26): WHAT SOMEBODY THINKS OF YOU COMES OF WHAT YOU DID FOR THEM.
 * "just interacting with NPCs makes them devoted to you pretty quickly.. I think the relationship should be governed by their thinking... did you support their needs and wants or act against them? that way agents for the other
 * side of an arc won't like you more just from talking to them." (Erik, 2026-12-14)
 *
 * The GM moved people by up to two a beat, and the GM likes a warm scene. After seven days of story a rope-hauler stood at ten out of ten. Now the GM only suggests. After a beat that could have mattered to somebody, one small call
 * reads it from where each of them stands, beside what they want, and says: it served that, it cut against that, or neither. With no call, or no answer, a plain rule on the record decides.
 *
 * ⛔ WORDS AREN'T DEEDS. Talk, thanks, a meal, an answer, a promise to do it later: neither. A face you know is the one exception: up one, once, on the day you meet.
 * ⛔ SOME THINGS NOBODY HAS TO JUDGE. A promise kept or broken, a debt paid, a quest of theirs brought further: the record has them, and they count without anybody's opinion.
 * ⛔ SIDES ARE REAL. Somebody whose want is for your quest to fail never comes up while it runs, however the talk goes, and comes down each time you bring it further.
 * ⛔ SLOW AT THE TOP. An ally and a devoted friend take days and deeds behind them. One scene moves somebody up by one, or by two when it cost you something.
 * ⛔ NOBODY IS PUT BACK. Where people stand today is where they stand (Erik: "root cause, not save edits"). What was kept before this rule counts as history, and moves nothing again.
 */
import { callClaude, parseLooseJSON, seededRandom } from "./claude.js";   // CCODE-984: the draw is seeded on the two of them
import { smartClamp, namesMatch } from "./namematch.js";
import { drivesOf, alike, readingsHeld } from "./npcgrown.js";   // CCODE-1114: what they make of the character
import { caseOf, behindWhat } from "./casefile.js";
import { giverRegistryId } from "./quests.js";
import { readClock } from "./worldtime.js";   // ⛔ CCODE-981: fear fades by the story's days
import { postedAt, workAt } from "./holdwork.js";   // ⛔ CCODE-982: a post at a hold is a duty
import { activeCompany, partCompany } from "./company.js";   // ⛔ CCODE-983: who travels with the character, and a leaving

/** `scene` and `cost`: the most one scene brings somebody up, and the most when it cost the character something. `fall`: the most one beat brings them down. `people`: how many are weighed in one beat. `ally`, `devoted`: from what standing on, how many
 *  days they have to have known the character, on how many different days they were helped, and how many times a promise was kept, a debt paid or something risked. */
// CCODE-960 (§30): `log` was 12. Fear, duty and attraction will write to the same log with their `kind`, so it keeps 24, and every trust reader reads only trust's rows (`trustRows`).
export const REGARD = { scene: 1, cost: 2, fall: 2, people: 4, wants: 8, told: 3600, log: 24, moves: 40, refused: 20, wait: 30000, ally: { from: 4, days: 3, helped: 2, kept: 1 }, devoted: { from: 7, days: 10, helped: 4, kept: 3 } };

const arr = x => (Array.isArray(x) ? x : []), say = (x, n = 160) => smartClamp(String(x ?? "").replace(/\s+/g, " ").trim(), n).replace(/[.\s]+$/, ""), num = x => Number(x) || 0, low = x => String(x || "").trim().toLowerCase();

// ── FEAR (§30b, CCODE-981) ──
/** The numbers I proposed and Aevi took (`po/REPLY_ccode_29_30_checked.md`): +2 for violence seen, +3 if somebody died, +2 for a threat that came off; at most +3 a scene,
 *  halved for somebody who stands at the character's tier or above. It falls 1 every 3 quiet days, 2 for mercy, 1 for a promise kept or a threat not carried out.
 *  Above 4 it holds trust where it is. Fear never raises trust. */
export const FEAR = { scene: 3, seen: 2, died: 3, threat: 2, quiet: 3, mercy: 2, kept: 1, holds: 4 };
/** How afraid of the character somebody is now: what was raised, less 1 for every `quiet` days since. `day`: the story's day. Pure. */
export function fearNow(entry, day = null) {
  const f = entry?.regard?.fear; if (!f || !(num(f.n) > 0)) return 0;
  const gone = day != null && f.day != null ? Math.max(0, Math.floor((num(day) - num(f.day)) / FEAR.quiet)) : 0;
  return Math.max(0, Math.min(10, num(f.n) - gone));
}
const dayOf = (character) => { try { return readClock(character?.clock).day; } catch { return null; } };
/** ⛔ CCODE-981 (§30b): FEAR MOVES. `by` > 0 raises it, at most `FEAR.scene` a scene and halved when they are `brave` (at the character's tier or above); `by` < 0 lowers it.
 *  `of` says why, as a short noun phrase with no pronoun in it ("the fight at the ford"), so it reads the same on their page, to the GM and in their own mind. Written in the same log as trust with `kind: "fear"`, which no trust reader counts.
 *  Changes `entry`; returns the move, or null when nothing moved. */
export function frighten(entry, by, { of = "", day = null, scene = "", turn = null, brave = false } = {}) {
  if (!entry || !num(by) || /^dead/i.test(entry.status || "")) return null;
  const r = entry.regard = entry.regard || {}, log = arr(r.log), was = fearNow(entry, day);
  let step = num(by);
  if (step > 0) {
    if (brave) step = Math.floor(step / 2);
    const got = log.filter(l => l.kind === "fear" && l.scene === scene && l.by > 0).reduce((n, l) => n + l.by, 0);
    step = Math.max(0, Math.min(step, FEAR.scene - got));
  }
  const now = Math.max(0, Math.min(10, was + step)); if (now === was) return null;
  r.fear = { n: now, of: step > 0 && of ? say(of) : (r.fear?.of || ""), day };
  r.log = [...log, { day, scene, ...(turn != null ? { turn } : {}), kind: "fear", did: step > 0 ? "feared" : "eased", by: now - was, how: say(of) }].slice(-REGARD.log);
  return { id: entry.id, name: entry.name, kind: "fear", was, now, by: now - was, of: r.fear.of };
}
/** How it is said: "afraid of", "wary of", "uneasy around", or "". Pure. */
export const fearLevel = (n) => (n >= 7 ? "afraid of" : n >= 4 ? "wary of" : n > 0 ? "uneasy around" : "");
/** Fear as words, for their page and the GM's card: "wary of you · because of the fight at the ford". `who`: whom they fear, as the reader is told it. "" when there is none. Pure. */
export function fearWords(entry, day = null, who = "you") {
  const n = fearNow(entry, day), of = entry?.regard?.fear?.of;
  return n ? `${fearLevel(n)} ${who}${of ? ` · because of ${of}` : ""}` : "";
}

// ── DUTY (§30c2, CCODE-982) ──
/** What somebody holds they owe the character. The numbers I proposed and Aevi took: sworn 6, pledged 5, posted 4, hired 3, and ±2 from one read of their own values.
 *  It is fed by the character keeping their half (+1 each, at most +2) and broken by not keeping it (−2 each) and by wages owed (−2 while they are). */
export const DUTY = { sworn: 6, pledged: 5, posted: 4, hired: 3, lean: 2, kept: 2, broken: 2, owed: 2 };
const LOYAL = /\b(?:loyal\w*|oaths?|sworn|duty|duties|honou?r\w*|serv(?:e|es|ice|ing)|faith\w*|fealty|obligations?|(?:their|his|her|my) word)\b/i;
const COIN = /\b(?:coin|gold|silver|money|profit\w*|wealth\w*|rich\w*|fortunes?|wages?|pay|paid|crystals?|scrip)\b/i;
/** How their own values lean on a duty: +2 for somebody whose wants speak of an oath, loyalty or service, −2 for somebody in it for the coin
 *  (the same wage that holds an old soldier barely touches them), 0 for both or neither. Read once, when the duty begins. `authored`: their sheet. Pure. */
export function dutyLean(character, entry, authored = null) {
  const t = wantsOf(character, entry, { authored }).filter(w => !/^not this/.test(w.text)).map(w => w.text).join(" · ");
  const loyal = LOYAL.test(t), coin = COIN.test(t);
  return loyal && !coin ? DUTY.lean : coin && !loyal ? -DUTY.lean : 0;
}
/** What the record says somebody owes the character today, the strongest first: an oath (`sworn`), a promise they made the character and haven't kept yet
 *  (`pledged`), a hold they keep or a watch they stand (`posted`), or work at a hold for its wages (`hired`). `null` when nothing. Pure. */
export function dutySource(character, entry) {
  if (!entry || /^dead/i.test(entry.status || "")) return null;
  const id = String(entry.id || "");
  if ([entry.bondType, entry.kin, entry.bondStage].includes("sworn")) {
    const h = arr(entry.history).map(x => String(x).match(/^\[d(\d+)\] Your bond becomes sworn/)).find(Boolean);
    return { kind: "sworn", ref: "oath", terms: "", since: h ? Number(h[1]) : null };
  }
  const pledge = id && arr(character?.toCome).find(e => e && !e.came && !e.kept && !e.broken && !e.hidden && !e.untrue && String(e.owes?.id || "") === id && e.to?.id === "you");
  if (pledge) return { kind: "pledged", ref: `pledge:${pledge.id}`, terms: say(pledge.text, 120), since: pledge.day ?? null };
  const h = id ? postedAt(character, id) : null;
  if (h) {
    const name = h.name || "a hold", steward = String(h.steward || "") === id, watch = arr(h.garrison).map(String).includes(id);
    return steward ? { kind: "posted", ref: `keep:${h.id}`, holdId: h.id, terms: `keeping ${name}` }
      : watch ? { kind: "posted", ref: `watch:${h.id}`, holdId: h.id, terms: `on watch at ${name}` }
      : { kind: "hired", ref: `crew:${h.id}`, holdId: h.id, terms: `working at ${name}` };
  }
  const w = id ? workAt(character, id) : null;
  if (w) return { kind: "hired", ref: `work:${w.holdId}`, holdId: w.holdId, terms: `working at ${w.holdName}` };
  const c = id && Object.values(character?.worldState?.assignments || {}).find(a => a && String(a.npcId || "") === id && a.status !== "done" && a.status !== "failed");
  if (c) return { kind: "posted", ref: `charge:${say(c.charge, 60)}`, holdId: c.holdId || null, terms: `charged with ${say(c.charge, 80)}` };
  return null;
}
const DUTY_ENDS = { sworn: "the oath was released", pledged: "what they pledged came due", posted: "the post ended", hired: "the work ended" };
/** ⛔ CCODE-982 (§30c2): DUTY KEPT IN STEP WITH THE RECORD. A duty begins when its source does, its strength read once from its kind and their values,
 *  and ends cleanly when what it was for ends. `people`: the authored sheets by id. Changes them; returns what began and what ended. */
export function refreshDuties(character, { day = null, scene = "", people = null } = {}) {
  const out = [];
  for (const p of Object.values(character?.npcRegistry || {})) {
    if (!p || typeof p !== "object") continue;
    const src = dutySource(character, p), d = p.regard?.duty, live = d && !d.over, same = live && src && src.ref === d.ref;
    if (same) { if (src.terms && src.terms !== d.terms) d.terms = src.terms; continue; }
    const r = p.regard = p.regard || {}, row = (did, how) => { r.log = [...arr(r.log), { day, scene, kind: "duty", did, by: 0, how }].slice(-REGARD.log); };
    if (live) { d.over = { day, why: src ? "it became another duty" : DUTY_ENDS[d.kind] || "what it was for ended" }; row("released", d.over.why); out.push({ id: p.id, name: p.name, ended: d.kind, why: d.over.why }); }
    if (!src) continue;
    const lean = dutyLean(character, p, people?.[p.id] || null);
    r.duty = { kind: src.kind, to: "you", ref: src.ref, terms: src.terms, since: src.since ?? day, ...(src.holdId ? { holdId: src.holdId } : {}), strength: Math.max(0, Math.min(10, DUTY[src.kind] + lean)), lean, kept: 0, missed: 0 };
    row("bound", `${src.kind}${src.terms ? `: ${src.terms}` : ""}`); out.push({ id: p.id, name: p.name, began: src.kind });
  }
  return out;
}
/** How strongly a live duty holds them now, 0 to 10, with `owed` when the wages of the hold it is at are owed. `null` when there is none. Pure. */
export function dutyNow(character, entry) {
  const d = entry?.regard?.duty; if (!d || d.over) return null;
  const owed = d.holdId != null && num(arr(character?.holdings).find(h => h && String(h.id) === String(d.holdId))?.arrears) > 0;
  return { ...d, owed, n: Math.max(0, Math.min(10, num(d.strength) + Math.min(DUTY.kept, num(d.kept)) - DUTY.broken * num(d.missed) - (owed ? DUTY.owed : 0))) };
}
/** What it is, said of them: "sworn to you since day 12", "keeping Cairn Hold for you", "pledged to you: to bring the salt". `who`: whom they owe, as the reader is told it. Pure. */
export function dutyWhat(character, entry, who = "you") {
  const d = dutyNow(character, entry); if (!d) return "";
  const since = d.since != null ? ` since day ${d.since}` : "";
  return d.kind === "sworn" ? `sworn to ${who}${since}` : d.kind === "pledged" ? `pledged to ${who}${d.terms ? `: ${d.terms}` : ""}` : d.kind === "hired" ? `${d.terms}, paid by ${who}` : `${d.terms} for ${who}${since}`;
}
/** Duty as words for their page and the GM's card: "sworn to you since day 12, and means it · their wages are owed". "" when there is none. Pure. */
export function dutyWords(character, entry, who = "you") {
  const d = dutyNow(character, entry); if (!d) return "";
  const how = d.n >= 7 ? "and means it" : d.n >= 4 ? "and holds to it" : d.n >= 1 ? "though it wears thin" : "though it hardly holds them now";
  return `${dutyWhat(character, entry, who)}, ${how}${d.owed ? " · their wages are owed" : ""}${num(d.missed) ? ` · ${who === "you" ? "you haven't" : `${who} hasn't`} kept ${who === "you" ? "your" : "their"} half` : ""}`;
}

// ── WHAT IT COMES TO: DO THEY STAY? (§30c3, CCODE-983) ──
/** My numbers that Aevi took: what holds them is trust above 0, duty, half their attraction, and fear. Strain gains 1 a day held by fear alone and 2 for a
 *  wage missed (each pass of 3 days) or a value crossed. It comes down 1 for a kindness and 2 when owed wages are paid. They leave when strain passes what
 *  holds them, and only after two signs, each told in a scene of its own. */
export const STRAIN = { fearDay: 1, wage: 2, crossed: 2, eased: 1, paid: 2, pass: 3, signs: 2, most: 20 };
/** How they go says which thread held them last (§30c3). */
export const LEAVES = { fear: "gone in the night, perhaps with something of the character's, perhaps to somebody who can protect them", duty: "to the character's face, with notice, the keys on the table",
  trust: "after a quarrel, with the reasons said", attraction: "and it hurts, and it's told that way" };
/** THE ONE OVERALL READING, made from the four and never in place of them, and never stored: `{ trust, duty, attraction, fear, holds, strain, over, last, signs, left }`.
 *  `last`: the thread that holds them most, which is how they'd go. Pure. */
export function holdsOf(character, entry, day = null) {
  const trust = Math.max(0, num(entry?.relationship)), duty = dutyNow(character, entry)?.n || 0, attraction = Math.floor(pullNow(entry, day) / 2), fear = fearNow(entry, day);
  const s = entry?.regard?.strain || {}, strain = num(s.n), holds = trust + duty + attraction + fear;
  const top = [["fear", fear], ["duty", duty], ["trust", trust], ["attraction", attraction]].reduce((a, b) => (b[1] > a[1] ? b : a));
  return { trust, duty, attraction, fear, holds, strain, over: strain > holds, last: top[1] > 0 ? top[0] : "trust", signs: num(s.signs), left: s.left || null };
}
/** Moves strain by `by`, keeping the last three reasons it rose. Changes `entry`; returns how much it moved. */
export function strainBy(entry, by, why = "", day = null) {
  if (!entry || !num(by)) return 0;
  const r = entry.regard = entry.regard || {}, s = r.strain = r.strain || { n: 0, why: [], day }, was = num(s.n);
  s.n = Math.max(0, Math.min(STRAIN.most, was + num(by))); if (by > 0 && why) s.why = [...arr(s.why), say(why, 100)].slice(-3);
  return s.n - was;
}
/** Who strain is kept for: whoever travels with the character or holds a live duty to them. ⛔ Bonded companions (Marrow, Quill) have a bond of their own
 *  and stay out of version one; another player's character is never on the registry this reads. Pure. */
function boundTo(character, entry, company) {
  if (!entry?.id || /^dead/i.test(entry.status || "") || arr(character?.companions).some(c => String(c?.id || c) === String(entry.id))) return false;
  return company.has(String(entry.id)) || !!dutyNow(character, entry);
}
/** Takes somebody out of every post they hold at the character's holds, and out of a charge, when they leave. Changes the character. */
function leavePosts(character, id) {
  for (const h of arr(character?.holdings)) {
    if (!h) continue;
    if (String(h.steward || "") === id) h.steward = null;
    for (const k of ["garrison", "crew"]) if (Array.isArray(h[k])) h[k] = h[k].filter(x => String(x) !== id);
  }
  for (const a of Object.values(character?.worldState?.assignments || {})) if (a && String(a.npcId || "") === id && a.status !== "done" && a.status !== "failed") { a.status = "failed"; a.why = "they left you"; }
}
/** ⛔ CCODE-983 (§30c3): STRAIN, THE SIGNS AND THE LEAVING, kept each beat for everybody bound to the character. `at`: `{ day, scene, turn }`; `here`: the names in
 *  the beat. Fear alone adds 1 a day; wages owed add 2 each pass; paid, 2 comes off. When strain passes what holds them, their card says so from the next beat,
 *  and a sign is counted when they were in a beat with it on their card, one a scene. After two, their card says they leave; the next beat they're in, they
 *  have gone, out of the company and any post, and their duty ends. Below what holds them again, the signs start over. Changes them; returns what happened. */
export function strainTick(character, { day = null, scene = "", turn = null, here = null } = {}) {
  if (day == null) return [];
  const out = [], company = new Set(activeCompany(character).map(m => String(m.npcId)));
  for (const p of Object.values(character?.npcRegistry || {})) {
    if (!p || typeof p !== "object" || p.regard?.strain?.left) continue;
    const bound = boundTo(character, p, company);
    if (!bound && !p.regard?.strain) continue;
    const r = p.regard = p.regard || {}, st = r.strain = r.strain || { n: 0, why: [], day }, d = dutyNow(character, p), h0 = holdsOf(character, p, day);
    if (bound && day > num(st.day ?? day) && h0.fear > 0 && !h0.trust && !h0.duty && !h0.attraction) strainBy(p, STRAIN.fearDay * (day - num(st.day)), "held by fear alone", day);
    if (d?.owed) {
      if (st.owedSince == null) st.owedSince = day;
      const passes = Math.floor((day - st.owedSince) / STRAIN.pass) + 1, done = num(st.owedPasses);
      if (passes > done) { strainBy(p, STRAIN.wage * (passes - done), "their wages are owed", day); st.owedPasses = passes; }
    } else if (st.owedSince != null) { delete st.owedSince; delete st.owedPasses; strainBy(p, -STRAIN.paid, "", day); }
    st.day = day;
    const h = holdsOf(character, p, day), isHere = !Array.isArray(here) || here.some(n => namesMatch(n, p.name));
    if (!h.over || !bound) { if (st.signs || st.overTurn != null) { st.signs = 0; delete st.overTurn; delete st.signScene; delete st.leaveTurn; } continue; }
    if (st.overTurn == null) { st.overTurn = turn ?? scene; continue; }   // their card says so from the next beat
    if (!isHere || (turn ?? scene) === st.overTurn) continue;
    if (num(st.signs) < STRAIN.signs) {
      if (st.signScene === scene) continue;   // one sign a scene
      st.signs = num(st.signs) + 1; st.signScene = scene; if (st.signs >= STRAIN.signs) st.leaveTurn = turn ?? scene;
      out.push({ id: p.id, name: p.name, sign: st.signs });
    } else if ((turn ?? scene) !== st.leaveTurn) {
      const id = String(p.id), how = h.last;
      if (company.has(id)) partCompany(character, id, { day, why: `they left: ${LEAVES[how]}` });
      leavePosts(character, id);
      st.left = { day, how };
      if (r.duty && !r.duty.over) r.duty.over = { day, why: "they left" };
      r.log = [...arr(r.log), { day, scene, ...(turn != null ? { turn } : {}), kind: "strain", did: "left", by: 0, how: LEAVES[how] }].slice(-REGARD.log);
      out.push({ id: p.id, name: p.name, left: how });
    }
  }
  return out;
}
/** The reading, short of leaving, for the GM's card: whether they'd stand between the character and a blade, do what's asked, or refuse an order and
 *  hold back what they know; and the sign or the leaving when it's due. Only for somebody bound to the character. "" otherwise. Pure. */
export function stayReading(character, entry, day = null) {
  if (!boundTo(character, entry, new Set(activeCompany(character).map(m => String(m.npcId))))) return "";
  const h = holdsOf(character, entry, day), you = character?.name || "the character", s = entry?.regard?.strain || {}, why = arr(s.why).join("; ");
  if (h.over && h.signs >= STRAIN.signs) return ` ⛔ LEAVING: they have had enough, and this scene they leave ${you}, ${LEAVES[h.last].replace(/the character/g, you)}. Tell it as it happens, never as a line in a receipt.`;
  if (h.over) return ` ⚑ WEARING THIN${why ? ` (${why})` : ""}: show a sign of it this scene, not yet a leaving: short answers, a pack half packed, a question about the pay. ${you} can mend it: pay, apologise, let them off what they won't do, or let them go well.`;
  const m = h.holds - h.strain;
  return m >= 6 && (h.trust >= 3 || h.duty >= 6) ? ` STAYS: they would stand between ${you} and a blade.` : m <= 2 ? ` STAYS, BARELY: they'd refuse an order that crosses them, and hold back what they know.` : "";
}

// ── ATTRACTION (§30c, CCODE-984) ──
/** My numbers that Aevi took: the draw is the lower of two seeded d10s, so about 1 in 6 is drawn to the character (7 or more), and 2 lower for somebody
 *  already with someone (Erik 12-17 06:52). Attraction rises 1 a scene together at a draw of 7 or more, 1 every second scene at 4 to 6, and not at all
 *  below; it can't pass the draw, and falls 1 every 10 days apart. The character's own draw is one seeded d10, told only at 8 or more, as something
 *  noticed. The stages need attraction 3, 5, 6 and 7 beside trust's 2, 4, 6 and 8, half again as high (to 10) for somebody already with someone. */
export const PULL = { strong: 7, some: 4, apart: 10, noticed: 8, taken: 2, show: 3, scale: 1.5, floors: { courting: 3, together: 5, committed: 6, partner: 7 } };
const d10 = rng => 1 + Math.floor(rng() * 10);
/** Attraction now: what was built, less 1 for every 10 days since they were last together. Pure. */
export function pullNow(entry, day = null) {
  const n = num(entry?.regard?.pull), seen = entry?.regard?.draw?.seen;
  if (!(n > 0)) return 0;
  return Math.max(0, n - (day != null && seen != null ? Math.floor(Math.max(0, num(day) - num(seen)) / PULL.apart) : 0));
}
/** THE DRAW, made once and hidden, the first time the record sees them together: `{ them, you, day, seen, scenes }`, from dice seeded on the two of them,
 *  so a reload never changes it. `taken`: they are already with somebody, and it is 2 lower. A romance the record already has keeps what it has.
 *  Changes `entry`; returns the draw. */
export function drawFor(character, entry, { day = null, taken = false } = {}) {
  const r = entry.regard = entry.regard || {}; if (r.draw) return r.draw;
  const rng = seededRandom(`draw:${character?.id || character?.name || "you"}:${entry.id || entry.name}`);
  let them = Math.max(1, Math.min(d10(rng), d10(rng)) - (taken ? PULL.taken : 0)); const you = d10(rng);
  const had = entry.bondType === "romantic" && entry.bondStage ? PULL.floors[entry.bondStage] || 0 : 0;   // ⛑ a romance under way keeps going
  if (had) { them = Math.max(them, had); r.pull = Math.max(num(r.pull), had); }
  return (r.draw = { them, you, day, seen: day, scenes: 0 });
}
/** ⛔ CCODE-984 (§30c): ATTRACTION, KEPT EACH BEAT for everybody `here` who can be romanced (`canRomance(person)`: the gate). `takenOf(person)`: who they are
 *  already with, or null. Here talk counts: a scene together moves it where there's a draw and does nothing where there isn't. It never raises trust.
 *  Changes them; returns the moves. */
export function pullTick(character, { day = null, scene = "", here = null, canRomance = null, takenOf = null } = {}) {
  if (day == null || !Array.isArray(here) || typeof canRomance !== "function") return [];
  const out = [];
  for (const p of Object.values(character?.npcRegistry || {})) {
    if (!p?.id || /^dead/i.test(p.status || "") || !here.some(n => namesMatch(n, p.name))) continue;
    const open = !!canRomance(p); if (!open && !p.regard?.draw) continue;
    const d = drawFor(character, p, { day, taken: !!takenOf?.(p) }); if (d.lastScene === scene) continue;
    const was = pullNow(p, day); d.lastScene = scene; d.scenes = num(d.scenes) + 1; d.seen = day;
    const step = !open ? 0 : d.them >= PULL.strong ? 1 : d.them >= PULL.some && d.scenes % 2 === 0 ? 1 : 0, now = Math.min(d.them, was + step);
    p.regard.pull = now; if (now !== was) out.push({ id: p.id, name: p.name, was, now });
  }
  return out;
}
/** Can a romantic stage be entered on attraction? `{ ok, n, need }`; `taken`: half again as high, to 10, so it's hard and never barred. Pure. */
export function pullFor(entry, stage, { day = null, taken = false } = {}) {
  const base = PULL.floors[stage], n = pullNow(entry, day); if (base == null) return { ok: true, n, need: 0 };
  const need = taken ? Math.min(10, Math.ceil(base * PULL.scale)) : base;
  return { ok: n >= need, n, need };
}
/** For the GM's card, of somebody in the scene: their pull toward the character, and the character's own toward them, each told as what it is. Pure. */
export function pullForGM(character, entry, day = null) {
  const you = character?.name || "the character", d = entry?.regard?.draw; if (!d) return "";
  const theirs = pullNow(entry, day) >= PULL.show ? ` ⚘ DRAWN TO ${you}: they may show it first, in their own people's way. It buys nothing: they keep their secrets, their side and their price. It changes how they look at ${you}, what they'd risk, and what it costs them to be against ${you}.` : "";
  const mine = num(d.you) >= PULL.noticed ? ` ⚘ ${you} IS DRAWN TO THEM, the character's own feeling and not the player's choice: tell it as something ${you} notices, and it may colour one of the four choices. Never say, do or promise anything for ${you} because of it; the player can go another way, and nothing is taken from them for it.` : "";
  return theirs + mine;
}

// ── WORDS AND DEEDS ──
const PLEASANT = /^(?:(?:just|only|simply|openly|plainly|kindly|quietly|gently|warmly|politely|honestly|calmly|carefully|briefly|again|also|then|did|has|have|had|was|were|is|are|kept|by|for|while|in|with)\s+)*(?:talk\w*|chat\w*|convers\w*|sp[eo]a?k\w*|spoken|sa(?:y|id|ys|ying)(?! nothing)|t(?:ell|old|ells|elling)(?! (?:nobody|no one|nothing))|ask\w*|answer\w*|repl(?:y|ied|ies|ying)|listen\w*|hear(?:d|s|ing)?|thank\w*|prais\w*|compliment\w*|greet\w*|welcom\w*|nod\w*|smil\w*|laugh\w*|jok\w*|agree\w*|promis\w*|swore|swear\w*|vow\w*|explain\w*|introduc\w*|apologi\w*|assur\w*|reassur\w*|comfort\w*|encourag\w*|sympath\w*|acknowledg\w*|respect\w*|trust\w*|believ\w*|admir\w*|look\w*(?! (?:after|for|into|through))|sat|sit(?:s|ting)?|ate|eat(?:s|ing)?|dr[aiu]nk\w*|walk\w* (?:beside|with)|st(?:ood|and\w*) (?:beside|with|by)|honest\w*|friendl\w*|kind(?:ly|ness)?|polite\w*|courteous\w*|open\w* up to|patien\w*|shar(?:e|ed|es|ing) (?:a |an |the |some |her |his |their |your )?(?:meal|supper|breakfast|bread|tea|drink|cup|word|words|story|stories|joke|laugh|moment|silence|name|thought|thoughts|feeling|feelings)|offer\w*|g[ai]ve\w* (?:her|his|their|your|a|an) (?:name|word|compliment|honest answer|answer|promise|smile|nod)|treat\w* \w+ (?:with|as|kindly|fairly|well)|sh[eo]w\w* (?:\w+ )?(?:respect|interest|kindness|patience|trust|concern|sympathy))\b/i;
const WHO = /^(?:(?:and|but|then|she|he|they|you|it|the character|the traveler|the player)\s+)+/i;
/** Is this only talk: every part of it words, company or good manners? "Told the guard off and paid her fine" isn't. `you`: the character's name. Pure. */
export function onlyTalk(text, you = "") {
  const names = String(you || "").split(/\s+/).filter(w => w.length > 2).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), own = names.length ? new RegExp(`^(?:(?:${names.join("|")})\\s+)+`, "i") : null;
  const parts = String(text || "").replace(/\blook(?:s|ed|ing)? after\b/gi, "tended").split(/\s*[,;.]\s*|\s+(?:and|then|while|before|after)\s+/i).map(p => { let s = p.trim(); for (let i = 0; i < 2; i++) { if (own) s = s.replace(own, ""); s = s.replace(WHO, ""); } return s; }).filter(Boolean);
  return !parts.length || PLEASANT.test(parts[0]) && parts.slice(1).every(p => PLEASANT.test(p) || !DEED.test(p));
}
/** A part that isn't talk by its first word still has to have something done in it. */
const DEED = /\b(?:paid|pays?|pulled|carried|carries|hauled|held off|fought|fights?|mended|healed|saved|freed|found|brought|gave up|gave (?:him|her|them|back)|handed|returned|stole|took|broke|cut|burn\w*|hid|guarded|shielded|bled|risked|went back|fixed|repaired|built|won|lost|stopped|rescued|cleared|untied|lifted|worked|followed|fetched|buried|tended|bound|kept (?:watch|the|his|her|their))\b/i;

/** ⛔ CCODE-842 (Aevi's F239): SAYING OR SHOWING WHAT YOU KNOW COSTS NOTHING, and nor does the time it took. Sol rose two on the day they met, and the cost given was "you revealed what you have learned of the ring's pattern". What was really given up or risked, or "". Pure. */
const FREE = /^(?:(?:you|she|he|they|just|only|simply|had|have|has|having|to|by|openly|freely|honestly)\s+)*(?:reveal|sho(?:w|wed|wn|wing)\b|shar(?:e|ed|ing) (?:what|how|why|that|(?:\w+ ){0,3}?(?:knowledge|findings?|news|word|secrets?|truth|drawings?|notes?|maps?|story|stories))\b|t(?:old|ell)|explain|admit|disclos|confess|confid|describ|let (?:\w+ ){1,3}(?:know|see)|open(?:ed|ing)? up|trust|(?:gave|giving|give|spent|spending|took|taking) (?:\w+ ){0,3}?(?:time|attention|effort|trust|honesty|word|answer|knowledge|moment|hour)|(?:a|an|some|your|her|his|their|the|little|more|much)? ?(?:time|attention|effort|trust|honesty|openness|knowledge|moment|hour|candou?r|patience)\b)/i, DEAR = /\b(?:risk\w*|danger\w*|blood|bled|bleed\w*|wound\w*|hurt|injur\w*|pain|burn\w*|scar\w*|life|scrip|shards?|coins?|money|paid|pay|price|fine|lost|los(?:e|ing|s)|gave up|giving up|sacrific\w*|broke|health|arrest\w*|enem\w*)\b/i;
export const realCost = (text, you = "") => { const s = say(text, 100); return !s || /^(?:none|nothing|no|empty|n\/a|0)$/i.test(s) || (!DEAR.test(s) && (FREE.test(s) || onlyTalk(s, you))) ? "" : s; };

/** What the character did, said to the player: "you carried her load down". Pure. */
/** A promise without its own opening: "Vell Saumblau promised Ansel Orrow she will come back" is "to come back". */
const promised = (text, name = "") => { const t = say(text, 200), first = String(name).split(/\s+/)[0], m = first && new RegExp(`^(?:${first.replace(/[^\p{L}\p{N}]/gu, ".")}[^,.;]{0,40}?|you|she|he|they)\\s+(?:has |have )?promised\\s+[^,.;]{0,60}?\\b(?:that\\s+)?(?:(?:she|he|they|you)\\s+(?:will|would|['’]ll)|to)\\s+(.+)$`, "iu").exec(t); return m ? `to ${m[1].replace(/\band will\b/g, "and")}` : t; };
const asYou = (text, name = "") => { let s = say(text, 140); for (const w of [...String(name).split(/\s+/), "you", "she", "he", "they"]) if (w && low(s).startsWith(`${low(w)} `)) s = s.slice(w.length + 1); return s ? `you ${s.replace(/^\p{Lu}(?=\p{Ll})/u, l => l.toLowerCase())}` : ""; };

// ── WHAT THEY WANT ──
/** Everything on record of what somebody wants, needs, fears or won't have, each `{ text, secret }`: their sheet's, what grew, what they wanted last, and the quest they gave. `authored` is their sheet's drives. Pure. */
export function wantsOf(character, entry, { authored = null, quests = [], day = null, rung = null } = {}) {
  const d = drivesOf(authored, entry, { day, rung }) || {}, m = entry?.mind || {}, out = [], add = (t, { as = "", secret = false } = {}) => { const of = say(t); if (of && !out.some(o => alike(o.of, of))) out.push({ text: `${as}${of}`, of, ...(secret ? { secret: true } : {}) }); };
  for (const q of quests) if (q.giver === entry?.id) add(`“${q.title}” to come out well${q.objective ? `: ${q.objective}` : ""}`);
  for (const t of arr(d.wants)) add(t); if (!arr(d.wants).length && d.driveSummary) add(d.driveSummary); if (m.wants) add(m.wants);
  for (const t of [...arr(d.keepsBack), m.hides].filter(Boolean)) add(t, { as: "that this stays hidden: ", secret: true });
  for (const t of arr(d.fears)) add(t, { as: "not this, which they fear: " }); for (const t of [...arr(d.refuses), ...arr(d.pushesBackWhen)]) add(t, { as: "not this, which they won't have: " });
  return out.slice(0, REGARD.wants).map(({ of, ...w }) => w);
}

// ── SIDES ──
/** ⛔ CCODE-848 (Aevi's F259) — A SIDE IS A WANT THAT THE QUEST FAIL. Motet was put on the other side of "The Thin Door" for wanting to choose how and where what the rings say is told, and Sol for wanting to set the pace of what
 *  Maren learns; three lines since said "it helped with what they want" and ended in "No change", and Motet kept her word and walked up at night. Wanting a say in how, or when, isn't wanting it to fail. Pure. */
const FAILS = /\b(?:fail\w*|stop(?:s|ped|ping)?|halt\w*|thwart\w*|prevent\w*|sabotag\w*|ruin\w*|wreck\w*|destroy\w*|abandon\w*|giv(?:e|es|en|ing) (?:it |this |that |the \w+ )?up|turn(?:s|ed)? back|(?:go|goes|gone|went|going) home|(?:come|comes|came) to nothing|never (?:be |been )?(?:\w+ )?(?:found|opened|read|reached|known|learned|finished|done|solved|crossed|entered|returned|told)|(?:nobody|no one|no-one|none) (?:ever )?(?:to )?(?:find|finds|learn|learns|know|knows|open|opens|read|reads|reach|reaches|cross|crosses|enter|enters)|(?:stay|stays|remain|remains|kept|keep|keeps|left|leave)(?: [\w'’-]+){0,3}? (?:shut|closed|sealed|hidden|buried|lost|secret|unread|unopened|unfound|undisturbed)|not (?:to )?(?:be )?(?:found|opened|read|reached|finished|done|solved|crossed|entered)|bur(?:y|ies|ied)|silenc\w*|kill\w*|out of the way)\b/i;
export const wantsItToFail = (text) => FAILS.test(String(text || ""));
const TIMEWORDS = /^(?:with|that|this|will|from|they|them|their|have|been|before|after|into|what|when|where|which|would|could|should|about|there|here|then|than|your|light|night|dawn|dusk|morning|evening|tonight|tomorrow|today|hour|hours|bell|first|last|back)$/;
const content = s => new Set(String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").split(" ").filter(w => w.length > 3 && !TIMEWORDS.test(w)));
/** …and somebody who kept their word for it, since they were marked, has shown which side they are on: a promise of theirs that came out kept, about what the quest is about. Pure. */
function keptForIt(character, entry, q, since = null) {
  const of = content(`${q.title || ""} ${q.objective || ""} ${arr(q.stages).map(s => s?.text || s?.objective || s?.title || "").join(" ")}`);
  return arr(character?.toCome).some(e => e?.came === "kept" && !e.hidden && e.owes?.id && e.owes.id === entry?.id && (since == null || (e.on?.day ?? e.day ?? since) >= since) && [...content(e.text)].some(w => of.has(w)));
}
/** Their mark on this quest, as it stands: a want that it fail, and no word of theirs kept for it since. Whether or not it still runs. Pure. */
const marked = (character, entry, q) => { const a = entry?.regard?.against; return !!a && !!q && a.quest === q.id && wantsItToFail(a.want) && !keptForIt(character, entry, q, a.day ?? null); };
/** The quest somebody is against, while the character is still on it: `{ quest, title, want }`, or null. Pure. */
export function sideOf(character, entry) {
  const a = entry?.regard?.against, q = a && arr(character?.quests).find(x => x?.id === a.quest);
  return q && q.status === "active" && marked(character, entry, q) ? { quest: q.id, title: q.title || a.title, want: a.want || "" } : null;
}
/** Somebody has been found to be against a quest, or no longer to be. Changes `entry`. */
export function setSide(character, entry, questId, { want = "", day = null } = {}) {
  if (!entry) return null;
  const q = questId && arr(character?.quests).find(x => x?.status === "active" && (x.id === questId || low(x.title) === low(questId)));
  if (!q) { if (entry.regard?.against && !questId) delete entry.regard.against; return null; }
  const r = entry.regard = entry.regard || {}, was = r.against;
  if (!wantsItToFail(say(want) || (was?.quest === q.id ? was.want : ""))) return sideOf(character, entry);   // ⛔ CCODE-848 (F259): no want that it fail, no side
  r.against = { quest: q.id, title: q.title || q.id, day: was?.quest === q.id ? was.day : day, ...(say(want) || was?.want ? { want: say(want) || was.want } : {}) };
  return r.against;
}

// ── HOW FAR BACK IT GOES ──
/** What lies between the character and somebody: days known, different days they were helped on, and how often something weighed more than a hand lent. Promises come from what was to come, and everything else from `entry.regard`. Pure. */
export function sharedTime(character, entry, day = null) {
  const kept = arr(character?.toCome).filter(e => e.came === "kept" && !e.hidden && e.owes?.id === "you" && e.to?.id === entry?.id), r = entry?.regard || {}, met = entry?.firstMet?.day;
  return { days: met != null && day != null ? Math.max(0, day - met) : 0, helped: new Set([...arr(r.days), ...kept.map(e => e.on?.day).filter(d => d != null)]).size, kept: kept.length + num(r.big) };
}
/** ⛔ CCODE-960 (§30, Aevi's §33.6): the rows of the regard log that are trust's. A row with no `kind` is trust's: every row written before §30 is. Pure. */
export const trustRows = (log) => arr(log).filter(l => !l.kind || l.kind === "trust");
const NTH = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"], many = (n, one, more) => `${NTH[n] || n} ${n === 1 ? one : more}`;
/** What is still missing before they stand at `to`, in plain words, or null. Pure. */
export function stillLacks(character, entry, to, day = null) {
  const g = to >= REGARD.devoted.from ? REGARD.devoted : to >= REGARD.ally.from ? REGARD.ally : null; if (!g) return null;
  const s = sharedTime(character, entry, day), l = [s.days < g.days && `${many(g.days, "day", "days")} of knowing each other (${s.days} so far)`, s.helped < g.helped && `help on ${many(g.helped, "day", "different days")} (${s.helped} so far)`, s.kept < g.kept && `${many(g.kept, "promise kept, debt paid or risk taken", "promises kept, debts paid or risks taken")} for them (${s.kept} so far)`].filter(Boolean);
  return l.length ? `${g === REGARD.devoted ? "devotion" : "an ally"} takes ${l.join(", and ")}` : null;
}

// ── THE MOVE ──
/** ⛔ THE ONE DOOR. Moves somebody by what was found, as far as the rules let it, and writes down why. `v`: { did: "served" | "crossed", want, by, secret, cost, big, promise, from }. `by` is what the character did. `scene`: one name for one scene of one day.
 *  Changes `entry`; returns what came of it, `{ id, name, was, by, now, want, how, held, from }`, or null when there was nothing to do. */
export function stand(character, entry, v, { day = null, scene = "", turn = null } = {}) {
  if (!entry || !v || /^dead/i.test(entry.status || "")) return null;
  const was = num(entry.relationship), r = entry.regard = entry.regard || {}, all = arr(r.log), log = trustRows(all), up = v.did === "served", here = log.filter(l => l.scene === scene), same = l => l.did === v.did && alike(l.want || l.how, v.want || v.by);
  if (!up && turn != null && log.some(l => l.turn === turn && l.by < 0)) return null;   // one beat cuts them once, whoever noticed it first
  if (!up && here.some(l => l.by < 0 && same(l))) return null;   // …and one want, crossed again in the same scene, is the same quarrel
  let by = 0, held = "", carried = false;
  // ⛔ AEVI P130 (F333): one evening cooled Sol twice, for two wants worded fresh each beat. A scene cools somebody once, as it warms them once, unless it is big
  if (!up && !v.big && here.some(l => l.by < 0)) held = "one scene cools them once";
  else if (!up) by = Math.max(-10 - was, -Math.min(REGARD.fall, v.big ? 2 : 1));
  else {
    const side = sideOf(character, entry), got = here.reduce((n, l) => n + Math.max(0, l.by), 0), most = v.cost ? REGARD.cost : REGARD.scene;
    if (!v.face && !side && !v.carried) { if (day != null) r.days = [...new Set([...arr(r.days), day])].slice(-REGARD.log); if ((v.big || v.cost) && !v.promise && !here.some(l => l.big && same(l))) r.big = num(r.big) + 1; }
    if (side) held = `they are on the other side of “${side.title}”`;
    else if (fearNow(entry, day) > FEAR.holds) held = "they are too afraid of you to warm to you";   // ⛔ CCODE-981 (§30b): above 4, fear holds trust where it is
    else if (got >= most) {
      held = "one scene moves them once";
      // ⛔ CCODE-960 (§30a): GOOD THAT WAS HELD ISN'T LOST. A second real service in a scene is carried, and counts the next day they meet (`carriedOver`). One is carried at a time.
      if (!v.face && !v.carried && !r.carry && day != null) { r.carry = { day, scene, want: say(v.want), by: say(v.by), ...(v.big ? { big: true } : {}) }; carried = true; }
    }
    else if (was >= 10) held = "they can't think more of you than they do";
    else while (by < most - got && was + by < 10) { const no = stillLacks(character, entry, was + by + 1, day); if (no) { held = no; break; } by++; }
  }
  if (!by && here.some(same)) return null;   // it has been written down for this scene already
  entry.relationship = was + by; if (v.face) r.face = day ?? 0;
  const row = { day, scene, ...(turn != null ? { turn } : {}), did: v.did, by, how: say(v.by), want: say(v.want), from: v.from || "rule", ...(v.secret ? { secret: true } : {}), ...(v.cost ? { cost: say(v.cost) } : {}), ...(v.big || v.cost ? { big: true } : {}), ...(v.side ? { side: true } : {}), ...(v.took ? { took: say(v.took, 120) } : {}), ...(held ? { held } : {}), ...(carried ? { carried: true } : {}) };
  r.log = [...all, row].slice(-REGARD.log);
  // ⛔ CCODE-983 (§30c3): STRAIN. A value of theirs crossed adds 2; a kindness, once a scene, takes 1 off
  if (!up && /^not this, which they won't have/.test(String(v.want || ""))) strainBy(entry, STRAIN.crossed, `you crossed what they won't have: ${say(v.want).replace(/^not this, which they won't have: /, "")}`, day);
  else if (up && num(r.strain?.n) > 0 && r.strain.easedScene !== scene) { strainBy(entry, -STRAIN.eased, "", day); r.strain.easedScene = scene; }
  return { id: entry.id, name: entry.name, was, by, now: entry.relationship, want: row.want, how: row.how, held, from: row.from, ...(carried ? { carried: true } : {}), ...(row.cost ? { cost: row.cost } : {}), ...(v.secret ? { secret: true } : {}) };
}

// ── WHAT THE GM SUGGESTS ──
/** The GM's word on somebody, off their entry in `npcUpdates`: { delta, want, by, note }, or null. Pure. */
export function suggested(u) {
  const delta = Math.max(-2, Math.min(2, Math.round(Number(u?.relationshipDelta) || 0))); if (!delta) return null;
  const w = u.relationshipWhy; return { delta, want: say(w?.want), by: say(typeof w === "string" ? w : w?.did || w?.by), cost: realCost(w?.cost), note: say(u.note, 200) };
}
/** Met today, and nothing has passed between them yet: the one time that good company is worth something. Pure. */
export const newFace = (character, entry, day) => num(entry?.relationship) === 0 && day != null && entry?.firstMet?.day === day && entry.regard?.face == null && !trustRows(entry.regard?.log).some(l => l.by) && !sideOf(character, entry) && !behindWhat(character, entry).length;
const FACE = { did: "served", face: true, from: "face", by: "you met, and it went well", want: "" };
/** ⛑ WITH NOBODY TO JUDGE IT: the rule on the record. Down is believed. Up has to name something they want, and something DONE for it; and somebody with a hand in what the character is looking into isn't won by less than a cost. → { verdict } or { no }. Pure. */
export function byTheRule(character, entry, s, { day = null } = {}) {
  if (s.delta < 0) return { verdict: { did: "crossed", want: s.want, by: asYou(s.by, character?.name) || s.note || "the way you dealt with them", big: s.delta <= -2, from: "rule" } };
  if (!s.by || (onlyTalk(s.by, character?.name) && !s.cost)) return newFace(character, entry, day) ? { verdict: FACE } : { no: s.by ? "that was talk" : "it didn't say what was done for them" };
  if (!s.want) return { no: "it named nothing they want" };
  if (behindWhat(character, entry).length && !s.cost) return { no: "they had a hand in what you are looking into" };
  return { verdict: { did: "served", want: s.want, by: asYou(s.by, character?.name), ...(s.cost ? { cost: s.cost } : {}), from: "rule" } };
}

// ── WHAT THE RECORD SAYS BY ITSELF ──
/** Every promise of the character's to somebody that has come out, and every quest brought further, since this was last looked at: `[{ entry, v }]` for `stand`. ⛔ The first look at a save counts nothing: what had happened before this rule has had its say.
 *  Changes the character (what has been counted). `paid`: the ids of people a debt was paid to in this beat. */
export function fromTheRecord(character, { paid = [], here = null, at = null, people = null, canRomance = null, takenOf = null } = {}) {
  if (at) refreshDuties(character, { ...at, people });   // ⛔ CCODE-982 (§30c2): duty begins and ends with what the record says
  if (at) strainTick(character, { ...at, here });   // ⛔ CCODE-983 (§30c3): and strain, the signs and a leaving, with who is here
  if (at) pullTick(character, { ...at, here, canRomance, takenOf });   // ⛔ CCODE-984 (§30c): and attraction, with who is here
  // ⛔ CCODE-895 (Aevi's P92, S48): closing a stage by hand cooled Corvane, across town. Nobody cools for what they can't know of yet: with `here`, only who is there
  const lead = s => String(s || "").toLowerCase().trim().split(/\s+/)[0], heard = p => !Array.isArray(here) || here.some(n => lead(n) && lead(n) === lead(p?.name));
  const k = character._regard = character._regard || {}, first = !k.quests, reg = character.npcRegistry || {}, out = [], of = id => reg[id] || Object.values(reg).find(n => n?.id === id) || null;
  for (const e of arr(character.toCome)) {
    if (e.weighed || e.hidden || e.owes?.id !== "you" || !e.to?.id || (e.came !== "kept" && e.came !== "broken")) continue;
    e.weighed = true; const entry = of(e.to.id); if (first || !entry) continue;
    // ⛔ CCODE-960 (§30b): a threat carried out is not a word kept to them. It never warms anybody.
    // ⛔ CCODE-981 (§30b, Aevi's §34.2 point 13): fear weighs it. Carried out, +2; not carried out, fear falls 1 and trust doesn't move. A promise kept eases fear by 1.
    if (e.threat) { if (at) frighten(entry, e.came === "kept" ? FEAR.threat : -FEAR.kept, { of: e.came === "kept" ? "a threat carried out" : "a threat not carried out", ...at }); continue; }
    if (at && e.came === "kept") frighten(entry, -FEAR.kept, { of: "a promise kept", ...at });
    { const d = entry.regard?.duty; if (at && d && !d.over) d[e.came === "kept" ? "kept" : "missed"] = num(d[e.came === "kept" ? "kept" : "missed"]) + 1; }   // ⛔ CCODE-982: your half of what binds them
    out.push({ entry, v: { did: e.came === "kept" ? "served" : "crossed", want: `what you promised them: ${promised(e.text, character?.name)}`, by: e.came === "kept" ? "you kept your word" : "you didn't keep your word", big: true, promise: true, from: "record" } });
  }
  for (const id of new Set(paid)) { const entry = of(id), d = entry?.regard?.duty; if (d && !d.over) d.kept = num(d.kept) + 1; if (entry) out.push({ entry, v: { did: "served", want: "what you owed them", by: "you paid your debt", big: true, from: "record" } }); }
  const seen = k.quests || {}, now = {};
  for (const q of arr(character.quests)) {
    if (!q?.id) continue; const n = arr(q.completedStages).length, over = q.status !== "active", was = seen[q.id]; now[q.id] = { n, ...(over ? { over: true } : {}) };
    if (first || !was || was.over) continue;
    const won = over && /^(?:completed|resolved|done)$/i.test(q.status), step = n > was.n || won; if (!step) continue;
    const said = won ? `you saw “${q.title}” through` : `you brought “${q.title}” further`, gid = giverRegistryId(reg, q.giver), giver = gid ? of(gid) : null;
    if (giver && !marked(character, giver, q)) out.push({ entry: giver, v: { did: "served", want: `“${q.title}” to come out well`, by: said, ...(won ? { big: true } : {}), from: "record" } });
    for (const p of Object.values(reg)) if (marked(character, p, q) && heard(p)) out.push({ entry: p, v: { did: "crossed", want: p.regard.against.want || `“${q.title}” to fail`, by: said, secret: true, side: true, from: "record" } });
  }
  k.quests = now;
  return out;
}
/** ⛔ CCODE-960 (§30a): THE KINDNESS HELD OVER, counted the next day they meet: everybody `here` with a carry from an earlier day is moved by it through `stand`,
 *  so it never jumps the ally or devoted gates. `here`: the names in the scene. Changes them; returns the moves. */
export function carriedOver(character, here = [], at = {}) {
  if (at.day == null) return [];
  const out = [];
  for (const p of Object.values(character?.npcRegistry || {})) {
    const c = p?.regard?.carry; if (!c || c.day == null || c.day >= at.day || !arr(here).some(n => namesMatch(n, p.name))) continue;
    delete p.regard.carry;
    const m = stand(character, p, { did: "served", want: c.want, by: `${c.by} (held over from day ${c.day})`, ...(c.big ? { big: true } : {}), carried: true, from: "carried" }, at);
    if (m) out.push(m);
  }
  return out;
}

// ── THEIR OWN MIND ON IT ──
const WENT = { crit_success: "it worked, better than anybody could expect", success: "it worked", partial: "it half worked", failure: "it didn't work", crit_failure: "it went badly wrong" };
/** The question, for everybody in the beat at once. `rows`: [{ person, wants, day }]. `quests`: what the character is on, [{ id, title, objective }]. `beat`: { words, degree, told, counted }. Pure. */
export function regardAsk(character, rows, { words = "", degree = null, told = "", quests = [], counted = [] } = {}) {
  const you = character?.name || "the character", L = i => "ABCDEFGHIJ"[i];
  const system = `You weigh one moment of a story, from where each of a few people stands. For each of them you answer one thing: did what ${you} DID in this moment serve something that person wants or needs, cut against it, or neither?
- Words aren't deeds. Talking, asking, listening, answering, thanking, praising, being honest or polite, eating together, keeping somebody company, agreeing with them, and promising to do something later are all "neither", however warm it was and however pleased they look.
- Asking about something they keep to themselves gives nothing away, however close the question comes: it is "neither". So is saying back to them, or in front of them, what they told ${you} themselves. Only telling it to somebody they keep it from crosses them.
- "served": something was done that brought a want or need of theirs closer, and it came off. Say which want.
- "crossed": something was done that set a want of theirs back, or gave away what they keep hidden, or helped whoever is against them. It is crossed however politely it was done, and whether or not they show it.
- Only what they could come to know of counts. What was done behind their back, and left no sign, is "neither" for now.
- What they said and did in this moment counts above what they were thought to want. Somebody who told ${you} to do it, or helped ${you} do it, is never crossed by it: set "helped": true for them.
- Judge each by their OWN wants, not by whether ${you} was good. Somebody who wants one of ${you}'s quests to fail is against ${you}, even while they smile, trade or help with something else: say which quest. Only when their wants, or what lies behind them, show it. Nearly nobody is.
- "cost": only if ${you} gave up or risked something real for them in this moment: blood, safety, money that mattered, something ${you} wanted too. Telling or showing what ${you} knows is no cost, nor is the time it took. Otherwise leave it empty.
- Nearly always the answer is "neither".
- ⛔ What ${you} did reaches each of them through what they make of ${you}, where that is written under them: the same coin is a kindness from someone who loves ${you} and a bribe from someone who doesn't. Judge served or crossed by their wants, as they took it, and say in "took" how they took it, in at most 12 words, written to ${you} ("you were buying my silence"). Where nothing they make of ${you} is written, leave "took" empty.
"want" is the number of one of their wants in the list, or, if none fits, what they plainly need in this moment, in at most 12 words. "did" is what ${you} did, in at most 12 plain words, written to ${you}: "you carried her load down the steps", never "she" or "her own" for ${you}.
Reply with one JSON object and nothing else, one line for each person: {"people": [{"n": 1, "it": "served, crossed or neither", "want": 2, "did": "you carried her load down the steps", "cost": "", "against": "", "fails": "", "helped": false, "took": ""}]}. For "neither", leave "want" and "did" empty. "against" is the letter of a quest, or empty. With a letter, "fails" is what they want instead, in at most 12 words, and it has to be that quest failing ("the ring left unread", "Maren gone home"): wanting a say in how, when or what is told is not against it. For somebody written down below as against one already, "against" is "turned" when they have truly given that up, and empty otherwise.`;
  const one = ({ person: p, wants }, i) => [`${i + 1}. ${p.name}${p.role ? `, ${say(p.role, 100)}` : ""}${p.statusNote ? `. ${say(p.statusNote, 180)}` : ""}.`,
    wants.length ? `   What they want or need:\n${wants.map((w, j) => `   ${j + 1}) ${w.text}`).join("\n")}` : "   Nobody has written down what they want. Go by who they are and what they plainly need here.",
    ...[readingsHeld(p).slice(-2)].filter(r => r.length).map(r => `   What they make of ${you} (theirs, and it may be wrong):\n${r.map(x => `   - ${x.of}: ${x.reads}`).join("\n")}`),   // ⛔ CCODE-1114 (Q57 (b)): the act is filtered through it
    ...[sideOf(character, p)].filter(Boolean).map(s => `   Against ${quests.findIndex(q => q.id === s.quest) >= 0 ? L(quests.findIndex(q => q.id === s.quest)) : `“${s.title}”`} already${s.want ? `: they want ${s.want}` : ""}.`), ...caseOf(character, p).slice(-1).map(a => `   What lies behind it all, which ${you} hasn't found out: ${say(a, 420)}.`)].join("\n");
  const user = [`THE PEOPLE:\n${rows.map(one).join("\n")}`, quests.length ? `WHAT ${you.toUpperCase()} IS ON:\n${quests.map((q, i) => `${L(i)}. ${q.title}${q.objective ? `: ${say(q.objective, 200)}` : ""}`).join("\n")}` : null,
    `WHAT ${you.toUpperCase()} DID: ${say(words, 700) || "waited"}.${WENT[degree] ? ` How that went: ${WENT[degree]}.` : ""}`, `HOW IT WAS TOLD (to ${you}, who is "you" in it):\n${smartClamp(String(told), REGARD.told)}`,
    counted.length ? `COUNTED ALREADY, so don't count it again:\n${counted.map(c => `- ${c}`).join("\n")}` : null].filter(Boolean).join("\n\n");
  return { system, user };
}
/** ⛔ CCODE-852 (Aevi's F270, P92; the one list §1.3) — A WANT IS WORDS ABOUT THEM. Sol's page said she was crossed against what she wants: "A". The judge put
 *  the quest's letter where the want goes, any words were taken, and it cost a real point. A letter, a quest's own name, or nothing with a real word in it is no want. Pure. */
function wantWords(s, quests = []) {
  const t = String(s || "").trim(), plain = t.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim();
  if (!/\p{L}{3,}/u.test(t) || /^[a-j][.)]?$/i.test(t) || /^(?:none|nothing|no one|nobody|unknown|null|n a|same|neither|served|crossed)$/.test(plain)) return "";
  if ((quests || []).some(q => [q?.title, q?.id].some(n => n && String(n).toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim() === plain))) return "";
  return t;
}
const NOT_WANT_WORDS = new Set(["what", "that", "this", "with", "from", "they", "them", "their", "there", "know", "knows", "kept", "keep", "want", "wants", "have", "been", "were", "will", "would", "about", "first", "without", "asking", "being", "into", "your", "yours"]);
/** Is a want the judge put in its own words said in the telling? Half its words of four letters or more, names left out, are in it (a word's stem will do). Pure. */
export function saidIn(want, told) {
  const t = low(told); if (!t) return false;
  const w = [...new Set((String(want || "").match(/\p{L}{4,}/gu) || []).filter(x => !/^\p{Lu}/u.test(x)).map(low))].filter(x => !NOT_WANT_WORDS.has(x)); if (!w.length) return false;
  const hit = w.filter(x => t.includes(x.length > 5 ? x.slice(0, -2) : x)).length;
  return hit > 0 && hit * 2 >= w.length;
}
/** The answer, bounded and held against the same rules: `rows[i].found` as a verdict for `stand`, or null for "neither"; `sides` is the quest each is against, "" for somebody who has turned, or null when it says nothing new; `dropped` is what it said that wasn't taken. Null when there is no answer in it. Pure. */
export function readRegard(raw, rows, { quests = [], you = "", character = null, told = "" } = {}) {
  let o = raw; if (typeof raw === "string") { try { o = parseLooseJSON(raw); } catch { return null; } }
  if (!Array.isArray(o?.people)) return null;
  const found = rows.map(() => null), sides = rows.map(() => undefined), fails = rows.map(() => ""), helped = rows.map(() => false), dropped = [];
  for (const x of o.people) {
    const i = Number(x?.n) - 1, row = rows[i]; if (!row || sides[i] !== undefined) continue;
    const q = quests["ABCDEFGHIJ".indexOf(String(x.against || "").trim().charAt(0).toUpperCase() || "?")] || null; sides[i] = /^turned\b/i.test(say(x.against)) ? "" : /^[a-j]\.?$/i.test(String(x.against || "").trim()) && q ? q.id : null; fails[i] = say(x.fails, 120);
    // ⛔ CCODE-895 (Aevi's P92/F259): Sol said "Go in" and counted aloud at the sill so Maren could find her way back, and was cooled for it: what they did here outranks a want nobody has seen
    helped[i] = x?.helped === true || /^(?:true|yes)$/i.test(String(x?.helped ?? "").trim()); if (helped[i] && sides[i]) sides[i] = null;
    const did = low(x.it); if (did !== "served" && did !== "crossed") continue;
    if (did === "crossed" && helped[i]) { dropped.push({ name: row.person.name, did, by: say(x.did, 140), why: "they told them to do it, or helped them do it" }); continue; }
    const at = Number(x.want), w = Number.isInteger(at) && String(x.want).trim() ? row.wants[at - 1] : null, want = w?.text || (Number.isFinite(at) ? "" : wantWords(say(x.want, 120), quests)), by = say(x.did, 140), sacrifice = realCost(x.cost, you), no = why => dropped.push({ name: row.person.name, did, by, why });
    if (!want) { no("it named nothing they want"); continue; }
    // ⛔ AEVI P130 (F333): a crossing is against a want on their record, the quest they stand against, or one the telling says; never one first written in the same verdict ("to be trusted with what Motet knows as she knows it")
    if (did === "crossed" && !w && !sides[i] && !saidIn(want, told)) { no("the want it named isn't on their record, or in the telling"); continue; }
    if (!by) { no("it didn't say what was done"); continue; }
    if (did === "served" && !sacrifice && onlyTalk(by, you)) { no("that was talk"); continue; }
    const took = say(x.took, 120);   // ⛔ CCODE-1114 (Q57 (b)): how they took it, beside what was done
    found[i] = { did, want, by: asYou(by, you), from: "mind", ...(took && !/^(?:none|nothing|n\/a|empty)$/i.test(took) ? { took: asYou(took, you) } : {}), ...(w?.secret || sides[i] || did === "crossed" && (character ? sideOf(character, row.person) : row.person.regard?.against) ? { secret: true } : {}), ...(did === "served" && sacrifice ? { cost: sacrifice } : {}) };
  }
  return { found, sides, fails, helped, dropped };
}
/** Ask. Nobody waits for it. Never throws: whatever goes wrong, `error` says what, and the rule decides. */
export async function askRegard(character, rows, beat = {}, { call = callClaude, wait = REGARD.wait, clock = () => Date.now() } = {}) {
  const at = clock(); let meta = null, timer = null;
  const done = x => ({ ms: clock() - at, read: meta?.usage ? num(meta.usage.input_tokens) + num(meta.usage.cache_creation_input_tokens) + num(meta.usage.cache_read_input_tokens) : 0, wrote: num(meta?.usage?.output_tokens), ...x });
  try {
    const { system, user } = regardAsk(character, rows, beat);
    const raw = await Promise.race([call([{ role: "user", content: user }], { task: "regard", system, onMeta: m => { meta = m; } }), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`no answer in ${Math.round(wait / 1000)} seconds`)), wait); })]);
    const r = readRegard(raw, rows, { quests: beat.quests || [], you: character?.name || "", character, told: beat.told || "" });
    return r ? done(r) : done({ found: null, error: "the answer had no list in it" });
  } catch (err) { return done({ found: null, error: smartClamp(String(err?.message || err), 160) }); } finally { clearTimeout(timer); }
}

/** THE WHOLE BEAT, weighed: what was found for each, or with no answer the rule, put through the one door. `rows`: [{ person, wants, s }], `s` being what the GM suggested. Changes the people; returns { moves, refused } for the log. */
export function weigh(character, rows, r, at = {}) {
  const moves = [], refused = [], go = (row, v) => { const m = stand(character, row.person, v, at); if (m) moves.push(m); };
  rows.forEach((row, i) => {
    const s = row.s, no = why => { if (s) refused.push({ name: row.person.name, delta: s.delta, by: s.by || s.note || "", why }); };
    if (!r?.found) { if (!s) return; const x = byTheRule(character, row.person, s, at); if (x.verdict) go(row, x.verdict); else no(x.no); return; }
    if (r.helped?.[i] && sideOf(character, row.person)) setSide(character, row.person, null);   // CCODE-895: helping with it takes the mark off, as a word kept for it does
    if (r.sides[i] != null) setSide(character, row.person, r.sides[i], { want: r.fails?.[i] || (r.found[i]?.did === "crossed" ? r.found[i].want : ""), day: at.day });
    const v = r.found[i];
    if (v) { go(row, v); if (s && Math.sign(s.delta) !== (v.did === "served" ? 1 : -1)) no(`to them it was the other way: ${v.by}`); return; }
    if (s?.delta > 0 && newFace(character, row.person, at.day)) return go(row, FACE);
    no("it neither helped nor hurt anything they want");
  });
  return { moves, refused };
}
/** The log, on the save, for Machine and the test report. Returns it. */
export function noteRegard(log, { r = null, moves = [], refused = [], day = null } = {}, at = new Date().toISOString()) {
  const l = Object.assign(log || {}, { since: at, beats: 0, asked: 0, failed: 0, ms: 0, read: 0, wrote: 0, up: 0, down: 0, held: 0, talk: 0, moves: [], refused: [], ...log });
  l.beats++; if (r) { l.asked++; l.ms += r.ms || 0; l.read += r.read || 0; l.wrote += r.wrote || 0; if (r.error) { l.failed++; l.error = r.error; } }
  for (const m of moves) { if (m.by > 0) l.up++; else if (m.by < 0) l.down++; else l.held++; }
  l.talk += refused.filter(x => x.delta > 0).length; l.moves = [...l.moves, ...moves.map(m => ({ day, ...m }))].slice(-REGARD.moves);
  l.refused = [...l.refused, ...refused.map(x => ({ day, ...x })), ...arr(r?.dropped).map(x => ({ day, name: x.name, by: x.by, why: x.why, mind: true }))].slice(-REGARD.refused);
  return l;
}

// ── WHAT IS SHOWN ──
/** Who in this beat is weighed, the ones it was about first: [{ person, s }]. `here`: the names in the scene. `suggest`: Map of id → what the GM suggested. `not`: names that have a bond of their own (companions, other players). Pure. */
export function whoIsWeighed(character, { here = [], words = "", suggest = new Map(), not = [] } = {}) {
  const reg = Object.values(character?.npcRegistry || {}).filter(p => p?.id && p.name && !/^dead/i.test(p.status || "") && !not.some(n => namesMatch(n, p.name))), out = [];
  const add = p => { if (p && !out.some(o => o.person === p)) out.push({ person: p, s: suggest.get(p.id) || null }); }, spoken = low(words);
  for (const id of suggest.keys()) add(reg.find(p => p.id === id)); const there = here.map(n => reg.find(p => namesMatch(n, p.name))).filter(Boolean);
  for (const p of there) if (p.name.split(/\s+/).some(w => w.length > 2 && spoken.includes(low(w)))) add(p);
  for (const p of there) add(p);
  return out;
}
/** The changes on a person's page, the newest first: [{ by, day, how, want, cost, held }]. ⛔ A want they keep hidden isn't named to the player. `all`: developer play, with everything, and what was held back. Pure. */
export function regardShown(entry, { all = false } = {}) {
  return trustRows(entry?.regard?.log).filter(l => l.by || all).map(l => ({ by: l.by, day: l.day ?? null, how: l.how, want: l.want ? (l.secret && !all ? "something they keep to themselves" : l.want) : "", did: l.did, ...(l.cost && l.by > 0 ? { cost: l.cost } : {}), ...(all && l.held ? { held: l.held } : {}), ...(all ? { from: l.from } : {}) })).reverse();
}
/** For the GM's line about somebody who is in the scene: whose side they are on, and what last moved them. Pure. */
export function regardForGM(character, entry) {
  const side = sideOf(character, entry), l = trustRows(entry?.regard?.log).filter(x => x.by).at(-1);
  // ⛔ CCODE-981 (§30b): what fear does. They comply, pay, talk, step aside; then they may leave, lie, warn others or wait for their chance. It is never trust.
  const fw = fearWords(entry, dayOf(character), character?.name || "the character");
  // ⛔ CCODE-982 (§30c2): what duty does. They do the work, stand the watch and tell the truth when they don't like you; it ends cleanly when what it was for ends
  const you = character?.name || "the character", dn = dutyNow(character, entry), dw = dn ? dutyWords(character, entry, you) : "";
  const stay = stayReading(character, entry, dayOf(character));   // ⛔ CCODE-983 (§30c3)
  const pull = pullForGM(character, entry, dayOf(character));   // ⛔ CCODE-984 (§30c)
  return `${stay}${pull}${dw ? ` DUTY: ${dw}. They do the work, stand the watch and tell ${you} the truth even when they don't like it${dn.n < 4 ? "; thin as it is, they do what is asked and no more" : ""}. It ends cleanly when what it was for ends.` : ""}${fw ? ` FEAR: ${fw}. They comply, pay, talk or step aside; they may also lie, warn others or wait for their chance. Fear is not trust and never warms them.` : ""}${side ? ` ⛔ ON THE OTHER SIDE of “${side.title}”${side.want ? `: they want ${side.want}` : ""}. They may be courteous, deal, or use the character. Talk doesn't win them, and ${character?.name || "the character"} hasn't been told this.` : ""}${l ? ` WHAT LAST MOVED THEM: ${l.by > 0 ? "warmer" : "cooler"}${l.day != null ? ` on day ${l.day}` : ""}, because ${l.how}${l.want ? ` (${l.did === "served" ? "it served" : "it cut against"} this: ${l.want})` : ""}.${l.took ? ` As they took it: ${l.took}.` : ""}` : ""}`;   // CCODE-1114
}
