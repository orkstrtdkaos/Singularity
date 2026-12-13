# SPEC — The GM as an agent: a lean prompt that looks things up (PROPOSAL, pending Erik's yes)

*Aevi, 2026-12-13 06:55, from Erik:*
> "It seems like we might benefit from an agent in structure. Especially for the GM. This should free it up from the huge prompt and having to remember everything."

## Why

- **The prompt is mostly carried, not used.** Last night's 3-player `party-round` read about **57k tokens** (5.7k fresh, plus 24.7k cache write and 27.5k cache read) to write about 4.2k. Most of that is Tier 2 of `buildTurnContext` (`engine/gm.js`): the world model (location, lore, the people registry, tradition, world events), handed over whole in case it's needed.
- **"Remember everything" fails at the edges anyway.** There were two Corvins until the one-cast fix. A whole night was invented for Vell. A light got renamed. The model had the facts somewhere in 57k tokens and didn't use them.
- **It gets worse with scale.** Six players, their companions and a legion (`SPEC_aevi_shared_table.md`, Addendum 6) can't all be carried.

## The shape

**A lean prompt, always carried:**
- Tier 1, the rules (cached, unchanged);
- Tier 3, the immediate scene;
- the last 3 turns of Tier 4;
- the party block;
- **pre-fetched cards for everyone present or named in the last 3 turns.** The common case needs no tool call.

**Read tools for the long tail.** Each returns a small card, 400 tokens at most:
- `look_person(name)`: who they are, title, what is true of them, disposition toward each member, and the said-and-shown facts about them;
- `look_place(name)`, `look_quest(name)`, `look_lore(topic)` (from the content packs);
- `look_facts(about)`: claims and facts, said or shown, with who said them;
- `look_history(query)`: search the kept tellings (scrollback) and the chronicle;
- `look_member(name)`: a party member's crafts, wants and companions.

**No write tools.** The GM still answers with today's turn JSON (ops, choices, narration). The engine validates and applies it, as now. **Dice, XP, energy and practice stay engine-owned**: roll results arrive as facts, never as a tool.

**One guard:** a person or place the telling *names* that was neither pre-fetched nor looked up gets flagged (`_unlookedNames`). In shadow mode that is a log; later it is a retry, as `voicesPartner` was. This is the "look before you name" rule that stops the next two-Corvin.

**Where it runs:** the tool loop runs in the browser, in `engine/claude.js`, on the player's own key, as calls do now. No backend. Tool calls go in parallel; **3 tool rounds at most**; the lean prompt stays cached.

**Expected:** prompt from about 57k to about 15k; plus 2k to 6k of tool traffic when used; latency about the same or better (less to read, a round or two of looks). Party scale: the Addendum 6 weave call becomes an agent too, looking up each member's beat and front instead of carrying all six.

## Sessions (single goal each)

- **G1, measure.** Log Tier 2's size per block on five real saves (Vell, Halvard, Usnea, Splarf, one family save). Which blocks are big; which ever show up in tellings.
- **G2, shadow mode.** Add the read tools and the loop, with Tier 2 *still in the prompt*. Log which looks the GM makes and which named entities it didn't look up. Nothing changes for players.
- **G3, lean.** Behind `CONTENT.rules.gm.agent`, drop the Tier 2 blocks G1 showed unused, and keep the pre-fetch.
  - *Verify:* the same saved scene told both ways, compared on prompt tokens, latency, named-entity consistency, and Erik's read.
- **G4, the guard.** `_unlookedNames` becomes a retry.
- **G5, the party weave as an agent** (Addendum 6, P2).

**Rollback:** the flag off means today's full-prompt GM. **Tests:** each tool returns at most 400 tokens; the loop stops at 3 rounds; dice never come from the model; the guard flags an unlooked name.

## For Erik

My recommendation is to do G1 and G2 first. They cost players nothing, and they'll show whether the GM actually reaches for what it needs, or still guesses when it could look. If it guesses even with tools, the guard matters more than the tools do.

*Status: proposal, not for building until Erik ratifies.*
