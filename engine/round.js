// round.js — ONE TELLING FOR THE WHOLE PARTY (CCODE-776; Aevi's `po/SPEC_aevi_shared_table.md`, S3)
// Erik, 2026-12-12: "The GM needs to take everyone's decisions in… then narrate the simultaneous outcome and the additional parts that each person gets on their own screens."
// `table.js` keeps the round; this says it to the GM and reads what comes back. Everything here is pure: the call itself is `gm.gmRound`.
//
// ⛔ THE GM IS TOLD IT THROUGH ONE PLAYER'S GAME. Whoever tells the round has their own quests, claims and history in the prompt, and the others must not read them.
// So what each player's own game knows about their action travels in their lock, and the message says whose the rest is.
import { tableOf, tellingOrder, tableForGM, besides, helpOn, jointOn, followedBy } from "./table.js";
import { leaderOf, intentsOf, THEIRS } from "./party.js";
import { partyPhase } from "./partytime.js";
import { smartClamp, namesMatch, normName } from "./namematch.js";

const arr = (x) => (Array.isArray(x) ? x : []), obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
const members = (scene) => arr(scene?.party);
const headed = (block, heads) => heads.some(h => block.startsWith(`## ${h}`));

// What one player's own game has to tell the GM about this action, out of the tiers a turn of their own would have sent.
const MINE = ["A QUEST TRUTH IS EARNED", "AN ITEM HAS BEEN CHANGED", "A CRAFT HAS BEEN TAUGHT", "THE SUBSTRATE", "RIPE EMERGENCE", "RIPE FOR MASTERY", "THIS IS A ROMANCE BEAT"], LEADERS = ["AN ENCOUNTER IS UPON YOU", "SOMETHING HAPPENS", "A FIGHT HAS BEEN COMMITTED", "THE WORLD ACTS"];
const SHEET = ["INVENTORY", "ACTIVE QUESTS", "STRUCTURED QUESTS", "COMPANIONS"];
/** The choice as their own engine resolved it: the roll, the craft, their exact words, and the rulings that go with it. What happens TO THE PARTY (an encounter
 *  the road turned up) is the leader's to bring, once. Pure. */
export function ownPart(tiers, { leads = false } = {}) {
  const law = arr(tiers?.world).find(b => headed(b, ["ABILITY LAW"]));
  return [...arr(tiers?.player).filter(b => !headed(b, ["CURRENT TIME", "PREVIOUS TURN OPS LOST"])), ...arr(tiers?.scene).filter(b => headed(b, leads ? [...MINE, ...LEADERS] : MINE)), ...arr(tiers?.world).filter(b => headed(b, ["JOBS"])).map(b => smartClamp(b, 900)), ...(law ? [smartClamp(law, 1400)] : [])].join("\n\n");
}
/** Who they are, as another player's GM needs it: the sheet, what they carry, and what they are in the middle of, by id. Pure. */
export function sheetPart(tiers) {
  const sheet = arr(tiers?.state).find(b => headed(b, ["CHARACTER"])) || "";
  return [smartClamp(sheet.replace(/^## CHARACTER\n/, "").split("\nBIO —")[0], 900), ...arr(tiers?.scene).filter(b => headed(b, SHEET)).map(b => smartClamp(b.replace(/^## /, ""), 520))].join("\n");
}

const CALLED = {
  guard: (n) => `${n} has not chosen, and the party goes on: ${n} holds back and keeps watch. Show them there, and start nothing for them.`,
  fight: (n) => `${n} is in a fight of their own, told on their own screen. Show no more of it than somebody close by would see.`
};
// ═══ TOGETHER, AND AWAY (CCODE-777; Aevi's addenda 3 and 4) ═══
const first = (n) => String(n).split(" ")[0];
/** Somebody who goes with another: they have no act of their own this round, and the two are told as one. */
const WITH = {
  back: (n, o) => `${n} goes with ${o} and backs ${o} up: no act of their own, whatever ${o} does they are beside them in it, helping in the way their own crafts and manner would. Tell it as one act.`,
  join: (n, o, c) => `${n} puts ${c || "a craft"} into what ${o} does. It is ONE act by two people, told under ${o}'s name, and its dice are already rolled.`,
  cover: (n, o) => `${n} stands between ${o} and harm, and does nothing else. Whatever would hurt ${o} in this round meets ${n} first: its health loss goes under ${n}'s name, not ${o}'s.`
};
/** What the others did to this one's roll, said once and as the last word on it. Pure. */
function togetherLine(scene, id) {
  const l = tableOf(scene).locks[id], h = helpOn(scene, id), j = jointOn(scene, id), by = besides(scene, id), lines = [], upper = (d) => String(d || "").replace("_", " ").toUpperCase();
  if (j) lines.push(`TOGETHER: ${l.name} and ${by.find(b => b.id === j.by)?.name || "another"}, in one act: ${j.mine?.name || "their craft"} joined by ${j.craft?.name}. One roll, the one above. Tell it as one thing done by two people, and let both crafts be seen in it.${j.fresh && (j.late ? h?.found : l.degree === "crit_success") ? ` They have found something neither could do alone: name it in "discovery" under ${l.name}'s ops. It belongs to both of them, and only together.` : ""}`);
  const others = by.filter(b => b.id !== j?.by).map(b => b.name);
  if (others.length) lines.push(`${others.join(" and ")} ${others.length > 1 ? "are" : "is"} with ${l.name} in this.${h && h.degree !== h.was ? ` ⛔ THEIR HELP TURNED IT: the chance is ${h.chance}, so what would have been a ${upper(h.was)} is a ${upper(h.degree)}. Tell the ${upper(h.degree)}, and let it be seen who turned it.` : " Let it be seen."}`);
  else if (h && h.degree !== h.was) lines.push(`⛔ NOT ALONE, and it turned it: the chance is ${h.chance}, so what would have been a ${upper(h.was)} is a ${upper(h.degree)}. Tell the ${upper(h.degree)}.`);
  return lines.length ? `\n${lines.join("\n")}` : "";
}
/** Somebody whose player has stepped away, told to the GM as a companion is told to it. */
function awayPart(scene, m, sheet, wants) {
  const n = m.name, o = members(scene).find(x => x.characterId === followedBy(scene))?.name, did = [...arr(scene.beats).filter(b => b.by === m.characterId && !b.unheard).map(b => b.summary), ...tableOf(scene).rounds.map(r => r.did?.[m.characterId]).filter(d => d && !d.away && !d.called).map(d => d.label)].filter(Boolean).slice(-3).map(x => String(x).replace(/[.\s]+$/, "")), want = wants.find(i => i.by === m.characterId);
  return `### ${n} — IS AWAY, AND YOU PLAY THEM
${sheet}${n} is with the party and their player is away: play ${first(n)} like a strong companion, who follows the party's lead, helps with their own crafts, and stays entirely themselves.${arr(m.does).length && m.does.length < 6 ? ` What they bring: ${m.does.join(", ").toLowerCase()}.` : ""}${want ? ` They have said they want: ${String(want.text).replace(/[.\s]+$/, "")}.` : ""}${did.length ? `\nWhat they last did: ${did.join(". ")}.` : ""}
${o ? `In this round they go with ${o} and back ${o} up.` : "In this round they keep with the others."}
Their \`private\` part is written to them as "you", like everybody's: their player reads it on coming back.
⛔ NEVER FOR THEM: a big decision, a promise, a yes or no that changes their story; a name or a thing about them told otherwise than their player has told it; their money spent, their things given or lost, a craft learned or let go; a step in love; leaving the party. Their choices are written for their player to come back to.`;
}

/* ✅ CCODE-949 — NAMES ONCE (Aevi's `po/SPEC_party_cost.md` §3.6; ERIK, 2026-12-16: "proceed with your builds"). Each player's own part carried their game's list of
 * the names already taken in their story, so a round of three said it three times over (570 to 700 characters each). It is taken out of each part and said once:
 * every name any of them has, and the free names none of them could mix up. The sheet posted at the seat waits for §3: alone it would leave the sheet in the round
 * message all the same, and let it fall behind what they have used since. */
const NAMES_HEAD = "## NAMES ALREADY TAKEN IN THIS STORY";
const NAMES_RE = /(?:^|\n\n)## NAMES ALREADY TAKEN IN THIS STORY\n([\s\S]*?)(?=\n\n## |$)/;
/** Each own part without its names, and the one block that says all of them. Pure. */
export function namesOnce(owns = []) {
  const taken = [], free = []; let rule = "";
  const parts = owns.map(o => {
    const m = String(o || "").match(NAMES_RE); if (!m) return o;
    const [list = "", ...more] = m[1].split("\n");
    for (const n of list.split(",").map(s => s.trim()).filter(Boolean)) if (!taken.some(x => normName(x) === normName(n))) taken.push(n);
    const f = more.find(l => /^FREE\b/.test(l)); if (f) for (const n of f.slice(f.indexOf(":") + 1).replace(/[.\s]+$/, "").split(",").map(s => s.trim()).filter(Boolean)) if (!free.includes(n)) free.push(n);
    rule = rule || more.filter(l => !/^FREE\b/.test(l)).join("\n");
    return String(o).replace(NAMES_RE, "").trim();
  });
  const stem = (s) => normName(s).slice(0, 3), stems = new Set(taken.flatMap(n => normName(n).split(" ").filter(Boolean).map(stem)));
  const open = free.filter(n => !stems.has(stem(n))).slice(0, 3);
  return { owns: parts, block: taken.length ? `${NAMES_HEAD}, ANY OF THEIRS\n${taken.join(", ")}${open.length ? `\nFREE, and the way the people of this country are named: ${open.join(", ")}.` : ""}${rule ? `\n${rule}` : ""}` : "" };
}

/** What the party has read, newest last: the last telling whole, the two before it short. Pure. */
function readSoFar(scene) {
  const t = tableOf(scene), rounds = t.rounds.slice(-3), lead = leaderOf(scene), last = [...arr(scene.beats)].reverse().find(b => b.by === lead && b.told), before = last ? { name: last.name, text: last.told } : t.before;
  if (!rounds.length) return before ? `## BEFORE THIS ROUND\nThey have only just come together, and nothing has been told to all of them yet. This is where ${before.name}'s story stood, told to ${before.name} as "you":\n${smartClamp(before.text, 2400)}` : "";
  const since = last && String(last.at) > String(rounds[rounds.length - 1].at) ? `\n\n## SINCE THEN\n${last.name} went on alone for a while. This is where that stood, told to ${last.name} as "you", and whoever has joined since has not read it:\n${smartClamp(last.told, 2400)}` : "";
  const newer = members(scene).filter(m => !arr(rounds[rounds.length - 1].for).includes(m.characterId)).map(m => m.name);
  return `## WHAT ALL OF THEM HAVE READ (oldest first)${newer.length ? `\n${newer.join(" and ")} came later: none of this was told to ${newer.length > 1 ? "them" : newer[0]}.` : ""}\n${rounds.map((r, i) => `Round ${r.n}: ${i === rounds.length - 1 ? smartClamp(r.shared, 3200) : r.summary || smartClamp(r.shared, 300)}`).join("\n---\n")}${since}`;
}

/** ⛔ HOW TO TELL IT, AND THE REPLY'S SHAPE, for these names. `lead`: who leads, as the telling should call them; `thinks`: whose HOW THEY THINK it is; `spread` as
 *  `roundMessage`'s. CCODE-950: the scene's stored copy says it without the leader's name or the spread, which can change while the copy holds. Pure. */
export function howToTell(names, { lead = "the one who leads (named in the round)", thinks = "HOW THEY THINK, under each of their names, is that one's alone.", spread = null } = {}) {
  const N = names.map(n => `"${n}"`), each = (v) => `{${N.map(n => `${n}: ${v}`).join(", ")}}`;
  return `## HOW TO TELL IT
- \`shared\` IS the story of this round, and longer than any one private part: 3 to 6 short paragraphs, THIRD PERSON and present tense, every one of them by name (${names.map(n => n.split(" ")[0]).join(", ")}). "You" is not in it anywhere. Name a player's character in every paragraph they appear in; never only "he", "she" or what they are. No day by its number: each of them counts their own. One stretch of time, one place, and what each of them does changes what the others meet.
- \`shared\` SHOWS EVERY ONE OF THEM ACTING, as the others would see it: what they did, who stood with them in it, and how the people and the place answered. Nobody's act is left to a private part, whoever is away and whoever only helps included.
- A craft shows in how somebody speaks, moves or sees and in what comes of it. Its name is for you, and is never written as a thing that acts.
- A CRAFT THAT READS OR KNOWS has two sides. What it told its holder goes in their private part. What anybody there could see of it goes in \`shared\`, and there is always something: that they stopped to read, the stillness or the look, the question it led them to, how the one being read took it, and that it went well or badly for them.
- Tell what every one of them chose, AND how they all take what the others do. ${THEIRS.replace("their own turn", "the choice they make next")}
- \`private\`: for each, second person ("you"), 0 to 3 short paragraphs of what only they perceive or learn: what their craft read, what was said to them alone, what they carry and what it does, what this means to a quest of theirs, how it sits with them. What a craft told one of them is theirs to share or keep: the reading is here, and the reading of it, as others saw it, in \`shared\`. Never repeat the shared telling. An empty string when there is nothing.
- \`choices\`: 3 or 4 for each: what THAT character would think of, so no two of them get the same list. Lead with what their own sheet is strongest in and their own crafts, and let one of those be ambitious: "hard", going for far more than the safe way gets. (${thinks}) Somebody whose mind isn't their own has the list that what stands under their name asks for, and no other. At least one that does not wait on another player's character.
- \`ops\`: for each, what changes for that character alone: characterDeltas, itemUpdates, questUpdates, stageOps, codexUpdates, deeds, ledgerEvents, partyOps, exchangeOps and every other op of the reply format above, in the same shapes. Not the ones that are \`world\`, \`people\` or \`facts\` here.
- \`world\`: what is the same for all of them: scene, timeOps, moveTo, placeUpdates, newEncounter, intentsHeard, sceneEnded. One hour and one place: the party goes nowhere unless ${lead} chose to go. When this round has taken them to another spot WITHIN the place (down the steps, into the hall, out of earshot), say so once in placeUpdates, {"subPlace": {"name": "what they would call the spot", "parent": "the place it is in", "visited": true}}, using the name it has already if it has one: the header above their story reads it.
- \`apart\`: almost always empty. Only for somebody whose OWN choice this round was to leave the others and go off alone to another spot close by: {"place": "what they would call the spot"}${spread ? `, or {"to": "name"} when they go to somebody of the party who is elsewhere` : ""}. Never your idea, never for somebody away, and never when they all go together. They are gone from the others as the round ends: tell them leaving in \`shared\`, what they find there in their \`private\`, and write their choices for that place.
- \`people\`: everybody else who mattered in this round, ONE entry each, by the name in the record above, in the shape of npcUpdates, with \`toward\` in place of relationshipDelta, relationshipWhy and note: what one of the party DID may serve a want of theirs, and what another did may cut against one. Talk moves nobody.
- \`facts\`: in the shape of factUpdates, with \`knownTo\`: who heard or saw it. Leave knownTo out when all of them did.

## ⛔ YOUR REPLY: THIS REPLACES THE REPLY FORMAT ABOVE. One JSON object and nothing else:
{"shared": "…", "summary": "one line for all of their chronicles, by name", "private": ${each('"…"')}, "choices": ${each("[…]")}, "ops": ${each("{}")},
 "world": {"scene": {…}, "timeOps": {…}}, "apart": {}, "people": [{"op": "meet|update", "name": "…", "title": "…", "role": "…", "here": true, "state": "what they are doing now", "toward": ${each('{"delta": 0, "want": "the want of theirs it served or cut against", "did": "what was DONE", "note": "what passed between them"}')}}], "facts": [{"op": "add", "text": "…"}]}`;
}
/** CCODE-950: how to tell it, as the scene's stored copy says it, for whoever was there when it was taken. Pure. */
export const storedHowTo = (scene) => howToTell(members(scene).map(m => m.name));

/** ⛔ THE ROUND, AS THE GM IS TOLD IT. `teller` is whose game the prompt above came from. The players' own talk across the table is not in here. Pure. */
export function roundMessage(scene, { teller, time = "", spread = null, copy = null, since = "" } = {}) {
  const t = tableOf(scene), lead = leaderOf(scene), who = members(scene), name = (id) => who.find(m => m.characterId === id)?.name || "somebody", mine = name(teller), locks = tellingOrder(scene);
  const wants = intentsOf(scene).filter(i => i.by !== lead), allWants = intentsOf(scene);
  const says = (m) => [m.pronouns, m.look?.replace(/[.\s]+$/, "")].filter(Boolean).join("; ") || "nobody has said how they are spoken of: use their name, and no she or he";
  const under = (s) => String(s).replace(/^#{2,5} /gm, "\u00bb ");   // a heading of their own game's must not read as the next person
  const named = namesOnce(who.map(m => t.locks[m.characterId]?.own || "")), ownOf = (m) => named.owns[who.indexOf(m)] || "";
  // ⛔ CCODE-951: what each one's own Recall found in their story for this act, and what the last telling got wrong by their record. Neither is there unless Recall is on.
  const recalled = (m, l) => (l.recall ? `\nFROM ${m.name.toUpperCase()}'S OWN STORY, FOR THIS ACT (theirs alone):\n${l.recall}` : "");
  const amends = t.amends.filter(a => a.n === t.round - 1 && who.some(m => m.characterId === a.by)), amended = amends.length ? `## WHAT THE LAST TELLING GOT WRONG, BY THEIR OWN STORIES (each line is that one's alone: set it right in what comes next, and never say it was wrong)\n${amends.map(a => `- By ${name(a.by)}'s story, "${a.words}" cannot be so: ${a.so.replace(/[.\s]+$/, "")}.`).join("\n")}` : "";   // ✅ CCODE-949: the names once, for all of them
  const part = (m) => {
    const l = t.locks[m.characterId], sheet = !copy && m.characterId !== teller && t.sheets[m.characterId] ? `${m.name.toUpperCase()}'S OWN SHEET (what ops for ${m.name} may name)\n${under(t.sheets[m.characterId])}\n\n` : "";
    if (!l && t.awayPlayed[m.characterId]) return awayPart(scene, m, sheet, allWants);
    if (!l) return `### ${m.name} — HAS NOT CHOSEN YET\nShow them there, taking in what happens, and start nothing for them.`;
    if (l.called) return `### ${m.name} — ${l.label}\n${CALLED[l.called]?.(m.name) || ""}`;
    if (l.how === "hold") return `### ${m.name} — holds, and watches\n${sheet}${m.name} starts nothing this round. Show them there, and give them what somebody sees who is only watching.`;
    if (l.how) return `### ${m.name} — goes with ${name(l.with)}\n${sheet}${WITH[l.how === "join" && jointOn(scene, l.with)?.by !== m.characterId ? "back" : l.how](m.name, name(l.with), l.craft?.name)}${recalled(m, l)}`;
    return `### ${m.name} — ${l.label}\n${sheet}${l.own ? under(ownOf(m)) : `${m.name} does this: ${l.label}${l.degree ? ` (${l.degree})` : ""}`}${togetherLine(scene, m.characterId)}${recalled(m, l)}`;
  };
  const inOrder = [...locks.map(l => who.find(m => m.characterId === l.by)).filter(Boolean), ...who.filter(m => !t.locks[m.characterId])];
  const players = `## ⛔ ${who.length} PEOPLE ARE PLAYING THIS SCENE, AND YOU TELL IT ONCE, TO ALL OF THEM
${who.map(m => `- ${m.name} (${says(m)})${m.characterId === lead ? ", who leads" : ""}${arr(m.with).length ? `. With them: ${m.with.join(", ")}` : ""}`).join("\n")}
Each of them is played by a different person${Object.keys(t.awayPlayed).length ? ` (${who.filter(m => t.awayPlayed[m.characterId]).map(m => m.name).join(" and ")}: away for now, and yours to play)` : ""}, who reads the same \`shared\` telling as the others and then a private part of their own.`;
  const doing = `## WHAT EACH OF THEM DOES, ALL AT ONCE${time ? ` — ${time}` : partyPhase(scene) ? ` — it is ${partyPhase(scene)}` : ""}
The dice are already rolled; tell each outcome as it is given. Where it matters who is first, this is the order: whoever protects, then whoever finds out, then whoever harms, then whoever mends, then the rest as listed. What stands under a name is about that one alone: an op or a choice it asks for goes under THEIR name in your reply.

${inOrder.map(part).join("\n\n")}`;
  // ⛔ CCODE-950: THE SCENE'S OWN COPY. Who each of them is, the party's people and facts and how to tell it are in the stored blocks above; this is what is new.
  if (copy) {
    const later = who.filter(m => !arr(copy.for).includes(m.characterId)).map(m => m.name);
    return `${players}
What stands under each of their names, above and below, is THAT ONE'S ALONE: nothing of it may be shown outside their private part until they say or do it.${later.length ? ` ${later.join(" and ")} came after this scene began: the reply's "private", "choices" and "ops" have one entry for each of them as they are now (${who.map(m => `"${m.name}"`).join(", ")}).` : ""}

${[spread, since, readSoFar(scene), amended, t.events.length ? `## WHAT HAS HAPPENED SINCE\n${t.events.map(e => `- ${e.text}`).join("\n")}` : "", wants.length ? `## WHAT THEY HAVE SAID THEY WANT (${name(lead)} leads)\n${wants.map(i => `- ${i.name} wants: ${i.text}`).join("\n")}` : "", named.block].filter(Boolean).join("\n\n")}

${doing}${spread ? `\n\n(\`apart\` may also be {"to": "name"} for somebody who goes to one of the party who is elsewhere.)` : ""}

## ⛔ YOUR REPLY: one JSON object and nothing else, in the shape given above under YOUR REPLY. ${name(lead)} leads this round.`;
  }
  return `${players}
The prompt above was gathered by ${mine}'s game. The place and its people belong to all of them. The CHARACTER, the quests, the crafts, the claims and the history in it are ${mine}'S ALONE: the others do not know them, and nothing of them may be shown outside ${mine}'s private part until ${mine} says or does it.

${[spread, tableForGM(scene), readSoFar(scene), amended, t.events.length ? `## WHAT HAS HAPPENED SINCE\n${t.events.map(e => `- ${e.text}`).join("\n")}` : "", wants.length ? `## WHAT THEY HAVE SAID THEY WANT (${name(lead)} leads)\n${wants.map(i => `- ${i.name} wants: ${i.text}`).join("\n")}` : "", named.block].filter(Boolean).join("\n\n")}

${doing}

${howToTell(who.map(m => m.name), { lead: name(lead), thinks: `HOW THEY THINK above is ${mine}'s alone.`, spread })}`;
}

// ═══ READING IT ═══
const WORLD = ["scene", "timeOps", "moveTo", "placeUpdates", "newEncounter", "intentsHeard", "sceneEnded"], NOT_THEIRS = [...WORLD.filter(k => k !== "placeUpdates"), "narration", "sceneSummary", "choices", "npcUpdates", "factUpdates", "relationshipDeltas", "intentsHeard", "timeAdvanceHours"];
/** A map the GM keyed by name, as one keyed by id. A first name is enough; a name that is nobody's is dropped. Pure. */
export function byMember(map, scene) {
  const out = {};
  for (const [k, v] of Object.entries(obj(map))) { const m = members(scene).find(x => x.characterId === k) || members(scene).find(x => namesMatch(x.name, k)); if (m && !(m.characterId in out)) out[m.characterId] = v; }
  return out;
}
/** The GM's reply as a round: names made ids, each member's ops theirs alone, and nothing in it that another part of it owns. Throws when there is no telling in it. Pure. */
export function readRound(raw, scene) {
  const r = obj(raw), shared = String(r.shared || "").trim();
  if (shared.length < 40) throw new Error("BAD_SHAPE");
  const text = (v) => (typeof v === "string" ? v.trim() : ""), map = (o, fn) => Object.fromEntries(Object.entries(byMember(o, scene)).map(([k, v]) => [k, fn(v)])), world = {};
  for (const k of WORLD) if (r.world?.[k] !== undefined && r.world[k] !== null) world[k] = r.world[k];
  const choices = map(r.choices, v => arr(v).filter(c => c && String(c.label || "").trim()).slice(0, 6));
  if (!Object.values(choices).some(c => c.length)) throw new Error("BAD_SHAPE");
  // CCODE-792: nobody is taken off by a telling: they chose it themselves, this round, and for themselves alone
  const locks = tableOf(scene).locks, apart = Object.fromEntries(Object.entries(byMember(r.apart, scene)).map(([id, a]) => [id, { place: smartClamp(text(typeof a === "string" ? a : a?.place), 80), to: smartClamp(text(a?.to), 60) }]).filter(([id, a]) => (a.place || a.to) && locks[id] && !locks[id].called && !locks[id].how));
  return { shared, summary: text(r.summary) || smartClamp(shared, 160), private: map(r.private, text), choices, world, ...(Object.keys(apart).length ? { apart } : {}), ...(arr(r.names).length ? { names: r.names } : {}), people: arr(r.people).filter(p => String(p?.name || "").trim()).slice(0, 10), facts: arr(r.facts).filter(f => f && typeof f === "object").slice(0, 8),
    ...settleOps(scene, map(r.ops, v => Object.fromEntries(Object.entries(obj(v)).filter(([k, x]) => !NOT_THEIRS.includes(k) && x !== null)))) };
}
/** ⛔ TWO THINGS ABOUT OPS ARE NOT LEFT TO THE TELLING. Somebody whose player is away keeps what they own and what they are: only their body and what they came to know
 *  move (addendum 4). And a hurt meant for somebody who was covered lands on whoever stood there (addendum 3), counted in `took`. Pure. */
function settleOps(scene, ops) {
  const t = tableOf(scene), out = { ...ops }, took = {};
  for (const id of Object.keys(out)) if (t.awayPlayed[id] && !t.locks[id]) { const { health, energy, energyWhy } = obj(out[id].characterDeltas), d = Object.fromEntries(Object.entries({ health, energy, energyWhy }).filter(([, v]) => v !== undefined)); out[id] = { ...(Object.keys(d).length ? { characterDeltas: d } : {}), ...(out[id].codexUpdates ? { codexUpdates: out[id].codexUpdates } : {}) }; }
  for (const l of Object.values(t.locks)) {
    const hurt = l.how === "cover" ? Number(out[l.with]?.characterDeltas?.health) : 0;
    if (!(hurt < 0)) continue;
    const mine = obj(out[l.by]?.characterDeltas);
    out[l.with] = { ...out[l.with], characterDeltas: { ...out[l.with].characterDeltas, health: 0 } };
    out[l.by] = { ...obj(out[l.by]), characterDeltas: { ...mine, health: (Number(mine.health) || 0) + hurt } };
    took[l.by] = (took[l.by] || 0) - hurt;
  }
  return { ops: out, ...(Object.keys(took).length ? { took } : {}) };
}

const YOU = /(?<![\p{L}'’])(?:you|your|yours|yourself)(?![\p{L}])/iu;
const outside = (s) => String(s).replace(/["“][^"“”]*["”]/g, "\u00b7");
/** The shared telling says "you" where everybody reads it. Pure. */
export const saysYou = (text) => outside(text).split(/(?<=[.!?])\s+/).filter(s => YOU.test(s)).length >= 2;
/** What to ask for again, or null when everybody can read it. Pure. */
export const roundRetry = (result) => (saysYou(result.shared) ? `"shared" is read by all of them, and it says "you". Tell it in the third person, every player's character by name. Emit the SAME round again as one complete valid JSON object in the same form, with the same outcomes.` : null);

/** Does the party's name for somebody say more than this player's own? They have all just read it. Pure. */
export const fullerName = (known, name) => { const had = normName(known?.name).split(" ").filter(Boolean), has = normName(name).split(" ").filter(Boolean); return !!known && (has.length > had.length && had.every(w => has.includes(w)) || (!!known.nameUnknown && has.join() !== had.join())); };
/** Who leads, said once under the telling of the round it changed in: the lead went to somebody who was there. Not the GM's to say, and not in what the GM is shown. Pure. */
export function leadLine(row, nameOf = (id) => id) {
  const p = row?.passed; if (!p) return "";
  return p.away ? `${nameOf(p.to)} is leading while ${nameOf(p.from)} is away.` : `${nameOf(p.to)} leads now: ${nameOf(p.from)} was away.`;
}
/** ⛔ ONE ROUND AS ONE PLAYER'S TURN, for the same door a turn of their own goes through. The hour, the road and a new fight are the leader's to carry, once: the
 *  others are brought along by `partytime.js`. `known(name)` is who somebody is in this player's own story: `{ id, name }`, or null. Pure. */
export function turnOfRound(row, characterId, { leads = false, nameOfMe = "", known = () => null } = {}) {
  const gone = !!row.apart?.[characterId], w = gone ? {} : obj(row.world);   // CCODE-792: the room, its people and its hours stay with the others (`landApart` has my share of the hours)
  if (gone) leads = false;
  const mine = (map) => Object.entries(obj(map)).find(([k]) => k === characterId || (nameOfMe && namesMatch(nameOfMe, k)))?.[1];
  const idOf = (n) => known(n)?.id || null;
  const people = arr(row.people).map(p => { const { toward, state, ...rest } = p, me = mine(toward), k = known(p.name), id = k?.id, n = me && typeof me === "object" ? me : { delta: me };
    return { ...rest, op: id ? "update" : "meet", ...(id ? { npcId: id } : {}), ...(id && fullerName(k, p.name) ? { revealName: p.name } : {}), ...(Number.isFinite(Number(n.delta)) && Number(n.delta) ? { relationshipDelta: Number(n.delta), ...(n.want || n.did ? { relationshipWhy: { want: n.want || "", did: n.did || "" } } : {}) } : {}), ...(n.note ? { note: String(n.note) } : {}) }; });
  const facts = arr(row.facts).filter(f => !arr(f.knownTo).length || f.knownTo.some(k => k === characterId || (nameOfMe && namesMatch(nameOfMe, String(k))))).map(f => { const { knownTo, id, ...rest } = f, by = rest.saidBy ? idOf(rest.saidBy) : null, own = id && (arr(knownTo).length === 1 || (!arr(knownTo).length && row.by === characterId)); return { ...rest, ...(own ? { id } : {}), ...(by ? { saidBy: by } : {}) }; });   // an id is a number in one player's own book: in another's it is some other claim
  const own = obj(row.ops?.[characterId]);
  // ⛔ CCODE-784 (Aevi's F135): a round walked the party down the steps and the header stayed in the cut. The room is the leader's to enter, and everybody follows it (`standWithLeader`); one of the others must not be moved alone.
  const places = [...arr(w.placeUpdates), ...arr(own.placeUpdates)].map(p => { if (leads || !p?.subPlace) return p; const { subPlace, ...rest } = p; return Object.keys(rest).length ? rest : null; }).filter(p => p && typeof p === "object");
  return { narration: row.shared, onlyYou: row.private?.[characterId] || "", sceneSummary: row.summary, choices: arr(row.choices?.[characterId]), ...own, placeUpdates: places, ...(people.length ? { npcUpdates: people } : {}), ...(facts.length ? { factUpdates: facts } : {}),
    ...(w.scene ? { scene: structuredClone(w.scene) } : {}), ...(w.sceneEnded ? { sceneEnded: true } : {}), ...(leads ? Object.fromEntries(["timeOps", "moveTo", "newEncounter", "intentsHeard"].filter(k => w[k] !== undefined).map(k => [k, w[k]])) : {}), _round: row.n, ...(arr(row.names).length ? { names: structuredClone(row.names) } : {}), ...(leads ? { _leads: true } : {}) };
}
