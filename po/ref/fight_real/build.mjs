// Builds the page's data from the game. Run from the repo root: node po/ref/fight_real/build.mjs
// (game.js is bundled from entry.mjs with esbuild: esbuild entry.mjs --bundle --format=esm --platform=browser --outfile=game.js)
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} }; const log = console.log; console.log = () => {}; console.warn = () => {};
import { readFileSync, writeFileSync } from "fs"; const R = new URL("../../../", import.meta.url).pathname, H = new URL("./", import.meta.url).pathname;
const { loadContentHeadless } = await import(R + "tests/headless_content.mjs"); const C = await loadContentHeadless({ fresh: true });
// Only what a fight reads. verify.mjs proves a fight on the trimmed data is move for move the fight on the whole.
const DROP_C = ["locations", "lore", "legends", "quests", "films", "substrateModel", "randomEncounters", "powers", "npcs", "substrate", "greaterArcs", "events", "region"];
const slim = Object.fromEntries(Object.entries(C).filter(([k]) => !DROP_C.includes(k))); writeFileSync(H + "content.json", JSON.stringify(slim));
for (const [k, f] of [["vell", "characters/player-8q2q06/char-mxkh6igz.json"], ["silas", "characters/player-s9z9u1/char-mrhs8286.json"]]) {
  const c = JSON.parse(readFileSync(R + f, "utf8")); for (const drop of ["worldState", "establishedFacts", "quests", "activeScene", "caseFiles", "gallery", "_mindTrial", "_promptBlocks", "_keeperTrial", "abilityImages", "npcRegistry", "knownPlaces", "regionsKnown", "holdings", "bands", "scenes", "journal", "codexEntries", "storyLog", "turnLog"]) delete c[drop]; writeFileSync(H + k + ".json", JSON.stringify(c)); }
log("built");
