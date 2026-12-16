# Crossing skill map: prototype source

[A] Aevi, 2026-12-15. This is a prototype of the skill-tree view, centred on the Crossing. It uses no pictures.

- **World:** the Crossing sits at the centre. The 12 roads and wards come from SNG-676, the foothill towns, Harmonic Heights and Radiant Plateau are at their authored positions, and the 24 seats sit on their ring bearings. Tier 1 crafts are just outside the city gate, on their own tradition's bearing. Tiers 2–3 are on the road out. Foothill crafts (`learnedAt`) are at their foothill. Tiers 4–5 are at the seat. Valley craft is the commons in the Crossing, the braids are at the Null Stone, and precursor crafts are under the Axis Gate.
- **Plate:** one tradition's walk, from its city gate out to its seat. The shapes stand in for the painted plate.
- **Skill:** the plate zooms to the craft. The effect is its function family, drawn in the tradition's colours.

To rebuild from the repo root:

    python3 po/ref/crossing_skill_map/extract.py /tmp/data.json
    python3 -c "t=open('po/ref/crossing_skill_map/template.html').read().replace('/*DATA*/',open('/tmp/data.json').read()).replace('/*KITS*/',open('po/ref/crossing_skill_map/kits.js').read());open('po/ref/crossing_skill_map_prototype.html','w').write(t)"

`kits.js` holds the scene kits. They are a proposal and not game data yet.

Data findings, none fixed here:
- `traditions.json`: the ashwarden locus is the template `{{region:the_palelands}}`. The prototype names the seat Greypool, because the Greyhearth road points there.
- The somatic seat "The Flesh-Temples" has no location record.
- The Stillhold seat sits at lon 84 and the Cogitarium at lon 99, but their ring bearings are 270 and 285.
- `foothills.json`: god_named and bargainers have no `place`. The prototype uses Stair Hollow and the Low Market, as the lore does.
- Entgrove's measured bearing is 34°, but `crossing_wards.json` puts the Green Ward, which "runs up to the edge of Entgrove", at 255°.
