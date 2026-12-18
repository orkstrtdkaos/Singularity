import json,glob,re,sys
ROOT='/home/claude/singularity/'
items=json.load(open('/home/claude/work/portraits/items.json'))
AE=json.load(open(ROOT+'content/packs/core/rules/tradition_visual_aesthetics.json'))['traditions']
WORN=re.compile(r"\b(armou?r|brigandine|mail|hauberk|plate|cuirass|lamellar|leathers?|robes?|coat|cloak|apron|tunic|gown|dress|vestments|tabard|surcoat|jerkin|smock|shawl|sash|boots|furs?|hide|wool|linen|cloth|habit|mantle|cape|jacket|vest|kilt|skirt|trousers|breeches|wraps?|sealskin)\b",re.I)
CLOTHSENT=re.compile(r"\b(cloth|dress|wear|wears|worn|robes?|coat|cloak|apron|armou?r|mail|leathers?|linen|wool|silk|garb|clothes|plate|furs?|hide|sleeves?|hood|boots|tunic|gown)\b",re.I)
PEOPLE_NOUN={'dwarven':'dwarf','elven':'elf','ent':'Ent','fae':'fae','merfolk':'merfolk','seraph':'seraph','horned folk':'horned','saltfolk':None,'valleyfolk':None,'human':None,'Valleyfolk':None}
NUM={'thirty':30}
def gear_names(g):
    out=[]
    for x in g or []:
        if not isinstance(x,str): continue
        n=items.get(x, x.replace('_',' ')); out.append(re.split(r' — |, ',n)[0])
    return out
def dress_clause(trad):
    a=AE.get(trad or '',{}); p=a.get('people','')
    sents=[s.strip() for s in re.split(r'(?<=[.!?])\s+',p) if CLOTHSENT.search(s)]
    return (a.get('name') or '').replace('The ',''), ' '.join(sents)
def content_recs():
    out={}
    for f in glob.glob(ROOT+'content/packs/valley/npcs/*.json'):
        try: d=json.load(open(f))
        except: continue
        for r in (d if isinstance(d,list) else [d]):
            if isinstance(r,dict) and r.get('id'): out[r['id']]=r
    for r in json.load(open(ROOT+'content/packs/valley/lore/legends.json'))['figures']: out[r['id']]=r
    return out
SEXWORD=re.compile(r"\b(woman|man|girl|boy|lady|matriarch|queen|king|mother|father|crone|dwarf|she|he)\b",re.I)
def who(rec, look=''):
    sx=(rec.get('sex') or '').lower()
    noun={'female':'woman','she':'woman','male':'man','he':'man'}.get(sx)
    if not noun and re.search(r"\b(woman|she|her)\b",look,re.I): noun='woman'
    if not noun and re.search(r"\b(man|he|his)\b",look,re.I): noun='man'
    ppl=rec.get('people') or 'human'
    pn=PEOPLE_NOUN.get(ppl, ppl)
    age=rec.get('age')
    agep=f" of {age}" if isinstance(age,int) else ""
    grown = '' if isinstance(age,int) and age<18 else 'grown '
    if pn=='Ent': return f"An Ent{agep}"
    if str(rec.get('gender','')).lower() in ('nonbinary','non-binary','they') and noun: return f"A {grown}androgynous {pn+' ' if pn else ''}person{agep}, {'female' if noun=='woman' else 'male'}-bodied"
    if noun and pn and pn not in ('Ent',): return f"A {grown}{pn} {noun}{agep}"
    if noun: return f"A {grown}{noun}{agep}"
    if pn: return f"A{'n' if pn[0] in 'AEIOUaeiou' else ''} {pn}{agep}"
    return f"A grown person{agep}"
def words(rec, look, style="A fantasy oil painting, rich brushwork"):
    look=look.strip().rstrip('.')
    g=gear_names(rec.get('gear'))
    worn=[x for x in g if WORN.search(x)]
    held=[x for x in g if not WORN.search(x) and re.search(r"\b(sword|blade|lance|spear|staff|maul|hammer|axe|bow|dagger|knife|shield|rod|stylus|ledger|slate|lantern|lamp|harpoon|crossbow|sabre|club)\b",x,re.I)][:1]
    people,dress=dress_clause(rec.get('tradition') or rec.get('trad'))
    if (rec.get('people') or '') in ('ent','precursor','sovereign','construct','dragon','gorgon','unbodied'): dress=''
    parts=["One figure, full body from head to feet, standing, facing the viewer, low light from one side, plain dark ground."]
    lead=who(rec, look)
    parts.append(f"{lead}. {look[0].upper()+look[1:]}.")
    if worn: parts.append("Wearing "+", ".join(worn)+".")
    if dress: parts.append(f"Dressed the way the {people} dress: {dress}")
    if not worn and not dress and not re.search(r"\b(armou?r|mail|plate|cuirass|robes?|coat|cloak|apron|tunic|gown|dress|vestments|tabard|jerkin|smock|leathers|wool|linen|furs?|jacket|trousers|wrapped in)\b",look,re.I) and (rec.get('people') or 'human') not in ('ent','precursor','merfolk'): parts.append("Fully dressed in hand-made working clothes.")
    if held: parts.append(f"Holding {held[0]}.")
    parts.append(style)
    return ' '.join(parts)
if __name__=='__main__':
    R=json.load(open(ROOT+'po/ref/skill_glass/real/portraits_20261217.json'))
    CR=content_recs()
    for r in R:
        c=CR.get(r['id'],{})
        for k in ('age','sex','gender'):
            if c.get(k) is not None and r.get(k) in (None,''): r[k]=c[k]
        if isinstance(c.get('age'),int): r['age']=c['age']
    ids=sys.argv[1:]
    for r in R:
        if r['id'] in ids: print(r['id'],'\n  ',words(r, r.get('look') or ''),'\n')
