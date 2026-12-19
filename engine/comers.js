// engine/comers.js — what each of them does when you die (CCODE-1167; the one list §8, sessions (c) and (e)).
//
// ⛔ ERIK, 2026-12-17: "when you die the people who'd come for you set out on their own... they have minds now and they will do something like that because of how much you meant to them. they would even quest and find
// allies to assist them to get you back.... or to seal a foe." And on foes who come to close the way behind a dead player, 12-18: "of course they can."
//
// BEFORE (CCODE-1155): everybody who would come did the same thing. The closest three set out together at once, and the rest did nothing. Nobody stayed with the body, nobody held the name, nobody went for help, and
// nobody who hated them did anything at all.
// NOW the closest four are each asked once, at the death, as themselves: GO now; GATHER, and fetch somebody who can walk deeper; SING, and hold the name; KEEP, and stay by the body; or they CAN'T. And what they would do
// next, if the first who went come back without them. Up to two they had made an enemy of in play are asked too: SEAL the way behind them, gather for it, or leave it. ⛔ They say what they do; `threshold.js` says what
// comes of it, at numbers the page shows. All of it is kept on the fall's own record, so every game works out the same course from it and nothing is asked twice.
//
// ⚠️ PURE. The app makes the calls, all at once, on the small model. Whoever isn't asked, or doesn't answer, does as everybody did before: they go.

import { smartClamp } from "./namematch.js";

const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const num = (v, d = 0) => (v == null || v === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const line = (v, most = 200) => smartClamp(String(v || "").replace(/\s+/g, " ").trim(), most);
const list = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
export const DOES = Object.freeze(["go", "gather", "sing", "keep", "cant"]), FOE_DOES = Object.freeze(["seal", "gather", "leave"]);
export const COMERS = Object.freeze({ ask: 4, foes: 2 });
/** Are their minds asked? `rules.death.minds`: "off" is everybody setting out together, as before. */
export const comersAsked = (rules = {}) => String(rules?.death?.minds || "live") === "live";

/** Who is asked: the closest four who would come, pledged first; and up to two foes, whoever did it first. A fall already answered, or one whose first reach is past, is asked nothing. Pure. */
export function whoIsAsked(fall, { rules = {}, now = 0, firstArrives = Infinity, isPerson = () => true } = {}) {
  if (!fall?.fellAt || !comersAsked(rules) || fall.asked || now >= firstArrives) return { comers: [], foes: [] };
  return { comers: arr(fall.comers).filter(c => c.pledged || c.would).slice(0, COMERS.ask), foes: arr(fall.foes).filter(f => f.id && isPerson(f.id)).slice(0, COMERS.foes) };
}
/** Who they are, from their own record, in a few lines. `p`: the person as the dead one's game knows them. Pure. */
function whoTheyAre(p = {}, { bond = 0, pledge = null } = {}) {
  const v = (x) => (typeof x === "string" ? x : arr(x).join("; "));
  return [p.role && `You are ${line(p.role, 120)}.`, line(v(p.personality) || p.description, 320), v(p.wants) && `You want: ${line(v(p.wants), 160)}.`, v(p.fears) && `You fear: ${line(v(p.fears), 140)}.`, p.mind?.working && `Lately you are working towards: ${line(p.mind.working, 140)}.`, p.voiceHints && `How you talk: ${line(v(p.voiceHints), 140)}.`,
    pledge?.words || pledge === true ? `You have said aloud that you would come for them${pledge?.words ? `: "${line(pledge.words, 160)}"` : ""}.` : "", arr(p.history).length ? `Between you:\n${arr(p.history).slice(-6).map(h => `- ${line(h, 200)}`).join("\n")}` : "", `What they were to you: ${bond >= 9 ? "as close as anybody alive" : bond >= 6 ? "a dear friend" : bond >= 3 ? "a friend" : bond > 0 ? "somebody you had come to like" : "somebody you knew"}.`].filter(Boolean).join("\n");
}
const likely = (pct) => (pct == null ? "no chance at all" : pct >= 80 ? "a very good chance" : pct >= 60 ? "a good chance" : pct >= 40 ? "about an even chance" : pct >= 20 ? "a poor chance" : "almost no chance");
const span = (h) => (h < 36 ? `about ${Math.max(1, Math.round(h))} hours` : `about ${Math.round(h / 24)} days`);

/** THE ASK, of one who would come. `f`: `{ person, pledge, others: [names], beside, going: { pct, hours }, deeper: { pct, hours }, guide: { name, pct, hours }, foes: [names], ratingLine }`. Pure → `{ system, user }`. */
export function comerAsk(fall, comer, f = {}) {
  const dead = fall?.name || "somebody you love";
  return { system: `You are ${comer.name}, in a living fantasy world. ${dead} has just died. Death here is a place people go down into, and somebody may still reach them, for a while. Decide what YOU do now, as this one person: out of who you are, what you were to each other, and what you are able to do. People differ. Not everybody runs after the dead: some sit down and sing, some won't leave the body, some go for help first, and some can't do it and know why.
Choose one:
- "go": you set out into the dark after them now, with whoever else goes.
- "gather": you go first to fetch somebody who can walk deeper than you, and come after them together, later, with a better chance.
- "sing": you stay and hold their name, in whatever way is yours (a song, a prayer, a lamp, saying it over and over). While somebody does, a first reach that fails doesn't let them slip deeper.
- "keep": you stay with the body, wash it, guard it. Anybody who comes to close the way has to get past you, and they wake the stronger for it.
- "cant": you don't. Say honestly why.
Reply with ONLY JSON: {"does":"go|gather|sing|keep|cant","why":"your reason, in one plain sentence, beginning with the word because","says":"what you say or do in that moment, as you, under 25 words","then":"go|gather|sing|keep|cant"}
"then" is what you do if those who went come back without ${dead}, and they have gone down into the deep dark, where it is far harder. ${line(f.ratingLine, 200)}`.trim(),
    user: [whoTheyAre(f.person, { bond: comer.bond, pledge: f.pledge || (comer.pledged ? true : null) }), `WHAT HAPPENED: ${dead} fell${fall?.where?.name ? ` at ${fall.where.name}` : ""}${fall?.cause ? `: ${line(fall.cause, 160)}` : ""}. ${f.beside ? "You were there, and tried to hold them, and couldn't." : num(comer.days) > 0 ? `You have just heard. You are ${num(comer.days) < 1 ? "less than a day" : `about ${Math.round(num(comer.days))} day${Math.round(num(comer.days)) === 1 ? "" : "s"}`} of road away.` : "You have just heard, and you are close by."}`,
      arr(f.others).length ? `OTHERS WHO LOVED THEM, deciding at this same moment: ${list(arr(f.others))}.` : "Nobody else would come for them. There is only you.",
      `WHAT YOU KNOW OF THE CHANCES: those who go now would reach them in ${span(num(f.going?.hours, 6))}, with ${likely(f.going?.pct)}.${f.deeper?.pct != null ? ` If that fails, ${dead} is in the deep dark, and the next try has ${likely(f.deeper.pct)}.` : ""}${f.guide ? ` ${f.guide.name} knows the way down better than any of you. Going for ${f.guide.name} first makes it ${span(num(f.guide.hours, 12))}, with ${likely(f.guide.pct)}.` : ""}`,
      arr(f.foes).length ? `${list(arr(f.foes))} hated ${dead}, and may come to close the way for good while they lie there.` : ""].filter(Boolean).join("\n\n") };
}
/** THE ASK, of somebody they had made an enemy of. Pure → `{ system, user }`. */
export function foeAsk(fall, foe, f = {}) {
  const dead = fall?.name || "your enemy";
  return { system: `You are ${foe.name}, in a living fantasy world. ${dead}, whom you have no love for, is dead. In this world the dead can sometimes be fetched back, for a while after. Somebody who gets to the body first can close that way behind them, with salt and the right words. Decide what YOU do, as this one person: how deep the quarrel goes, what it would cost you, and whether a dead enemy is enough.
Choose one:
- "seal": you go to the body now, and close the way if you can.
- "gather": you go with people of your own behind you, later, and harder to turn away.
- "leave": you let the dead lie. Most people do.
Reply with ONLY JSON: {"does":"seal|gather|leave","why":"your reason, in one plain sentence, beginning with the word because","says":"what you say or do on hearing it, as you, under 25 words"} ${line(f.ratingLine, 200)}`.trim(),
    user: [whoTheyAre(f.person, { bond: 0 }).replace(/What they were to you: .*$/m, `What they were to you: ${foe.why === "killed them" ? "you are the one who put them down" : foe.why || "hostile"}.`), `WHAT HAPPENED: ${dead} fell${fall?.where?.name ? ` at ${fall.where.name}` : ""}${fall?.cause ? `: ${line(fall.cause, 160)}` : ""}. You are ${num(f.days) >= 1 ? `about ${Math.round(num(f.days))} day${Math.round(num(f.days)) === 1 ? "" : "s"} of road away` : "close by"}.`,
      arr(f.friends).length ? `People who would come for ${dead}: ${list(arr(f.friends))}. They may be at the body.` : `Nobody you know of would come for ${dead}.`].filter(Boolean).join("\n\n") };
}
const pick = (v, from) => { const k = String(v || "").toLowerCase().replace(/[^a-z]/g, ""); return from.find(x => x === k) || null; };
const because = (v) => { const s = line(v, 200).replace(/^because[,:]?\s*/i, "").replace(/[.\s]+$/, ""); return s ? `${s.charAt(0).toUpperCase()}${s.slice(1)}.` : ""; };   // kept in their own voice, as the thought it is
const quoted = (v) => line(v, 220).replace(/^["“”']+|["“”']+$/g, "").trim();
/** What one of them answered, or null when it is no answer. ⛔ Somebody who promised aloud to come doesn't leave them there: they go. Pure. */
export function readComer(raw, { pledged = false } = {}) {
  const does = pick(raw?.does, DOES); if (!does) return null; const then = pick(raw?.then, DOES) || (does === "cant" ? "cant" : "go"), held = (d) => (pledged && d === "cant" ? "go" : d);
  return { does: held(does), then: held(then), why: because(raw?.why), says: quoted(raw?.says) };
}
export function readFoeSeal(raw) { const does = pick(raw?.does, FOE_DOES); return does ? { does, why: because(raw?.why), says: quoted(raw?.says) } : null; }
/** ⛔ WHAT THEY DECIDED, ON THE FALL ITSELF. `said`: `{ [id]: mind }` for those who would come, `foes`: the same for the others. If not one who could go does, the closest who can goes after all: there is always
 *  somebody, where there was somebody. Changes `fall`. → it. */
export function writeMinds(fall, said = {}, foes = {}, { at = null } = {}) {
  if (!fall) return fall; const asked = arr(fall.comers).filter(c => said[c.id]); for (const c of asked) c.mind = said[c.id]; for (const x of arr(fall.foes)) if (foes[x.id]) x.mind = foes[x.id];
  const comes = arr(fall.comers).filter(c => c.pledged || c.would);
  if (asked.length && !comes.some(c => !c.mind || ["go", "gather"].includes(c.mind.does))) { const one = asked.filter(c => c.mind.does !== "cant").sort((a, b) => (b.pledged ? 1 : 0) - (a.pledged ? 1 : 0) || num(b.bond) - num(a.bond))[0]; if (one) one.mind = { ...one.mind, was: one.mind.does, does: "go" }; }
  fall.asked = at || true; return fall;
}

/* ═════ IN WORDS ═════ */
const DID = { go: () => "set out at once", gather: (g) => `went for ${g || "somebody who knows the way"} first`, sing: () => "stayed, and took hold of the name", keep: () => "stayed by the body", cant: () => "didn't come" };
const FOE_DID = { seal: () => "set out for the body, to close the way behind them", gather: () => "set out for the body, and not alone", leave: () => "has let the dead lie" };
/** What each of them did, for the page and the storyteller: `[{ id, name, does, line, says, why, foe? }]`, the last two in their own voice. Foes who left it aren't told of. Pure. */
export function whatTheyDid(fall, { guide = null } = {}) {
  const g = guide || fall?.guide?.name || fall?.walker?.name || null;
  return [...arr(fall?.comers).filter(c => c.mind).map(c => ({ id: c.id, name: c.name, does: c.mind.does, line: `${c.name} ${DID[c.mind.does](g)}.`, says: c.mind.says || "", why: c.mind.was ? "" : c.mind.why || "" })),
    ...arr(fall?.foes).filter(f => f.mind && f.mind.does !== "leave").map(f => ({ id: f.id, name: f.name, does: f.mind.does, line: `${f.name} ${FOE_DID[f.mind.does]()}.`, says: f.mind.says || "", why: f.mind.why || "", foe: true }))];
}
const AFTER = { go: (d) => `Went into the dark after ${d}.`, gather: (d, g) => `Went to fetch ${g || "somebody who knew the way"}, to bring ${d} back.`, sing: (d) => `Held ${d}'s name while they were in the dark.`, keep: (d) => `Stayed by ${d}'s body and kept it.`, cant: (d, g, why) => `Did not come when ${d} died.${why ? ` Their reason: "${why}"` : ""}` };
/** What goes on each one's own record, once the one they did it for is back. Pure → `[{ id, text }]`. */
export const keptOfIt = (fall, dead) => arr(fall?.comers).filter(c => c.mind).map(c => ({ id: c.id, text: AFTER[c.mind.does](dead, fall?.guide?.name || fall?.walker?.name, c.mind.why) }));
