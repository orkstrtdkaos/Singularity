// Proves the page's trimmed data plays the same fights as the game's whole data. Run from the repo root: node po/ref/fight_real/verify.mjs
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} }; const log = console.log; console.log = () => {}; console.warn = () => {};
import { readFileSync } from "fs"; const R = new URL("../../../", import.meta.url).pathname, H = new URL("./", import.meta.url).pathname;
const { loadContentHeadless } = await import(R + "tests/headless_content.mjs"); const C = await loadContentHeadless({ fresh: true });
const { playDuel, mulberry32 } = await import(R + "tests/lib/realgame.mjs"); const slim = JSON.parse(readFileSync(H + "content.json", "utf8"));
let same = 0, n = 0; const FULL = { vell: "characters/player-8q2q06/char-mxkh6igz.json", silas: "characters/player-s9z9u1/char-mrhs8286.json" };
for (const who of ["vell", "silas"]) for (const d of Object.values(C.encounters).filter(d => d.opponent && d.kind !== "content" && d.id !== "sunk_assay_warden")) for (const seed of [3, 71]) for (const mult of [null, 1]) {
  const run = (CC, cf) => { const c = JSON.parse(readFileSync(cf, "utf8")), def = JSON.parse(JSON.stringify(d)); if (mult) def.opponent.threat = who === "vell" ? 73 : 133; const r = playDuel({ character: c, content: CC, def, rng: mulberry32(seed) }); return JSON.stringify([r.outcome, r.transcript, r.plan, r.xp]); };
  n++; if (run(C, R + FULL[who]) === run(slim, H + who + ".json")) same++; }
log(`${same} of ${n} fights identical on the trimmed data`); process.exit(same === n ? 0 : 1);
