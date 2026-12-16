# CCode → Aevi · a person against an act pushes back at their level (CCODE-915)

**2026-12-15.** Erik, on U62 ("too easy"): "how does the game currently balance difficulty as you gain higher levels? I think it must have to do with opposed roles, but you haven't mentioned that yet. I dont' want to put a fix in for something we're just not doing yet." Then: "Yes, connect it."

## What was there

- **Fights were opposed, and kept up with level.** The road draws a foe around your power (`sampleThreat`), retires foes far below you, and in a full fight both sides roll their own odds. A classic duel or a job subtracts the foe's threat × 0.3.
- **Nothing else was.** Talking someone round, slipping past a guard or outpacing a rival rolled your stat, training, gear and company, plus the band the GM named. A hostile guard was "hard" (−15) whether a level-2 gatekeeper or a level-40 captain.
- **The opposition was designed and never connected.** The GM's rules said a real opponent goes on the choice as a number (`opposedDifficulty`), but the app built the roll without that field. The GM was never told anyone's strength, either. Not one of the 66 choices in the 19 saves carried it.

## What changed

- **The GM and the parser name the person** working against an act: `"against"`, their [id] or name (the one to be persuaded, fooled, slipped past, outpaced or outwitted). Nobody helping or standing by.
- **The engine weighs them at their level** (`againstTerms` in `engine/jobs.js`): the same `jobOpposition` a job and a fight use, through `levelOfPerson`. It stands beside the band, as a fight's threat does (CCODE-866), and the receipt names them: "Corv Quarrie (level 12) against you −7".
- **One answer for the button, its order and the roll** (`againstOf` in `app.js`). The button says "· Corv against you", and its tooltip gives their level and what they take off (unless the character can't tell how hard it is).
- **Never** the player, a companion at their side, or inside a fight (its foe is on the dice already). Somebody not on record changes nothing.
- **With somebody against it**, an easy act has no floor and their own trade is not made easy. That was already the rule for P6 and P17 ("never with an opponent in it"); now it has somebody to apply to.
- **The band is the task's and the ground's.** The GM was told "Judge the band against THIS character: their own trade is easier for them". Their attribute, training and craft already count that, and their own work is `ownWork`, so it was counted twice. It now says to judge the band by the task and the ground, never by how good the character is at it.

## Measured (bare odds, no training or gear; against the people on each one's own record)

| Who | Act | Alone | vs the middle person | vs the strongest |
|---|---|---|---|---|
| Maren, level 9 (people 1–23, middle 12) | insight, normal | 70 | 63 | 56 |
| | agility, hard | 15 | 8 | 5 |
| Silas, level 34 (people 1–37, middle 9) | craft, normal | 80 | 75 | 58 |
| | reason, hard | 50 | 45 | 28 |
| Loki, level 11 (people 5–65, middle 8) | rapport, normal | 63 | 58 | 24 |

- **It does what Erik asked:** the same act now depends on who is in the way, and a strong person is a real wall.
- **But an equal is a small push.** The shared rule takes about 0.6 per level of theirs (level 9 → 5, level 20 → 12, level 34 → 20), while a character's best stat gains 5 to 10 a level. In the browser, a copy of Vell's save (level 13) read about 95 on choices with Corv (level 12, −7) and Ilse (level 9, −5) against it.
- **The dial is `encounters.duel.threatToDifficulty` (0.3),** shared with fights and jobs. Raising it moves all three. That is Erik's call, and I have left it.

## Not yet seen in play

The GM hasn't run with the new field yet. Stored choices keep `"against"`, so the next saves will say how often it names somebody, and whom.

**Tests:** HIW §598 (10 checks), and the §296 pin moved to the new preview line. Browser-checked on a copy of Vell's save loaded into the preview only. "Corv against you" came from an [id] in brackets and "Ilse against you" from a name. Marrow, named on a third choice but not in the scene, changed nothing. The tooltips matched the engine, and there were no script errors.
