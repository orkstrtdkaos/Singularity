// ═══ ⛔ CCODE-994 — WHAT AN ENDING DOES, AS THE CHARACTER UNDERSTANDS IT (spec §33.5 rule 3, §33.6 issue 6; Q12 step 4) ═══
// Erik 12-16 08:51: "you should have some understanding of the effects of the action you're taking on your allies, on the arcs etc." Under each ending the
// character can take, up to three lines: the people it touches, the arcs it moves, the world it changes. ⛔ A LINE IS WRITTEN ONLY FROM AN EFFECT THE ENDING
// CARRIES, so nothing shown is false; an effect's own `says` is used where it has one. A `secret` effect makes no line and isn't counted. Rewards (`xp`, `teach`)
// aren't consequences.
// ⛔ HOW MUCH THEY SEE IS THEIRS: one line; one more at Insight 6 or higher, and it's a people line when there is one (Insight reads people); one more at Reason
// 6 or higher, an arc or world line when there is one (Reason works out consequences). A craft that sees what is to come shows them all. Whatever isn't shown
// still happens: "…and something else you can't make out."
import { seesAhead } from "./foresee.js";

export const LINES = { at: 6, most: 3, more: "…and something else you can't make out." };
const KIND = { standing: "people", disposition: "people", npc_state: "people", ally: "people", person: "people", arc: "arc", arc_stage: "arc", world_arc: "arc",
  world_fact: "world", world_event: "world", location_state: "world", codex_fact: "world", quest_seed: "world", create_waygate: "world", waygate: "world", holding: "world" };
const plain = (s) => String(s || "").replace(/\s+/g, " ").trim();
const cap = (s, n = 140) => { const t = plain(s); return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : t; };
const words = (id) => plain(String(id || "").replace(/[_-]+/g, " "));
const title = (id) => words(id).replace(/\b\p{L}/gu, (c) => c.toUpperCase());

/** One effect's line, `{ kind, text }`, or null when it makes none. Pure. */
export function effectLine(e, { content = {}, character = null, quest = null } = {}) {
  const k = String(e?.type || ""), kind = KIND[k];
  if (!e || !kind || e.secret) return null;
  if (e.says) return { kind, text: cap(e.says) };
  const npc = (id) => character?.npcRegistry?.[id]?.name || content?.npcs?.[id]?.name || title(id);
  const arc = (id) => (content?.greaterArcs || []).find((a) => a?.id === id)?.name || (quest?.arcId === id ? quest.title : null) || title(String(id).replace(/_arc$/, ""));
  const people = (id) => `the ${title(id)}`;
  switch (k) {
    case "standing": case "disposition": { const d = Number(e.delta); return d ? { kind, text: `${people(e.people)} think ${d > 0 ? "better" : "less"} of you` } : null; }
    case "person": { const d = Number(e.delta); return e.npc && d ? { kind, text: `${npc(e.npc)} thinks ${d > 0 ? "better" : "less"} of you` } : null; }
    case "ally": return e.npc ? { kind, text: `${npc(e.npc)} stands with you after this` } : null;
    case "npc_state": return e.npc && e.state ? { kind, text: `${npc(e.npc)}: ${words(e.state)}` } : null;
    case "arc": return e.arcId ? { kind, text: `${arc(e.arcId)} closes${e.fate ? ` (${words(e.fate)})` : ""}` } : null;
    case "arc_stage": { const d = Number.isFinite(Number(e.push)) ? Number(e.push) : null; return e.arcId && d ? { kind, text: `${arc(e.arcId)} ${d > 0 ? "advances" : "recedes"}` } : null; }
    case "world_arc": return e.arc ? { kind, text: `${arc(e.arc)} advances` } : null;
    case "location_state": return e.location && e.change ? { kind, text: `${content?.locations?.[e.location]?.name || title(e.location)}: ${words(e.change)}` } : null;
    case "create_waygate": case "waygate": return e.name ? { kind, text: `a new waygate: ${plain(e.name)}` } : null;
    default: return e.text ? { kind, text: cap(e.text) } : null;
  }
}

/** Does this character hold a craft that sees what is to come? Pure. */
export function seesWhatComes(character, catalog = {}) {
  return (character?.abilities || []).some((a) => { try { return !!seesAhead(a?.abilityId || a?.id, Number(a?.rank) || 9, catalog); } catch { return false; } });
}
/** ⛔ The lines this character sees under this ending. → `{ lines: [{ kind, text, from }], more }`. `from` is the effect's index, so every line answers to an
 *  effect the ending carries. Pure. */
export function endingLines(outcome, character, { content = {}, catalog = {}, quest = null } = {}) {
  const all = (outcome?.effects || []).map((e, from) => { const l = effectLine(e, { content, character, quest }); return l ? { ...l, from } : null; }).filter(Boolean);
  if (!all.length) return { lines: [], more: false };
  if (seesWhatComes(character, catalog)) return { lines: all, more: false };
  const sub = character?.subAttributes || {}, shown = [all[0]];
  const take = (want) => { const l = all.find((x) => !shown.includes(x) && want(x)) || all.find((x) => !shown.includes(x)); if (l) shown.push(l); };
  if ((Number(sub.insight) || 0) >= LINES.at) take((x) => x.kind === "people");
  if ((Number(sub.reason) || 0) >= LINES.at) take((x) => x.kind === "arc" || x.kind === "world");
  const lines = shown.slice(0, LINES.most).sort((a, b) => a.from - b.from);
  return { lines, more: all.length > lines.length };
}
