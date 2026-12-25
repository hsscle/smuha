src=open('build.py').read().split("import os;os.makedirs")[0]
exec(src)
import os,glob
os.makedirs('site',exist_ok=True)
X=json.load(open('data/extra.json'))['elements']
nd=nodes;NNb=len(nd)//2
# вузли доріг у сітці для прив'язки об'єктів, що стоять поруч
gr2=C.defaultdict(list)
for i in range(NNb): gr2[(nd[2*i]//300,nd[2*i+1]//300)].append(i)
def nearest(p,mx):
    b=None;bx,by=p[0]//300,p[1]//300
    for i in(-1,0,1):
        for j in(-1,0,1):
            for k in gr2.get((bx+i,by+j),()):
                d=math.hypot(nd[2*k]-p[0],nd[2*k+1]-p[1])
                if d<mx and(b is None or d<b[0]):b=(d,k)
    return b and b[1]
F=[];lamps=[];cnt=C.Counter()
major=set()
for w in ways:
    for k in w[17:]: major.add(k)
for e in X:
    if e['type']!='node':continue
    t=e['tags'];p=P(e['lat'],e['lon']);n=nid.get(e['id']);h=t.get('highway');r=t.get('railway')
    if r=='level_crossing' and n is not None:
        b=t.get('crossing:barrier');l=t.get('crossing:light')
        F.append([n,1,1 if b and b!='no' else 2 if l=='yes' else 3 if b=='no' and l=='no' else 0]);cnt['rail']+=1
    elif r=='tram_level_crossing' and n is not None:F.append([n,6,0]);cnt['tram x']+=1
    elif h=='crossing' and n is not None:
        if t.get('crossing')=='unmarked' or t.get('crossing:markings')=='no':continue
        F.append([n,2,1 if t.get('crossing')=='traffic_signals' or t.get('crossing:signals')=='yes' else 0]);cnt['zebra']+=1
    elif h in('stop','give_way') and n is not None:
        F.append([n,3 if h=='stop' else 4,{'forward':1,'backward':-1}.get(t.get('direction'),0)]);cnt[h]+=1
    elif 'traffic_calming' in t and n is not None:
        if t['traffic_calming'] in('bump','hump','table','cushion'):F.append([n,5,0]);cnt['bump']+=1
    elif h=='speed_camera':
        k=n if n is not None else nearest(p,250)
        if k is not None:F.append([k,7,num(t.get('maxspeed'))]);cnt['cam']+=1
    elif r=='tram_stop':
        k=nearest(p,120)
        if k is not None:F.append([k,8,0]);cnt['tramstop']+=1
    elif h=='street_lamp':lamps+=[p[0],p[1]]
print(cnt,'lamps',len(lamps)//2)
# рейки з висотою: на мостах 6.2 м, на переїздах 0, між ними плавно
rn={};adj=C.defaultdict(list);RW=[]
lc={e['id'] for e in X if e['type']=='node' and e['tags'].get('railway') in('level_crossing','tram_level_crossing')}
for w in X:
    if w['type']!='way':continue
    t=w['tags']
    if t.get('tunnel','no')!='no':continue
    k=1 if t['railway']=='tram' else 2 if 'service' in t else 0
    br=t.get('bridge','no')!='no';ids=w['nodes']
    for i,g in zip(ids,w['geometry']): rn[i]=P(g['lat'],g['lon'])
    for a,b in zip(ids,ids[1:]):
        d=math.dist(rn[a],rn[b])/10;adj[a].append((b,d));adj[b].append((a,d))
    RW.append((k,br,ids))
import heapq
def spread(src,s):
    D=dict(src);q=[(-v,i) for i,v in D.items()];heapq.heapify(q)
    while q:
        v,i=heapq.heappop(q);v=-v
        if v<D.get(i,0):continue
        for j,d in adj[i]:
            n=v-d*s
            if n>D.get(j,0)+.01:D[j]=n;heapq.heappush(q,(-n,j))
    return D
up=spread({i:62.0 for k,br,ids in RW if br for i in(ids[0],ids[-1])},.28)
dn={};q=[(0,i) for i in lc if i in rn];heapq.heapify(q)
while q:
    v,i=heapq.heappop(q)
    if v>=dn.get(i,1e9):continue
    dn[i]=v
    if v<80:
        for j,d in adj[i]: heapq.heappush(q,(v+d*.28,j))
rails=[]
for k,br,ids in RW:
    pts=[(rn[i][0],rn[i][1],62 if br else round(min(up.get(i,0),dn.get(i,1e9)))) for i in ids]
    out=[pts[0]]
    for i in range(1,len(pts)-1):
        a,b,c=out[-1],pts[i],pts[i+1];L=math.dist(a[:2],c[:2]) or 1
        dv=abs((c[0]-a[0])*(a[1]-b[1])-(a[0]-b[0])*(c[1]-a[1]))/L
        if dv>2.5 or abs(b[2]-a[2])>6 or math.dist(a[:2],b[:2])>600:out.append(b)
    out.append(pts[-1]);rails.append([k,int(br)]+[v for p in out for v in p])
# будинки: справжні контури
grid=set()
for r in ways:
    if r[0]<=5:
        ids=r[17:]
        for a,b in zip(ids,ids[1:]):
            x1,y1,x2,y2=nd[2*a],nd[2*a+1],nd[2*b],nd[2*b+1];n=int(math.hypot(x2-x1,y2-y1)//300)+1
            for k in range(n+1):
                cx=int((x1+(x2-x1)*k/n)//500);cy=int((y1+(y2-y1)*k/n)//500)
                for i in(-3,-2,-1,0,1,2,3):
                    for j in(-3,-2,-1,0,1,2,3): grid.add((cx+i,cy+j))
seen=set();B=[]
for f in sorted(glob.glob('data/bld?.json')):
    for e in json.load(open(f))['elements']:
        if e['id'] in seen or 'geometry' not in e:continue
        seen.add(e['id']);p=[P(q['lat'],q['lon']) for q in e['geometry']]
        if len(p)<4 or p[0]!=p[-1]:continue
        A=sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(1,len(p)))/200
        cx=sum(q[0] for q in p)/len(p);cy=sum(q[1] for q in p)/len(p)
        if abs(A)<45 or (int(cx//500),int(cy//500)) not in grid:continue
        s=simp(p,7 if abs(A)<600 else 12)[:-1]
        if len(s)<3:continue
        if A<0:s=s[::-1]
        g=e['tags']
        try:H=float(g.get('height','').replace(' m','').replace('m',''))
        except:
            try:H=float(g['building:levels'])*3+1.2
            except:H={'house':6.5,'detached':6.5,'garage':2.8,'garages':2.8,'apartments':15,'church':17,'industrial':9,'warehouse':9,'retail':6,'shed':2.8,'roof':4,'kiosk':3}.get(g['building'],6.5 if abs(A)<220 else 10)
        o=[round(min(H,95)*10)]+[s[0][0],s[0][1]]
        for a,b in zip(s,s[1:]):o+=[b[0]-a[0],b[1]-a[1]]
        B.append(o)
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
def dump(f,rows): open(f,'w').write('[\n'+',\n'.join(J(r) for r in rows)+'\n]\n');print(f,len(rows),os.path.getsize(f)//1024,'KB')
dump('site/roads.json',ways);dump('site/meta.json',[strs,nodes,rs,sg,F]);dump('site/green.json',gr);dump('site/rails.json',rails);dump('site/buildings.json',B);dump('site/lamps.json',[lamps])
