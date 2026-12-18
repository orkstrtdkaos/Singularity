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

## The page's side (to do, in the rating-apps repo)

The game owns **which jobs exist and what each runs on**. The page owns **its judgement**: what a job needs, and which model it advises.

1. **Read the feed** with the page's morning cron (it already reads the model lists then). Keep the last good copy in D1 (`meta`), so a bad fetch changes nothing.
2. **Build `APPS.singularity.tasks` from the feed**, keeping the page's own judgement:
   - **a job in both:** the page's `needs` (quality, speed, cost, use) as now, with `current` set to the feed's model;
   - **a job only in the feed:** shown with its name and what it gives, `current` from the feed, and "needs not set yet" in place of advice until someone sets them;
   - **a job only on the page** (today `chronicle-compress`): shown as "the game no longer calls this" and left out of the advice.
3. **Show both on each row:** the model the game sets, and any setting on the page that moves it. Then it is plain when the page, not the game, decides.

After this, adding a job to the game means one row in its model table, plus its name and its line in the agents list. The suite names anything missing. The page picks the job up the next morning on its own.

## A trial from the page

`describe-build` stays on Sonnet. The page can move that one job to Haiku without a release of the game, so it can be tried there first and judged in play.
