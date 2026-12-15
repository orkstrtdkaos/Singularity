// CCODE-751 (Aevi's U14, U10): WHAT "ASK GM" IS TOLD ABOUT THE DICE. Asked how the new-use surcharge works, it answered that the world's rules don't
// describe one, a minute after the game's own ⓘ had listed it. The numbers come from the rules files and the words from the game's own help, so a
// change to either reaches the answer by itself. Pure.

const signed = n => (n > 0 ? `+${n}` : `${n}`);

/** The last roll, with every part of its number. `roll` is the resolution the play screen drew. */
export function rollTold(roll) {
  if (!roll?.breakdown?.components?.length) return null;
  const parts = roll.breakdown.components.map(c => `${c.label} ${signed(c.value)}`).join(", ");
  return `THEIR LAST ROLL: "${roll.action?.label || "an action"}" rolled ${roll.roll} against ${roll.chance} (${String(roll.degree || "").replace("_", " ")}). The ${roll.chance} was built from: ${parts}.`
    + (roll.energyTaken != null ? ` It took ${roll.energyTaken} energy${roll.intensity ? `, spent as ${roll.intensity}` : ""}.` : "");
}

export function rulesForAsk({ rules = {}, intensity = null, help = {}, roll = null } = {}) {
  const bc = rules.baseChance || {}, crit = rules.crit || {}, nv = rules.novel || {}, steps = intensity?.steps || {}, lines = [];
  lines.push("Roll d100; at or under the chance succeeds. Chance = the governing sub-attribute's rank, plus the craft's rank, training, a fitting tool, a companion who helps with that kind of work, and how the place sits with the deed, minus the difficulty.");
  lines.push(`Craft rank: +${bc.abilityLevelBonus ?? 0} each. Training: +${bc.skillBonus ?? 0} a rank. A tool: +${bc.equipmentBonus ?? 0}, at most +${bc.equipmentBonusCap ?? 0}; it must suit the work. A companion: +${bc.companionBonus ?? 0}, at most +${bc.companionBonusCap ?? 0}.`);
  const stretched = Object.entries(nv.stretch || {}).map(([k, s]) => `${k} (${s.said}): ${Math.round((Number(s.energy) || 0) * 100)}% more energy${s.critFailWiden ? ` and a critical failure ${s.critFailWiden} likelier` : ""}`);
  if (stretched.length) lines.push(`A NEW USE (two crafts together, or one put to a use it isn't known for) NEVER LOWERS THE CHANCE. It costs energy and risk by how far it stretches the craft: ${stretched.join("; ")}. Wits 4 halves that, 10 removes it, 14 makes a new use cheaper than the usual one. A critical success can name it as a technique of their own, and from then on it pays +${nv.discoveryBonus}. One roll covers both crafts, on a sub-attribute one of them uses, at the LOWER of their two ranks. Both cost their energy, both earn practice and both take effect; neither adds to the chance.`);
  if (crit.baseSuccessChance != null) lines.push(`CRITICALS are a separate roll after the first: a success is critical ${crit.baseSuccessChance}% of the time, a failure ${crit.baseFailChance}%, moved by the craft's rank and practice. So a near miss can still be a critical failure.`);
  const st = Object.entries(steps).map(([k, s]) => `${k} costs ×${s.energyMult} energy and ${s.effectMod ? `${signed(s.effectMod)} to the chance` : "changes nothing on the chance"}${s.backlashChance ? ` (a slip may recoil, ${Math.round(s.backlashChance * 100)}%)` : ""}`);
  if (st.length) lines.push(`HOW HARD A CRAFT IS SPENT: ${st.join("; ")}. Untuned, the GM picks by what is at stake, and the button says which.`);
  const said = Object.entries(help || {}).filter(([k]) => /^(roll|energy|gambit|combo)\./.test(k)).map(([k, h]) => h?.short && `- ${k.replace(/[._]/g, " ")}: ${String(h.short).replace(/\*\*/g, "")}`).filter(Boolean);
  if (said.length) lines.push(`THE GAME'S OWN WORDS FOR IT:\n${said.join("\n")}`);
  const last = rollTold(roll); if (last) lines.push(last);
  lines.push("On the play screen they can tap the number on any roll to see its parts.");
  return lines.join("\n");
}
