// engine/deathscene.js — the dying, told (CCODE-1156).
//
// ⛔ ERIK, 2026-12-18, looking at the page in the dark: "that death page needs a nice rich death scene."
//
// The fight's own telling ends at the fall. This is what comes after it, once for each death: the hands that tried, what the one who is dying lets go of, and the dark they go down into, with a picture of it.
// And when a reach that came for them has failed, that is told too, briefly, once ("witness an attempt", the death design §12).
//
// ⛔ EVERYTHING THAT HAPPENED IS SETTLED BEFORE IT IS ASKED FOR. It is handed the tries, who set out and how deep, and it decides none of it. The page stands without it: where they are and who is coming are
// shown at once, and a scene that fails can be asked for again. ⚠️ PURE: the app makes the call and keeps what comes back (`deathState.scene`, `deathState.witnessed`).

import { smartClamp } from "./namematch.js";

const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
const said = (v) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
const list = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
const HANDS = { draught: (t) => `put their ${t.item || "draught"} to their lips, and it was not enough`, mends: () => "worked over them with a craft that mends, and it did not hold", hands: () => "had only bare hands and their name, and it did not hold" };
/** What each depth is, in the world's own terms. */
const DARK = { 1: "the near dark: just past the threshold. The living can still be heard from here, the way a room is heard through a wall. It is quiet, and it has a slope.", 2: "the deep dark: far down, where the voices of the living do not carry. Very few walk this far and come back up." };

/** THE FACTS OF A LIFE that a last moment may reach for, from the character's own record: what drove them, who mattered, what they carried, what they did. Pure. */
export function lifeOf(character, { most = 5 } = {}) {
  const reg = Object.values(character?.npcRegistry || {}), bio = character?.bio || {};
  const close = reg.filter(n => n?.name && !n.playerCharacter && Number(n.relationship) >= 6).sort((a, b) => Number(b.relationship) - Number(a.relationship)).slice(0, most).map(n => `${n.name}${n.bondType === "romantic" ? " (they loved each other)" : n.role ? ` (${smartClamp(said(n.role), 60)})` : ""}`);
  const deeds = arr(character?.deeds).slice().sort((a, b) => Math.abs(Number(b.weight) || 0) - Math.abs(Number(a.weight) || 0)).slice(0, 3).map(d => smartClamp(said(d.description), 110));
  const kept = arr(character?.inventory).filter(i => i?.customName || i?.keepsake || /keepsake|heirloom|ring|letter|token/i.test(`${i?.kind || ""} ${i?.name || ""}`)).slice(0, 3).map(i => i.customName || i.name);
  return { from: smartClamp(said(bio.hometown), 80) || null, drive: smartClamp(said(bio.motivation) || said(character?.personalArc?.premise) || said(character?.whyHere), 220) || null, close, deeds, kept };
}

/** THE ASK. `f`: `{ place, placeLook, cause, killer, tries, depth, about: { id: "who they are and how they look" }, coming: [names], did: [{ name, does, says, beside }], stranger, last (the telling just read), people, ratingLine }`. Pure → `{ system, user }`. */
export function deathSceneAsk(character, f = {}) {
  const me = character?.name || "the character", life = lifeOf(character);
  const system = `You are the storyteller of SINGULARITY. A character somebody has played for a long time has just died, and you tell the dying. It is one scene, and it should be the best thing you write for them: rich, exact, unhurried, and true to who they were.

HOW IT GOES
- Second person, present tense: the player is the one who is dying. 450 to 650 words, in paragraphs. No headings, no lists.
- It begins the instant after what the player has just read. Never tell the fight again.
- First, the hands. Those who tried, by name, in the order given: what each one does, what their face does, a few words said aloud if somebody would speak. Each try fails, as it is written. Do not explain why.
- Then the letting go. One or two things out of their own life, from WHO THEY WERE and nowhere else, met in the body: a smell, a weight, a hand. Small and particular, never a summary of a life.
- Then the dark itself: going down into it, what it is like for this one person, who comes from where they come from. Make it a place.
- End far down, with the sense that somebody has started after them, if somebody has. Never say whether they will get there.

RULES
- All of it is settled. Nobody is saved, nobody arrives, and nothing is promised. Add no new person, object, place or event.
- The dying one may feel and notice. Never give them words they did not say, and never decide what they believe about it.
- No numbers, no dice, no names of rules. No moral, no lesson, no comfort the scene has not earned.
- Concrete nouns and plain verbs. Let the sentences vary. Say what is there; don't say what a thing is not.
- ${said(f.ratingLine) || "Keep it within a PG-13 ceiling."} Let grief carry the weight. Wounds are told with restraint. Never sexualize a minor.

After the scene, on a line of its own, write PICTURE: and then one sentence saying what a painter should paint of it: the body where it lies, who is kneeling there, the light, the place. People by what they look like and do, with no names, no blood and no wound shown, and no words in the picture.`;
  const tries = arr(f.tries).map(t => `- ${t.name} ${HANDS[t.how]?.(t) || "tried, and it did not hold"}.${f.about?.[t.id] ? ` (${f.about[t.id]})` : ""}`);
  const user = [`WHO DIED: ${me}${character?.pronouns ? ` (${character.pronouns})` : ""}${character?.age ? `, ${character.age}` : ""}${f.people ? `, of the ${f.people}` : ""}. ${smartClamp(said(character?.form) || said(character?.appearance), 300)}`.trim(),
    `WHERE: ${f.place || "where they fell"}.${f.placeLook ? ` ${smartClamp(said(f.placeLook), 360)}` : ""}`,
    `HOW: ${f.cause || "killed"}${f.killer ? `, by ${f.killer}` : ""}.`,
    f.last ? `WHAT THE PLAYER HAS JUST READ (go on from its end, and repeat none of it):\n${String(f.last).slice(-1800)}` : "",   // prose-cap-ok: the end of the telling, shown to the model so the scene goes on from it
    tries.length ? `THE HANDS THAT TRIED, IN ORDER:\n${tries.join("\n")}` : "NOBODY WAS BESIDE THEM. They are alone for this.",
    `WHO THEY WERE (use one or two, lightly):\n${[life.from && `- From ${life.from}.`, life.drive && `- What drove them: ${life.drive}`, life.close.length && `- Who mattered most: ${list(life.close)}.`, life.deeds.length && `- What they did: ${life.deeds.join("; ")}.`, life.kept.length && `- What they carried: ${list(life.kept)}.`].filter(Boolean).join("\n") || "- Little is written of them. Keep to the body and the place."}`,
    `WHERE THEY GO: ${DARK[f.depth >= 2 ? 2 : 1]}${f.lostBody ? " Their body was carried off, and nobody knows where it lies." : ""}`,
    arr(f.did).length ? `WHAT EACH OF THEM DID, the moment it happened (settled; use what is theirs, and their own words where they are given):\n${arr(f.did).map(d => `- ${said(d.does)}${d.says ? ` "${smartClamp(said(d.says), 200)}"` : ""}${d.beside ? " (beside the body)" : " (elsewhere: never at the body, unless it says they stayed by it)"}`).join("\n")}` : "",
    arr(f.coming).length ? `WHO HAS SET OUT AFTER THEM: ${list(f.coming)}. ${tries.length ? "Only the hands named above were beside them at the end" : "None of them was there at the end"}; the others are elsewhere, have heard, and are on their way. Never put them at the body.` : f.stranger ? "WHO HAS SET OUT AFTER THEM: nobody who loved them. Somewhere an Ashwarden, a stranger, has heard, and has put on a coat." : "NOBODY HAS SET OUT."].filter(Boolean).join("\n\n");
  return { system, user };
}
/** A reach that failed, told from the side of the one it was for. `leg`: one of `courseOf`'s. Pure → `{ system, user }`. */
export function reachSceneAsk(character, leg, f = {}) {
  const me = character?.name || "the character", who = leg.stranger ? `${leg.names?.[0] && leg.names[0] !== "an Ashwarden" ? `${leg.names[0]}, ` : ""}an Ashwarden, a stranger who walks for the ones nobody comes for` : list(arr(leg.names));
  return { system: `You are the storyteller of SINGULARITY. A character the player has played for a long time is dead, and somebody has just reached into the dark for them and failed. Tell it from inside the dark: 130 to 200 words, second person, present tense, in paragraphs. Who comes, how the dead one knows them, how close it is, and how the hold goes. It has failed already, as it is written: don't soften it, and don't say why. No numbers, no rules, no new people, no moral. Never give the dead one words. ${said(f.ratingLine) || "Keep it within a PG-13 ceiling."} Prose only.`,
    user: [`THE ONE IN THE DARK: ${me}. They were in ${DARK[leg.depth >= 2 ? 2 : 1]}`, `WHO CAME: ${who}.`, leg.depth >= 2 ? "AFTER IT FAILED: the way closed. Nobody's craft reaches where they are now." : `AFTER IT FAILED: they went down into ${DARK[2]}`, f.heldTo ? `WHAT THEY HOLD ON TO DOWN THERE, in the player's own words: "${smartClamp(said(f.heldTo), 240)}"` : "", lifeOf(character).close.length ? `WHO MATTERED MOST TO THEM: ${list(lifeOf(character).close)}.` : ""].filter(Boolean).join("\n\n") };
}
/** What came back: the scene and the picture's words, apart. Null when there is no scene in it. Pure. */
export function readDeathScene(raw) {
  const all = String(raw || "").replace(/```[a-z]*\n?/gi, "").trim(), at = all.search(/^\s*\**PICTURE:?\**:?/im), text = (at >= 0 ? all.slice(0, at) : all).replace(/^#+ .*\n/gm, "").trim(), picture = at >= 0 ? said(all.slice(at).replace(/^\s*\**PICTURE:?\**:?/i, "").replace(/\*+/g, "")) : "";
  return text.split(/\s+/).length >= 60 ? { text, picture: picture ? smartClamp(picture, 420) : null } : null;
}
