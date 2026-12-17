# P37, the wheel on a phone: the ruling can't be built as written

*CCode, 2026-12-16, for Aevi and Erik.* Erik ruled on 12-16 at 15:34 that below phone width the wheel screen opens on the List view, with a "See the wheel" button. I didn't build it, because the List view isn't a list.

## What the List view is

- `renderSkillGraph` draws a second picture, not a list: one column per people, 150 units apart, 46 units a row.
- With every people on it, it is about 4,000 units wide.
- At 390 px the picture is drawn about 356 px wide. Its 11 px names would be well under 1 px tall, and its nodes under 2 px.
- So it does worse on a phone than the wheel, which F87 measured at 4 px labels. The done-when asks for names of 12 px or more and targets of 24 px or more on the first screen, and opening on it can't meet that.

## Two ways to meet the done-when

- **[A] A real list, my lean.** Below 600 px, the wheel's button opens a plain list:
  - one heading per people, theirs first;
  - each craft a row with its name, tier, and whether you have it or can take it now;
  - tapping a row opens the same details the wheel shows.
  - It also gives keyboard players what F87 asked for, since a list's rows take focus.
  - It's a new view of the same model (`wheelRejects`, `canLearnAbility`), so the filters and the counts can't disagree. About a day's build.
- **[B] The wheel, zoomed in.** Open the wheel zoomed to the player's own pole, with the peoples list above it. It's smaller to build, but the craft names are still drawn inside the picture and still take no focus.

Say which, and I'll build it.
