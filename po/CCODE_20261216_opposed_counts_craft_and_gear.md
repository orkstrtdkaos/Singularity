# CCODE-922 — In an opposed roll, the craft each side uses and the gear they carry count

**Erik, 12-16:** *"make sure the active skills and worn gear are accounted for in the opposed rolls."*

## What was there

**Your side** already counted everything a lone roll counts:

- the craft you spend (its rank, ×5);
- your training;
- your tools (`equipmentBonus`);
- a companion's and a place's help.

**Their side** (`resistStack`, CCODE-916) counted only two things:

- their sheet;
- their best craft on that attribute, **chosen by attribute alone**. So a strike on presence helped somebody stand against being persuaded.

The gear on their fight sheet (`npcGear`, Erik's 09-11 "they should and can use weapons and items") was dropped on the way to the roll: `jobPersonFor` never passed it on. A helper doing your work rolled on their bare body, with no tools.

## What changed

**Their craft is chosen by what it is for**, as a fight chooses a foe's resistance (`senseResistOf`, CCODE-51). It comes from the fight's own lists in `skill_battle_system.json`:

| They are… | A craft that… | Functions |
|---|---|---|
| seeing through it (a lie, a hidden step) | reads | `senseStep.senseFunctions`: reveal, foresee, track |
| standing firm (being moved, made to) | guards | `functionMatchup.defensiveFunctions`: shield, ward, resist |
| meeting it on its own ground | anything on that attribute but an attack | not `persistentEffects.attackFunctions` (strike, break) |

Their best rank among those counts. None fits, none counts.

**What they carry helps them as yours helps you:** the same `equipmentBonus`, matched by the catalogue's own `bonusTags`.

- **On its own ground:** the act's own tags (a climber's rope for a climb).
- **Seeing through it:** noticing tools: investigate, read, analyze, scout, attend, focus.
- **Standing firm:** steadying tools: calm, discipline, focus, meditate, negotiate, bargain.

Armour (`ward`) is left out: a warded brigandine guards a body, not a mind.

**Gear is carried, not worn.** The game has no worn or equipped flag, so carried gear counts, as it does for you.

**A helper doing your work** now rolls with their own tools, on the button and on the roll. Their craft already counted (CCODE-896).

**The words name what they used:**

- **The button:** "Ilse Corvane Hathe, level 9, rolls against you, standing firm with their presence and Held Truth: you beat them about 94 times in 100."
- **The receipt and the storyteller:** "Veth (Stillwater) Ondra … seeing through it with their insight and Deathsense, with Warden's Ash: d100 …".

## Measured (read-only, three saves, main → now, the odds shown)

84 of 344 resisting totals moved. Most went up by 5, where somebody now has a craft that fits. Where the ceiling (CCODE-920) held, the shown odds did not move. These did:

| Character | Act | Against | Was | Now | Why |
|---|---|---|---|---|---|
| Silas L34 | deceive | Veth (37) | 17 | 14 | a reading craft and Warden's Ash |
| Silas L34 | persuade | Pell (36) | 51 | 46 | a rank-3 guarding craft (was rank 2, by attribute) |
| Silas L34 | craft | Veth (37) | 55 | 60 | their best craft on that ground was an attack; it no longer counts |
| Maren L11 | deceive | Ilse (12) | contest 73 | contest 69 | both hidden by the ceiling (66 either way) |

In play: before, Ilse against Maren's quiet ask was "no match, your own odds hold" at 95. Now she stands firm with Held Truth (resist), and it is a contest at 94.

## Not changed

- No loadout, readied or active-craft concept exists outside a fight.
- `character.conditions` are harms, and no roll reads them. That was so before this change.
- In a fight, the matchup, wielded gear, momentum and live effects stay the fight's own (`rollSide`).
