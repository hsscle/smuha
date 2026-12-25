# знаки, обмеження, буспаси, великі місця, землі
src=open('build.py').read().split("import os;os.makedirs")[0]
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(src)
import re,os,glob
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
def dump(f,rows): open(f,'w').write('[\n'+',\n'.join(J(r) for r in rows)+'\n]\n');print(f,len(rows),os.path.getsize(f)//1024,'KB')
SG=json.load(open('data/signs.json'))['elements'];sw={e['id']:e['tags'] for e in SG if e['type']=='way'}
RAW={w['id']:w for w in W}
def blk(g,n,sfx=''):
    b=[0]*n;hit=0
    ok=[(g.get(k+':lanes'+sfx) or '').split('|') for k in('motor_vehicle','vehicle','motorcar')]
    for k in('bus','psv'):
        t=(g.get(k+':lanes'+sfx) or '').split('|')
        if len(t)==n and n>1:
            for i,v in enumerate(t):
                if v=='designated' and not any(len(o)==n and o[i] in('yes','designated') for o in ok): b[i]=1;hit=1
    for k in('access','motor_vehicle','vehicle','motorcar'):
        t=(g.get(k+':lanes'+sfx) or '').split('|')
        if len(t)==n and n>1:
            for i,v in enumerate(t):
                if v in('no','bus','psv','private'): b[i]=1;hit=1
                elif v in('yes','designated'): b[i]=0
    if not hit and n>1 and not sfx and num(g.get('lanes:bus') or g.get('lanes:psv'))==1 and g.get('oneway') in('yes','1'): b[-1]=1
    return ''.join(map(str,b)) if any(b) and not all(b) else ''
def chg(g,n,sfx=''):
    t=(g.get('change:lanes'+sfx) or '').split('|')
    if len(t)!=n or n<2:return ''
    r=''.join({'no':'3','not_left':'1','only_right':'1','not_right':'2','only_left':'2'}.get(v,'0') for v in t)
    return r if set(r)!={'0'} else ''
def lim(v,k):
    m=re.match(r'^(\d+(?:\.\d+)?)',v or '');return round(float(m.group(1))*10) if m and float(m.group(1))<k else 0
inv=wsrc
att=[];cn=C.Counter()
for i in range(len(ways)):
    g={**sw.get(inv[i],{}),**RAW[inv[i]]['tags']};r=ways[i];m=0
    src=' '.join(g.get(k,'') for k in('maxspeed:type','source:maxspeed','zone:traffic','maxspeed','zone:maxspeed'))
    pr=g.get('priority_road','')
    if pr in('designated','yes','yes_unposted'):m|=1
    if g.get('overtaking')=='no':m|=2
    if 'PL:urban' in src or 'zone' in src or 'living' in src:m|=4
    elif 'PL:rural' in src:m|=8
    z=re.search(r'PL:(?:zone:?)?(20|30|40)\b|PL:zone(20|30|40)',src);z=int(z.group(1) or z.group(2)) if z else (num(g.get('zone:maxspeed')) if num(g.get('zone:maxspeed')) in(20,30,40) else 0)
    if g.get('motorroad')=='yes':m|=16
    if g.get('access') in('destination','destination;delivery') or g.get('motor_vehicle') in('destination','permit'):m|=32
    if g.get('tunnel') =='yes':m|=64
    for s in('right','both'):
        v=g.get('parking:'+s,'');q=g.get('parking:'+s+':restriction','')+' '+g.get('parking:condition:'+s,'')
        if v=='no_stopping' or 'no_stopping' in q:m|=128
        elif v=='no_parking' or 'no_parking' in q:m|=256
    if g.get('surface') in('unpaved','ground','compacted','gravel','dirt','fine_gravel','sand') or g.get('smoothness') in('bad','very_bad','horrible'):m|=512
    if g.get('surface') in('sett','cobblestone','unhewn_cobblestone'):m|=1024
    if g.get('cycleway') in('lane','shared_lane') or g.get('cycleway:right') in('lane','shared_lane') or g.get('cycleway:both') in('lane','shared_lane'):m|=2048
    if g.get('hazard') in('animal_crossing','wild_animals'):m|=4096
    if g.get('noexit')=='yes':m|=8192
    mh=lim(g.get('maxheight'),4.3);mw=lim(g.get('maxweight'),45);one=r[2]
    bf=blk(g,r[3]) if one else blk(g,r[3],':forward');bb='' if one else blk(g,r[4],':backward')
    cf=chg(g,r[3]) if one else chg(g,r[3],':forward');cb='' if one else chg(g,r[4],':backward')
    row=[i,m,z,mh,mw,bf,bb,cf,cb]
    while row and not row[-1]:row.pop()
    if len(row)>1:att.append(row)
    for k in range(14):
        if m>>k&1:cn[k]+=1
    if bf or bb:cn['bus']+=1
    if cf or cb:cn['chg']+=1
    if mh:cn['h']+=1
    if mw:cn['w']+=1
    if z:cn['zone%d'%z]+=1
print(cn)
# знаки, що стоять окремо
KEEP=re.compile(r'^(A-\d+[a-z]?|B-(1|2|3|5|16|18|20|21|22|23|25|33|35|36|39|41|43|44)|C-(2|4|5|6|8|9|10|12)|D-(1|2|3|4a|4b|5|6|6b|7|9|11|12|15|17|18|18a|21|23|26|28|37|40|41|42|43|51|51a|51b|52)|F-(10|11))$')
sig=[];sc=C.Counter()
for e in SG:
    if e['type']!='node':continue
    t=e['tags'];x,z=P(e['lat'],e['lon']);v=t.get('traffic_sign','')
    cs=[c for c in re.findall(r'\b([ABCDF]-\d+[a-z]?)',v) if KEEP.match(c)]
    if t.get('highway')=='bus_stop':cs=['D-15']
    elif v=='stop':cs=['B-20']
    elif v in('give_way','yield'):cs=['A-7']
    elif v=='maxspeed' and num(t.get('maxspeed')):cs=['B-33:'+t['maxspeed']]
    elif v=='city_limit':cs=[]
    d=t.get('direction') or t.get('traffic_sign:direction') or ''
    d=int(float(d)) if re.match(r'^\d+(\.\d+)?$',d) else -1
    for i,c in enumerate(cs[:2]):sig.append([c,x,z,d,i]);sc[c]+=1
print(len(sig),sc.most_common(50))
# заборони поворотів для знаків: [вузол, тип, напрям]
# ---- великі місця
def rings(e):
    if e['type']=='way':return [[P(q['lat'],q['lon']) for q in e.get('geometry',[])]]
    if e['type']=='relation':
        e=RL.get(e['id'],{'members':[]})
        seg=[[P(q['lat'],q['lon']) for q in m['geometry'] if q] for m in e['members'] if m.get('geometry') and m.get('role') in('outer','')];out=[]
        while seg:
            c=seg.pop(0)
            while c[0]!=c[-1]:
                for i,s in enumerate(seg):
                    if s[0]==c[-1]:c+=s[1:];seg.pop(i);break
                    if s[-1]==c[-1]:c+=s[::-1][1:];seg.pop(i);break
                else:break
            out.append(c)
        return out
    return []
RL={e['id']:e for e in json.load(open('data/rel.json'))['elements']}
area=lambda p:abs(sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p))))/200
def cen(p):
    a=x=y=0
    for i in range(len(p)):
        c=p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1];a+=c;x+=(p[i-1][0]+p[i][0])*c;y+=(p[i-1][1]+p[i][1])*c
    return (round(x/3/a),round(y/3/a)) if a else p[0]
def kind(t):
    a,b,s,l,o=t.get('amenity',''),t.get('building',''),t.get('shop',''),t.get('leisure',''),t.get('tourism','')
    if s in('mall','department_store'):return 3
    if a in('restaurant','fast_food','cafe','bar','pub'):return 4
    if a=='fuel':return 1
    if a=='pharmacy':return 5
    if a in('bank','post_office'):return 10
    if a in('hospital','clinic') or b=='hospital':return 6
    if a in('university','college','school') or b in('university','school'):return 9
    if t.get('railway')=='station' or b=='train_station' or a=='bus_station' or t.get('public_transport')=='station':return 8
    if l in('stadium','sports_centre','water_park','swimming_pool','ice_rink') or b in('stadium','sports_hall','sports_centre'):return 14
    if a=='parking':return 7
    if a in('theatre','cinema','arts_centre','concert_hall','events_venue','conference_centre','exhibition_centre') or o in('museum','gallery','attraction','zoo','theme_park') or b in('museum','theatre'):return 12
    if o=='hotel' or b=='hotel':return 15
    if b in('church','cathedral'):return 16
    if a in('townhall','courthouse') or b in('civic','public'):return 10
    if s:return 2
    if b in('retail',):return 3 if re.search(r'aleri|entrum|laza|ark',t.get('name','')) else 2
    return 17
big=[];seen=set()
for e in json.load(open('data/big.json'))['elements']:
    t=e['tags'];k=kind(t);n=t.get('name','')
    for p in rings(e):
        if len(p)<4 or p[0]!=p[-1]:continue
        A=area(p)
        if A<(350 if k==7 else 150) or (not n and k!=7 and k!=3):continue
        c=cen(p);key=(n,c[0]//400,c[1]//400,k)
        if n and key in seen:continue
        seen.add(key);s=simp(p,12 if A>3000 else 8)[:-1]
        al=[]
        for q in('alt_name','short_name','old_name','loc_name','name:uk','name:en','brand','official_name'):
            if t.get(q) and t[q]!=n and t[q] not in al:al.append(t[q])
        ad=((t.get('addr:street') or t.get('addr:place') or '')+' '+t.get('addr:housenumber','')).strip() if (t.get('addr:street') or t.get('addr:place')) else ''
        big.append([k,n,'; '.join(al)[:90],round(A),c[0],c[1],ad,t.get('addr:city','')]+[v for q in s for v in q])
big.sort(key=lambda r:-r[3]);print(C.Counter(r[0] for r in big))
# ---- землі: 0 промзона, 1 торгова, 2 залізниця, 3 цвинтар, 4 площа; назви парків і води; річки
land=[];LB=[];RV=[]
for f in('data/use.json','data/land.json'):
    for e in json.load(open(f))['elements']:
        t=e['tags'];n=t.get('name','')
        if t.get('waterway'):
            if e['type']=='way':
                p=[P(q['lat'],q['lon']) for q in e['geometry']];s=[p[0]]
                for q in p[1:-1]:
                    if math.dist(q,s[-1])>150:s.append(q)
                s.append(p[-1]);RV.append([n]+[v for q in s for v in q])
            continue
        lu=t.get('landuse');k={'industrial':0,'retail':1,'commercial':1,'railway':2,'cemetery':3}.get(lu,4 if t.get('place')=='square' or t.get('highway')=='pedestrian' else -1)
        for p in rings(e):
            if len(p)<4 or p[0]!=p[-1]:continue
            A=area(p);c=cen(p)
            if n and A>2500 and (k==3 or t.get('leisure') or t.get('natural')):LB.append([5 if t.get('natural') else 4 if k==3 else 3,n,round(A),c[0],c[1]])
            elif n and k==4 and A>300:LB.append([6,n,round(A),c[0],c[1]])
            if k>=0 and A>(2500 if k<4 else 250):land.append([k]+[v for q in simp(p,40 if k<4 else 10)[:-1] for v in q])
have={(r[0],r[4]//600,r[5]//600) for r in big}
for e in json.load(open('data/land.json'))['elements']:
    t=e['tags'];a=t.get('amenity')
    if a not in('charging_station','fuel'):continue
    c=P(e['lat'],e['lon']) if e['type']=='node' else cen(rings(e)[0]) if rings(e) else None
    if not c:continue
    k=13 if a=='charging_station' else 1;n=t.get('name') or t.get('brand') or t.get('operator') or ('Зарядна станція' if k==13 else 'Заправка')
    if (k,c[0]//300,c[1]//300) in have:continue
    have.add((k,c[0]//300,c[1]//300));big.append([k,n,'',0,c[0],c[1],((t.get('addr:street') or t.get('addr:place') or '')+' '+t.get('addr:housenumber','')).strip() if (t.get('addr:street') or t.get('addr:place')) else '',t.get('addr:city','')])
dump('site/big.json',big)
print('land',len(land),'labels',len(LB),'rivers',len(RV))
dump('site/land.json',[land,LB,RV])
dump('site/ctl.json',[att,sig])
# ---- заправки й зарядки без назви
# ---- камери: [вид 1 точка / 2 відрізок / 3 червоне, звідки x,z, куди x,z, ліміт]
CM=[];pt=lambda q:P(q['lat'],q['lon'])
for e in json.load(open('data/cam.json'))['elements']:
    if e['type']!='relation':continue
    t=e['tags'];k={'maxspeed':1,'average_speed':2,'traffic_signals':3}.get(t.get('enforcement'));m=C.defaultdict(list)
    for x in e['members']:
        if x['type']=='node' and 'lat' in x:m[x['role']].append(x)
    f=m['from'] or m['device'][:1];to=m['to'] or m['device'][-1:]
    if not k or not f or not to:continue
    if e['id']==21454307:k=1
    if k==2 and e['id'] in(17319360,17319361):continue
    CM.append([k,*pt(f[0]),*pt(to[-1]),num(t.get('maxspeed'))])
sec=[r for r in CM if r[0]==2]
# відрізки без кінцевої точки: добираємо пару з протилежного напрямку
for r in sec:
    if math.dist(r[1:3],r[3:5])<600:
        for q in sec:
            if q is not r and math.dist(q[1:3],r[1:3])>6000 and math.dist(q[1:3],r[1:3])<30000:r[3],r[4]=q[1],q[2]
J4={e['tags'].get('name',''):P(e['lat'],e['lon']) for e in SG if e['type']=='node' and e['tags'].get('highway')=='motorway_junction'}
print('вузли',{k:v for k,v in J4.items() if k})
# A4 Mikołowska–Murckowska (CANARD, з червня 2026)
nm=lambda s:next((v for k,v in J4.items() if s in k),None)
def a4(xz):
    b=None
    for r in ways:
        if r[0]==0 and not r[1]:
            for i in r[17:]:
                d=math.dist((nodes[2*i],nodes[2*i+1]),xz)
                if b is None or d<b[0]:b=(d,nodes[2*i],nodes[2*i+1])
    return b[1:]
mk,mu=P(50.24256,19.0045),P(50.2433,19.0459)
A,Bq=a4(nm('Mikołowska') or mk),a4(nm('Murckowska') or mu);print('A4',A,Bq,math.dist(A,Bq)/10,'м')
CM+= [[2,*A,*Bq,100],[2,*Bq,*A,100]]
def cross(a,b):
    na=lambda s:[set(r[17:]) for r in ways if s in strs[r[8]]];X=set().union(*na(a))&set().union(*na(b));return [(nodes[2*i],nodes[2*i+1]) for i in X]
for a,b in(('Stęślickiego','Chorzowska'),('Baczyńskiego','Piłsudskiego')):
    c=cross(a,b);print(a,b,c[:4])
    if c:CM.append([3,*c[0],*c[0],0])
for r in CM:print(r,round(math.dist(r[1:3],r[3:5])/10),'м')
dump('site/ctl.json',[att,sig,CM])
