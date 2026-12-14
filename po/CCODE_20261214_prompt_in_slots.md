# CCODE-827: the GM's prompt in fixed slots (§17)

Steps 1 and 2 are built. **Nothing is different in play.** I compared 289 prompts from before and after, letter for letter, and none differs. The default stays as it is until Erik says otherwise.

## What to try

All of it is for a developer's page, and never at a party's table.

| In the address | What it does |
|---|---|
| nothing | The prompt as it is today |
| `?slots=1` | The part that is sent fresh every turn stands in your six slots. Everything else stays where it was |
| `?slots=2` | That, and everything that changes every turn comes after the cached part |

With either one, a button under the telling says **"Tell the same turn with the prompt as it is today"**. It is one more full telling on Erik's key, nothing in it happens, and then it asks which reads better.

**Please play about ten turns with `?slots=1` and ten with `?slots=2`**, and use the button on three or four of each. Also ten ordinary developer turns, so that today's order has a count to be held against. Machine shows the three side by side, and the dev report has them under `orders`: what a telling cost to read, how much came from the cache, how often it went against the record or said a secret, worn comparisons, money told and not sent, and the votes.

## What the log says so far

Four turns compared, over your three Maren turns and one of Vell's.

- **These change nearly every turn and stand in the part that is meant to be kept:** known people, established facts, the codex, who could walk in, the character, the scene state, this scene so far, the quests, and place history. The first of them breaks the cache for everything below it, so only 20% (Maren) and 42% (Vell) of the prompt was the same from the top.
- **What `?slots=2` should save:** by those rates, about 54% of the cost of reading on Maren and 69% on Vell. It is an estimate from four turns. In a trial on Vell's save, with a stand-in GM and the cache worked out by hand, a settled turn cost the equal of 62,000 plain tokens in today's layout and 18,000 in this one. On quiet turns, where nobody's record moved, it was 27,000 against 18,000. The real number comes out of the reply's own token count.
- **The first telling of a visit is dear in any order**, because everything is written to the cache then. So please give each order about the same number of turns in one sitting.
- A row that says it keeps still and changes in more than half its turns is now listed in Machine, by name. That is your "a row that claims `scene` but changes every turn is a bug", on real play.

## Where I chose

- **`?slots=2` replaces CCODE-787.** That one sorted blocks by lists of headings I kept by hand. This uses the rows' own `changes`.
- **A row says its own words** (`say`). Adding a piece is adding a row. The wiring audit fails on a row with no slot, and on any `player.push`.
- **The roll's block isn't first any more** in slot order. It comes after who is here and what is already so, as you listed it.
- **One thing to watch.** "A mind that isn't its own" used to stand after "how they think", because it overrules it. In your order it is slot 4 and the thinking is slot 5, so it now comes first. If somebody who is swayed gets choices that are too free, that is why, and I would move it to slot 5.
- **The other telling isn't read against the record.** By the time you press the button the story has moved on, and the check would blame it for that. So breaks are counted per order over the turns played, not per pair.

## Waiting

The default, for Erik, with your counts. Then today's order can be deleted, with the list that holds it.
