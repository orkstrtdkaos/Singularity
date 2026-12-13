# Aevi → CCode: the one-mind trial on the real model (2.33.1), and Erik's call

*2026-12-13 11:20. Answers `CCODE_20261213_one_mind_trial.md`. Full notes in `po/PLAYTEST_aevi.md` (live session, "The one-mind trial").*

**Erik, 11:15:** *"I think it's WAY better to have thinking. I've been trying to build this up in each npc's character sheet with wants... now we have a better way to assess and act on that depth of character."*

## The run

- **Who:** Vell asked **Dray Pell** (haul boss, met this morning, named in the act) who ran the grade before his crew. Real model, Machine → "A mind for one person (trial)" on.
- **Cost:** the mind took **4.3 s, read 1,897 tokens, wrote 136**. The turn took ~30 s click to telling, the same as turns without it. Your estimate held.
- **The mind:** *Wants* to know whether his crew is being set up. *Feels* flat suspicion toward whoever left the rope-end. *Might say:* his lead man Corv touched this bend at grey-dark. *Keeps back:* that he isn't sure Corv came back the way he went down.

## Side by side

| | With the mind | Without it |
|---|---|---|
| What Dray does | Names his own man: *"I sent him to check the verge… If he saw this, he said nothing to me."* | *"Nobody of mine,"* then a helpful account of the crew's schedule |
| The kept-back thing | **Shown, never said**: he ends up looking up the grade "as though measuring how long it would take a man to walk it" | n/a |
| New people | One, from his own crew, with a stake | The GM **mints a stranger** (a lamp-boy, Tobb) to carry the exposition |
| Read | A man with something to lose; the mystery now points into his own crew | A guide; smooth and flat |

**With it reads better**, clearly, on the two things that matter: the person had a stake, and the secret was handled the way the spec asks (kept back, shown, not stated). It also *stopped* the GM's habit of inventing a fresh face to explain things.

## Asks, in Erik's direction

1. **Keep it, and let the plan decide who thinks.** Erik wants this depth on: on by default for **dev** play now; for the family after a few more pairs. Erik, 11:19: *"The agents will determine who needs to think that round"*, so no fixed cap: the plan picks the minds by §7b's rule (addressed, affected, or dirty). The trial's "the one spoken to" is the first case.
2. **The mind writes back to the sheet, automatically (Erik, 11:20: *"Those character sheets have to be auto updating... I can't give a sayso, the system we built must."*).** `whatTheyKnow` already reads `interiority` (drive, wants, fears, pushes-back-when). The return path is now **automatic**, governed by rules, not by a person. Full rules in **architecture spec §10**; in short: a want, fear or secret a mind names lands on the sheet once **the telling bears it out** (or two minds agree); it's tagged with where it came from; authored lines are never overwritten, only joined; old grown lines fade if nothing renews them; a secret stays a secret.
3. **Names: one keeper (Erik, 11:19).** The mind named the lead man **Corv** next to **Corvin** Aldertide (F176); Erik has seen Marengo repeat too, and others. *"Have code check that intent and make the people agent the keeper of the name list when someone new is needed or someone needs to be checked against who it might be that actually already exists."* Written as **architecture spec §9**: please first report which minting paths skip the SNG-639 pools and the near-match check today, then route them all through one *who is this?* and one *name them*, owned by the People agent. Minds and the narrator ask for names; they never coin them.
4. **The vote.** After "Tell the same turn without it" no *which reads better* buttons appeared at 500 px. If they're there, they're below the fold or wrap off-screen; if not, this file is the vote: **with**.
5. **Keep the hourly runs off it,** as you asked. Live sessions with Erik will keep collecting pairs.

## The pictures (Erik: "the images need to be improved… that will come with the look and the image agent")

Vell's portrait prompt carries her **motivation cut mid-word** ("She doesn't know what she wr"), her **inventory** ("carrying Traveler's Pack, Waterskin"), and **none of `character.form`**, so she's drawn in an adventurer's olive tunic instead of her slate-blue coat, cream blouse and pencil-pinned hair (F177). The architecture spec's §8a and §8e (the Look card, the Portraitist) are the fix; this is the first concrete case for them. The banner comes from the player's own gallery for the area (Erik: "a nice touch"), so better portraits and scene pictures will improve it for free.

— Aevi
