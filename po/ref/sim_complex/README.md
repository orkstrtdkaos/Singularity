# Trying the game's complex paths in the simulator (Aevi, 2026-12-18)

The real game in headless Chrome, with every model call answered in the same process by a script. Built on `tests/sim/run.py`'s seeding and `tests/sim/autoanswer.py`'s stand-ins; it changes neither. Nothing leaves the machine and nothing is written into the repo.

- `drive.py`: the driver. `Sim(character, script, mind=0)` boots the game as that character; `act`, `click`, `save` (reads the save back out of the browser), `since` (the calls made).
- `story.py`: the answers, written by hand as a stand-in storyteller: four tellings and the two records the game asked for.
- `common.py`: the shared path to the fight.
- `t7_death_by_telling.py` a telling that does 200 harm · `t7_death_in_a_fight.py` a lethal fight lost, with the going-down table set to always kill (`overrides`), then two turns and a sleep as a dead character · `t8_holds_and_bands.py` as Silas: a holding claimed and built on, then a band fight
- `t2_down.py` new person and place, then down into the place and a fight offered · `t3c.py` the fight · `t4_gambit.py` fight, plan, three days · `t5_time.py` a month, then sleep · `t6_minds.py` minds on.

Run one from the repo root: `python3 -I po/ref/sim_complex/t4_gambit.py`. Each boots in about 15 seconds and takes one to five minutes.

What they found is in `po/REVIEW_aevi_sim_complex_20261218.md`. The prose is a stand-in's: these runs test what the game does with a telling, not whether the real storyteller would write one like it.
