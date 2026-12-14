# What players read, in plain words

<!-- counts {"tooltip":0,"hint":0,"help page":0,"craft":1188,"thing":15,"place":168,"creature":26,"where you are from":9} -->

*Written by `node tests/plain_words.mjs --write` (CCODE-825, SPEC_aevi_agent_architecture §22). Don't edit it by hand: the numbers are what the check holds the next push to.*

5,121 lines were read. A line is flagged for a **house word** with no plain word beside it, for a **sentence over 25 words**, or for a sentence with **nobody in it**.

| What | Lines | Flags |
|---|---:|---:|
| tooltip | 261 | 0 |
| hint | 542 | 0 |
| help page | 78 | 0 |
| craft *(needs Erik)* | 3722 | 1188 |
| thing *(needs Erik)* | 59 | 15 |
| place *(needs Erik)* | 183 | 168 |
| creature *(needs Erik)* | 182 | 26 |
| where you are from *(needs Erik)* | 94 | 9 |

House words met without a meaning: precursor 74 · pole 44 · lattice 31 · rung 27 · foreclosure 24 · substrate 23 · capstone 18 · nanite 16 · held 14 · resonance 14 · signal 11 · braid 9 · axis 7 · spectrum 6 · attunement 3 · lean 1 · antipode 1 · aura 1 · register 1.

## The app's own words (CCode puts these right)

None left.

## The world's words (needs Erik)

Crafts, things, places, creatures and where people are from are the world's voice, so nothing here was changed. The first fifteen of each kind, house words first; `node tests/plain_words.mjs --show craft` prints them all.

| Where | Why | The line |
|---|---|---|
| craft: ki_wield rank 1 (grants) | **held**: somebody whose mind isn't their own | Arm yourself in ki. Hands, feet or a held weapon carry the body's force past the skin — and it pierces resistance: armour, hide, soak and craft-resistances all count for far less against it. |
| craft: pack_sense (notFor) | **precursor**: left by those who were here before anybody | Reading Precursor threat — it has no scent for that. Replacing your own judgement on what to do with the read. And it cannot be made to like someone it distrusts: that read is not for sale. |
| craft: pack_sense rank 1 (grants) | **lean**: what you mostly do | Once per scene, before you commit to trusting or entering something, Bristle tells you plainly — a growl or a lean — whether the danger here is PEOPLE-SHAPED or PLACE-SHAPED. |
| craft: scholars_margin (description) | **precursor**: left by those who were here before anybody | Quill has read around the edges of almost everything. On a lore, Precursor or history question she surfaces a real fragment that opens an approach you would not have found. Sometimes it is even relevant. |
| craft: scholars_margin rank 1 (grants) | **precursor**: left by those who were here before anybody | Once per scene, on a lore, Precursor or history question, Quill surfaces a real fragment that opens an approach. |
| craft: scholars_margin rank 3 (grants) | **precursor**: left by those who were here before anybody | The safety limit is gone: rank 1 gave you what she had read, and this gives you what She worked Out and did not publish — 'the question that got her expelled', and the partial, dangerous reading of Precursor inscription. She trusts you with the half she has ne… |
| craft: motes_vigil rank 3 (grants) | **nanite**: dust too small to see that carries the power | The perimeter limit is gone: rank 1 watched a place, and this reads the air and water of it. 'Can taste nanite activity' — contamination, a working running nearby, a thing that has been done here recently. She reports it before you have asked. |
| craft: the_old_procedure (plainly) | **precursor**: left by those who were here before anybody | A puzzle/explore action where Coil recognises a Precursor mechanism and performs the correct procedure without being told what it is. |
| craft: the_old_procedure (description) | **precursor**: left by those who were here before anybody | Coil recognises a Precursor mechanism and simply performs the correct procedure — opening, quieting, or waking it as the situation needs. It will not explain how it knows, because it does not know that it knows. |
| craft: the_old_procedure (notFor) | **precursor**: left by those who were here before anybody | Damaging a Precursor working, even one that is killing you — it will stop and wait, and this is not negotiable. Fighting. Anything not Precursor-made. |
| craft: the_old_procedure rank 1 (grants) | **precursor**: left by those who were here before anybody | Coil performs the correct procedure on one Precursor mechanism — open it, quiet it, or wake it. |
| craft: sonic_resonance (description) | **resonance**: two things that strengthen each other | Project focused resonant waves to move, shake, or shatter matter at a distance. |
| craft: sonic_resonance rank 3 (grants) | **resonance**: two things that strengthen each other | Find and exploit a structure's resonant frequency: collapse a wall section, shatter quality steel, stun everyone in a small room (nonlethal); precise enough to break one link of a chain. |
| craft: chord_of_mending rank 3 (cannot) | **precursor**: left by those who were here before anybody | Every missing sliver stays missing; Precursor material refuses the song outright — it has its own, and yours is not invited. |
| craft: shatterpoint rank 3 (grants) | **lattice**: the power in the ground, where it lies in order | Read a mechanism mid-motion; call the shatterpoint of a Harmonic shield or Radiant lattice in a single held breath; your warning shouted in time counts as an ally's reroll. AND A BODY IS A STRUCTURE TOO: the old break that never set right, the joint worn past … |
| creature: the_wrong_stag (look) | **lattice**: the power in the ground, where it lies in order | A great beast that was a stag, antlers grown into a lattice that hums, eyes that track things not present. It walks the tree-line and the wood goes quiet. |
| creature: the_wrong_stag (danger) | **lattice**: the power in the ground, where it lies in order | Charges with the lattice leading; the hum unmakes small craft; it does not flee and cannot be driven. |
| creature: the_bright_devourer (look) | **pole**: one of two opposites | A dragon of the light-pole — scales like struck glass, a radiance that permits no shadow and no secret. It does not burn; it REVEALS, and what it reveals it consumes. The Blazeborn truth given wings and gone starving. |
| creature: the_unspooling_worm (look) | **pole**: one of two opposites | A dragon of the destruction-pole — vast, segmented, wingless, boring through the world itself; where it passes, made things come UNMADE, back to the raw material they were built from. The Unmakers' ethic of clearing, given a body the size of a river and no eth… |
| creature: the_arch_warden (look) | **lattice**: the power in the ground, where it lies in order | A figure made of the gate's own stone, grey and seamless, the lattice lines glowing faintly along where its joints should be. It steps out of the arch and stands there, facing whoever holds it, and does not blink because it has nothing to blink with. |
| creature: the_threshold_choir (look) | **lattice**: the power in the ground, where it lies in order | A ring of light that stands in the arch and sings, one sustained chord in a key the lattice lines answer to. Anyone standing under the arch hears it inside their teeth. The stones of the yard begin to ring in sympathy. |
| creature: the_lattice_hound (look) | **lattice**: the power in the ground, where it lies in order | A long shape of joined light running on the lattice lines under the ground, surfacing where it wants to, the size of a horse and very fast. It follows the lines from the gate toward wherever the holder keeps their people, and the lines lead everywhere. |
| creature: the_keeper_of_the_arch (look) | **lattice**: the power in the ground, where it lies in order | The gate itself stands up. The arch unfolds from its footings into something tall and many-jointed, the lattice lines running up it like veins, and it looks at the holder's banner over the yard with a patience older than any people. |
| creature: the_wakeful_beast (look) | 42 words | The story every people tells about the thing at the end of the world, and it is true: a scaled, horned beast the size of a hill, asleep under a plateau, with a slow breath that shakes the valley once a year. |
| creature: the_keeper_of_the_arch (look) | 36 words | The arch unfolds from its footings into something tall and many-jointed, the lattice lines running up it like veins, and it looks at the holder's banner over the yard with a patience older than any people. |
| creature: the_gathering (look) | 33 words | Where it has fed long enough there is a shape to it, thin and unfinished, wearing pieces of the endings it ate: a posture, a favoured hand, the way somebody used to stand. |
| creature: the_gathering (danger) | 33 words | AND IT IS UNTOUCHED BY ANYTHING AIMED AT A SELF: terror, a true name, a named reckoning all pass through, because the postures it wears were borrowed and there is nobody behind them. |
| creature: the_severed_choir (look) | 30 words | A Seraphic order-member who cut away their own doubt to become pure instrument of judgment — armored in certainty, voice a chord that compels, eyes that have decided about you already. |
| creature: the_ashen_wyrm (danger) | 30 words | Its breath stops craft and slows blood across a valley; a wingbeat is a wind of endings; it does not hunt, it PASSES, and what it passes over is done. |
| creature: the_unspooling_worm (look) | 29 words | A dragon of the destruction-pole — vast, segmented, wingless, boring through the world itself; where it passes, made things come UNMADE, back to the raw material they were built from. |
| place: harmonic_heights_terrace (description) | **resonance**: two things that strengthen each other | The lowest terrace of the Harmonic Heights, where the sonic civilization meets the valley floor. Buildings grown from phononic crystal hum at frequencies you feel in your teeth. Wind chimes the size of trees tune the weather. Everything resonates — the streets… |
| place: radiant_plateau_edge (description) | **braid**: two crafts made into one | The rim of the Radiant Plateau, where photonic-crystal towers catch and braid the sunlight into working beams. Streets are paved with light-guides; at dusk the whole district glows from below like standing on a slow aurora. The Radiant people prize clarity and… |
| place: spindrift_hollow (description) | **axis**: a pair of opposites | Here the chaos rides on TIME instead of matter — a hollow where moments don't queue politely. You'll meet someone before you're introduced, hear the end of a conversation first, wait an hour that costs a day or a day that costs an hour. The Hollow-folk have ma… |
| place: the_blaze (description) | **pole**: one of two opposites | The pure pole, and it is expanding. A light so total it has sterilized the land to glass and is still going — and the ones who live IN it are not a civilization anymore, they are a devotion. They have burned away everything that could cast a shadow, including … |
| place: the_bloodless_hold (description) | **signal**: how clearly your craft comes through | The pure pole: reason purified of all feeling, which turns out not to be reason at all but something with reason's face. The Bloodless have derived, rigorously, that suffering is a signal-processing error and that the beings who exhibit it should be corrected.… |
| place: the_bloodless_hold (description) | **pole**: one of two opposites | The pure pole: reason purified of all feeling, which turns out not to be reason at all but something with reason's face. The Bloodless have derived, rigorously, that suffering is a signal-processing error and that the beings who exhibit it should be corrected.… |
| place: the_ceaseless (description) | **pole**: one of two opposites | The pure pole: making that cannot stop to ask whether it should. The Ceaseless build continuously, over each other, over the ground, over anything that is there — and they are joyous and they will not stop and the making has begun to include things that were n… |
| place: the_cogitarium (description) | **pole**: one of two opposites | Floating thought-halls where the Cogitants have nearly left their bodies behind for pure mind — and are dying of it. What rides with the mind-pole here is ABSTRACT and a growing DARK: brilliance shading into a cold that forgets warmth, forgets the body, forget… |
| place: the_crossing_gate_yard (description) | **pole**: one of two opposites | Every road in the network comes home here, and the Crossing learned long ago not to let them come home into its streets. The Hub Yard is where the world arrives: traders from every pole, pilgrims, delegations, all sorted, registered and walked in by porters wh… |
| place: the_flensing (description) | **pole**: one of two opposites | The pure pole: truth wielded as violence. They tell everything to everyone, always, and call the ruin honesty. Marriages, cities, and people come apart in their presence and they walk on satisfied. They are not lying. That is the whole horror of them — every w… |
| place: the_flesh_temple (description) | **pole**: one of two opposites | A temple-city where the body is the whole practice — tiers of training-grounds rising a mountain, every soul honing breath, poise, and endurance as devotion. What rides with the body-pole here is LIFE and PEACE: this is not the martial Redline; it's serene, ge… |
| place: the_gearlands_verge (description) | **precursor**: left by those who were here before anybody | The border-works: where the Gearlands' mechanism meets ground that is not yet mechanism. Everything here is under construction, or under repair, or under a tarpaulin with a very precise label. The Wrights are extending, patiently, and they are not asking. The … |
| place: the_gralloch (description) | **axis**: a pair of opposites | The dangerous face of the Churn — where the disorder rides VIOLENCE and something older and colder underneath it. A broken badland of feuding bands and worse things drawn to the lawlessness. Not every chaos-neighbor is generative Tumbledown or strange Spindrif… |
| place: the_great_engine (description) | **pole**: one of two opposites | The pure pole: a mechanism the size of a mountain range, still running, and the people who tend it have become part of it in ways they will describe cheerfully and you will not sleep after hearing. Here mechanism stopped being a craft and became an ontology — … |
| place: the_last_mask (description) | **pole**: one of two opposites | The pure pole: falsehood so total it erases the possibility of truth. The ones here have unmade themselves — no original remains under the masks, and they will tell you that cheerfully, and you cannot check. Halvex Coil's rewriting is this doctrine with better… |
| thing: resonance_lantern (description) | **nanite**: dust too small to see that carries the power | Harmonic-made: a phononic crystal that glows when it sings. Light without flame, and it hums louder near active nanite fields. |
| thing: prism_chip (description) | **spectrum**: a scale with an opposite at each end | A thumb-sized shard of Radiant photonic crystal. Splits any light into telltale spectra — a poor man's Prism Sight. |
| thing: keystone_shard (description) | **lattice**: the power in the ground, where it lies in order | A palm-sized wedge of Precursor keystone, warm on the flat and cold on the broken edge. It answers structured intent the way the lattice does, because it is a piece of it. |
| thing: keystone_shard (description) | **precursor**: left by those who were here before anybody | A palm-sized wedge of Precursor keystone, warm on the flat and cold on the broken edge. It answers structured intent the way the lattice does, because it is a piece of it. |
| thing: pretransition_cell (description) | **nanite**: dust too small to see that carries the power | A sealed grey canister the length of a forearm, stamped with a maker's mark nobody can read. Ordered nanite, held in reserve. The fill-line still shows three-quarters — but the line measures how much is still STRUCTURED, not how much is still there. |
| thing: lattice_token (description) | **precursor**: left by those who were here before anybody | A palm-sized precursor blank, unmarked, warm on one face. Hold it and the assay-light goes through you as though you had already been measured. |
| thing: channel_pole (description) | **pole**: one of two opposites | A marsh-pilot's pole from the Greywater — finds the bottom, moves a skiff, tests suspect ground, and cracks a skull in a pinch. Tam swears by his. |
| thing: waystaff (description) | **resonance**: two things that strengthen each other | A resonance-crystal translator staff — pale crystal nodes set along dark wood, tuned to catch and carry the old frequencies. In steady hands it steadies a cast; in the right company it begins to do more than carry. |
| thing: pells_short_sword (description) | 37 words | A short, plain-hilted blade of Pell's own making, rune-bound at the Fell Pell with four threads — Huginn's Ashwarden ending-sense laid along the edge, Pell's own ironsense seated through the tang, and two more closed into the ricasso. |
| thing: the_unfinished_spear (description) | 34 words | Pell's maker's mark sits on the flat of the blade below the socket, one clean stroke, and the rune beside it settled instead of skating because the iron recognised the hand that shaped it. |
| thing: the_far_token (description) | 30 words | A coin-weight of something that is not metal, marked on one face and blank on the other, and the blank face is the one that is hard to look at. |
| thing: warden_ash (description) | 30 words | A twist of grey powder in waxed paper — the residue of something an Ashwarden attended all the way to its end, kept because an ending witnessed properly leaves something behind. |
| thing: the_unfinished_spear (description) | 27 words | Ash haft, iron head, and runes that are load-bearing rather than decorative — pressed into the places where the spear already had an opinion about what it was. |
| thing: pass_cloak (description) | 27 words | A heavy oiled cloak from the Roost, cut for the mountain trails — sheds rain, breaks wind, and hides a lot of a person on an exposed switchback. |
| thing: pells_brigandine (description) | 26 words | In the outer ring a Shielding Word is seated — begun, not finished, and the gap in it is visible to anyone who can read the work. |
| where you are from: harmonic (description) | **resonance**: two things that strengthen each other | Raised in the resonance-halls of the Heights — tuned stone, sung joints, sound as a working craft. A Valley folk-tradition, a foothill of the great mechanical and ordered peoples. |
| where you are from: enginewright (whyYouAreHere) | **precursor**: left by those who were here before anybody | There is Precursor work in the Valley that nobody there understands, and you understand it, and that is dangerous for everyone including you. |
| where you are from: syllogist (description) | **signal**: how clearly your craft comes through | Raised in the Axiom, reasoning from first principles, taught that emotion is noise in the signal. |
| where you are from: precursor_marked (description) | **lattice**: the power in the ground, where it lies in order | Something in the old lattice touched you and did not entirely let go. You did not ask for this and you cannot give it back. |
| where you are from: ruin_picker (description) | **precursor**: left by those who were here before anybody | You went into the Precursor places and came out with things, and you are still here, which puts you in a small category. |
| where you are from: found_it_by_accident (description) | 29 words | You did a thing you should not have been able to do, once, in a bad moment, and you have spent every year since trying to understand what happened. |
| where you are from: abyssal (whyYouAreHere) | 28 words | You were owed something and collecting it would have cost more than it was worth, and you walked away from a fair bargain, which your people found shocking. |
| where you are from: verist (whyYouAreHere) | 26 words | You told the truth to the wrong person and it went exactly as your people said it would, and they were right, and you left anyway. |
| where you are from: devotee (description) | 26 words | You gave years to a practice, an order, or a certainty — and you either kept it or you did not, and either way it shaped you. |

## The house words, and what to say

| Word | What it means, said plainly |
|---|---|
| substrate | how much power is in the ground |
| lattice | the power in the ground, where it lies in order |
| nanite | dust too small to see that carries the power |
| precursor | left by those who were here before anybody |
| signal | how clearly your craft comes through |
| spectrum | a scale with an opposite at each end |
| axis | a pair of opposites |
| pole | one of two opposites |
| antipode | the people most unlike yours |
| register | the tone it is told in |
| attunement | how much you sense, and how well sitting still restores you |
| aura | what somebody or something gives off around them |
| resonance | two things that strengthen each other |
| valence | whether it is good or bad for you |
| braid | two crafts made into one |
| foreclosure | closed to you for good |
| capstone | a people's highest craft |
| held | somebody whose mind isn't their own |
| lean | what you mostly do |
| beat | a turn of the story |
| rung | a step |
| canon | what is so in this world |
| the fiction | the story |
