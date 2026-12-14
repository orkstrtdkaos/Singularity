/* Singularity — engine/promptlog.js
 *
 * CCODE-821 (SPEC_aevi_agent_architecture §17, step 1): WHICH PARTS OF THE GM'S PROMPT CHANGE FROM ONE TURN TO THE NEXT.
 * The prompt is read cheaply only as far as it is word for word what was sent last time, so one line that changes near the top makes
 * everything under it dear. Before anything is given a fixed place, this counts what each part really does.
 * Counted on a developer's page only, and nothing here reaches the GM. The words of the last turn are kept in memory; the save has the counts.
 */

/** A part's own heading, without the rules written into it: "## KNOWN PEOPLE (established fact — …)" is KNOWN PEOPLE. Pure. */
export function partName(text) {
  const line = String(text || "").trimStart().split("\n")[0].replace(/^#+\s*/, "").replace(/^[^\p{L}]+/u, "");
  return line.split(/\s*[(:]|\s+[—–-]\s/)[0].trim().slice(0, 90) || "(no heading)";   // prose-cap-ok: a label in a log
}

/** tierParts' five lists, in the order they are sent. → [{ block, tier, text }]; two with one heading are numbered. Pure. */
export function promptParts(tiers) {
  const seen = {}, out = [];
  for (const tier of ["system", "world", "scene", "state", "player"]) for (const text of tiers?.[tier] || []) {
    const name = partName(text), n = (seen[name] = (seen[name] || 0) + 1);
    out.push({ block: n > 1 ? `${name} #${n}` : name, tier: tier === "system" ? "rules" : tier, text: String(text ?? "") });
  }
  return out;
}

/** One turn counted into `log` (the save's own tally). `last`: the parts of the turn before, or null after a reload.
 *  → { chars, same, first }: how long it was, how much of it from the top was word for word the same, and the first part that wasn't. Changes `log`. */
export function countPrompt(log, parts, last = null) {
  log.turns = (log.turns || 0) + 1; log.blocks = log.blocks || {};
  const was = new Map((last || []).map(p => [p.block, p.text])), chars = parts.reduce((n, p) => n + p.text.length, 0);
  for (const p of parts) {
    const b = (log.blocks[p.block] = log.blocks[p.block] || { tier: p.tier, sent: 0, against: 0, changed: 0, came: 0, chars: 0 });
    b.tier = p.tier; b.sent++; b.chars = p.text.length;
    if (!last) continue;
    if (!was.has(p.block)) b.came++; else { b.against++; if (was.get(p.block) !== p.text) b.changed++; }   // not there last turn, or there and different
  }
  if (!last) return { chars, same: null, first: null };
  let same = 0, first = null;
  for (let i = 0; i < parts.length; i++) {
    const a = parts[i].text, b = last[i]?.text ?? "";
    if (a === b) { same += a.length; continue; }
    let k = 0; while (k < a.length && a[k] === b[k]) k++;
    same += k; first = parts[i].block; break;
  }
  log.runs = [...(log.runs || []), { chars, same, first }].slice(-40);
  return { chars, same, first };
}

/** The log as it is read: what breaks the run from the top, and how often each part changes. Dearest first. Pure. → null with nothing counted. */
export function promptLogSaid(log) {
  if (!log?.turns) return null;
  const runs = log.runs || [], sum = k => runs.reduce((n, r) => n + (r[k] || 0), 0), breaks = {};
  for (const r of runs) if (r.first) breaks[r.first] = (breaks[r.first] || 0) + 1;
  return {
    turns: log.turns, compared: runs.length,
    sameFromTop: runs.length ? Math.round(100 * sum("same") / Math.max(1, sum("chars"))) : null,
    chars: runs.length ? Math.round(sum("chars") / runs.length) : null,
    breaksAt: Object.entries(breaks).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([block, times]) => ({ block, times })),
    blocks: Object.entries(log.blocks || {}).map(([block, b]) => ({ block, tier: b.tier, sent: b.sent, changed: b.against ? Math.round(100 * b.changed / b.against) : null, came: b.came, chars: b.chars }))
      .sort((a, b) => (b.changed || 0) * b.chars - (a.changed || 0) * a.chars),
  };
}
