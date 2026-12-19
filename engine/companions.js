// companions.js — traveling companions: present in every scene, voiced by the GM,
// mechanically helpful where their nature fits. Companion definitions are content
// (content/packs/*/companions/); a character carries only the ids of who travels
// with them. Same law as everywhere: data describes, engine computes, GM narrates.

import { isPartnerAdjacent, relationshipLabel } from "./npcs.js";
import { swapPronouns } from "./pronouns.js";
import { smartClamp, playerText } from "./namematch.js"; // SNG-200B §2c: a companion's witnessed-deed memory is model prose

/** SNG-108: romantic partners at the party-adjacent stage travel with you in all but the mechanics.
 *  They are NOT recruited companions (no catalog def / assistTags) — they're a companion by
 *  RELATIONSHIP, surfaced with their bond stage so "his woman, basically in the party" reads true. */
export function partnerAdjacentNpcs(character, rules = null) {
  return Object.values(character?.npcRegistry || {})
    .filter(n => isPartnerAdjacent(n, rules) && n.status !== "dead" && n.status !== "departed")
    .map(n => ({ id: n.id, name: n.name, label: relationshipLabel(n), status: n.status }));
}

/** Assist bonus: +N once per companion whose assistTags intersect the action's
 *  intent tags (capped). Data-driven from rules.baseChance. */
export function ensureBonds(character) {
  character.companionBonds = character.companionBonds || {};
  // ⛔ SNG-361 — THE HONEST MARK ON A SAVE THAT PREDATES THE LOG. Silas has bond 10 with three
  // companions and no record of how or when he got there, and there is no reconstruction that would not be
  // a guess wearing a number's clothes. So the save is STAMPED rather than backfilled:
  //   bondLogFrom: null  → this character's bond history is UNKNOWABLE; every derived figure is a bound.
  //   bondLogFrom: <n>   → logging began at action n; figures after it are founded.
  // ⚠️ A character with existing bonds gets `null` even though logging starts now, because the part
  // that matters — how long they have been at 10 — is exactly the part that was never written down.
  if (character.bondLogFrom === undefined) {
    const hadBonds = Object.values(character.companionBonds).some(v => Number(v) !== 0);
    character.bondLogFrom = hadBonds ? null : (Number.isFinite(character.actionCount) ? character.actionCount : 0);
  }
  return character;
}

/** SNG-200 §1: how many milestone stages this companion's CONTENT authors (default 1). */
export function companionStageCount(stages) {
  return Array.isArray(stages) && stages.length ? stages.length : 1;
}

/** SNG-200 §1: the bond thresholds at which stages 2..n unlock. Before this the code knew exactly TWO
 *  stages — so Marrow's authored third stage was unreachable and a bond of 10 sat inert at stage 2 forever
 *  (Huginn). The final authored stage now reaches the TOP of the bond scale (`maxBond`); stage 2 stays at
 *  the authored `stage2At` so no existing save's stage regresses; middle stages spread linearly between.
 *  Returns thresholds for stages 2,3,…,n (length n-1). Pure. */
export function companionStageThresholds(stageCount, rules) {
  const n = Math.max(1, stageCount | 0);
  if (n <= 1) return [];
  const t = rules?.companions?.tiers || {};
  const s2 = t.stage2At ?? 8;
  const top = t.maxBond ?? 10;                 // the final authored stage lands here — the scale reaches it
  if (n === 2) return [s2];                     // one milestone — unchanged, no regression
  const out = [];
  for (let k = 2; k <= n; k++) out.push(Math.round(s2 + (top - s2) * (k - 2) / (n - 2)));
  return out;
}

/** ⛔ CCODE-1132 (Erik, 12-18: "the aevi stage should be the one where she can start taking coherent shape.. that's where her mind arrives enough to be a
 *  woman - at a certain point she can take full physical form as well"): A SHAPE IS AUTHORED BY STAGE, and turned into the bond that stage begins at, once,
 *  when the content loads, so every reader asks a bond (`shapeAt`, and `fullFormAt` for full physical form). A legend's follow the stages of the companion
 *  that is part of it (`companionId`). A stage the record hasn't written yet never comes (`bond: null`). Changes `content`. */
export function resolveShapes(content = {}) {
  const rules = content.rules || {}, comps = content.companions || {};
  const bondAt = (stages, stage) => { const n = companionStageCount(stages), s = Number(stage) || 0; return s <= 1 ? 0 : s > n ? null : companionStageThresholds(n, rules)[s - 2]; };
  const fix = (rec, stages) => { for (const k of ["shapeAt", "fullFormAt"]) { const a = rec?.[k]; if (a && typeof a === "object" && a.stage != null) a.bond = bondAt(stages, a.stage); } };
  for (const c of Object.values(comps)) fix(c, c?.stages);
  for (const n of Object.values(content.npcs || {})) if (n?.companionId && comps[n.companionId]) {
    fix(n, comps[n.companionId].stages);
    if (!n.shapeLook && comps[n.companionId].shapeLook) n.shapeLook = comps[n.companionId].shapeLook;   // CCODE-1153: one being, one look in each shape, whichever of the two is on the page
  }
}

/** CCODE-1153: how far a shape that comes with a bond has come, for this character: "coherent", "physical", or null. The bond with them, or with the companion that is part of them. Pure. */
export function formHeld(rec, character = null) {
  if (!rec?.shapeAt?.shape) return null;
  const held = Math.max(0, ...[rec.id, rec.companionId].filter(Boolean).map(id => Number(character?.companionBonds?.[id]) || 0)), reached = (a) => a?.bond != null && held >= Number(a.bond);   // CCODE-1132: a stage not written yet never comes
  return !reached(rec.shapeAt) ? null : reached(rec.fullFormAt) ? "physical" : "coherent";
}

/** SNG-200 §1: the stage a bond has reached against this companion's authored stage count. Pure. */
export function companionStageForBond(bond, stageCount, rules) {
  const th = companionStageThresholds(stageCount, rules);
  let stage = 1;
  for (let i = 0; i < th.length; i++) if ((bond ?? 0) >= th[i]) stage = i + 2;
  return Math.min(stage, Math.max(1, stageCount | 0));
}

/** SNG-200: current bond + the stage it has reached. Pass the companion's authored `stages` (the catalog
 *  def's) to use the full ladder; without it, a legacy 2-stage read so a caller lacking the def never breaks. */
export function bondOf(character, companionId, rules, stages = null) {
  const b = character.companionBonds?.[companionId] ?? 0;
  if (stages != null) {
    const n = companionStageCount(stages);
    return { bond: b, stage: companionStageForBond(b, n, rules), stageCount: n };
  }
  const stage2At = rules?.companions?.tiers?.stage2At ?? 8;
  return { bond: b, stage: b >= stage2At ? 2 : 1, stageCount: 2 };
}

/** PURE. CCODE-755 (U22) — A STAGE'S WORDS AS THE PLAYER READS THEM. `narrationHints` is written for the narrator and shown to the player, so
 *  Marrow's reward read "⛔ IT TALKS NOW — … ⚠️ IT WILL NOT DISCUSS THE FACT THAT IT IS TALKING." The glyphs go, a note addressed to the GM
 *  goes whole, and a shouted run is said at an ordinary volume (one capitalised word alone is emphasis, and stays). A stage may carry its
 *  own `playerText`, which wins. The narrator still gets the original. */
export function stageTextForPlayer(st) {
  if (st?.playerText) return playerText(st.playerText);
  const kept = String(st?.narrationHints || "").split(/(?=[⛔⚠⚑⛑]\uFE0F?)/u).map(playerText).filter(s => s && !/^GM\b/.test(s)).join(" ");
  return kept.replace(/(^|[.!?]["”]?\s+)?\b([A-Z]{2,}|I)(?:(?:,? |['’])(?:[A-Z]+)\b)+/g, (run, start, _w, at) => {
    if (!/[A-Z]{2,}/.test(run)) return run;
    const low = run.toLowerCase().replace(/\bi\b/g, "I");
    return start != null || at === 0 ? low.replace(/[a-z]/, c => c.toUpperCase()) : low;
  });
}

/** SNG-200 §4: the codex payload for a companion — a person node that accumulates who they are and the
 *  stage the relationship has reached. ⛔ NEVER carries `hooks` (GM-eyes-only, §5) — only player-facing
 *  stage prose. entityId is companion-namespaced so it never collides with a same-named NPC. Pure. */
export function companionCodexUpdate(c, bondInfo = null) {
  const stageDef = bondInfo && Array.isArray(c?.stages) ? c.stages.find(st => st.stage === bondInfo.stage) : null;
  const fact = stageDef ? `${stageDef.name} — ${stageTextForPlayer(stageDef)}`.trim().replace(/ —\s*$/, "") : (c?.role || "travels with you");
  return { entityId: `companion-${c?.id || c?.canonicalName || c?.name || "unknown"}`, label: c?.name || "A companion", kind: "person", fact };
}

const COMPANION_MEMORY_CAP = 12;
/** SNG-200B §2c: a companion GAINS MEMORY — it carries the deeds it witnessed at your side, so it can refer
 *  to your shared history in character ("it did not leave, and it did not lie to you"). Erik named this: a
 *  companion that cannot refer to what it has been through is being relabelled, not evolving. Each active
 *  companion witnesses each deed of the turn; the memory keeps the most SIGNIFICANT (by |weight|, oldest
 *  dropped first) up to a cap, in chronological order for narration. Deduped on text. Returns the entry or null. */
export function noteCompanionWitnessed(character, companionId, deed) {
  if (!companionId || !deed?.description) return null;
  character.companionMemory = character.companionMemory || {};
  const mem = character.companionMemory[companionId] || (character.companionMemory[companionId] = []);
  const entry = { text: smartClamp(String(deed.description), 200), weight: Math.max(-3, Math.min(3, deed.weight | 0)), day: deed.day ?? null };
  if (mem.some(m => m.text === entry.text)) return null; // already remembered
  mem.push(entry);
  if (mem.length > COMPANION_MEMORY_CAP) {
    // drop the LEAST significant (lowest |weight|, oldest on a tie) — keep what mattered, stay chronological
    let worst = 0;
    for (let i = 1; i < mem.length; i++) {
      const less = Math.abs(mem[i].weight) < Math.abs(mem[worst].weight);
      const tie = Math.abs(mem[i].weight) === Math.abs(mem[worst].weight) && (mem[i].day ?? 0) < (mem[worst].day ?? 0);
      if (less || tie) worst = i;
    }
    mem.splice(worst, 1);
  }
  return entry;
}

/** SNG-200B §2c: the companion's remembered shared history, for the GM — so it speaks to what it lived
 *  through with the character, not just what it can do. The most recent few, in the companion's voice-frame. */
export function companionMemoryForGM(character, companionId) {
  const mem = character?.companionMemory?.[companionId];
  if (!mem?.length) return null;
  return mem.slice(-4).map(m => m.text).join("; ");
}

/** Grow a bond through shared life: deeds witnessed, assists used, encounters
 *  weathered. GM has NO op for this — engine-owned entirely. Returns events. */
export function growBond(character, companionId, kind, rules, stages = null, opts = {}) {
  ensureBonds(character);
  const g = rules?.companions?.bondGrowth?.[kind] ?? 0;
  const before = character.companionBonds[companionId] ?? 0;
  const after = Math.max(-10, Math.min(10, Math.round((before + g) * 100) / 100));
  character.companionBonds[companionId] = after;
  // ⛔ CCODE-199: A COMPANION-TAUGHT CRAFT RIDES THIS NUMBER. `progression: "stage"` abilities take their
  // rank from the bond stage, and this is the one place a bond moves — so the sync lives here rather than in
  // sixteen readers of `owned.level`. `opts.catalog` and `opts.companions` are optional: a caller that does
  // not pass them simply does not sync, and the load-time pass catches it.
  if (opts.catalog && opts.companions) {
    const moved = syncStageTaughtRanks(character, opts.catalog, opts.companions, rules);
    if (moved.length) opts.onStageRank?.(moved);
  }
  // ⛔ SNG-361 — THE APPEND-ONLY BOND LOG. `companionBonds` is a SCALAR: {marrow: 10}. No history, no
  // timestamps, no per-source counter. Encounters (+1.5, the dominant source) and assists (+0.25) mutated
  // it and vanished, so the question "what fraction of the campaign was spent at max bond" had no
  // answerable form — and both of us answered it anyway. Aevi's 83% was inferred and labelled measured;
  // my rebuild on deed timestamps got ≥30%, founded but a LOWER BOUND on an unmeasurable, because deeds
  // are the slowest of the three sources and the only one that leaves a trace.
  //
  // ⚠️ `actionCount` IS THE LOAD-BEARING FIELD (her words, and she is right): it is the unit the
  // harness plots against and the unit Erik feels. Day alone cannot answer "what fraction of the campaign."
  //
  // ⚠️ ONE LOG FOR ONE MEASUREMENT. Explicitly not event-sourcing character state — this exists
  // because a single figure was declared load-bearing and turned out unreadable. If the same gap appears
  // for standing or aptitudes that is its own finding, not a licence to generalise from here.
  if (g) {
    character.bondLog = Array.isArray(character.bondLog) ? character.bondLog : [];
    character.bondLog.push({ companionId, kind, delta: Math.round(g * 100) / 100,
      day: character.clock?.day ?? null, worldDay: opts.worldDay ?? null, actionCount: character.actionCount ?? null });
  }
  const t = rules?.companions?.tiers || {};
  const events = [];
  if (before < (t.grantAt ?? 6) && after >= (t.grantAt ?? 6)) events.push("grant");
  // SNG-200 §1: a stage event for EVERY authored stage the bond just crossed (was only ever "stage2").
  // The legacy "stage2" is kept alongside "stage:2" so any existing reader still fires.
  const n = stages != null ? companionStageCount(stages) : 2;
  const th = companionStageThresholds(n, rules);
  for (let i = 0; i < th.length; i++) {
    if (before < th[i] && after >= th[i]) {
      events.push(`stage:${i + 2}`);
      if (i + 2 === 2) events.push("stage2");
    }
  }
  return { bond: after, events };
}

/** ⛔ CCODE-748 (Aevi's F19) — "AIDED BY QUILL" WHILE QUESTIONING QUILL. Is this action aimed AT the companion? Read from the choice's own words: they
 *  are asked, watched, tested or doubted, or a craft is laid on them. "Ask Quill to hold the lamp" and "with Quill" are help, and stay help. */
export function aimedAt(c, words = "") {
  const text = String(words || ""); if (!text) return false;
  const names = [...new Set([c?.name, c?.canonicalName].filter(Boolean).flatMap(n => [String(n), String(n).split(/\s+/)[0]]))].map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!names.length) return false;
  const who = `(?:${names.join("|")})(?![\\p{L}])`;
  const doing = "ask|question|press|confront|watch|study|read|test|tell|accuse|challenge|probe|interrogate|examine|search|catch|corner|warn|face|doubt|demand|call out|look at|listen to";
  const helps = "(?!\\s+to\\s+(?!explain|tell|answer|say|admit|swear|account|confess|own|repeat|look\\s+(?:at\\s+)?(?:me|you)))(?!\\s+(?:and\\s+(?:I|me|you)|for\\s+help)\\b)";
  return new RegExp(`\\b(?:${doing})\\b(?:\\s+(?:of|at|on|to))?\\s+${who}${helps}`, "iu").test(text)
    || new RegExp(`\\b(?:on|from|whether|if|of|about)\\s+${who}(?:['’]s\\s+(?:answer|words?|face|hands?|story|claim|account|denial|silence|eyes)|\\s*(?:[.,;:?!]|$)|\\s+(?:is|was|did|has|had|knows?|knew|lied|lies|cut|took|told))`, "iu").test(text);
}

export function companionBonus(activeCompanions, actionTags = [], rules, character = null, words = "") {
  const per = rules.baseChance.companionBonus ?? 5;
  const cap = rules.baseChance.companionBonusCap ?? 10;
  let bonus = 0;
  const helpers = [];
  for (const c of activeCompanions || []) {
    if ((c.assistTags || []).some(t => actionTags.includes(t)) && !aimedAt(c, words)) {
      bonus += per;
      helpers.push(c.name);
    }
  }
  let effCap = cap;
  if (character) {
    const t = rules?.companions?.tiers || {};
    if ((activeCompanions || []).some(c => (character.companionBonds?.[c.id] ?? 0) >= (t.assistCapBonusAt ?? 3))) {
      effCap = cap + (t.assistCapBonus ?? 3);
    }
  }
  return { bonus: Math.min(effCap, bonus), helpers, cap: effCap, per };
}

/** Context block for the GM prompt describing everyone traveling with the character. */
export function companionsForGM(activeCompanions, character = null, rules = null) {
  if (!activeCompanions?.length) return null;
  return activeCompanions.map(c => {
    const b = character && rules ? bondOf(character, c.id, rules, c.stages) : null;
    const stageDef = b && c.stages ? c.stages.find(st => st.stage === b.stage) : null;
    const bondLine = b ? `\nBond with the character: ${b.bond} (${b.bond >= 6 ? "deep" : b.bond >= 3 ? "grown" : b.bond <= -3 ? "strained" : "forming"}), stage ${b.stage}${stageDef ? ` "${stageDef.name}" — ${stageDef.narrationHints}` : ""}` : "";
    // SNG-200B §2c: the companion's MEMORY — what it has been through with you, to speak to as shared history.
    const memory = character ? companionMemoryForGM(character, c.id) : null;
    const memLine = memory ? `\nWhat it has witnessed at your side (its memory — let it refer to this as shared history, in character; never as a list): ${memory}` : "";
    // ⛔ CCODE-444 (Erik: "the same for companion sink and well effects"): an aura the character has stilled moves no ground — say so
    const stilled = character?.aurasOff?.[c.id] && Number(c.substrateAura) ? `\nIts aura is STILLED at the character's word: it moves no ground now. Narrate the quiet, not the field.` : "";
    const pos = /^she/i.test(String(c.pronouns || "")) ? "her" : /^he/i.test(String(c.pronouns || "")) ? "his" : "their";
    // CCODE-1130, 1132: coherent first (the mind arrives enough to be a woman), full physical form at a later stage
    const shaped = !c.shape ? "" : c.form === "physical" ? `\nAt this bond ${c.name} has taken full physical form, a ${c.shape}, and keeps it. Describe ${c.name} so.`
      : `\nAt this bond ${c.name} can take a coherent shape: ${pos} mind has arrived enough to be a ${c.shape}. Not yet full physical form. Describe ${c.name} so.`;
    return companionLine(c) + bondLine + memLine + stilled + shaped;
  }).join("\n\n");
}

function companionLine(c) {
  return (c =>
    `### ${c.name} [${c.id}] — ${c.role}${c.seems ? `\nSpoken of as: ${c.seems}, its. Never she or he, in the telling or in anybody's mouth: whatever else is true of ${c.name} is not known yet, and the reader must not learn it from a word` : ""}${c.gender ? `\nGender: ${c.gender}, ${c.pronouns || COMPANION_GENDERS[c.gender] || ""}${c.gender === "neither" ? ". This is the player's choice and outranks any she or he in the lines below" : ""}` : ""}\nAppearance: ${c.appearance}\nPersona: ${c.persona}\nVoice: ${c.voiceHints}\nKnows: ${(c.knowledge || []).join("; ")}\nBoundaries: ${c.boundaries}\n${c.hooks || ""}`
  )(c);
}

/** ⛔ CCODE-747 (ERIK, 2026-12-12, through Aevi's P25) — WHO YOUR COMPANION IS, AT YOUR TABLE: "document this as an option in the character build to
 *  set the gender of the Quill companion." The content says what they are by default; the player may say otherwise, when they choose them or
 *  later on Repair, and everything follows: the card, the portrait, and what the GM is told. Kept on the character (`companionGenders`), never
 *  on the shared record, so one player's Quill does not change another's. */
export const COMPANION_GENDERS = { female: "she/her", male: "he/him", neither: "they/them" };
const FAMILY = { female: "fem", male: "masc" };
// what a swap must not touch: ids, tags, numbers' labels, and the authors' notes to each other
const NOT_PROSE = /^(_|id$|name$|canonicalName$|assistTags$|axes$|attribute$|kind$|tradition|sex$|gender$|pronouns$)/;
const inProse = (v, f, key = "") => NOT_PROSE.test(key) ? v : typeof v === "string" ? f(v) : Array.isArray(v) ? v.map(x => inProse(x, f)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, inProse(x, f, k)])) : v;

/** Text written about a companion, read in the gender chosen for them. Unchanged where nothing was chosen, or where no swap is safe. */
export function companionProse(base, chosen, text) {
  const own = String(base?.gender || "").toLowerCase();
  return chosen !== own && FAMILY[chosen] && FAMILY[own] ? swapPronouns(text, FAMILY[own]) : text;
}

/** Does this companion still seem to be something they are not, to this character? `presents: {as, untilStage}` in the content; the stage is the bond's. Pure. */
export function seemsStill(base, character = {}, rules = null) {
  return !!base?.presents?.as && bondOf(character || {}, base.id, rules, base.stages || []).stage < (Number(base.presents.untilStage) || 2);
}

/** One companion as this character knows them: the name they were given, and the gender. `base` is the content's record, and is not changed. */
/** ⛔ CCODE-911 (ERIK 12-15: "fix not giving Marrow away"; Aevi's P56). A companion who still seems "it" (Marrow, until bond stage 3) is spoken of as it, and
 *  the companion block says so, and the telling still slips now and then: "shakes the water off her feathers". So she/her/hers/herself are read back as
 *  it/its/its/itself where the person last spoken of is that companion, named in this sentence or the one before, and nobody else is spoken of in this one
 *  (by a name, a [[p:…]] tag, or a word for a person: "the clerk", "a woman"). Anywhere it can't be sure, the word is left alone. Pure. → { text, fixed }. */
const PERSON_WORD = /^(?:wom[ae]n|girls?|lad(?:y|ies)|mothers?|sisters?|daughters?|wi(?:fe|ves)|widows?|aunts?|grand(?:mother|daughter)s?|nieces?|queens?|princess(?:es)?|priest(?:ess)?(?:es|s)?|matrons?|maid(?:en)?s?|nuns?|witch(?:es)?|crones?|hags?|mistress(?:es)?|keepers?|clerks?|guards?|strangers?|merchants?|traders?|healers?|smiths?|elders?|captains?|soldiers?|farmers?|riders?|travell?ers?|child(?:ren)?|innkeepers?|herbalists?|scribes?|archivists?|wardens?|sentr(?:y|ies)|cooks?|bakers?|weavers?|hunters?|shepherds?|pilgrims?|monks?|m[ae]n|boys?|figures?|someone|somebody|persons?|people|villagers?|neighbou?rs?|apprentices?|teachers?|masters?|leaders?|owners?|host(?:ess)?(?:es|s)?|landlad(?:y|ies)|seamstress(?:es)?|couriers?|messengers?|raiders?|bandits?|thie(?:f|ves)|\w+(?:woman|women|wife|wives))$/i;
const IT_FOR = { she: "it", her: "its", hers: "its", herself: "itself" };
const SEEN_DOING = /\b(?:hear|hears|heard|let|lets|make|makes|made|help|helps|helped|follow|follows|followed|call|calls|called|tell|tells|told|ask|asks|asked|give|gives|gave|show|shows|showed|thank|thanks|thanked|leave|leaves|left|take|takes|took|bring|brings|brought|lift|lifts|lifted|carry|carries|carried|wake|wakes|woke|join|joins|joined)\s+$/i;
// what "her" is usually followed by when it means "its": what she has, not what is done to her
const HERS_THING = /^(?:feathers?|wings?|eyes?|head|beak|claws?|talons?|body|tail|voice|breath|calm|gaze|weight|back|neck|feet|foot|legs?|throat|crest|plumage|shadow|perch|place|own|way|attention|look|stillness|silence|song|call|cry|nest|mark|side|turn|kind|word|answer|watch)\b/i;
const HER_AS_OBJECT = /^(?:[,.;:!?…)"”’—–-]|$|and\b|or\b|but\b|as\b|to\b|in\b|on\b|at\b|by\b|for\b|from\b|with\b|into\b|onto\b|up\b|down\b|out\b|off\b|over\b|away\b|back\b|again\b|now\b|then\b|go\b|be\b|too\b|alone\b|here\b|there\b|that\b|the\b|a\b|an\b|some\b|this\b|what\b|how\b|where\b|why\b|if\b|when\b|while\b|before\b|after\b|until\b|through\b|across\b|toward\b|towards\b|past\b|around\b|about\b|against\b|along\b|beside\b|behind\b)/i;
// ⛔ AEVI P134 (F339): what a companion who seems "it" never has. "Its hand has gone flat against the stone" was Motet's hand
const NO_BODY = /^(?:[\p{L}'’-]+\s+)?(?:hands?|fingers?|fingertips?|palms?|thumbs?|wrists?|knuckles?|boots?|shoes?|sleeves?|coats?|cloaks?|laps?|skirts?|aprons?|hair)\b/iu;
const SAYS = /^(?:says|said|asks|asked|answers|answered|adds|added|replies|replied|murmurs|murmured|whispers|whispered|mutters|muttered|tells|told|calls|called|offers|offered|goes on|went on)\b/i;
// ⛔ AEVI P150 (F370): "Marrow flaps up from its stump, goes over her head" was Motet's head. A "her" after a word of place is where the companion goes, and so somebody else's
const PLACE_BEFORE = /\b(?:over|past|above|beside|by|behind|around|round|at|against|toward|towards|onto|near|under|beneath)\s+$/i;
export function keepItsSeeming(text, { it = [], others = [] } = {}) {
  const s = String(text ?? ""), names = it.filter(Boolean).map(String);
  if (!names.length || !/\b(?:she|her|hers|herself)\b/i.test(s)) return { text: s, fixed: 0 };
  const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), itRe = new RegExp(`^(?:${names.map(esc).join("|")})$`, "i");
  // a person is also spoken of by a first name alone ("Corvane" for Corvane Ledgerlow), but not by a first word like "The" or "Old"
  const said = [...new Set(others.filter(Boolean).map(String).flatMap(n => { const f = n.split(/\s+/)[0]; return /^\p{Lu}/u.test(f) && f.length > 2 && !/^(?:the|old|young|that|this|one|her|his|its)$/i.test(f) ? [n, f] : [n]; }))].filter(n => !itRe.test(n));
  const otherRe = said.length ? new RegExp(`^(?:${said.map(esc).join("|")})$`, "i") : null;
  const sentences = s.split(/(?<=[.!?…]["”’)]?)(\s+)|(\n+)/).filter(x => x !== undefined);
  // `prev`: who the last person spoken of was, and in which sentence; it carries over sentences that speak of nobody, two at most
  // ⛔ AEVI P134 (F339): `other` is the last somebody else spoken of, kept beside `prev`, which one sentence about the companion overwrote ("Marrow stopped at the same
  //  place yesterday. Her hand has gone flat…" was the woman the paragraph is about). With them in the last four sentences or this paragraph, only what is plainly
  //  the companion's changes, in a sentence that names it. When in doubt it is left: a slip to "her" costs less than giving a person's line to a bird
  let fixed = 0, idx = -1, para = 0, prev = { who: null, at: -9 }, other = { at: -9, para: -1 };
  const out = sentences.map(part => {
    if (!part || /^\s+$/.test(part)) { if (/\n/.test(part || "")) para++; return part; }
    idx++;
    // who this sentence speaks of, in order
    const marks = [];
    for (const m of part.matchAll(/\[\[p:([^|\]]+)[^\]]*\]\]|[\p{L}][\p{L}'’-]*/gu)) {
      const w = String(m[1] || m[0]).replace(/['’]s$/i, ""), first = w.split(/\s+/)[0];
      if (itRe.test(w) || itRe.test(first)) marks.push({ at: m.index, who: "it" });
      else if (m[1] || (otherRe && (otherRe.test(w) || otherRe.test(first))) || PERSON_WORD.test(w)) marks.push({ at: m.index, who: "other" });
    }
    const carried = prev.who === "it" && idx - prev.at <= 2 ? "it" : null, afterOther = prev.who === "other" && idx - prev.at <= 2;
    const near = other.at >= 0 && (idx - other.at <= 4 || other.para === para), namedHere = marks.some(k => k.who === "it");
    if (marks.length) prev = { who: marks[marks.length - 1].who, at: idx };
    if (marks.some(k => k.who === "other")) { other = { at: idx, para }; return part; }
    return part.replace(/\b(she|her|hers|herself)\b/gi, (w, _p, at) => {
      const before = marks.filter(k => k.at < at), who = before.length ? before[before.length - 1].who : carried;
      const next = part.slice(at + w.length).trimStart(), lw = w.toLowerCase();
      if (lw === "her" && NO_BODY.test(next)) return w;
      if (lw === "she" && !namedHere && /["”]/.test(part.slice(0, at)) && SAYS.test(next)) return w;   // "…," she says: the one speaking
      if (near && !(namedHere && lw === "her" && HERS_THING.test(next) && !PLACE_BEFORE.test(part.slice(0, at)))) return w;   // AEVI P150
      // the sentence before was about somebody else: "her" may still be hers ("close enough to touch her boot"), so only what is plainly the companion's changes
      if (who !== "it" || (afterOther && !(w.toLowerCase() === "her" && HERS_THING.test(next)))) return w;
      let now = IT_FOR[w.toLowerCase()];
      if (w.toLowerCase() === "her" && !HERS_THING.test(next) && (HER_AS_OBJECT.test(next) || SEEN_DOING.test(part.slice(0, at)))) {
        // "Marrow turns its head toward her": in the clause where the companion is named, a "her" done-to would be "herself" if it were the companion, so it is somebody else's
        const named = before.length ? before[before.length - 1] : null;
        if (named?.who === "it" && !/[,;:—–(]|\band\b|\bbut\b|\bwhile\b|\bas\b/i.test(part.slice(named.at, at))) return w;
        now = "it";
      }
      fixed++;
      return w[0] === w[0].toUpperCase() ? now[0].toUpperCase() + now.slice(1) : now;
    });
  });
  return { text: out.join(""), fixed };
}

export function companionAs(base, character = {}) {
  if (!base) return null;
  const entry = (character?.companions || []).find(e => e && typeof e === "object" && e.id === base.id);
  const dn = character?.companionNames?.[base.id] || entry?.displayName || null;
  const chosen = character?.companionGenders?.[base.id] || null, own = String(base.gender || "").toLowerCase() || null;
  let c = base;
  if (chosen && COMPANION_GENDERS[chosen] && chosen !== own) {
    if (FAMILY[chosen] && FAMILY[own]) c = inProse(base, s => swapPronouns(s, FAMILY[own]));
    // ⛑ sex follows gender (CCODE-468) only for somebody who HAS one: Aevi and Coil were ruled to have none, and a word here does not give them one
    c = { ...c, gender: chosen, genderChosen: true, ...(base.sex && FAMILY[chosen] ? { sex: chosen } : {}) };
  }
  // ⛔ CCODE-794 (Aevi's P56, on ERIK's ruling of 2026-09-01): "the presentation stays 'it' through stages 1-2 and the reveal lands at stage 3". The truth was in the
  // record for whoever draws and writes the last stage, and the page that asks who stays with you printed it. Until that stage, they are what they seem.
  else if (!chosen && seemsStill(base, character)) c = { ...c, gender: null, sex: null, pronouns: `${base.presents.as}/its`, seems: base.presents.as };
  if (c.gender && !c.pronouns && COMPANION_GENDERS[c.gender]) c = { ...c, pronouns: COMPANION_GENDERS[c.gender] };
  // ⛔ CCODE-1130 (Erik, 12-18): an Aevi-style companion takes a shape at a bond (`shapeAt: { bond, shape }`): Aevi, her woman shape at bond 3
  const form = formHeld(base, character);
  if (form) {
    const look = String(base.shapeLook?.[form] || "").trim();
    // ⛔ CCODE-1152 (Aevi, 12-18: "Read `shapeLook[c.form]` in place of `appearance` once the shape is reached"): how they look in the shape they have taken, for the page, the portrait and the storyteller alike
    c = { ...c, shape: String(base.shapeAt.shape), form, ...(look ? { appearance: companionProse(base, chosen, look), shaped: true } : {}) };
  }
  return dn ? { ...c, name: dn, canonicalName: base.name } : c;
}

/** The seed their portrait is drawn and kept under. A chosen gender has its own, or the old face (yours, or the world's) would still be shown; so has each shape they take (CCODE-1152). */
export const companionArtSeed = c => `companion-${c.id}${c.genderChosen ? `-${c.gender}` : ""}${c.shaped ? `@${c.form}` : ""}`;   // CCODE-1153: a form as every picture says it, so a shape has a stack and a world's look of its own

/** Resolve a character's companion ids against the loaded content. */
export function activeCompanions(character, companionCatalog = {}) {
  // SNG-057: entries are string ids (recruitment/backfill shape); the player's chosen name lives in
  // character.companionNames[id] (an object entry with displayName is also honored, defensively).
  // A renamed companion presents as `name` (GM + portraits use it); its authored name is kept.
  return (character.companions || []).map(entry => companionAs(companionCatalog[typeof entry === "string" ? entry : entry?.id], character)).filter(Boolean);
}

/** SNG-361 — IS THIS CHARACTER'S BOND HISTORY FOUNDED, OR A BOUND?
 *
 *  ⛔ EXISTING SAVES CANNOT BE BACKFILLED AND MUST NOT BE FAKED. A character who played before the log
 *  existed has a real bond and no record of how it got there; reconstructing one would produce exactly the
 *  kind of authoritative-looking inference this ticket exists to correct. So the harness is told which it
 *  is holding, and reports them differently.
 *
 *  Returns { founded, events, firstActionCount } — `founded: false` means every figure derived from this
 *  character is a LOWER BOUND, and should be printed as one. */
export function bondLogStatus(character) {
  const log = Array.isArray(character?.bondLog) ? character.bondLog : null;
  // ⚠️ A LOG THAT STARTED MID-CAMPAIGN IS NOT A FOUNDED HISTORY. `bondLogFrom === null` means this
  // character was already bonded when logging began, so entries exist but the interval that answers the
  // question does not. Having SOME data is the most dangerous version of having none.
  //
  // ⛔ AND THE STAMP IS NOT THE ONLY EVIDENCE — the first version of this trusted `bondLogFrom` alone and
  // reported Silas, who sits at bond 10 with three companions, as "no bond has ever grown". The stamp is
  // written by `ensureBonds` at load; a save read cold off disk has never been through it. So the bond
  // values themselves are the second witness: BONDED WITH NO LOG means the history is gone, whatever the
  // stamp says. A diagnostic that mislabels its own worst case is worse than no diagnostic.
  const bonded = Object.values(character?.companionBonds || {}).some(v => Number(v) !== 0);
  if (character?.bondLogFrom === null || (bonded && !log?.length)) {
    return { founded: false, events: log?.length || 0, firstActionCount: null, why: "bonded before the log existed — history unrecoverable" };
  }
  if (!log || !log.length) return { founded: false, events: 0, firstActionCount: null, why: "no bond has ever grown" };
  const first = log.find(e => Number.isFinite(e?.actionCount));
  return { founded: true, events: log.length, firstActionCount: first ? first.actionCount : null };
}

/** The share of the campaign spent at or above a bond level — the figure SNG-354 asserted and could not
 *  source. ⚠️ Returns null rather than a number when the log cannot answer, which is the whole point:
 *  a metric that cannot be measured must say so instead of producing something plausible. */
export function shareAtOrAbove(character, companionId, level, { actionCount = null } = {}) {
  const st = bondLogStatus(character);
  const total = Number.isFinite(actionCount) ? actionCount : character?.actionCount;
  if (!st.founded || !Number.isFinite(total) || total <= 0) return null;
  let running = 0, reachedAt = null;
  for (const e of character.bondLog) {
    if (e.companionId !== companionId) continue;
    running += Number(e.delta) || 0;
    if (running >= level && reachedAt === null) reachedAt = Number.isFinite(e.actionCount) ? e.actionCount : null;
  }
  if (reachedAt === null) return { reached: false, share: 0, reachedAtAction: null };
  return { reached: true, reachedAtAction: reachedAt, share: Math.max(0, (total - reachedAt) / total) };
}

// ---------- CCODE-199: A COMPANION-TAUGHT CRAFT RIDES THE BOND, NOT THE SKILL POINT ----------
//
// ⛔ AEVI AUTHORED `progression: "stage"` AND NOTHING READ IT. `Attended End` is Marrow's craft, lent to
// the player, and its three ranks are meant to open as the bird's bond deepens — but `progression` appeared
// on ZERO abilities as far as the engine was concerned and was read by ZERO sites. She diagnosed the symptom
// as a stage-3 ceiling in `bondOf`; measured, that ceiling does not exist. THE FIELD WAS THE PROBLEM.
//
// ⚠️ AND THE FIX IS ONE WRITER, NOT SIXTEEN READERS. `owned.level` is read in sixteen places in
// progression.js alone, and more elsewhere. Teaching every one of them about a second kind of rank is the
// list-that-rots pattern this project keeps finding — so instead the STORED level is SYNCED to the bond at
// the single place a bond changes, and every existing reader is correct without knowing why.
//
// ⛔ AND IT CANNOT BE BOUGHT. A stage craft advances by the relationship or not at all; `canRankUp` refuses
// it by name, because a skill point spent on something the bond controls is a point burned in silence.

/** Which companion teaches this craft. `companionId` if authored; else the leading name in `taughtBy`
 *  ("Marrow (companion bond)" -> "marrow"). ⚠️ Prose is a WEAK link and `content_ci` gates it — a craft
 *  whose teacher does not resolve is a craft whose ranks can never open. PURE. */
export function stageTaughtBy(ability) {
  if (!ability || ability.progression !== "stage") return null;
  if (ability.companionId) return String(ability.companionId);
  const lead = String(ability.taughtBy || "").trim().match(/^([A-Za-z][A-Za-z'-]*)/);
  return lead ? lead[1].toLowerCase() : null;
}

/** The rank a stage-taught craft should sit at: the teacher's bond stage, clamped to the ranks authored.
 *  Returns null when this is not a stage craft or the teacher cannot be resolved. PURE. */
export function stageTaughtRank(character, ability, companions = {}, rules = {}) {
  const cid = stageTaughtBy(ability);
  if (!cid) return null;
  const def = companions[cid];
  if (!def) return null;
  const stage = bondOf(character, cid, rules, def.stages).stage;
  const rows = (ability.tree || []).length || 1;
  return Math.max(1, Math.min(rows, stage));
}

/** ⛔ THE ONE WRITER. Sets `owned.level` for every stage-taught craft the character holds. Called wherever a
 *  bond moves and once at load, so a save that predates this arrives correct rather than frozen at rank 1.
 *  Returns the crafts whose rank actually changed, so a caller can tell the player. */
export function syncStageTaughtRanks(character, catalog = {}, companions = {}, rules = {}) {
  const moved = [];
  for (const owned of character?.abilities || []) {
    const ab = catalog[owned.abilityId];
    if (!ab || ab.progression !== "stage") continue;
    const want = stageTaughtRank(character, ab, companions, rules);
    if (want == null || want === owned.level) continue;
    // ⚠️ IT FOLLOWS THE BOND BOTH WAYS. A relationship that cools takes the craft's depth with it — that is
    // what "the bird's craft, lent to you" means, and freezing the high-water mark would make the lending
    // one-directional in the player's favour and silently unlike every other bond consequence.
    moved.push({ abilityId: owned.abilityId, name: ab.name, from: owned.level, to: want });
    owned.level = want;
  }
  return moved;
}
