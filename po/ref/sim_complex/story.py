"""Scripted answers, written by hand by Aevi as the stand-in storyteller. Each telling carries the changes one complex beat needs."""
CH = lambda label, **k: {"label": label, "attribute": "mental", "subAttribute": "insight", "axes": {}, "difficulty": "normal", "against": None, "intentTags": ["investigate"],
                         "abilityId": None, "spend": "standard", "energyCost": None, "trivial": False, "ownWork": None, "encounterId": None, "doneBy": None, "askInDoubt": False,
                         "emergenceId": None, "from": None, "says": None, **k}
SCENE = lambda setting, people, objects, threads: {"setting": setting, "room": None, "npcsPresent": [{"name": n, "state": s} for n, s in people], "objects": objects, "threads": threads}

T_NEW = {
 "narration": ("The lamp at the foot of the stair is being trimmed by a woman you have not seen before, broad in the shoulder, a ring of brass tally-keys at her belt. "
               "\"Marit Oskane Vey,\" she says without looking up. \"I keep the lamps on this terrace, and I keep the count of who comes down after dark.\"\n\n"
               "You ask who sent for the lantern. She weighs you, then the blue-stained cuff of your sleeve, and holds out her palm. Two coin buys the answer, and you pay it. "
               "\"Nobody sent. It was signed out from the Undercroft of Counted Lamps, under this stair, and the hand in the book is not a warden's.\"\n\n"
               "She takes a small brass key off the ring and puts it in your hand. \"Ask the tollhand at the vault door for the night book. Tell him Marit counts it against her own name.\" "
               "Ilse watches the key change hands and says nothing at all."),
 "sceneSummary": "Marit Oskane Vey, the terrace's lamp-warden, sold Vell the answer for two coin: the lantern was signed out of the Undercroft of Counted Lamps in a hand that isn't a warden's. She gave Vell a brass tally-key.",
 "choices": [CH("Go down under the stair to the Undercroft of Counted Lamps"), CH("Ask Marit whose hand she thinks it is", attribute="social", subAttribute="rapport"), CH("Show Ilse the key and watch her face")],
 "deeds": [{"description": "Paid the lamp-warden her price and took her key in front of the wardens", "tags": ["honest-dealing"], "weight": 1, "communityId": "valley.harmonic_heights"}],
 "characterDeltas": {"health": 0, "energy": 0, "xp": 15, "inventoryAdd": [{"name": "Marit's brass tally-key", "kind": "quest", "description": "A small brass key off the lamp-warden's ring. It opens the night book's chain in the Undercroft of Counted Lamps."}]},
 "ledgerEvents": [], 
 "questUpdates": [{"op": "start", "questId": "the-hand-in-the-night-book", "title": "The Hand in the Night Book", "summary": "Find whose hand signed the lantern out of the Undercroft of Counted Lamps.", "giver": "Marit Oskane Vey", "place": "Harmonic Heights — Lower Terrace", "note": "Marit gave a key and her name to count it against.", "xpReward": 40}],
 "scene": SCENE("At the foot of the terrace stair in lamplight, evening, a cold wind off the drop.", [("Marit Oskane Vey", "trimming the stair lamp, watching you"), ("Ilse Corvane Hathe", "silent, watching the key"), ("Quill", "at your shoulder")], ["the stair lamp", "Marit's ring of tally-keys"], ["whose hand signed the lantern out of the Undercroft"]),
 "npcUpdates": [{"op": "meet", "npcId": "marit-oskane-vey", "here": True, "name": "Marit Oskane Vey", "role": "lamp-warden of the Lower Terrace", "gender": "female",
                 "appearance": "A broad-shouldered woman of about fifty in an oiled wool coat, grey hair in a short plait, a ring of brass tally-keys at her belt, lamp-black on her fingers.",
                 "description": "Keeps the terrace lamps and the count of who comes down after dark.", "note": "Sold you the answer for two coin and gave you a key.", "wants": "her count to come out right", "didSeen": ["lamp-trimming", "keeping the night count"],
                 "learned": ["You paid her price without haggling."], "statusNote": "At the stair lamp."},
                {"op": "update", "npcId": "ilse-corvane-hathe", "here": True, "note": "Watched Marit hand you the key and said nothing.", "statusNote": "Silent by the stair."}],
 "factUpdates": [{"op": "add", "text": "The lantern was signed out of the Undercroft of Counted Lamps in a hand that is not a warden's."}, {"op": "add", "text": "Marit Oskane Vey gave Vell a brass tally-key and said to count the night book against her own name."}],
 "placeUpdates": [{"note": "Marit Oskane Vey keeps the lamp at the foot of the terrace stair.", "subPlace": {"name": "the Undercroft of Counted Lamps", "parent": "harmonic_heights_terrace", "note": "A counting-vault under the terrace stair where lanterns are signed out in a night book.", "visited": False}}],
 "codexUpdates": [{"topic": "marit-oskane-vey", "label": "Marit Oskane Vey", "kind": "person", "entityId": "marit-oskane-vey", "fact": "The Lower Terrace's lamp-warden; she keeps the count of who comes down after dark.", "links": ["harmonic_heights_terrace"]},
                  {"topic": "undercroft-of-counted-lamps", "label": "The Undercroft of Counted Lamps", "kind": "place", "fact": "A counting-vault under the terrace stair; lanterns are signed out there in a night book.", "links": ["marit-oskane-vey"]}],
 "exchangeOps": [{"op": "pay", "amount": 2, "currency": "coin", "to": "Marit Oskane Vey"}],
 "generateRequest": [{"type": "npc", "hint": "a tollhand at the door of the Undercroft of Counted Lamps", "why": "Marit sends Vell to him for the night book"},
                     {"type": "location", "hint": "a counting-vault under the terrace stair, the Undercroft of Counted Lamps", "why": "the lantern was signed out there"}],
 "sceneEnded": False }

G_NPC = {"schemaVersion": 1, "id": "tor-sheer", "name": "Tor Sheer", "fullName": "Tor Aldous Sheer", "role": "tollhand at the Undercroft of Counted Lamps", "homeLocation": "harmonic_heights_terrace",
         "communityId": "valley.harmonic_heights", "sex": "male", "age": 34, "gender": "man", "pronouns": "he/him", "people": "human", "domains": {"primary": "verist", "secondary": "lattice", "tertiary": "stillhold"},
         "personality": {"warmth": 0.4, "trust": 0.3, "candor": 0.7, "patience": 0.8}, "spectrum": {"chaos_order": 0.6, "mechanical_spiritual": 0.3, "violence_peace": 0.4, "emotional_logical": 0.3},
         "fears": "a night book with a line he cannot account for", "wants": "to hand the book over to the day count with every lantern matched to a name",
         "appearance": "A narrow man of thirty-four in a slate-grey tollhand's apron, ink on his right thumb, a counting-cord of knotted lamp-wick looped twice round his wrist.",
         "voiceHint": "Counts under his breath; answers the question asked and no more.", "knowledge": ["Which lanterns went out after the ninth bell", "That one line in the night book was written with the left hand"],
         "reactsToReputation": {"any": "asks for the key or the name it is counted against", "reliable": "turns the book round so you can read it yourself"},
         "questSeeds": ["A lantern signed out in a hand nobody on the terrace owns"], "gear": ["a tollhand's apron", "the night book on its chain", "a counting-cord of lamp-wick"], "purse": {"coin": 6}}
G_LOC = {"schemaVersion": 1, "id": "undercroft_of_counted_lamps", "name": "The Undercroft of Counted Lamps", "regionId": "the_echo_vale", "communityId": "valley.harmonic_heights", "parentId": "harmonic_heights_terrace", "tier": "site",
         "spectrum": {"chaos_order": 0.7, "mechanical_spiritual": 0.4, "violence_peace": 0.5, "emotional_logical": 0.3}, "tags": ["vault", "records", "lamps", "underground"], "connections": ["harmonic_heights_terrace"],
         "descriptionSeed": "A low vault under the terrace stair where every lantern hangs on a numbered hook and none leaves without a line in the night book.",
         "appearance": "A low barrel-vaulted stone room under a stair, rows of brass lanterns on numbered iron hooks, a chained ledger on a slate lectern, one lamp burning, cold blue-grey stone and warm lamplight.",
         "loreRefs": [], "encounterFlavor": "counting, ledgers, a hand that does not match", "questSeeds": ["An empty hook with a full line beside it"], "poleIntensity": 0.3,
         "npcsHere": ["tor-sheer"]}

T_DOWN = {
 "narration": ("Marit is no warden and no kin to Ilse; she says so herself when you ask, and Ilse's mouth goes thin at being taken for a lamp-trimmer. You go down.\n\n"
               "Under the stair the air is colder and smells of wick and brass. Lanterns hang in rows on numbered hooks. At a slate lectern a narrow man with ink on his thumb looks at the key in your hand before he looks at you. "
               "\"Tor Sheer. Whose name is it counted against?\" You tell him Marit's, and he turns the night book round on its chain.\n\n"
               "Hook nineteen is empty. The line beside it is written with a left hand trying to pass for a right one. Before you can say so, a man in a grey coat comes off the bottom step with a cudgel loose in his fist. "
               "\"That page comes with me,\" he says, and he is already moving."),
 "sceneSummary": "Vell went down to the Undercroft of Counted Lamps and met Tor Sheer, the tollhand. Hook nineteen is empty and its line is in a disguised left hand. The thin man in the grey coat came down the stair with a cudgel to take the page.",
 "choices": [CH("Put yourself between him and the book"), CH("Tell Tor to shut the book and run"), CH("Talk him down", attribute="social", subAttribute="presence")],
 "deeds": [], "characterDeltas": {"health": 0, "energy": 0, "xp": 10}, "ledgerEvents": [], "questUpdates": [{"op": "progress", "questId": "the-hand-in-the-night-book", "note": "Hook nineteen is empty; its line is in a disguised left hand."}],
 "scene": SCENE("Inside the Undercroft of Counted Lamps under the terrace stair: one lamp lit, rows of lanterns on hooks, cold stone.", [("Tor Sheer", "behind the lectern, one hand on the night book"), ("the thin man in the grey coat", "at the foot of the stair with a cudgel"), ("Quill", "behind you")], ["the night book on its chain", "hook nineteen, empty"], ["whose left hand wrote the line for hook nineteen"]),
 "npcUpdates": [{"op": "meet", "npcId": "marit-oskane-vey", "distinctFrom": ["ilse-corvane-hathe"], "here": False, "name": "Marit Oskane Vey", "role": "lamp-warden of the Lower Terrace", "gender": "female",
                 "appearance": "A broad-shouldered woman of about fifty in an oiled wool coat, grey hair in a short plait, a ring of brass tally-keys at her belt, lamp-black on her fingers.", "note": "Not a warden and no kin to Ilse; she keeps the lamps."},
                {"op": "meet", "npcId": "tor-sheer", "here": True, "name": "Tor Aldous Sheer", "role": "tollhand at the Undercroft of Counted Lamps", "gender": "male", "note": "Turned the night book round for you on Marit's name."},
                {"op": "update", "npcId": "thin-man-grey-coat", "here": True, "note": "Came down the stair with a cudgel to take the page for hook nineteen.", "statusNote": "Attacking, in the Undercroft."}],
 "factUpdates": [{"op": "add", "text": "Hook nineteen in the Undercroft of Counted Lamps is empty, and its line in the night book is written in a disguised left hand."}],
 "placeUpdates": [], "codexUpdates": [{"topic": "undercroft-of-counted-lamps", "label": "The Undercroft of Counted Lamps", "kind": "place", "entityId": "undercroft_of_counted_lamps", "fact": "Hook nineteen is empty; its line in the night book is in a disguised left hand.", "links": ["tor-sheer"]}],
 "moveTo": {"location": "undercroft_of_counted_lamps", "why": "down the stair under the terrace"},
 "newEncounter": {"type": "duel", "flavor": "fight", "name": "The Man in the Grey Coat", "setup": "He wants the page for hook nineteen and will break a wrist to get it.", "lethal": False, "strike": False,
                  "opponent": {"name": "the thin man in the grey coat", "health": 4, "threat": 35, "yieldAt": 1, "fleeDifficulty": 15, "pursuit": "never", "tacticTags": ["rush", "feint"]}},
 "sceneEnded": False }

T_AFTER = {
 "narration": ("The word lands before the cudgel does. He hears it, and the swing goes out of his arm; the stick knocks a lantern off its hook and he does not pick it up. \"Nobody told me you'd read it already,\" he says, and sits down on the bottom step with his hands open.\n\n"
               "Tor Sheer shuts the night book and holds it against his chest. Quill is already between the man and the stair. \"He was paid at the Council's side door,\" Quill says. \"I saw the purse.\"\n\n"
               "So the page was wanted by somebody inside the hall, and they will send a second man once this one does not come back. You have the vault, the book, a prisoner, and perhaps a quarter hour. This wants doing in order."),
 "sceneSummary": "The thin man in the grey coat yielded in the Undercroft. Quill says he was paid at the Council's side door. Vell has the night book, a prisoner and little time, and means to plan the next moves in order.",
 "choices": [CH("Question the man on the step"), CH("Carry the book up to Marit"), CH("Bar the vault door", attribute="practical", subAttribute="craft")],
 "deeds": [{"description": "Put down a hired cudgel-man with a true word and left him alive", "tags": ["mercy", "truth"], "weight": 2, "communityId": "valley.harmonic_heights"}],
 "characterDeltas": {"xp": 25}, "ledgerEvents": [], "questUpdates": [{"op": "progress", "questId": "the-hand-in-the-night-book", "note": "The grey-coat man was paid at the Council's side door."}],
 "scene": SCENE("Inside the Undercroft of Counted Lamps; a lantern on the floor, the grey-coat man sitting on the bottom step.", [("Tor Sheer", "holding the shut night book"), ("the thin man in the grey coat", "yielded, sitting on the step"), ("Quill", "between him and the stair")], ["the night book", "a fallen lantern", "the cudgel on the floor"], ["who at the Council's side door paid the grey-coat man"]),
 "npcUpdates": [{"op": "update", "npcId": "thin-man-grey-coat", "here": True, "note": "Yielded in the Undercroft; says nobody told him the page was already read.", "statusNote": "Yielded; sitting on the vault's bottom step."},
                {"op": "update", "npcId": "tor-sheer", "here": True, "note": "Shut the night book and held it to his chest when the cudgel-man came.", "statusNote": "Holding the night book."}],
 "factUpdates": [{"op": "add", "text": "The thin man in the grey coat yielded to Vell in the Undercroft of Counted Lamps and was paid at the Warden Council's side door."}],
 "strikeOps": [], "encounterOps": [{"op": "over", "won": True}],
 "gambitApt": True,
 "gambitOps": {"goal": "Get the night book and the prisoner in front of the whole Council before a second man comes", "steps": [
     {"text": "Bar the vault door with the lantern rack so nobody comes down behind us", "fallback": "Set Hessa on the stair to shout if anyone comes"},
     {"text": "Have Tor copy the line for hook nineteen onto a loose leaf and sign it", "fallback": "Copy it myself in blue and have Tor witness it"},
     {"text": "Walk the grey-coat man up the stair between Quill and Corv and name the side door to the wardens", "fallback": "Send Quill ahead to fetch Marit as a second witness"}]},
 "sceneEnded": False }

T_TIME = {
 "narration": ("You carry the night book up the stair yourself. The Council will not sit on a lamp-warden's word at night, the heavy man in the counting-cap says, and it will not sit tomorrow either: three days, at the ninth bell, the whole table.\n\n"
               "So you wait three days on the Lower Terrace. Marit keeps the grey-coat man in the lamp store with a chain she swears is only for lanterns. Tor copies the line for hook nineteen four times and you read every copy. Quill sleeps badly and says so.\n\n"
               "On the third evening the ninth bell goes and the hall's front door opens for you, not the side one."),
 "sceneSummary": "Vell waited three days on the Lower Terrace for the whole Warden Council to sit. On the third evening the hall's front door opened for her.",
 "choices": [CH("Go in by the front door with the book"), CH("Ask Marit to walk in beside you", attribute="social", subAttribute="rapport"), CH("Read the four copies once more before going in")],
 "deeds": [], "characterDeltas": {"xp": 10}, "ledgerEvents": [], "questUpdates": [{"op": "progress", "questId": "the-hand-in-the-night-book", "note": "The whole Council sits at the ninth bell, three days on."}],
 "scene": SCENE("On the Lower Terrace before the Warden Council's hall, third evening, the front door open and lit.", [("Marit Oskane Vey", "at your side with her keys"), ("Quill", "tired, at your shoulder")], ["the night book", "four copies of the line for hook nineteen"], ["who at the Council's side door paid the grey-coat man"]),
 "npcUpdates": [{"op": "update", "npcId": "marit-oskane-vey", "here": True, "note": "Kept the grey-coat man in the lamp store for three days.", "statusNote": "With you at the hall door."}],
 "factUpdates": [{"op": "add", "text": "The whole Warden Council sat at the ninth bell three days after the fight in the Undercroft, and opened the front door of the hall to Vell."}],
 "timeOps": {"hoursPassed": 72, "why": "three days waiting for the whole Council to sit"},
 "moveTo": {"location": "harmonic_heights_terrace", "why": "up the stair from the Undercroft"},
 "sceneEnded": False }
