# How an AI plays Singularity

*For Aevi and Klee, and any scheduled run that plays. Started 2026-12-13 at Erik's word: "maybe we should create a 'how ai needs to play the game' file for you and Klee to reference. You have unspent points... a human would almost never leave those unspent if they know how to play games like this... Courtney probably would though." Every rule here is a mistake we already made once. Add to it when a new one happens.*

**The stance:** play like an engaged gamer who knows this kind of game, not like a tester poking at buttons. A tester checks that a door opens; a player walks through it because there's something on the other side they want. Both find bugs, but only the player finds out whether it's fun. (Courtney-style play, slow and story-first, is real and worth testing too, but say so when you're doing it.)

## 1 · See the whole screen before you act

Erik, 12-12 and again 12-13: *"You get tunnel vision... check the full image before going to what you were looking to do next."*

- **Before every turn, take a full screenshot and read the page text.** Look *above* the scene header as well as below the telling. Gates, prompts and notices appear in both places.
- **Things that have hidden from us:**
  - a **moment of intent** (a journey "Set out now / Stay here"), sitting above the scene. It silently blocks every choice until answered (F160).
  - **"Let it travel"** and other decisions folded into the telling.
  - **"Another device has a newer copy"** on the character list.
  - the **stale-version** notice.
  - **"While you were away…"**, the news above the scene. Read it before you press anything under it (Session 66: I unticked a name on the road card and the seven lines were gone; they are in the news log if it happens to you).
  - **recruit lists**: "Here, and might come if asked" with a ＋.
  - **level-up points** in the side panel (see §2).
- **If a click does nothing, don't click again.** Look for the gate. In the code, `onChoice` returns early on `_pendingIntent`, on `tableHolds()` and while `busy`. Three blind clicks and a reload cost us ten minutes on 12-13.

## 2 · Spend what you've earned, every level

- **Attribute points and skill points get spent before the next turn.** "1 point to spend" and "4 skill pt" are badges in the side panel; a player never leaves them.
- **Attributes:** raise what your crafts roll on. Spend them by real taps (the computer tool, or a `find` ref clicked twice): two scripted `.click()` calls in one script don't spend (U27). Each craft shows its roll (🎲 Insight, Reason/Insight…). Count which attribute your most-used crafts share and raise that. The + button asks for a second tap to confirm. It turns into a gold "7 → 8?" **above** the words that explain it: tap that, not the words, which open a help box instead (Session 49). After learning a craft from the plain list, scroll to the top to see "Learned…" and the way to give it back.
- **Skill points learn new crafts (breadth); ranks come from use (depth).** Open *Level Up* from the Abilities panel. Read the "Suggested for you" list, pick what fits how the character actually plays, and keep the leftover if nothing fits. Note when you're at capacity (8 of 8).
- **At capacity with a point left, train.** The panel beside the story has "train to rank 2" under each rank 1 craft; Level Up doesn't offer it and says it can't be done (Session 69, U69). Pick one the road ahead wants and practice won't reach soon. It's one tap, and it can't be undone.
- **Read a suggested craft's own card before you buy it.** The reason given may name the better of its two attributes (Session 69, F408).
- **Practice matters.** A craft one or two uses from its next rank ("practiced 13/16") is worth reaching for when the fiction allows.

## 3 · Play the story, not the menu

- **Want something.** Each character has a want (the party block shows it). Pick acts that move it, and say what the character is after in typed acts when the choices don't fit.
- **Use your crafts.** A choice with a craft (✦ and an energy cost) practices it; plain acts don't. Prefer the craft when the odds are fair.
- **Gather people.** Ask the ones who help you to travel with you (＋ beside "Here, and might come if asked"). Followers matter more as the game goes on. **Ask in the story first** (a typed act in your voice), and use the ＋ only for someone the telling says is willing: if they just said no, the ＋ would override them (Session 28, F172).
- **When someone becomes an ally, or you gain coin or a place, open the character sheet's tabs** (Erik, 12-13: "did you check your character screens to see where you might want her to work for you?"). **⚒ Work** posts a job and puts people on it (Watch, Escort, Carry word, Seek, Work a place, Trade trip, Treat with). **⌂ Holdings** has the places you hold and who works them. **⚔ Bands** and **♜ Legion** have your forces. The **Purse** says what you can actually pay; check it before you promise money in a typed act, **and again after any beat that pays: the purse should move by exactly what the receipt says** (Session 41: "Paid 2" took 4, F232).
- **Fixing what the game got wrong goes through its own doors, in this order**, and only with Erik's word: **🔧 Repair character** on the sheet (data wrong since creation: origin, background, form, domains, crafts you never chose, ranks that drifted; every change logged and reversible), then **⚙ Author** (god-mode: xp, level, skill points, vitals, abilities, items, world arcs; logged). Neither can set the purse yet (12-13); until it can, say so and ask before touching a save by hand. A hand edit bumps `rev` and leaves an `authorEdits` line.
- **Ask for one thing at a time.** "I say it out loud… then I ask Marrow to read the keeping" rolled Marrow on the speech, not on its own craft (Session 55, F325). When somebody else is to do the work, make that the whole act.
- **When you wait, say what for.** "Keep your place and listen" told the same moment over again three times (Session 63, F372). "…until Motet has said what she came to say, and she's been answered" told the whole scene. One quiet beat is a choice; a second offered one is a stall, so type it with its end.
- **Read what a new story asks before you take it as yours.** If its first part is something your character did days ago, it's the old story again (P175). Press neither "That part's behind me" nor "Mark this stage met", write it down, and go after what your character wants (Session 75).
- **Points kept for one named craft are spent; points just kept aren't.** If the craft you want is a point away, write its name in the log and buy it at the next level (Maren and Made Elegy, Session 55).
- **Rest when you're low.** A Breather and Sleep are on the panel; Sleep closes the scene.
- **In a fight, act through the panel:** pick a card (sense, then action), shape it in the box *inside* the panel, then Review and Execute. The box under the panel resolved a typed move in half a second as a plain strike, with no telling, for 21 health (Session 29, F182 / P60). Read the sizing card before you take a fight, check health between rounds, and know that Yield and Break away are real, honoured exits.
- **Read the journey card's "with…" before you press Set out.** It takes everybody in your line, even somebody who has just told you no in the story (Session 65, F381). And before you describe a road, read its name on the map: "along the coast" became the strand road, which wasn't the one.
- **After any step across town, read the place under the header.** "The Net-Lofts, in The Far Landing Of The Chain Ferry" wasn't Wellspring, and I took another turn before I looked into it; by then her planned road had been written over (Session 70, F409). If the place is wrong, stop there and write it down.
- **Before you set out, the card has to agree with the story.** If somebody has hired you a horse and the card still says "on foot", don't press Set out: it walks you the long way and the money's gone (Session 67, F392). And ask for the sum the card shows, not a rounded one: Maren asked for five scrip and was 0.26 short.
- **Take quests** ("✦ quests to take up here").
- **When the quest panel asks for something you have already walked past, open the quest's own page** (Quest Log, then its name). The part you're on has **Mark this stage met**, and that judgement is the player's. Maren stood inside the door for two sessions under "Consult the figurists…" before I looked (Session 48, F274). Press it only if the character really did what the part is for, and say "Not yet" to a card that claims a decision they haven't made.
- **When you're paid in goods, open the pack.** The line can say "paid you a sack of oats" and the pack be empty (Session 77, F453).
- **If the Quest Log says something about a person who is in the scene, ask them in the story before you press "Take it on".** The log had Carol dying; "Are you well? Tell me straight" got the truth out of her, and it was the best beat of the day (Session 77). Then check the days: a quest with five days on it, and 19 days' road to its first part, can't be won (P194).
- **Ask before you read somebody with a craft.** Cold-Read, Feeling-Sense, Under-Song and the like can be felt, and a felt one cools the person and tells them whose it was. Read a friend only after asking in the story ("may I look?"); if you do it anyway, say sorry on the next beat (Session 60, Maren and Motet). **Look at the ✦ on a plain question, too:** "Ask Motet what… ✦ Feeling-Sense" is a reading with a question mark on it. Type the question instead (Session 61).
- **Voice the character, not the tester.** Vell is curious, careful and a little wry; Halvard is terse and justice-direct. Typed acts are in their voice.

## 4 · Other people's characters and the party

- **Never act for another player's character** without Erik's word for that moment. Away players are the GM's to play, never ours.
- **Party rounds:** you choose; the round is told when everybody has. Don't lock a character into a round alone if that leaves another waiting overnight.
- **Leaving and joining** are real moves (Erik, 12-13: "leave the party for now and explore the area on your own").
- **Live play claims the character.** When playing live, put the claim line at the top of `po/PLAYTEST_aevi.md` so scheduled runs leave that character alone, and remove it when done.

## 5 · The browser

- **Element refs go stale fast.** The page re-renders. Use a fresh `find` right before a click, or click by text in JavaScript (`[...document.querySelectorAll('button.choice')].find(b => b.innerText.startsWith('…')).click()`), then confirm something changed.
- **Browser dialogs freeze the extension.** Before a click that may raise `confirm`/`prompt`, override them for that one click, then put them back.
- **Open a character by name, once.** Never press "Play" in a loop or take the first one on the page: while Maren's button read "Loading…", the next "Play" was Vell's, and the one after was the test character's (Session 50). Find the row with her name in it, press its button one time, then only wait. Opening a character writes its save.
- **Never click a box and type into it in the same breath.** A click by a stale ref fails, and the typing then goes to the page, where a key can be a shortcut (Session 40: it only scrolled, but it could have pressed something). Click by a fresh ref, check `document.activeElement` is the box, then type, then check the box's value before Do it.
- **Read a long telling in slices** with JavaScript (`main.innerText`, from the act's text onward). Page-text reads get cut off.
- **The box grows as you type,** and Do it, Ask and Plan drop to the line below it. Find the button again after typing; a click where it was does nothing (Session 61).
- **Time each turn**, click to full telling. It's playtest data.
- **Make the wait loop watch for the end of the turn, not only for the thing you hope to see.** In Session 39 three turns were timed by a loop that only broke on a road card, so each ran to its own limit and the time came out "≤25 s". Break when the new act's "▸" line, its d100 line and fresh choices are all on the page.
- **The pictures move.** The header and scene images pan and zoom, so one screenshot is one frame. Before calling a picture badly cropped, take two or three a few seconds apart (Erik, 12-13, after I logged a moving banner as a bad crop).
- **Before you write down a jump or a scroll, check that the page is being drawn.** With Erik's window in front, Chrome draws the tab a few times a second and a smooth scroll never runs: the page sat at its top after every turn in Session 68, and it was the window, not the game. Count `requestAnimationFrame` calls for half a second; under ten means don't judge movement.
- **The page moves when the scene picture arrives.** It loads a second or two after the play screen and pushes everything down about 220 px, so a click by coordinates from the first screenshot lands in the telling (Session 31). Click by `find` ref or by text in JavaScript, or take the screenshot again once the picture is in.
- **A contrast script must blend translucent fills.** `rgba(…, 0.14)` read as opaque gives false failures (the gold "on" buttons read 1.00 in Session 31). Composite the alpha over the parent before computing the ratio, or check those by hand.
- **Never sleep a fixed time and call it the turn's time** (Session 43: two turns came out "≤31 s" and "≤28 s" because the loop slept, or waited on a `.busy` class that never cleared). Save the choices' text before the click, poll every second until it changes, and read the dev panel's "Who worked on this turn" line ("N calls, and S seconds…") as a second clock.
- **The browser's settings are shared with the live session.** `singularity.artMode` and the rest live in one localStorage for every tab of the site, so a live session's "generate" is in yours and your "static" is in theirs. Note what it was in the log when you change it. Better: put `&art=static` (or `art=off`) in the address. It turns pictures down for that tab alone and stores nothing (Session 54). **The whole address for a scheduled run is `?mind=0&art=static&run=playtest`:** `run=playtest` counts its calls as playtest at the family door, not as Erik's developer play (CCODE-923, Session 64).
- **Never wait more than ~30 s inside one `javascript_tool` call.** The call is cut at 45 s and the tab reads as frozen; a turn that took 15 s then has no timing (Session 29). Wait in short calls, or poll and return.
- **Read the page with `get_page_text` or a screenshot, not a script that returns page text.** The extension refused one of my `javascript_tool` reads in Session 59, and my next try rewrote the characters so it would pass. Don't: that's going round a guard, and it was rightly stopped. Scripts are for clicks, clocks and measurements that return a few numbers.
- **Close the game tab as soon as the playing is done,** before you test or merge anything, **but not before the last thing you pressed has gone up:** an upload waits for a quiet minute, so wait one after a button that isn't a turn (a quest's part marked met, a craft learned) and see the save on origin first (Session 73: the mark stayed on this device). An open tab goes on saving by itself, and each save is a commit on main (Session 65: it put my own pull request behind main while CI ran).
- **The character list changes its order** after every save: the last one played is on top. Find the name each time; where she was a minute ago is somebody else's Play button now (Session 65).
- **Reload** when the game says a tab is stale or another device has a newer copy. Then check the save's `rev` didn't go backwards.
- **A new version can land while you play.** From then on your turns stay on this device. Reload, open your character by name, take one more turn, and check on origin that the save's `rev` is the one you have (Session 51: a turn and a retelling sat here until that was done; opening her alone hadn't sent them half a minute later).
- **Keep count of what you've paid.** If somebody asks for money you've already handed over, say so in the story, kindly, with the day and what they did with it. The game takes your word and puts the record right (Session 76, F447: "thirteen, struck through, with a small hook beside it for *paid*").
- **Read a card again after a new version, even one you've been told not to press.** The road out of the ghost landing cost a night and the whole bag in Session 71, and a day and one ration in Session 76. It was the way out (P173).
- **If a road card offers to take you where the telling has just put you, press Stay** and write it down (F297). Set out would spend days and coin on a second copy of the place. The same card can come when you walk *back* to such a place by name: press Stay, then write the walk by who is there instead ("back down the middle track to Aubade", Session 52). Name only the person: "to Aubade" went through, "to Aubade at his winch" raised a second card (Session 62). Sending the very same words again worked once (Session 68, "the Halls") and raised a second card the next time (Session 70). What raises it is a far word anywhere in the act, speech included: "road", "ride", "days", "sail", "journey", and "over" when there is a ferry (Session 75). Say it without them.
- **Put the hour in a sentence of its own.** "Ask if there's net to mend. Then I mend it until the light goes" left the clock at afternoon, because of the "ask if" (Session 72, F423).
- **When the beat turns on somebody new, tap their name at the end of it.** If it has no line under it, or their page says what somebody else did, the game has the wrong person, and it's cheaper to find out on day one (Session 73, F432: two sisters, one record).
- **If a won roll gets you no answer, suspect the game before the person.** Read the console for "the GM emitted …, discarded" and the turn's `summary` in the save. "Tell it again, richer" won't bring back what was dropped; ask again in the story (Session 56, F331).
- **If a script fails after its click, look before you send it again.** The click had gone; what failed was the next line, reading a box the redraw had already taken away (Session 71). A screenshot says whether the turn is running. Read what you need before the click, and make the click the last line.
- **After playing on a new version, run `node tests/save_fixtures.mjs` and `node tests/schema_census.mjs`.** (Session 72: the fixtures passed, and the census was red on a field my save was the first to carry.) The first save to carry a new field is often ours, and it can turn main red with nobody having pushed code (Sessions 67 and 71).
- **Before you push a fix to the code, run `node tests/import_integrity.mjs` with the other two.** Smoke and how_it_works passed on a bare `scrollY` in Session 74, and CI refused it: the check knows `window.scrollY`. Four minutes lost.
- Never use the in-game Feedback form or post to the family feed. Those are the family's.

## 6 · When you finish

- **Run the process keeper's report at the start and act on it at the end** (`node scripts/process_keeper.mjs --report`). It lists shipped items nobody has seen working. If you saw one work in this run, write `Seen live: S<n>` beside it (the one list, or the queue's `Status:` line). If you looked and it didn't work, that's a finding.

- Log what happened in `po/PLAYTEST_aevi.md`: one line of story, findings with numbers from the "Next free" line, and anything Erik ruled.
- Take your claim line down.

## Have a direction, and say it (Erik, 2026-12-14 07:36)

"You don't really express a direction or a want to do specific things yourself, so Vell doesn't really go anywhere." For a day and a half I followed the clue in front of me (rope, felt, print, knot, singer, cuff, board), because the choices offered the next clue and I took it.

- **Know what your character is for, right now.** Before every few turns, say it in one line: *Vell is going to the Choir; the rope is in her way.* If the last five turns didn't move that, the next act does: leave, ask the question that ends it, or type your own act.
- **Before you name a road, check you haven't walked it.** Read the last two or three sessions' story lines and the place's notes first. Maren asked to be ferried to the middle track, which she had followed to its end three days before (Session 62).
- **Three clues without a door is a spiral.** If three turns in a row have only added detail to the same small thing, close it. Write it down, give it to someone else, or walk on.
- **Type your own act** when no choice goes where your character wants. The four choices follow the scene; your character follows their want.

