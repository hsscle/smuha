# Свіжість місць: звірити назви з OpenStreetMap з останнім випуском Overture Maps.
# Закрите прибрати, нове додати, а те, чого ніхто не підтвердив роками, позначити роком (7-ме поле в poi.json).
import json,re,math,os,sys,unicodedata,collections as C,difflib,datetime
L=lambda f:json.load(open(f));J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
CLAT,CLON=50.265,19.015;MX=111320*math.cos(math.radians(CLAT));MY=111195
P=lambda a,o:(round((o-CLON)*MX),round(-(a-CLAT)*MY));NOW=datetime.date.today().year
if not os.path.exists('data/overture.json'):print('Overture немає, місця лишаються з OSM');sys.exit()
OV=L('data/overture.json')
STOP=set('sp z o oo s a sa sc spolka ul the i w na dla market supermarket hipermarket sklep spozywczy delikatesy apteka restauracja bar pizzeria kawiarnia cafe stacja paliw punkt salon nr katowice sosnowiec chorzow myslowice ruda slaska swietochlowice express centrum'.split())
def nrm(s):
    s=unicodedata.normalize('NFKD',s.lower().replace('ł','l')).encode('ascii','ignore').decode();return re.sub(r'[^a-z0-9]+',' ',s).strip()
def tok(s):
    a=nrm(s).split();b=[t for t in a if t not in STOP and len(t)>1];return set(b or a)
def sim(a,b):
    x,y=tok(a),tok(b)
    if not x or not y:return 0
    n=len(x&y)/min(len(x),len(y))
    if n>=1 and max(map(len,x&y))>2:return 1
    u,v=''.join(sorted(x)),''.join(sorted(y));r=difflib.SequenceMatcher(None,nrm(a).replace(' ',''),nrm(b).replace(' ','')).ratio();return max(n*.8,r)
# --- Overture: клас місця
def cat(q):
    b=q[2] or '';h=q[3] or [];s=' '.join(h)
    if b=='gas_station':return 1
    if b=='ev_charging_station':return 13
    if b in('convenience_store','discount_store','food_and_beverage_store','supermarket','grocery_store','warehouse_club_store') or 'grocery' in s:return 2
    if b in('shopping_mall','department_store'):return 3
    if b in('restaurant','casual_eatery','coffee_shop','fast_food_restaurant','cafe','bar','brewery','lounge','non_alcoholic_beverage_venue','food_and_drink') or 'food_and_drink' in h[:1]:return 4
    if b=='pharmacy_and_drug_store':return 5
    if b in('hospital','dental_clinic','outpatient_care_facility','primary_care_or_general_clinic','diagnostics_imaging_or_lab_service','physical_medicine_and_rehabilitation','vision_or_eye_care_clinic','specialized_health_care','surgery','specialized_medical_facility','health_care','medical_service','reproductive_perinatal_and_womens_care','behavioral_or_mental_health_clinic'):return 6
    if b in('preschool','elementary_school','middle_school','high_school','college_university'):return 9
    if b in('library','museum','theatre_venue','movie_theater','art_gallery','cultural_center','community_center','courthouse','government_office','music_venue'):return 10
    if b in('gym','sport_or_fitness_facility','fitness_studio','swimming_pool','stadium_arena','skating_rink','sport_court','amusement_park','gaming_venue','arcade'):return 11
    if b in('hotel','lodging','private_lodging','historic_site','monument'):return 12
    if b in('fashion_and_apparel_store','hardware_home_and_garden_store','flowers_and_gifts_store','electronics_store','sporting_goods_store','specialty_store','animal_and_pet_store','books_music_and_video_store','vehicle_parts_store','personal_care_and_beauty_store','second_hand_store','vehicle_dealer','auto_dealer','toys_and_games_store','arts_crafts_and_hobby_store','office_supply_store','automotive_service','vehicle_service','bank_or_credit_union','telecommunications_service','personal_or_beauty_service','animal_or_pet_service','laundry_service','printing_service','post_office','travel_service'):return 0
    return None
BAD=re.compile(r'https?:|www\.|\.pl\b|\.com\b|[\U0001F300-\U0001FAFF]|bankomat|wpłatomat|atm\b|paczkomat|skrzynka|parcel|orlen paczka|salon gier|liberty poland|automatach|mccaf|wild bean|\||primary school|high school|kindergarten no|sp\. ?z ?o|spółka|s\.a\.',re.I)
O=[];G=C.defaultdict(list)
for q in OV['p']:
    if not q[1]:continue
    x,z=P(q[6],q[5]);src={s[0] for s in q[9]};o=dict(n=q[1].strip(),b=q[11] or '',c=cat(q),cf=q[4],x=x,z=z,a=(q[7] or '').strip(),t=q[8] or '',atp=any('AllThePlaces' in s for s in src),shut=q[10] in('permanently_closed','closed'),bc=q[2],src=src)
    O.append(o);G[x//200,z//200].append(o)
def around(x,z,R):
    k=int(R//200)+1
    for i in range(-k,k+1):
        for j in range(-k,k+1):
            for o in G.get((x//200+i,z//200+j),()):
                d=math.hypot(o['x']-x,o['z']-z)
                if d<=R:yield d,o
# --- OSM: коли місце востаннє правили
M={}
for e in L('data/poi.json')['elements']+L('data/big.json')['elements']:
    t=e['tags'];n=t.get('name','').strip()
    if not n:continue
    if 'center' in e:c=e['center']
    elif 'lat' in e:c=e
    elif 'bounds' in e:b=e['bounds'];c=dict(lat=(b['minlat']+b['maxlat'])/2,lon=(b['minlon']+b['maxlon'])/2)
    else:continue
    y=int((e.get('timestamp') or str(NOW))[:4])
    for k in('check_date','survey:date','check_date:opening_hours','opening_date','start_date'):
        m=re.match(r'20\d\d',t.get(k,''));y=max(y,int(m.group())) if m and int(m.group())<=NOW else y
    # скільки днів тому місце востаннє правили або перевіряли
    ds=[(e.get('timestamp') or '')[:10]]+[t.get(k,'')[:10] for k in('check_date','survey:date','check_date:opening_hours')];ag=9999
    for q in ds:
        try:ag=min(ag,max(0,(datetime.date.today()-datetime.date.fromisoformat(q)).days))
        except ValueError:pass
    M.setdefault(n,[]).append((*P(c['lat'],c['lon']),y,t,ag if e.get('timestamp') else 0))
def meta(n,x,z,R=60):
    b=None
    for r in M.get(n,()):
        d=math.hypot(r[0]-x,r[1]-z)
        if d<=R and(b is None or d<b[0]):b=(d,r)
    return b and b[1]
# мережі, у яких є власний повний перелік точок (AllThePlaces): довіряємо, якщо він покриває більшість того, що знає OSM
POI=L('site/poi.json');BIG=L('site/big.json');br=lambda t,n:t.get('brand') or n
atp=C.defaultdict(list)
for o in O:
    if o['atp'] and not o['shut']:atp[nrm(o['b'] or o['n'])].append(o)
hit=C.Counter();tot=C.Counter()
for r in POI:
    m=meta(r[0],r[2],r[3])
    if m:
        k=nrm(br(m[3],r[0]))
        if k in atp:tot[k]+=1;hit[k]+=any(math.hypot(o['x']-r[2],o['z']-r[3])<200 for o in atp[k])
TRUST={k for k in tot if tot[k]>=6 and hit[k]/tot[k]>=.72 and len(atp[k])>=6}
print('повні переліки мереж:',{k:(hit[k],tot[k],len(atp[k])) for k in sorted(TRUST)})
# марки, яких у Польщі більше немає
DEAD={'tesco','real','praktiker','piotr i pawel','simply market','alma','statoil','lotos','lotos optima','fresh market','freshmarket','mila','polo','bomi','albert','marcpol','jysk nordic','getin bank','idea bank','eurobank','euro bank','bz wbk','bgz','bph','raiffeisen polbank','nordea','saturn','avans','mix electronics'}
REN={'santander':'Erste Bank','santander bank polska':'Erste Bank'}
SHOP={0,1,2,3,4,5,13};st=C.Counter();log=[]
def verdict(n,c,x,z,m,R=170):
    t=m[3] if m else {};y=m[2] if m else NOW;k=nrm(br(t,n));com=bool(t.get('shop')) or t.get('amenity') in('restaurant','cafe','fast_food','bar','pub','fuel','pharmacy','bank','post_office','car_wash') or (c in SHOP and c)
    near=[(sim(n,o['n']) if not o['b'] else max(sim(n,o['n']),sim(n,o['b'])),d,o) for d,o in around(x,z,R)];g=[q for q in near if q[0]>=.74]
    if g and max(g,key=lambda q:(q[0],-q[1]))[2]['shut'] and not any(not q[2]['shut'] and q[2]['cf']>.6 for q in g) and y<NOW:return 'shut',y
    if not com:return 'ok',y
    if k in DEAD or nrm(n) in DEAD:return 'dead',y
    if k in REN or nrm(n) in REN:return 'ren',y
    if k in TRUST:
        if any(math.hypot(o['x']-x,o['z']-z)<220 for o in atp[k]):return 'ok',NOW
        return ('gone' if y<NOW-1 else 'ok'),y
    # сама карта: їжі віримо рік, решті півтора; старіше мусить підтвердити друге джерело
    if (m[4] if m else 0)<=(365 if c==4 else 550):return 'ok',y
    if any(not q[2]['shut'] and q[2]['cf']>=(.65 if c==4 else .55) for q in g):return 'ok',NOW
    return 'old',y
out=[];used=set()
for r in POI:
    m=meta(r[0],r[2],r[3]);v,y=verdict(r[0],r[1],r[2],r[3],m);st[v]+=1
    if v in('shut','dead','gone'):log.append((v,y,*r[:5]));continue
    if v=='ren':r=['Erste Bank',*r[1:]]
    out.append(r[:6]+([y] if v=='old' else []))
# --- нові місця
AD={}
sk=lambda s:re.sub(r'^(ul|al|aleja|ulica|os|osiedle|pl|plac|gen|generala|ks|ksiedza|dr|doktora|sw|swietego) ','',nrm(s))
for r in L('site/addr.json'):
    for i in range(2,len(r)-2,3):AD.setdefault((sk(r[0]).split()[-1] if r[0] else '',str(r[i]).lower()),[]).append((r[i+1],r[i+2],r[0],r[1]))
def fix(o):
    m=re.match(r'^(.*?)[ ,]+(\d+[a-z]?)(?:[/\\ ].*)?$',o['a'],re.I)
    if not m:return None
    w=sk(m.group(1)).split();b=None
    if not w:return None
    for q in AD.get((w[-1],m.group(2).lower()),()):
        d=math.hypot(q[0]-o['x'],q[1]-o['z'])
        if d<900 and(b is None or d<b[0]):b=(d,q,m.group(2))
    return b
H=C.defaultdict(list)
tc=C.Counter()
for r in L('site/addr.json'):tc[r[1]]+=(len(r)-2)//3
TW={nrm(k):k for k,v in reversed(tc.most_common()) if k and v>=15};AG=C.defaultdict(list)
for (w,k),l in AD.items():
    for p in l:
        for i in(-1,0,1):
            for j in(-1,0,1):AG[p[0]//60+i,p[1]//60+j].append((k,p))
def put(r):H[r[2]//200,r[3]//200].append(r)
for r in out:put(r)
def have(n,b,x,z,c,R):
    for i in(-1,0,1):
        for j in(-1,0,1):
            for r in H.get((x//200+i,z//200+j),()):
                d=math.hypot(r[2]-x,r[3]-z)
                if d<=R and max(sim(n,r[0]),sim(b,r[0]) if b else 0)>=.66 and not(d>70 and c in(1,2) and r[1]!=c):return r
add=C.Counter();new=[]
CH=[(re.compile('^'+k,re.I),v) for k,v in(('żabka','Żabka'),('biedronka','Biedronka'),('lidl','Lidl'),('kaufland','Kaufland'),('aldi','Aldi'),('dino','Dino'),('orlen','Orlen'),('rossmann','Rossmann'),('pepco','Pepco'),('netto','Netto'),('stokrotka','Stokrotka'))]
for o in sorted(O,key=lambda o:(-o['atp'],-o['cf'])):
    if o['shut'] or o['c'] is None or (o['atp'] and o['bc'] in(None,'bank_or_credit_union','post_office','atm') and nrm(o['b']) in('millennium bank','poczta polska','bank pocztowy','planet cash','euronet')) or BAD.search(o['n']) or BAD.search(o['b']) or len(o['n'])>70 or len(nrm(o['n']))<2:continue
    k=nrm(o['b'] or o['n'])
    if k in DEAD or k in REN or nrm(o['n']) in DEAD:continue
    if not o['atp'] and k in TRUST:continue
    lim=.9 if o['c'] else .95
    if not o['atp'] and o['cf']<lim:continue
    f=fix(o);x,z,a,t=o['x'],o['z'],o['a'],o['t']
    if f:x,z=f[1][0],f[1][1];a=f[1][2]+' '+f[2];t=f[1][3] or t
    elif not o['atp'] and(o['cf']<.97 or o['c']==0):continue
    if not(-16100<x<16100 and -7850<z<7850):continue
    if t and nrm(t) not in TW:continue
    t=TW.get(nrm(t),t);a=re.split(r', ?\d\d-\d{3}|, ?(?:Poland|Polska)',a)[0];a=re.sub(r'^(\d+[A-Za-z]?) (.*\D)$',r'\2 \1',re.sub(r'^(\d+[A-Za-z]?) (.*) \1$',r'\2 \1',a))
    if not a:
        q=min(((math.hypot(p[0]-x,p[1]-z),p,k) for k,p in AG.get((x//60,z//60),())),default=None,key=lambda q:q[0])
        if q and q[0]<35:a=q[1][2]+' '+q[2].upper();t=t or q[1][3]
    n=o['n']
    if o['c']==3 and re.match('lewiatan|carrefour|auchan|groszek|tk maxx|altus',nrm(n)):o['c']=2 if not nrm(n).startswith(('tk','altus')) else 0
    if o['c']==9 and any(r[1]==9 and math.hypot(r[2]-x,r[3]-z)<90 for i in(-1,0,1) for j in(-1,0,1) for r in H.get((x//200+i,z//200+j),())):continue
    if o['c']==6 and not re.search('szpital|przychod|centrum med|poradni|stomatolog|dent|klinik|clinic|laborator|diagnosty|medyczn',nrm(n)):o['c']=0
    if o['c']==6 and re.search('psycho|pilates|osteopat|fizjo|rehab|masaz|kosmet|estety|figura',nrm(n)):o['c']=0
    if o['atp'] and o['b'] and o['c'] in(1,2,4,5):n=o['b']
    for q,w in CH:
        if q.match(n):n=w
    if nrm(n)=='erste':n='Erste Bank'
    if n.isupper() and len(n)>5:n=n.title()
    a=re.sub(r'^ul\. ?','',a)[:60]
    if have(n,o['b'],x,z,o['c'],170 if o['c'] in(1,2,5) else 120):continue
    r=[n,o['c'],x,z,a,t.title() if t.isupper() else t];put(r);new.append(r);add[o['c']]+=1
# на місці давно не перевіреного кафе чи магазину вже стоїть інше, підтверджене: старе прибираємо
FN=C.defaultdict(list)
for r in out+new:
    if len(r)<7 or not r[6]:FN[r[2]//40,r[3]//40].append(r)
rep=[r for r in out if len(r)>6 and r[6] and r[1] in(2,4,5) and any(q[1]==r[1] and sim(q[0],r[0])<.6 and math.hypot(q[2]-r[2],q[3]-r[3])<18 for i in(-1,0,1) for j in(-1,0,1) for q in FN.get((r[2]//40+i,r[3]//40+j),()))]
rs={id(r) for r in rep};out=[r for r in out if id(r) not in rs];print('на цьому місці вже інше:',len(rep),[r[0] for r in rep[:8]])
out+=new;out.sort(key=lambda r:(r[0],r[2]))
open('site/poi.json','w').write('[\n'+',\n'.join(J(q) for q in out)+'\n]\n')
print('місця OSM:',dict(st),'додано',sum(add.values()),dict(add),'разом',len(out),os.path.getsize('site/poi.json')//1024,'KB');log.sort();print('прибрано, приклади:',log[:6],log[-12:])
# --- великі контури: назва лише якщо місце справді є
bs=C.Counter();B2=[]
for r in BIG:
    if r[1] and r[0] in(1,2,3,4,5,13,17):
        x,z=r[4]//10,r[5]//10;m=meta(r[1],x,z,140);v,y=verdict(r[1],r[0] if r[0]!=17 else 0,x,z,m,max(170,math.sqrt(r[3])))
        if r[0]==17 and not(m and(m[3].get('shop') or m[3].get('amenity')) ) and v not in('dead','shut'):v='ok'
        bs[v]+=1
        if v in('shut','dead','gone','old'):
            # чи є там зараз інший великий магазин
            c=[(o['cf'],o) for d,o in around(x,z,max(45,math.sqrt(r[3])*.5)) if r[0] in(1,2,3) and o['c'] in(1,2,3) and not o['shut'] and(o['cf']>=.9 or o['atp']) and not BAD.search(o['n']) and nrm(o['b'] or o['n']) not in DEAD]
            if c and v!='old':
                o=max(c,key=lambda q:q[0])[1];n=o['b'] or o['n']
                if sim(n,r[1])>=.6:B2.append(r);continue
                bs['замінено']+=1;print('  ',r[1],'->',n);r=[r[0],n,'',*r[3:]]
            elif r[0]==3 and len(r)>13:r=[3,'','',*r[3:]]
            else:
                if v!='old':continue
                if len(r)<14:continue
                r=[17,'','',*r[3:]];continue
        elif v=='ren':r=[r[0],'Erste Bank',r[2],*r[3:]]
    B2.append(r)
open('site/big.json','w').write('[\n'+',\n'.join(J(q) for q in B2)+'\n]\n');print('контури:',dict(bs),len(BIG),'->',len(B2))
json.dump({'overture':OV['release']},open('site/fresh.json','w'))
if len(sys.argv)>1:
    import random;random.seed(4)
    for c in(1,2,3,4,5,6,9,10,11,12,13,0):
        l=[r for r in new if r[1]==c];print(c,len(l),' | '.join(f'{r[0]} ({r[4]}, {r[5]})' for r in random.sample(l,min(16,len(l)))))
    print(C.Counter(r[0] for r in new).most_common(40));o=[r for r in out if len(r)>6];print('старі',C.Counter(r[6] for r in o),[(r[0],r[4],r[6]) for r in random.sample(o,25)])
