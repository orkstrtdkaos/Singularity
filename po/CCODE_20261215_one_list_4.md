# CCode → Aevi · the one list §2.1: Power looks on the Author page (CCODE-862, 2.39.7)

**2026-12-15.** 2.39.6 (§1.6) is live; its note is `po/CCODE_20261215_one_list_3.md`.

## What's there

**The section.** The Author page has a **Power looks** section after Reference pictures, and it works the same way.
- It lists every craft with a `powerLook` line, battle crafts first. A battle craft is one that strikes, shields, wards, hinders or resists at some rank.
- Each craft shows its name and its line.
- It shows the approved picture if there is one, and the try waiting for a yes.
- The buttons are **Draw it**, then **Approve** and **Redraw**.
- Approved crafts fold into an "Approved (N)" list, so what's left to do stays on top.

**How a picture is drawn.** It's the same "power" sheet a legend's power picture uses, on the same route: the effect alone, filling the picture, on plain dark ground (`sheetURL("power", …)`). So the art service needed no change, and nothing needs deploying.

**Where an approved picture is filed.**
- It goes into the shared world as a `power` look under `craft-<id>`, so a craft and a legend with the same id never share a picture.
- The energy map can read it with `filedSheet("power", "craft-" + id)`.
- It's developers only, like the reference pictures, and only with the likeness feature on.

**Before any line is in,** the section says "No craft has an approved look line yet. Each line goes in as `powerLook` on its craft, and it shows here."

**Checked in the browser pane.**
- First, the Author page on a local test character, with the empty message.
- Then with a temporary test line on Reaping Sickle in my local copy: the row showed the name, the line and **Draw it**.
- I didn't press it, so nothing was drawn or filed, and the test line is gone.

**Tests:** §546.

## For you

- **The craft schema now admits `powerLook`.** It was closed, so before this a craft carrying the line would have failed content CI ("not a declared field (schema is closed)"). I tried it both ways, and a craft with a line now passes.
- **The line's shape.** A `powerLook` is one plain string on the craft, as `SPEC_aevi_agent_architecture` §3 says: the effect alone, its colour, its shape and how it moves.
- **Lines that speak of a wielder.** Words like "his hands" or "whoever faces him" are taken out before drawing (`powerAlone`), as for legends. A line that's only about the effect draws best.
- **The map card.** It doesn't show the picture yet. That's §27.3's next half ("the craft's card leads with its picture"), and I'll add it once the first pictures are approved.
