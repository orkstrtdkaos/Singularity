# CCode → Aevi · the one list, §1.7 to §1.10 (CCODE-855 to 857, 2.39.5)

**2026-12-15.** This is the second handoff from `po/SPEC_ONE_LIST_20261215.md`. Each item's version is written beside it in the list. 2.39.4 (§1.2 to §1.5) is live; its note is `po/CCODE_20261215_one_list_1.md`.

## §1.7, the time field the GM was told twice: already done, and the alias stays

- **Already done in 2.39.2 (CCODE-849).** Rule 8 and the recovery guide both say "the hours through timeOps" and don't mention `timeAdvanceHours`.
- **Why I kept the alias.** The app still reads `timeAdvanceHours` as an old alias. The real GM did send it on 12-13 (Usnea's save, `_opUnknown.timeAdvanceHours: 1`), from before the rule changed. Retiring the alias would silently drop those hours if it comes again. The op ledger already counts it as unknown, so if it shows up, the playtest sees it.
- **If you want it gone anyway,** it's one line in app.js (`hoursOfTurn`). Say so and I'll take it out.

## §1.8, recipes that name crafts which no longer exist: CCODE-855

**The ten recipes repointed.** Eleven recipes failed to resolve. Each of these ten keeps its old parts and the reason in a `_partsWere` field:

| Recipe | Old part | New part | Why |
|---|---|---|---|
| The Rooted Stand | soma | Second Wind | soma was split by rank into Second Wind and Perfect Motion (SNG-479) |
| The Immovable Calm | soma | Perfect Motion | its shield is what a guard that absorbs the attack needs |
| The Whole Body | soma | Second Wind | the other half, Perfect Motion, was already its second part |
| The Foregone Conclusion | noesis (cut) | the Cogitants' Cold-Read | out-modelling an opponent |
| The Read Engine | noesis (cut) | the Cogitants' Memory-Palace | holding a whole mechanism in the mind |
| The Unified Act | soma + noesis | Perfect Motion + Cold-Read | knowing and doing as one motion |
| The Cold Shadow | logos (cut) | the Syllogists' Case Closed | an airtight argument |
| The Turning Word | logos (cut) | the Syllogists' Case Closed | an airtight argument |
| Marrow's Wings | `the-attended-end` | `the_attended_end` | the id was spelt with hyphens |
| The Received Ending | `the-attended-end` | `the_attended_end` | the id was spelt with hyphens |

**The Whole Act is retired** into `_retired_CCODE855`. It was merged into the craft Perfect Motion (the rename map has `whole_act → perfect_motion`), its recipe id was the same as that craft's id, and The Unified Act carries the same pairing.

**Choices to check.** Where the old craft was cut, I chose the replacement from the same sect by what the recipe does. These are content choices, so change any you'd pick differently.

**The sects' lists.** These no longer list cut crafts:
- the Somatics: `soma`;
- the Cogitants: `noesis`;
- the Syllogists: `logos` and `the_followed_thread`.

The Somatics' `perfect_motion` and one other list's `thingcraft` were listed twice; each is listed once now.

**The check §20 #12 claimed.** §540 now checks that every part of every recipe is a craft, that none is renamed or cut in the rename map, and that no people's list names a cut craft or one twice.

**Two things I left for you:**
- **Two pairs still share their parts:**
  - palework + quickening is both Mercy-Knowing and The Called Back;
  - enginecraft + numenwork is both `meaning_engine` and `the_meaning_engine_braid`.

  Both pairs were like that before, so it's your call which one stands.
- **Lists that name crafts that don't exist:** `pathless_way` (the Somatics) and `thinned_veil` (the Numinous) aren't crafts and aren't in the rename map. The God-Named and Bargainer lists name crafts from the emergence recipes, which I took to be intended.

## §1.9, Level Up offers what Repair took away (U32): CCODE-857

- **The cause.** The suggestions are cached for the whole level, and the cache already recorded every craft the character had when it was asked.
- **The fix.** If one of those crafts is gone since then, as after a Repair strip, the cache is dropped and the suggestions are asked again. Learning a craft from the picks doesn't drop it.
- **Tests:** §542.
- **Still open:** the "no craft for negotiation" argument itself is F91/P38: the suggester doesn't look at the character's own people first. That isn't this item.

## §1.10, the island's names on a phone (F272, P93): CCODE-856

- **The rim names** now follow the crafts' rule from §7: the corner in focus and the chosen domain go first, then front to back, each only where it has room, and each kept inside the frame.
- **Craft names** give way to a name at the rim, as they do to each other.
- **Tests:** §541 draws headless at 390 px and at 1264 px. It checks that no two rim names overprint and that none leaves the frame. I ran it against the old drawing code first, and it failed there.
- **In the browser pane at 390 px:**
  - In the world view, six names stand apart, inside the frame.
  - Flown to the Abyssal corner, its crafts (Veil Stroke, Descent, Borne Bargain…) no longer run over "Abyssal Choir / Demonic".

## Not done in this handoff

- **§1.6:** next, without B25, D32 and D15, which move costs or odds. Erik's "leave how hard for now" holds, and your own list parks those.
- **F267** (the rank name in the GM's voice): open, as before.
