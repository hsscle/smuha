import os
# Проїзди: парковки, під'їзди до магазинів, двори. Результат: site/srv.json, а місця для авто: site/bays.json
import json,math,collections as C,os
CLAT,CLON=50.265,19.015;MX=111320*math.cos(math.radians(CLAT));MY=111195
P=lambda a,o:(round((o-CLON)*MX*10),round(-(a-CLAT)*MY*10))
L=lambda f:json.load(open('data/'+f+'.json'))['elements']
nid={int(k):v for k,v in json.load(open('nid.json')).items()};NN=len(json.load(open('site/meta.json'))[1])//2
W=[];skip=C.Counter()
for e in L('service'):
    g=e['tags']
    if g.get('access') in('no','private','permit','delivery','emergency','forestry','agricultural') and g.get('motor_vehicle') not in('yes','customers','destination') or g.get('motor_vehicle') in('no','private') or g.get('motorcar') in('no','private') or g.get('vehicle') in('no','private'):skip['закрито']+=1;continue
    if g.get('service') in('emergency_access','bus','spur') or g.get('bus')=='designated' or g.get('area')=='yes' :skip['інше']+=1;continue
    if 'geometry' not in e or len(e['nodes'])<2:continue
    W.append(e)
use=C.Counter()
for e in W:
    for i,n in enumerate(e['nodes']):use[n]+=2 if i in(0,len(e['nodes'])-1) else 1
# лише те, що з'єднано з вулицею
par={}
def f(x):
    while par[x]!=x:par[x]=par[par[x]];x=par[x]
    return x
for e in W:
    for n in e['nodes']:par.setdefault(n,n)
    for a,b in zip(e['nodes'],e['nodes'][1:]):
        a,b=f(a),f(b)
        if a!=b:par[a]=b
ok={f(n) for n in par if n in nid};n0=len(W);W=[e for e in W if f(e['nodes'][0]) in ok];skip['без виїзду']=n0-len(W)
co=[];idx={}
def N(i,p):
    if i in nid:return nid[i]
    if i not in idx:idx[i]=NN+len(co)//2;co.extend(p)
    return idx[i]
def dseg(p,a,b):
    dx,dy=b[0]-a[0],b[1]-a[1];t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy or 1)));return math.hypot(a[0]+dx*t-p[0],a[1]+dy*t-p[1])
# ---- що не пускає машину: стовпчики, ворота, шлагбауми
HARD={'bollard','block','jersey_barrier','planter','log','debris','fence','wall','chain','cycle_barrier','turnstile','full-height_turnstile','kissing_gate','wicket_gate','stile','guard_rail','hedge','barrier_board'};SOFT={'gate':3,'sliding_gate':3,'lift_gate':4,'swing_gate':4,'parking_barrier':4,'yes':3}
OPEN={'yes','permissive','designated','destination','customers','public'};SHUT={'no','private','permit','delivery','residents','agricultural','forestry','emergency','official','employees','psv','bus'}
def acc(t):
    for k in('motorcar','motor_vehicle','vehicle','access'):
        if k in t:return t[k].split(';')[0].strip()
    return ''
def kind(t):
    b=t.get('barrier','');a=acc(t)
    if a in OPEN:return 0
    if b in HARD:return 1 if t.get('bollard') not in('rising','removable') else 2
    if b in SOFT:return 2 if a in SHUT or t.get('locked')=='yes' else SOFT[b]
    return 0
BN={}
if os.path.exists('data/barrier.json'):
    for e in L('barrier'):
        k=kind(e['tags'])
        if k:BN[e['id']]=(k,e['lat'],e['lon'])
KN={'parking_aisle':1,'driveway':2,'drive-through':3};ways=[]
for e in W:
    g=e['tags'];Q=[(i,P(q['lat'],q['lon'])) for i,q in zip(e['nodes'],e['geometry'])];ow=g.get('oneway')
    if ow=='-1':Q=Q[::-1]
    o=[Q[0]]
    def rdp(a,b):
        m=6;k=-1
        for i in range(a+1,b):
            d=dseg(Q[i][1],Q[a][1],Q[b][1])
            if d>m:m=d;k=i
        if k>0:rdp(a,k);o.append(Q[k]);rdp(k,b)
    ke=[i for i,q in enumerate(Q) if i in(0,len(Q)-1) or use[q[0]]>1 or q[0] in nid or q[0] in BN]
    for a,b in zip(ke,ke[1:]):rdp(a,b);o.append(Q[b])
    fl=(1 if ow in('yes','1','true','-1') else 0)|KN.get(g.get('service'),0)<<1|(8 if g.get('access') in('customers','destination') else 0)|(16 if g.get('tunnel','no')!='no' or g.get('covered','no')!='no' or str(g.get('layer','')).startswith('-') else 0)
    ways.append([fl]+[N(i,p) for i,p in o])
J=lambda o:json.dumps(o,separators=(',',':'))
_m=json.load(open('site/meta.json'))[1]
# те саме на вулицях: точка й вид; і вулиці, куди можна лише до мешканців
MB=[];MW=[]
WS=json.load(open('wsrc.json'));osm2=C.defaultdict(list)
for k,v in WS.items():osm2[int(v[0])].append(int(k))
seen=set();rep=C.Counter()
for e in L('roads'):
    if e['type']!='way':continue
    t=e['tags'];big=t['highway'].split('_')[0] in('motorway','trunk','primary','secondary','tertiary')
    for i in e['nodes']:
        if i in BN and i not in seen:
            seen.add(i);k,a,o=BN[i];rep[(k,t['highway'])]+=1
            # стовпчик на великій дорозі майже завжди стоїть на острівці чи переході, а не поперек неї
            if big and k==1:continue
            MB.append([*P(a,o),k])
    a=acc(t)
    if a in('destination','residents','delivery','permit','private','no','agricultural','forestry','customers') and e['id'] in osm2:
        for w in osm2[e['id']]:MW.append([w,2 if a in('no','private','permit','agricultural','forestry') else 5])
print('перепони на вулицях',dict(rep),'лише до мешканців',len(MW))
open('site/srv.json','w').write('['+J(co)+',\n['+',\n'.join(map(J,ways))+'],'+str(sum((i%97+1)*v for i,v in enumerate(_m)))+',\n'+J([[N(i,None),BN[i][0]] for i in BN if i in idx or i in nid and i in use])+',\n'+J(MB)+',\n'+J(MW)+']\n')
port=len({n for w in ways for n in w[1:] if n<NN})
print('srv',len(ways),'проїздів',len(co)//2,'точок',port,'виїздів на вулиці',dict(skip),os.path.getsize('site/srv.json')//1024,'KB')
b=[]
for e in L('park'):
    if e['tags'].get('amenity')!='parking_space' or 'geometry' not in e:continue
    q=[P(k['lat'],k['lon']) for k in e['geometry']]
    if len(q)!=5:continue
    b+=[q[0][0],q[0][1]]+[q[i+1][k]-q[i][k] for i in(0,1,2) for k in(0,1)]
open('site/bays.json','w').write(J(b));print('місць',len(b)//8,os.path.getsize('site/bays.json')//1024,'KB')
