/* ENCOUNTERS AS FRONTS: a playable prototype. Aevi, 2026-12-18. Pure: no page, no clock, dice from a seed.
   One set of rules, two scenes. Three fronts each: BLOOD (theirs and yours), NERVE (theirs), and a PRIZE that is a tug between you.
   A card has a ROLE (the rule it follows) and a scene gives it a name, a craft and its words. Numbers are a first guess; sim.mjs plays them. */
const RULES = { hurtMax: 3, nerveMax: 5, prizeWin: 2, rounds: 6, readSure: 90, allyHurtMax: 2, repeat: 20 };
const SCENES = {
  stair: {
    id: "stair", title: "The knife on the stair", scale: "One against one, with friends at your back",
    you: "Vell Saumblau", youAre: "a truth-teller of the Verists, level 13. No fighter.", energy: 192, foe: "Hollin Marsk", foeIs: "the thin man in the grey coat, paid to bring back one page",
    fronts: { foeHurt: "His blood", youHurt: "Your blood", nerve: "His nerve", prize: "The night book", prizeYours: "safe with Tor", prizeTheirs: "in his hands" },
    stakes: "He wants the page for hook nineteen. You want it read before the whole Council. He was told this would be easy.",
    open: ["Under the stair the air smells of wick and brass. Tor Sheer has the night book open on its chain, and hook nineteen is empty.",
           "A man in a grey coat comes off the bottom step with a knife held low. \"That page comes with me,\" he says, and he is already moving.",
           "Quill is at your shoulder with his notes. Hessa fills the arch. Corv has a coil of line in one hand and nothing in the other."],
    read: { craft: "Plain Seeing", cost: 6, title: "Read him first" },
    intents: {
      cut:   { plain: "He means to cut you.", hint: "He is coming for you, or for the book." },
      grab:  { plain: "He means to snatch the night book.", hint: "He is coming for you, or for the book." },
      feint: { plain: "The knife is a feint. He is going for the book.", hint: "He is coming for you. It looks like the knife." },
      press: { plain: "He means to put the knife to Tor's collar and trade him for the page.", hint: "His eyes keep going to Tor." },
      bolt:  { plain: "He has had enough. He is going for the stair.", hint: "He has stopped looking at the book." } },
    cards: {
      word:   { title: "Say the thing he can't bear", craft: "Unbearable Word", family: "INFLUENCE", energy: 12, base: 60, say: "His nerve +2 if it lands, +1 if it half lands. It does not stop his hand." },
      ground: { title: "Stand on what is so", craft: "True Ground", family: "PROTECT", energy: 8, base: 85, say: "Stops a cut, and a man who swings at nothing loses heart: his nerve +1. No use if he isn't coming for you." },
      book:   { title: "Get the book to Tor", craft: null, family: "MOVE", energy: 0, base: 65, say: "The night book +1. If he is reaching for it too, the quicker hand has it." },
      weight: { title: "Lay the weight of it on him", craft: "Weight of Truth", family: "INFLUENCE", energy: 10, base: 70, say: "His nerve +1, and your next card is 20 likelier." },
      strip:  { title: "Strip the lie off him", craft: "Stripped Bare", family: "KNOW", energy: 10, base: 55, say: "If he is feinting, the feint dies and his nerve +2. Otherwise his nerve +1 if it lands." },
      close:  { title: "Close with him", craft: null, family: "HARM", energy: 0, base: 35, say: "His blood +1 if it lands. If it fails while he is cutting, it is worse for you." } },
    helpers: {
      quill: { name: "Quill", role: "boost", family: "INFLUENCE", uses: 2, does: "reads the man's own words back from his notes", short: "Your truth-telling is 20 likelier and lands one harder" },
      hessa: { name: "Hessa Dunmarrow", role: "block", uses: 2, does: "crowds him off the lectern", short: "He can't reach the book or Tor this round" },
      corv:  { name: "Corv Quarrie", role: "soak", uses: 1, does: "steps into the knife's way", short: "A cut lands on Corv, not you. He is out after." } },
    pairs: {
      "read+word": { name: "The Named Thing", say: "You see what he is hiding and say that. 25 likelier, and his nerve +3 if it lands." },
      "read+ground": { name: "Seen Coming", say: "You guard the thing he is really doing, whatever it is, and take the edge." },
      "read+book": { name: "Before He Moves", say: "The book is off the lectern before his hand arrives." },
      "read+strip": { name: "The Lie, Named", say: "20 likelier." },
      "quill+word": { name: "Read Back", say: "Quill reads his words back while you say what they mean." }, "quill+weight": { name: "Read Back", say: "Quill reads his words back while you lean on them." } },
    t: { cutGuard: "He cuts at where you were standing, and there is nothing there. His nerve +1.", cutSoak: "The knife meant for you opens Corv's forearm. Corv is out of this.", cut: "He cuts you.",
         braced: "You braced for a knife that never came.", takeBlock: "He goes for the book and Hessa is simply in the way.", takeLost: "He reaches for the book and it is already in Tor's arms.", takeTie: "You both have a hand on the night book. Nobody has it.", take: "His hand closes on the night book.",
         pressBlock: "He starts for Tor and Hessa walks him back a step.", pressLost: "He turns on Tor, and Tor is already through the far arch with the book.", press: "He has the knife at Tor's collar, and Tor's grip on the book is going.",
         bolt: "He breaks for the stair.", stopped: "Whatever he meant to do, he does not get to do it.", feintDies: "The feint dies in his hand. His nerve +2.",
         turnNerve: "His eyes go to the stair for the first time.", turnBlood: "Your sleeve is wet to the elbow and your hand is not doing what you tell it.", turnLose: "The chain on the night book is at full stretch.", turnWin: "Tor has the book against his chest and is backing toward the far arch." },
    ends: {
      yields: { head: "He yields", text: "The word reaches him before the knife reaches you. He hears it, and the swing goes out of his arm. \"Nobody told me you'd read it already,\" he says, and sits down on the bottom step with his hands open.", keeps: "He remembers you as the one who knew. He will talk." },
      safe:   { head: "The book is out of his reach", text: "Tor is through the far arch with the night book and the door is shut behind him. The man in the grey coat looks at the empty lectern, then at you, and does the arithmetic. He goes up the stair faster than he came down.", keeps: "You have the page. He is still out there, and whoever paid him knows you have it." },
      fled:   { head: "He runs with nothing", text: "He has stopped wanting the page. He goes up the stair two at a time with the knife still in his fist, and nobody in the vault is quick enough to mind.", keeps: "He remembers being afraid of you. That is worth something, and it is not the same as an answer." },
      falls:  { head: "He is down", text: "He folds against the lantern rack and the lanterns ring. The knife goes under the lectern. He is breathing, and he is not getting up.", keeps: "He remembers you as the one who hurt him. The wardens will ask who struck first." },
      broken: { head: "It breaks off", text: "Boots on the stair above, more than one pair. He hears them too. For a breath nobody moves, and then he backs up the steps toward whoever is coming.", keeps: "Nothing is settled. The book is where it was, and now there are more of them." },
      chase:  { head: "He has the page", text: "The chain snaps at the staple. He has the night book under his arm and the stair under his feet, and the vault is suddenly a place you are leaving at a run.", keeps: "The fight is over and the chase begins. The game already knows how to turn one into the other." },
      down:   { head: "You go down", text: "The floor is colder than you expected. The lamp on its hook swings and steadies. Somebody is saying your name.", keeps: "This is where the threshold would be played: your own last act, then Quill, Hessa and Corv each trying, with every chance shown." } },
  },
  ford: {
    id: "ford", title: "The ford at Millbrook", scale: "A band of thirty-three against forty, with you as one figure in it",
    you: "Silas Weir", youAre: "an Ashwarden, level 34, who knows who in a crowd is about to die.", energy: 297, foe: "the Gralloch's reavers", foeIs: "forty on foot, come for the mill's wheel-iron",
    fronts: { foeHurt: "Their line", youHurt: "Your line", nerve: "Their will", prize: "The ford", prizeYours: "held by the Fellowship", prizeTheirs: "crossed" },
    stakes: "They want the wheel-iron out of the mill. You hold the Fulling Yard on a promise that the wheel is mended by midsummer. The ford is the only way across.",
    open: ["Word comes down the lane before the men do: forty of the Gralloch's reavers, on foot, wanting the wheel-iron.",
           "The Fellowship of the Fell Pell stands in the shallows, thirty-three with bill-hooks and forge hammers. Pell Ran Marsh is at the front with a sledge across her shoulders.",
           "Marrow sits on the mill's ridge-pole where it can see the whole of it, and is far too calm."],
    read: { craft: "Undying Ledger", cost: 10, title: "Read them first", owned: "A braid Silas earned: Deathsense with Order-Sense" },
    intents: {
      cut:   { plain: "They mean to charge your centre.", hint: "They are bunching. It is the centre, or the ford's edge." },
      grab:  { plain: "They mean to rush the shallow edge of the ford.", hint: "They are bunching. It is the centre, or the ford's edge." },
      feint: { plain: "The charge is false. It is meant to pull you off the ford.", hint: "They are coming at the centre. It looks like a charge." },
      press: { plain: "A dozen are peeling off upstream to cross at the weir and reach the mill.", hint: "Their rear ranks keep looking upstream." },
      bolt:  { plain: "They have had enough. They are going to break.", hint: "Their captain has stopped shouting." } },
    cards: {
      word:   { title: "Tell them how each of them ends", craft: "Palework", family: "INFLUENCE", energy: 16, base: 60, say: "Their will +2 if it lands, +1 if it half lands. It does not stop their charge." },
      ground: { title: "Hold the line: nothing passes", craft: "You Shall Not Pass", family: "PROTECT", energy: 14, base: 85, say: "Stops a charge on the centre, and a charge that breaks on nothing costs them: their will +1. No use if they aren't coming at the centre.", owned: "A braid Silas earned" },
      book:   { title: "Stake the shallows", craft: null, family: "MOVE", energy: 0, base: 65, say: "The ford +1. If they are rushing it too, whoever gets there first has it." },
      weight: { title: "Find the seam in their line", craft: "Order-Sense", family: "KNOW", energy: 8, base: 70, say: "Their will +1, and your next card is 20 likelier." },
      strip:  { title: "Step through shadow behind their captain", craft: "Shadowstep", family: "MOVE", energy: 12, base: 55, say: "If the charge is false, it dies with you at his shoulder: their will +2. Otherwise their will +1 if it lands." },
      close:  { title: "Meet them in the water", craft: "Hunter's Strike", family: "HARM", energy: 6, base: 55, say: "Their line +1 if it lands. If it fails while they are charging, your line pays double." } },
    helpers: {
      marrow: { name: "Marrow", role: "boost", family: "INFLUENCE", uses: 2, does: "drops onto the shoulder of the one who dies first, and looks at him", short: "Your telling is 20 likelier and lands one harder" },
      dara:   { name: "Dara Holt, the Ditch-Mother", role: "block", uses: 2, does: "has her diggers drop the bank they've been cutting all morning", short: "Nobody takes the ford's edge or the weir this round" },
      pell:   { name: "Pell Ran Marsh", role: "soak", uses: 1, does: "takes the front rank on her own sledge", short: "A charge breaks on Pell, not on your line. She is out after." } },
    pairs: {
      "read+word": { name: "Pale Reckoning", say: "You know which of them is about to die, and you tell him. 25 likelier, and their will +3 if it lands.", owned: true },
      "read+ground": { name: "The Declared Threshold", say: "You hold the place they are really coming for, whatever it is, and take the edge.", owned: true },
      "read+book": { name: "Before They Move", say: "The stakes are in the shallows before the first of them is wet." },
      "read+strip": { name: "Death's Purpose", say: "20 likelier.", owned: true },
      "marrow+word": { name: "The Attended End", say: "Marrow shows them who, while you tell them how." } },
    t: { cutGuard: "They come at the centre and it does not give an inch. They go back wet and counting. Their will +1.", cutSoak: "The charge breaks on Pell. The sledge goes round twice and she goes down on one knee in the ford. Pell is out of this.", cut: "They hit your centre and it bends.",
         braced: "You held the centre against a charge that turned away.", takeBlock: "They rush the edge and the bank goes out from under them.", takeLost: "They reach the shallows and find them staked.", takeTie: "The edge of the ford is a brawl in knee-deep water. Nobody holds it.", take: "They have the shallow edge of the ford.",
         pressBlock: "The dozen at the weir find Dara's diggers have opened it. Nobody crosses there.", pressLost: "The dozen come down the far bank and the shallows are already staked against them.", press: "A dozen are across at the weir and running for the mill.",
         bolt: "Their line comes apart from the back.", stopped: "Whatever they meant to do, they do not get to do it.", feintDies: "You are at their captain's shoulder before the false charge is ten paces old. It dies. Their will +2.",
         turnNerve: "Their rear ranks have started looking at the lane behind them.", turnBlood: "There are gaps in the Fellowship's line, and nobody is stepping into them.", turnLose: "There are reavers on your side of the water.", turnWin: "The shallows are staked and the Fellowship is standing on the far bank's edge." },
    ends: {
      yields: { head: "They throw it in", text: "It starts with one man, the one Marrow has been sitting on. He puts his bill-hook down in the water as if it were hot. Then the men either side of him. Their captain shouts once and is not listened to.", keeps: "Forty men go home and say what the Ashwarden at Millbrook told them. That travels further than a battle." },
      safe:   { head: "The ford is yours", text: "The shallows are staked, the bank is cut, and the only way across is through thirty-three people who mean it. The reavers stand on their side of the water and look at it for a long time.", keeps: "The mill is safe today. They are whole, and they know the way here." },
      fled:   { head: "They break", text: "Their line comes apart from the back, the way a seam goes. By the time the front rank knows, it is alone in the water, and then it is not in the water either.", keeps: "A rout can be followed. That would be a chase, at the scale of a band." },
      falls:  { head: "Their line is broken", text: "There is no line left to speak of. Men sit in the shallows holding their arms. The water below the ford runs the wrong colour for a while.", keeps: "The Gralloch will hear that Millbrook kills. Some of the Fellowship will not sleep well either." },
      broken: { head: "The light goes", text: "Nobody has the ford and nobody has given it up when the light goes. They draw off to their fires and you to yours. It will be here in the morning.", keeps: "A second day. The Fellowship is blooded now, which is a thing the game already tracks." },
      chase:  { head: "They are across", text: "They are over the ford and into the lane, and the mill is two hundred paces behind your line. The fight for the crossing is over. The fight for the wheel-iron is a race.", keeps: "The scene changes kind: from holding ground to a chase toward the mill." },
      down:   { head: "Your line breaks", text: "The Fellowship gives, all at once, the way a bank gives. You are one man in a crowd going backwards.", keeps: "The band is broken. What happens to Silas himself is the going-down table's to say, one figure among them." } },
  },
};

/* ---- SECOND PASS (Erik, 19:47): reads are contested, a captain holds a band's will, allies act for themselves and call for aid, and a foe words don't reach. ---- */
const ALLY = (name, own, ownSay, p, order, orderSay, uses, more) => Object.assign({ name, own, ownSay, p, order, orderSay, uses }, more || {});
Object.assign(SCENES.stair, {
  conceal: 15, readBase: 75, readerAlly: "quill",
  allies: {
    quill: ALLY("Quill", "study", "keeps his notes open at your shoulder: your read is 15 likelier while he stands", 0, "boost", "Read his own words back: your telling is 20 likelier and lands one harder", 2, { does: "reads the man's own words back from his notes" }),
    hessa: ALLY("Hessa Dunmarrow", "strike", "means to close with him herself", 50, "block", "Crowd him off the lectern: he can't reach the book or Tor this round", 2, { does: "crowds him off the lectern" }),
    corv:  ALLY("Corv Quarrie", "guard", "is watching the knife hand, ready to step in for whoever it goes for", 40, "soak", "Step in for certain: the cut lands on Corv", 2, { does: "steps into the knife's way" }) },
});
delete SCENES.stair.helpers;
Object.assign(SCENES.ford, {
  conceal: 10, readBase: 80, readerAlly: "marrow", foeHurtMax: 7,
  captain: { name: "their captain, Orrin Gralloch-sworn", holds: "While he stands, their will cannot fill, and he talks one step of it back each round.", rally: 60,
    cutOff: "You are between the captain and his men. For two rounds nobody is telling them to stand.", back: "The captain has fought his way back to his front rank.", down: "Their captain is down in the shallows, and every one of them saw it.", rallies: "The captain walks his front rank, naming men. Their will −1.", cap: "Their will would have broken there. The captain's voice holds it one step short." },
  allies: {
    marrow: ALLY("Marrow", "study", "watches from the ridge-pole: your read is 15 likelier while it does", 0, "boost", "Sit on the one who dies first: your telling is 20 likelier and lands one harder", 2, { does: "drops onto the shoulder of the one who dies first, and looks at him" }),
    pell:   ALLY("Pell Ran Marsh", "strike", "means to break their front rank with the sledge", 55, "captain", "Go for their captain: 45 in 100 to put him down", 3, { does: "goes through their front rank for the captain" }),
    dara:   ALLY("Dara Holt, the Ditch-Mother", "hold", "has her diggers shoring the shallow edge", 55, "block", "Drop the bank for certain: nobody takes the ford's edge or the weir this round", 2, { does: "has her diggers drop the bank they've been cutting all morning" }) },
});
delete SCENES.ford.helpers;
SCENES.ford.cards.strip.say = "Cuts their captain off from his men for two rounds, if it lands or half lands. If the charge is false, it dies as well: their will +2.";
SCENES.ford.pairs["marrow+word"] = { name: "The Attended End", say: "Marrow shows them who, while you tell them how." };
SCENES.stair.pairs["quill+word"] = SCENES.stair.pairs["quill+word"]; 
/* A foe that words do not reach. The creature is a sample of mine, not from the bestiary. */
SCENES.drake = {
  id: "drake", title: "The thing in the culvert", scale: "A beast that does not care what is true",
  you: "Vell Saumblau", youAre: "a truth-teller of the Verists, level 13. Her words do nothing here.", energy: 192, foe: "a culvert-drake", foeIs: "long, wet and hungry, and it has no opinion about honesty",
  deaf: true, foeHurtMax: 5, conceal: 0, readBase: 80, readerAlly: "quill",
  fronts: { foeHurt: "Its blood", youHurt: "Your blood", nerve: "Its hunger, spent", prize: "The way out", prizeYours: "the stair is clear", prizeTheirs: "it is between you and the stair" },
  stakes: "It wants to eat. You want everyone up the stair. Nothing you can say will change its mind: a beast gives up only when it is hurt.",
  open: ["The water in the culvert stands up.", "It is longer than the cart and it unfolds toward the lamp. Hessa already has the boat-hook off the wall.", "You open your mouth to tell it what it is, and understand that it will not matter."],
  read: { craft: "Plain Seeing", cost: 6, title: "Read it first" },
  intents: {
    cut:   { plain: "It is going to strike at {T}.", hint: "It is coiling. It will strike at someone." },
    grab:  { plain: "It is sliding to put itself across the foot of the stair.", hint: "It is moving, low, along the wall." },
    feint: { plain: "The lunge is a feint. It is going for the stair.", hint: "It is coiling. It will strike at someone." },
    press: { plain: "It is going for the lamp, to have you in the dark.", hint: "Its head keeps turning to the light." },
    bolt:  { plain: "It has had enough. It is going back into the water.", hint: "It has stopped advancing." } },
  cards: {
    word:   { title: "Tell it what it is", craft: "Unbearable Word", family: "INFLUENCE", energy: 12, base: 60, say: "It does not hear you. This does nothing here." },
    ground: { title: "Stand between it and them", craft: "True Ground", family: "PROTECT", energy: 8, base: 80, say: "Stops its strike on you. If you have read it, on whoever it is really going for." },
    book:   { title: "Get everyone to the stair", craft: null, family: "MOVE", energy: 0, base: 60, say: "The way out +1. If it is going there too, the quicker has it." },
    weight: { title: "Show Hessa where it is soft", craft: "Plain Seeing", family: "KNOW", energy: 6, base: 75, say: "Everyone on your side is 20 likelier this round, and your next card too. This is how a truth-teller fights a beast." },
    strip:  { title: "Call the feint", craft: "Stripped Bare", family: "KNOW", energy: 10, base: 60, say: "If the lunge is a feint, nobody falls for it and Hessa gets a free blow. Otherwise nothing." },
    close:  { title: "Go at it yourself", craft: null, family: "HARM", energy: 0, base: 25, say: "Its blood +1 if it lands. If it fails while it is striking at you, it is worse." } },
  allies: {
    quill: ALLY("Quill", "study", "holds the lamp high: your read is 15 likelier while he stands", 0, "block", "Keep the lamp out of its reach and the stair lit: it takes neither this round", 2, { does: "backs up the stair with the lamp held over his head" }),
    hessa: ALLY("Hessa Dunmarrow", "strike", "means to put the boat-hook in it", 50, "strike2", "Commit: 70 in 100 to hurt it, and she is the one it turns on next", 3, { does: "goes in with the boat-hook two-handed" }),
    corv:  ALLY("Corv Quarrie", "guard", "is ready to haul whoever it goes for out of the way", 40, "soak", "Take it for certain: the strike lands on Corv", 2, { does: "puts himself in front" }) },
  pairs: { "read+ground": { name: "Seen Coming", say: "You guard whoever it is really going for." }, "read+book": { name: "Before It Moves", say: "Everyone is on the stair before it gets there." }, "read+weight": { name: "The Soft Place", say: "You have seen exactly where. 15 likelier." }, "read+strip": { name: "The Lie, Named", say: "20 likelier." } },
  t: { cutGuard: "It strikes at empty stone. Hessa gets a blow in as it recoils.", cutSoak: "It takes Corv across the shoulder and shakes him.", cut: "It strikes.", braced: "You braced for a strike that never came.", takeBlock: "It goes for the stair and Quill's lamp is in its face.", takeLost: "It reaches the foot of the stair and you are all already on it.", takeTie: "You and it reach the foot of the stair together. Nobody has it.", take: "It is across the foot of the stair.",
       pressBlock: "It snaps at the lamp and Quill has it out of reach.", pressLost: "It goes for the lamp and the lamp is already halfway up the stair.", press: "The lamp goes over. Half the culvert is dark.", bolt: "It pours back into the water.", stopped: "Whatever it meant to do, it does not get to do it.", feintDies: "You call the feint and nobody moves. Hessa puts the hook in it as it turns.",
       turnNerve: "It is bleeding into the water and it has started to hang back.", turnBlood: "Your arm is open and the lamp looks further away than it was.", turnLose: "It is between you and the stair.", turnWin: "Corv has a foot on the bottom step and a hand out for the next of you." },
  ends: {
    yields: { head: "It has had enough", text: "It hangs in the culvert mouth a moment longer, bleeding, deciding. Then the water closes over it and is only water.", keeps: "It is alive and it knows this place feeds badly. You never once reached it with a word." },
    safe:   { head: "Everyone is up the stair", text: "The door at the stair head takes three of you to shut. Something heavy tries it once from below and then does not try again.", keeps: "Nobody killed it. The culvert is its now, and somebody will have to come back." },
    fled:   { head: "It goes back down", text: "It pours back into the water as fast as it came, and the culvert is only a culvert.", keeps: "It is alive, and hurt, and it will remember the boat-hook." },
    falls:  { head: "It is dead", text: "It takes a long time to stop moving. Hessa stands on its neck until it does.", keeps: "Hessa killed it and everyone saw. Your part was telling her where." },
    broken: { head: "Stand-off", text: "It will not come on and it will not go. You back up the stair one step at a time with the lamp between you.", keeps: "Nothing is settled. It still wants what it wanted." },
    chase:  { head: "It has the stair", text: "It lies across the bottom step like a dropped rope, and the only other way out is the water it came from.", keeps: "The fight is over and the escape begins: a hazard to cross, in the game's own terms." },
    down:   { head: "You go down", text: "Cold water, and the lamp very small. Somebody has you by the collar.", keeps: "The threshold: your own last act, then Quill, Hessa and Corv each trying, with every chance shown." } },
};
function rngFrom(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function newFight(seed = 7, sceneId = "stair") {
  const sc = SCENES[sceneId], s = { seed, scene: sceneId, rnd: rngFrom(seed), round: 1, you: { hurt: 0, energy: sc.energy }, foe: { hurt: 0, nerve: 0 }, prize: 0, edge: 0, read: 0, readTried: false, behind: false,
    allies: Object.fromEntries(Object.entries(sc.allies).map(([k, h]) => [k, { left: h.uses, hurt: 0, out: false }])), captain: sc.captain ? { up: true, cutOff: 0 } : null, threat: null, pairs: {}, log: [], over: null, turned: {} };
  nextIntent(s); return s;
}
const foeMax = (s) => SCENES[s.scene].foeHurtMax || 4;
const standing = (s) => Object.keys(s.allies).filter(k => !s.allies[k].out);
/* THEIR OWN MIND, as a rule. They came for the prize, would rather not be hurt, run when nearly spent, and go for whoever hurt them last. */
function nextIntent(s) {
  const r = s.rnd(), f = s.foe, r2 = s.rnd(), r3 = s.rnd(); let it;
  if (f.nerve >= RULES.nerveMax - 1 || f.hurt >= foeMax(s) - 1) it = r < 0.6 ? "bolt" : "cut";
  else if (s.prize <= -1) it = r < 0.55 ? "grab" : "cut";
  else if (s.prize >= 1) it = r < 0.4 ? "press" : r < 0.75 ? "cut" : "feint";
  else it = r < 0.35 ? "cut" : r < 0.6 ? "grab" : r < 0.82 ? "feint" : "press";
  const al = standing(s); let target = "you";
  if (it === "cut" && al.length) { if (s.threat && !s.allies[s.threat]?.out && r2 < 0.6) target = s.threat; else if (r2 > 0.6) target = al[Math.floor(r3 * al.length)]; }
  s.intent = it; s.target = target; s.read = 0; s.readTried = false; s.decoy = ["cut", "grab", "feint", "press"].filter(x => x !== it)[Math.floor(r3 * 3)];
}
function allyOk(s, h) { return !!(h && s.allies[h] && !s.allies[h].out); }
function canOrder(s, h) { return allyOk(s, h) && s.allies[h].left > 0; }
/* THE READ IS A CONTEST. Their concealment, and a feint above all, resists it. Four results: nothing (and they have the step on you), narrowed to two, plain, plain with an edge. */
function readChance(s) { const sc = SCENES[s.scene]; let p = sc.readBase - (sc.conceal || 0) - (s.intent === "feint" ? 15 : 0) + (allyOk(s, sc.readerAlly) ? 15 : 0) - s.you.hurt * 5; return Math.max(10, Math.min(95, p)); }
function readThem(s) {
  const sc = SCENES[s.scene]; if (s.readTried || s.over || s.you.energy < sc.read.cost) return null; s.readTried = true; s.you.energy -= sc.read.cost;
  const p = readChance(s), roll = Math.floor(s.rnd() * 100) + 1; s.read = roll <= p - 30 ? 3 : roll <= p ? 2 : roll <= p + 20 ? 1 : 0; s.behind = s.read === 0; s.readRoll = { p, roll }; return s.read;
}
function intentLine(s) {
  const sc = SCENES[s.scene], I = sc.intents, name = s.target === "you" ? "you" : sc.allies[s.target].name, fill = (t) => t.replace("{T}", name);
  const call = s.intent === "cut" && s.target !== "you" ? ` ${name} calls out: "On me!"` : "";
  if (s.read >= 2) return { kind: "plain", t: fill(I[s.intent].plain) + (s.intent === "cut" && s.target !== "you" && !I.cut.plain.includes("{T}") ? ` Not at you: at ${name}.` : "") + (s.read === 3 ? " You saw it early: your card is 10 likelier." : "") };
  if (s.read === 1) { const two = s.rnd2 || (s.rnd2 = [s.intent, s.decoy].sort()); return { kind: "partial", t: "You half read it. It is one of two: " + two.map(k => fill(I[k].plain)).join(" Or: ") + call }; }
  if (s.readTried) return { kind: "fail", t: "You could not read it, and it cost you the step: your card is 10 less likely. " + fill(I[s.intent].hint) + call };
  return { kind: "hint", t: fill(I[s.intent].hint) + call };
}
function chanceOf(s, cardId, order) {
  const sc = SCENES[s.scene], c = sc.cards[cardId], o = canOrder(s, order) ? sc.allies[order].order : null, R = s.read >= 2; let p = c.base + (s.edge ? 20 : 0);
  if (R && cardId === "word") p += 25; if (R && cardId === "strip") p += 20; if (R && cardId === "weight" && sc.pairs["read+weight"]) p += 15; if (R && (cardId === "book" || cardId === "ground")) p = Math.max(p, RULES.readSure);
  if (o === "boost" && (cardId === "word" || cardId === "weight")) p += 20;
  if (s.read === 3) p += 10; if (s.behind) p -= 10; if (s.lastCard === cardId) p -= RULES.repeat; p += s.foe.hurt * 4 - s.you.hurt * 5;
  return Math.max(5, Math.min(95, Math.round(p)));
}
const WORDS = (p) => p >= 85 ? "near certain" : p >= 68 ? "likely" : p >= 50 ? "better than even" : p >= 35 ? "against you" : "a long shot";
function pairsFor(s, cardId, order) {
  const sc = SCENES[s.scene], out = []; if (s.read >= 2 && sc.pairs["read+" + cardId]) out.push("read+" + cardId);
  if (canOrder(s, order) && sc.allies[order].order === "boost" && sc.pairs[order + "+" + cardId]) out.push(order + "+" + cardId); return out;
}
/* ONE ROUND: your people act for themselves unless you ask one for something else; then your card; then theirs. */
function playRound(s, cardId, order = null) {
  if (s.over) return [];
  const sc = SCENES[s.scene], c = sc.cards[cardId], it = s.intent, T = sc.t, F = sc.fronts, lines = [], o = canOrder(s, order) ? order : null, O = o ? sc.allies[o] : null, R = s.read >= 2;
  if (s.you.energy < c.energy) return [{ k: "no", t: "You haven't the energy for that." }];
  const p = chanceOf(s, cardId, o), pairs = pairsFor(s, cardId, o), wasRead = s.read, hadEdge = s.edge;
  s.you.energy -= c.energy; if (o) s.allies[o].left--;
  const d100 = () => Math.floor(s.rnd() * 100) + 1, roll = d100(), deg = roll <= p - 30 ? "full" : roll <= p ? "lands" : roll <= p + 15 ? "half" : "fails", hit = deg === "full" || deg === "lands";
  for (const k of pairs) s.pairs[k] = (s.pairs[k] || 0) + 1; s.edge = 0; s.behind = false; s.lastCard = cardId;
  let stopped = false, guardYou = false, guardAll = false, race = null, blocked = false, soaker = null, allyGuard = null, show = 0; const cap = s.captain, capHolds = () => cap && cap.up && cap.cutOff <= 0;
  const nerve = (n, who) => { if (n <= 0) return; if (sc.deaf && who !== "blood") return;
    let to = s.foe.nerve + n; if (capHolds() && to >= RULES.nerveMax) { to = RULES.nerveMax - 1; lines.push({ k: "cap", t: cap.cap }); }
    if (to > s.foe.nerve) { lines.push({ k: "front", t: `${who && who !== "blood" ? who + ": " : ""}${F.nerve} +${to - s.foe.nerve}.` }); s.foe.nerve = to; } };
  const bleed = (n, who) => { s.foe.hurt += n; lines.push({ k: "front", t: `${who}: ${F.foeHurt} +${n}.` }); if (sc.deaf) nerve(n, "blood"); };
  /* your card first, so that showing the way helps the people who act after you */
  lines.push({ k: "you", t: `${c.title}${c.craft ? " (" + c.craft + ")" : ""}: ${WORDS(p)}, ${p} in 100. Rolled ${roll}: ${deg === "full" ? "it lands hard" : deg === "lands" ? "it lands" : deg === "half" ? "it half lands" : "it fails"}.` });
  for (const k of pairs) lines.push({ k: "pair", t: sc.pairs[k].owned ? `A braid you already own: ${sc.pairs[k].name}.` : `A pair: ${sc.pairs[k].name}. Used ${s.pairs[k]} of the 5 times that make it a braid.` });
  const boost = O && O.order === "boost";
  if (cardId === "word") { if (sc.deaf) lines.push({ k: "him", t: "It does not hear you." }); else nerve((hit ? (R ? 3 : 2) : deg === "half" ? 1 : 0) + (hit && boost ? 1 : 0)); }
  if (cardId === "weight" && hit) { if (!sc.deaf) nerve(1 + (boost ? 1 : 0)); s.edge = 1; show = 20; lines.push({ k: "front", t: "Everyone on your side is likelier this round, and your next card too." }); }
  if (cardId === "strip") { const ok = deg !== "fails";
    if (cap && cap.up && ok) { cap.cutOff = 2; lines.push({ k: "front", t: cap.cutOff && cap.cutOff === 2 ? sc.captain.cutOff : "" }); }
    if (it === "feint" && ok) { stopped = true; lines.push({ k: "front", t: T.feintDies }); if (sc.deaf) bleed(1, "Hessa"); else nerve(2); } else if (hit && !cap && !sc.deaf) nerve(1); }
  if (cardId === "ground") { guardYou = deg !== "fails"; guardAll = guardYou && R; if (guardAll) s.edge = 1; }
  if (cardId === "book") race = hit ? "you" : deg === "half" ? "nobody" : "them";
  if (cardId === "close" && hit) bleed(1, "You");
  /* your people */
  for (const k of standing(s)) { const A = sc.allies[k], act = k === o ? A.order : A.own, pp = Math.min(95, (A.p || 0) + show), r = d100();
    if (k === o) lines.push({ k: "ally", t: `You ask ${A.name}: ${A.name} ${A.does}.` });
    if (act === "strike" || act === "strike2") { const q = act === "strike2" ? Math.min(95, 70 + show) : pp; if (r <= q) { bleed(1, A.name); s.threat = k; } else lines.push({ k: "ally", t: `${A.name} goes in and does not land it.` }); if (act === "strike2") s.threat = k; }
    else if (act === "captain") { if (cap && cap.up && r <= Math.min(95, 45 + show + (cap.cutOff > 0 ? 25 : 0))) { cap.up = false; lines.push({ k: "front", t: sc.captain.down }); nerve(1); } else lines.push({ k: "ally", t: `${A.name} cannot reach him.` }); s.threat = k; }
    else if (act === "hold") { if (r <= pp) { blocked = true; lines.push({ k: "ally", t: `${A.name} ${A.ownSay.replace(/^has |^is /, "holds: ")}.` }); } }
    else if (act === "block") blocked = true;
    else if (act === "guard") { if (r <= pp) allyGuard = k; }
    else if (act === "soak") soaker = k; }
  /* theirs */
  const tgt = s.target, tName = tgt === "you" ? "you" : sc.allies[tgt].name, hurtAlly = (k, n) => { const a = s.allies[k]; a.hurt += n; if (a.hurt >= RULES.allyHurtMax) { a.out = true; lines.push({ k: "him", t: `${sc.allies[k].name} is out of this.` }); } };
  if (it === "cut" && !stopped) {
    const guarded = tgt === "you" ? guardYou : guardAll;
    if (guarded) { lines.push({ k: "him", t: T.cutGuard }); if (sc.deaf) bleed(1, "Hessa"); else nerve(1); }
    else if (soaker && !s.allies[soaker].out) { lines.push({ k: "him", t: T.cutSoak }); hurtAlly(soaker, 1); }
    else if (allyGuard && allyGuard !== tgt) lines.push({ k: "ally", t: `${sc.allies[allyGuard].name} gets ${tgt === "you" ? "you" : tName} out of the way of it.` });
    else if (tgt === "you") { const n = cardId === "close" && !hit ? 2 : 1; s.you.hurt += n; lines.push({ k: "him", t: `${T.cut} ${F.youHurt} +${n}.` }); }
    else { lines.push({ k: "him", t: `${T.cut} It is ${tName} who takes it${guardYou && !R ? ", while you were guarding yourself" : ""}.` }); hurtAlly(tgt, 1); }
  } else if ((it === "grab" || it === "feint") && !stopped) {
    if (it === "feint" && guardYou && !R) lines.push({ k: "him", t: T.braced });
    if (blocked) lines.push({ k: "him", t: T.takeBlock }); else if (race === "you") lines.push({ k: "him", t: T.takeLost }); else if (race === "nobody") lines.push({ k: "him", t: T.takeTie }); else { s.prize -= 1; lines.push({ k: "him", t: `${T.take} ${F.prize} −1.` }); }
  } else if (it === "press" && !stopped) {
    if (blocked) lines.push({ k: "him", t: T.pressBlock }); else if (race === "you") lines.push({ k: "him", t: T.pressLost }); else { s.prize -= 1; lines.push({ k: "him", t: `${T.press} ${F.prize} −1.` }); }
  } else if (it === "bolt") { lines.push({ k: "him", t: T.bolt }); s.bolted = true; }
  if (race === "you") { s.prize += 1; lines.push({ k: "front", t: `${F.prize} +1.` }); }
  /* the captain: he holds them, and talks a step of it back */
  if (cap && cap.up && !s.bolted) { if (cap.cutOff > 0) { cap.cutOff--; if (cap.cutOff === 0) lines.push({ k: "cap", t: sc.captain.back }); } else if (s.foe.nerve > 0 && d100() <= sc.captain.rally) { s.foe.nerve--; lines.push({ k: "cap", t: sc.captain.rallies }); } }
  const turn = (k, t) => { if (!s.turned[k]) { s.turned[k] = 1; lines.push({ k: "turn", t }); } };
  if (s.you.hurt >= RULES.hurtMax) s.over = "down"; else if (s.foe.nerve >= RULES.nerveMax) s.over = "yields"; else if (s.foe.hurt >= foeMax(s)) s.over = "falls";
  else if (s.bolted) s.over = s.prize < 0 ? "chase" : "fled"; else if (s.prize <= -RULES.prizeWin) s.over = "chase"; else if (s.prize >= RULES.prizeWin) s.over = "safe"; else if (s.round >= RULES.rounds) s.over = "broken";
  s.log.push({ round: s.round, card: cardId, order: o, read: wasRead, intent: it, lines: lines.filter(l => l.t) });
  if (!s.over) {
    if (s.foe.nerve >= RULES.nerveMax - 1) turn("nerve", T.turnNerve); if (s.you.hurt >= 3) turn("blood", T.turnBlood); if (s.prize <= -1) turn("lose", T.turnLose); if (s.prize >= 1) turn("win", T.turnWin);
    s.round++; s.rnd2 = null; nextIntent(s);
  }
  return lines;
}
if (typeof module !== "undefined") module.exports = { RULES, SCENES, newFight, playRound, readThem, readChance, intentLine, foeMax, chanceOf, WORDS, pairsFor, allyOk, canOrder, standing };
