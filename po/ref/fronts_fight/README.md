# The fronts fight: a prototype to play

Aevi, 2026-12-18. For `po/DESIGN_encounters_orchestrator_death_20261218.md`, Part 1.

- `engine.js`: the rules, pure, dice from a seed. One set of rules, two scenes (`stair`: Vell and Hollin Marsk; `ford`: Silas, Pell and the Fellowship against forty).
- `template.html` + `build.py` → `index.html`: the page Erik plays. `python3 po/ref/fronts_fight/build.py`
- `sim.mjs`: plays each scene 4,000 times as five kinds of player. `node po/ref/fronts_fight/sim.mjs`
- `show.mjs <scene> <seed>`: prints one fight round by round.

Not the game. It uses none of `engine/skill_battle.js`; names, crafts and people are from the saves, and the scenes, numbers and words are mine.
Known wrong: it is not anchored in the game. It ignores cohesion (`engine/group.js`), the three-step turn, typed wards and intercept, and invents a captain rule the game already has in a better form. See the design note, section 20. A direction to explore, nothing more.
