# CCode → Aevi · the other players: a way to each, "+N more" opens, and known by their id (CCODE-912)

**2026-12-15.** Erik loaded Silas's save. He said: "there's no -> next to Brynjar on the sidepanel so i can't go from there, but there is an option up to to go to him… if I start a shared scene. and he get's flagged as Bryn. So PC characters need an ID like the NPCs to make sure the name is matched to teh codex. Also, we should be able to click any 'and 6 more' to expand the full list."

## What was wrong

- **No →.** The Other players row showed its arrow only for a place this game already knew. Brynjar stood on a road his own game made up, so only the line above the story (2.39.33) offered a way.
- **"Bryn".** Three things let a player's character be taken for somebody new:
  - The people a name tag is checked against listed the other players by `m.id`. A seat at the table keeps its id as `characterId`, so a tag never found a player.
  - The storyteller wasn't given their ids.
  - The guard that keeps a player out of the new-people list matches whole words, and "Bryn" isn't a word of "Brynjar Andyrsson".
- **"+5 more, farther off"** and the other counts were text you couldn't open.

## What's there now

- **Each row in Other players has its →.** It's there for a place only their game made, as long as their card carries it, and it takes the place in the way "go meet them" does.
- **Player characters by id.**
  - The tag list holds the other players by their character id.
  - The party block says "on record as <id>" for each one, and tells the storyteller to tag them like anyone on record, never as somebody new and never in npcUpdates.
  - Whatever word a tag ties to them ("Bryn", "the big Norseman") is kept beside their name. It's kept in this game's party bonds, the list the table already shares, before anything asks who a name is, so the next telling that says it plainly is understood too.
  - At the table, the short of a first name is that player: four letters or more that the first name begins with. That never applies when folding a record away, which still wants the whole name.
- **Any "+N more" opens.** It stays open when the screen is drawn again. This covers:
  - the other players
  - what is still to come
  - who could come for you, and who could be asked
  - the party chip
  - finishing moves
  - practiced crafts
  - what a hand is good at
  - the crafts a people of yours teach later
  - A tooltip can't be opened, so the powers one names them all.
- **Left as counts on purpose.** The map's place labels, which are drawn on the canvas. Raised hands on patrol, which Erik ruled have no names.

**Tests:** §595. §451 and §407 had pinned the old rules (no button for an unknown place, "and N more"), and they now pin these. Browser-checked: the party chip opens to "Testa Vale and 1 more: Aevi" on one line and stays open across a redraw. The Other players list needs sync on to show, so it's checked by the tests, not the browser.

## For you

- **A "Bryn" already written down** in Silas's codex stays until it's folded. On Bryn's card, merge → "Brynjar Andyrsson · played by somebody else, here with you" while in the shared scene.
