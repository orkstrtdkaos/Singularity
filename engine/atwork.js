// atwork.js — CCODE-820 · WHO IS WORKING ON THIS TURN (Aevi's `po/SPEC_aevi_agent_architecture.md` §2 "the icon plan", §5 F, §13: "a plain strip at first").
// A turn used to be one call, and "The GM is writing…" was the whole truth. Now up to ten go out for one turn, some at once and some after the telling, and nobody could see which, or what the turn was waiting for.
// Every model call goes through one door (`callClaude`), so this is told of each of them as it begins and ends, whoever asked. Pure: app.js draws it, in developer play.
//
// ⛔ IT WATCHES AND DOES NOTHING ELSE. No call waits for it, and none is made or left out because of it.

const TELLS = { icon: "✒️", name: "The telling", tells: true }, READS = { icon: "🔎", before: true }, SCRIBE = { icon: "📜", name: "Chronicle" }, CODEX = { icon: "📚", name: "Codex" };
/** A kind of call, as a person would name it. `tells`: the turn is over for the reader once it ends. `before`: it reads what was typed, so it belongs to the turn that comes after it. A task that isn't here is shown by its own name. */
export const WORKERS = {
  "intent-parse": { ...READS, name: "What you mean" }, "fight-move": { ...READS, name: "Your move" },
  "canon-keeper": { icon: "📖", name: "Canon keeper" }, "npc-mind": { icon: "🎭", name: "A mind" }, "mind-short": { icon: "🎭", name: "A mind", short: true },
  "gm-narrate": TELLS, "gm-narrate-fast": TELLS, "gm-narrate-rich": TELLS, "party-round": TELLS, "trade-read": { icon: "🧰", name: "What you do" }, "rescue-mind": { icon: "🕯", name: "Those who loved them" }, "ripple": { icon: "🌊", name: "What came of it" }, "quest-plan": { icon: "🌱", name: "Something new in the world" }, "quest-write": { icon: "🌱", name: "Something new in the world" }, "death-scene": { icon: "🕯️", name: "Telling the end" }, "gm-retell": { icon: "✒️", name: "Telling it again" }, "gm-meta": { icon: "💬", name: "An answer" }, "combat-quick-beat": { icon: "⚔️", name: "The round" },
  continuity: { icon: "🧷", name: "Continuity" }, "power-mind": { icon: "🏰", name: "A power's mind" }, "party-recall": { icon: "📜", name: "Recall" }, "npc-sex": { icon: "⚧", name: "Who is who" }, "feed-gentle": { icon: "🕊️", name: "The gentle line" }, "npc-step": { icon: "🕰️", name: "Their own wants" }, "how-it-ended": { icon: "⌛", name: "How it came out" }, "ask-answer": { icon: "🤝", name: "What they said to coming along" }, "person-crafts": { icon: "🛠️", name: "Their own skills" }, regard: { icon: "⚖️", name: "What they make of it" }, "case-file": { icon: "🗝️", name: "What lies behind it" }, "world-tick": { icon: "⏳", name: "The world" }, "nemesis-choose": { icon: "🗡️", name: "A nemesis" }, "story-lived": { icon: "🧵", name: "Their story" },
  "image-prompt": { icon: "🖼️", name: "A picture" }, "battle-scene": { icon: "🖼️", name: "A picture of the fight" }, "picture-check": { icon: "🔎", name: "Looking at a picture" }, "moment-check": { icon: "🔎", name: "Looking at a moment's picture" }, generate: { icon: "🧬", name: "Somebody or something new" }, "bio-gen": { icon: "🧬", name: "A biography" },
  chronicle: SCRIBE, "codex-summarise": CODEX, "codex-adjudicate": CODEX,
  // CCODE-1134: the four tasks that now have rows of their own, by the names in docs/agents/agents.json
  "gambit-extract": { ...READS, name: "A plan from the talk" }, "nemesis-choose": { icon: "🗡️", name: "A nemesis" },
  "describe-build": { icon: "🛠️", name: "A build from a description" }, "suggest-next-crafts": { icon: "🛠️", name: "What to learn next" },
};
/** How many calls of one turn are kept. */
export const KEPT = 24;
/** How long reading the words may take before the row says how much was written for it, in ms. It is a short answer: long means it was asked for too much, or the line was slow. */
export const SLOW = 8000;
const kindOf = task => WORKERS[task] || { icon: "⚙️", name: String(task || "a call").replace(/^_/, "") };

/** A new turn. What read the player's words for it was asked just before, and comes along. Pure. */
export function newTurn(was = null) {
  const list = was?.list || [], told = list.map(c => !!kindOf(c.task).tells).lastIndexOf(true);
  return { list: list.slice(told + 1).filter(c => kindOf(c.task).before) };
}
/** A call begins. Returns the turn with it on. Pure. */
export const begins = (turn, { id, task, who = null, at = 0 } = {}) => ({ ...turn, list: [...(turn?.list || []), { id, task, who, at, state: "working" }].slice(-KEPT) });
/** A call ends, well or not. One that belongs to an earlier turn is nobody's here. Pure. */
export const ends = (turn, { id, ok = true, at = 0, read = 0, wrote = 0 } = {}) => ({ ...turn, list: (turn?.list || []).map(c => (c.id === id ? { ...c, state: ok ? "done" : "failed", ms: Math.max(0, at - c.at), read, wrote } : c)) });

/** The row: an icon and a name for each, in the order they were asked, and how it stands with each. Pure. */
export const rowOf = turn => (turn?.list || []).map(c => { const k = kindOf(c.task); return { icon: k.icon, name: c.who || k.name, short: !!k.short, state: c.state, seconds: c.state === "working" ? null : c.ms / 1000, ...(c.state === "done" && k.before && c.ms >= SLOW ? { slow: c.wrote || 0 } : {}) }; });
/** What the turn came to: how many were asked, how long the reader waited (from their act to the end of the telling; null while it is still being told), and the tokens. ⛔ CCODE-839 (Aevi's F235): reading their words is waited for too, and it was left out: 20 seconds of 41. What they took to answer a question in between is theirs, so it is counted by what each reading took. Pure. */
export function sumOf(turn) {
  const list = turn?.list || [], told = list.filter(c => kindOf(c.task).tells && c.state !== "working").pop(), from = list.filter(c => !kindOf(c.task).before).map(c => c.at);
  return { asked: list.length, working: list.filter(c => c.state === "working").length, failed: list.filter(c => c.state === "failed").length, waited: told ? told.at + told.ms - Math.min(...from) + list.filter(c => kindOf(c.task).before && c.state !== "working" && c.at <= told.at).reduce((n, c) => n + (c.ms || 0), 0) : null, read: list.reduce((n, c) => n + (c.read || 0), 0), wrote: list.reduce((n, c) => n + (c.wrote || 0), 0) };
}
