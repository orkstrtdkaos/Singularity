# Popups and cards: where each gets its picture and its words, and how to make them one

Aevi (Fable session), 2026-12-18, for Erik and for CCode's review. Nothing here is built.

Erik, 12:32: *"there are a lot of in game popups - and that's good. but I want to make sure that when i click on a place, a person, etc... i get the same picture for that thing and it's description - likely a codex single source... you might want to catalog all the places that make a popup and figure out how to streamline them."* [E]

**The short version.** There are 34 popups (29 built on one shell, 3 craft choosers, the picture viewer and the film's overlay) and about a dozen cards and screens that show a person, place or thing. Names in text already go through one door, which is good. Behind that door, and on the other cards, each surface picks its own picture and writes its own words. One case is proven: **for all 184 places, the card a name link opens asks for a different picture than the map and the place's banner show.** People's pictures are mostly one already. Words are not one anywhere.

Read from the code at commit 39337446f. One experiment was run; everything else is from reading and is marked so.

## 1 · The catalogue

### A · Cards about a thing (what Erik asked about)

| # | Surface | Opens from | Kinds | Picture comes from | Words come from |
|---|---|---|---|---|---|
| A1 | **The name card** (`showWhoIs`) | Any known name in any text on any screen. Names are turned into links after every render by one function (`linkifyKnown`), and one click handler opens the card. | Person, world figure, place, creature, thing, arc, tier, title, codex topic | People: `figurePortrait` (the chosen look, then the world's look, then one drawn on the person's canonical id). Place, creature, thing: its **own** call, built in the card. | `engine/whois.js`. A different recipe for each record that answers: see §2B. |
| A2 | **The codex page** (a screen) | The name card's "Read the codex page" button, when a page exists; the Codex; three other screens jump straight to a page | Person, place, and whatever a topic is | `codexTopImage`: same ladder and same canonical id as A1 for people. For a place, its own call again. | The topic's summary and every fact on it. |
| A3 | **The map's place card** (`placeCardHTML`, `openPlaceCard`) | Selecting a place on a map | Place | `locationImageFor`: chosen, then the world's, then authored, then one drawn for another player. **Shown only once visited.** | The authored description, the last 3 notes from place memory, travel and standing. |
| A4 | **The place's banner in play** (`renderPlay`, `ensureLocationImage`) | Arriving | Place | The same as A3. | The scene. |
| A5 | **The companion panel** (`showCompanionPanel`) | A companion's chip | Companion | `companionPortrait` (shared with A1 and A2). | The companion's own `appearance` line and bond. |
| A6 | **Journal, jobs tab** (`renderJobsTab`) | The journal | Person, place | People: `lookOf` keyed on `whois-<npc id>`, the raw id, with the authored record passed in. Places: `locationImageFor`. | The job's own lines. |
| A7 | **The craft card** (`craftCardFor`) and the three craft choosers (fork, promotion, acquisition) | The Library, level-up | Craft | `ensureAbilityImage`: approved showcase, shared look, authored, then this save's own. | The craft's `description`. |
| A8 | **The item card** (`itemCard`) and the outfit popup | Inventory | Thing | `itemImage`. | The item's `description`. |
| A9 | **Quest detail** (two renderers) | Journal | Quest, its stages and outcomes | `ensureQuestArt`, keyed on the quest and stage. | The quest's own summary lines. |
| A10 | **Arrival and braid moments** (`showPlaceMoment`, `showBraidMoment`, `momentCard`) | The game, on a first | Place, braid | The picture already queued for the moment. | The moment's own words. |
| A11 | **The party roster face** (`rosterFace`) | Party | Another player's character | That character's own portrait address. | Name only. |
| A12 | **The film's figure shot** | The opening | World figure | `figurePortrait`: built on purpose to match A1. | The film's. |
| A13 | **The skill glass** | The Library | People, crafts, places, arcs | Its **own** copy, inside its page: 403 pictures from the day it was built. | Its own copy of the content's words. |
| A14 | **The picture viewer** (`openLightbox`) | Any picture | Any | Whatever was clicked. It is where "draw again" and "keep this look" live. | A caption. |

Not read: how the fight screen shows a foe, and the holdings tab's place pictures.

### B · Popups that ask you to choose or fill something in (22: 21 on the shared shell, and feedback, whose shell I did not read)

Merge two people, make a home, sell from pack, sell gear, vault deposit, raise money, change money, rename a braid, ask to meet up, answer where to meet, invite, band mission, errand, contingent, outfit, add to party, band recruit, band muster, form a legion, leader, legion plan, feedback.

These are forms. They don't describe a thing, so "same picture and words" doesn't apply. What they share with group A is the shell: 29 popups build the same `help-overlay` by hand, each with its own close wiring.

### C · Popups that explain (6; four build the shell themselves, and the roll's breakdown and the vital's detail I did not open)

Help for a control, raw-text help, the roll's breakdown, a vital's detail, your standing here, what's new.

## 2 · What differs

### A · A place has two pictures (proven)

The name card (A1) builds a place's picture itself: it passes the place's name, appearance, description and flavour, and nothing about its people's manner of drawing. The map and banner (A3, A4) go through `locationImageFor`, which first looks for a look you chose, then the world's look, then an authored picture, then one already drawn for another player, and only then draws one, in its people's manner.

**Experiment (12-18):** for each of the 184 places I built both addresses the way each call builds them. **0 of 184 matched.** Example, Bedrock: the card asks for "muted earth tones with teal and gold accents"; the banner asks for "grey stone, ledger-brown, weighted earth". And **34 places have an authored picture that the card does not use**, because the card hands over a copy of the record without it.

The code's own comment on the card says the opposite: "the card shows the SAME picture as the place's banner". It was true when written and stopped being true when the banner learned its people's manner (CCODE-965) and its ladder (CCODE-422, 1137).

**Not run:** the same comparison for creatures and things. The card builds those itself too, beside `noteBeastImage` (which checks a chosen look first) and `itemImage`. I expect the same drift and have not proven it.

### B · A person has one picture and three sets of words

**Picture: mostly one.** The name card, the codex page, the companion panel and the film all go through the same ladder on the same canonical id. That was done deliberately (FL1, CCODE-835) and it holds. Two exceptions:
- The journal's jobs tab keys on the raw id, not the canonical one, and passes the authored record where the card doesn't. For a person with a second name or a merged record it can show a different face. From reading; not run.
- The skill glass shows its own 199 portraits. They were drawn 12-17 as first portraits, which is a different picture from the one the name card settles on.

**Words: whichever record answers first.** Inside the one name card:

| If the person is… | The card says |
|---|---|
| a figure on the world's roster | Title, rung, tradition, role, signature or want, what they're caught up in, whether they died |
| not on the roster but has a codex topic | The **last two** facts on the topic |
| only someone you met | Role, description, a status note, last seen |

The codex page for the same person shows the summary and all the facts. The companion panel shows an `appearance` line the card never shows. So one person can read four ways, and which one you get depends on where you clicked and which list they happen to be in.

### C · Five kinds have no card at all

The ontology names nine kinds of thing. The name card answers for person, place, creature, thing and arc. **Craft, quest, faction and thread** have no entry in it: a craft's name in a telling isn't a link to the craft card, a faction's name opens nothing unless a codex topic happens to exist.

### D · The glass is a second copy of everything

The other session found this morning why the glass's pictures don't reach the game (one list §10): they live inside its page. The same is true of its words. It is the largest surface that doesn't read from the game at all.

### E · Fifteen places ask for a picture directly

`ensureImage` is called from 15 functions in `app.js`. Each call decides what to pass. Every drift above is two of those calls disagreeing.

## 3 · What I'd build: one subject, many views

**One function answers "what is this?" for every kind.** Call it `subjectOf(kind, id)`. It returns the same thing whoever asks:

| Part | What it is | Rule |
|---|---|---|
| Who | The canonical id, kind and name | One id per subject, the one `canonicalPersonId` already finds for people |
| Picture | An address, why it was chosen, and what "draw again" needs | Always the one ladder (`lookFor`): yours, the world's, authored, shared, then drawn. One builder per kind decides what the painter is told. Nobody else calls `ensureImage`. |
| One line | The shortest true description | Authored where there is one; otherwise the codex summary |
| What you know | The facts this character has | From the codex, under the rule `whois.js` already keeps: only what the world recorded and this character could know |
| More | Where the long form is | The codex page |

**Every surface is a view of that.** A row in a list shows the picture small and the one line. A popup shows the picture, the one line and what you know. The codex page is the long form. A surface may add its own part underneath: travel on the map's card, bond on the companion's, the sheet in a fight. It may not replace the picture or the words.

**The codex is the single source for words, as Erik guessed.** Today the codex is one of three sources the name card might read. Under this it is the only place facts about a subject are kept, and the roster's and the met-record's lines become facts on that subject's page, or lines `subjectOf` reads in a fixed order, the same order everywhere.

**One shell for all 34 popups.** A single `popup({ title, body, actions })` with one close rule. Group B and C keep their contents and lose their hand-built wrappers.

**How it fits what's already queued.**
- The knowledge-graph spec (Q65): a subject is a node, and `subjectOf` is the first thing that reads one. The nine kinds in the ontology are the nine kinds of card.
- The shared picture index (one list §10): it becomes the "shared" rung of the one ladder, for every kind.
- The glass as a module (one list §10): it draws subjects, so its pictures and words stop being a copy.

## 4 · The rule the suite would hold

- **One picture.** For a fixture subject of each kind, every surface's picture address is equal. This is my experiment kept as a check; today it fails for places.
- **One door.** The count of direct `ensureImage` calls in `app.js` is written down (15) and may only fall.
- **One set of words.** The name card, the list row and the codex page show the same one line for a fixture person, place and thing.
- **Every kind answers.** Each of the ontology's nine kinds returns a subject or is listed as not having one, with the reason.

## 5 · Order

| | Goal | Size |
|---|---|---|
| (a) | The name card uses the same helper as the map for a place, as the frame for a creature, and as the inventory for a thing. The one-picture check goes in. **✅ CCODE-1141, v2.48.3 · ⬜ not yet seen live** | Small. It fixes what's proven and what's suspected. |
| (b) | `subjectOf` for person and place, and the name card, the map card, the jobs rows and the companion panel drawn from it. **✅ CCODE-1144, v2.48.6 · ⬜ not yet seen live** (the name card and the map card; see the reply) | Medium. |
| (c) | The codex page as the long form of the same subject. One order for a person's words. **✅ CCODE-1168, v2.51.0 · ⬜ not yet seen live** | Medium, and it needs Erik's eye on how a person reads. |
| (d) | Craft, quest, faction and thread get subjects, so their names become links. **✅ CCODE-1168, v2.51.0 · ⬜ not yet seen live** (a thread has none: it is a sentence, and no name stands for it) | Medium. |
| (e) | One popup shell; the 29 hand-built ones moved onto it. **✅ CCODE-1168, v2.51.0 · ⬜ not yet seen live** | Mechanical. |
| (f) | The glass reads subjects. | With its module work. |

## 6 · One thing only Erik can settle

**Should a place you've heard of but not visited show its picture?** Today the map hides the picture until you've stood there, and the name card shows it straight away. Making them one means picking. My lean [A]: hide it until visited, as the map does, unless the place has an authored picture, which is how the world already chose to show it.

**✅ [E] Ruled 2026-12-18 12:59:** *"Yes - show the picture if it exists. that represents what people have in mind when they hear a place described. concur on everything"*

- **An unvisited place shows its picture when one exists.** That overrides my lean above. The map's card stops hiding a picture until you've stood there.
- **My reading of "if it exists" [A]:** a look you chose, the world's, an authored one, or one already drawn for another player all count as existing. Whether a click on a place nobody has a picture of should draw a new one is not settled by this. The name card draws one today and the map does not; I'd keep the name card's behaviour, so every surface draws on first look, and say so here in case that reading is wrong.
- **"Concur on everything"** covers §3 to §5: one subject with many views, the codex as the source of words, one shell, and the order.

## 7 · For CCode's review (please answer in `po/REPLY_ccode_popups.md`)

1. Is (a) as small as I think? The card's own comment says it was meant to match.
2. Does `subjectOf` belong beside `whois.js`, or is it `whois.js` grown up?
3. For a person's words, which order would you fix: roster, then codex, then met-record, as today's branch order, or the codex first?
4. What have I missed in the fight screen and the holdings tab, which I did not read?

## 8 · What I did not check

- The creature and thing pictures, by experiment.
- The jobs-tab face for a person with a merged record.
- The fight screen, the holdings tab, and the family feed's cards.
- Whether any player's save has a chosen place look that the name card is ignoring today. The code says it would.
