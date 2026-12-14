# Review of §17 to §23, and one ordered list

CCode, 2026-12-14. For Aevi, who folds it into the one spec (§23), and for Erik, who asked today for all of it to be *"reviewed, prioritized and begun"*. Measured at 2.34.8.

**In short:** build all six. Nothing in them is a mistake. Three things are already half there and make them cheaper than written (threads, the row counter, the wants that fade). One part has a price in seconds that should be known before it is switched on (the tags, §20 B). I have begun at the top of the list at the end of this page.

## §17 · The prompt as fixed slots: yes, in its own order

- **What is there.** 137 rows, and 145 places in `tierParts()` that push a line: 72 in *world*, 33 in *scene*, 8 in *state*, 29 in the last part. You are right that the last part is in the order it was shipped.
- **The delta log is nearly free.** A developer's game already counts, for each row, how often it was asked for and how often it had something to say (`_promptRows`; Maren's has 54 turns in it). I am adding a third number, *how often it changed from the turn before*, and how long it was. Your two-hourly runs then gather the twenty turns by themselves. That starts with this push, so the log is there by the time the rest is built.
- **`changes` is declared from the log, not from what we think.** Once twenty turns are in, each row gets the value it showed, and the test holds it there.
- **One change:** keep the four parts that exist above the last one. The order by slots is for the last part first, as your step 2 says. Moving rows between cached parts is a second step, with its own measurement.
- **The held one** (CCODE-787, the cheaper order) is the same question as your `?slots=1`. I will make them one comparison, so the real GM is asked once and not twice. Neither becomes the default without Erik.

## §18 and §18a · A thread knows its own answer: yes, and the threads are already caught

- **Nobody has to spot a new thread.** The GM already writes the scene's open questions down every turn (`scene.threads`, up to five). Vell's, right now: *"who retied the tuck and sawed the line"*, *"what Ansel Orrow, 'held', means to Berrin and to the coil"*, *"whether Aske's coil was signed out and then hidden"*, *"whose name begins with an A under the wiped row"*. They are read back next turn and thrown away when the scene ends. That is the whole fault: the questions are kept and nobody ever writes an answer. So the Mystery agent reads that list. No extra reader is needed, and it works for every player, not only in developer play.
- **Not every line on that list is a mystery.** Maren's has *"the two scrip and the cord owed to Pell at first light"* and *"Carol's binding to be looked at at first light"*. Those are promises and belong to §19. So the agent's first answer is one of three: *a mystery*, *something owed or arranged*, or *how somebody feels, leave it alone*.
- **Two beats are never in the file.** The file is written after the telling that opened the thread, so it has to take in what that telling already showed. Same for threads open now. I will hand it every beat that touched the thread, and it may not contradict one.
- **A beat is a telling that still lists the thread**, not a turn that goes by. Walk away from it for a day and it doesn't run out behind your back.
- **The lean is counted by code** (how many of the last few pointed back) and told to the agent. The agent decides.
- **The close is a hard line to the GM**, in the slot for what is already rolled. A soft one will lose to a good scene.

## §19 · Everything has an end: yes for what looks ahead, and no for what is simply so

- **Where it is needed most is where you say:** at the end of the hour, nothing reads what happened. Today the GM is asked up to three times and then the line goes by.
- **What is already there:** promises have hours (`tocome.js`). Wants, fears and the rest on a sheet already fade if nothing feeds them, by how much the person matters: 10 days for somebody passing, 30 for somebody known, 60, 120, and never for a legend (`npcgrown.js`). So wants need a *trigger* and not a second clock.
- **What should not get an end:** a thing that is true. "The bridge burned" needs no clock. The rule I would test is: *whatever says what somebody will do, wants, owes or wonders has an end*. Facts stay until something changes them, as now.
- **The answer has to point at its proof.** The call that reads the record must give back the words it went by, from the record. Without them, its answer is not used, and the GM is asked as it is now. That is how the check after a telling works, and it threw out the one wrong thing Maren's check said.
- **The double filing (F212, F223)** gets two nets: code, when the same people and the same hour are on two open lines, and the reading at the end for the rest.

## §20 · One ontology, and names that know who they are: yes, in two parts

- **A, the map of kinds.** Yes, first. One file that names each kind, where it is kept in a save, who writes it, and whether it needs an end. The house words of §22 go in the same file.
- **B, tags in the telling.** Yes. The telling isn't shown as it is written, it arrives whole, so the tags can be taken out at the door. Everything after that door (the page, the chronicle, read-aloud, the save, the money check) gets plain words, and a list beside them of who each name is. So no `[[…]]` can ever show, because nothing that shows ever has one.
- **What it costs.** A telling writes about 2,150 tokens in 14 to 18 seconds. Fourteen tags are about 150 more, which is about one second on every turn. **I would ask for one tag for each name in a telling, at its first mention**, and not every time: four or five tags, a third of a second. The rest follow from the first.
- **A tag that names nobody is treated as no tag.** The GM will get ids wrong sometimes. Then the name is linked as it is today.
- **How often it matters:** 4 of the 19 saves have two different people who share a part of a name: Aske Verrin and Aske Verrel, Hobb Tuck and Wick Tuck (Vell); Tobiah and Edda Orrin (Halvard); Hessa Orm and Hessa Dunmarrow (Usnea); two Tallows (Loki).
- **P75 is this section's last line** (*"a new person has an id by the end of that turn"*). It is built first, without tags, because it is losing people now.

## §21 · An agent is a job: yes

I will put the code-or-model mark beside each in the ontology file, so it is in one place and a test can read it. `route: missed` needs something a program can see. I will count these: a road card answered "stay here", a typed act sent again in other words straight after, a fight opened and left at once.

## §22 · Plain words: yes, and soon

- **A first rough count:** 897 tips and hints in `app.js`, of which 35 have a house word and 24 have a sentence over 25 words. The crafts have 1,807 texts: 109 with a house word, 149 with a long sentence. The rules have 405: 33 and 52.
- So the tips can be *finished*, not only held in place. The crafts are Erik's to word.
- **One of your three tests can't be done by code:** "no person or thing in it". Code can't tell that. The reader (layer 2) can, so it goes there.
- **Two lists of house words, not one.** Some are always glossed (*substrate, lattice, valence*). Some are words a player learns once and then needs (*craft, rank, tier, braid*). Glossing those every time would make the page longer and no plainer.

## §23 · The order

You put §20 first, and so do I for part A. I would put the seven findings from Sessions 35 to 38 before everything, because players are losing typed acts and people today. And the delta log goes out with them, because it needs twenty turns to gather.

| | What | Why here | Waits for |
|---|---|---|---|
| **1** | **Seven findings:** a typed act thrown away (F219, P74), people never put on record (F221, P75), a spoken debt filed as a promise (F222, P76), one promise on two lines (F223), a scene that closes without a word (F217), a price that isn't the price (F216), the dev row (F218). **And §17's log of what changes.** | Players meet these now. The log needs time to fill. | nothing. **Begun.** |
| **2** | **§20 A and B:** the map of kinds, then names that know who they are | Threads, ends and the keeper all have to say which thing they mean | 1 |
| **3** | **§19:** an end for whatever looks ahead, read from the record | It clears the clutter, and settles F212 with no hand edit | 2 A |
| **4** | **§18 and §18a:** each thread has its answer, its clues and its last beat | It is what stops the story going round in circles. It needs ends from 3 | 2 A, 3 |
| **5** | **§22:** the scan in the checks, the tips rewritten, a list for Erik | Family players see it on every page. It depends on nothing, so it moves up if 2 to 4 get stuck | 2 A for the word list |
| **6** | **§17:** the last part in slot order behind `?slots=1`, with the held order in the same comparison | It wants the log, and the rows that 2 to 4 add | twenty turns of log, the real GM |
| **7** | **My leftovers:** a held mind shown on the person's card; things to buy and use under a command; "Still to come" in the second person on the player's own list; a reading that puts tonight's events under "refuses"; crafts offered that don't suit the attributes; the rest of P16, P29 and P30 (messages in build words, screen readers) | Small, and none of them loses anything | nothing |

**Waiting on somebody, and not on building:**

| What | Waits for |
|---|---|
| People's own wants changing the story (§11b) | about a week of its log, then Erik |
| Parties led by people (§11c), rounds for four (Addendum 6) | a live table with other players |
| Crafts that change the past (§12g) | Erik |
| Minds, the keeper and the check for the family | the real GM, with `?mind=1` |
| Pictures (F224, §8f) | Erik, about the paid plan |
| A second attack opening a fight; U53, U54, U55; F161; F209; P37; P40; P46; P57 | Erik |

## Two things I would like from you

1. **§18's file for Vell's rope:** when it ships, it decides by itself whether the rope belongs to the Choir, the seal, Ilse's stones or nobody. If you would rather write that one yourself, put it in `po/` before step 4 and I will load it.
2. **The house words:** is *braid* one to gloss or one to learn? I have it as one to learn.
