/* Singularity — engine/tags.js
 *
 * CCODE-822 (SPEC_aevi_agent_architecture §20 B): NAMES THAT KNOW WHO THEY ARE.
 * "If you say Pell, it might be the guy with the last name Pell, or it might be Pell Ran Marsh. That's fine, you can say Pell in the output, but the tag behind
 * it should be that specific person." (Erik, 2026-12-14)
 *
 * The GM writes `[[p:Pell Ran Marsh|Pell]]` in its telling. The tags are taken out at the door a telling comes in by (`untagTurn`, in gm.js), so everything after it
 * has plain words: the page, the chronicle, read-aloud, the money check, the save. What is left beside them is a list of who each name is.
 * ⛔ No `[[` can be shown, because nothing that shows is ever given one. A tag that names nobody is no tag: the name is linked as names always were.
 */

/** The letters a tag may begin with. The same as `things` in docs/ontology.json, which says what each kind is and where it is kept. */
export const KINDS = { p: "person", l: "place", o: "object", c: "creature", f: "faction", k: "craft", q: "quest", a: "arc", t: "thread" };
const TAG = /\[\[\s*([^[\]|]*?)\s*(?:\|\s*([^[\]]*?)\s*)?\]\]/g;
const arr = x => (Array.isArray(x) ? x : []);
const plain = s => String(s || "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/['’]s\b/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** An id with no words beside it still has to be read by somebody: "carol-lyall" is Carol Lyall. */
const readable = ref => (/[A-Z ]/.test(ref) ? ref : ref.split(/[-_]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(" "));

/** The words without their tags, and who the tags said they were. → { text, names: [{ k, ref, said }] }. Pure. */
export function untag(text) {
  const s = String(text ?? ""); if (!s.includes("[[") && !s.includes("]]")) return { text: s, names: [] };
  const names = [];
  const out = s.replace(TAG, (_, ref, said) => {
    const m = /^([a-z])\s*:\s*(.*)$/i.exec(ref), k = m && KINDS[m[1].toLowerCase()] ? m[1].toLowerCase() : null, who = (m ? m[2] : ref).trim(), words = said || (/^new$/i.test(who) ? "" : readable(who));
    if (k && who && words) names.push({ k, ref: who, said: words });
    return words;
  })
    // one that was cut off or mistyped: its words stay, and nothing of the tag
    .replace(/\[\[\s*[a-z]\s*:[^[\]|\n]{0,80}\|\s*/gi, "").replace(/\[\[\s*[a-z]\s*:\s*/gi, "").replace(/\[\[|\]\]/g, "");
  return { text: out, names };
}

/** A whole reply, as it came: every tag out of every string in it, and the names on `names`. Where a tag was put in a field that holds an id, the id is what stays. Changes what it is given, and returns it. */
export function untagTurn(turn) {
  if (!turn || typeof turn !== "object") return turn;
  const names = [], walk = (x, key, depth) => {
    if (typeof x === "string") {
      if (!x.includes("[[") && !x.includes("]]")) return x;
      const u = untag(x); names.push(...u.names);
      return /(?:^id|Id)$/.test(key) && u.names.length === 1 && !/^new$/i.test(u.names[0].ref) ? u.names[0].ref : u.text;
    }
    if (x && typeof x === "object" && depth < 10) for (const k of Object.keys(x)) x[k] = walk(x[k], Array.isArray(x) ? key : k, depth + 1);
    return x;
  };
  walk(turn, "", 0);
  const all = [...arr(turn.names).filter(n => n && n.k && n.said), ...names], seen = new Set();
  const kept = all.filter(n => { const at = `${n.k}|${plain(n.ref || n.id)}|${n.said}`; return !seen.has(at) && seen.add(at); }).slice(0, 40);
  if (kept.length) turn.names = kept; else delete turn.names;
  return turn;
}

const properName = s => /^\p{Lu}[\p{L}'’-]+(?:\s+(?:(?:of|the|de|von|du|la)\s+)*\p{Lu}[\p{L}'’-]+){0,3}$/u.test(String(s || "").trim());
/** Who each name is. `lists`: for each letter, [{ id, name, aliases?, card? }], the likeliest first; `card` is what the pop-up calls that kind.
 *  → { names: [{ k, id, name, said, card? }], fresh: [{ name, said }] of people nobody has met, bad: [what named nobody] }. Pure. */
export function resolveNames(names, lists = {}) {
  const out = [], fresh = [], bad = [];
  const among = (k, ref) => { const r = plain(ref), l = arr(lists[k]); return l.find(x => x?.id && plain(x.id) === r) || l.find(x => x?.id && [x.name, x.fullName, ...arr(x.aliases)].some(n => n && plain(n) === r)) || null; };
  for (const n of arr(names)) {
    if (!n?.said) continue;
    if (n.id && !n.ref) { out.push(n); continue; }   // known already
    let k = n.k, hit = null;
    if (!/^new$/i.test(n.ref)) {
      hit = among(k, n.ref);
      if (!hit) for (const other of Object.keys(lists)) if (other !== k && (hit = among(other, n.ref))) { k = other; break; }   // the right name under the wrong letter
    }
    if (hit) { out.push({ k, id: hit.id, name: hit.name || n.said, said: n.said, ...(hit.card ? { card: hit.card } : {}) }); continue; }
    const name = n.k !== "p" ? null : properName(n.ref) && !/^new$/i.test(n.ref) ? n.ref : properName(n.said) ? n.said : null;
    if (name) { if (!fresh.some(f => f.name === name)) fresh.push({ name, said: n.said }); continue; }
    bad.push(n.ref);
  }
  return { names: out.slice(0, 24), fresh: fresh.slice(0, 3), bad };
}

const wordAt = (text, w) => new RegExp(`(?<![\\p{L}\\p{N}])${String(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "u").test(text);
/** How well a telling kept to it, for the developer's page: `said` names on record were in it, `tagged` of them say who they are. `index`: whois.js `knownIndex`. Pure. */
export function countNames(text, { names = [], bad = [], index = [] } = {}) {
  const told = String(text || ""), tagged = arr(names).filter(n => wordAt(told, n.said)), covered = new Set(tagged.flatMap(n => [n.id, plain(n.said), plain(n.name)]));
  const bare = []; let rest = tagged.reduce((t, n) => t.split(n.name).join(" ").split(n.said).join(" "), told);
  for (const e of arr(index)) { if (["tier", "title"].includes(e.kind) || !e.name || !wordAt(rest, e.name)) continue; rest = rest.split(e.name).join(" "); if (!covered.has(e.id) && !covered.has(plain(e.name))) { bare.push(e.name); covered.add(e.id); } }
  return { tagged: tagged.length, said: tagged.length + bare.length, bare: bare.slice(0, 12), bad: arr(bad).length };
}

/** The last turns' counts as one line for the developer's page and the report. null before there is one. Pure. */
export function tagsSaid(rows) {
  const l = arr(rows); if (!l.length) return null;
  const sum = k => l.reduce((n, r) => n + (Number(r?.[k]) || 0), 0), said = sum("said"), tagged = sum("tagged"), most = xs => Object.entries(xs.reduce((m, x) => ({ ...m, [x]: (m[x] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, times]) => ({ name, times }));
  return { turns: l.length, said, tagged, share: said ? Math.round((tagged / said) * 100) : null, bad: sum("bad"), missed: most(l.flatMap(r => arr(r?.bare))), wrong: most(l.flatMap(r => arr(r?.wrong))) };
}

const NOT_A_NAME = /^(?:the|of|and|old|young|lord|lady|ser|sir|captain|elder|master|mistress|warden|brother|sister|mother|father)$/i;
/** ⛔ TWO PEOPLE, ONE NAME, AND NO TAG. A part of a name that more than one person on record goes by, used on its own, with nothing to say which. → [{ word, who: [full names] }]. Pure. */
export function whichOne(text, names, people) {
  const told = String(text || ""), by = new Map();
  for (const p of arr(people)) for (const w of new Set(String(p?.name || "").replace(/\([^)]*\)/g, " ").split(/[\s,]+/))) if (w.length > 2 && /^\p{Lu}/u.test(w) && !NOT_A_NAME.test(w)) (by.get(w) || by.set(w, []).get(w)).push(p.name);
  const out = [];
  for (const [word, who] of by) {
    const all = [...new Set(who)]; if (all.length < 2 || arr(names).some(n => wordAt(n.said, word) || wordAt(n.name, word))) continue;
    if (all.some(n => told.includes(n))) continue;   // the whole name is there: it says which
    if (wordAt(told, word)) out.push({ word, who: all.slice(0, 4) });
  }
  return out.slice(0, 3);
}

/** Where each name is first said in the plain words: [{ at, n }], none over another, in order. */
function firstSaid(text, names) {
  const spots = [];
  for (const n of arr(names).filter(x => x?.said && x.name).sort((a, b) => b.said.length - a.said.length)) {
    const rx = new RegExp(`(?<![\\p{L}\\p{N}])${n.said.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "gu");
    for (const m of text.matchAll(rx)) if (!spots.some(s => m.index < s.at + s.n.said.length && s.at < m.index + n.said.length)) { if (!spots.some(s => s.n.said === n.said)) spots.push({ at: m.index, n }); break; }
  }
  return spots.sort((a, b) => a.at - b.at);
}
/** The telling as the GM wrote it, for the GM to read back: its own tags on the first of each name. Pure. */
export function retag(text, names) {
  const s = String(text || ""); let out = "", from = 0;
  for (const { at, n } of firstSaid(s, names)) { out += `${s.slice(from, at)}[[${n.k}:${n.name}|${n.said}]]`; from = at + n.said.length; }
  return out + s.slice(from);
}
/** Is this word somebody else's name somewhere in it: "Ansel Orrow", where the only Ansel on record is Ansel Brae Tollen? A capital that only begins a sentence ("Then Ansel") is no name. Pure. */
function inAnotherName(text, w, name) {
  const own = new Set(plain(name).split(" ")), x = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), other = c => !!c && !own.has(plain(c)) && !NOT_A_NAME.test(c);
  for (const m of text.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${x}(?![\\p{L}\\p{N}'’])`, "gu"))) {
    if (other(/^ (\p{Lu}[\p{L}'’-]+)/u.exec(text.slice(m.index + w.length, m.index + w.length + 40))?.[1])) return true;
    if (other(/[\p{Ll},;:] (\p{Lu}[\p{L}'’-]+) $/u.exec(text.slice(Math.max(0, m.index - 40), m.index))?.[1])) return true;
  }
  return false;
}
/** ⛔ CCODE-825 (Aevi's F227) · 0 OF 5. The rule was in the prompt, and beside it were the last three tellings with every name in them plain, because nobody had tagged those: what the GM reads of its own is how it writes. So its
 *  own tellings are read back to it with who everybody is, whether it said so at the time or not. `lists`: { p, l } as for `resolveNames`; `folk`: the people on record, for a short name that only one of them goes by; `not`: the
 *  player's own. ⛑ For the GM's eyes only: what a telling really tagged stays as it was, and is what is counted. The names, with the ones found by their spelling added. Pure. */
export function namesTold(text, names, { lists = {}, folk = [], not = [] } = {}) {
  const told = String(text || ""), out = [...arr(names)], has = n => out.some(x => plain(x.name) === plain(n)), own = new Set(arr(not).flatMap(n => [plain(n), ...plain(n).split(" ")]).filter(Boolean));
  for (const k of ["p", "l"]) for (const e of arr(lists[k])) if (e?.id && properName(e.name) && !own.has(plain(e.name)) && !has(e.name) && told.includes(e.name) && wordAt(told, e.name) && !inAnotherName(told, e.name, e.name)) out.push({ k, id: e.id, name: e.name, said: e.name });
  const by = new Map(), taken = w => out.some(x => x.said !== x.name && x.said === w);
  for (const p of arr(folk)) for (const w of new Set(String(p?.name || "").replace(/\([^)]*\)/g, " ").split(/[\s,]+/))) if (w.length > 2 && /^\p{Lu}/u.test(w) && !NOT_A_NAME.test(w) && !own.has(plain(w))) by.set(w, by.has(w) && by.get(w)?.name !== p.name ? null : p);
  let rest = out.reduce((t, n) => t.split(n.name).join(" "), told);
  for (const [w, p] of by) if (p && p.name !== w && !has(p.name) && !taken(w) && wordAt(rest, w) && !inAnotherName(rest, w, p.name)) out.push({ k: "p", id: p.id, name: p.name, said: w });
  return out.slice(0, 24);
}
/** …and for a mind, the keeper, anybody who finds people by their names: the whole name wherever only a part of it was said. Pure. */
export function spelled(text, names) {
  return arr(names).filter(n => n?.k === "p" && n.name && n.said && n.said !== n.name && plain(n.said).split(" ").every(w => plain(n.name).split(" ").includes(w))).reduce((t, n) => {
    const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), whole = new RegExp(`${esc(n.name)}|(?<![\\p{L}\\p{N}])${esc(n.said)}(?![\\p{L}\\p{N}])`, "gu");
    return t.replace(whole, n.name);
  }, String(text || ""));
}
/** The same for a list of tellings. Pure. */
export const spelledRows = rows => arr(rows).map(r => (r?.names?.length && r.narration ? { ...r, narration: spelled(r.narration, r.names) } : r));

/** For anybody who reads a telling after it was told: who the short names in it are. "" when they are all whole. Pure. */
export function whoIsWho(names) {
  const said = [], seen = new Set();
  for (const n of arr(names)) { if (!n?.name || !n.said || plain(n.said) === plain(n.name) || seen.has(n.said)) continue; seen.add(n.said); said.push(`"${n.said}" is ${n.name}`); }
  return said.length ? said.slice(0, 8).join("; ") : "";
}
