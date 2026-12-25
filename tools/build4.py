# Паркінг: де можна стати. Стоянки, місця вздовж вулиць, платні зони. Результат: site/park.json
import json,math,collections as C,os
CLAT,CLON=50.265,19.015;MX=111320*math.cos(math.radians(CLAT));MY=111195
P=lambda a,o:(round((o-CLON)*MX*10),round(-(a-CLAT)*MY*10))
L=lambda f:json.load(open('data/'+f+'.json'))['elements']
big=[e for e in L('big')+L('rel') if e['tags'].get('amenity')=='parking'];road=[e for e in L('roads') if e['type']=='way'];pk=L('park');Z=json.load(open('zones.json'))['зони']
wsrc=json.load(open('wsrc.json'))  # номер дороги у roads.json -> [id в OSM, чи перевернута]
GC=400
def grid(items,box):
    g=C.defaultdict(list)
    for i in items:
        a,b,c,d=box(i)
        for x in range(a//GC,c//GC+1):
            for y in range(b//GC,d//GC+1):g[x,y].append(i)
    return g
bb=lambda p:(min(q[0] for q in p),min(q[1] for q in p),max(q[0] for q in p),max(q[1] for q in p))
def inside(p,x,y):
    r=False
    for i in range(len(p)):
        (a,b),(c,d)=p[i-1],p[i]
        if (b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a:r=not r
    return r
def dseg(x,y,a,b):
    dx,dy=b[0]-a[0],b[1]-a[1];t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy or 1)));return math.hypot(a[0]+dx*t-x,a[1]+dy*t-y)
dring=lambda p,x,y:min(dseg(x,y,p[i-1],p[i]) for i in range(len(p)))
# зони
zp=[(i,[P(*q) for q in z['p']]) for i,z in enumerate(Z) if 'p' in z];zv=[(i,z) for i,z in enumerate(Z) if 'v' in z]
def zone(x,y,name):
    for i,p in zp:
        if inside(p,x,y) or dring(p,x,y)<220:return i+1
    for i,z in zv:
        a=P(z['box'][0],z['box'][1]);b=P(z['box'][2],z['box'][3])
        if a[0]<x<b[0] and b[1]<y<a[1] and any(v in name for v in z['v']):return i+1
    return 0
# найближча вулиця з назвою
RS=[]
for e in road:
    n=e['tags'].get('name')
    if n and not e['tags']['highway'].endswith('_link'):
        q=[P(g['lat'],g['lon']) for g in e['geometry']]
        for a,b in zip(q,q[1:]):RS.append((a,b,n))
RG=grid(RS,lambda s:(min(s[0][0],s[1][0]),min(s[0][1],s[1][1]),max(s[0][0],s[1][0]),max(s[0][1],s[1][1])))
def street(x,y,R=600):
    b=(R,'')
    for i in range((x-R)//GC,(x+R)//GC+1):
        for j in range((y-R)//GC,(y+R)//GC+1):
            for s in RG.get((i,j),()):
                d=dseg(x,y,s[0],s[1])
                if d<b[0]:b=(d,s[2])
    return b
# будинки: двір чи магазин
H=[]
for b in json.load(open('site/buildings.json')):
    x,y=b[1],b[2];q=[(x,y)]
    for i in range(3,len(b),2):x+=b[i];y+=b[i+1];q.append((x,y))
    if len(q)>2:H.append((b[0],q))
HG=grid(H,lambda h:bb(h[1]))
shop=[]
for b in json.load(open('site/big.json')):
    if b[0] in(2,3) and len(b)>13:shop.append([(b[i],b[i+1]) for i in range(8,len(b)-1,2)])
SG=grid(shop,lambda p:tuple(v+s for v,s in zip(bb(p),(-450,-450,450,450))))
def yard(x,y):
    for i in range((x-350)//GC,(x+350)//GC+1):
        for j in range((y-350)//GC,(y+350)//GC+1):
            for h,q in HG.get((i,j),()):
                if h>=110 and dring(q,x,y)<350:return True
    return False
def nearshop(x,y):return any(inside(p,x,y) or dring(p,x,y)<420 for p in SG.get((x//GC,y//GC),()))
# окремі місця: скільки їх на стоянці і чи не всі для людей з інвалідністю
SP=[]
for e in pk:
    if e['tags'].get('amenity')=='parking_space':
        g=e.get('geometry') or ([e] if 'lat' in e else [])
        if g:
            q=[P(k['lat'],k['lon']) for k in g];SP.append((sum(a[0] for a in q)//len(q),sum(a[1] for a in q)//len(q),e['tags']))
SPG=C.defaultdict(list)
for s in SP:SPG[s[0]//GC,s[1]//GC].append(s)
def simp(p,e=4):
    o=[p[0]]
    for i in range(1,len(p)-1):
        if dseg(*p[i],o[-1],p[i+1])>e:o.append(p[i])
    return o+[p[-1]]
num=lambda s:int(s) if s and s.isdigit() else 0
def mins(s):
    if not s:return 0
    w=s.split();n=num(w[0]) if w else 0
    return n*(60 if len(w)>1 and w[1].startswith('hour') else 1) if n else 0
out=[];cnt=C.Counter();seen=set()
for e in big:
    g=e['tags']
    if e['id'] in seen:continue
    seen.add(e['id']);geo=e.get('geometry') or next((m['geometry'] for m in e.get('members',[]) if m.get('role')=='outer' and m.get('geometry')),None)
    if not geo or len(geo)<4:continue
    acc=g.get('access');fee=g.get('fee');kind=g.get('parking','')
    if acc in('private','no') or kind in('carports','garage_boxes','rooftop') and acc is None:cnt['закриті']+=1;continue
    q=[P(k['lat'],k['lon']) for k in geo]
    if q[0]==q[-1]:q=q[:-1]
    if len(q)<3:continue
    q=simp(q+[q[0]])[:-1]
    if len(q)<3:continue
    x=sum(a[0] for a in q)//len(q);y=sum(a[1] for a in q)//len(q);B=bb(q);sp=[]
    for i in range(B[0]//GC,B[2]//GC+1):
        for j in range(B[1]//GC,B[3]//GC+1):sp+=[s for s in SPG.get((i,j),()) if inside(q,s[0],s[1])]
    dis=sum(s[2].get('parking_space')=='disabled' for s in sp);cap=num(g.get('capacity')) or len(sp)
    if cap and max(dis,num(g.get('capacity:disabled')))>=cap:cnt['лише для людей з інвалідністю']+=1;continue
    side=kind in('street_side','lane','on_kerb','half_on_kerb');ds,sn=street(x,y,300 if side else 600);z=zone(x,y,sn)
    if acc in('permit','destination','delivery'):k=3
    elif acc=='customers':k=2
    elif fee not in(None,'no'):k=5 if z and side else 4
    elif z and side:k=5
    elif acc in('yes','permissive') or fee=='no':k=0
    elif side:k=0
    elif kind in('underground','multi-storey'):k=1
    elif nearshop(x,y):k=2
    else:k=1
    why={0:0 if acc in('yes','permissive') and fee=='no' else 1 if fee=='no' else 2 if acc in('yes','permissive') else 3,1:1 if yard(x,y) else 0,2:0 if acc=='customers' else 1}.get(k,0)
    kd=1 if side else 2 if kind=='underground' else 3 if kind=='multi-storey' else 0
    if g.get('park_ride') not in(None,'no'):kd=4
    ch=g.get('charge','') if k==4 else '';nm=g.get('name','')
    row=[k,why,kd,z,cap,mins(g.get('maxstay')),nm if len(nm)<40 else '',ch if len(ch)<24 else '',q[0][0],q[0][1]]
    for a,b in zip(q,q[1:]):row+=[b[0]-a[0],b[1]-a[1]]
    out.append(row);cnt[k]+=1
# дороги з позначеним паркуванням: знак «так», «ні», «для мешканців», «платно»
T={e['id']:e['tags'] for e in pk if 'highway' in e['tags']};ways=[]
YES={'yes','lane','on_kerb','half_on_kerb','street_side','parallel','diagonal','perpendicular','marked','on_street'}
def side(g,s):
    v=g.get('parking:'+s) or g.get('parking:lane:'+s) or '';q=(g.get('parking:'+s+':restriction','')+' '+g.get('parking:condition:'+s,'')).strip();ac=g.get('parking:'+s+':access','');f=g.get('parking:'+s+':fee',g.get('parking:fee',''))
    if v in('no','no_parking','no_stopping','fire_lane') or 'no_' in q:return'n'
    if v=='separate':return's'
    if v in YES:return'r' if 'resident' in q or ac in('private','permit','residents') else 't' if 'ticket' in q or f=='yes' else 'y'
    return''
roads=json.load(open('site/roads.json'))
for i,(oid,rev) in wsrc.items():
    g=T.get(oid)
    if not g:continue
    a=side(g,'left') or side(g,'both');b=side(g,'right') or side(g,'both')
    if rev:a,b=b,a
    if a or b:ways.append([int(i),a,b])
zs=[[z['n'],*z['h'],z['d'],z['r']]+([v for q in z['p'] for v in P(*q)] if 'p' in z else [z['v'],*P(z['box'][2],z['box'][1]),*P(z['box'][0],z['box'][3])]) for z in Z]
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
open('site/park.json','w').write('['+J(zs)+',\n['+',\n'.join(map(J,out))+'],\n['+',\n'.join(map(J,ways))+']]\n')
print('park',len(out),'стоянок',len(ways),'доріг',dict(cnt),C.Counter(r[0] for r in out),'місця відомі у',sum(r[4]>0 for r in out),os.path.getsize('site/park.json')//1024,'KB')
