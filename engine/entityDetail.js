// entityDetail.js — SNG-134 Part 2: ONE source of the hover/tap detail for the three things that recur
// everywhere — a SKILL, an NPC NAME, an ITEM. Every render site calls the same formatter so the detail
// reads identically no matter where the entity appears (the whole point: consistency). Pure — the app
// gathers the live values (catalog, rank progress, effective cost) and passes them in; these format them.

import { relationshipLabel, relationshipBand } from "./npcs.js";
import { itemUses } from "./inventory.js";
import { smartClamp, playerText } from "./namematch.js"; // CCODE-29: word-boundary clamp for the rank-ladder grant/cannot prose (not a raw .slice)

/** A skill's detail block. `opts`: {tradition, tier, owned, level, maxRank, effCost, baseCost, families[],
 *  rankText, ripe, chanceHere, rolls, ladder}. Returns plain text (for the shared popover). Pure. */
export function skillDetail(ab = {}, opts = {}) {
  const lines = [];
  lines.push(`${ab.name || ab.id || "a craft"}${opts.tradition ? ` — ${opts.tradition}` : ""}${opts.tier ? ` · Tier ${opts.tier}` : ""}`);
  lines.push(opts.owned ? `Rank ${opts.level || 1}/${opts.maxRank || 3}` : "Not yet learned");
  if (opts.rankText) lines.push(opts.rankText);
  if (opts.ripe) lines.push("✦ ripe for mastery — a defining moment could raise it");
  // ✅ ERIK 2026-09-11: the base chance this craft lands where the character stands, the ground counted (the app computes it through
  // the same stack the roll pays; this only says it)
  // ⛔ CCODE-379 (Erik 2026-09-16): "I want the attribute a skill uses to be obvious in the skill pop-up and description." What it rolls,
  // on the card head beside the chance and the cost — read off the record (`craftRolls`), a derivation marked as one.
  if (opts.rolls) lines.push(craftRollsLine(opts.rolls));
  // …and where a craft rolls a different sub per verb, the chance names the verb it was read for (the first, as the app reads it)
  const chanceVerb = (opts.rolls?.subs || []).length > 1 ? opts.rolls.subs[0].verbs?.[0] : null;
  if (opts.chanceHere) lines.push(opts.chanceHere.off ? "Will not answer here — nothing for it to draw on." : `🎯 ${opts.chanceHere.chance}% base chance${chanceVerb ? ` to ${chanceVerb}` : ""} here${opts.chanceHere.ground ? ` (the ground ${opts.chanceHere.ground > 0 ? "costs it " : "lends it +"}${Math.abs(opts.chanceHere.ground)})` : ""}`);
  if (opts.effCost != null) lines.push(`⚡ ${opts.effCost} energy to use${opts.baseCost != null && opts.baseCost !== opts.effCost ? ` (base ${opts.baseCost})` : ""}`);
  if ((opts.families || []).length) lines.push(`Function: ${opts.families.join(" · ")}`);
  // ⛔ Aevi 2026-09-11 (BUG_authoring_markup_in_player_text §3–§4): a word-boundary clamp, not a hard `slice` that ended Erik's
  // card mid-sentence — and her authoring glyphs stripped (`playerText`). ONE limits block: what it cannot do at all, then what
  // the rank you hold (or the first) still cannot. The ladder below shows only what each rank GRANTS.
  const ladder = (opts.ladder || []).filter(t => t && t.rank);
  if (ab.description) lines.push(smartClamp(playerText(ab.description), 280));
  if (ab.notFor) lines.push(`Cannot: ${smartClamp(playerText(ab.notFor), 200)}`);
  const heldRung = ladder.filter(t => t.rank <= (opts.owned ? (opts.level || 1) : 1)).pop();
  if (heldRung?.cannot) lines.push(`Still can't at rank ${heldRung.rank}: ${smartClamp(playerText(heldRung.cannot), 160)}`);
  // CCODE-29: show HOW IT EVOLVES over time — each rank's name + what it grants (its limits sit in the block above),
  // with a ✓ on ranks the character already holds. Depth is earned through use, so this is the road ahead.
  if (ladder.length) {
    lines.push("");
    lines.push("How it grows (depth is earned through use):");
    for (const t of ladder) {
      const have = opts.owned && (opts.level || 0) >= t.rank;
      lines.push(`  ${have ? "✓" : "○"} Rank ${t.rank}${t.name ? ` — ${t.name}` : ""}${t.grants ? `: ${smartClamp(playerText(t.grants), 160)}` : ""}`);
    }
  }
  return lines.filter(v => v != null).join("\n");
}

const capWord = (w) => String(w || "").charAt(0).toUpperCase() + String(w || "").slice(1);

/** ⛔ CCODE-379: what a craft rolls, in words — `craftRolls` in, one line out. "🎲 Rolls Physical · Agility"; a sub per verb, "🎲 Rolls
 *  Physical · Agility to strike, Strength to shield and resist"; the table's guess marked "(derived)", the way a guessed rung is marked
 *  (Aevi: a guess shown as a fact is worse than nothing); no sub, the attribute alone. Pure. */
export function craftRollsLine(rolls) {
  if (!rolls) return "";
  const subs = rolls.subs || [];
  const and = (xs) => xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs.join("");
  const to = (x) => (x.verbs || []).length ? ` to ${and(x.verbs)}` : "";
  const parents = [...new Set(subs.map(x => x.parent))];
  const body = !subs.length ? capWord(rolls.attribute)
    : subs.length === 1 ? `${capWord(subs[0].parent)} · ${capWord(subs[0].sub)}`
    : parents.length === 1 ? `${capWord(parents[0])} · ${subs.map(x => `${capWord(x.sub)}${to(x)}`).join(", ")}`
    : subs.map(x => `${capWord(x.sub)} (${capWord(x.parent)})${to(x)}`).join(", ");
  return `🎲 Rolls ${body}${subs.length && !rolls.authored ? " (derived)" : ""}`;
}

/** …and the few words a row carries beside its cost: the subs ("Agility", "Agility/Strength"), or the attribute. Pure. */
export function craftRollsShort(rolls) {
  if (!rolls) return "";
  return (rolls.subs || []).length ? rolls.subs.map(x => capWord(x.sub)).join("/") : capWord(rolls.attribute);
}

/** An NPC's detail block — current relationship, standing, last seen, where known from. `opts`: {locations}.
 *  Reads the registry entry (bond, status, history, firstMet/lastSeen). Pure. */
export function npcDetail(n = {}, opts = {}) {
  const locName = id => opts.locations?.[id]?.name || null;
  const lines = [];
  lines.push(`${n.name || n.id || "someone"} — ${relationshipLabel(n)}`);
  if (n.role) lines.push(smartClamp(String(n.role), 120));   // AEVI P151 (F371): whole words, as the craft card
  const statusNote = n.statusNote || (n.status && n.status !== "active" ? n.status : null);
  if (statusNote) lines.push(statusNote);
  const seen = locName(n.lastSeen?.locationId) || locName(n.firstMet?.locationId);
  if (seen) lines.push(`${n.lastSeen ? "Last seen" : "Met"}: ${seen}`);
  const lastHistory = Array.isArray(n.history) && n.history.length ? n.history[n.history.length - 1] : null;
  if (lastHistory) lines.push(smartClamp(String(lastHistory).replace(/^\[[^\]]*\]\s*/, ""), 140));   // AEVI P151
  return lines.filter(Boolean).join("\n");
}

/** An item's detail block — what it is, qty, pinned, its in-scene uses. Pure. */
export function itemDetail(it = {}) {
  const name = it.customName || it.name || "an item";
  const lines = [];
  lines.push(`${name}${it.qty > 1 ? ` ×${it.qty}` : ""}${it.customName && it.name && it.customName !== it.name ? ` (${it.name})` : ""}`);
  if (it.description) lines.push(smartClamp(String(it.description), 160));   // AEVI P151
  if (it.pinned) lines.push("📌 pinned to the sidebar quick-access set");
  const uses = itemUses(it).map(u => u.label);
  if (uses.length) lines.push(`Use in scene: ${uses.join(" · ")}`);
  return lines.filter(Boolean).join("\n");
}

/** SNG-134 Part 3: the bonds read into PROSE (template — deterministic, no latency), grouped by depth.
 *  Evolves as bonds change (a caller re-derives it). Pure over the npc registry. Returns a paragraph or "". */
export function relationshipsParagraph(character) {
  const reg = character?.npcRegistry || {};
  const bonded = Object.values(reg)
    .filter(n => n.name && ((n.bondType && n.bondType !== "platonic") || Math.abs(n.relationship || 0) >= 3))
    .sort((a, b) => Math.abs(b.relationship || 0) - Math.abs(a.relationship || 0));
  if (!bonded.length) return "";
  const partner = bonded.find(n => n.bondType === "romantic" && (n.bondStage === "partner" || n.bondStage === "committed"));
  const close = bonded.filter(n => relationshipBand(n.relationship || 0) === "devoted" && n !== partner).slice(0, 2);
  const allies = bonded.filter(n => n !== partner && !close.includes(n) && (n.relationship || 0) > 0).slice(0, 5);
  const foes = bonded.filter(n => (n.relationship || 0) <= -4);

  const parts = [];
  if (partner) parts.push(`You travel closest to ${partner.name}, ${relationshipLabel(partner)}`);
  if (close.length) parts.push(`${partner ? "and " : "Closest to you are "}${andList(close.map(n => n.name))}${close.length === 1 ? "'s" : "'"} loyalty runs deep`);
  if (allies.length) parts.push(`a widening circle — ${andList(allies.map(n => n.name))} — call you ally`);
  if (foes.length) parts.push(`and ${andList(foes.map(n => n.name))} would sooner see you fall`);
  let out = parts.join("; ").replace(/;([^;]*)$/, "$1"); // last joiner reads cleaner without the semicolon
  return out ? out.charAt(0).toUpperCase() + out.slice(1) + "." : "";
}

function andList(names = []) {
  const a = names.filter(Boolean);
  if (a.length <= 1) return a[0] || "";
  if (a.length === 2) return `${a[0]} and ${a[1]}`;
  return `${a.slice(0, -1).join(", ")}, and ${a[a.length - 1]}`;
}
