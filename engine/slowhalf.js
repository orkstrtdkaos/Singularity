// ═══ ⛔ CCODE-997 — THE SLOW HALF: THE PLOT AGENT LOOKS WIDER (spec §33.4, §33.6 issue 4; Q12 step 6) ═══
// §33.4: "An arc that hasn't moved in a long while gets a nudge from the arc steward, or is closed. When an arc closes, the next one rises from its wake, not
// from a list." Issue 4: the slow half moves ONLY THE CHARACTER'S OWN (their personal arc, their tradition's arc, their quests). A shared arc is moved by the
// world tick alone, since a nudge from one player's stall would move another's world; for them it is BROUGHT: someone from it arrives, or word of it comes.
// ⛔ ONE PUSH A BEAT STILL. The slow half asks only on a beat with no other push, and the swirl's wins when both are due. One matter is nudged at most once in
// SLOW.own turns. ⛔ IT DOESN'T DECIDE OUTCOMES (§33.4): after two nudges that moved nothing, the storyteller is told the world may close it (the chance passes,
// somebody else sees to it), and closing it is the storyteller's, through its own ops.
// ⛔ THE NEXT ARC RISES FROM THE LAST ONE'S ENDING. When their own story is over, the next is asked for with what the last one left. Once it is made, the last
// one is put with the ones before it.
export const SLOW = { own: 20, shared: 30, past: 6, last: 2, tries: 2 };
const arr = (v) => (Array.isArray(v) ? v : []);
const plain = (s, n = 300) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : t; };

/** Which board entries are the character's own: their quests, their tradition's arc, their own arc. Pure. */
export const ownKey = (character) => { const pa = character?.personalArc, mine = pa ? `arc:${pa.arcId || pa.id}` : null;
  return (key) => /^quest:|^tradition:/.test(String(key || "")) || (!!mine && key === mine); };

/** ⛔ What has been still longest for them, if anything has been still long enough: their own first, at SLOW.own turns; then a shared arc in reach, at
 *  SLOW.shared. Nothing nudged in the last SLOW.own turns is nudged again. Pure. → a push `{ kind, key, name, stands, since, n }` */
export function longStill(entries, { own = () => false, nudged = {}, beat = 0 } = {}) {
  const rested = (e) => { const w = nudged?.[e.key]; return !w || beat - (Number(w.beat) || 0) >= SLOW.own; };
  const pick = (want, at) => arr(entries).filter((e) => want(e) && (Number(e?.since) || 0) >= at && rested(e)).sort((a, b) => b.since - a.since)[0] || null;
  const mine = pick((e) => (e.kind === "arc" || e.kind === "quest") && own(e.key), SLOW.own);
  const e = mine || pick((x) => x.kind === "arc" && !own(x.key), SLOW.shared);
  if (!e) return null;
  return { kind: mine ? "way" : "clock", key: e.key, name: e.name, stands: e.stands, since: e.since, n: (Number(nudged?.[e.key]?.n) || 0) + 1 };
}
/** The storyteller's line for it. Pure. */
export function slowLine(p) {
  if (!p) return null;
  const head = `${p.name} has been still for them a long while (${p.since} turns). One push, this beat, and only this one. It happens in the world, never in the character's place.`;
  if (p.kind === "clock") return `${head}\n${p.name} isn't moved for them; it is brought to them: someone from it arrives, or word of it comes, here, now.`;
  const last = p.n > SLOW.last ? `\nIt has been offered ${p.n - 1} times and nothing came of it. If it still doesn't move, the world may close it: the chance passes, or somebody else sees to it. If you close it, say so through questUpdates; never close it for them while they are on it.` : "";
  return `${head}\nAmong this beat's choices, offer one clear step toward ${p.name} (${p.stands}). Offer it; don't take it for them.${last}`;
}
/** Mark it nudged. Changes `character.plotBoard`. */
export function noteNudge(character, p, beat) {
  const pb = character.plotBoard = character.plotBoard || {};
  pb.nudged = Object.fromEntries(Object.entries({ ...(pb.nudged || {}), [p.key]: { beat, n: p.n } }).slice(-20));
  return pb.nudged[p.key];
}

/** ⛔ Is their own story over? → what it left: `{ id, name, ending, said }`, or null while it's open or already followed. Pure.
 *  `quest`: the quest it was lived through (the app's `ownStoryQuest`); `fate`: how the arc closed, if an ending closed it (`arcFateOf`). */
export function arcEnded(character, quest, fate = null) {
  const arc = character?.personalArc, id = arc ? arc.arcId || arc.id : null;
  if (!arc || !id || arr(character.personalArcsPast).some((p) => p?.id === id)) return null;
  const over = fate || (quest && !["active", "available", "returning", "travelling"].includes(String(quest.status || "")));
  if (!over) return null;
  return { id, name: plain(arc.name || quest?.title, 80), ending: plain(fate?.fate || quest?.outcomeName || (quest?.status === "failed" ? "it failed" : "it was seen through"), 80),
    said: plain([fate?.note, arc.premise].filter(Boolean).join(" "), 400) };
}
/** Put the ended arc with the ones before it. Changes `character`. → the list. */
export function keepArcPast(character, left, { day = null } = {}) {
  character.personalArcsPast = [...arr(character.personalArcsPast), { ...left, day }].slice(-SLOW.past);
  return character.personalArcsPast;
}
/** The next arc's round: 2 for the second story, and on. Pure. */
export const arcRound = (character) => arr(character?.personalArcsPast).length + 2;
/** The prompt's lines about the story before this one. Pure. */
export const beforeLines = (left) => (!left ? "" : `THE STORY BEFORE THIS ONE (it is over; the next rises from what it left, not beside it): "${left.name}", which ended: ${left.ending}. ${left.said}\nThe new arc grows out of that ending: a person it touched, a door it opened or closed, a debt or a question it left. It is not the same story again, and it doesn't undo how that one ended.`);
