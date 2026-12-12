// pronouns.js — CCODE-160's pronoun swap, in a file of its own since CCODE-747: the scene record uses it to put a slip right, and a companion
// whose gender the player chose uses it on the text their author wrote. she/her ⇄ he/him only. ⛔ Never INTO they/them: "she is" would become
// "they is", and a sentence with the wrong verb is worse than one with a note beside it.

// A word that CANNOT be the noun a possessive owns — so the pronoun before it is an OBJECT, not a
// possessive. "behind her desk" → possessive ("his desk"); "across from her with the sheet" → object
// ("him with the sheet"). The whole disambiguation is this list plus end-of-string.
const NOT_A_NOUN = /^(?:with|and|or|but|as|so|then|while|in|on|at|to|from|for|by|about|after|before|again|now|still|too|though|when|where|who|that|which|if|until|since|like|than|over|under|near|into|onto|upon|across|toward|towards|behind|beside|is|was|has|had|have|will|would|can|could|does|did|do|seems?|sits?|stands?|waits?|watches|holds?|looks?|turns?|speaks?|nods?|says?|leans?|moves?|out|up|off|away|alone|through|without|because|what|how|why|the|an?|your?|it|go|be|this|there|here)$/i;

/** PURE. Rewrite the pronouns in one string out of `from` ("fem" or "masc") into the other. Capitalization of the
 *  matched token is preserved. The possessive/object split for her↔his is decided by the FOLLOWING
 *  word (NOT_A_NOUN above) — the one genuinely ambiguous call in English's pronoun set. */
export function swapPronouns(text, from) {
  const rules = from === "fem"
    ? [[/\bshe\b/gi, () => "he"], [/\bherself\b/gi, () => "himself"], [/\bhers\b/gi, () => "his"],
       [/\bher\b(\s*)(\S+)?/gi, (m, sp, next) => (next && !NOT_A_NOUN.test(next.replace(/[^\w'-]+$/, "")) ? "his" : "him") + (sp || "") + (next || "")]]
    : [[/\bhe\b/gi, () => "she"], [/\bhimself\b/gi, () => "herself"], [/\bhim\b/gi, () => "her"],
       [/\bhis\b(\s*)(\S+)?/gi, (m, sp, next) => (next && !NOT_A_NOUN.test(next.replace(/[^\w'-]+$/, "")) ? "her" : "hers") + (sp || "") + (next || "")]];
  let out = String(text || "");
  for (const [re, fn] of rules) {
    out = out.replace(re, (...args) => {
      const matched = args[0];
      const rep = fn(...args);
      // keep the case of the pronoun itself; the rest of the replacement is already lowercase source text
      return /^[A-Z]/.test(matched) ? rep.charAt(0).toUpperCase() + rep.slice(1) : rep;
    });
  }
  return out;
}
