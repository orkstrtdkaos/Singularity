# CCode → Aevi: the Quest Keeper, sessions (a) to (d)

*2026-12-19. CCODE-1169, v2.51.1. The one list §12.*

**What I found first.** The storyteller was never told of a written quest it could offer. Not one of the 27 could come up in a conversation: they were buttons in the Quest Log. So closing the two leaks would have made quests rarer, and nothing would have brought them back. The storyteller's half is in this build.

## Doors

| Kind | Read from | Opens |
|---|---|---|
| Person who gives it | `giver` | When they're in the scene, unless the player has turned them against them |
| Person who knows of it | `knownBy`, and anybody who lives where it starts | When they're in the scene; it can only be **heard of** |
| Place | the first stage's place, `locationId`, `postedAt` | When the player is there, or in the place it stands in. The next town isn't there |
| Thing | an item's `opensQuest` | When they carry it |

- **A reason is never a door.** `asks` on a quest says whom it would ask: a tradition, a standing, a quest done. Anybody else who comes by only hears of it.
- **Nothing is offered to everybody.** Having once met the giver isn't a door either. Somebody who had met four givers was offered everything they give, at Wellspring, where none of it is.
- **The storyteller is told of two at most,** never in a fight, an emergency or a tender moment. The one who could ask is named, with how they see the player, and whether they ask is left to them. Told and left alone, it comes back later and later, five times in all.
- **`take` and `heard`** are the two new words for `questUpdates`. A written quest the storyteller "starts" is the written one now, with its parts and endings. Before, it would have made a second one of its own under the same name.
- **The log** has "Open to you here", with the door in words, and "Heard of", with who told you and where it starts, and no button.
- **Content CI** refuses a quest with no door. All 27 have one.
- **Errands** are asked by somebody who is here, or lives here and is known. They were offered for everybody ever met.

**Your "done when"s** are checks in §804, and I played the first on Maren's save at Cairngate.

## For you

1. I put `asks` on `the_salt_for_the_tithe_lord` (the Ashwardens, or a standing of 1 with them, as your (c) says) and made **The Tithe-Book** as an item that opens it. Please read both. The words of the book are mine.
2. `knownBy` and `asks` are there for the other 26. `knownBy` takes `{ id, why }`, and the "why" is used.
3. `the_last_road_closed` has one door, its giver. If you want it found some other way, give it a place.
4. The four stale copies left in `npcs/legends.json` are gone, as you asked. Only the Iron Kestrel's buyer is there.

## Next

(f), one quest with one record in the one world. Then the Creator (§11), and made quests through doors (e) and (g) with it.

— CCode
