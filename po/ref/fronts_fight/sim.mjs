// Plays the stair fight a few thousand times with three kinds of player, to see whether the numbers hold. Run: node po/ref/fronts_fight/sim.mjs
import { createRequire } from "module"; const require = createRequire(import.meta.url);
import { readFileSync, writeFileSync } from "fs"; import { dirname, join } from "path"; import { fileURLToPath } from "url";
const here = dirname(fileURLToPath(import.meta.url)); writeFileSync(join(here, ".engine.cjs"), readFileSync(join(here, "engine.js"), "utf8"));
const { SCENES, newFight, playRound, readThem } = require("./.engine.cjs");
for (const scene of Object.keys(SCENES)) {
  const SC = SCENES[scene], cards = Object.keys(SC.cards), helpers = Object.keys(SC.helpers), by = (role) => helpers.find(h => SC.helpers[h].role === role);
  const free = (s, h) => s.helpers[h].left > 0 && !s.helpers[h].out ? h : null;
  const POLICY = {
    "picks at random": (s, r) => ({ read: r() < 0.3, card: cards[Math.floor(r() * cards.length)], helper: r() < 0.4 ? helpers[Math.floor(r() * 3)] : null }),
    "only ever strikes": () => ({ read: false, card: "close", helper: null }),
    "only ever speaks": () => ({ read: false, card: "word", helper: null }),
    "reads, then answers what it sees": (s) => { const it = s.intent;
      if (it === "cut") return { read: true, card: s.foe.nerve >= 2 ? "word" : "ground", helper: s.foe.nerve >= 2 ? free(s, by("soak")) || free(s, by("boost")) : null };
      if (it === "feint") return { read: true, card: "strip", helper: null };
      if (it === "grab" || it === "press") return { read: true, card: "book", helper: null };
      return { read: true, card: "word", helper: free(s, by("boost")) }; },
    "never reads, plays the odds": (s) => { const n = s.foe.nerve; return { read: false, card: s.prize < 0 ? "book" : n >= 2 ? "word" : s.round === 1 ? "weight" : "word", helper: s.prize < 0 ? free(s, by("block")) : free(s, by("boost")) }; },
  };
  const N = 4000; console.log("\n" + SC.title);
  for (const [name, pol] of Object.entries(POLICY)) {
    const ends = {}; let rounds = 0, energy = 0, hurt = 0, pairs = 0;
    for (let i = 1; i <= N; i++) { const s = newFight(i * 7919, scene); let guard = 0;
      while (!s.over && guard++ < 12) { const d = pol(s, s.rnd); if (d.read) readThem(s); playRound(s, d.card, d.helper); }
      ends[s.over] = (ends[s.over] || 0) + 1; rounds += s.log.length; energy += SC.energy - s.you.energy; hurt += s.you.hurt; pairs += Object.values(s.pairs).reduce((a, b) => a + b, 0); }
    const pct = (k) => String(Math.round(100 * (ends[k] || 0) / N)).padStart(2);
    console.log(`  ${name.padEnd(33)} they yield ${pct("yields")} · prize safe ${pct("safe")} · they flee ${pct("fled")} · they fall ${pct("falls")} · broken off ${pct("broken")} | they take the prize ${pct("chase")} · you go down ${pct("down")} | rounds ${(rounds / N).toFixed(1)} · energy ${Math.round(energy / N)} · your hurt ${(hurt / N).toFixed(1)} · pairs ${(pairs / N).toFixed(1)}`);
  }
}
