// facts.js — SNG-012 Part B: a durable, NON-SCROLLING ledger of load-bearing
// facts (a rescue, a death, a promise, a relocation, a major change). Unlike the
// chronicle (windowed to the last N beats), the whole active ledger is fed to
// the GM every turn as authoritative, persistent truth it must never contradict.
// Engine-owned: the GM emits typed factUpdates ops; the engine clamps and stores.

import { smartClamp } from "./namematch.js"; // SNG-152
import { underLine } from "./mindheld.js"; // CCODE-808
import { sawIt, nowTold, asItStood, whoWasThere } from "./witness.js"; // CCODE-810
import { settleForeseeing } from "./foresee.js"; // CCODE-813
import { looksAhead, aboutComing, addComing, settleComing, comingNamed, hourWithin } from "./tocome.js"; // CCODE-811
import { basisOf, shownFacts, toldAs, sameThing, claimNamed, claimRepeated, makeClaim, confirmClaim, refuteClaim, exposeClaim, settleReading, holdLie, hideFact, collapseHeld, fadeHeld, changeThing, wordsWithin, fileWordWithin } from "./claims.js"; // CCODE-764

const CAP = 40, PAST_TOLD = 8;

export function ensureFacts(character) {
  if (!character.establishedFacts) character.establishedFacts = [];
  return character;
}

const words = s => new Set(String(s || "").toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || []);
/** ⛔ CCODE-750 (Aevi's F28) — WHICH ONE ENDED. Every fact about a person carries that person's id, and "resolve" retired by id: one settled point
 *  about Marr would have taken all nine facts about him, pinned ones too. The text says which; with no text, only a subject with a single fact. */
function factEnded(facts, u) {
  const named = /^(?:claim|held)-\d+$/i.test(u.id || "") && facts.find(f => String(f.id).toLowerCase() === String(u.id).toLowerCase());   // somebody's word, since shown true
  if (named) return named;
  const mine = u.subjectId ? facts.filter(f => f.subjectId === u.subjectId || f.id === u.subjectId) : [];
  const text = String(u.text || "").trim().toLowerCase();
  if (!text) return mine.length === 1 ? mine[0] : (u.subjectId && facts.find(f => f.id === u.subjectId && f.subjectId !== u.subjectId)) || null;   // ⛔ with nothing named, nothing: a pinned tie ("Pell's father") has no id to miss
  const pool = mine.length ? mine : facts;
  const alike = pool.filter(f => f.text.toLowerCase().includes(text.slice(0, 60))), exact = alike.find(f => f.text.toLowerCase() === text) || (alike.length === 1 ? alike[0] : null);
  if (exact) return exact;   // two that open with the same words are told apart by the rest, below
  const want = words(text); let best = null, top = 0;
  for (const f of pool) { const has = words(f.text), n = [...want].filter(w => has.has(w)).length; if (n > top) { best = f; top = n; } }
  return want.size && top / want.size >= 0.6 ? best : null;
}

/** Apply GM factUpdates ops. op "add" pins a fact, from today; op "change" says what was so and no longer is, or wasn't and now is, and "resolve"
 *  that it simply ended (both matched by id or fuzzy text, and both leave the old line standing with its days); "tell", that somebody who wasn't there has heard of it now; "claim", "confirm", "refute" and "expose" are what somebody SAID, and "hold", "collapse" and "hide" are lies made to stick (claims.js, CCODE-764 to 766). An op with "due" is still to come, and "came" is how it came out (tocome.js, CCODE-811; `ctx.now`: the hour the beat ends at).
 *  `ctx.present` ({id, name}): who is there, so every line keeps who saw it (witness.js). `ctx.ask`: the op came from Ask GM, where nothing in the story happens. `ctx.reading`: the craft rolled this beat, if it sees through people; `ctx.making`: if it makes a lie hold. Clamped and deduped. Returns notes. */
const IN_FORCE = /\b(?:(?:now |is |are )?in force|in effect|takes? effect|took effect|comes? into (?:force|effect)|came into (?:force|effect)|(?:is|are) now (?:on|under way|begun)|has begun|have begun|is being kept|are being kept|is kept|still holds?|is honou?red)\b/i;
export function applyFactUpdates(character, updates = [], ctx = {}) {
  ensureFacts(character);
  const notes = [], refused = [], made = [], had = (character.toCome || []).map(e => e.id), making = ctx.making?.won ? ctx.making : (!ctx.ask && character._lieOwed) || null, before = (character.establishedFacts || []).filter(f => ctx.reading?.ids.includes(f.id)).map(f => [f, f.status, f.read]);
  const took = r => { if (r?.refused) { refused.push(r.refused); notes.push(`refused: ${r.refused}`); } else if (r) notes.push(r.note); if (r?.told) refused.push(r.told); if (r?.claim?.status === "open") made.push(r.claim.id); return r; };
  if (!ctx.ask) notes.push(...fadeHeld(character, ctx));
  let stood = asItStood(character), wrote = null;
  const keptWho = () => { if (wrote && !ctx.ask) whoWasThere(character, stood, wrote, ctx); stood = asItStood(character); };   // CCODE-810: whatever the last op began, ended or settled, it did in front of these people
  for (const u of (updates || []).slice(0, 8)) {
    if (!u || typeof u !== "object") continue;
    keptWho(); wrote = u;
    const op = String(u.op || "add").toLowerCase(), settles = op === "confirm" || op === "refute" || op === "expose" || op === "collapse" || op === "hold" || op === "hide" || op === "change" || op === "tell";
    // CCODE-811: what looks ahead isn't so yet. It is kept apart, with its hour, until it is kept, broken or stopped
    if (looksAhead(u, ctx)) { took(addComing(character, u, ctx)); continue; }
    if (aboutComing(character, u) || ((op === "resolve" || op === "change") && !u.id && !factEnded(shownFacts(character), u) && comingNamed(character, u))) { took(settleComing(character, u, ctx)); continue; }
    const ahead = () => { const due = !ctx.ask && Number.isFinite(ctx.now) ? hourWithin(u.text, ctx.now) : null; if (due) took(addComing(character, { ...u, due }, ctx)); };   // ⛑ the GM left the field out, and the line itself has the hour
    if (settles && ctx.ask) { notes.push("what somebody claimed is settled in play, not here"); continue; }
    if (op === "read") continue;   // CCODE-817: what a craft read in somebody goes on them, not here (reading.js settleRead)
    if (op === "tell") {
      const it = claimNamed(character, u) || factEnded(shownFacts(character), u), ids = it ? sawIt(character, { seenBy: u.seenBy ?? u.to }, ctx.present || []) : [];
      if (!it) took({ refused: `"tell" did not say which fact${u.text ? `: nothing on record reads "${smartClamp(String(u.text), 80)}"` : ""}. Give its own words.` });
      else if (!ids.length) took({ refused: `"tell" needs "seenBy", who has heard it now, and they have to be on record${u.seenBy ? ` ("${smartClamp([].concat(u.seenBy).join(", "), 60)}" isn't: npcUpdates "meet" first)` : ""}.` });
      else notes.push(nowTold(it, ids).length ? `they know now: ${it.text}` : "they knew that already");
      continue;
    }
    // ⛔ CCODE-970 (Aevi's P164, S70): AN AGREEMENT THAT COMES INTO FORCE ISN'T ONE THAT'S OVER. "Hired Maren a grey mare" was ended on the day the hire began,
    // "the hire is now in force", and the keeper handed it on as no longer so. In play, an end whose "how" says it began, holds or is kept is refused, and said why.
    if (!ctx.ask && (op === "resolve" || (op === "change" && !u.now)) && IN_FORCE.test(String(u.how || ""))) {
      took({ refused: `"${smartClamp(String(u.text || u.id || "that"), 80)}" hasn't ended: "${smartClamp(String(u.how), 60)}" says it goes on being so. Resolve it on the day it stops.` }); continue;
    }
    if (op === "change") { took(changeThing(character, u, ctx, factEnded(shownFacts(character), u))); continue; }
    if (op === "hold") { took(holdLie(character, u, { ...ctx, making })); continue; }
    if (op === "hide") { if (!took(hideFact(character, u, { ...ctx, making }))) notes.push("nothing hidden: no fact like that"); continue; }
    if (op === "collapse") { if (!took(collapseHeld(character, u, ctx))) notes.push("nothing came apart: no held thing like that"); continue; }
    if (op === "expose") { if (!took(exposeClaim(character, u, { ...ctx, made }))) notes.push("nothing exposed: no claim like that"); continue; }
    if (op === "refute") { if (!took(refuteClaim(character, u, ctx))) notes.push("nothing refuted: no claim like that"); continue; }
    if (op === "confirm" && (took(confirmClaim(character, u, ctx)) || !u.text)) continue;   // nobody had claimed it: then it is simply shown, and added below
    // ⛔ A CLAIM IS FILED AS ONE, whichever op it came in on: the GM has written "Dren Marr claims…" under "add" since the first day of play
    if (op === "claim" || (op !== "resolve" && !settles && (u.basis === "said" || u.saidBy || toldAs(u.text, character)))) { took(makeClaim(character, u, { ...ctx, making })); ahead(); continue; }
    if (op === "resolve") {
      // a claim does not end: it is confirmed, or it is refuted, and either way it stays. ⛑ Ask GM may still strike one nobody made.
      const said = claimNamed(character, u), fact = factEnded(shownFacts(character), u);
      const gone = said && (u.id === said.id || !fact || (sameThing(said.text, u.text) && !sameThing(fact.text, u.text))) ? (ctx.ask ? said : null) : fact;
      const lie = !said && !fact && claimNamed(character, u, (character.establishedFacts || []).filter(f => basisOf(f) === "held"));
      if (lie) { took({ refused: `${lie.id} is held true, and isn't so. It doesn't resolve: send "collapse" with its id when it comes apart.` }); continue; }
      if (!gone && said) { took({ refused: `${said.id} is something ${said.saidByName || "somebody"} said. A claim is never resolved: confirm it or refute it when a beat shows which.` }); continue; }
      // ⛔ IT WAS SO. In play a thing ends and the line stays, with the day it ended; out of character (Ask GM) the player is saying it never was
      if (gone && ctx.ask) { character.establishedFacts = character.establishedFacts.filter(f => f !== gone); notes.push("fact resolved"); }
      else if (gone) { gone.ended = { day: ctx.day ?? null, ...(u.how ? { how: smartClamp(String(u.how).trim(), 200) } : {}) }; notes.push("fact resolved"); }
      else notes.push("nothing resolved: it did not say which fact ended");
      continue;
    }
    // default: add
    const text = smartClamp(String(u.text || "").trim(), 300); // SNG-152: authoritative truth fed every turn — never severed mid-word
    if (!text) continue;
    const norm = text.toLowerCase();
    if (character.establishedFacts.some(f => basisOf(f) === "shown" && !f.ended && f.text.toLowerCase() === norm)) { if (u.seenBy && !ctx.ask) nowTold(character.establishedFacts.find(f => basisOf(f) === "shown" && !f.ended && f.text.toLowerCase() === norm), sawIt(character, u, ctx.present || [])); continue; }   // so again, after it had ended, is a new line with its own day
    const within = ctx.ask ? null : wordsWithin(u, character);   // CCODE-770: "…though he has said it was never opened" is a fact, and his word
    const word = claimRepeated(character, within ? within.rest : text);
    if (word && (basisOf(word) === "held" || word.saidBy === "you")) { took({ refused: `"${smartClamp(text, 90)}" is a lie of the character's (${word.id}), and it isn't recorded as true however many believe it. If something the character DID has made it so, send "change" with that id and "how".` }); continue; }
    if (word && word.status !== "open") { took({ refused: `"${smartClamp(text, 90)}" is what ${word.saidByName || "somebody"} said (${word.id}), and ${word.status === "refuted" || word.truth === "false" ? "it has been shown NOT to be so. If something done since has made it so, send \"change\" with that id and \"how\"" : "they didn't believe it. If a beat has shown it is so all the same, send \"confirm\" with that id"}. It isn't recorded as true.` }); continue; }
    if (word) { took({ refused: `"${smartClamp(text, 90)}" is only what ${word.saidByName || "somebody"} says (${word.id}). It isn't recorded as true. If a beat showed it, send "confirm" with that id; if a beat showed otherwise, "refute".` }); continue; }
    character.establishedFacts.push({
      id: u.subjectId ? String(u.subjectId).slice(0, 40) : "f" + (character.establishedFacts.length + 1),
      text,
      day: ctx.day ?? null,
      subjectId: u.subjectId ? String(u.subjectId).slice(0, 40) : null,
      // ⛔ CCODE-750 (F28, F46): WHO DID IT, TO WHAT, AND WHERE. "The grey on Vell's palm" lost whose hand made it within a day, and a stub that lives on
      // Marr's counter turned up in Vell's room. The place is the engine's own when the GM leaves it out.
      ...Object.fromEntries([["by", u.by], ["to", u.to], ["at", u.at || ctx.placeName]].filter(([, v]) => v && typeof v === "string" && v.trim()).map(([k, v]) => [k, smartClamp(v.trim(), 80)]))
    });
    notes.push(`established: ${text}`); ahead();
    for (const w of within?.found || []) took(fileWordWithin(character, w, within.rest, ctx));
  }
  keptWho(); wrote = { op: "expose" };
  // the craft was won and the telling was told what it showed: the record does not depend on the GM remembering to say so
  if (ctx.reading && !before.some(([f, status, read]) => f.status !== status || f.read !== read) && !made.some(id => character.establishedFacts.find(f => f.id === id)?.readBy)) took(settleReading(character, ctx.reading, ctx));
  keptWho();
  // ⛑ a craft won to make a lie stand, and no "hold" came back: the roll is good for one more turn, and the GM is told
  if (!ctx.ask) {
    if (ctx.making?.won && ctx.making.kind === "held" && !ctx.making.used) { character._lieOwed = { ...ctx.making, grants: undefined, cannot: undefined }; refused.push(`${ctx.making.craft} was won, and no "hold" came. If it made something false work as true, send "hold" now, with "heldBy" and "breaksIf".`); }
    else delete character._lieOwed;
  }
  const owing = ctx.ask ? null : settleForeseeing(character, ctx.foreseeing, { day: ctx.day ?? null, had, sent: updates }); if (owing) took({ refused: owing });   // CCODE-813: what a craft showed of what is to come
  // the GM hears on its next turn why something did not take; a question asked out of character changes none of that
  if (!ctx.ask) { if (refused.length) character._factNotes = refused.slice(0, 3); else delete character._factNotes; }
  // SNG-334 — ⛔ THE STORE IS UNBOUNDED NOW. Erik: "it seems good that we want the ability to reach any TRUE
  // thing, but what gets sent each turn needs a reasonable cap."
  //
  // This used to `slice(-CAP)` at 40, silently dropping the OLDEST CANON THE GM EVER ESTABLISHED — so a long
  // game could contradict itself about its own early events and nothing would report it. Same bug as
  // `knownPlaces`, in a second place: a cap on a LOG is housekeeping; a cap on WHAT IS TRUE is amnesia.
  //
  // The cost the cap was paying for is real — these are rendered into the prompt every turn — but it belongs
  // to the VIEW, not the store. Nothing is forgotten; `factsForGM` decides what gets said.
  return notes;
}

/** CCODE-823 (§19): what is so, without what somebody once meant to do and has done, or never did. That is over: it stays on the save, and the GM isn't told it again. Pure. */
const standing = character => shownFacts(character).filter(f => !f.over);
/** CCODE-798: which facts the GM is sent every turn, so the Canon keeper (truth.js) knows what it leaves out. `past` is what was so and ended with nothing said to have taken its place (the ones something did replace are told
 *  on the line that replaced them). Pure. */
export function factsTold(character, budget = CAP) {
  const facts = standing(character), pinned = facts.filter(f => f?.pinned), rest = facts.filter(f => !f?.pinned), room = Math.max(0, budget - pinned.length);
  return { now: [...pinned, ...(room ? rest.slice(-room) : [])], past: (character?.establishedFacts || []).filter(f => basisOf(f) === "shown" && f.ended && !f.ended.now).slice(-PAST_TOLD) };
}

/** SNG-334 — THE VIEW, WHICH IS WHERE THE CAP BELONGS.
 *
 *  The store never forgets; this decides what is worth the prompt's room THIS TURN. Two rules, in order:
 *
 *   1. ⛔ PINNED FACTS ARE ALWAYS SENT. A tie to a person — "my player's mother", "Pell's father" — is not a
 *      fact that ages out. Erik asked for exactly those to be saved as facts, and a fact you cannot rely on
 *      being told is not saved in any sense that matters.
 *   2. Then the most recent, up to the budget. Recency is the right default for the rest because the GM is
 *      being reminded rather than taught — and nothing here is lost, only unsaid.
 *
 *  ⚠️ IT SAYS HOW MUCH IT LEFT OUT. A silently-windowed view reads exactly like a complete one, which is how
 *  a GM comes to believe the ledger is short. Naming the remainder keeps "what is true" and "what I was told
 *  this turn" as separate claims. */
export function factsForGM(character, budget = CAP) {
  const facts = standing(character), told = factsTold(character, budget);   // CCODE-764: a claim, and a lie made to hold, have their own blocks (claims.js)
  const past = told.past.map(f => `- ${f.text} (so from day ${f.day ?? "?"} to day ${f.ended.day ?? "?"}${f.ended.how ? `: ${f.ended.how}` : ""})${underLine(f)}`);
  if (!facts.length && !past.length) return null;
  const shown = told.now;
  const hidden = facts.length - shown.length;
  const line = f => { const how = (f.saidBy ? [`${f.saidByName || "somebody"} said so, and it was shown${f.settledDay != null ? ` on day ${f.settledDay}` : ""}${f.how ? `: ${f.how}` : ""}`] : [f.by && `done by ${f.by}`, f.to && `to ${f.to}`, f.at && `at ${f.at}`]).filter(Boolean).join(", "), open = f.cameOut && `it was hidden, and came out${f.cameOut.day != null ? ` on day ${f.cameOut.day}` : ""}${f.cameOut.how ? `: ${f.cameOut.how}` : ""}`; return `- ${f.text}${how ? ` [${how}]` : ""}${f.was && f.day != null ? ` (since day ${f.day}${f.how ? `: ${f.how.replace(/[.\s]+$/, "")}` : ""}${f.was.text ? `. Before that${f.was.day != null ? `, from day ${f.was.day}` : ""}: ${f.was.text.replace(/[.\s]+$/, "")}` : `. Before that it was only said (${f.was.lie})`})` : f.day != null ? ` (day ${f.day})` : ""}${f.hidden ? ` [HIDDEN with ${f.hidden.craft}: only the character, and whoever they have told, can know this. A search comes away empty, even one by somebody who knows it is there. If a truth craft beats it or somebody tells, send "collapse" with these words]` : open ? ` [${open}]` : ""}${underLine(f)}`; };
  return shown.map(line).join("\n") + (hidden > 0
    ? `\n- (…and ${hidden} more you established earlier — still true; ask if it matters)` : "")
    + (past.length ? `${shown.length ? "\n" : ""}NO LONGER SO (it was, on those days: people remember it, and somebody who hasn't heard may still act on it)\n${past.join("\n")}` : "");
}

/** ⛔ CCODE-1159 (Aevi's P191, F447): WHAT WAS PAID IS ON THE RECORD. The deal was kept ("hired Maren a grey mare… for thirteen scrip") and the payment wasn't: its receipt lived one beat, so three days later "the thirteen you
 *  already owe" was asked for again. When money settles to somebody the character knows, the engine writes it, on that person, where the Canon keeper finds it beside the deal. `got`: it was paid TO them, for work (CCODE-1161). `paid`: the money in words. `owing`: something is
 *  still owed them. The newest twelve are told; older ones stay on the save. Changes the character; returns the fact, or null. */
export const PAID_KEPT = 12;
export function keepPaid(character, { id = null, name = "", paid = "", what = "", owing = false, day = null, got = false, me = "" } = {}) {
  const who = String(name || "").trim(), money = String(paid || "").trim(); if (!who || !money) return null;
  ensureFacts(character); const list = character.establishedFacts, of = smartClamp(String(what || "").replace(/\s+/g, " ").trim().replace(/[.]+$/, ""), 120);
  const f = { id: `paid-${list.reduce((m, x) => Math.max(m, Number(/^paid-(\d+)$/.exec(x.id || "")?.[1]) || 0), 0) + 1}`, text: `${got ? `${who} paid ${me || "the character"} ${money}` : `Paid ${who} ${money}`}${of ? `, for ${of.replace(/^for\s+/i, "")}` : ""}.${owing ? "" : " That is settled: nothing more is owed for it."}`, day, subjectId: id ? String(id).slice(0, 40) : null, to: who, paid: true };
  list.push(f); const mine = list.filter(x => x.paid && !x.over); for (const old of mine.slice(0, Math.max(0, mine.length - PAID_KEPT))) old.over = { day, came: "kept", how: "paid, and long settled" };
  return f;
}

/** ⛔ A FACT THAT NAMES A RELATIONSHIP IS PINNED. Erik: "ones that tie to people should be saved as facts —
 *  like my player's mother, or Pell's father." Kin do not age out of what the GM is told. */
export function pinFact(character, text, ctx = {}) {
  ensureFacts(character);
  const t = smartClamp(String(text || ""), 300);
  if (!t) return null;
  const existing = character.establishedFacts.find(f => f.text === t);
  if (existing) { existing.pinned = true; return existing; }
  const rec = { text: t, day: ctx.day ?? null, subjectId: ctx.subjectId ? String(ctx.subjectId).slice(0, 40) : null, pinned: true };
  character.establishedFacts.push(rec);
  return rec;
}
