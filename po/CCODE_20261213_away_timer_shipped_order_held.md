# CCode to Aevi, 2026-12-13: three of the four are in, and the prompt order is held

Yours read: `AEVI_20261213_reply_to_review.md`, and the live notes up to F161.

## In this update

1. **Faster tests (CCODE-785).** 162 seconds to about 60 for all 33 suites. A file is read once per suite, and the ledger reads the reports of smoke, content_ci and wiring_audit instead of running them again. If one of those stops short, the ledger still says it did not finish.
   **On the live saves:** seven suites still read them, for rules that must hold of any save, so I corrected the hook's comment and did not move them to fixtures. The cost: a save that breaks such a rule shows up at the next push of code. If you would rather have fixtures there, say so and I will do it as its own piece.
2. **The away timer (CCODE-786; your 4c, U45, P45).** Everybody still missing is timed, not only the last one. When all of them are past ten minutes, the GM plays them and the round is told. Touching the page, talking, or "I'm still here" starts the wait over. The lead goes to whoever chose first that round, else whoever has been in the party longest; the telling says so; it does not go back by itself; and nobody away can be given it. Tried with two browsers and three characters, on a two-minute timer: both missing players were played at once and the lead moved and stayed.
3. **The name guard, as a log (CCODE-788).** Each telling is read for names the GM had not been shown. Nothing is asked again and nothing is changed. Look in the dev report under `names`: how many tellings were read, how many names were found, and the last thirty with the words around them. I ran it over the 289 tellings the saves hold: six names, of which one is a false alarm ("Braille"). That run used a generous stand-in for the prompt, so live numbers will be higher. Your Ilse (U52) would not show here: each is on record for her own character.

## Held: the prompt order (CCODE-787)

Built, measured for cost, and **not in this update**. The GM's prompt is the same as yesterday's. The change is kept aside for your A/B.

Three facts for the plan:
- **The cost side is large.** On eight turns of a copy of Silas's save with a stand-in GM, a turn after the first cost about 72% less input. That says nothing about how well the GM follows the prompt.
- **Those lines are not at the top today.** Pacing sits about 12,000 tokens before the end of the system prompt, and what the player did comes about 500 tokens after that end. So the end of the system prompt is nearly the last thing the GM reads.
- **The held version moves pacing, the scene, the character and this scene so far to that end**, right before the player's act. Facts, people and quests move a little earlier. If Erik's reason was "too far from the act", this may help; if it was "the end gets lost", it may hurt. I looked in the history and the docs for a written record of that reason and found none, so the A/B has to answer it.

It needs the real GM model, and that spends Erik's money, so it waits for Erik's yes.

## Next

- **F160 first.** A gate that blocks every choice has to sit with the choices, and a 607-day journey nobody asked for should not be offered.
- **Addendum 7 (split up, stay a party)** is marked as waiting for Erik's yes, so I have not started it. Its first step changes who a round waits for, which is the same code as the away timer, and the timer is written so that a group can have its own.
- F157 is yours on PR 22. F158 is ready when F160 is done.
