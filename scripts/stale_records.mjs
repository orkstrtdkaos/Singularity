#!/usr/bin/env node
/** CCODE-1176 (the one list §13 (d)) — RECORDS WHOSE WORDS DISAGREE WITH THE WORLD. A crisis the world has answered (`world/regions/valley.json`) is over for everybody; a person, a place or a power written while it ran may still say it runs. The minds are told
 *  the world's version (`engine/worldfeed.js`), but the record's own words reach the storyteller too. This lists them, for whoever writes them. It changes nothing. The quest that answers it and the event's own record are history, and are left out, and so
 *  is a line that already says it is over.
 *  Run: `node scripts/stale_records.mjs` */
import { readFileSync } from "node:fs";
import { loadContentHeadless } from "../tests/headless_content.mjs";

const C = await loadContentHeadless(), region = JSON.parse(readFileSync(new URL("../world/regions/valley.json", import.meta.url), "utf8"));
/** The words that tell of each crisis while it runs. A new event brings its own (`staleWords` on its record). */
const WORDS = { water_crisis: /\bwater crisis\b|\bcontaminat\w*|\b(?:river|water)\b[^.]{0,60}\b(?:poison\w*|foul\w*|going bad|sicken\w*|worse every)\b|\b(?:poison\w*|foul\w*)\b[^.]{0,60}\b(?:river|water)\b/i };
const OVER = /\b(?:ran bad|went bad|was poisoned|cleared|clean again|runs clean|is over|ended|set right|since it|used to|before the river)\b/i;
let n = 0;
for (const [id, st] of Object.entries(region.eventStages || {})) {
  if (!st?.resolved) continue; const ev = C.events?.[id], rx = ev?.staleWords ? new RegExp(ev.staleWords.join("|"), "i") : WORDS[id]; if (!rx) { console.log(`note  ${id} is answered, and has no words to look for`); continue; }
  console.log(`${ev?.name || id}: answered by ${st.resolved.by?.name || "somebody"} on world day ${st.resolved.worldDay}. These still speak as if it ran:`);
  const walk = (what, o, path) => { if (typeof o === "string") { if (rx.test(o) && !OVER.test(o)) { n++; console.log(`  ${what} · ${path}: ${o.replace(/\s+/g, " ").slice(0, 220)}`); } } else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) if (!/^_/.test(k) && k !== "note_author") walk(what, v, Array.isArray(o) ? `${path}[${k}]` : path ? `${path}.${k}` : k); };
  for (const r of Object.values(C.npcs || {})) walk(`npc ${r.id}`, r, ""); for (const r of Object.values(C.locations || {})) walk(`place ${r.id}`, r, ""); for (const r of Object.values(C.powers || {})) walk(`power ${r.id}`, r, "");
  for (const q of C.quests || []) if (st.resolved.questId !== q.id.replace(/_/g, "-")) if (/\b(?:river|water)\b/i.test(q.premise || "")) walk(`quest ${q.id}`, q, "");
}
console.log(`${n} line(s).`);
