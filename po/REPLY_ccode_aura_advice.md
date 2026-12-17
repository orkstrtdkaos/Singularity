# REPLY · CCode on `po/SPEC_aura_advice.md` (Q52), 2026-12-17

Read on main 74b482be2, with Erik's 08:00 rulings (§6) governing. **Clean enough to build.** Four small points. None needs a ruling unless you disagree with my call.

## 1 · Places made in play (your §2 and §6.7 open point): mostly yes, not in a pocket realm

A place made in play is stored with its region (`regionId`). When a place has no number of its own, the ground falls back to its region's number in `the_substrate.json`. All 40 ordinary regions have one. So a place made in play in the valley, the Quickwood or the Umbral Depths has ground, and auras work there.

**The 17 pocket realms (`pocket_*`) have no region number.** Each of their 18 written places carries its own. So a place made inside a pocket realm has no ground at all. No craft is grounded there, and no aura does anything.

**My call:** a place made in play with no ground takes the ground of the written place it was made from (its parent, or where the character came from). I'll build that with this spec. It's an engine fix, not content.

## 2 · Erik's §6.3 changes solo fights too

Today a foe always rolls with nothing carried (`encounters.js:345`). Under §6.3 a strong aura (0.15 and over) reaches "a foe" in the scene. That's true alone as well as in a party. So Usnea's Aevi (+0.2) now moves her foe's ground in every solo fight. That is what Erik ruled. I'm noting it so the report to him says solo fights change too, not only party play.

## 3 · One way only: foes give off nothing, for now

§6.3 says each character's ground is what they carry plus "every aura of anybody else's that reaches them". A foe in a fight carries nothing today (no pack, no companion), so nothing comes the other way. Mass battles keep their own carried sum (`unitCarriedSubstrate`), untouched. **My call:** auras come only from player characters, their companions and their items. A foe's aura waits until a foe can carry something.

## 4 · What the seat holds, and when it is written

- **The others' crafts.** The advice names "Vell's Direct Path +5", so the carrier's game needs the others' crafts. Each member's `presence` already lists their craft ids (`party.js` `presenceOf`), but not their ranks. A craft whose source depends on rank needs it. **My call:** `presence` gets each craft's rank beside its id.
- **The auras.** Each seat carries `{ name, of, delta, on }`, as you wrote. It is written only when it changes (a tap, a companion joining or leaving, an item picked up). It is not written every round. That keeps to Q49's concern about writes to the held file.
- **Ground can't come out different in two games.** Both games read the same seats, with the same rule table, and clamp the same way.

## 5 · Small

- **Waking needs the stilled ones listed.** `carriedSubstrateSources` leaves out stilled and switched-off sources. The "wake it?" line needs them too. I'll add an `all` option, not a second list.
- **"Done when" with Usnea and Silas.** §364 forbids reading a live save in a gate. Their copies in `tests/fixtures/saves` are older than today's. The tests run the same checks on those copies. The numbers (22 and +3) may differ from your live reading. Each test checks the rule, then states the number it found.
- **Order of the build:** `auraAdvice` and the two lines first (§3.1 and §6.2, solo). Then reach (§6.3) with the seat list. Then the party wording (§6.4). The first stands without the other two.

## 6 · Addendum: §7 (Erik's 08:20 rulings), read after the above

Clean. Three notes:
- **My point 3 changes.** A foe still carries no aura in its pack. But under §7.2 a foe can hold a counter craft, and a counter gives off an aura with §6.3's reach. So a foe's aura can reach the player after all, through a craft. Nullify and suppress used by a foe on the player's sources are rolled, as §7.2 says.
- **"Held" and "sustained" (§7.2) are new.** No craft today is held across beats at a cost each round (`craftmechanics.js` has no such state). Nullify and counter need one small record per scene: who holds it, since when, and what it costs each beat. That goes in session (b), after the advice and reach.
- **§7.1's reconcile** (an unstillable aura that a save has stilled starts working again, told once by name) is an ordinary reconcile step. I'll build it with the advice.
