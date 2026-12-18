// picture_seed.mjs — CCODE-1150 (one list §10; Erik, 12-18: "why aren't the pictures generated for the skill glass loading in the in-game popups?" and "I want the images from the glass... brought into play").
// Gathers the pictures the glass was built with into `content/packs/valley/pictures.json`, by what they show and the rating they were drawn at, as full-size addresses: every craft some player's game drew, and
// the portraits drawn for everybody on 12-17. The game asks it after a player's own picture and before drawing anything new. Run by hand: node scripts/picture_seed.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
const kept = { "singularity.artMode": "generate" }; globalThis.localStorage ||= { getItem: (k) => kept[k] ?? null, setItem() {}, removeItem() {} };   // addresses are only worked out when pictures are on; nothing is asked for
const { levelSaid, firstAddress } = await import("../engine/art.js");
const { loadContentHeadless } = await import("../tests/headless_content.mjs");
const log = console.log; console.log = () => {}; const C = await loadContentHeadless(); console.log = log;
const read = (p) => JSON.parse(readFileSync(p, "utf8")), urlOf = (v) => (typeof v === "string" ? v : v?.url || v?.image || null), out = { crafts: {}, people: {}, seats: {} };
const now = new Map(); for (const a of Object.values(C.abilities)) { now.set(a.id, a.id); for (const w of [].concat(a._idWas || [])) if (!now.has(w)) now.set(w, a.id); }
const put = (kind, id, level, url) => { if (level == null || !/^https:\/\/[^/]+\/prompt\//.test(url || "")) return false; (out[kind][id] ||= {})[level] ||= String(url).split("#")[0]; return true; };
// drawn at their player's rating, and they show somebody unclothed (po/ref/skill_glass/real/README.md): never below R, whatever the words said (Erik 12-18 12:34: at its rating, never left out)
const BARE = new Set(["body_read", "perfect_motion", "steady_hands", "majesty", "prism_sight", "chord_of_mending"]), AGAIN = new Set(["true_account", "palework", "kept_breath"]);   // …and three to be drawn again
// Aevi looked at every picture in the glass, a page anyone can open, and left out what not everyone may see. So the one she saw is fit for all from PG. Where several games drew the same thing nobody wrote down
// which she saw, and a picture whose words name no ceiling was drawn at R, so those stay at R.
const SEEN = (file) => existsSync(`po/ref/skill_glass/real/${file}.jpg`), found = { crafts: new Map(), people: new Map() }, note = (kind, id, url) => { if (url && !String(url).startsWith("data:")) (found[kind].get(id) || found[kind].set(id, new Set()).get(id)).add(String(url).split("#")[0]); };
for (const dir of readdirSync("characters").sort()) for (const f of readdirSync(`characters/${dir}`).filter(x => /^char-.*\.json$/.test(x)).sort()) {
  const s = read(`characters/${dir}/${f}`), c = s.character || s;
  for (const [k, v] of Object.entries(c.abilityImages || {})) { const id = now.get(k); if (id && !AGAIN.has(id)) note("crafts", id, urlOf(v)); }
  for (const [k, v] of Object.entries(c.figureImages || {})) { const id = k.replace(/^whois-/, ""); if (C.npcs[id]) note("people", id, urlOf(v)); }
}
let seen = 0, atR = 0;
for (const [kind, file] of [["crafts", "craft_"], ["people", "person_"]]) for (const [id, urls] of found[kind]) for (const url of urls) { const said = levelSaid(url), vetted = urls.size === 1 && SEEN(file + id) && !BARE.has(id), l = BARE.has(id) ? Math.max(3, said ?? 3) : said ?? (vetted ? 1 : 3); if (put(kind, id, l, url)) (l < 3 ? seen++ : atR++); }
// the portraits drawn for everybody on 12-17, less the ones Aevi's review sends to be drawn again (the wrong sex or people, undressed, an adult drawn as a child): those wait for their new picture
const P = "po/ref/skill_glass/real/portraits_20261217.json", R = "po/RESULTS_aevi_20261217_portrait_review.md"; let held = 0;
const again = new Set([...readFileSync(R, "utf8").matchAll(/^\|(?:\s*\d+\s*\|)?\s*#(\d+)\s/gm)].map(m => Number(m[1]))), all = read(P);
all.forEach((p, i) => { if (!p.drawn || !C.npcs[p.id]) return; if (again.has(i + 1)) { held++; delete out.people[p.id]; return; } put("people", p.id, 1, p.url); });
// the nine Ashwarden crafts drawn for the glass: the game's own address for each, at PG-13, as it was asked for then
let nine = 0;
for (const id of ["wither", "draw_down", "grey_road", "calling_back", "kept_vigil", "deathsense", "bone_lance", "deathless", "the_unfinished"]) { const a = C.abilities[id]; if (!a) continue; const url = firstAddress({ id: `ability-${id}`, name: a.name, description: a.description || "", tradition: a.tradition }, "ability", { ratingLevel: 2, promptOpts: { aesthetic: C.traditionVisualAesthetics?.[a.tradition] || null } }); if (url && put("crafts", id, 2, url)) nine++; }
for (const k of Object.keys(out)) out[k] = Object.fromEntries(Object.entries(out[k]).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync("content/packs/valley/pictures.json", JSON.stringify({ _note: "CCODE-1150: pictures already drawn, by what they show and the rating they were drawn at (0 G to 4 NC-17), as addresses at the picture service. Made by scripts/picture_seed.mjs. Read by the game after a player's own picture and before a new one is drawn; nobody is shown one above their rating.", schemaVersion: 1, ...out }, null, 1) + "\n");
log("crafts", Object.keys(out.crafts).length, "people", Object.keys(out.people).length, "| fit for all", seen, "| at R", atR, "| portraits to be redrawn", held, "| of the nine", nine, "| levels", JSON.stringify(Object.values(out.crafts).flatMap(x => Object.keys(x)).reduce((o, l) => ({ ...o, [l]: (o[l] || 0) + 1 }), {})));
