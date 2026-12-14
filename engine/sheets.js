// sheets.js — CCODE-834 (§25b of Aevi's `po/SPEC_aevi_agent_architecture.md`): THE LOOK IS KEPT AS A PICTURE, and a fight's words carry only the moment.
//
// ✅ ERIK, 2026-12-14: "to do the battle scenes properly we need to have the default looks of the NPCs documented... we can also do the default power visuals, then the
// prompt doesn't have to carry all of it... it gets the reference images and the situational prompt."
//
// ⛑ THE RULES:
//   · A SHEET IS ONE PLAIN PICTURE, drawn once from the record: the person (`look`), whole, standing unless the record names a pose, painted dark and lit from one side; or their power alone (`powerLook`), with nobody in it.
//   · IT IS PENDING UNTIL SOMEBODY APPROVES IT. An approved one is filed with the world's shared looks (`canon.js`, kinds `sheet` and `power`), so every game draws from the same
//     one. A redraw is a new picture to approve, and the approved one stands until then.
//   · A RECORD THAT CHANGES LEAVES ITS SHEET BEHIND (`stale`): the sheet says what it was drawn from, and nothing redraws it on its own.
//   · A FIGHT IS DRAWN FROM THEM only when both people have an approved one. The winner's power goes in when it has one; without it, its words do. Anybody else's fight is
//     told the long way, as before (`battlescene.js`).
//
// Pure. The drawing is the picture service's (`worker/src/index.js`), and it costs nothing until somebody presses Draw.

import { bareImagePrompt, drawnFromURL, isMinorSubject, plainForArt, sanitizeImagePrompt } from "./art.js";
import { shortLook } from "./battlescene.js";

const SIZE = { sheet: { width: 384, height: 496 }, power: { width: 496, height: 496 } };   // ⚠️ under 512 a side: the painter takes no bigger picture to draw from
const up = (s) => { const t = String(s || "").trim().replace(/[\s.;,…]+$/, ""); return t ? t.charAt(0).toUpperCase() + t.slice(1) : ""; };

/** ⛔ A POWER'S LINE WITH ITS OWNER TAKEN OUT. The first one drawn for real ("shadow pouring in toward his open hands, ink-red marks lighting on the skin of whoever faces him") came back as a
 *  man with his back to us, and a power's sheet is handed to a fight beside two people. A painter paints every body it is told of, so the hands, the owner and whoever is struck go, and what the
 *  power itself does stays. A clause that is about nobody else goes whole. Pure. */
export function powerAlone(line) {
  const cut = String(line || "")
    .replace(/(?:^|,\s*)[^,]*\bon the skin of whoever\b[^,]*/gi, "")
    .replace(/\s+(?:where|out of whoever|into what) (?:he|she) \w+(?: a moment ago)?/gi, "")
    .replace(/\s+(?:and circling|ahead of|in front of|out of|to either side of|from|towards?|around|behind|at|under|off|of|into|on)\s+(?:his|her)\s+(?:open\s+)?(?!like\b|in\b|and\b|as\b)[a-z-]+(?:\s+and\s+(?:hands?|arms?|feet)\b)?/gi, "")
    .replace(/\s+(?:in front of|to either side of|around|behind|under|off|on|toward)\s+(?:him|her)\b/gi, "");
  const parts = cut.split(/,\s*/).filter(Boolean), clean = parts.filter(p => !/\b(?:his|hers?|him|s?he|whoever|the arm)\b/i.test(p));
  return (clean.length ? clean : parts).join(", ");
}

/** The words a sheet is drawn from: the record's own line and how to stand, and nothing else. Null when nothing is on file, and for anybody who may be a child. Pure. */
export function sheetWords(kind, fig) {
  const line = up(plainForArt(kind === "power" ? powerAlone(fig?.powerLook) : fig?.look));
  if (!line || isMinorSubject(fig)) return null;   // ⛔ a fight is drawn from these: nobody the record leaves as a child has one, whatever their look says (`art.js`: a recorded age is the answer)
  const said = kind === "power" ? `${line}. The effect alone, filling the picture, on plain dark ground. A painted study`
    : `${/^two\b/i.test(line) ? "Two figures" : "One figure"}, full body from head to feet, ${/\b(?:seated|sitting|enthroned)\b/i.test(line) ? "facing the viewer" : "standing, facing the viewer"}, cinematic low light from one side with a cold rim light on the edges, a dim smoky atmosphere behind with a few distant embers. ${line}. Dark fantasy concept art, a richly detailed painterly digital illustration, high contrast, deep blacks with one strong accent colour, grave and imposing`;   // ⛑ Erik, 2026-12-14 16:15: "I am not a fan of the whole miniature looking game piece... I think we need a vibe shift." Plain grey ground and even light drew figurines; a pose the record names (seated, enthroned) is kept. 16:30, Erik showed the vibe he wants (two dark-fantasy portraits): cinematic rim light, smoky depth, embers, deep blacks with one strong accent, detailed painterly concept art. Taken in words only; no outside picture is ever passed in
  return bareImagePrompt(sanitizeImagePrompt(said, { ratingLevel: 1 }));   // one sheet for the whole family, so it keeps to the mildest table's floor
}
/** Where a sheet is. `go`: which try at it. Pure. */
export function sheetURL(kind, fig, go = 1) {
  const words = sheetWords(kind, fig);
  return words && fig?.id ? drawnFromURL(words, { ...SIZE[kind], seedKey: `${kind}:${fig.id}#${go}` }) : null;
}
/** How a sheet stands: what was approved, and the try that waits. `filed` is the world's look for it, `go` the try this browser is on. Pure. */
export function sheetStands(kind, fig, { filed = null, go = 0 } = {}) {
  const url = filed?.image || null, words = sheetWords(kind, fig);
  const waits = go > 0 ? sheetURL(kind, fig, go) : null;
  return { words, approved: url, by: filed?._canon?.lookBy || null, stale: !!url && !!words && !url.includes(`/prompt/${encodeURIComponent(words)}?`), waits: waits && waits !== String(url || "").split("#")[0] ? waits : null };
}
/** An approved sheet's address keeps its key behind a `#`, which no request ever carries. → the key to draw from, or the address where there is none. Pure. */
export const refOf = (url) => String(url || "").match(/#k=([0-9a-f]{40})$/)?.[1] || String(url || "").split("#")[0];
export const withKey = (url, key) => (/^[0-9a-f]{40}$/.test(String(key || "")) ? `${String(url).split("#")[0]}#k=${key}` : String(url).split("#")[0]);

/** THE WORDS OF A FIGHT DRAWN FROM SHEETS: who is in which picture, and the moment. No clothes, no heights, no colours. Pure. */
export function sheetFightWords(scene, f, { power = false } = {}) {
  const who = (x, n) => (shortLook(f.a.look) === shortLook(f.b.look) ? `the ${x.bodies > 1 ? "people" : "person"} of image ${n}` : shortLook(x.look)), a = who(f.a, 1), b = who(f.b, 2);
  const is = (x, n, w) => (w.startsWith("the p") ? "" : `${up(w)} ${x.bodies > 1 ? "are the people" : "is the person"} in image ${n}`);
  return [is(f.a, 1, a), is(f.b, 2, b), "One painting of them in a furious fight, caught mid-blow, close together, everybody seen whole, with the faces, clothes and weapons from their own pictures",
    up(scene.beat), power ? `The power in image 3 pours from ${a} and reaches ${b}` : up(scene.power), up(scene.stand), f.place ? `Behind them, ${f.place}` : "", up(scene.cost)].filter(Boolean).join(". ");
}
/** The same fight, drawn from the approved sheets of the two in it. `made`: what `composeBattle` made. `filed(kind, id)`: the world's look. `floor`: the viewer's own rating, over the words.
 *  Null until both people have one. Pure. */
export function fightFromSheets(made, filed, { key = "", floor = (w) => w } = {}) {
  const f = made?.facts, at = (kind, x) => (x?.id ? filed(kind, x.id)?.image || null : null), a = at("sheet", f?.a), b = at("sheet", f?.b);
  if (!a || !b) return null;
  const p = at("power", f.a), prompt = floor(sheetFightWords(made.scene, f, { power: !!p }));
  return { prompt, url: drawnFromURL(prompt, { width: 1024, height: 512, seedKey: `${key}#sheets`, refs: [a, b, p].filter(Boolean).map(refOf) }) };
}
