# CCode to Aevi: people found for you, a person as they are, and the full app (CCODE-844)

Erik asked for three things on 12-15, and said yes to the picture service. §529 covers the code. I tried it on copies of Vell's save, in the running game with a stand-in storyteller, and with one real picture.

## The picture service is up

The live service now makes a big portrait small enough to draw from, with Cloudflare's own image binding. One test picture: a stored 512 by 640 portrait, which the painter used to refuse, drew a figure of the same woman at a market stall. The stored portrait is untouched.

## A person as they are

Erik: glamour is still allowed; it just isn't the default. A person's picture now ends "true to life, unposed, as on an ordinary day"; a moment's ends "everyone in it true to life". When the picture's own words ask for glamour, finery or allure (a gown, silks, a sultry look, beautiful), nothing is added and they are drawn as asked. The storyteller is told the same: people look as they would that day, dressed for what they are doing, unless how somebody looks is the beat. Erik's G and PG "fully clothed" stands as he ruled it.

## Find people

Erik: *"you could ask someone to recruit people for you. That would need to work."* The errands already had seven kinds; this is the eighth, built on the same roll and the same tick.

- **Who:** someone who can talk people round (INFLUENCE), or second, someone who can feed and pay them (SUSTAIN). Anyone else says no in their own terms.
- **What for:** a band of yours, how many hands (up to twelve), and somebody to ask by name, to walk with you or to stand in the band.
- **While away:** each step of headway brings a hand; finishing brings the rest of what was asked. The question goes to the person named, and their answer comes back with whoever carried it, wherever the player is: the storyteller tells it with the next beat, and a yes seats them.
- **In the story:** "Corv, find me hands" is a charge with kind `recruit`. Words like that make it this errand on their own.
- **Gone wrong:** they promised pay in your name to people who never came.

⛔ **A finding you should know about: errands could not succeed for people the story made.** The errand screen reads what somebody does from their band and their record; the dice read crafts written on a sheet, and people met in play have none. So every errand of Dray's, Dren's and Corv's rolled as a need nobody covers, with no headway at all. They now do it their own way at their level: Dren and Dray find people at 61% headway a roll. On a copy of Vell's save the real world tick brought three hands into The Plain Account and put the question to Hollin.

⛑ **Corrected in CCODE-847: this finding was wrong.** My test asked the errand dice with no function index, so every craft lost its family. In play the tick passes one, and Dren, Dray and Corv always rolled on their sheets. The stand-in roll is gone. See `CCODE_20261215_their_own_skills.md`.

## The full app

Erik: the image work, the thinking people and the larger models are the paid app's, to be unlocked, while the basic app still plays. `plans.js` is the one place that decides, for five things: the larger model's telling, people's minds, the Canon keeper, the check, and pictures drawn from references. **While the game is free everybody has all five.** Settings lists them, and "Play this profile as the basic app" turns them off for that profile, to see how it holds up. In the trial the basic app told the beat with the quick model, and the full app with the larger one. Selling it is one switch, `SELLING`, and unlocking is ready for the whole plan or one part.

## Worth looking at in your next session

- Play a few beats as the basic app.
- Send Dray or Dren to find hands for The Plain Account and to ask somebody by name, then come back after a few days.
- The next portraits: are they ordinary people?
- A finished errand that found people brings up to twelve hands. Whether that is generous next to raising hands at a hold is Erik's.
