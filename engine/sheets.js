// sheets.js — CCODE-834 (§25b of Aevi's `po/SPEC_aevi_agent_architecture.md`): THE LOOK IS KEPT AS A PICTURE, and a fight's words carry only the moment.
//
// ✅ ERIK, 2026-12-14: "to do the battle scenes properly we need to have the default looks of the NPCs documented... we can also do the default power visuals, then the
// prompt doesn't have to carry all of it... it gets the reference images and the situational prompt."
//
// ⛑ THE RULES:
//   · ✅ ERIK, 2026-12-14 (CCODE-842): "we should do a full detail image then shrink it. And the one used for a reference needs to be just the figure." So there are three:
//       `show`  THE PORTRAIT: large, in full detail, from the record's look and its own style, with whatever is around them. It is what somebody judges, and what a legend's page shows.
//       `sheet` JUST THE FIGURE: small, made FROM the approved portrait and never from words, so the face and the armour are the same ones and the room is gone. Fights are drawn from it.
//       `power` their power alone (`powerLook`), with nobody in it.
//   · ✅ ERIK, 2026-12-15 (spec §31): "each skill should have a backdrop of its tradition... for some skills i think we need to add subjects". A CRAFT has two, as a legend does:
//       `powerShow` THE SHOWCASE: the power in its people's place (`energy_map.json` `backdrop`), with what it needs in the picture (`powerSubjects`). The card shows it.
//       `power`     THE REFERENCE: made FROM the approved showcase, the effect alone on plain dark ground. Fights are handed it, because a painter paints every body it is told of.
//   · ONE IS PENDING UNTIL SOMEBODY APPROVES IT. An approved one is filed with the world's shared looks (`canon.js`), so every game draws from the same one. A redraw is a new
//     picture to approve, and the approved one stands until then. Approving a portrait makes its figure, and the figure alone can be redrawn when it drifts.
//   · A RECORD THAT CHANGES LEAVES ITS PICTURE BEHIND (`stale`), and a new portrait leaves the old figure behind: each says what it was drawn from, and nothing redraws it on its own.
//   · A FIGHT IS DRAWN FROM THEM only when both people have an approved one. The winner's power goes in when it has one; without it, its words do. Anybody else's fight is
//     told the long way, as before (`battlescene.js`).
//
// Pure. The drawing is the picture service's (`worker/src/index.js`), and it costs nothing until somebody presses Draw.

import { bareImagePrompt, drawnFromURL, isMinorSubject, plainForArt, sanitizeImagePrompt, mannerOf, refKeyOf } from "./art.js";
import { shortLook, twoOf } from "./battlescene.js";
export { twoOf };   // CCODE-1127: a record that is two people is drawn as two figures

const SIZE = { show: { width: 768, height: 1024 }, sheet: { width: 384, height: 496 }, power: { width: 496, height: 496 }, powerShow: { width: 768, height: 768 } };
/** ⛔ §31.4: ONE STYLE LINE FOR THE WHOLE FAMILY OF CARDS, last, after the craft's own words, its subjects and its people's place. One line so every card reads as one set. */
export const POWER_CARD_STYLE = "A painted card from one set: rich colour, painterly brushwork, the power the brightest thing in it, no words, no border";   // ⚠️ a fight is drawn from the last two, and the painter takes nothing of 512 a side or more to draw from. The portrait is as large as it paints; the service shrinks it when a figure is made from it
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

/** ⛔ CCODE-897 (Aevi's F303) — A POWER SET IN DAYLIGHT ISN'T PAINTED ON BLACK. The painter was always told "on plain dark ground", and True Ground's line asks for "clear even daylight":
 *  it came back as a grey stone disc in smoke on black. A line that sets itself in daylight gets a pale ground in daylight; one that says its own ground ("…; ground: dawn mist") gets that.
 *  A power that gives off light ("white sunlight blazing from his chest") still reads best on dark, and keeps it. Pure. */
const SET_IN_DAY = /\b(?:in|under|by) (?:\w+ ){0,3}(?:day ?light|sun ?light|sunshine|noon|midday|(?:a |the )?(?:\w+ )?(?:sky|sun))\b/i, OWN_GROUND = /[;,.]?\s*\bground:\s*([^;,.]+?)[.\s]*$/i;
export function groundOf(look) {
  const s = String(look || ""), own = s.match(OWN_GROUND)?.[1]?.trim();
  return own ? `on a plain ground, in ${own}` : SET_IN_DAY.test(s.replace(OWN_GROUND, "")) ? "on a plain pale ground, in clear daylight" : "on plain dark ground";
}
const lookOnly = look => String(look || "").replace(OWN_GROUND, "");
/** The words one is drawn from: the record's own line and how to stand, and nothing else; for the figure, only what to keep of the portrait it is made from. Null when nothing is on file, and for anybody who may be a child. Pure. */
/* ═════ ⛔ CCODE-1125 (Aevi's Q60 and Q61, the portrait review of 191 first portraits) — WHAT EVERY PORTRAIT ON THE AUTHOR'S SHEETS IS TOLD. The "show" words sent the look
 *  and nothing else of the body: 77 of 178 people with a sex on their record had none in the words, and seven came back in underwear, because no clothes were sent.
 *  Now, after the pose: WHO (a grown person of their people, their sex from `sex`, the body, R24; their age where written; androgynous and the body's sex for a nonbinary
 *  gender; "An Ent."); the look as written; what they WEAR from their gear; how their people DRESS (the clothing sentences of their people's aesthetic, the layer the
 *  ordinary picture already reads; never for bodies that don't dress); what they HOLD; and the style line with "Everything worn is hand-made." The body is `sex` alone
 *  (Erik 18:30, CCODE-1126: gender never changes it). Nobody who may be a child
 *  reaches here. One the record says there's nothing to see of is drawn as their place, empty. Nothing negative is said: a painter paints every word (§519). ═════ */
let _portraitWorld = { aesthetics: {}, locations: {}, items: {} };
/** The world the words read a people's dress, a place and an item's name from. Set once the content is loaded. */
export function setPortraitWorld(content = {}) { _portraitWorld = { aesthetics: content?.traditionVisualAesthetics || {}, locations: content?.locations || {}, items: content?.items || {} }; }
const NOT_DRESSED = /\b(?:ents?|precursors?|constructs?|dragons?|golems?|sovereigns?|gorgons?|unbodied)\b/i;
const PAIR_BODIES = /^\s*a (man|woman) and a (man|woman)\b/i;   // two people in one record have no one sex: the look names both bodies
const WORN = /\b(?:coat|cloak|robes?|mail|hauberk|lamellar|cape|kilt|smock|jacket|armou?r|leathers|hood|gown|dress|tunic|boots|cap|hat|mantle|veil|apron|vest|shirt|gloves|sash|jerkin|scarf|surcoat|tabard|breeches|trousers|skirt|habit|cassock|furs|helm|helmet|brigandine|gambeson|vestments?|livery|uniform|shawl|cowl)\b/i;
const HELD = /\b(?:sword|blade|knife|dagger|staff|spear|lance|harpoon|sabre|bow|axe|hammer|maul|mace|club|crossbow|lantern|lamp|ledger|book|quill|tongs|chisel|pick|scythe|sickle|crook|wand|rod|shield|flail|hook|net|whip|lute|harp|drum|flute|pipe|censer|scales|abacus)\b/i;
const CLOTHES = /\b(?:wear\w*|worn|dress\w*|cloth\w*|robe\w*|coat\w*|cloak\w*|mantle\w*|hood\w*|tunic\w*|leather\w*|silk\w*|linen\w*|wool\w*|garment\w*|boot\w*|sash\w*|veil\w*|armou?r\w*|mail|jewel\w*|ornament\w*|embroider\w*|stitch\w*|sleeve\w*|collar\w*)\b/i;
const cutName = (t) => String(t || "").split(/\s[—–-]\s|,|—/)[0].split(/\s(?:that|which|who|whose|he|she|they|without|never|with no|not|no|nobody|none)\b/i)[0].trim().replace(/(?:\s+(?:of|what|and|or|to|for|the|a|an|with|from|in|on|at|by))+$/i, "");   // the thing itself: a painter paints every word, a "never" too (§519); "…he mastered before he could grow a beard" too (CCODE-1127)
const gearName = (g) => cutName(typeof g === "string" ? (_portraitWorld.items?.[g]?.name || g) : (g?.name || _portraitWorld.items?.[g?.id || g?.item]?.name || g?.id || ""));
/** Who is in the picture, in one line: "A grown human woman of 45." Empty when the record says nothing of a body. Pure. */
export function whoSaid(fig) {
  const people = String(fig?.people || "").replace(/\s*\([^)]*\)/g, "").trim(), sex = String(fig?.sex || "").toLowerCase();
  if (/^ents?$/i.test(people)) return "An Ent.";
  const noun = people && !/^(?:person|people)$/i.test(people) ? `${people} ` : "", age = fig?.age != null && String(fig.age).trim() ? ` of ${String(fig.age).trim()}` : "";
  // CCODE-1127: the Two Who Are One ("a man and a woman…", then Aevi's "two singers… husband and wife"). Two people with no one sex never read as one
  const look = String(fig?.look || ""), two = twoOf(look);
  const pair = /^(?:female|male)$/.test(sex) ? null : PAIR_BODIES.exec(look) || (two && /\b(?:husband and wife|wife and husband)\b/i.test(look) ? [null, "man", "woman"] : null);
  if (pair) return `A grown ${noun}${pair[1].toLowerCase()} and a grown ${noun}${pair[2].toLowerCase()}${age}.`;
  if (two && !/^(?:female|male|none)$/.test(sex)) return "";   // the look says who they are
  const body = sex === "female" ? "woman" : sex === "male" ? "man" : "";
  // ⛔ CCODE-1126 (Erik, 12-17 18:30, Lenten): the picture follows `sex` only, and `gender` never changes the body. (The proposal's "androgynous, female-bodied" is gone.)
  // CCODE-1127 (Erik, 12-17 20:48: "the Undecided is sexless"): `sex: none` is said, so a painter doesn't pick one
  if (!body) return sex === "none" ? `A grown sexless ${noun.trim() || "person"}${age}.` : noun ? `A grown ${noun.trim()}${age}.` : "";
  return `A grown ${noun}${body}${age}.`;
}
/** What they wear, how their people dress, and what they hold, each a line or empty. Pure (but for the world set at load). */
export function dressSaid(fig) {
  const gear = (Array.isArray(fig?.gear) ? fig.gear : []).map(gearName).filter(Boolean), people = String(fig?.people || "");
  // ⛔ CCODE-1127 (Aevi, 12-17 20:48): an Ent's gear is its own body (heartwood plate, limbs like a maul), so nothing worn or held; the unbodied hold nothing
  const ent = /^\s*ents?\s*$/i.test(people), handless = ent || /\bunbodied\b/i.test(people);
  const worn = ent ? [] : gear.filter(g => WORN.test(g)).slice(0, 3), held = handless ? null : gear.find(g => HELD.test(g) && !WORN.test(g)) || null;
  const a = NOT_DRESSED.test(people) ? null : _portraitWorld.aesthetics?.[fig?.tradition] || _portraitWorld.aesthetics?.[fig?.domains?.primary] || null;
  const said = String(a?.people || "").split(/(?<=[.!?])\s+/).filter(s => CLOTHES.test(s) && !/\b(?:no|without|nobody|never|not)\b/i.test(s)).slice(0, 2).join(" ").replace(/[.\s]+$/, "");
  return { wearing: worn.length ? `Wearing ${worn.join(", ")}.` : "", dressed: said ? `Dressed the way ${a?.name || "their people"} dress: ${said}.` : "", holding: held ? `Holding ${held}.` : "" };
}
/** ⛔ Nothing to see (Akinetos, Kenosis): the record's people are precursors, or its look begins "Nothing to". Pure. */
export const nothingToSee = (fig) => /^precursors?$/i.test(String(fig?.people || "").trim()) || /^\s*nothing to\b/i.test(String(fig?.look || ""));
export function sheetWords(kind, fig, { from = null } = {}) {
  if (kind === "powerShow") return showcaseWords(fig);
  const line = up(plainForArt(kind === "power" ? powerAlone(lookOnly(fig?.powerLook)) : fig?.look)), ground = groundOf(fig?.powerLook);
  if (!line || isMinorSubject(fig)) return null;   // ⛔ a fight is drawn from these: nobody the record leaves as a child has one, whatever their look says (`art.js`: a recorded age is the answer)
  // ⛔ §31.3: a craft's reference is made from its approved showcase, and keeps the power and nothing else of it
  const said = kind === "power" ? (refOf(from) ? `The same power as in image 1, and only the power: ${line}. Filling the picture, ${ground}, with nobody, no creature and no place from image 1. A painted study` : `${line}. The effect alone, filling the picture, ${ground}. A painted study`)   // CCODE-897 (F303)
    : kind === "sheet" ? (String(fig?.figureWords || "").trim().replace(/[.\s]+$/, "") || figureSaid(line))   // ⛔ a throne is the room's and not the person's: in a fight they are on their feet
    : kind === "show" && nothingToSee(fig) ? placeSaid(fig)   // CCODE-1125: there's nobody to see, so their place, empty
    : kind === "show" ? showSaid(fig, line)   // CCODE-1125: who, the look, what they wear, how their people dress, what they hold, the style, and hand-made
    : `${twoOf(line) ? "Two figures" : "One figure"}, full body from head to feet, ${/\b(?:seated|sitting|enthroned)\b/i.test(line) ? "facing the viewer" : "standing, facing the viewer"}, ${fig?.sheetStyle ? `${String(fig.sheetStyle).replace(/[.\s]+$/, "")}. ${line}` : `low light from one side, plain dark ground. ${line}. A fantasy oil painting, rich brushwork`}`;   // ⛑ Erik, 2026-12-14: 16:15 "not a fan of the whole miniature looking game piece... we need a vibe shift" (so no plain grey ground and even light); 16:56 "not every legend should get this style... this is specific to the Hollow King". A legend's own `sheetStyle` is its mood; without one, a plain painted figure. A pose the record names (seated, enthroned) is kept
  return bareImagePrompt(sanitizeImagePrompt(said, { ratingLevel: 1 }));   // one sheet for the whole family, so it keeps to the mildest table's floor
}
/** ⛔ CCODE-1125: a portrait's words, in Aevi's order after the pose: who, the look, what they wear, how their people dress, what they hold, the style, hand-made. Pure. */
function showSaid(fig, line) {
  const pose = `${twoOf(line) ? "Two figures" : "One figure"}, full body from head to feet, ${/\b(?:seated|sitting|enthroned)\b/i.test(line) ? "facing the viewer" : "standing, facing the viewer"}`;
  const style = fig?.sheetStyle ? String(fig.sheetStyle).replace(/[.\s]+$/, "") : "low light from one side, plain dark ground", d = dressSaid(fig);
  return `${pose}, ${style}. ${[whoSaid(fig), `${line}.`, d.wearing, d.dressed, d.holding].filter(Boolean).join(" ")}${fig?.sheetStyle ? "" : " A fantasy oil painting, rich brushwork."} Everything worn is hand-made.`;
}
/** ⛔ CCODE-1125: nobody to see, so the place they are of, with nobody in it. Pure (but for the world set at load). */
function placeSaid(fig) {
  const loc = _portraitWorld.locations?.[fig?.homeLocation] || null, what = String(loc?.description || loc?.appearance || loc?.look || "").trim().replace(/[.\s]+$/, "");
  return `${loc?.name ? `${loc.name}` : "A place"}${what ? `: ${what}` : ""}. Empty, and still. A fantasy oil painting, rich brushwork`;
}
/** ⛔ §31.4 — WHAT A SHOWCASE IS TOLD, in this order: the craft's line, its subjects, its people's place, and the one style line. People in it are nobody in particular,
 *  of the craft's own people and in their dress, the face turned away, in shadow or small, so no picture invents a face a reference will later contradict (§31.2). Pure. */
function showcaseWords(fig) {
  const line = up(plainForArt(lookOnly(fig?.powerLook)));
  if (!line || isMinorSubject(fig)) return null;
  const subj = up(plainForArt(fig?.powerSubjects || "")), place = String(fig?.backdrop || "").trim().replace(/[.\s]+$/, "");
  const who = subj ? `${subj}. Anyone in it is nobody in particular${fig?.people ? `, one of the ${fig.people} in their own dress` : ""}, the face turned away, in shadow or small` : "";
  // ⛔ CCODE-965 (spec §28.2, Aevi's §34.3 points 4 and 5): a craft of a people who paint like a master is shown in that manner, in a clause of its own between
  // the place and the card's style, and the manner wins over "rich colour, painterly brushwork": that phrase goes, and the rest of the card style stays. Never in the
  // editable "where", and never on a legend's power, which their fights are drawn from.
  const manner = typeof fig?.manner === "string" ? fig.manner.trim().replace(/[.\s]+$/, "") : "";
  return bareImagePrompt(sanitizeImagePrompt([line, who, place ? `Around it, ${place}` : "", manner ? (/^in the manner of /i.test(manner) ? `Painted ${manner}` : `Painted as ${manner}`) : "", manner ? POWER_CARD_IN_A_MANNER : POWER_CARD_STYLE].filter(Boolean).join(". "), { ratingLevel: 1 }));
}
/** CCODE-965: the card's one style line for a craft painted in its people's manner: the same, without the brushwork the manner replaces. */
export const POWER_CARD_IN_A_MANNER = POWER_CARD_STYLE.replace("rich colour, painterly brushwork, ", "");
/** What a figure is told to keep of the portrait it is made from, when nobody has changed it. Pure. */
const figureSaid = (line) => `${twoOf(line) ? "The same two figures as in image 1, alone together" : "The same figure as in image 1, alone"}, whole from head to feet, standing, facing the viewer, with exactly the same face, build and colours and everything worn and carried. Plain dark ground, low light from one side. The same painting style`;
/** ⛔ §28.1 (Erik, 2026-12-15: "I would want a way to add or alter the prompt... a couple things needed a slight tweak") — THE WORDS SOMEBODY MAY CHANGE BEFORE IT IS DRAWN:
 *  the record's own line, and for a portrait its style (empty: the plain painted figure); for the figure, what it keeps of the portrait. The pose and the floors stay the game's. Pure. */
export function sheetLine(kind, fig) {
  if (kind === "power") return { line: String(fig?.powerLook || "").trim(), style: null };
  if (kind === "powerShow") return { line: String(fig?.powerLook || "").trim(), style: String(fig?.powerSubjects || "").trim(), where: String(fig?.backdrop || "").trim() };   // §31: the subjects sit where a portrait's style does, and its people's place is shown filled in (CCODE-867)
  if (kind === "sheet") return { line: String(fig?.figureWords || "").trim() || figureSaid(up(plainForArt(fig?.look))), style: null };
  return { line: String(fig?.look || "").trim(), style: String(fig?.sheetStyle || "").trim() };
}
/** The same subject with changed words in place of the record's, for one picture. `own`: { line, style }. Pure. */
export function withOwnWords(kind, fig, own) {
  if (!fig || !own || typeof own !== "object") return fig;
  const line = typeof own.line === "string" ? own.line.trim() : "", style = typeof own.style === "string" ? own.style.trim() : null;
  if (kind === "power") return line ? { ...fig, powerLook: line } : fig;
  if (kind === "powerShow") {
    const out = line ? { ...fig, powerLook: line } : { ...fig }, where = typeof own.where === "string" ? own.where.trim() : null;
    if (style !== null) { if (style) out.powerSubjects = style; else delete out.powerSubjects; }
    if (where !== null) { if (where) out.backdrop = where; else delete out.backdrop; }   // CCODE-867: where it is, as changed for this picture
    return out;
  }
  if (kind === "sheet") return line ? { ...fig, figureWords: line } : fig;
  const out = { ...fig };
  if (line) out.look = line;
  if (style !== null) { if (style) out.sheetStyle = style; else delete out.sheetStyle; }
  return out;
}
/** ⛔ CCODE-862 (the one list §2.1) — A CRAFT'S POWER LOOK AS A SHEET'S SUBJECT. Aevi writes one line per craft, Erik approves them in batches, and an
 *  approved line goes in as `powerLook`. Its picture is a "power" sheet like a legend's, the effect alone on dark ground, filed under `craft-<id>` so a craft
 *  and a legend never share one. Null with no line. Pure. */
export const craftPowerFig = (ab, { backdrop = null, people = null, manner = null } = {}) => {
  const line = typeof ab?.powerLook === "string" ? ab.powerLook.trim() : "", subj = typeof ab?.powerSubjects === "string" ? ab.powerSubjects.trim() : "";
  // ⛔ §31: its people's place and who they are ride with it, for the showcase; the reference reads neither
  return ab?.id && line ? { id: `craft-${ab.id}`, name: ab.name || ab.id, powerLook: line, look: line, ...(subj ? { powerSubjects: subj } : {}), ...(backdrop ? { backdrop: String(backdrop) } : {}), ...(people ? { people: String(people) } : {}), ...(manner ? { manner: String(manner) } : {}) } : null;   // CCODE-965: and the manner its people paint in
};
/** The crafts a fight is drawn with: they strike, shield, ward, hinder or resist at some rank. Their looks are written and drawn first. Pure. */
const FIGHT_FNS = new Set(["strike", "shield", "ward", "hinder", "resist"]);
export const fightsWith = (ab) => (ab?.tree || []).some(r => (r?.functions || []).some(f => FIGHT_FNS.has(f)));
/** Where one is. `go`: which try at it. `from`: the approved portrait, which a figure is made from; without one there is no figure. Pure. */
export function sheetURL(kind, fig, go = 1, from = null) {
  const words = sheetWords(kind, fig, { from }), ref = kind === "sheet" || kind === "power" ? refOf(from) : "";   // §31: a craft's reference is made from its showcase
  return words && fig?.id && (kind !== "sheet" || ref) ? drawnFromURL(words, { ...SIZE[kind], seedKey: `${kind}:${fig.id}#${go}`, refs: [ref] }) : null;
}
/** How one stands: what was approved, and the try that waits. `filed` is the world's look for it, `go` the try this browser is on, `from` the approved portrait. A figure is behind when it was made from another portrait than that one. Pure. */
export function sheetStands(kind, fig, { filed = null, go = 0, from = null, own = null } = {}) {
  const url = filed?.image || null, words = sheetWords(kind, fig, { from }), ref = kind === "sheet" || kind === "power" ? refOf(from) : "";
  // ⛔ §28.1: a try drawn from changed words is drawn from them again until another try is; an approved picture that kept the record's words when it was approved is behind only when the record has moved since
  const drawn = own ? withOwnWords(kind, fig, own) : fig, ownSaid = drawn !== fig ? sheetWords(kind, drawn, { from }) : null;
  const waits = go > 0 ? sheetURL(kind, drawn, go, from) : null, behind = kind === "sheet" || (kind === "power" && ref) ? !!ref && !String(url).includes(`&ref=${encodeURIComponent(ref)}`)
    : typeof filed?.drawnFrom === "string" ? filed.drawnFrom !== words : !String(url).includes(`/prompt/${encodeURIComponent(words || "")}?`);
  return { words, approved: url, by: filed?._canon?.lookBy || null, stale: !!url && !!words && behind, waits: waits && waits !== String(url || "").split("#")[0] ? waits : null,
    ownWaits: !!ownSaid && ownSaid !== words, ownKept: filed?.ownWords || null };
}
/** ⛔ CCODE-845 (§25c, P87) — THE PLAYER'S OWN REFERENCE. Their figure is made from the portrait they kept, never from words, and they say which try is used.
 *  `character.refPicture`: `figure` in use (its key behind the `#`), `from` the portrait it was made from, `waits` a try not yet used and `waitsFrom` its portrait, `go` how many tries. */
export const likenessFig = (character) => (character?.id ? { ...character, id: `pc-${character.id}`, look: character.appearance || character.bio?.appearance || character.form || character.lineage || "a person" } : null);
/** What stands: the figure in use, the try that waits, whether the portrait has changed since, and whether one can be made (a portrait, and a grown person). Pure. */
export function likenessStands(character) {
  const l = character?.refPicture || {}, portrait = character?.portrait || null, fig = likenessFig(character), young = !!fig && isMinorSubject(fig);
  return { figure: l.figure || null, waits: l.waits || null, behind: !!l.figure && !!portrait && l.from !== portrait, young, canMake: !!portrait && !young && !!sheetWords("sheet", fig) };
}
/** The key a moment is drawn from: the figure in use, and never for anybody who may be a child. Pure. */
export const likenessRef = (character) => (character?.refPicture?.figure && !isMinorSubject(likenessFig(character)) ? refOf(character.refPicture.figure) : null);
/** An approved sheet's address keeps its key behind a `#`, which no request ever carries. → the key to draw from, or the address where there is none. Pure. */
export const refOf = refKeyOf;   // CCODE-986: one reader of a picture's key, in art.js, which moments read too
/** ⛔ CCODE-986 (§25c): SOMEBODY ELSE'S FIGURE, made the way the character's is: from their portrait, never from words alone. Pure. */
/** ⛔ CCODE-1150 (Erik, 12-18: "for any person i want the interface to allow me to update and save the canon look like the legends do. I can do that slowly as I play") — WHOSE SHEET THIS IS.
 *  A WRITTEN person is the same in every game, so their look is filed for everybody, as a legend's is (Aevi, 12-18 14:4x: 43 of her 53 redraws had no sheet to be drawn on). Pure. */
export const writtenFig = (p) => { const look = String(p?.look || p?.appearance || "").trim(); return p?.id && look && !p._gen && !p._canon ? { ...p, look } : null; };
/** Somebody this game made and the character has met. Another game may have a stranger by the same id, so their look is kept on their own record here (`keepMetLook`) and never filed for everybody. Pure. */
export const metFig = (n, id = n?.id) => { const look = String(n?.appearance || n?.look || n?.description || "").trim(); return id && look ? { ...n, id, look, _met: true } : null; };
/** Keep a look for somebody this game made: the picture or the words, on their own record, in the same shape the shared world files a legend's. Changes `n`. → `{ ok, look }`. */
export function keepMetLook(n, kind, make) {
  if (!n || !kind || typeof make !== "function") return { ok: false, why: "nobody by that name is in this game" };
  const next = make(n.looks?.[kind] || { id: n.id, kind }); if (!next) return { ok: false, why: "there was nothing to keep" };
  n.looks = { ...(n.looks || {}), [kind]: next };
  if (kind === "show") { if (next.image) { n.image = next.image; n.imagePinned = true; } if (next.appearance) n.appearance = next.appearance; }
  if (kind === "sheet" && next.image) n.refPicture = { ...(n.refPicture || {}), figure: next.image, from: n.image || null, looked: "yes" };
  return { ok: true, look: next };
}
export const personFig = (p) => (p?.id ? { ...p, id: `npc-${p.id}`, look: p.look || p.appearance || p.form || "a person" } : null);
export const withKey = (url, key) => (/^[0-9a-f]{40}$/.test(String(key || "")) ? `${String(url).split("#")[0]}#k=${key}` : String(url).split("#")[0]);

const clip = (s, n) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return (t.length <= n ? t : t.slice(0, Math.max(t.lastIndexOf(" ", n), 1))).replace(/[\s.;,…]+$/, ""); };
/** THE WORDS OF A FIGHT DRAWN FROM SHEETS: who is in which picture, and the moment. No clothes, no heights, no colours. Pure.
 *  ⛔ CCODE-1101 (Q56, Erik 12-17 10:32 and 10:52, on two pictures of one fight: "the second one shows the fight better"): it came out on a black void, because the
 *  power's picture is drawn on plain dark ground and the painter carried that ground into the fight; and the loser's power was gone. So a place is always said
 *  (the record's, else `home`, else open ground), the ground and light are said to be its and not image 3's, and the other's power goes in as words. */
export function sheetFightWords(scene, f, { power = false, home = "" } = {}) {
  const who = (x, n) => (shortLook(f.a.look) === shortLook(f.b.look) ? `the ${x.bodies > 1 ? "people" : "person"} of image ${n}` : shortLook(x.look)), a = who(f.a, 1), b = who(f.b, 2);
  const is = (x, n, w) => (w.startsWith("the p") ? "" : `${up(w)} ${x.bodies > 1 ? "are the people" : "is the person"} in image ${n}`);
  return [is(f.a, 1, a), is(f.b, 2, b), "One painting of them fighting, at the instant it is decided, close together, each with exactly the body from their own picture, and the faces, clothes and weapons from it",   // §32: never "seen whole", never "furious"
    up(scene.beat), power ? `The power in image 3 pours from ${a} and reaches ${b}` : up(scene.power), scene.answer ? `The power of ${b} answers it: ${clip(scene.answer, 110)}` : "",
    f.place ? `Behind them, ${f.place}${f.placeLook ? ` (${clip(f.placeLook, 90)})` : ""}` : home ? `Behind them, ${clip(home, 110)}` : power ? "Behind them, open ground under a real sky" : "",
    power ? "The ground under them and the light on them are that place's, not the plain dark ground of image 3" : "",
    up(scene.body), up(scene.faces), up(scene.stand), up(scene.cost)].filter(Boolean).join(". ");
}
/** The same fight, drawn from the approved sheets of the two in it. `made`: what `composeBattle` made. `filed(kind, id)`: the world's look. `floor`: the viewer's own rating, over the words.
 *  Null until both people have one. Pure. */
export function fightFromSheets(made, filed, { key = "", floor = (w) => w, home = "" } = {}) {
  const f = made?.facts, at = (kind, x) => (x?.id ? filed(kind, x.id)?.image || null : null), a = at("sheet", f?.a), b = at("sheet", f?.b);
  if (!a || !b) return null;
  const p = at("power", f.a), prompt = floor(sheetFightWords(made.scene, f, { power: !!p, home }));
  return { prompt, url: drawnFromURL(prompt, { width: 1024, height: 512, seedKey: `${key}#sheets`, refs: [a, b, p].filter(Boolean).map(refOf) }) };
}
