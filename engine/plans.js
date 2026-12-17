// plans.js — CCODE-844. WHAT THE FULL APP ADDS TO THE BASIC ONE, AND WHO HAS IT.
//
// ✅ ERIK, 2026-12-15: *"these image updates and the higher thinking npcs and higher model level usage seem like premium features. We should start making these
// unlockable for when the game is a paid app. We would still have the basic app be capable, just less rich, less complex, and maybe making more errors."*
//
// ⛑ THE GAME IS FREE TODAY, SO NOTHING IS TAKEN AWAY TODAY. While `SELLING` is false every profile has all of it, unless it chooses to play the basic app (to see
// how the basic app plays). The day the game is sold, `SELLING` turns true and a profile has a feature only when it is unlocked: the whole plan, or one feature.
// ⚠️ ONE PLACE DECIDES. Every caller asks `hasFeature`; none reads `profile.plan` itself, so the day it changes it changes everywhere at once. Pure: no DOM, no storage.

/** Whether the game is being sold yet. While false, every profile has the full app unless it chose the basic one. */
export const SELLING = false;

/** What the full app adds. Each is something the basic app does without, and plays on without: a quicker telling, people who answer from their record alone, a
 *  story that is not looked up or checked against itself, and pictures drawn from words each time. */
export const PREMIUM = [
  { id: "telling",  label: "The fuller telling",        what: "Every beat is told by the larger model, and the Rich telling is there. The basic app tells with the quick one." },
  // CCODE-849 (Aevi's F261): a part marked `trial: true` runs only in developer play, or for TRIAL_PLAYERS, while it is tried, and Settings says so rather than tick it.
  // ✅ CCODE-941 (ERIK, 2026-12-16): *"all trial content needs to be in the game as well, we don't really have a seperate trial version yet. perhaps later if people start
  // playing this we will."* So the minds, the keeper and the check are everybody's now, as the rest of the full app is. Their panels under the telling stay developer play's.
  { id: "minds",    label: "People who think for themselves", what: "Before a beat is told, each person in it is asked what they want and what they would do." },
  { id: "keeper",   label: "The Canon keeper",           what: "What is already true in this story is looked up and handed to the storyteller, so the story contradicts itself less." },
  { id: "check",    label: "Each telling checked",       what: "Each telling is held against the record afterwards, and what does not fit is noted." },
  { id: "likeness", label: "Pictures that keep a face",  what: "People are drawn from a reference picture of their own, so they look the same from one picture to the next, and a fight is drawn from the two in it." },
];
const IDS = new Set(PREMIUM.map(f => f.id));

/** ✅ ERIK, 2026-12-15, for a player of the family's: *"please have all the new features on even if developer mode isn't enabled on his settings."* The players who play the
 *  features still on trial (`trial: true` above) without turning developer mode on. By player key, the folder their profile syncs to (`players/<key>/`), never by a
 *  name. Add a key to give a player the trials; take it out and they are back to developer play only. */
export const TRIAL_PLAYERS = new Set([
  "player-0jwfjo",   // Erik, 2026-12-15
]);

/** Whether this part of the full app is in play for this profile now: what `hasFeature` says, and a part on trial only in developer play (`dev`) or for a player
 *  given the trials. ⛔ The basic app still has none of it. Pure. */
export function inPlay(profile, id, { dev = false } = {}) {
  if (!hasFeature(profile, id)) return false;
  return !PREMIUM.find(f => f.id === id)?.trial || !!dev || TRIAL_PLAYERS.has(String(profile?.playerKey || ""));
}

/** "basic" or "full", for this profile. */
export function planOf(profile) {
  const p = profile?.plan || {};
  if (p.basic) return "basic";
  if (!SELLING || p.full) return "full";
  return "basic";
}

/** Whether this profile has this part of the full app: everything while the game is free (unless it plays the basic app), and once it is sold, what has been unlocked. */
export function hasFeature(profile, id) {
  if (!IDS.has(id)) return true;   // not something the full app adds, so everybody has it
  const p = profile?.plan || {};
  if (p.basic) return false;
  if (!SELLING || p.full) return true;
  return Array.isArray(p.unlocked) && p.unlocked.includes(id);
}

/** The telling this profile gets: what it chose, or the quick one in the basic app. */
export const tellingFor = (profile, asked = "standard") => (hasFeature(profile, "telling") ? asked : "fast");

/** Unlock the full app (`id` null) or one part of it, for when the game is sold. Changes `profile`. */
export function unlock(profile, id = null) {
  if (!profile) return false;
  const p = (profile.plan = { ...(profile.plan || {}) });
  delete p.basic;
  if (id == null) { p.full = true; return true; }
  if (!IDS.has(id)) return false;
  p.unlocked = [...new Set([...(p.unlocked || []), id])];
  return true;
}
