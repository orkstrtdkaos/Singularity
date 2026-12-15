import { loadContentHeadless } from "/home/claude/singularity/tests/headless_content.mjs";
import { traditionOf, isFolkTradition, ringOrder } from "/home/claude/singularity/engine/traditions.js";
import { abilityTier, isPrecursorArt } from "/home/claude/singularity/engine/skilltree.js";
import { compositionAngle, leanOffset } from "/home/claude/singularity/engine/wheelgeom.js";
import { familiesOfAbility, buildFunctionIndex } from "/home/claude/singularity/engine/functions.js";
import fs from "fs";
const C = await loadContentHeadless();
const idx = C.traditionIndex;
const order = ringOrder(idx); const n = order.length;
const trads = order.map((t,i)=>({ id:t, name: idx.byId[t]?.name || t, pos:i, domain: idx.domainOfTrad[t]||null, sect: idx.sectName[t]||null, pole: idx.byId[t]?.pole||null }));
const nodes = [];
const fn = buildFunctionIndex(C.functionVocabulary);
for (const ab of Object.values(C.abilities)) {
  const trad = traditionOf(ab, idx);
  let kind = "spoke";
  if (ab.minted && Array.isArray(ab.minted.from) && ab.minted.from.length===2) kind="braid";
  else if (isPrecursorArt(ab)) kind="precursor";
  else if (!trad || isFolkTradition(trad, idx) || order.indexOf(trad)<0) kind="folk";
  const pos = trad ? order.indexOf(trad) : -1;
  const ang0 = pos>=0 ? pos/n*2*Math.PI - Math.PI/2 : null;
  let lean = 0; if (kind==="spoke") { try { lean = leanOffset(ang0, compositionAngle(ab.axes, idx.axisPoles, n), n) || 0; } catch {} }
  let fam=[]; try { fam = familiesOfAbility(ab, fn) || []; } catch {}
  nodes.push({ id: ab.id, name: ab.name, trad: trad||null, pos, kind, tier: abilityTier(ab)||1, lv: ab.levelReq||1, lean: +lean.toFixed(4),
    desc: (ab.description||ab.summary||"").slice(0,220), fam, from: ab.minted?.from||null });
}
fs.writeFileSync("/home/claude/skillglobe/catalog.json", JSON.stringify({ trads, nodes }));
const k={}; nodes.forEach(x=>k[x.kind]=(k[x.kind]||0)+1);
console.log(n, nodes.length, k, trads.slice(0,4));
const tiers={}; nodes.forEach(x=>tiers[x.tier]=(tiers[x.tier]||0)+1); console.log(tiers, nodes.filter(x=>x.fam.length).length);
