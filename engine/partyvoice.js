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

/** The other players of a scene, as a telling may call them, with what each last did on their own turn — and whoever walks with them, who is theirs too
 *  (Aevi's addendum 1b: one GM named another player's light and gave it lines). Somebody who walks with me as well is mine to hear. Pure. */
export function partnersOf(scene, myId) {
  const party = scene?.party || [], mine = new Set((party.find(m => m.characterId === myId)?.with || []).map(n => String(n).toLowerCase()));
  return party.filter(m => m.characterId !== myId && m.name).flatMap(m => {
    const last = [...(scene.beats || [])].reverse().find(b => b.by === m.characterId), did = last ? [last.label, last.summary, last.told].filter(Boolean).join(" ") : "";
    return [{ id: m.characterId, name: m.name, first: shortName(m.name) || m.name, did },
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

/** ⛔ WHERE A TELLING SPEAKS FOR ANOTHER PLAYER. `[{ who, id, sentence, at, end, kind: "words"|"answer" }]` in order. `words` is speech or a report of
 *  speech; `answer` a nod, a yes, a decision. Gestures with neither words nor decision ("Vell turns from the mast") are the GM's to tell. Pure. */
export function voicesPartner(narration, partners = []) {
  const text = String(narration || ""), all = masked(text), out = [];
  if (!partners.length || !text.trim()) return out;
  const spans = sentencesOf(text);
  for (const [a, b] of spans) {
    const m = all.slice(a, b), raw = text.slice(a, b);
    for (const p of partners) {
      const N = `(?:${[...new Set([p.name, p.first])].sort((x, y) => y.length - x.length).map(esc).join("|")})`;
      const quoted = /["“]\u00b7/.test(m);
      const named = (src, flags = "") => [...m.matchAll(new RegExp(src, "g" + flags))].filter(h => !POINTING.test(m.slice(0, h.index)) && !SILENT.test(m.slice(h.index + h[0].length)));
      const words = (quoted && (named(`["”],?\\s*(?:${SAY})\\s+${N}\\b(?!['’]s)`).length || named(`\\b${N}${ADV}(?:${SAY})\\b`).length || new RegExp(`\\b${N}\\s*:\\s*["“]`).test(m)))
        || named(`\\b${N}${ADV}(?:${SAY_NOW})\\b`).length || named(`\\b${N}['’]s\\s+(?:answer|reply|account|voice|story|version)\\s+(?:is|comes|was|came|carries|runs|drops|rises)\\b`).length;
      const answer = !words && named(`\\b${N}${ADV}(?:${DO_NOW})\\b`).length;
      let hit = words ? "words" : answer ? "answer" : null;
      if (!hit && (quoted || /^(?:She|He|They)\s+(?:only\s+|just\s+)?(?:tells?|answers?|explains?|repl(?:y|ies)|admits?|agrees?|refuses?|nods?)\b/.test(m)) && /(?:^(?:She|He|They)\s+(?:only\s+|just\s+)?(?:tells?|explains?|admits?|agrees?|refuses?|nods?)\b|["”],?\s*(?:she|he|they)\s+(?:says?|asks?|answers?|repl(?:y|ies)|tells?|murmurs?|whispers?|adds?)\b|^["“\u00b7]{0}(?:She|He|They)\s+(?:says?|asks?|answers?|repl(?:y|ies)|adds?|murmurs?|whispers?)\b)/.test(m)) {
        // "Vell turns. 'I saw it,' she says." — a line given to whoever the sentence before was about, and only when that was the partner and nobody else
        const prev = spans[spans.findIndex(x => x[0] === a) - 1], before = prev ? all.slice(prev[0], prev[1]) : "";
        const others = before.replace(new RegExp(N, "g"), "").match(/(?!You\b|Your\b)\b[A-Z][a-z]+/g) || [];
        if (new RegExp(`^(?:${N}\\b(?!['’]s)|You\\b[^.]*\\b${N}\\b)`).test(before) && !others.length) hit = "words";
      }
      if (hit && !theirOwn(raw, p.did)) { out.push({ who: p.first, id: p.id, sentence: raw.trim(), at: a, end: b, kind: hit }); break; }
    }
  }
  return out;
}

/** The telling with another player's words taken out: cut where they first speak, because all that follows is built on it; a nod or a yes is only lifted out.
 *  Ends on the wait, which is true: they answer on their own turn. `{ narration, cut: [sentences], whole }`. Pure. */
export function withoutTheirVoice(narration, partners = []) {
  const text = String(narration || ""), hits = voicesPartner(text, partners);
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
  const who = [...new Set(hits.map(h => h.who))].join(" and ");
  return `These sentences speak for ${who}, whom another person is playing:\n${hits.slice(0, 6).map(h => `- ${h.sentence}`).join("\n")}\n${who} will answer on their own turn. Emit the SAME turn again as one complete valid JSON object, with the same outcome, the same ops except any that record something ${who} said or decided here, and no words, report, nod or decision for ${who} anywhere in it. Tell how it reaches them and stop there; the rest of the scene is yours.`;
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
export async function keepTheirVoice(turn, partners, ask) {
  const first = voicesPartner(turn?.narration, partners);
  if (!first.length) return { turn, voiced: null };
  let out = turn, retried = false;
  try { const again = await ask(first); if (again && String(again.narration || "").trim() && Array.isArray(again.choices)) { out = again; retried = true; } } catch { /* the first telling stands, cut */ }
  const r = withoutTheirVoice(out.narration, partners);
  if (!r.whole) { out.narration = r.narration; }
  dropTheirOps(out, partners);
  return { turn: out, voiced: { who: [...new Set(first.map(h => h.who))], sentences: first.map(h => h.sentence).slice(0, 4), retried, cut: r.cut.slice(0, 4) } };
}
