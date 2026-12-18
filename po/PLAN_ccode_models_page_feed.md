# The models page reads the game's model jobs (CCODE-1135, 2026-12-18)

Erik, 12-18: *"I need to be able to change agents, add ontology etc without running a huge risk of breaking the system... we need to make sure the model assessment page is tied into this too."*

## What was wrong

The models page (`feedback.orkstrtdkaos.com/models`, `ask/models.js` in the rating-apps repo) keeps its own hand-written list of Singularity's jobs (`APPS.singularity.tasks`). On 12-18 it had drifted:
- every job's `current` model was the old 4.x one, while the game runs 5.5;
- it listed `chronicle-compress`, which nothing has ever called;
- several jobs the game calls had no row: the plan from the talk, the nemesis, a build from a description, what to learn next, and looking at a moment's picture. They were counted under the app alone.

## The game's side (done, CCODE-1135)

`docs/agents/tasks.json` is generated from the game's own code and refreshed by CI with the other generated docs. It lists every model job with:
- its model and answer limit;
- the name a person reads;
- the stage of a turn it belongs to;
- what it takes in and gives out;
- the files that call it.

The suite fails when it is stale, or when a job lacks any of those. Public at:
`https://raw.githubusercontent.com/orkstrtdkaos/Singularity/main/docs/agents/tasks.json`

## The page's side (built 12-18, rating-apps `6dbf8a6`)

Erik said yes on 12-18. The game owns **which jobs exist and what each runs on**; the page owns **its judgement** (what a job needs, which model it advises).

1. **The page reads the game's list every hour** (`claude-ask`'s :07 run), not just in the morning. A job the game adds or moves reaches the page within the hour.
   - It keeps the last good copy in D1 (`meta.singularity_feed`), and writes only when the list changed.
   - A bad read, or a list that isn't one, changes nothing.
   - The page's own "check now" reads it too.
2. **`APPS.singularity.tasks` is built from the list**, keeping the page's judgement:
   - **a job in both** (33 today): the page's needs as before, with `current` set to the game's model;
   - **a job only in the game's list** (5 today: the plan from the talk, the nemesis, a build from a description, what to learn next, looking at a moment): its name, what it gives, the game's model, "Needs not set yet", no advice and auto off. Nothing moves it until someone sets its needs on the page, and then the advice appears;
   - **a job only on the page** (`chronicle-compress`): "(the game no longer calls this)", with no advice and no auto moves.
3. **Not done: a line naming the game's model when the page moves a job.** Each card already says "Using X" and why: "the app's own choice" when the game decides, "your choice for this task" when the page does. Naming the game's model beside that is a change to the page itself (`feedback/public/models.html`).

Tests: `ask/test/feed.test.mjs` (5), and `runs.test.mjs` is still green (12).

**A push to rating-apps `main` is a deploy.** A Cloudflare build ("Deploy main") runs `wrangler deploy -c ask/wrangler.toml` about a minute later. That is how this went live (16:51 UTC), and how Aevi's door rows went live on 12-17.

✅ **Seen live 12-18 17:09 UTC:** the 17:07 run stored the game's list in the page's settings: 38 jobs, with the plan from the talk, the nemesis and what to learn next on Haiku, and a build from a description on Sonnet.

After this, adding a job to the game means one row in its model table, plus its name and its line in the agents list. The suite names anything missing. The page picks the job up the next morning on its own.

## A trial from the page

`describe-build` stays on Sonnet. The page can move that one job to Haiku without a release of the game, so it can be tried there first and judged in play.
