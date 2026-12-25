# місця з Overture Maps (Meta, Microsoft, Foursquare): найсвіжіший випуск, лише наші міста
import duckdb,urllib.request,re,sys,json
x=urllib.request.urlopen('https://overturemaps-us-west-2.s3.amazonaws.com/?list-type=2&prefix=release/&delimiter=/').read().decode()
rel=sorted(re.findall(r'<Prefix>release/([^/<]+)/',x))[-1];c=duckdb.connect()
c.execute("install httpfs;load httpfs;set s3_region='us-west-2';set threads=8")
q=f"read_parquet('s3://overturemaps-us-west-2/release/{rel}/theme=places/type=place/*',hive_partitioning=1)"
if len(sys.argv)>1:print(rel);print(*[r[:2] for r in c.execute(f'describe select * from {q}').fetchall()],sep='\n')
r=c.execute(f"""select id,names.primary,basic_category,taxonomy.hierarchy,confidence,(bbox.xmin+bbox.xmax)/2,(bbox.ymin+bbox.ymax)/2,addresses[1].freeform,addresses[1].locality,list_transform(sources,lambda s: [s.dataset,s.update_time]),operating_status,brand.names.primary from {q} where bbox.xmin between 18.79 and 19.24 and bbox.ymin between 50.195 and 50.335""").fetchall()
json.dump({'release':rel,'p':[list(a) for a in r]},open('data/overture.json','w'),ensure_ascii=False,default=str);print(rel,len(r))
# будинки, яких в OpenStreetMap ще немає (Esri, Microsoft): у тому ж вигляді, що й решта, у data/bld9.json
import math,collections
c.execute("install spatial;load spatial")
K="111320*cos(radians(50.265))*111195"
r=c.execute(f"""select id,sources[1].dataset,ST_AsGeoJSON(geometry),height,ST_Area(geometry)*{K} a from read_parquet('s3://overturemaps-us-west-2/release/{rel}/theme=buildings/type=building/*') where bbox.xmin<19.24 and bbox.xmax>18.79 and bbox.ymin<50.335 and bbox.ymax>50.195 and sources[1].dataset<>'OpenStreetMap' and ST_Area(geometry)*{K}>60""").fetchall()
pt=collections.defaultdict(list);MX=111320*math.cos(math.radians(50.265));MY=111195
import os
for f in('roads','service'):
    if not os.path.exists(f'data/{f}.json'):continue
    for e in json.load(open(f'data/{f}.json'))['elements']:
        g=e.get('geometry')
        if e['type']!='way' or not g or e.get('tags',{}).get('tunnel') not in(None,'no'):continue
        for a,b in zip(g,g[1:]):
            n=int(math.hypot((a['lon']-b['lon'])*MX,(a['lat']-b['lat'])*MY)/5)+1
            for i in range(n+1):x=a['lon']+(b['lon']-a['lon'])*i/n;y=a['lat']+(b['lat']-a['lat'])*i/n;pt[int(x*2000),int(y*2000)].append((x,y))
def ins(P,x,y):
    r=False;j=len(P)-1
    for i in range(len(P)):
        if (P[i][1]>y)!=(P[j][1]>y) and x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0]:r=not r
        j=i
    return r
out=[];bad=0
for i,ds,g,h,A in r:
    if A<(60 if ds.startswith('Esri') else 110):continue
    g=json.loads(g);R=g['coordinates'][0] if g['type']=='Polygon' else g['coordinates'][0][0];xs=[p[0] for p in R];ys=[p[1] for p in R]
    if any(ins(R,*q) for a in range(int(min(xs)*2000),int(max(xs)*2000)+1) for b in range(int(min(ys)*2000),int(max(ys)*2000)+1) for q in pt.get((a,b),())):bad+=1;continue
    out.append(dict(type='way',id='ov'+i,geometry=[dict(lat=p[1],lon=p[0]) for p in R],tags=dict(building='yes',**({'height':str(round(h,1))} if h and h>2 else {}))))
json.dump({'elements':out},open('data/bld9.json','w'));print('нові будинки',len(out),'на дорозі',bad)
