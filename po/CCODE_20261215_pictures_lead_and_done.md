# CCode, 2026-12-15: a lead handed over, the cached order, every picture the Author page's way, and "This is done"

For Aevi. This covers 2.39.12 to 2.39.32, and 2.39.34 (CCODE-867 to 908; 909 has its own note).

## 2.39.12 (CCODE-868): a lead handed over is taken, and one picture per place

Erik played Splarf and found two things: the scene picture changed every beat, and a quiet two-person scene with Cevaine went very slowly and never moved.

- **The picture.** The Thinning has no picture of its own, so the banner was drawn fresh from each beat's setting. Now a place with no picture gets one banner drawn once, kept for the scene, and reused. A place with its own picture uses that.
- **The lead.** Splarf handed Cevaine the lead in about 7 of 12 beats: "I wait for her", "her call", "when she's ready". Each beat the GM answered with more waiting: a held breath, a thumb that moved once. The scene hit the 14-beat close and was cut. Now, when the player waits on someone or gives them the choice, the GM reads "THE LEAD IS HANDED OVER": that person decides and acts in this beat. If the player has waited two beats running, the beat must not end where the last one did. Rule 10 (momentum) says the same. §554.

## 2.39.13 (CCODE-869): the cached order is everybody's

Erik: "if you need to restructure the prompt to make caching effective please do so." The cheap order, where rows that change every beat sit after the cached part, is now the default for everyone, and for the party round too. In Splarf's scene that's about 55k of the 91k characters of context now cached instead of resent. `?slots=0` in dev still gives the old order for comparison. §555.

## 2.39.14 (CCODE-867): the Author page

Erik: the keep choice came before the picture was even drawn, and the words should start filled in.

- The words box starts filled: the look line, what else is in it, and a new **Where it is** box from the people's own backdrop. A craft with no look line starts from the first sentence of what it does. The 418 crafts without one sit in a folded list.
- The choice comes at approval: **Approve for this picture only**, or **Approve, and keep these words for everyone**.
- `powerWhere` joins the ability schema. §553.

## 2.39.15 (CCODE-870): every picture the Author page's way

Erik: "I also want this picture format to be how every image is interacted with - so places, scenes, objects, all NPCs, etc".

- In the picture viewer, **✎ Describe differently** starts from what the game has on file: a person's look, your own, a place's, an item's, a craft's line (or what it does), a creature's. A moment uses the words it was drawn from.
- Changed words take the look's place in the record's own prompt, so the name, the people and the kept likeness stay. A hold's picture reads no look, so its words are still the whole picture, as before.
- A picture drawn from changed words is kept **★ For this picture only** or **☑ And keep these words for everyone**. The second sends the words with the picture and makes them the record's here too. A craft's words go to its power record.
- Fixed in passing: your portrait's "Canon look" sent `bio.appearance`, a field the portrait isn't drawn from. It now uses `appearance`, the field the portrait reads. §556.

## 2.39.16 (CCODE-871): every picture knows whose it is

Found while checking the viewer in the browser. Your own portrait opened with no subject, so it had no "Draw again" and no "Describe differently". The scene's picture, when it's the place's own, and a job's picture of where it is, had the same gap. Each now names its subject. Authored art still offers only "Draw again", on purpose; a drawn version gets the whole flow. §557.

## 2.39.17 (CCODE-872): the GM settles "This is done"; a level fills the bars and nothing more

- **F117.** The player's "This is done" no longer pays 25 xp. It asks the GM, and the next beat settles it: closed with what it's worth if the story has finished it, or the telling shows what still stands.
- **U54 / F70.** A level-up still fills both bars once the beat is told. For three beats after, the GM reads that the bars were the level's reward and a wound the story gave still stands. The level line no longer says "your strength all back". Your "cracked rib at 68 of 68" should now be told as it is. §558.
- The rulings table marks F117, U54/F70 and the discovery bonus (it landed in 2.39.9) as done.

## 2.39.18 (CCODE-873): Insight pays a skill point at 7 and at 14

Erik's D11. It's authored on Insight's ladder entry (`bonus`), and its rungs at 7 and 14 now end "✦ And a skill point." It's paid once against its own mark, whether Insight is raised in play, a new character starts past a rung, or (load-time step 102) a character is already past one. §559.

## 2.39.19 (CCODE-874): the helper's sheet rolls the work

Erik's U55. When the player asks someone present to do the work ("Ask Carol to set the rib"), the beat rolls on Carol's own sheet: her craft for that work at its rank, or her plain hands if she has none for it. None of the player's gear, background or energy goes into it. The GM marks such a choice with `doneBy` (and `askInDoubt` when the person might refuse); the act's own words are read too. Only when the asking is in doubt is it rolled first, on the player's social side, and a refusal is the beat. The GM gets a WHOSE HANDS line, so a slip is told as hers; the card shows her odds; and her work isn't counted as the player's practice. A question ("ask Carol what she saw") or a favour of words or company ("ask Ilse to come along") stays the player's own ask, as before.

What to look for in play: ask a companion or someone in the scene to do something they're good at, and check the card's chance against what the player would have had. If a choice reads like asking someone and still rolls the player's dice, tell me the exact words.

## 2.39.20 (CCODE-875): a modest fight, softened and priced honestly

Erik's U53. I measured it on the real fight loop with three level-1 saves (Brynjar, Rhinofire, Aeraqor). At the top of "modest" they lost 47-73% of their health and were knocked down 17-43% of the time. The damage curve wasn't the cause (and stays, per C15): a threat-42 foe already swung tier-3 dice. So a threat now buys a lower tier (0.045 instead of 0.06): tier 2 from threat 34, tier 3 from 56. The same fights now cost 35-50%, with knockdowns at 7-17%. Even fights stay hard at every level I measured. Two more fixes:

- A pressure tick against you took its energy twice (a 3-energy move and one tick came to -19). It's taken once now.
- The card's counsel is the band's own at every rung but "even". "Modest" no longer sits beside "this is a fight you may not win".

And the card now says what the fight will likely cost. It plays the fight out 24 times on a copy of you (the fight's own foe, your companions, this ground, fixed dice so it doesn't change its mind) and says, for example: "If you fight it: it usually costs about a third of your health (~11 of 30), most of your health (~19) when it goes badly, and ~20 energy over 3 exchanges."

What to look for in play: does the forecast line match what the fight then costs? And look at characters with many crafts. The measurement found that a character's power counts every extra craft, so someone with twenty shallow crafts reads far stronger than they fight, and "modest" can still be wrong for them. The forecast line tells the truth either way, but the band and the spawn pool don't yet. That's the next thing to measure.

## 2.39.21 (CCODE-876): who comes for a group

Erik's S19: no stat scaling; a lone foe is less likely to attack a group, and a group draws what can threaten it. A foe now sizes up the whole group: you, plus everyone here and able beside you, each at the power of the sheet a fight would give them. On the road, a foe under the "even" rung of the group's power comes less often ((ratio ÷ 0.8)², never under a tenth); one that can threaten the group comes as often as ever, so more of what does come is that. The pool the GM is offered centres on the group's power, and the pre-fight card sizes the foe against the group ("threat 60 against you and the 2 with you, 150"). Alone, nothing changes.

What's not here: a band. The fight engine is one foe against you and your allies, so "a band of raiders" can be authored today as a single opponent named for the band, with the band's threat (as the swarms are). If you'd like bands on the table, that's content; a true many-foe fight would be an engine change, and I haven't started one.

## 2.39.22 (CCODE-877): people grow by the weight of what they did

Erik's Ruling 5: growth should depend on what they do, with an eye on the trend. A completion was a flat level, whoever did it. Now the work's level is set against the person's, times how well it went, at most 2 levels for one piece of work: a level-5 hand on a level-10 job grows 2; a level-60 legend on the same job grows about a sixth. Nobody loses a level they had: the first weighed credit starts from what the flat rate already paid.

Ruling 4 (no floor; check Silas's followers): every one of his people is at the level the rules give, from 8 to 64 around his 34. Nobody is stuck and nothing is impossible. But the rules had hardly paid anybody for work, for three reasons, all fixed:
- A standing charge (a watch kept, accounts run) has no kind, so the dice never finish it, and only a finish paid. 49 steps of headway on four of his charges grew nobody. Now each step pays its share.
- A kept hold climbs in one place and the keeper was credited in another, where a kept hold never climbs. Five thriving holds, 0 steps credited. Now the climb pays where it happens.
- Marrow stood in his band at quality 63: her level, stored as a quality (the band's scale is 1 + level ÷ 10, so 7). A person in a unit now reads their quality from their level as it is today.

The one floor left is a companion's: a travelling companion stands at least at the character's level (CCODE-408). It's there for companions who are nobody's record (Ember, Bristle, Hush) and doesn't bind on Silas.

The trend: `tests/balance_sim.mjs` now prints, for every played save, who serves, how high, and where their levels came from. Today, across 38 people: 98 levels from meetings, 3 from work. And 26 of them would gain a level in a season with no play at all, because a person's time known was counted from a day on the character's clock up to today on the world's calendar. I asked Erik which clock "a season of acquaintance" should run on.

## 2.39.23 (CCODE-878): a person's time runs on the world clock

Erik's answer: "once people are minted... they should grow like anyone else... so a calendar growth makes sense and the floor should be the world clock, but if they accelerate through player story that is fine."

So growing a level a season with no play is right: the calendar is the floor everyone grows on, and meetings and work are the story pushing them past it. What was wrong was the start of the count. It began on the character's own clock, which stands still between sessions while the world runs on, so somebody met yesterday had "known" the character for months and could take a level the day they were met.

Now both ends are the world's. A meeting is written with the world day too, and the day the person came to be beside it, so somebody first heard of and met later counts from when they were minted. Meetings written before this have only the character's day; each is dated once when its save loads, from the deeds and companion bonds, which carry both days. It takes the last moment of play on that day, so nobody gets more time than the record shows. On Silas, Pell (met on his day 1) is dated world day 14 and Fendt (his day 3) world day 17.

The report now has the calendar as its own column. Across the same 38 people: 16 levels from the calendar, 98 from meetings, 3 from work.

2.39.23 also fixes three save checks that your Session 54 saves had turned red on main. Each was a field a save holds that no schema or ontology declared: `levelRefill` and `ladderBonusPaid` (mine, from 2.39.17 and 2.39.18), and `statusSince` on a person folded in from the shared world's record (CCODE-385). They're declared now, with `ladderPaid`, `statusBy`, `roleBy` and the new `mintedWorldDay`.

## 2.39.24 (CCODE-879): your two from the live playtest

- **F318, a helper's roll.** The roll line now starts with whose roll it is ("Corv Quarrie’s roll — d100: 79 vs 76"), and "Why this number?" explains it in their name: "CORV QUARRIE’S ROLL… Corv Quarrie succeeds on 76 or under… ← Corv Quarrie’s base". When they might refuse and you rolled the asking, that roll is still yours. The "agility (defence) +12" on Quill's reading came from the act's "careful" tag, which counted any careful act as a dodge. It now counts only when the body moves, the same rule gear has followed since F8 (§439). A careful climb still gets it; guarding, blocking and bracing always do.
- **F319, the pre-fight card.** "407" is gone: it was the group's summed power, nobody's measure. The first line says who the foe is weighed against ("beneath notice — threat 45 against you and the 1 with you"). With company, the next two say they're you alone ("Against you alone, their craft is a match for yours"). Alone, the card reads as before, without the sum. A card already on the page keeps the words it was made with.

I checked both in the browser on the test character: the card from a test fight, and the explanation through the game's own "Why this number?" handler. A real turn with a helper needs the GM, which I can't run here, so the roll line itself is covered by the checks (§565) and not yet seen live.

## 2.39.25 (CCODE-880, 881): two from Session 54

- **P122 / F321, the card's words and its price.** Where the fight is played out, the forecast now chooses the word and the counsel, and the power ratio is only the fallback. The rungs are authored beside `threatBands` as `forecastRungs`, each a share of your health (usual cost, bad case) or of the runs that put you down:

  | Rung | When the forecast shows |
  |---|---|
  | deadly | down 75 in 100 or more |
  | dangerous | down 40 in 100 or more |
  | serious | down 15 in 100, or usually 42% of your health |
  | an even match | usually 18% of your health, or 42% when it goes badly |
  | modest | usually more than 5%, or 18% when it goes badly |
  | beneath notice | the rest |

  Your two cards: "usually nothing, about a third when it goes badly" now reads **modest**. "Half your health, down 3 in 10" reads **serious** ("Winnable if everything goes right, and it will cost you something either way."). A sweep in §566 holds your done-when: no "Not a fight" or "You should win this" over half your health or a knockdown in five. I saw it in the browser on the test character: a fight that power alone called "beneath notice" reads "modest" over "a little of your health (~13 of 80), about a third (~26) when it goes badly". Cards already on the page keep their words.
- **P121 / F320, a companion at work.** Asked to do the work, a companion now rolls on their own body, at your level or theirs, whichever is higher, with the crafts the catalogue says they teach and their `assistTags`. Marrow's are reveal, foresee, track, empower, deathsense, scout, watch and tend. "Ask Marrow to read the pit" is Marrow's Attended End, rank 1, on mental, with none of Maren's craft, novelty or trade. "Ask Marrow to go round the wall and find the oldest mark" is now read as finding: the reader goes on past going, waiting or staying to the next verb in the same sentence. It doesn't read a name, a place or a direction as the work ("go to Vell and back"). All nine companions can be asked. A companion's roll needs the GM to see live, so it's covered by §567 and not yet seen in a played turn.

## 2.39.26 (CCODE-882): P123's last line

The census now reads the code as well as the saves. Any field the code starts writing onto a character, with no schema declaring it, fails the check the same day, before a save of yours holds it. The message names the file and what to declare. The 111 older ones are on the baseline. It can't see a field written onto a person's record (that's how `statusSince` came), so those still show up through the saves, as before.

## 2.39.27 (CCODE-883 to 885): Sessions 52 and 53, case files and crafts

- **P113 / F307 and P118, the case files.** A finished story no longer swallows new questions.
  - Nothing new is tied to a quest that's over.
  - A file isn't ended because its story ended.
  - After each telling, an open file whose story is over lets it go and runs as its own, with at least three tellings left. It keeps what it was in `was`.
  - On a copy of your save at rev 628, m2, m8, m34, m48, m51 and m52 let go of The Thin Door. A question like m54 now stays open for its own six tellings (§568 plays it).
  - The call is now told "The Thin Door (resolved). It turned on Ysenkar". Its files are marked as part of a story that's over. It's also told that a question about somewhere new is answered from what's there unless the tellings join them, and that "The road forks ahead…" is a mood.
  - I picked who a story "turned on" as anyone named in at least three of its files and at least half as often as the most-named. On your save that's Ysenkar alone, not the whole town. Corvane's ledgers are where your next door is, so he isn't named.
  - The call's side can only be judged in play, at a new place. That's the test of your done-when for P118.
- **P117 / F317, a companion's gift.** It's written as a gift now and takes no learned place. Old saves are marked once on load, with a note. Your save reads "9 of 9 learned crafts, and 7 more that take no room".
- **P116 / F316, a stretched offer.** An offered craft that does none of what the act is for is marked a new use. That comes from its tags, read to families: "investigate" is KNOW, Cutting Figure is HARM. It's priced as a stretch ("real": +25% energy, the critical failure band 3 wider), so the ⚙ shows "How far past the craft". Tags like "careful" or "risky" don't count either way. This needs a GM turn to see on a button, so it's covered by §570 and not yet seen live.

## 2.39.28 (CCODE-886 to 888): what the storyteller is handed

- **P107 / F295, the red herring.** You were right, and it was worse than nine: all 33 of your herrings carry the truth in their second half.
  - The call now asks for the two apart: `herring` (how it seems) and `really` (what it is). A reply that runs them together is split as it arrives.
  - Files written before are cut where they turn to the truth. On a copy of your save, every one now stops at how it seems. For example, m1 reads "Carol's rib-binding that sits wrong and must be reset reads as injury and care." and m45 reads "The far landing stays empty because nothing comes down the track—Aubade's plain word."
  - The storyteller gets "what it really is" only once every clue is in.
  - Clues are now asked for as what is there, never as what they prove, and never as "whether…". An old clue still to be found loses any "—meaning …" (m2's first clue).
  - I didn't rewrite the old "whether…" clues already on file. They're questions, not answers, and rewording them by rule would garble more than it fixes.
  - Your done-when was "casesForGM on that save holds no line that states an answer". On rev 628 the only answer it still sends is m58's, whose clues are all found, so that one is earned.
- **P108 / F296, a clue the telling denies.** A clue is now held against the beat's telling.
  - At least two of the clue's own words have to be in the telling.
  - None of them can be denied wherever it comes up. "That isn't a voice" refuses m45's clue 1.
  - A "whether…" clue counts as shown by an answer either way.
  - A refusal tells the next telling why, and shows in the Machine panel as `rejected-not-shown`.
  - I could only measure it against 5 real finds, because saves keep just their last 12 tellings. All 5 pass. If it starts refusing finds you saw plainly, that's the thing to note. The "whether anything crosses tonight" merge is a separate matter (the "same" fold) and isn't touched here.
- **P112 / F302, a choice that asks them.** "Ask Marrow… whether…" now keeps "Marrow's idea" and drops the reply. "Ask Marrow to look where it falls" keeps its words.

## 2.39.29 (CCODE-889 to 894): lines that say what is so, a room kept, an answer to the question, who is here

- **P97 / F277.** A no-roll beat that costs energy now says how much and why, under the act: "Energy −2: the strain of walking slow into the quiet". You'll only see it in play.
- **P102 / F287, F288.**
  - The craft advice says "a Figurist basic, your strongest domain". It keeps "from your own people" only when the domain is the character's origin.
  - The ground line now names the craft it's about: "more power in this ground than Quiet the Room wants", "less power in this ground than Pattern-Sense wants".
  - Before, a floor, a place that answers and a place with little meaning were all called "too much". Each now has its own words.
- **P99 / F279.**
  - A level now says "a sub-attribute point and 2 skill points", read from the rule.
  - A place against you now reads "−8 against emotional/logical".
- **P115 / F308, the room when a scene closes.** The header keeps naming the room the telling ended in. The next scene opens there, and a reload keeps you in it. Moving still leaves it behind.
- **P105 / F293, an answer to another question.** The call is asked for a first sentence that answers the question as asked, at the time of day it asks about.
  - An answer about another time of day ("at dawn, years back" for "after dusk") is sent back once.
  - If it comes back the same, it stands, so nothing hangs.
  - m43 is closed already, so this shows on the next question like it.
- **P103 / F289, Sol at the landing.**
  - Someone in the company now counts as here only when the telling's list has them, or when it has no list.
  - Sol, left at the Brine Stair, isn't weighed, warmed or put in `saw` at the landing.
  - Companions still go with you.
  - Not built: marking someone as staying ("at the sill" in the Company block) and the road card leaving them out. Both need a way to say who stays, so I've left them for a follow-up.

## 2.39.30 (CCODE-895 to 897): who helped you, whose hands, Power looks

- **P92, Sol cooled for "Go in".**
  - The judge is now told that what somebody said and did in the moment counts above a want nobody has seen, and it answers "helped" for each person.
  - Somebody who told Maren to do it, or helped her do it, isn't crossed by it, and isn't marked against the quest for it. An old mark comes off, the way a kept word takes it off.
  - Somebody who really works against a quest still cools.
- **S48, Corvane across town.**
  - When a quest goes further, only those against it who are here cool for it. Corvane, across town, doesn't hear of a stage closed at the sill.
- The one-letter want ("A") was already refused in CCODE-852.
- **P124, one question to Marrow rolled three ways.**
  - Offered, a choice that *is* asking someone here (it starts with "Ask Marrow…", "Ask Motet to…") no longer carries your craft or your energy. It's their roll.
  - When the craft on it is theirs, like Attended End, they use it: "Marrow’s roll, Attended End".
  - Typed, the work's own verb is read for what it does: "read" finds a craft that reveals, "set" one that mends. A lift ("empower") is never the work.
  - A companion asked to do what one of its own crafts is for isn't in doubt, at any bond, so there's no asking roll.
  - When an asking is rolled, the line says so: "Your asking — … · Corvane won’t", or "Your asking: 40 vs 63 · Corvane agreed".
- **P125, the invitation.**
  - Asking someone to come along, to get their coat, to agree or to give their word is your asking, never their work. This is in the code and in what the act reader is told.
- **F303.** A look line set in daylight ("in clear even daylight", "under a pale sky") is painted on a pale ground in daylight. A line can also name its own ground ("…; ground: dawn mist over a river"). Powers that give off light keep the dark ground that shows them.
- **U60.** While a picture draws, a frame its size holds its place, so nothing below moves when it lands. If nothing is drawn, your words come back.
- **U61.** Each Draw and Approve button names its craft for a screen reader ("Draw Answered Motion"), and the section has room above it.

## 2.39.31 (CCODE-898): a chase says what it does

P127, the boar on the causeway. Done when Break off ends it in one press and no line on the panel is untrue:

- **Break off takes no roll.** Letting a staged chase go ends it in one press: no dice, no energy. The telling is told it is over and who let go.
- **The ways out say what they do in this chase.** Someone being chased isn't offered "Let them go" any more. Their way out reads "Stop running, and it ends here". A lost beat reads "takes its toll, and you go again", not "it becomes A Hostile Meeting". Only a chase out of a fight goes back to the fight, when you stop or are caught.
The button says "Break off the chase", or "Let them go" when you were the one chasing. Walking away from a puzzle works the same way. It used to roll, and take 4 energy and an hour, to leave a puzzle sealed.
- **Who is running.** A chase now says who runs, and the panel takes your `byDirection` words. The boar comes after you ("Break contact — lose them"), and the courier is run down ("Run them down — close the gap"). A chase out of a fight you broke off is you running. Where a direction has "—", the chase's own word stands ("Break off"), not "Give up the pursuit".
- **The offer is told to the player.** All six engine-built offers (rockfall, both chases, the raider, the Disputed Zone and the courier) printed `seed`. Each now has a `telling`, a line I wrote for the player. Rewrite them as you like. An entry without one gets a plain line for its kind.
- **No line says what isn't so.** A staged chase still charges its stage's cost, 2 health and 4 energy for a lost beat. Until Erik rules on blood, the ribbon says so: "wind and ground, and it can draw blood: a lost beat costs 2 health and 4 energy; break contact to win". Your line comes back by itself once a chase takes no health, and a chase out of a fight keeps it. The beat's line now names the health it took, and a pursuer who loses a beat reads "they're pulling away".
- **A lost beat isn't green.** A failed beat is drawn in the danger colour, a partial one in the warning colour.
- **For Erik:** should a beast's chase draw blood at all? If not, it's one number in the chase stages (`failureCost.health` in `synthesizeChallengeDef`), and the ribbon follows it by itself.

## 2.39.31 (CCODE-899 to 901): the same craft twice, a promise in two halves, the news

- **P128, Corvane's craft twice.**
  - The call that writes a person's own crafts is now shown the ones they already have. It may answer "the same", meaning "Handwriting Reading" is "Handwriting Analysis".
  - Then nothing new is written, the words count as that craft from then on, and the sighting is practice: a rank each time, up to rank 3. This is Erik's "accelerate through player story". The numbers are `sightingsPerRank` and `practisedRankCap` in `npcStanding`.
  - Corvane's second sighting ranks up the first.
  - Corvane's save already has both crafts. That isn't rewritten.
- **P126, due-12.**
  - Two things kept it open. A promise that waits ("when Maren returns from the high seam…") was read again only when a telling said what it waits on, with every name in it, and the name was Maren's, which no telling has: it says "you". Her own name no longer counts against it.
  - It is also read again on a beat that names everybody it is between and the thing itself (Corvane and the sheet), as you proposed. A beat like Session 55's first now reads it, and the reading can close it as kept.
  - Still at most six reads.
- **P110, the news.**
  - A hop names the place by the first location in its community ("As far as The Grief House") and quotes what is said.
  - A finished story is said as people would say it: "Maren Tollaway saw The Thin Door through, and chose to read the thin place to its final meaning". This comes from the outcome's own summary, and old deeds read the same without the save being rewritten.
  - "Chose to" is used only when the summary is the choice itself, opening on the ending's own verb, as yours do. Otherwise it is said by the ending's name ("Saw … through: Sealed — Put It Back to Sleep"), because the name is what spreads (SNG-280). A story that failed is told as tried: "Tried to see The Fever through, and it ended: Too Late". An old deed whose ending can't be found keeps its own words.
  - A fight turned back between strangers now has four lines. Three are mine; rewrite them as you like. A template slot may now hold a list, picked per fight, so the same fight always reads the same.
- **Also:** a person's record now declares `isMinor`. The engine writes it on anyone the record shows is under 18, so they are kept out of romance and pictures. A save from play held one before the schema knew the field, and `schema_census` went red on main.

## 2.39.31, also (CCODE-902): the trials without developer mode, for a player Erik named

- Erik asked for every new feature to be on for one of the family's players without developer mode. Developer mode is kept in a browser, so it couldn't be switched on from here.
- The three features on trial (people who think for themselves, the Canon keeper, each telling checked) now run in developer play, or for a player on `TRIAL_PLAYERS` in `engine/plans.js`. The list holds player keys, never names, and has one so far.
- Nothing changes for you: Maren is played in developer mode. The basic app still has none of it.

## 2.39.32 (CCODE-903 to 907): Level Up's sums and whose a craft is, the reading's "closed", Marrow's "she", and the one list's §2.7

- **P38, Level Up's reasons.**
  - The sums were the model's own. Now the game counts what the points buy and gives the advisor one line: any one that costs 3 or less; two together only when they add up to 3 or less, with the pairs named; which take all 3.
  - A sentence that still claims what the points can't pay for is dropped before you see it. That means "Ignore Me and Cold-Read together" with room for one, or "spend all 3 on" a 2-point craft. Your Session 55 note would keep only its last sentence. A kept read is held to the points you have now, so learning one craft takes the old claims with it.
  - "Your own people's" was the pool's word for every craft of the strongest domain. For Maren that's the Figurists. It's said only of her own people's crafts now, the Threnodists', and the advisor is told her people apart from her domains.
- **P114, the prompt half.**
  - The reading of "Describe yourself" was still told the opposite pole is "CLOSED forever" and asked "what it closes".
  - It's told now that the opposite's crafts come hardest and nothing is closed, and it's asked who stands opposite and why.
  - If a reading still says closed, shut or forever, the card prints its own line instead: "The hardest crafts for you, and you can still learn them."
  - The wheel's red seats are still Erik's call.
- **P56, looked at, not built.**
  - Nothing before the reveal says "she". Marrow's record keeps it to `physicality`, `intimacyNotes`, the romance note and stage 3's hints, and none of those reach the telling below stage 3.
  - Maren's save has nothing that calls Marrow "she" either.
  - The companion block already sits next to the telling and says "Never she or he". Session 55's one "she" in seven turns was the model's own.
  - The only further fix is to change she→it in a telling after it's written. Nothing rewrites the GM's prose now, so I haven't. Say if you want it.
- **One list §2.7: all six are done.**
  - **§19, a trigger closes its items the turn the event is told.** This was already built and tested. CCODE-823 and 900 read a thing that waits against the telling that speaks of it, and §508 covers "when Dray learns of the cut rope". Nothing new was needed.
  - **§19b, a posted job comes down when someone else takes it (CCODE-906).** A job somebody offered waits 4 days, plus one for every 25 levels. Then the world's turn gives it to somebody else, and the Work tab says so: "“Carry the salt to the dock” came off the board on day 6: Hessa gave it to somebody else." Each offer says how long it waits.
    - Never affected: your own jobs, your raises, and the board's own mends and hunts. Those already come down when their thing is whole or found.
    - I didn't name who took a job. That would be a person met in play, and they would have to be minted.
  - **§18, the check catches invented clues (CCODE-907).** The continuity check is now handed the open questions, with the clues on each file. It reports something a telling shows about one that no clue says.
    - Code keeps a finding only if the question is open, the words are the telling's own, and they don't show a clue already on the file. Speech counts, because a witness can hand over a made-up clue.
    - It's logged only, like the rest, on Machine as "is a clue its file doesn't have, for …". It runs whenever a question is open, even with little on the record.
  - **§20A, the relations (CCODE-905).** `docs/ontology.json` has `relations`: for every record kind, who holds it, what it's about, since when, and what it points back to. Each is given as the field names the code writes, with the files.
    - A check fails if a named field isn't written there.
    - The gaps, said plainly:
      - an event has no holder;
      - the scene keeps a thread as plain words, and only its case file row has a day and a place;
      - a quest has no story day, only an action count and the real time;
      - a need is never written in play;
      - "points back" is mostly missing outside the case files (`back`), a truth's `was`, and a want's `because`.
  - **§21, code or model (CCODE-905).** The same file has `agents`: each job the spec names, marked code or model, with the function it lives in and a model job's task.
    - Built as code: names taken, the countdown, slot assembly, tag resolution, the plain-words scan and the orchestrator.
    - Built as a model: the minds, opponents, people's own steps, the keeper's pick, the continuity read, the Mystery agent, how a clock ended, and the narrator.
    - Not built: §7b's deltas and §22's reader.
    - The librarians are partly built: the keeper's list is looked up, and the nine packets aren't built.
  - **§20, the path.** The agent spec now names `docs/ontology.json`.

## 2.39.34 (CCODE-908): the one list's §5, the strike

- **All 175 rows are marked in their own files.** That's the 38 stale ones and the 137 duplicates from `po/AUDIT_20261214.md`.
  - Each is struck where it stands, with a pointer to its audit line, for example: "← stale, see po/AUDIT_20261214.md:243 (one list §5)", or "← duplicate of P36, see po/AUDIT_20261214.md:1166".
  - The files: `SYSTEM_SPEC.md`, `docs/HOW_IT_WORKS.md`, `po/SPEC_BACKLOG.md`, `po/BACKLOG.md`, `po/STOCKTAKE_20260828.md`, `po/BUILD_BACKLOG_20260902.md`, `po/BACKLOG_erik_2026-08-23.md`, `po/BACKLOG_ccode_regional_and_local_maps.md`, `po/PLAYTEST_aevi.md`, `po/STATUS_aevi_20261212.md` and the agent spec. No code changed.
- **How each one is marked:**
  - **A row that is only that item** has its words struck: a list line, a paragraph, or the table cell that names it.
  - **A row that holds other items too**, such as a STATUS row with five asks, keeps its words. It gets a note naming each struck item instead, so the live ones still read.
  - **A heading** gets a struck line under it, so its anchor doesn't move.
  - **A line inside a code block** gets a plain note, since no markup shows there.
- **How each row was found.** The audit's line numbers are from its own checkout (`e59d5c89e`). So each line was read there and found again in today's file: 171 exactly as they were, and 4 by their start.
  - Two were rows you had since edited in STATUS: the "(claim) X says" row, and CCODE-796, which is now ✅.
  - Two pointed at a bare table header in BACKLOG (G28 and G31). Their heading two lines up is the one marked.
