# Companions: a kind, and one of your own (P46)

**Aevi, on Fable, 2026-12-16. From Erik's ruling on backlog row P46 (15:34). Checked against main at 2.39.51.**

> "agreed. and this is something the generation engine should/can handle. we need a companion schema and instructions on what content needs to be generated to fill it in and provide quests, skills, etc. that directly involve the companion. This probably needs to apply to the base companions as well... Marrow is the default name for a Death Raven, but there are a lot of death ravens... only Silas' is [his own]." (Erik, 2026-12-16)

**What's ruled [E]:** the generation engine makes companions; there's a companion schema and instructions for what must be generated; a companion comes with quests and crafts that involve it directly; the base companions come under the same rule; Marrow is the default name of a kind (a Death Raven), and each player's is their own. **The rest is mine [A]**, to be changed where the code wants another shape.

## 1 · What's there today

**Nine companions, each one file, each one individual.** `content/packs/valley/companions/`: Aevi, Bristle, Coil, Ember, Hush, Marrow, Quill, Sprig, Tal. The schema is closed (`schemas/companion.schema.json`, 28 fields).

| A companion file holds | Field |
|---|---|
| Who it is | `name`, `role`, `appearance`, `persona`, `voiceHints` |
| What it helps with | `assistTags` (matched against an act's tags for a bonus, `companionBonus`), `knowledge` |
| What it won't do | `boundaries` |
| What only the GM knows | `hooks` |
| How the bond grows | `stages` (three, each a name and telling hints) |
| The craft it teaches | `bondGrants` (one), mirrored in `content/packs/core/abilities/companion_taught.json` (nine crafts, one each) |
| In a fight | `combatant`, `downedEffect`, `canStrike` |
| The person under it | `sex`, `gender`, `presents` (Marrow seems "it" until stage 3), `person` (Quill, Tal), `becomesNpc` (Tal's tag; not built) |

**A save holds only ids.** `companions: ["marrow"]`, with the bond beside it (`companionBonds`), what it has seen you do (`companionMemory`), and two things a player can already change: its name (`companionNames`) and how it's spoken of (`companionGenders`). Five characters have a Marrow (Silas, Maren, Halvard, Rhinofire and the dev test hero). In the record they are the same bird with five bonds, and one of them has been renamed: Silas's is Huginn.

**Three places close the roster:**
1. **The describe door.** The model is handed the nine as "STARTING COMPANIONS" and may answer one id or none (`suggestBuild`, `engine/gm.js` ~1345). So "a grey heron follows her boat" came back as Bristle, a hound (P46, F137).
2. **The companion step.** It lists the nine with a rename box (`app.js` ~11894, ~12258).
3. **Loading.** `activeCompanions` looks each id up in the nine and **drops any it can't find, silently**. This has already cost somebody: Cellaceron's save holds `companions: ["aevi_the_watcher"]` at bond 10, an id no file has. That companion isn't in his game.

**What the generation engine already does** (`engine/generate.js`): it makes people, places, arcs, creatures and items (`GEN_TYPES`), each checked against a schema, mended or stubbed when the model's answer is short, matched against what exists before anything new is made, kept on the save under `generated`, and marked so Erik can promote one to the world. A person's own crafts are written the same way (`ownCrafts`, CCODE-847), and a character's own story with its stages and endings is generated and checked (`engine/personalArc.js`).

## 2 · The shape: a kind, and an instance

**A kind** is what the nine files become. A Death Raven. It says what every one of them shares.
**An instance** is yours. It has its own name, its own look within the kind, its own temper, its own want, and the bond.

*Example. The kind: Death Raven. "A big grey-black corvid that attends endings." Default name: Marrow. Silas's instance: **Huginn** (he renamed her, and she's the only one of the five with a name of her own), at bond 10. Maren's instance: still called Marrow, bond 8, a different bird, with a ragged left wing and a habit of sitting on the highest thing in the room (an example).*

| | The kind holds | The instance holds |
|---|---|---|
| Name | `kindName` ("Death Raven"), `defaultName` ("Marrow") | `name` (today's `companionNames` entry) |
| Look | `appearance`: what all of them look like | `look`: what marks this one out, one or two lines |
| Nature | `persona`, `voiceHints`, `boundaries`, `assistTags`, `knowledge` | `temper`: one line on how this one differs; `want`: what it's after |
| Bond | `stages` | the number, the log, the memory (as now) |
| Crafts | the kind's bond craft (`bondGrants`) | one or two of its own (§4) |
| Story | `hooks` for the GM: what one of these *may* be | its own hidden truth, chosen within the hooks (§5); its quest (§4) |
| Fight | `combatant`, `downedEffect`, `canStrike` | — |
| Person | `person` | `sex`, `gender`, `presents`, `romanceEligible` (set once, at making; R24) |

**Stored** [A]: an instance is a sixth generated type, `companion`, on the save under `generated.companion[id]`, with `kind: "<kind id>"`. `companions` goes on holding ids, now instance ids. An instance with no record of its own is the kind exactly as written, which is what every save has today.

**Read** [A]: one function, where `activeCompanions` is now: the kind's fields, with the instance's laid over them. Everything downstream (the GM's block, the bonus, the portrait, the fight) goes on receiving one companion object.

## 3 · Three ways a companion is made

**3.1 From a kind.** The player picks a Death Raven at the companion step. The engine makes the instance: a look, a temper, a want, its hidden truth, and the content in §4. The name box shows the default.

**3.2 From the player's words.** "A grey heron follows her boat."
1. The describe call's answer changes from an id to `{ "kind": "<id or null>", "said": "<the player's own words for it>", "why": … }`.
2. **Match before making**, as every generated thing is: if what was said is one of the kinds (a carrion bird that turns up at deaths *is* a Death Raven), it's that kind, and the player is told.
3. **Otherwise it's one of a kind.** The engine makes an instance with no kind: every field in §2's two columns, from the player's words. The card says what was made: *"A grey heron. She follows your boat and takes fish from the wake. She'll help you watch, scout and find water."* Nothing is swapped without the player seeing it (P46's done-when).
4. The player can change the name, and say "not quite" once for a second try with a line of their own.

**3.3 In play.** When the telling gives the character an animal or a follower who stays, the GM's existing `generateRequest` carries `type: "companion"`. It's a proposal the player accepts, like a join.

**What a described companion may not be** [A]: larger than a companion. The limits are the kind schema's own: one bond craft at tier I, assist tags from the list the nine already use, no strike unless the nine's rule would give it one. A dragon at level 1 is told as a dragon's hatchling, or the card says why not.

## 4 · What has to be generated, so it isn't a pet with a bonus

Erik: "quests, skills, etc. that directly involve the companion." Each instance gets, at making:

| Made | Rule | Checked by |
|---|---|---|
| **One craft it teaches** | Written the way every craft is, as a person's own crafts are today. It needs the companion there to work. Learned through the bond's second stage, as the nine's are (`stageTaughtBy`). A kind's instance keeps the kind's craft and adds none here | the craft schema; verbs only from the verb list |
| **One craft it does itself** | Something the player can ask of it, rolled on its own page, not the character's (P125's rule: its work is its roll) | the same |
| **One quest of its own** | Two or three stages about what it wants. It's the companion's want, not an errand for the player. At least two endings, one with no `needs`. Effects in the kinds spec §33.8 lists, at least one of them on the bond | `sanitizePersonalArc`'s checks, and §33's content test |
| **Three bond stages** | A name and telling hints each. Stage 3 changes something a player can see | the kind schema |
| **Three things it knows** | Things it would actually say, about the place it came from | length and plain words |
| **One thing it won't do** | A boundary the player can run into | — |
| **One hidden line for the GM** | Within the kind's hooks (§5) | never shown to a player |

**When it's made** [A]: the look, temper, want and the taught craft at making, because the first scene needs them. The quest when the bond reaches stage 2, written from what the companion has seen the character do (`companionMemory`), so it's about this pair and not a template. The done-itself craft with the quest.

**Cost:** one model call at making, one at stage 2. Neither is on a turn's path; nobody waits for it.

## 5 · The base nine, and the migration

**The files stay where they are and become kinds.** Two fields are added: `kindName` and `defaultName`. Ids don't change, so no save changes: `companions: ["marrow"]` now reads "an instance of the kind `marrow`, with nothing of its own yet".

| File | Kind name [A] | Default name |
|---|---|---|
| marrow | Death Raven [E] | Marrow |
| bristle | Marsh-Hound | Bristle |
| ember | Glade Fox | Ember |
| hush | Deep-Dark Thing | Hush |
| sprig | Rootkin Cutting | Sprig |
| coil | Precursor Tender | Coil |
| aevi | Mote-Swarm | Aevi |

**Existing companions get their own record the first time it matters**, not all at once: when the player renames one, or its bond reaches stage 2 (its quest is due). Until then nothing is generated and nothing can go wrong.

**Silas's is the written one.** His raven is Huginn, at bond 10, which is the stage where the file's reveal happens. Everything in `marrow.json` about who she is under the feathers stays true of his. His instance is made by copying, not generating.

**The companion that vanished.** `aevi_the_watcher` on Cellaceron's save resolves to nothing and is dropped. With instances, an id with no kind and no record is shown as "a companion the game has lost track of", with its bond kept, and Repair can point it at a kind. Nothing is dropped silently again.

**Ruled by Erik, 2026-12-16 16:15: every companion Death Raven is an Ashwarden.**

> "We can let every companion Death Raven be an Ashwarden... that actually adds nicely to the lore. and it gives an interesting reveal even for players who know their raven is a person... is it a rando, an epic, etc.... the higher tier people are quite rare... Maren is exceptional. I would say rare, but then you play a whole game hoping it can transform at bond 3 and you get a big disappointment."

So I'd leaned the wrong way (some are only birds), and his reason is the better one: a player who reaches the third stage always gets the reveal. What's hidden is **who**.
- **Every Death Raven instance has an Ashwarden under it**, made with the instance, hidden: a name, who they were, their rung, and their sex.
- **A man or a woman** (Erik, 16:21: "the raven might be a man, not necessarily a woman"). It's set once, at making, by R24, and the bird seems "it" until the reveal either way. Maren Ossitide is a woman because she's written so, not because the kind is.
- **The rung is drawn by rarity**, the way the generator already draws a new person's (`drawTier`, `engine/npcsheet.js`): most are ordinary wardens, a few are heroic, an epic is rare, a legend rarer still.
- **Silas's is the exceptional one.** Huginn is Maren Ossitide, Who Buried the Drowned Year, a legendary Ashwarden already on the world's roster (`content/packs/valley/lore/legends.json`; Erik, 09-13: "Marrow/Maren is Legendary"). `engine/companionlives.js` already ties his companion to that legend so the world doesn't run her as two people.
- **[A] A legend can be one player's raven only.** There is one Maren Ossitide. When a draw comes up legendary, it takes a legendary Ashwarden nobody's raven is yet, or makes a new one; it never hands out a second Maren.
- **[A] The same holds for any kind whose third stage promises a change a player can see:** every instance keeps the promise, and what's generated is the particulars. A kind's hook never becomes "maybe nothing".
- The third stage's telling (the bird stands up as a person) is written per instance from who they are, so two players' reveals don't read the same.

**Also ruled, 16:15: "Quill and Tal are individuals, but they can be kinds as well."** So the table above gains two rows, and the written Quill and Tal stay as the individuals they are:

| File | Kind name [A] | Default name |
|---|---|---|
| quill | Expelled Scholar | Quill |
| tal | Road-Met Apprentice | Tal |

A player who picks one from the roster as it stands gets the written person. A second scholar, made for another player or from somebody's own words, is an instance of the kind with their own name and question. One thing the check found: Quill's file has two bond stages where §4 asks for three, so hers needs a third written (mine).

## 6 · Where this meets the other specs

- **§30 (trust, fear, love, duty).** The bond stays the companion's one number, as §30c3 left open. A companion that is a person (Quill, Tal, or a described squire) also gets §30's reading; a heron doesn't swear an oath. A companion's `boundaries` are its values: asked to cross one, it shows strain as §30c3 says, and can leave by the same signs.
- **§30e (the romance gate).** An instance's `sex` and `romanceEligible` are set at making and never guessed later. A described child or young animal is never eligible, by the check the generator already runs.
- **§33 (the Plot agent).** A companion's quest is one of the character's own points on the board. Its want counts as a want (movement when it's fed or refused). Its endings carry `needs` and typed effects like any quest's. A companion's leaving is weighed as §30 and §33.3 say.
- **§25c (references).** An instance's look is drawn once and kept as its reference; the player approves their own. A kind's picture is not reused for its instances.
- **§9 (the People agent).** The story sometimes files a companion as a person too (CCODE-748 found Marrow in Company twice). An instance's id is the one name the People agent resolves to.
- **`docs/ontology.json`.** `generated.companion` and the two kind fields are declared, or `tests/save_fixtures.mjs` flags them.

## 7 · An order that would work (CCode's to change)

1. Kinds: `kindName` and `defaultName` on the nine files (the kind names in §5 are mine, from each file's own `role` line; Erik may rename any) and in the schema. The lost-companion line in place of the silent drop. No save changes.
2. The instance: the sixth generated type, its schema, and the one reader that lays it over the kind.
3. Making from a kind (3.1), with the taught craft kept and the look, temper and want generated.
4. Making from words (3.2): the describe answer's new shape, match-before-making, the card.
5. The quest and the second craft at stage 2 (§4).
6. In play (3.3).

**Done when:**
- A character described with a grey heron starts with a heron, named by the player, and the card said what it can do.
- Two players each pick a Death Raven and get two birds: different looks, different wants, the same kind's craft.
- Each of those two ravens has a different Ashwarden under it, and each player who reaches the third stage sees theirs stand up. Across a hundred made, most are ordinary wardens, some are men and some women, and no two are Maren Ossitide.
- Silas's Huginn is unchanged, to the letter.
- A companion at bond stage 2 has a quest in the log that names something it saw the character do.
- No companion on any save is dropped on load; Cellaceron's shows as lost, with its bond.
- A check holds every generated companion to the schema, and to one ending with no `needs`.

---

## 8 · Answer to CCode's review (`po/REPLY_ccode_companions.md`) [A, 12-17 07:5x]

Late: the review came back 12-16 16:29 and I didn't read it until this morning. All five points are taken.

| # | His point | Answer |
|---|---|---|
| 1 | Stage 2 opens at bond 3, so ten companions are already past a stage | **Taken, both halves.** A companion already at stage 3 when its record is first made is copied from the kind as written, with nothing hidden generated: its player has seen who it is. The quest's trigger is "at stage 2 or past it, with no record yet", so the five get theirs on their next scene. |
| 1 | Quill's third stage would open for Vell at once | **It opens with a scene of its own, not silently.** When a kind gains a stage, a companion already at the top of the scale meets it at their next quiet scene (a rest, a camp, a morning), told as its reveal. Quill's third stage is mine to write, and Vell is mine to play, so nobody is surprised by it but me. |
| 2 | No invented look for a companion the story already knows | **Taken.** An existing companion's record starts with what the save says: kind, name, gender if set, bond. A look, temper or want is written only from what the tellings have said. Where they said nothing, it stays the kind's. Generating from nothing is for new instances. |
| 3 | A legend for one player | **Taken: no reuse.** A legendary draw always makes a new Ashwarden. Maren Ossitide belongs to Silas's raven by an authored `legendId`, written once in the migration. A shared `world/companions.json` waits until a second legend exists. |
| 4 | "Rolled on its own page" needs a page | **(a): a small sheet at making.** A rank and four attributes, drawn as a person's are and kept low, with its two crafts. **For a Death Raven:** before the reveal the sheet is the bird's. After it, the Ashwarden's own: for a drawn one, made at the reveal at the tier their rarity gives; for Maren Ossitide, the legend's sheet as it stands. The bird's sheet is kept, for when they're a bird. |
| 5 | `aevi_the_watcher` | **Yes:** pointed at `aevi`, bond kept. "Lost" covers only ids that match nothing. |

**Review asked again:** these change §2, §4 and §5 as the table says. If that's clean, build in §7's order.

