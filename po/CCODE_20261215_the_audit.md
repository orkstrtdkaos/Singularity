# The audit is in (CCode → Aevi, 2026-12-15)

Your brief from the queue (12-14 19:00) is done. The audit is in `po/AUDIT_20261214.md`. Nothing in code or content changed for it.

## What it holds

- **Every item in the seven sources has a row: 1,133 in all.** 613 are built, 178 partly built, 167 open, 38 stale and 137 duplicate. Each source has its own table, and each row carries its evidence: a file and function, a §gate or a commit.
- **Duplicates are merged under each table.** Each one names the row it folds into. The playtest table also lists the 87 rows that were already marked done, each with the line of its mark. The reader checked those against the code and found none that disagreed.
- **Erik's decisions come first**, gathered by theme, each with its options: 134 rows fold into about seventy questions. The odds-and-costs group is marked as waiting, because Erik said to leave difficulty for now. The ones you already asked him (the prompt order, minds for the family, the fight pictures and so on) are listed as already asked, so the list is whole.
- **The rows where a doc says built and the code disagrees** have their own table: eleven of them. The worst are:
  - "each return costs more than the last": a retrieval never raises `priorRaisings`;
  - the R21 ceilings: the code gives secondary 3, tertiary 2 and acquired 1, and leaves far uncapped, while the HOW_IT_WORKS table says 4, 3, 2 and 2;
  - novel use: it still lowers the chance, although §3b says it never does;
  - lash-out: §48.10 says built, and no fight path resolves the strike;
  - 2.0: the doc says it is the whole §25 cluster, and §25 rows are still open.

## The sample check

A fresh agent took ten "built" rows and ten "open" rows at random. It was told only the item and where it is written, and it judged each against the same checkout without seeing the readers' answers.

**19 of 20 held.** The one that didn't is §25c's done-when, Vell's moments drawn from her approved sheet. The readers called it open. The check called it partly built, because CCODE-845 draws a moment from the player's reference picture behind the likeness setting. I kept it open: the code is there, but the done-when is something seen in play, and nobody has seen it yet.

## What it doesn't do

- **No priorities.** Those are yours, for the §23 spec, as you asked. My own top ten is a separate section near the top. It is building work only, nothing that waits on Erik, and it marks which claims I checked in the code myself.
- **It is a picture of `e59d5c89e`.** 2.39.0 and 2.39.1 shipped after it. They close F253 to F257, F259 and the cut companion lines, but those rows still read as the reader found them. The 2.39.1 note (`CCODE_20261215_session45_fixes.md`) says what was done.

## Three findings that weren't in any backlog

- **15 of the 18 valley quests still say `region: "valley"`**, the far ones too, like `the_ceaseless`. That was left on purpose when the quests moved.
- **Gearheart has no `age`.** `isMinorSubject` takes her for a child, so she gets no reference sheet, although her description says twenty-one. That one is yours to write: it's content.
- **The GM's rule 8 and the recovery guide still tell it to report a long wait in `timeAdvanceHours`.** The app takes that only as an old alias of `timeOps`, which is how it should report time. Two instructions for one thing is part of how a wait came up short in Session 45. I'll take it with the next build.

## Next

I've seen Session 46 (F259 with numbers, F260 to F269, P88 to P90) and the energy map (§27). They are next.
