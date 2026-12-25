import json,math,collections as C
CLAT,CLON=50.265,19.015
MX=111320*math.cos(math.radians(CLAT));MY=111195
P=lambda a,o:(round((o-CLON)*MX*10),round(-(a-CLAT)*MY*10))   # decimetres, x east, z south
E=json.load(open('data/roads.json'))['elements']
W=[e for e in E if e['type']=='way'];R=[e for e in E if e['type']=='relation'];S=[e for e in E if e['type']=='node']
CL=['motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street']
nid={};nodes=[]
def N(i,g):
    if i not in nid: nid[i]=len(nodes)//2;nodes.extend(P(g['lat'],g['lon']))
    return nid[i]
strs=['']; si={'':0}
def T(s):
    s=s or ''
    if s not in si: si[s]=len(strs);strs.append(s)
    return si[s]
num=lambda s:int(s) if s and s.isdigit() else 0
ways=[];wi={}
for w in W:
    g=w['tags'];h=g['highway'];link=h.endswith('_link');c=CL.index(h[:-5] if link else h)
    if g.get('access') in('no','private') or g.get('motor_vehicle') in('no','private') : continue
    if g.get('area')=='yes':continue
    ow=g.get('oneway');rb=g.get('junction') in('roundabout','circular')
    one=1 if ow in('yes','1','true') or rb or (h=='motorway' and ow!='no') or (h=='motorway_link' and ow is None) else -1 if ow=='-1' else 0
    n=num(g.get('lanes'));t=g.get('turn:lanes','');tf=g.get('turn:lanes:forward','');tb=g.get('turn:lanes:backward','')
    ids=list(zip(w['nodes'],w['geometry']))
    if one==-1: ids=ids[::-1];one=1
    if one:
        tf=t or tf;tb='';nf=n or (tf.count('|')+1 if tf else 0) or (2 if c<=1 and not link else 1);nb=0
    else:
        nf=num(g.get('lanes:forward')) or (tf.count('|')+1 if tf else 0);nb=num(g.get('lanes:backward')) or (tb.count('|')+1 if tb else 0)
        n=n or max(2,nf+nb) 
        if not nf and not nb: nf=(n+1)//2;nb=max(1,n-nf) 
        elif not nf: nf=max(1,n-nb)
        elif not nb: nb=max(1,n-nf)
    if tf and tf.count('|')+1!=nf: tf=''
    if tb and tb.count('|')+1!=nb: tb=''
    ms=g.get('maxspeed','');ms=num(ms) or {'PL:urban':50,'PL:rural':90,'PL:motorway':140}.get(ms,0)
    br=g.get('bridge','no')!='no';tu=g.get('tunnel','no') not in('no','building_passage');ly=int(float(g.get('layer','0').split(';')[0] or 0)) if g.get('layer','0').lstrip('-').split(';')[0].isdigit() else 0
    lv=max(1,ly) if br else (-1 if tu else 0)
    pl=g.get('placement','') if one else ''
    dest=g.get('destination','') ;dr=g.get('destination:ref','')
    dl=g.get('destination:lanes','');drl=g.get('destination:ref:lanes','')
    if dl and dl.count('|')+1!=nf: dl=''
    if drl and drl.count('|')+1!=nf: drl=''
    wi[w['id']]=len(ways)
    ways.append([c,int(link),one,nf,nb,ms,lv,int(rb),T(g.get('name','')),T(g.get('ref','')),T(tf),T(tb),T(pl),T(dest),T(dr),T(dl),T(drl)]+[N(i,q) for i,q in ids])
wsrc={v:k for k,v in wi.items()}
nx=lambda i:nodes[2*i]/10
nz=lambda i:nodes[2*i+1]/10
# кільця без тегу: круглий односторонній цикл проти годинникової
def _rings():
    out=C.defaultdict(list)
    for i,r in enumerate(ways):
        if r[2] and not r[7]:
            ids=r[17:]
            for a,b in zip(ids,ids[1:]):out[a].append((b,i))
    done={}
    for s0 in list(out):
        for b,w0 in out[s0]:
            p=[s0,b];ws={w0};L=math.dist((nx(s0),nz(s0)),(nx(b),nz(b)))
            while p[-1]!=s0 and L<640 and len(p)<90:
                u,v=p[-2],p[-1];h=math.atan2(nz(v)-nz(u),nx(v)-nx(u));best=None
                for w2,wi2 in out.get(v,()):
                    d=(math.atan2(nz(w2)-nz(v),nx(w2)-nx(v))-h+math.pi)%(2*math.pi)-math.pi
                    if best is None or d<best[0]:best=(d,w2,wi2)
                if best is None or best[1]==u:break
                p.append(best[1]);ws.add(best[2]);L+=math.dist((nx(v),nz(v)),(nx(best[1]),nz(best[1])))
            if p[-1]!=s0 or L<35:continue
            q=[(nx(i),nz(i)) for i in p[:-1]];A=sum(q[i-1][0]*q[i][1]-q[i][0]*q[i-1][1] for i in range(len(q)))/2;rd=4*math.pi*abs(A)/L/L
            nm=[strs[ways[w][8]] for w in ws];ro=sum('ondo' in n for n in nm)
            if A<0 and len(q)>=7 and(rd>.93 or rd>.82 and ro*2>=len(ws)):done[frozenset(p)]=(ws,set(zip(p,p[1:])),rd,L,nm[:2])
    return done
RG=_rings()
def splitway(i,k):
    """розрізати дорогу i на вузлі з номером k у списку; повертає індекс другої половини"""
    r=ways[i];ids=r[17:];ways.append(r[:17]+ids[k:]);ways[i]=r[:17]+ids[:k+1];wsrc[len(ways)-1]=wsrc[i]
    ways[i][10]=0 if r[2] else ways[i][10];ways[-1][11]=0 if not r[2] else ways[-1][11];return len(ways)-1
for ws,ed,rd,L,nm in RG.values():
    todo=list(ws)
    while todo:
        i=todo.pop();ids=ways[i][17:];f=[(a,b) in ed for a,b in zip(ids,ids[1:])]
        if all(f):ways[i][7]=1;continue
        if not any(f):continue
        k=next(j for j in range(1,len(f)) if f[j]!=f[j-1]);todo+=[i,splitway(i,k)]
print('кільця без тегу:',[(round(r[2],2),round(r[3]),r[4]) for r in RG.values()])
# міні-кільця (одна точка) -> справжнє маленьке кільце
def _mini():
    c=0
    for e in json.load(open('data/extra.json'))['elements']:
        if e['type']!='node' or e['tags'].get('highway')!='mini_roundabout' or e['id'] not in nid:continue
        m=nid[e['id']];cx,cz=nx(m),nz(m);R0=8.0;arms=[]
        for i in [i for i,r in enumerate(ways) if m in r[17:]]:
            while m in ways[i][18:-1]:splitway(i,ways[i][18:-1].index(m)+1)
        W2=[i for i,r in enumerate(ways) if m in(r[17],r[-1])]
        if len(W2)<3 or any(ways[i][7] or len(ways[i])<19 for i in W2):continue
        for i in W2:
            for end in(0,1):
                ids=ways[i][17:]
                if ids[-1 if end else 0]!=m:continue
                if end:ids=ids[::-1]
                k=1
                while k<len(ids)-1 and math.dist((nx(ids[k]),nz(ids[k])),(cx,cz))<R0+3:k+=1
                a=math.atan2(nz(ids[k])-cz,nx(ids[k])-cx);n=len(nodes)//2;nodes.extend([round((cx+R0*math.cos(a))*10),round((cz+R0*math.sin(a))*10)])
                ids=[n]+ids[k:]
                if end:ids=ids[::-1]
                ways[i]=ways[i][:17]+ids;arms.append((a,n,i))
        arms.sort(key=lambda t:-t[0]);cl=min(ways[i][0] for _,_,i in arms)
        for j,(a,n,i) in enumerate(arms):
            b,n2,_=arms[(j+1)%len(arms)];d=(a-b)%(2*math.pi) or 2*math.pi;k=max(2,int(d/.45));ids=[n]
            for q in range(1,k):
                t=a-d*q/k;ids.append(len(nodes)//2);nodes.extend([round((cx+R0*math.cos(t))*10),round((cz+R0*math.sin(t))*10)])
            ways.append([max(4,cl),0,1,1,0,30,0,1,T(e['tags'].get('name','')),0,0,0,0,0,0,0,0]+ids+[n2]);wsrc[len(ways)-1]=wsrc[i]
        c+=1
    print('міні-кілець перероблено:',c)
_mini()
rs=[]
for r in R:
    t=r['tags'].get('restriction','');m={x['role']:x for x in r['members']}
    if 'from' in m and 'to' in m and 'via' in m and m['via']['type']=='node' and (t.startswith('no_') or t.startswith('only_')):
        a,b,v=wi.get(m['from']['ref']),wi.get(m['to']['ref']),nid.get(m['via']['ref'])
        if None not in(a,b,v): rs.append([a,v,b,int(t.startswith('only_'))])
sg=[nid[s['id']] for s in S if s['id'] in nid]
def simp(p,e):
    if len(p)<4:return p
    def rdp(a,b):
        m=0;k=-1;(x1,y1),(x2,y2)=p[a],p[b];L=math.hypot(x2-x1,y2-y1)
        for i in range(a+1,b):
            d=abs((x2-x1)*(y1-p[i][1])-(x1-p[i][0])*(y2-y1))/L if L else math.dist(p[i],p[a])
            if d>m:m=d;k=i
        return rdp(a,k)[:-1]+rdp(k,b) if m>e else [p[a],p[b]]
    m=max(range(len(p)),key=lambda i:math.dist(p[i],p[0]))
    return rdp(0,m)[:-1]+rdp(m,len(p)-1) if 0<m<len(p)-1 else p
gr=[]
for e in json.load(open('data/green.json'))['elements']:
    g=e['tags'];k=2 if g.get('natural')=='water' else 1 if g.get('landuse')=='forest' or g.get('natural')=='wood' else 0
    p=[P(q['lat'],q['lon']) for q in e['geometry']]
    if len(p)<4 or p[0]!=p[-1]:continue
    p=simp(p,30)[:-1];A=abs(sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p))))/200
    if len(p)>=3 and A>1200: gr.append([k]+[v for q in p for v in q])
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
def dump(f,rows): open(f,'w').write('[\n'+',\n'.join(J(r) for r in rows)+'\n]\n');import os;print(f,len(rows),os.path.getsize(f)//1024,'KB')
import os;os.makedirs('site',exist_ok=True)
dump('site/roads.json',ways);dump('site/meta.json',[strs,nodes,rs,sg]);dump('site/green.json',gr)
json.dump(nid,open('nid.json','w'));_rv={w['id'] for w in W if w['tags'].get('oneway')=='-1'};json.dump({k:[v,int(v in _rv)] for k,v in wsrc.items()},open('wsrc.json','w'))
