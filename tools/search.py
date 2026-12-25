import json,math,glob,re,collections as C,os
CLAT,CLON=50.265,19.015;MX=111320*math.cos(math.radians(CLAT));MY=111195
P=lambda a,o:(round((o-CLON)*MX/1),round(-(a-CLAT)*MY/1))
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
# адреси: вулиця+місто -> [[номер,x,z]...]
A=C.defaultdict(dict);city=C.Counter()
def addr(t,la,lo):
    s=t.get('addr:street') or t.get('addr:place');n=t.get('addr:housenumber')
    if not s or not n:return
    c=t.get('addr:city','');A[(s,c)].setdefault(n.split(',')[0].strip(),P(la,lo));city[c]+=1
for e in json.load(open('data/addr.json'))['elements']:addr(e['tags'],e['lat'],e['lon'])
seen=set()
for f in glob.glob('data/bld?.json'):
    for e in json.load(open(f))['elements']:
        if e['id'] in seen:continue
        seen.add(e['id']);t=e['tags']
        if 'addr:housenumber' in t and 'geometry' in e:
            g=e['geometry'];addr(t,sum(q['lat'] for q in g)/len(g),sum(q['lon'] for q in g)/len(g))
rows=[]
key=lambda n:(int(re.match(r'\d+',n).group()) if re.match(r'\d+',n) else 9999,n)
for (s,c),d in sorted(A.items()):
    r=[s,c]
    for n in sorted(d,key=key): r+=[n,*d[n]]
    rows.append(r)
print('вулиць',len(rows),'адрес',sum((len(r)-2)//3 for r in rows),city.most_common(9))
CAT={'fuel':1,'supermarket':2,'convenience':2,'mall':3,'department_store':3,'restaurant':4,'cafe':4,'fast_food':4,'bar':4,'pub':4,'pharmacy':5,'hospital':6,'clinic':6,'doctors':6,'dentist':6,'parking':7,'station':8,'bus_station':8,'school':9,'kindergarten':9,'university':9,'college':9,'bank':10,'post_office':10}
poi=[];pl=[];dup=set()
for e in json.load(open('data/poi.json'))['elements']:
    t=e['tags'];la=e.get('lat') or e.get('center',{}).get('lat');lo=e.get('lon') or e.get('center',{}).get('lon')
    if la is None or not(50.195<la<50.335 and 18.79<lo<19.24):continue
    x,z=P(la,lo);n=t['name'].strip()
    if 'place' in t:
        pl.append([n,{'city':0,'town':0,'suburb':1,'quarter':1,'village':1}.get(t['place'],2),x,z]);continue
    k=(n,x//60,z//60)
    if k in dup:continue
    dup.add(k);v=t.get('shop') or t.get('amenity') or t.get('railway') or t.get('leisure') or t.get('tourism') or ''
    c=CAT.get(v,11 if t.get('leisure') else 12 if t.get('tourism') else 0)
    a=(t.get('addr:street','')+' '+t.get('addr:housenumber','')).strip()
    poi.append([n,c,x,z,a,t.get('addr:city','')])
poi.sort()
for f,r in(('addr',rows),('poi',poi),('towns',pl)):
    open(f'site/{f}.json','w').write('[\n'+',\n'.join(J(q) for q in r)+'\n]\n');print(f,len(r),os.path.getsize(f'site/{f}.json')//1024,'KB')
print([p for p in pl if p[1]==0]);print(C.Counter(p[1] for p in poi))
