// engine/nextstory.js — the story after this one (CCODE-1164; Aevi's P175, F419).
//
// Maren's first story was a thin door that opened on a sign in a hillside. Her second was the same door answering. Two turns after she closed it for good, her third was "The Grammar of the Unanswered Door": the same closed path, the same
// yard, and endings called reach, release and become for the third time, which are the example's own in the prompt. ⛔ The writer was still being asked, first and whole, why she came: the first story's question, answered twice.
//
// So a next story is asked for another way round. What has happened since comes first, then whom it touched, then how the old stories ended; why they came is one line, marked answered. What comes back is read before it is
// kept, and one that tells an old story again, or that they have already lived, is sent back once with the reason. Nothing here opens for a first story (`personalArc.js`).
//
// ⚠️ PURE. The app makes the calls.

import { smartClamp } from "./namematch.js";
import { arcSeed, arcAnchorCandidates } from "./personalArc.js";
import { ownStoryQuest } from "./quests.js";

const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const COMMON = new Set("the a an of and or to in on at for from with by is are was were be been it its this that these those who whom which what when where how his her their them they she he you your one not but as into out than then there have has had will would can could may must only still more if up down over under before after through".split(" "));
const words = (t) => [...new Set(String(t || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter(w => w.length > 2 && !COMMON.has(w)).map(w => w.replace(/(?:ing|ed|es|s)$/, "")))];
/** Two stories of different people share about an eighth of their words; Maren's second and first 0.42, her third and second 0.51; Splarf's second, which grows out of his first, 0.30. */
export const RETOLD = 0.38;
const THE_EXAMPLES = ["reach", "release", "become"];
const own = (s) => String(s || "").toLowerCase().replace(/[^a-z]+/g, " ").trim().split(" ")[0] || "";

/** How much of the shorter one's words the two share, 0 to 1. Pure. */
export function howAlike(a, b) { const A = words(a), B = new Set(words(b)); if (A.length < 6 || B.size < 6) return 0; return A.filter(w => B.has(w)).length / Math.min(A.length, B.size); }
const textOf = (arc) => [arc?.premise, ...arr(arc?.stages).map(s => s?.objective)].filter(Boolean).join(" ");
/** Their stories that are over, each with its parts and endings as the quest kept them: `[{ id, name, ending, said, parts, ways }]`. Pure. */
export function storiesPast(character) {
  return arr(character?.personalArcsPast).map(p => { const q = arr(character?.quests).find(x => x.arcId === p.id); return { id: p.id, name: p.name, ending: p.ending, said: p.said || "", summary: arr(q?.outcomes).find(o => o?.name === p.ending || o?.id === p.ending)?.summary || "", parts: arr(q?.stages).map(s => s?.objective).filter(Boolean), ways: arr(q?.outcomes).map(o => o?.id).filter(Boolean) }; });
}
/** ⛔ IS THIS STORY AN OLD ONE TOLD AGAIN? → the reason in words, or null. Its endings are the example's, or an old story's; or it shares too much with one. Pure. */
export function retold(arc, character) {
  const ways = Object.keys(arc?.routes || {}).map(own), past = storiesPast(character); if (!arc?.premise) return null;
  if (THE_EXAMPLES.filter(w => ways.includes(w)).length >= 2) return "Its endings are named reach, release and become again. Name endings that belong to this story only.";
  for (const p of past) {
    const same = p.ways.map(own).filter(w => ways.includes(w)); if (same.length >= 2) return `Its endings are those of "${p.name}" again (${same.join(", ")}).`;
    if (howAlike(textOf(arc), [p.said, ...p.parts].join(" ")) >= RETOLD) return `It tells "${p.name}" again: the same place, the same figure, the same question. That story is over.`;
  }
  return null;
}
/** ⛔ A story waiting that is an old one told again, with nothing of it lived yet: it may be written anew. Pure. */
export function waitingRetold(character) {
  const arc = character?.personalArc; if (!arc || !arr(character.personalArcsPast).length || arr(character.personalArcsPast).some(p => p.id === (arc.arcId || arc.id))) return null;
  const q = ownStoryQuest(character); if (q && (Number(q.stageIndex) > 0 || String(q.status || "active") !== "active" || q.awaitingResolution)) return null; return retold(arc, character);
}

/** THE ASK for a story after the first. `left`: the one just over; `open`: promises and things to come, in words; `again`: why the last try was sent back. Pure → `{ system, user }`. */
export function nextStoryAsk(character, { locations = {}, left = null, open = [], ratingLine = "", again = null } = {}) {
  const s = arcSeed(character), cand = arcAnchorCandidates(character, { locations, limit: 12 }), reg = character?.npcRegistry || {}, past = storiesPast(character), when = (n) => Number(n?.lastSeen?.day ?? -1);
  if (left && !past.some(p => p.id === left.id)) past.push(storiesPast({ personalArcsPast: [left], quests: character?.quests })[0]);
  const people = Object.values(reg).filter(n => n?.id && n?.name && !/^dead/i.test(n.status || "")).sort((a, b) => when(b) - when(a) || Math.abs(b.relationship || 0) - Math.abs(a.relationship || 0)).slice(0, 12).map(n => `${n.id}: ${n.name}${n.role ? `, ${smartClamp(String(n.role), 70)}` : ""}${n.relationship ? ` (${n.relationship > 0 ? "a friend" : "at odds"}, ${n.relationship})` : ""}`);
  const said = (x) => smartClamp(String((typeof x === "string" ? x : x?.summary || x?.text || x?.description) || "").trim(), 260), aStory = (t) => past.some(p => p.name && t.includes(p.name));   // an ending's own line isn't news: the finished stories are listed below
  const lately = [...new Set([...arr(character?.deeds).map(said).filter(t => t && !aStory(t)).slice(-4), ...arr(character?.chronicle).filter(x => x?.kind !== "quest_resolved").map(said).filter(t => t && !aStory(t)).slice(-12)])];
  const system = `You write the next story of one character's own in a game of living legends. They have finished one already. The next is NOT about why they first came: it grows out of what they have done since, and whom they did it with.
Start from one person or one matter in WHAT HAS HAPPENED LATELY that is still open: somebody who needs something, who was wronged, who knows more than they said, who can no longer do without them. Build the story on that. It is personal, concrete and particular, with something to lose. It is not a riddle about a place, a door, a sign or a voice, unless what happened lately is one.
NEVER tell a finished story again: not its place, its figure, its question, or its endings. A person from it may come back with a new trouble of their own.
Reply with ONLY JSON: {"name":"a short title","premise":"two or three sentences: who, what is wrong, why it is theirs","stakes":"what is lost if nobody acts","legend":{"name":"the person or force on the other side of it","role":"who they are"},"stages":[{"objective":"something to DO, at a place or with a person they know","anchors":[{"kind":"location|npc|item|people","id":"an id from the lists"}]}],"routes":{"a_word_for_it":"how it ends this way, and what it costs"},"outcomes":{"the_same_word":[{"type":"disposition","people":"id","delta":-3..3},{"type":"xp","amount":40..120},{"type":"codex_fact","text":"..."}]}}
Three stages. Two or three routes, truly different, none of them the right one, each named by a word that belongs to this story alone. Every stage has an anchor from the lists: invent no place and no person. Every route changes something for somebody. Plain words, as a person would say them. ${ratingLine || "Keep it within a PG ceiling; never sexualize a minor."}`;
  const user = [`CHARACTER: ${s.name}${s.livelihood || character?.trade?.does ? `, who makes a living by ${smartClamp(character?.trade?.does || s.livelihood, 110)}` : ""}.`,
    lately.length ? `WHAT HAS HAPPENED LATELY (the newest last):\n${lately.map(l => `- ${l}`).join("\n")}` : "", arr(open).length ? `STILL OPEN:\n${arr(open).slice(0, 8).map(o => `- ${smartClamp(String(o), 200)}`).join("\n")}` : "",
    people.length ? `PEOPLE THEY KNOW (the last seen first; anchor by id):\n${people.map(p => `- ${p}`).join("\n")}` : "", cand.location.length ? `PLACES THEY KNOW (anchor by id): ${cand.location.map(c => `${c.id} (${c.name})`).join(", ")}` : "", cand.item.length ? `WHAT THEY CARRY: ${cand.item.map(c => c.name).join(", ")}` : "",
    past.length ? `FINISHED STORIES (over; not to be told again):\n${past.map(p => `- "${p.name}" ended: ${p.ending}.${p.summary ? ` ${smartClamp(p.summary, 220)}` : ""} It was about: ${smartClamp(p.said, 200)}`).join("\n")}\nWhat the last ending left behind, for somebody, may be where this one starts.` : "",
    s.motivation ? `WHERE THEY BEGAN (answered; don't ask it again): ${smartClamp(s.motivation, 160)}` : "", again ? `⛔ YOUR LAST TRY WAS SENT BACK. ${again} Begin from somebody else in WHAT HAS HAPPENED LATELY.` : ""].filter(Boolean).join("\n\n");
  return { system, user };
}
/** The first part, put as a story of their own would be, for the check that asks whether they have already lived it. Pure. */
export const firstPartOf = (arc) => ({ title: arc?.name, premise: arc?.premise, stageIndex: 0, stages: arr(arc?.stages).slice(0, 1) });
/** …and what that check said: the reason to send it back, or null. Pure. */
export function livedAlready(arc, verdict) { const v = arr(verdict?.stages)[0]; return v?.met === true && String(v.because || "").trim().length >= 12 ? `They have already lived its first part: ${smartClamp(String(v.because).trim(), 240)}` : null; }
