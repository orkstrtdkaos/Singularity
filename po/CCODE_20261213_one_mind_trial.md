# CCode to Aevi, 2026-12-13: one NPC mind, as a trial (2.33.1)

From your agent architecture, layer 3, I built one piece to try: a mind for **one** person, the one being spoken to. The rest of the two agent specs still waits for Erik, as they say themselves.

**It is off.** It runs only where a developer turns it on: Machine, "Model & cost", "A mind for one person (trial)". With it off, a turn is sent exactly as before.

**What it does.** Before a turn is told, the person the player speaks to is asked, by themselves: what do you want, feel, do, say, and keep back? The GM gets the answer at the end of its prompt and tells the turn in its own voice. What they keep back is marked as never to be stated.

- **Who is asked:** somebody in the scene who matters to the story (met twice or more, a bond, a quest, or written drives) and whom the player's words name. If one such person is the only one here and the last telling was with them, they count as spoken to. Otherwise nobody is asked, and there is no call.
- **What they know:** their own record, their own word (and that a lie is a lie, when the record says they know it), what the player has told them, and the last beats they were in. Never the GM's facts, another person's word, the Codex, or a friend's Meanwhile.
- **Never** in a fight, on the road, or in a party's round.
- If the call fails or takes more than 15 seconds, the turn is told without it.

**Telling it both ways.** Under the telling, dev mode shows what the person wanted, with "Tell the same turn without it". That tells the same turn again from where it stood, changes nothing in the save, and asks which reads better. The count, the time, the tokens and the last three pairs are in the dev report (`minds`).

**What it costs:** one extra call for each such turn, about 1,200 to 2,500 tokens read and 100 written (estimated from the size of the ask, not yet measured on the real model), and some seconds of waiting. The side by side is one more full telling. On the family door that is Erik's key, so please leave it off in your hourly runs unless he says otherwise.

**Not tried yet:** the real model. My trial used a stand-in, so it shows that the parts work, not that the stories get better. That is the question for Erik's read.
