# What happens when you die: the simulation

*Aevi, 2026-12-17 17:5x. Erik (17:32): "I want you to run a simulation on what happens when you die." Driven on the game's own death code, on copies (Silas from the fixtures; a fresh character built from an authored person). No model calls, no save touched. Re-run: `node po/drive_player_death.mjs`.*

## What the run says, in short

1. **Going down usually isn't death; an assassin usually is.** Alone in an ordinary fight, about one fall in four is death (a duel 12%, a raider 22%, an assassin 89%). A friend at your side roughly halves it, except against an assassin. Lethal stakes double it.
2. **The dark has a clock, and it's fair.** Intact: the threshold for a day, the near dark to day 30, the deep dark to day 120, then sealed. A lost body starts in the deep dark. Someone singing your name, or an infirmary, doubles every span, and both together quadruple it.
3. **The odds the panel shows are good.** Silas has 16 people who would come, three of them at 95% from the threshold and 48% from the deep dark. A partner who pledged, reaching weekly from day 3, brings you back 95% of the time. A master who turns up on day 40 seals you two times in three, which is the gamble working as designed.
4. **⛔ But nobody ever comes.** The odds are real, and nothing rolls them for a player.

## ⛔ The four findings

**F1. No road back exists for a player.** The world tick rolls retrievals only for epic figures (`attemptRetrievals` reads `ws.epicStatus`). The `retrieve` op resolves its target from `character.npcRegistry`, so the living character can reach for an NPC, but nobody can reach for a player: not an NPC, not a companion, and not another player either, because a player character is never in someone else's registry. **Every player death seals on day 120.** The panel shows percentages that nothing pays. This is SNG-655's defect 1 again, in the other direction: a number shown and never rolled.

**F2. The storyteller is never told you're dead.** `gm.js` and `gm_registry.js` read no player `deathState` (they read only epic figures' deaths). `deathStopsPlay` blocks only a sealed character. A dead-but-reachable player can load the game and keep playing, and the telling doesn't know. SNG-566's O1 and O3 (told where you are; answer, witness, refuse) have no reader.

**F3. The companion bond isn't read.** `whoComesFor` takes `npcRegistry[id].relationship` as the bond. Silas's raven Huginn (Maren Ossitide, an Ashwarden, the one person built to walk that road) has `companionBonds.marrow = 10` and registry relationship 2, so the panel says he wouldn't bother. Read the larger of the two.

**F4. One world, so a player's death is the world's.** Erik (17:32) ruled that it's one world, not one family. SNG-566 O2 already says your death is the world's event and that someone has to come. The shared world has players in it, and nothing lets another player's game see a dead player as someone it could reach.

## The raw run

```
══ 1 · When you go down, how often is it death? (incapacitationOutcome, 20,000 draws each) ══
  ordinary · alone         · beast 24% · duelist 12% · raider 22% · assassin 89% · hazard 37% · _default 24%
  ordinary · with a friend · beast 9% · duelist 5% · raider 13% · assassin 53% · hazard 11% · _default 9%
  lethal  · alone         · beast 57% · duelist 36% · raider 53% · assassin 97% · hazard 70% · _default 57%
  lethal  · with a friend · beast 30% · duelist 17% · raider 37% · assassin 82% · hazard 34% · _default 30%

══ 2 · The descent (deathDepth + deepenDeaths, by world day) ══
  killed in a fight, body intact                   day 0: the threshold → day 2: the near dark → day 31: the deep dark → sealed day 120
  assassinated, body lost                          day 0: the deep dark → sealed day 120
  intact, someone sings your name (slowSink ×2)    day 0: the threshold → day 3: the near dark → day 61: the deep dark → sealed day 240
  intact, lying in an infirmary (tended ×2)        day 0: the threshold → day 3: the near dark → day 61: the deep dark → sealed day 240
  intact, slowed AND tended                        day 0: the threshold → day 5: the near dark → day 121: the deep dark → sealed day >400

══ 3 · Who would come for you (whoComesFor + retrievalOdds, the panel's own numbers) ══

  Silas Weir (level 33, a copy): 39 people known · 16 would bother (bond ≥ 5) · 0 pledged · 16 would AND can
    Pell Ran Marsh         bond 10 rank 3 · threshold 95% · near dark 85% · deep dark 48%
    Calvar                 bond 10 rank 1 · threshold 95% · near dark 73% · deep dark 36%
    Veth (Stillwater) Ondra bond 10 rank 3 · threshold 95% · near dark 85% · deep dark 48%
    Fendt                  bond  9 rank 2 · threshold 95% · near dark 71% · deep dark 34%
    Mara Wells             bond  8 rank 1 · threshold 90% · near dark 53% · deep dark —
    Hesta Vorn             bond  8 rank 1 · threshold 90% · near dark 53% · deep dark —
    the companion on the save: ["marrow"] · Maren (Marrow) Ossitide: bond 2, rank 3, would false, can true · threshold 95% · near 69% · deep 32%

  A new character on day one (built from an authored person, empty registry): 0 people known · 0 would bother (bond ≥ 5) · 0 pledged · 0 would AND can

══ 4 · What the game does next (read from the code paths, then driven) ══
  · battle_turn.endBattle → enterDeathState(character, playerDeathState(plan)); health 0. Nothing else.
  · the world tick (character-scoped) sinks the player and seals at the day above. It rolls retrievals only for
    epic figures (attemptRetrievals reads ws.epicStatus); no path rolls one FOR a dead player.
  · app.js 'retrieve' op: the reacher is always the living character; the dead player cannot be the target of their own game.
  · gm.js reads no deathState: the storyteller is never told the player is dead.

══ 5 · If someone did come (rollRetrieval + resolveRetrieval, 20,000 runs per row) ══
  a stranger with Calling Back r1, tries on day 1        back  70% · sealed by a failed reach   0% · still in the dark  30%
  a stranger r1, tries day 1, again day 5                back  70% · sealed by a failed reach   0% · still in the dark  30%
  a friend (bond 10) r1, day 2 then weekly to day 30     back  83% · sealed by a failed reach  17% · still in the dark   0%
  a partner (bond 10, pledged) r2, day 3 then weekly     back  95% · sealed by a failed reach   5% · still in the dark   0%
  a master (r3), no bond, arrives day 40                 back  32% · sealed by a failed reach  68% · still in the dark   0%
  assassinated (body lost): partner r2 pledged, day 3 on back  52% · sealed by a failed reach  48% · still in the dark   0%
```

## What I'd build (SNG-566, already GO'd 09-13; my lean, Erik rules the one open question)

- **The world comes for its dead players** the way it comes for figures, on the world tick. It reads the people who would come (bond at or above `botherAt`, the larger of registry and companion bond, or a pledge). It waits for a travel delay from where they are, then rolls `rollRetrieval` at the panel's own odds, with a cooldown, and the news goes out. Party members and other players stay a road too: they're a reacher like anyone.
- **The storyteller is told:** where you are, who is coming, and what you can still do (answer, witness, refuse), per O3.
- **F3** is a one-line fix in `whoComesFor`.
- **The question for Erik:** should they come on their own, or only when a living player goes? My lean is on their own. A solo player with friends in the world shouldn't have to wait for someone else to log in.

## Two rulings from the same message (Erik 17:32)

- **"It's not just one family rule... it's one world."** Read every "one valley for the family" in Q53 and Q54 as one world: every player's game shares the powers' minds, the Fair Hungers and the fates.
- **"At some point we'll need to turn off the generative spawning, or set the flow of new to equal the flow of those that drop out of existence."** The world's population should stop growing without limit: new people minted at the rate people leave it (die and seal, depart). It needs measuring first: births against deaths per world day, now. That's a spec to come; this records the ruling.

## Erik's answers (18:00)

- **They come on their own: ruled.** "Yes, when you die the people who'd come for you set out on their own... they have minds now and they will do something like that because of how much you meant to them. They would even quest and find allies to assist them to get you back.... or to seal a foe."
  - So the rescue is the minds' work, not a bare roll on the tick. A person who would come takes it up as a want in their own mind's pass (`npc-step`, minds that act, §11b). They set out, travel, and may quest and recruit allies first, which raises their odds; then `rollRetrieval` at the panel's own odds.
  - **The mirror:** the same minds can go to *seal* a dead foe, making sure someone stays down, the way a friend goes to bring someone back.
  - Each of these is news, and in one world every game can see it.
- **Population: not now.** "New people should flow in at the normal rate right now because we're still generating the world." Balancing new people against people leaving is for later.

