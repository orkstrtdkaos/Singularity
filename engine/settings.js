// engine/settings.js — the storytelling settings a player chose, and which device chose last (CCODE-1152).
//
// ⛔ ERIK, 2026-12-18: "yes, switch my profile to Standard." The profile on the shared world is one file, and each device keeps a copy of its own. The
// device's copy always stood, and went up over the shared one at the next save, so a setting changed in one place was put back by the next device that
// played. Now a choice carries the moment it was made (`settingsAt`), and the later choice wins, whichever copy it is in.
//
// ⚠️ ONLY HOW THE STORY IS TOLD. Not who the player is, and not the content rating, the adult check or the young player's mark: those are set on the
// device, by the person holding it, and never by a file. A leaf: no imports, no storage. `sync.js` and app.js read and write.

/** What the Settings screen sets about the telling. */
export const TOLD_HOW = ["narrationTier", "pacing", "presence", "plainness", "bluntness", "contentGenerator", "wishes", "plan"];

/** The player just chose: their settings are from now. Changes `profile`. */
export function choseSettings(profile, at = new Date().toISOString()) { if (profile) profile.settingsAt = at; return profile; }

/** Are the settings in `theirs` a later choice than the ones in `mine`? A copy nobody has dated is older than any that is. */
export const laterChoice = (mine, theirs) => !!theirs?.settingsAt && String(theirs.settingsAt) > String(mine?.settingsAt || "");

/** Take the later choice into this copy. → the names of what changed (none when this copy's own choice is the later). Changes `mine`. */
export function takeLaterSettings(mine, theirs) {
  if (!mine || !laterChoice(mine, theirs)) return [];
  const changed = TOLD_HOW.filter(k => JSON.stringify(mine[k] ?? null) !== JSON.stringify(theirs[k] ?? null));
  for (const k of changed) if (theirs[k] == null) delete mine[k]; else mine[k] = JSON.parse(JSON.stringify(theirs[k]));
  mine.settingsAt = theirs.settingsAt;
  return changed;
}
