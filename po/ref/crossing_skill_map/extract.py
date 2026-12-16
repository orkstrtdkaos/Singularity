import json,glob,re,sys
R='content/packs/'
locs={}
for p in glob.glob(R+'*/locations/*.json'):
    try: x=json.load(open(p))
    except: continue
    locs[x.get('locationId') or p.split('/')[-1][:-5]]=x
norm=lambda s: re.sub(r'[^a-z]','',re.sub(r'^the ','',(s or '').lower()))
byname={norm(v.get('name')):k for k,v in locs.items()}
tr=json.load(open(R+'core/rules/traditions.json')); L=tr['traditions'] if isinstance(tr,dict) and 'traditions' in tr else tr
L=[t for t in (L if isinstance(L,list) else L.values()) if isinstance(t,dict) and t.get('ring',{}).get('position') is not None]
em=json.load(open(R+'core/rules/energy_map.json'))
out={'traditions':[], 'crafts':[], 'roads':[], 'foothills':[], 'wards':[], 'landmarks':[]}
for t in L:
    tid=t['traditionId']; e=em['traditions'].get(tid,{})
    loc=byname.get(norm(t.get('locus')))
    w=(locs.get(loc) or {}).get('worldPos')
    gy=next((k for k,v in locs.items() if k.endswith('gate_yard') and v.get('parentId')==loc),None)
    out['traditions'].append(dict(id=tid,name=t['name'],craft=t.get('craft'),axis=t['axis'],pole=t['pole'],pos=t['ring']['position'],
      bearing=t['ring']['degrees'],opposite=t.get('opposite'),aesthetic=t.get('aesthetic'),seat=t.get('locus'),seatId=loc,
      seatColat=(w or {}).get('colatitude'),seatLon=(w or {}).get('longitude'),gateYard=(locs.get(gy) or {}).get('name'),
      domain=e.get('domain'),layer=e.get('layer'),motif=e.get('motif'),expresses=e.get('expresses'),backdrop=e.get('backdrop')))
fv=json.load(open(R+'core/rules/function_vocabulary.json'))
v2f={}
for fam,vs in (fv.get('families') or {}).items():
    for vb in (vs if isinstance(vs,list) else vs.get('verbs',[])): v2f[vb if isinstance(vb,str) else vb.get('verb')]=fam
for p in glob.glob(R+'*/abilities/*.json'):
    d=json.load(open(p)); A=d.get('abilities') if isinstance(d,dict) else d
    if not isinstance(A,list): continue
    for a in A:
        fns=[f if isinstance(f,str) else f.get('verb') for f in a.get('functions',[])]
        fam=next((v2f[f] for f in fns if f in v2f),None)
        out['crafts'].append(dict(id=a['id'],name=a['name'],tier=a['tier'],tradition=a['tradition'],learnedAt=a.get('learnedAt'),
           fns=fns,fam=fam,plainly=(lambda q: q if len(q)<420 else q[:q.rfind(" ",0,420)]+"…")(a.get("plainly") or ""),file=p.split('/')[-1][:-5]))
wards=json.load(open(R+'valley/lore/crossing_wards.json'))
WW=wards.get('wards',wards)
for k,v in locs.items():
    if v.get('betweenCrossingAnd'):
        w=v['worldPos']; pole=locs.get(v['betweenCrossingAnd'],{})
        wd=WW.get(k) if isinstance(WW,dict) else None
        out['roads'].append(dict(id=k,town=v.get('name'),bearing=w['longitude'],colat=w['colatitude'],pole=pole.get('name'),poleId=v['betweenCrossingAnd'],
            poleColat=(pole.get('worldPos') or {}).get('colatitude'),ward=(wd or {}).get('name') if isinstance(wd,dict) else wd))
fh=json.load(open(R+'core/rules/foothills.json'))['foothills']
for k,v in fh.items():
    if k.startswith('_') or k=='valley_craft': continue
    pl=v.get('place'); w=(locs.get(pl) or {}).get('worldPos')
    out['foothills'].append(dict(id=k,parents=v['parents'],craft=v.get('craft'),place=pl,name=(locs.get(pl) or {}).get('name'),
        bearing=(w or {}).get('longitude'),colat=(w or {}).get('colatitude')))
for k in ['the_crossing','the_great_coliseum','the_hundred_markets','the_quiet_house','the_null_stone','the_axis_gate','the_regulator_chamber','gen_the_ent_grove','the_crossing_gate_yard']:
    v=locs.get(k); out['landmarks'].append(dict(id=k,name=(v or {}).get('name'),found=bool(v)))
json.dump(out,open(sys.argv[1],'w'),ensure_ascii=False)
print(len(out['crafts']),'crafts')
for t in out['traditions']: print(t['id'],t['bearing'],t['seat'],t['seatId'],t['seatColat'],t['seatLon'],t['gateYard'],t['layer'])
for r in out['roads']: print('ROAD',r)
for f in out['foothills']: print('FH',f)
print(out['landmarks'])
import collections; print(collections.Counter(c['fam'] for c in out['crafts']))
