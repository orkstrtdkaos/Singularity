// Plays each scene 4,000 times as several kinds of player. Run: node po/ref/fronts_fight/sim.mjs
import { createRequire } from "module"; const require = createRequire(import.meta.url);
import { readFileSync, writeFileSync } from "fs"; writeFileSync(new URL("./.engine.cjs", import.meta.url), readFileSync(new URL("./engine.js", import.meta.url), "utf8"));
const { SCENES, newFight, playRound, readThem, canOrder } = require("./.engine.cjs");
for (const scene of Object.keys(SCENES)) {
  const SC = SCENES[scene], cards = Object.keys(SC.cards), al = Object.keys(SC.allies), by = (ord) => al.find(h => SC.allies[h].order === ord);
  const can = (s, ord) => { const h = by(ord); return h && canOrder(s, h) ? h : null; };
  const POLICY = {
    "picks at random": (s, r) => ({ read: r() < 0.3, card: cards[Math.floor(r() * cards.length)], order: r() < 0.4 ? al[Math.floor(r() * al.length)] : null }),
    "only ever strikes": () => ({ read: false, card: "close" }),
    "only ever speaks": () => ({ read: false, card: "word" }),
    "never reads, speaks with a boost": (s) => ({ read: false, card: s.prize < 0 ? "book" : "word", order: s.prize < 0 ? can(s, "block") : can(s, "boost") }),
    "reads, answers what it sees": (s) => { const k = s.read >= 2 ? s.intent : null, cap = s.captain && s.captain.up;
      if (k === "cut") return { card: "ground" }; if (k === "feint") return { card: "strip" }; if (k === "grab" || k === "press") return { card: "book" };
      if (SC.deaf) return { card: "weight", order: can(s, "strike2") };
      if (cap) return s.captain.cutOff > 0 ? { card: "word", order: can(s, "captain") || can(s, "boost") } : { card: "strip", order: can(s, "captain") };
      return { card: "word", order: can(s, "boost") }; },
    "reads, but ignores the captain / speaks to the beast": (s) => { const k = s.read >= 2 ? s.intent : null;
      if (k === "cut") return { card: "ground" }; if (k === "grab" || k === "press") return { card: "book" }; return { card: "word", order: can(s, "boost") }; },
  };
  const N = 4000; console.log("\n" + SC.title);
  for (const [name, pol] of Object.entries(POLICY)) {
    const ends = {}; let rounds = 0, hurt = 0, out = 0;
    for (let i = 1; i <= N; i++) { const s = newFight(i * 7919, scene); let g = 0;
      while (!s.over && g++ < 12) { if (name.startsWith("reads")) readThem(s); const d = pol(s, s.rnd); if (d.read) readThem(s); playRound(s, d.card, d.order || null); }
      ends[s.over] = (ends[s.over] || 0) + 1; rounds += s.log.length; hurt += s.you.hurt; out += Object.values(s.allies).filter(a => a.out).length; }
    const pct = (k) => String(Math.round(100 * (ends[k] || 0) / N)).padStart(2);
    console.log(`  ${name.padEnd(50)} yield ${pct("yields")} · prize safe ${pct("safe")} · flee ${pct("fled")} · fall ${pct("falls")} · broken off ${pct("broken")} | prize lost ${pct("chase")} · you down ${pct("down")} | rounds ${(rounds / N).toFixed(1)} · your hurt ${(hurt / N).toFixed(1)} · friends out ${(out / N).toFixed(2)}`);
  }
}
