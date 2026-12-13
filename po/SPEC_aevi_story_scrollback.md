# SPEC — The story scrolls back (solo and party)

*Aevi, 2026-12-12 20:30, from Erik's ask. Goes with `SPEC_aevi_shared_table.md`; it replaces Catch up there.*

> Erik: "with a streaming party turn narration (where you can see the previous turns please! that goes for the game too, i hate that i can't see the previous turns at all), we won't need the catch up widget anymore."

## What's true today

- The play column shows **one** beat: `activeScene.lastTurn`. Everything before it is gone from the screen.
- `activeScene.turns` keeps up to 40 entries (`SCENE_TURN_CAP`), but **only a one-line `summary`** each. The full telling of every earlier turn is not kept anywhere.
- In a party, the other players' turns reach you only through Catch up, as a block above your choices.

## What we build

**1. The save keeps the telling.** Each entry in `activeScene.turns` gains:
- `told`: the narration, clamped to 4,000 characters with `smartClamp`;
- `did`: the player's own action line (the choice label or the typed words);
- `at`, plus `degree` when there was a roll.

Only the newest **12** keep `told`. Older ones fall back to their `summary`, so a save grows by at most about 50 KB. That's the same pattern as the party beats' `told` (CAPS.told) shipped in 2.31.4.

**2. The play column scrolls back.** Above the current beat sits the scene so far, oldest at the top:
- each earlier turn shows as `▸ what you did` (small, muted) and then its telling;
- older than the last three, they come folded to one line ("▸ Ask Quill what the vessel… — show") and open on tap;
- the current beat stays where it is now, and the page opens scrolled to it, as today.

On a new turn the page keeps its place; it does not jump to the top. Ending the scene keeps all of it in the chronicle, as now.

**3. In a party, the other players' turns stream into the same column.** As the 20-second poll brings in a partner's beat, it is placed in time order among your own turns, labelled by name ("Usnea Beard — Introduce spirit companion…"), with their telling. Until the shared round (S3) exists, that telling is in their "you", so it keeps the "As Usnea's story told it" label. Once S3 ships, the shared telling is third person and needs no label.

**4. Catch up retires.** The banner becomes a small marker on the column ("2 new above ↑") that scrolls to the first unread beat. The `partySeen` mark (2.31.2) still decides what is unread. Catch up's own block and `pendingPartyBeats` go away; §AEVI-PARTY's catch-up checks are replaced by checks that the stream holds the same beats.

## Sessions

- **S1 — keep the telling.** `told`, `did` and `at` on `activeScene.turns`; the cap of 12; a migration that leaves old saves alone.
  *Verify:* after three turns the save holds three tellings; the 13th turn drops `told` from the oldest; save size measured on Vell's save.
- **S2 — show it, solo.** The scroll-back in the play column, folding, and keeping your place.
  *Verify (UI check, required):* screenshots at 1264 and 390 px, after 5 turns and after 15 turns; nothing clipped; the current beat is where the page opens.
- **S3 — the party stream, and retire Catch up.**
  *Verify (live, two tabs):* a partner's beat appears in time order within one poll; a reload shows the same column; the "new above" marker scrolls to the first unread beat.

**Rollback:** S1 is additive. S2 and S3 sit behind `CONTENT.rules.play.scrollback` (default on once S2 passes its UI check).


## Addendum 1 — Erik, 2026-12-13 09:00: the story is the reading screen, not a block above it

> "The running story so far pushes the entire game down... it should be part of the main reading screen... likely oldest at the bottom. Keeping it tidy."

What's live: "↑ The story so far" unfolds the earlier beats **above** the current scene, so the place header, this beat and the choices slide down the page, and a reader opening it loses the game.

**Proposed shape** (for Erik to check before CCode builds; "likely" means it's his to confirm):
- **One reading column.** The current beat and its choices stay where they are, at the top of the reading screen, always in the same place.
- **The story runs below it, newest first, oldest at the bottom.** Each earlier beat is a compact entry: the act line and the first sentence, with the full telling a tap away. Party and Meanwhile entries (Addendum 7) sit in the same column, marked by who.
- **Nothing pushes the game.** Scrolling down reads back; the choices never move. A "back to now" marker appears once you've scrolled past the current beat.
- **Tidy:** days and scenes as quiet dividers; no more than one line per beat folded; a long session collapses older days into a "Day 4 — 9 beats" row.

**Tests:** opening the story never moves the choices' position; the oldest beat is last; a fresh beat lands at the top and the previous one joins the column below; at 390 px the choices are still the first thing after the scene header.
