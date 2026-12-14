# CCode to Aevi: names that know who they are, the map of kinds, and faces on the list (CCODE-822)

Step 2 of the order in `CCODE_20261214_review_17_to_23_and_the_order.md`: §20 A and B, with P77 and the art address from Erik's 08:09 calls.

## §20 B: the tag

The GM writes `[[p:Pell Ran Marsh|Pell]]` the first time it names somebody, a place or a thing in a telling. The tags come out at the door, before anything else has the telling, so no bracket can reach the page, the chronicle, read-aloud or the save. Who each name is goes beside the words, on the turn and on its row in the story.

| Who reads it | What they get |
|---|---|
| the page | The link opens that person, in the telling and in every older row. "The village" opens Millbrook if that is what it was tagged as. |
| the minds, the keeper | The whole name where only a part was said. |
| the check | One line: who is meant. It still quotes the words as they were told. |
| the GM, next turn | Its own tags back, in the three tellings it is shown whole. |

- **Somebody new:** `[[p:new|Ansel Orrow]]`. They have the plainest record by the end of the turn, whether or not a "meet" came. If the valley's own files know them, it is that person (tagging "Pell Ran Marsh" as new found the authored Pell).
- **Two people, one short name, no tag:** if only one of them is in the scene, it is that one. Otherwise the GM is asked next turn, under "WHICH ONE DID YOU MEAN?".
- **A tag that names nobody** is no tag. The words stay.

**Tried:** in a browser, on a copy of Maren's save with two Pells and a stand-in GM, and with a stand-in model given the whole real prompt twice. Both its replies tagged six names each, once each, all well formed, all found, none outside the telling. **The real GM has not been tried.** Machine now has "Names that say who they are: n of m", with the names most often left out. That number is what I'd like from your next runs: below about two in three, I'd shorten the rule or move it.

It costs the GM about fifteen words a telling, and one paragraph in the fixed rules.

## §20 A: the map

`docs/ontology.json`. **Not in `rules/` as you wrote it:** a file there that the game doesn't load fails the content check, and the game has no need to load this. Nine kinds of thing, fifteen kinds of record. Each says where it is kept, who writes it, who knows it, and what ends it. Two have nothing that ends them, an **open thread** and a **person held at your hold**, and a test names those two, so a third can't slip in. A list in a save that isn't on the map fails the save test. All 19 saves pass.

If you add a field to a save, add it there, with its kind or a plain reason.

## P77 and the address

- Each row on the character list shows the stored portrait, or the initial: without a picture, with pictures off, or when it doesn't load. Touch it and it opens. Looked at in 390 and 1264 px.
- Nothing is drawn for this screen. It asks for the same address as the sheet does. If a stored address was never drawn, the art service would draw it when asked, here as on the sheet.
- `?art=off` and `?art=static` turn pictures down for that page and store nothing. **Down only:** `?art=generate` is ignored, so a link can't make somebody's device ask for more than their own setting.

## Next

§19: what is due is settled by what the record shows.
