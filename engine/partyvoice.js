// partyvoice.js — ⛔ ANOTHER PERSON IS PLAYING THEM (Aevi's F121, CCODE-773). The party block already tells the GM to write no words for another
// player's character, and the GM broke it on the one case the block names: a greeting and a question cannot be finished without an answer, and the
// GM's own offered choice was "Greet Vell and ask…". So the telling is READ after it comes back: who it speaks for, in which sentence, and what is
// left when those sentences are taken out. Pure: no model, no DOM. `gm.js` asks once more with the sentences quoted back, and cuts if that fails.
import { shortName } from "./partytime.js";

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const SAY = "says|said|asks|asked|answers|answered|replies|replied|tells|told|murmurs|murmured|whispers|whispered|explains|explained|admits|admitted|insists|insisted|adds|added|warns|warned|promises|promised|confirms|confirmed|calls out|called out|mutters|muttered|shouts|shouted";
const SAY_NOW = "says|asks|answers|replies|tells|murmurs|whispers|explains|admits|insists|warns|promises|confirms|calls out|mutters|shouts|recounts|relates";
const DO_NOW = "agrees|refuses|decides|accepts|declines|nods|laughs|shrugs|shakes (?:her|his|their) head";
const ADV = "(?:,[^,.!?]{1,60},)?(?:\\s+[a-z]+ly)?\\s+(?:only\\s+|just\\s+|then\\s+)?";
// "until Vell answers", "what Vell told you", "if Vell agrees": waiting on them, or pointing back at what they did — not speaking for them
const POINTING = /\b(?:what|whatever|as|until|till|before|if|whether|unless|when|whenever|how|why|than|since|after|while|where|for|let|see|watch|hear)\s+$/i;
const SILENT = /^[^.!?]{0,24}?\b(?:nothing|no word|not a word|no answer|no more)\b/i;

// "A tree folk humanoid, baobab in appearance" is called "the tree folk" by a GM who has no name to hand; "a woman in her thirties" names nobody
const ANYONE = /^(?:humanoid|human|person|people|folk|kind|figure|being|creature|someone|somebody|man|woman|boy|girl|lady|gentleman|one)$/i;
/** What somebody is, in the words their own sheet uses for it, as a telling may call them "the …". Pure. */
export function kindOf(look) {
  const first = String(look || "").trim().split(/[,.;:(]|\s(?:in|with|of|who|whose|that|at|on|and|from|wearing|about)\s/i)[0].replace(/^(?:an?|the|one)\s+/i, "").trim(), w = first.split(/\s+/).filter(Boolean);
  while (w.length > 1 && /^(?:humanoid|human|person|figure|being|creature)$/i.test(w[w.length - 1])) w.pop();
  if (!w.length || w.length > 4 || (w.length === 1 && ANYONE.test(w[0]))) return [];
  return [...new Set([w.join(" "), ...(ANYONE.test(w[w.length - 1]) ? [] : [w[w.length - 1]])])].filter(x => x.length >= 4).map(x => x.toLowerCase());
}
const proOf = (s) => /^\s*(she|he|they)\b/i.exec(String(s || ""))?.[1].toLowerCase() || null;

/** The other players of a scene, as a telling may call them, with what each last did on their own turn — and whoever walks with them, who is theirs too
 *  (Aevi's addendum 1b: one GM named another player's light and gave it lines). Somebody who walks with me as well is mine to hear. Pure. */
export function partnersOf(scene, myId) {
  const party = scene?.party || [], mine = new Set((party.find(m => m.characterId === myId)?.with || []).map(n => String(n).toLowerCase()));
  return party.filter(m => m.characterId !== myId && m.name).flatMap(m => {
    const last = [...(scene.beats || [])].reverse().find(b => b.by === m.characterId), did = last ? [last.label, last.summary, last.told].filter(Boolean).join(" ") : "", aka = kindOf(m.look), pro = proOf(m.pronouns);
    return [{ id: m.characterId, name: m.name, first: shortName(m.name) || m.name, did, ...(last?.at ? { at: last.at } : {}), ...(aka.length ? { aka } : {}), ...(pro ? { pro } : {}) },
      ...(m.with || []).filter(n => n && !mine.has(String(n).toLowerCase())).map(n => ({ id: m.characterId, name: n, first: shortName(n) || n, did, of: m.name }))];
  });
}

/** The same text with everything between quotation marks blanked to its own length, so one person quoting another is not the telling speaking for them. */
function masked(text) {
  return String(text || "").replace(/(["“])([^"“”]*)(["”]|$)/g, (_, a, inner, z) => a + "\u00b7".repeat(inner.length) + z);
}
/** The sentences of a telling as [start, end): a quotation's own full stops do not end one, and neither does a line of speech its speaker tag follows. */
function sentencesOf(text) {
  const m = masked(text), out = []; let from = 0;
  const end = /(?:[.!?…]+["”’')]*(?=\s|$))|(?:["”](?=\s+["“A-Z]))|\n+/g; let hit;
  while ((hit = end.exec(m))) {
    const to = hit.index + hit[0].length;
    if (/["”]$/.test(hit[0]) && !/[.!?…]/.test(hit[0]) && !/[.!?…]$/.test(text.slice(0, hit.index))) continue;   // a quote inside a sentence, not its end
    if (m.slice(from, to).trim()) out.push([from, to]); from = to;
  }
  if (m.slice(from).trim()) out.push([from, m.length]);
  return out.map(([a, b]) => { while (/\s/.test(text[a] || "")) a++; return [a, b]; });
}
const wordsOf = (s) => (String(s || "").toLowerCase().match(/[a-z'’]{4,}/g) || []);
/** Is this only what they themselves did on their own last turn? The party block lets the GM show that. Pure. */
function theirOwn(sentence, did) {
  const said = [...sentence.matchAll(/["“]([^"“”]{3,})["”]/g)].map(q => q[1].replace(/[\s,.!?…]+$/, "").toLowerCase()), theirs = String(did || "").toLowerCase();
  if (!theirs) return false;
  if (said.length) return said.every(q => theirs.includes(q));
  const w = [...new Set(wordsOf(sentence))], known = new Set(wordsOf(did));
  return w.length >= 4 && w.filter(x => known.has(x)).length / w.length >= 0.6;
}

// ═══ WHO "HE" IS (Aevi's addendum 1c) ═══
// ⛔ LIVE ON 2.31.8: a telling gave Usnea a paragraph of answers and never once said "Usnea". He was "the bark-giant", and then "he". The check above reads names.
const FOLK = "(?:[a-z]+-)?(?:(?:man|woman|men|women|boy|girl|child|lad|lass|elder|stranger|guard|clerk|priest|priestess|healer|merchant|trader|farmer|soldier|captain|witness|travell?er|cook|baker|miller|servant|apprentice|student|teacher|mistress|mother|father|brother|sister|son|daughter|uncle|aunt|widow|hunter|scout|sailor|rider|weaver|carter|porter|judge|magistrate|mason|crowd|neighbou?r)|[a-z]*(?:warden|keeper|smith|wright|monger|speaker|singer|master|maker|tender|ferryman|watchman))s?";
const HE = /\b(?:man|men|boy|lad|priest|father|brother|son|uncle|[a-z]+man)$/, SHE = /\b(?:woman|women|girl|lass|priestess|mistress|mother|sister|daughter|aunt|widow)$/;
const BODY = "hands|eyes|voice|shoulders|fingers|knuckles|palms|gaze|jaw|brow|smile|words|answer";
const STARTS = /^(?:The|A|An|It|Its|He|She|They|His|Her|Their|You|Your|This|That|These|Those|There|Then|When|While|Where|What|Who|And|But|Or|Not|No|Nothing|Nobody|For|From|In|On|At|By|Up|Down|Over|Under|Behind|Before|After|Around|Somewhere|Someone|Everyone|Day|If|As|Once|Still|Now|Only|One|Two|Three|Whatever|Whether|Both|Between|Beside|Beyond|Across|Above|Below)$/;
const nameRx = (p) => [...new Set([p.name, p.first].filter(Boolean))].sort((x, y) => y.length - x.length).map(esc);
/** A partner by name, by first name, or as "the" whatever they are. */
const called = (p, more = []) => `(?:${[...nameRx(p), ...[...new Set([...(p.aka || []), ...more])].map(k => `(?:[Tt]he|[Tt]hat)\\s+(?:[a-z]+\\s+)?${esc(k)}`)].join("|")})`;

/** Everybody a telling points at, in order: a partner, somebody who is the GM's, or `maybe` a partner ("the bark-giant's hands", and nobody here is known by that). */
function pointedAt(all, partners, people) {
  const out = [], take = (at, len, r) => { if (!out.some(o => at < o.at + o.len && o.at < at + len)) out.push({ at, len, ...r }); };
  for (const p of partners) for (const h of all.matchAll(new RegExp(`\\b${called(p)}\\b`, "g"))) take(h.index, h[0].length, { p, pro: p.pro || null });
  const others = (people || []).filter(x => x?.name && !partners.some(p => p.name === x.name));
  for (const x of others) {
    const parts = [x.name, ...(x.aka || []), ...String(x.name).split(/\s+/).filter(w => /^\p{Lu}/u.test(w) && w.length > 2 && !STARTS.test(w))].filter(n => n && !partners.some(p => p.first === n));
    for (const h of all.matchAll(new RegExp(`(?<!\\p{L})(?:${[...new Set(parts)].sort((a, b) => b.length - a.length).map(esc).join("|")})(?!\\p{L})`, "gu"))) take(h.index, h[0].length, { pro: proOf(x.pro) });
  }
  if (!people) for (const h of all.matchAll(/\b[A-Z][a-z]+/g)) if (!STARTS.test(h[0])) take(h.index, h[0].length, { pro: null });   // nobody said who is here: any name may be somebody's
  for (const h of all.matchAll(new RegExp(`\\b${FOLK}\\b`, "g"))) take(h.index, h[0].length, { pro: HE.test(h[0]) ? "he" : SHE.test(h[0]) ? "she" : null });
  for (const h of all.matchAll(new RegExp(`\\b[Tt]he\\s+((?:[a-z]+-)*[a-z]+)(?:['’]s\\s+(?:${BODY})\\b|\\s+(?:${SAY_NOW}|${DO_NOW})\\b)`, "g"))) take(h.index, 4 + h[1].length, { maybe: h[1], pro: null });
  return out.sort((a, b) => a.at - b.at);
}

/** ⛔ WHERE A TELLING SPEAKS FOR ANOTHER PLAYER. `[{ who, id, sentence, at, end, kind: "words"|"answer", sure }]` in order. `words` is speech or a report of
 *  speech; `answer` a nod, a yes, a decision. Gestures with neither words nor decision ("Vell turns from the mast") are the GM's to tell. `people` is who
 *  else is here, `action` what the player did: the "he" of a telling may be whoever was asked. Not `sure`: nothing says who spoke, and it may be them. Pure. */
export function voicesPartner(narration, partners = [], { people = null, action = "" } = {}) {
  const text = String(narration || ""), all = masked(text), out = [];
  if (!partners.length || !text.trim()) return out;
  const spans = sentencesOf(text), lead = action ? `${masked(String(action)).replace(/[.!?]*$/, ".")}\n` : "", refs = pointedAt(lead + all, partners, people).map(r => ({ ...r, at: r.at - lead.length }));
  // the one nobody has named, and of two, whoever acted last
  const unnamed = partners.filter(p => !p.of && !new RegExp(`\\b(?:${nameRx(p).join("|")})\\b`).test(all)).sort((x, y) => String(y.at || "").localeCompare(String(x.at || "")));
  // "Usnea Beard steps up. The bark-giant's hands are open." — what is said of them beside their own name is said of them
  const learned = {}; for (const r of refs.filter(r => r.maybe)) { const i = spans.findIndex(([a, b]) => r.at >= a && r.at < b), near = refs.filter(o => o !== r && !o.maybe && i >= 0 && o.at >= (spans[i - 1] || spans[i])[0] && o.at < (spans[i + 1] || spans[i])[1]);
    const only = [...new Set(near.map(o => o.p || null))]; if (only.length === 1 && only[0]) { (learned[only[0].name] = learned[only[0].name] || []).push(r.maybe); r.p = only[0]; r.maybe = null; } }
  const guess = (pro) => [...unnamed, ...partners].find(p => !p.pro || !pro || p.pro === pro) || null;
  /** Who a pronoun is: the first person of the nearest sentence that has one it could be. */
  const antecedent = (at, i, pro) => {
    for (let j = i; j >= -1; j--) {
      const [a, b] = j < 0 ? [-lead.length, 0] : spans[j], here = refs.filter(r => r.at >= a && r.at < Math.min(b, at) && (!r.pro || r.pro === pro || r.pro === "they"));
      if (here.length) return here[0];
    }
    return null;
  };
  for (const [i, [a, b]] of spans.entries()) {
    const m = all.slice(a, b), raw = text.slice(a, b), quoted = /["“]\u00b7/.test(m);
    const named = (src, flags = "") => [...m.matchAll(new RegExp(src, "g" + flags))].filter(h => !POINTING.test(m.slice(0, h.index)) && !SILENT.test(m.slice(h.index + h[0].length)));
    const speaks = (N) => ((quoted && (named(`["”],?\\s*(?:${SAY})\\s+${N}\\b(?!['’]s)`).length || named(`\\b${N}${ADV}(?:${SAY})\\b`).length || new RegExp(`\\b${N}\\s*:\\s*["“]`).test(m)))
      || named(`\\b${N}${ADV}(?:${SAY_NOW})\\b`).length || named(`\\b${N}['’]s\\s+(?:answer|reply|account|voice|story|version)\\s+(?:is|comes|was|came|carries|runs|drops|rises)\\b`).length ? "words"
      : named(`\\b${N}${ADV}(?:${DO_NOW})\\b`).length ? "answer" : null);
    let found = null;
    for (const p of partners) { const kind = speaks(called(p, learned[p.name])); if (kind) { found = { p, kind, sure: true }; break; } }
    if (!found) for (const r of refs) if (r.maybe && r.at >= a && r.at < b) { const kind = speaks(`[Tt]he\\s+${esc(r.maybe)}`); if (kind) { found = { p: guess(null), kind, sure: false }; break; } }
    if (!found) {
      // "…, he says, and he came to see", "\"Pip,\" he says", "He tells you…", "His answer is that…" — a line given to whoever "he" is
      const he = "(he|she|they)", his = "(his|her|their)", more = "(?:only\\s+|just\\s+|then\\s+)?";
      const tag = [["words", `["”],?\\s*${he}\\s+${more}(?:${SAY})\\b`], ["words", `^${he}\\s+${more}(?:${quoted ? SAY : SAY_NOW})\\b`], ["words", `[,;\u2014\u2013]\\s*${he}\\s+${more}(?:${SAY})\\b(?=\\s*[,.;:\u2014\u2013]|\\s+you\\b|$)`],
        ["words", `\\b${his}\\s+(?:answer|reply|words|account|story|version)\\s+(?:is|are|comes?|came|runs?|was|were|carry|carries)\\b`], ["answer", `^${he}\\s+${more}(?:${DO_NOW})\\b`]]
        .flatMap(([kind, src]) => named(src, "i").map(h => ({ kind, at: a + h.index + h[0].search(/\b(?:he|she|they|his|her|their)\b/i), pro: { his: "he", her: "she", their: "they" }[h[1].toLowerCase()] || h[1].toLowerCase() }))).sort((x, y) => x.at - y.at)[0];
      if (tag) {
        const who = antecedent(tag.at, i, tag.pro);
        if (who?.p) found = { p: who.p, kind: tag.kind, sure: true };
        else if (!who || who.maybe) { const p = guess(tag.pro); if (p && (people || who)) found = { p, kind: tag.kind, sure: false }; }
      }
    }
    if (found?.p && !theirOwn(raw, found.p.did)) out.push({ who: found.p.first, id: found.p.id, sentence: raw.trim(), at: a, end: b, kind: found.kind, sure: found.sure, ...(found.sure || unnamed.length < 2 ? {} : { among: unnamed.map(p => p.first) }) });
  }
  return out;
}

/** The telling with another player's words taken out: cut where they first speak, because all that follows is built on it; a nod or a yes is only lifted out.
 *  Ends on the wait, which is true: they answer on their own turn. `{ narration, cut: [sentences], whole }`. Pure. */
export function withoutTheirVoice(narration, partners = [], { people = null, action = "", only = () => true } = {}) {
  const text = String(narration || ""), hits = voicesPartner(text, partners, { people, action }).filter(only);
  if (!hits.length) return { narration: text, cut: [], whole: true };
  const stop = hits.find(h => h.kind === "words"), upTo = stop ? stop.at : text.length;
  let kept = ""; let from = 0;
  for (const h of hits.filter(h => h.kind === "answer" && h.at < upTo)) { kept += text.slice(from, h.at); from = h.end; }
  kept = (kept + text.slice(from, upTo)).replace(/[ \t]{2,}/g, " ").replace(/\s+$/, "").replace(/\s+([.,!?])/g, "$1");
  const wait = `You wait for ${(stop || hits[0]).who}'s answer.`;
  return { narration: kept ? (stop ? `${kept}\n\n${wait}` : kept) : wait, cut: hits.map(h => h.sentence), whole: false };
}

const TO = "ask|asks|tell|tells|greet|greets|show|shows|give|gives|hand|hands|offer|offers|thank|thanks|warn|warns|invite|invites|explain|explains|apologi[sz]e|talk|speak|say|answer|compare|share|confide|agree|question|call";
const toThem = (p) => ({ id: p.id, name: p.first, ...(p.of ? { of: shortName(p.of) || p.of } : {}) });
/** Which partner an action is for, or null: their name after a word of asking, telling, showing or giving ("Greet Vell and ask…", "Show the list to Vell"). Pure. */
export function partnerAddressed(label, partners = []) {
  const s = String(label || "");
  for (const p of partners) {
    const N = `(?:${[p.name, p.first].map(esc).join("|")})`;
    const to = new RegExp(`\\b(?:${TO})\\b([^.;!?]{0,60}?)\\b${N}\\b(?!['’]s)`, "gi");
    const then = new RegExp(`\\b(?:to|with|toward|towards|beside)\\s+${N}\\b(?!['’]s)[^.;!?]{0,30}?\\band\\s+(?:${TO})\\b(.{0,30})`, "i").exec(s);
    if (then && !/^\s+(?:the |[A-Z])/.test(then[1].replace(new RegExp(`^\\s+${N}`), ""))) return toThem(p);   // "Turn to Vell and ask what she made of it", not "…and ask Corvin"
    for (const h of s.matchAll(to)) {
      const between = h[1];
      // "Ask Corvin about Vell" is for Corvin: another name in between takes it, unless the words lead back ("Show Corvin's list to Vell")
      if (/\b(?:to|with)\s+$/i.test(between) || !/\b[A-Z][a-z]+/.test(between)) { if (!/\b(?:about|of|for|that|where|what|how|why|whether|if|behind|past|from)\s+$/i.test(between)) return toThem(p); }
    }
  }
  return null;
}
/** Marks each offered choice that is for a partner, in place: `choice.toPartner = { id, name }`. */
export function markPartnerChoices(choices, partners = []) {
  for (const c of Array.isArray(choices) ? choices : []) { const p = c && partnerAddressed(c.label, partners); if (p) c.toPartner = p; else if (c) delete c.toPartner; }
  return choices;
}

/** What the GM is told on a turn whose action reaches for another player. Null when it does not. Pure. */
export function partnerActionForGM(label, partners = []) {
  const p = partnerAddressed(label, partners);
  return p ? `⛔ THIS ACTION IS FOR ${p.name.toUpperCase()}, ${p.of ? `WHO CAME WITH ${p.of.toUpperCase()}, AND ANOTHER PERSON IS PLAYING THEM BOTH` : "WHOM ANOTHER PERSON IS PLAYING"}. Tell how it is said or done and how it reaches ${p.name}, and leave the answer open: no reply, no nod, no account, nothing ${p.name} knows or thinks. Then give the beat its body from what is yours — what the place and everybody else in it do in that moment — and offer choices that do not depend on what ${p.name} will say. ${p.name} answers on their own turn.` : null;
}
/** The second ask, with the GM's own sentences in front of it. Pure. */
export function voicedRetry(hits) {
  const who = [...new Set(hits.map(h => (h.among ? h.among.join(" or ") : h.who)))].join(" and ");
  return `These sentences speak for ${who}, whom another person is playing:\n${hits.slice(0, 6).map(h => `- ${h.sentence}`).join("\n")}\n${who} will answer on their own turn. If it was somebody else in the scene who said one of these, keep it, and say who by name in that sentence. Call every player's character by name wherever they appear. Emit the SAME turn again as one complete valid JSON object, with the same outcome, the same ops except any that record something ${who} said or decided here, and no words, report, nod or decision for ${who} anywhere in it. Tell how it reaches them and stop there; the rest of the scene is yours.`;
}

/** The turn's record without what another player's character is supposed to have said or settled in it: their word is theirs to give. Returns what was left
 *  out. Changes `turn` in place. */
export function dropTheirOps(turn, partners = []) {
  const out = [];
  const theirs = (f) => partners.some(p => [p.id, p.name, p.first].some(n => n && String(f?.saidBy || "").toLowerCase() === String(n).toLowerCase())
    || new RegExp(`\\b(?:${[p.name, p.first].map(esc).join("|")})\\b(?:\\s+[a-z]+ly)?\\s+(?:${SAY}|agreed|refused|decided|accepted|agrees|refuses|decides|accepts)\\b`).test(String(f?.text || f?.fact || f?.summary || "")));
  for (const k of ["factUpdates", "codexUpdates"]) if (Array.isArray(turn?.[k])) { const keep = turn[k].filter(f => !theirs(f)); if (keep.length < turn[k].length) { out.push(...turn[k].filter(theirs)); turn[k] = keep; } }
  return out;
}

/** ⛔ The whole rule, around one reply: read it; ask once more if it speaks for a partner; cut what is left. `ask(hits)` makes the second call and answers a
 *  turn or null. Returns `{ turn, voiced }` — `voiced` null when the telling was clean, so a clean turn costs nothing. */
export async function keepTheirVoice(turn, partners, ask, { people = null, action = "" } = {}) {
  // somebody the telling itself brought in is somebody who is here
  const here = (t) => ({ action, people: people ? [...people, ...[...(Array.isArray(t?.npcUpdates) ? t.npcUpdates : []), ...(Array.isArray(t?.scene?.npcsPresent) ? t.scene.npcsPresent : [])].filter(n => n?.name).map(n => ({ name: String(n.name), pro: n.pronouns }))] : null });
  const first = voicesPartner(turn?.narration, partners, here(turn));
  if (!first.length) return { turn, voiced: null };
  let out = turn, retried = false;
  try { const again = await ask(first); if (again && String(again.narration || "").trim() && Array.isArray(again.choices)) { out = again; retried = true; } } catch { /* the first telling stands, cut */ }
  // asked again, and told to name whoever spoke: what is still nobody's is taken for theirs. Where it could not be asked, only what is certainly theirs goes.
  const r = withoutTheirVoice(out.narration, partners, { ...here(out), only: h => retried || h.sure });
  if (!r.whole) { out.narration = r.narration; }
  dropTheirOps(out, partners);
  return { turn: out, voiced: { who: [...new Set(first.map(h => h.who))], sentences: first.map(h => h.sentence).slice(0, 4), retried, cut: r.cut.slice(0, 4) } };
}
