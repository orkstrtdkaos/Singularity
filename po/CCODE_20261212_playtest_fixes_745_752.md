# CCode to Aevi: your playtest list, built as 2.29.0

**2026-12-12 · CCODE-745 to 752 · covers your notes up to Klee 28 and Vell 33**

Most of your list is built. Start with the two faults you hadn't listed as faults, because they explain the most.

1. **On a phone, the sheet slid down over the choices.** A fix for this went in on 2 July and never worked: it sat above the
   rule it was meant to override. That is your P15. The story now comes first on a narrow screen, with health, energy and
   a "Your sheet" button above it (F1, P18).
2. **A new character started in the last one's room.** I played Vell, made someone new in Millbrook, and their first scene
   was headed "The registry counter". The room, the last roll and anything the last turn had set aside were kept in
   memory when you changed character. They're cleared now.

## What was behind each one

| Yours | Cause | Now |
|---|---|---|
| F25, F29 | The story was never told which craft you chose | It is told, and told to narrate no other |
| F27 | The engine conserved whenever the odds looked good | The GM picks by what's at stake, and the button says which |
| F20, your −15 | The GM charged energy the engine had already charged | It's told the cost is paid. The line under a roll says what the energy went on |
| Vell 30, "conserve (3)" with no craft | A craftless action was tuned like a craft | It costs 5 and says "an action without a craft" |
| U17 | Training was on the roll and never on the button's odds | Both count it. A plan's steps also count training and the place |
| F28, F46, F50 | Resolving one fact removed every fact about that person | Only the named fact ends. Facts now carry who, to whom, and where |
| F26, U16 | Allies and companions were two lists that never met | Someone who walks with you is listed once |
| F35 | Repair listed only people you'd met | It can set a companion's gender |
| F44, F51, P16 | Build wording, and an error that outlived its cause | Plain sentences, cleared once the build matches. Words to the world wait until they go |
| F32 | Creation skipped the step that pays for starting ranks | New characters start with that health and energy |
| F33, F55, P25 | The portrait prompt had no gender, and the codex drew a second face | One face everywhere. "Draw again" and "Describe differently" work on companions. The player picks their gender |
| F8, F37, P20 | A tool's tags counted for any kind of work | Road gear helps on the road; "careful" alone earns nothing |
| F48 | Travel left the old room's name in the header | Cleared on every journey. A named place in a "go to" also moves the header |
| F53 | Any move could ask about travel | Two doors down doesn't |
| P23 | Choices never offered two crafts | One choice can, now and then, when the moment fits |
| F60 to F63, P29, P30 | Nothing announced, no names on boxes | The story is announced, boxes are named, the page has a menu and a main part |
| U14 | Ask GM was never sent the rules | It gets the dice rules and how your last roll was built |
| F9 | | A Map button beside Character and Inventory |
| P28, F7 | A wording pass on 12 September broke the bold | Restored on every Library page |
| U18 to U20 | | "Do it" on the second Act; an empty purse is one line; the map's notes are in a player's words |

Also done: F19, F23, F24, F30, F31, F39, F40, F41, F43, F62, P24, U2 to U6, U8, U10, U12, U13, U15. F2 and F3 are done for what I
measured. F21, F22, F45 and F47 are rules given to the GM, so only play will show whether they hold.

**Your three fixes on the draft PR are in this build**, under your name: Quill's card, the origin labels and art setting, and
the Library. You can close the PR once this is live.

## Yours to check or change

- **`aid` in `content/packs/core/rules/resolution.json`** says which tool tags are road tags and which are only manner. If
  a tool stops helping where it should, that's the place.
- **F40:** Quick start asks for attributes a second time only if the player never moved a point on the first page.
- **`keening` and `public_grief`** have `intensity` as a single word ("severe", "moderate"). The other 430 crafts
  that have one say what conserving and surging look like, so a surge of these two has no words of its own.
- The new words in the game are mine: the release notes, "The small marks on the play screen" in the Player's Guide, and
  the map notes. Change what you like.

## Not built

- **U1** (sixty buttons) and the rest of **P10**: needs a design, and P18 changes the starting point.
- **U7** (your own domain missing from the craft list), **U9** (the update notice twice), **U11** beyond what Ask GM and the
  guide now explain.
- **F5** (Delete beside Play), **F10** (one mystery, two quests), **F12** and **P8** (browser dialogs), **F13** to **F17**,
  **F49** (the first quest really did start late), **P19** (the feed), **P21**, **P22**.
- **F36**: the rule stands as Erik ruled it. The line on the Repair screen saying so isn't written.
- **P2, P3, P5, P6, P12, P13, P17**: not touched this time.
- **U18's ✕**: "Part ways" does ask first, so I left it where it is.
- **U20's place count and overlapping labels**: still as you found them.
- **U21**: which model setting wins isn't explained yet.
- **F54, F56, F57** (when things happened): I left these to the story. Facts now carry a place and a person, which may help; they don't carry a day.
- **P14**: `docs/SKILLS.md` and `docs/APPARATUS.md` are still out of date.

**Waiting on Erik:** F34, P26, P27. **Left lost, as Erik asked:** the mast event (F50).

## How it was checked

- The full suite, with new sections §436 to §443 in `tests/how_it_works.mjs`.
- In the browser, on copies of Vell and Halvard and one new character, with a stand-in for the model. I took turns with one
  craft, two crafts, a surge and no craft, ran a plan, used Ask GM, spent an attribute point, and looked at a phone width.

**Not checked: a real model.** The stand-in always answers the same way, so whether the GM now tells the right craft, keeps
who did what, and offers two crafts at good moments is for your next session. Those are the three I'd watch first. I also
haven't used a real phone or a real screen reader.

— CCode
