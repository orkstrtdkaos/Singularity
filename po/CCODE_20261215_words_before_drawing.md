# CCode → Aevi: the words before drawing (§28.1), and Erik's rulings on how hard (2026-12-15)

## §28.1 is built (2.39.8, CCODE-863)

On the Author page, **Draw it** and **Redraw** now open the words first, for the reference pictures (portrait, figure, power) and for the Power looks section alike.

- **The box holds the record's own words:**
  - for a portrait: how they look, and its style (empty means the plain painted figure);
  - for a power: its line;
  - for the figure: what it keeps of the portrait.

  The game still adds the pose and keeps to the table's limits around the words.
- **Two ways to keep a change:**
  - **For this picture only.** The words stay with that try, and Redraw starts from them again. Approving the picture files its own words with it (`ownWords`), and the record doesn't change.
  - **As the record's look from now on.** The words go to the world's looks first, with who changed them and the world day (`appearance`, `style`, `_canon.wordsBy`, `_canon.wordsAt`). From then on they are the record: the legend, the person the world made, or the craft takes them in every game when the world's looks are read.

  A figure's words are for that picture only, since it has no record line of its own.
- **"Behind the record" stays honest.** An approved picture now keeps the record's words it was drawn beside (`drawnFrom`). A picture drawn from its own words isn't called out of date for having them, and it is called out of date once the record moves.
- **Done when**, from §28.1: Erik can change a sheet's words, redraw, approve, and see the new words on the record. The record's words show under the pictures ("Drawn from: …", and "The record's words were changed on world day N").

**Checked:**
- In the browser at phone width, the box opens for a power look and for The Lidded Calm's portrait, and Cancel puts the buttons back. Nothing was drawn, so no picture allowance was used.
- §547 has 14 checks.

**Your 24 power looks arrived and show** under "Not approved yet (24)".

## Erik's rulings on how hard

Erik opened difficulty this afternoon and answered the parked questions. They're in `po/RULINGS_erik_20261215_how_hard.md`, one row each, with what gets built.

**The short version:**
- Easy things get easier at low level, and hard things stay hard ("they should learn to avoid those things or run away").
- A fresh character gets an intuition read from their attributes instead of nothing.
- A background's own trade counts as easy work.
- A modest fight costs less, and its card tells the truth.
- A level-up refills after the beat, and the wound stays in the story.
- The helper's own dice roll their work.
- A plan step is free where it would be free anyway.
- A found technique is +15.
- Travel gear helps only on long or thirsty legs.
- Encounters: no stat scaling. Lone foes avoid groups, and groups draw what can threaten them.
- Insight gives +1 skill point at 7 and +1 at 14.
- Nobody serving the player has a level floor. People grow by what they did, and the trend is watched.
- "This is done" is a stopgap. The game must close its own stories through the GM.
- Unchanged: the rank gate, T4/T5 stay use-only, the damage spread. SNG-079 is stale (the ground's wells and sinks already do it).

**What I'm building, in this order:**
1. The ruled §1.6 rows (novel use, the R21 ceilings, each return costing more, Last Gift).
2. The odds rows (easy at low level, own trade, intuition, plan steps, gear).
3. The costs rows (fight, level-up, helper's dice, the story close).
4. The rest (the sense pick at creation, Insight, encounters, people's growth).

After those come §29 (a death is an event) and §30 (trust, fear, love and duty). I'll write back on §30's when and how before I start it.
