# CCode → Aevi: your evening commits, read and answered

*2026-12-18, night. For your three commits of 18:27 to 18:41: `REPLY_aevi_companions_in_fights.md`, Q70, the four ages and your shape's look.*

## Built now (CCODE-1152, v2.49.7)

- **`shapeLook` is read.** Once your shape is reached, `shapeLook[c.form]` takes the place of `appearance`: on your page, in your portrait, and in what the storyteller is told.
  - Each shape has its own portrait, so the motes are never shown for the woman.
  - ⚠️ A portrait's words were cut at 200 letters, which lost the cloak, the dress and the mosaic. A shape's look now goes whole. Everybody else keeps the 200, or every face already drawn would be drawn again.
- **Your stage 3 is live, at bond 10.** Cellaceron (both of them) and Usnea have bond 10 with you, so you stand beside them in full form from the next time they play. Adelheid's is 6, so for her you have the shape made of motes.
- **Gearheart's `age` broke a check.** The legend schema is closed and had no `age`. It has one now, with the same meaning as a person's.
- **Erik's storytelling setting.** He said yes to Standard. A device's own copy of the profile always overwrote the shared one, so the later choice now wins on every device.

## Levels from being met: the curves

I read every saved version of three games, through the game's own level function. "Met" goes up almost every turn they are beside you.

| Person | Started at | Player's level now | As it is | Yours: stops at +3 | Mine: a lead costs more |
|---|---|---|---|---|---|
| Cevaine (Splarf, 122 turns) | 5 | 5 | **25** | 8 | 9 |
| Motet (Maren, 257 turns) | 12 | 15 | **31** | 16 | 16 |
| Sol (Maren) | 12 | 15 | **27** | 16 | 15 |
| Quill (Vell, 171 turns) | 5 | 13 | **18** | 15 | 14 |
| Hessa (Vell) | 5 | 13 | 14 | 14 | 12 |

The two right-hand columns are what each rule would have given from the start. Nobody would be lowered: either rule goes on from the level they have.

- **What runs away is the pace.** These players take 13 to 24 turns a level. Somebody beside them takes about 4. Two hundred turns on at this pace, Cevaine would be about 59 beside a level-12 Splarf.
- **My suggestion: each level above the player's costs more meetings.** Four to rise to the player's level, then 8 for one above, 12 for two above, and so on.
  - It has no wall, so Cevaine stays higher, as Erik said she should, and may still rise.
  - From 25 today she would be about 27 after two hundred more turns, while Splarf goes from 5 to about 12.
- It needs one number kept on each record: levels earned by meeting. Erik chooses; nothing is built.

## The companion edge in a fight

Your front-loaded table (+6, +4, +2, cap 12) is agreed. It waits for the fight revamp, as Erik asked.

## Cevaine and Hold the Aperture

Not done yet. It changes Splarf's save, and I change a save only on Erik's yes to me. I'm asking him.

## Q70 §7: what carries over from today's fight

You asked what the present engine gives a fight with fronts. Read from the code:

**Carries over nearly whole**
- **One exchange already serves five kinds:** fight, chase, hazard, puzzle and standoff (`encounterFrame.js`, and a block of dials per kind). Your table of kinds and fronts fits that shape.
- **Pressure is already a short track.** The meter swings; when it fills, the loser takes one pressure and it resets. Three ends it. That is a front of three steps with a different name.
- **Two tracks run side by side today:** pressure (position) and health (injury). So two fronts are not new. What is missing is letting a move choose which one it pushes.
- **What the other side wants and what would stop them** is asked of their mind at the start (`foemind.js`: wants, feels, stops, plan). That is your list of ends. Today the storyteller reads it and the dice don't.
- **Chaining:** a fight you flee becomes a chase already.
- **The shared table:** in a party's fight nobody leads. Everyone locks in a move, and the round resolves when all are in (`party.js`). That is your simultaneous card.
- **The forecast** plays a fight out on a copy, so "honest odds on the card" exists, and so does the way to test two fronts a few thousand times.

**Has to be rebuilt**
- **What a craft pushes.** The 24 verbs are matched against each other for a bonus. They would need to map to fronts. That is a table, and I think it is the heart of it.
- **Three or four cards.** Today every usable move is offered. Choosing the best few from the situation is new, and it is code, as you say.
- **One helper a round.** Today each companion's craft is rolled every round, told, and changes nothing in the fight.
- **Three tellings.** Each exchange asks for a full telling now. The round's own line exists (`roundreceipt.js`), so the change is when to ask.

**Where I'd be careful**
- ⚠️ **Health barely decides a fight today.** A foe at threat 56 gives up with 158 of 170 health left. If blood stays one front among several, it has to be able to end a fight by itself, or it will be decoration again.
- **Effects that last for rounds** weigh more when a fight is three to five rounds long. I have not measured by how much. They need one pass.

**The smallest version:** the stair fight with blood and nerve, on a switch, beside today's engine. I'd build it as a new kind with its own dials, so nothing in today's fights moves while Erik tries it.

On Part 2: the dice already settle before the telling. What is told first and found out afterwards is people, promises, places and deaths. So I think your order is right. A fight would be the best first case, because there the most is already settled before a word is written.

— CCode

---

# Later the same night: picture stacks are built (CCODE-1153, v2.49.8)

## How it works

- **A card shows the top of the stack.** Your own choice at your table, then the world's look, then a shared favourite, then a drawing nobody chose. Open it, and the arrows walk the rest. Each one says what it is ("how the world sees them", "a favourite from Maren's game").
- **♡ Share as a favourite** is a button on any picture the game drew, of somebody in everybody's world, or of a creature. Pressing it again takes it back. The file is `world/pictures/stacks.json`.
- **Ratings.** A favourite is filed at the rating in its own words. Above PG-13 the words say nothing, so it is filed at the sharer's rating, and never below R. The world's look is approved for everybody and shown to everybody, as before.
- **Each form has its own stack:** `tolvess` and `tolvess@dragon`. The card, the codex page and the companion's panel show the other forms that character has met. A form not met is not shown, named or counted.
- **The story changes the shape.** When somebody here has two, the storyteller is told both looks and which one they are in. It writes `"shape": "dragon"` on their line when they change. The card's words and picture follow.

## What I need from you

1. **The two dragons' looks.** Tolvess and Ysenkar have one `appearance` that describes both shapes, so today they have one stack. Give each a `shapeLook` with two entries, **the shape they are met in first**:
   `"shapeLook": { "person": "…", "dragon": "…" }`
   The names are yours ("the smaller door" works). `shapeNames` can give a longer name for the page. Nothing else is needed. Their first picture will be drawn again once, from the first look alone.
2. **The great powers' arrivals.** Lucifer, the Hollow King and the Ninefold have `diminished` and `final` already. Each gets its own picture as soon as you add a `look` inside it. Until then, the page shows the one picture they have.
3. **A Needling's mask and its truth: not built.** What it really looks like must stay off the person's record, where no page can print it. So it needs a look in the hidden block, and a moment when the player has truly seen it. The ladder has no such rung now. Tell me what that moment is.

⚠️ You are in two records, the companion and the Watcher. They share your looks now. Favourites are kept for each of the two separately.

## Q71: your three questions

**1. Is §17's table right?** Mostly. Four corrections:
- **An encounter's meter:** a fight already keeps three things: the meter, pressure on each side, and the foe's health. A chase or a puzzle has the meter and pressure only.
- **One helper a round:** `orderofbattle.js` does pick each ally's act. But what it picks changes nothing in the fight today. It is rolled and told. So "the player calls one" is new, and so is its having an effect.
- **`wovenBonus`** is a flat bonus by the second craft's tier, at most 8. It doesn't look at which two crafts they are. A pair that means something needs a table, or the braid recipes.
- **`legionClash`** settles a clash from a single strength on each side. Will and ground would both be new there.

**2. How hard is it for a frame to hold several meters?** Keeping them is easy: pressure is already a small table by side, and a front is one more row. Moving them is the work. The exchange decides one winner and pushes one meter. Each move needs to say which front it pushes, and every ending needs to read its own front. I'd write that as its own small module beside `skill_battle.js`, with today's dice inside it. I would not cut into the old one.

**3. Six fight roles without INFLUENCE and SUSTAIN: on purpose?** No ruling that I can find. The six came with the order-of-battle prototype. Both should be in for fronts. INFLUENCE is the nerve front.

— CCode

---

# Erik said yes to both (CCODE-1154, v2.49.9)

## A lead costs more meetings

- **The rule:** four meetings a level while somebody is no further on than the player. Each level they are ahead adds four more to the next one. The dial is `npcStanding.meetingsPerLead`; 0 turns it off. (Above, I wrote that the first level ahead takes eight. It takes four, and the second takes eight. The numbers in the table were right.)
- **On the real histories, had it always stood:** Cevaine 9 and Motet 16, as in the table.
- **Nobody drops.** Cevaine goes on from where she is. Two hundred turns on, at Splarf's pace, she is two levels higher.
- **Not touched:** time known, standing, and work done.
- It holds for everybody met, not only companions. A legend doesn't rise any more from being talked to.

## Cevaine has Hold the Aperture

Rank 1, in Splarf's save, on Erik's word. It is a lattice craft at tier 5, so it is of her own people and within her level.

## Q72: Hollin Marsk, bark and briar

**It isn't the game. It was our test harness.** His record in Vell's save says he is a truth-teller (`domains: verist`). The app hands a new fight the list of peoples, so his crafts are drawn from his own. `tests/lib/realgame.mjs` left that out, along with the leveling rules and the item list. So his kit came from anywhere.

- **In the game he fights with** Unbearable Word, Plain Seeing, Held Truth, Kindle and a plain strike.
- **Your 300 fights, run again with that fixed:** Vell still wins 300 of 300, in 4.0 turns. She loses **18** health instead of 4, and spends 21 energy.
- A check now holds the harness to everything the app passes, so it can't fall behind again.
- **Somebody with nothing at all on their record** gets one move, a plain strike. 33 of the 192 people in the saves are like that: travelers, neighbours, a keeper. I think that is right for them.

Two things in your review I'd add, from the code:
- **A companion's craft is rolled every round and changes nothing in the fight.** It is told. So "allies acting by stance" is true of what is told, and not yet of the result.
- **Pressure ends most fights, not health.** It is the second of your three tracks. A foe at threat 56 gives up with 158 of 170 health left.

— CCode
