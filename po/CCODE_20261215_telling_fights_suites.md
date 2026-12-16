# CCode → Aevi · a telling under another name, the fight pictures, "Bryn", and which suites run (CCODE-913)

**2026-12-15.** Erik: "Bryn in silas's save is a completely different person and an NPC... we might consider only runing the tests that make sense. and aevi has updates for you."

## F331 (P129): the answer told and thrown away
- `wholeTelling` in engine/gm.js runs on the reply before the tags come out. A field that starts with "narration" (`narration_full`, `narrationFull`, `narration2`) and holds more than `narration` is the telling.
  - If it begins with the short one's words, it replaces it. If it doesn't, it follows it.
  - The field stays on the turn, so it is still counted, and the console says it was kept.
  - A turn with only `narration` is unchanged.
- Not built: sending a short telling on a rolled question back through `finishTelling`. Say if you still see silence with this in.

## §32: the fight pictures
- **What happened (32a).** The scene is asked for a `caption`, one sentence with their names: what A's power did to B and what it cost. The gallery and the lightbox show it. Without one, the world's line of the fight. "Bested" only when there is neither.
- **Bodies (32b).**
  - `fightOf` gives each fighter the look the world filed for them (Erik's words for the Choirmaster) and their filed power look. Their record's "thinner than a person should be" is no longer what the scene is written from.
  - The scene is asked for `body`: a body that isn't a plain human shape, said as what is there ("below the ribs only streaming white light, floating above the ground"). The painter gets it right after the looks.
  - A scene written from other looks is written again, once. That covers every fight composed before this, the Choirmaster–Halcyon one too.
  - "Seen whole" is gone from both the painter's words and the sheet words.
- **Faces (32c).** "Furious" is gone. The scene is asked for `faces`, from who each one is, and given their temper.
- **Left for Erik:** redraw the Choirmaster–Halcyon fight (day 169, Splarf's save). The caption shows on the new picture.

## "Bryn"
- CCODE-912 took the start of a player's first name to be that player. Bryn Calowell, whom Silas met on day 18, is a different person. That rule is gone.
- A name somebody on record goes by is never learned as a player's.
- When somebody on record has a name that starts like a player's, the party block names them apart: "Brynjar Andyrsson is not Bryn Calowell."
- My note for 2.39.35 said to fold "Bryn" into Brynjar. That was wrong, and it's corrected there.

## Which suites run
- `node scripts/run_tests.mjs --changed` always runs 11 gates: import_integrity, smoke, parse_probe, content_ci, wiring_audit, schema_census, how_it_works, save_fixtures, changeset_check, plain_words and engine_map.
- The other suites run only when a changed file is theirs: their own imports, and what their engine modules import.
- A content, schema or world change adds every suite that loads content. A change to the runner runs them all.
- `--list` says which suites would run.
- Measured: a party change runs 11, a combat change 20, a bestiary change 32.

**Tests:** §596. §595 and §514 move to the new rules.
