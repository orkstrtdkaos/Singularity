/* ENCOUNTERS AS FRONTS: a playable prototype. Aevi, 2026-12-18. Pure: no page, no clock, dice from a seed.
   One set of rules, two scenes. Three fronts each: BLOOD (theirs and yours), NERVE (theirs), and a PRIZE that is a tug between you.
   A card has a ROLE (the rule it follows) and a scene gives it a name, a craft and its words. Numbers are a first guess; sim.mjs plays them. */
const RULES = { hurtMax: 4, nerveMax: 5, prizeWin: 2, rounds: 5, readSure: 90 };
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
function rngFrom(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function newFight(seed = 7, sceneId = "stair") {
  const sc = SCENES[sceneId], s = { seed, scene: sceneId, rnd: rngFrom(seed), round: 1, you: { hurt: 0, energy: sc.energy }, foe: { hurt: 0, nerve: 0 }, prize: 0, edge: 0, read: false,
    helpers: Object.fromEntries(Object.entries(sc.helpers).map(([k, h]) => [k, { left: h.uses, out: false }])), pairs: {}, log: [], over: null, turned: {} };
  s.intent = pickIntent(s); return s;
}
/* THEIR OWN MIND, as a rule: they came for the prize, would rather not be hurt, and run when their nerve is nearly gone. */
function pickIntent(s) {
  const r = s.rnd(), f = s.foe;
  if (f.nerve >= 4 || f.hurt >= 3) return r < 0.65 ? "bolt" : "cut";
  if (s.prize <= -1) return r < 0.6 ? "grab" : "cut";
  if (s.prize >= 1) return r < 0.45 ? "press" : r < 0.75 ? "cut" : "feint";
  return r < 0.35 ? "cut" : r < 0.6 ? "grab" : r < 0.85 ? "feint" : "press";
}
function helperOk(s, h) { return !!(h && s.helpers[h] && s.helpers[h].left > 0 && !s.helpers[h].out); }
function chanceOf(s, cardId, helper) {
  const sc = SCENES[s.scene], c = sc.cards[cardId], h = helperOk(s, helper) ? sc.helpers[helper] : null; let p = c.base + (s.edge ? 20 : 0);
  if (s.read && cardId === "word") p += 25; if (s.read && cardId === "strip") p += 20; if (s.read && (cardId === "book" || cardId === "ground")) p = Math.max(p, RULES.readSure);
  if (h && h.role === "boost" && (cardId === "word" || cardId === "weight")) p += 20;
  p += s.foe.hurt * 4 - s.you.hurt * 5;
  return Math.max(5, Math.min(95, Math.round(p)));
}
const WORDS = (p) => p >= 85 ? "near certain" : p >= 68 ? "likely" : p >= 50 ? "better than even" : p >= 35 ? "against you" : "a long shot";
function pairsFor(s, cardId, helper) {
  const sc = SCENES[s.scene], out = []; if (s.read && sc.pairs["read+" + cardId]) out.push("read+" + cardId);
  if (helperOk(s, helper) && sc.pairs[helper + "+" + cardId]) out.push(helper + "+" + cardId); return out;
}
function readThem(s) { const c = SCENES[s.scene].read.cost; if (s.read || s.over || s.you.energy < c) return false; s.read = true; s.you.energy -= c; return true; }
/* ONE ROUND: your card, at most one helper, their intent. Returns the round's lines. */
function playRound(s, cardId, helper = null) {
  if (s.over) return [];
  const sc = SCENES[s.scene], c = sc.cards[cardId], it = s.intent, T = sc.t, F = sc.fronts, lines = [], h = helperOk(s, helper) ? helper : null, H = h ? sc.helpers[h] : null;
  if (s.you.energy < c.energy) return [{ k: "no", t: "You haven't the energy for that." }];
  const p = chanceOf(s, cardId, h), pairs = pairsFor(s, cardId, h), wasRead = s.read;
  s.you.energy -= c.energy; if (h) s.helpers[h].left--;
  const roll = Math.floor(s.rnd() * 100) + 1, deg = roll <= p - 30 ? "full" : roll <= p ? "lands" : roll <= p + 15 ? "half" : "fails", hit = deg === "full" || deg === "lands";
  for (const k of pairs) s.pairs[k] = (s.pairs[k] || 0) + 1; s.edge = 0;
  lines.push({ k: "you", t: `${H ? H.name + " " + H.does + ". " : ""}${c.title}${c.craft ? " (" + c.craft + ")" : ""}: ${WORDS(p)}, ${p} in 100. Rolled ${roll}: ${deg === "full" ? "it lands hard" : deg === "lands" ? "it lands" : deg === "half" ? "it half lands" : "it fails"}.` });
  for (const k of pairs) lines.push({ k: "pair", t: sc.pairs[k].owned ? `A braid you already own: ${sc.pairs[k].name}.` : `A pair: ${sc.pairs[k].name}. Used ${s.pairs[k]} of the 5 times that make it a braid.` });
  let stopped = false, guarded = false, race = null; const boost = H && H.role === "boost";
  const nerve = (n, why) => { if (n > 0) { s.foe.nerve += n; lines.push({ k: "front", t: `${why ? why + " " : ""}${F.nerve} +${n}.` }); } };
  if (cardId === "word") nerve((hit ? (wasRead ? 3 : 2) : deg === "half" ? 1 : 0) + (hit && boost ? 1 : 0));
  if (cardId === "weight") { if (hit) { nerve(1 + (boost ? 1 : 0)); s.edge = 1; lines.push({ k: "front", t: "Your next card is likelier." }); } }
  if (cardId === "strip") { if (it === "feint" && deg !== "fails") { s.foe.nerve += 2; stopped = true; lines.push({ k: "front", t: T.feintDies }); } else if (hit) nerve(1); }
  if (cardId === "ground") { guarded = deg !== "fails"; if (wasRead && guarded) { stopped = it !== "bolt"; s.edge = 1; if (it === "cut") { s.foe.nerve += 1; lines.push({ k: "him", t: T.cutGuard }); } } }
  if (cardId === "book") race = hit ? "you" : deg === "half" ? "nobody" : "them";
  if (cardId === "close" && hit) { s.foe.hurt += 1; lines.push({ k: "front", t: `${F.foeHurt} +1.` }); }
  const block = H && H.role === "block", soak = H && H.role === "soak";
  if (it === "cut" && !stopped) {
    if (guarded) { s.foe.nerve += 1; lines.push({ k: "him", t: T.cutGuard }); }
    else if (soak) { s.helpers[h].out = true; lines.push({ k: "him", t: T.cutSoak }); }
    else { const n = cardId === "close" && !hit ? 2 : 1; s.you.hurt += n; lines.push({ k: "him", t: `${T.cut} ${F.youHurt} +${n}.` }); }
  } else if ((it === "grab" || it === "feint") && !stopped) {
    if (it === "feint" && guarded && !wasRead) lines.push({ k: "him", t: T.braced });
    if (block) lines.push({ k: "him", t: T.takeBlock }); else if (race === "you") lines.push({ k: "him", t: T.takeLost }); else if (race === "nobody") lines.push({ k: "him", t: T.takeTie });
    else { s.prize -= 1; lines.push({ k: "him", t: `${T.take} ${F.prize} −1.` }); }
  } else if (it === "press" && !stopped) {
    if (block) lines.push({ k: "him", t: T.pressBlock }); else if (race === "you") lines.push({ k: "him", t: T.pressLost }); else { s.prize -= 1; lines.push({ k: "him", t: `${T.press} ${F.prize} −1.` }); }
  } else if (it === "bolt") { lines.push({ k: "him", t: T.bolt }); s.bolted = true; }
  else if (stopped && !(cardId === "ground" && it === "cut") && cardId !== "strip") lines.push({ k: "him", t: T.stopped });
  if (race === "you") { s.prize += 1; lines.push({ k: "front", t: `${F.prize} +1.` }); }
  const turn = (k, t) => { if (!s.turned[k]) { s.turned[k] = 1; lines.push({ k: "turn", t }); } };
  if (s.you.hurt >= RULES.hurtMax) s.over = "down"; else if (s.foe.nerve >= RULES.nerveMax) s.over = "yields"; else if (s.foe.hurt >= RULES.hurtMax) s.over = "falls";
  else if (s.bolted) s.over = s.prize < 0 ? "chase" : "fled"; else if (s.prize <= -RULES.prizeWin) s.over = "chase"; else if (s.prize >= RULES.prizeWin) s.over = "safe"; else if (s.round >= RULES.rounds) s.over = "broken";
  s.log.push({ round: s.round, card: cardId, helper: h, read: wasRead, intent: it, lines });
  if (!s.over) {
    if (s.foe.nerve >= 4) turn("nerve", T.turnNerve); if (s.you.hurt >= 3) turn("blood", T.turnBlood); if (s.prize <= -1) turn("lose", T.turnLose); if (s.prize >= 1) turn("win", T.turnWin);
    s.round++; s.read = false; s.intent = pickIntent(s);
  }
  return lines;
}
if (typeof module !== "undefined") module.exports = { RULES, SCENES, newFight, playRound, readThem, chanceOf, WORDS, pairsFor, pickIntent, helperOk };
