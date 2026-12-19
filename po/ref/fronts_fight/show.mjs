// Prints one fight, round by round, played by the careful player. node show.mjs <scene> <seed>
import { createRequire } from "module"; const require = createRequire(import.meta.url);
import { readFileSync, writeFileSync } from "fs"; writeFileSync(new URL("./.engine.cjs", import.meta.url), readFileSync(new URL("./engine.js", import.meta.url), "utf8"));
const { SCENES, newFight, playRound, readThem } = require("./.engine.cjs");
const [scene = "stair", seed = "11"] = process.argv.slice(2), SC = SCENES[scene], s = newFight(+seed, scene);
const by = (r) => Object.keys(SC.helpers).find(h => SC.helpers[h].role === r), free = (h) => s.helpers[h].left > 0 && !s.helpers[h].out ? h : null;
console.log(SC.title + " — " + SC.you + " against " + SC.foe);
while (!s.over) { const it = s.intent; console.log(`\nROUND ${s.round}   ${SC.fronts.nerve} ${s.foe.nerve}/5 · ${SC.fronts.youHurt} ${s.you.hurt}/4 · ${SC.fronts.prize} ${s.prize > 0 ? "+" : ""}${s.prize}`);
  console.log("  What you can see: " + SC.intents[it].hint); const rd = s.round !== 2; if (rd) { readThem(s); console.log(`  You read first (${SC.read.craft}): ${SC.intents[it].plain}`); }
  let card, helper = null; if (!rd) { card = "word"; helper = free(by("boost")); } else if (it === "cut") { card = s.foe.nerve >= 3 ? "word" : "ground"; if (card === "word") helper = free(by("soak")); } else if (it === "feint") card = "strip"; else if (it === "bolt") { card = "word"; helper = free(by("boost")); } else card = "book";
  for (const l of playRound(s, card, helper)) console.log("  " + (l.k === "turn" ? "▸ " : "") + l.t); }
console.log(`\nEND: ${SC.ends[s.over].head}. ${SC.ends[s.over].keeps}`);
