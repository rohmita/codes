"""Mengubah data Overture/OSM + DEM menjadi peta gim ringkas (map.js)."""
import json,math,base64,heapq,random,numpy as np
from collections import defaultdict
from shapely.geometry import shape,Polygon,LineString,Point,box,MultiPolygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely import affinity
random.seed(7)
LON0,LAT0=107.611,-6.907;KX=111320*math.cos(math.radians(LAT0));KZ=110574
B=box(-1620,-2850,1620,2720)
P=lambda p:((p[0]-LON0)*KX,-(p[1]-LAT0)*KZ)
L=lambda n:json.load(open(f'data/{n}.json'))
nm=lambda x:((x.get('names') or {}).get('primary') or '')
def conv(g):
    t=g['type'];c=g['coordinates']
    if t=='LineString':return [LineString([P(p) for p in c])]
    if t=='Polygon':return [Polygon([P(p) for p in c[0]])]
    if t=='MultiPolygon':return [Polygon([P(p) for p in q[0]]) for q in c]
    return []
CL=['trunk','primary','secondary','tertiary','residential','living_street','service','footway']
W1=[10,9.5,8.5,7,5,3.2,4,2.2];W2=[13,12,10,8,5.6,3.4,4.4,2.2]
raw=[];rails=[]
for s in L('segment'):
    g=conv(s['geometry'])
    if not g:continue
    if s['subtype']=='rail':
        if s['class']=='standard_gauge':
            c=g[0].intersection(B)
            for q in getattr(c,'geoms',[c]):
                if q.length>20:rails.append([[round(v*10) for v in p] for p in q.simplify(.3).coords])
        continue
    c=s['class']; c={'unclassified':'residential','unknown':'living_street','motorway':'trunk','pedestrian':'footway','path':'footway'}.get(c,c)
    if c not in CL:continue
    if s.get('subclass') in('parking_aisle','driveway') :continue
    ow=0
    for a in s['access_restrictions'] or []:
        w=a.get('when') or {}
        if a['access_type']=='denied' and not w.get('mode') and not w.get('using') and not w.get('during') and w.get('heading') in('backward','forward'): ow=1 if w['heading']=='backward' else -1
    lv=0
    for r in s['level_rules'] or []:
        b=r.get('between') or [0,1]
        if (r['value'] or 0)>=1 and b[1]-b[0]>.5:lv=1
    pts=list(g[0].coords)
    if ow==-1:pts=pts[::-1];ow=1
    raw.append(dict(p=pts,c=CL.index(c),ow=ow,lv=lv,n=nm(s)))
# pecah pada titik bersama
cnt=defaultdict(int)
key=lambda p:(round(p[0]*5),round(p[1]*5))
for r in raw:
    for i,p in enumerate(r['p']):cnt[key(p)]+=2 if i in(0,len(r['p'])-1) else 1
E=[];node={};NP=[]
def nid(p):
    k=key(p)
    if k not in node:node[k]=len(NP);NP.append(p)
    return node[k]
for r in raw:
    cur=[r['p'][0]]
    for i,p in enumerate(r['p'][1:],1):
        cur.append(p)
        if i==len(r['p'])-1 or cnt[key(p)]>1:
            l=LineString(cur)
            if l.length>.3 and B.intersects(l):E.append(dict(p=cur,c=r['c'],ow=r['ow'],lv=r['lv'],n=r['n'],a=nid(cur[0]),b=nid(cur[-1]),L=l.length))
            cur=[p]
# gabung simpul derajat 2
deg=defaultdict(list)
for i,e in enumerate(E):deg[e['a']].append(i);deg[e['b']].append(i)
dead=set()
for n in list(deg):
    es=[i for i in deg[n] if i not in dead]
    if len(es)!=2 or es[0]==es[1]:continue
    i,j=es;x,y=E[i],E[j]
    if any(x[k]!=y[k] for k in('c','ow','lv','n')):continue
    if x['a']==n and y['b']==n:x,y,i,j=y,x,j,i
    if not(x['b']==n and y['a']==n):
        if x['ow']:continue
        if x['b']!=n:x['p']=x['p'][::-1];x['a'],x['b']=x['b'],x['a']
        if y['a']!=n:y['p']=y['p'][::-1];y['a'],y['b']=y['b'],y['a']
    if x['a']==y['b']:continue
    x['p']=x['p']+y['p'][1:];x['b']=y['b'];x['L']+=y['L'];dead.add(j)
    deg[y['b']]=[i if q==j else q for q in deg[y['b']]]
E=[e for i,e in enumerate(E) if i not in dead]
print('edges',len(E),'nodes',len(NP))
# lebar; sempitkan jalur kembar
for e in E:e['g']=LineString(e['p']);e['w']=(W1 if e['ow'] else W2)[e['c']]
big=[e for e in E if e['c']<4];T=STRtree([e['g'] for e in big])
for e in big:
    if not e['ow'] or e['L']<12:continue
    m=e['g'].interpolate(.5,True);q=e['g'].interpolate(min(e['L'],e['L']/2+2));d=(q.x-m.x,q.y-m.y);best=99
    for k in T.query(m.buffer(26)):
        f=big[k]
        if f is e or not f['ow'] or f['lv']!=e['lv'] or f['c']>3:continue
        s=f['g'].project(m);a=f['g'].interpolate(max(0,s-1));b=f['g'].interpolate(s+1);v=(b.x-a.x,b.y-a.y)
        if (v[0]*d[0]+v[1]*d[1])/(math.hypot(*v)*math.hypot(*d)+1e-9)<-.85:best=min(best,f['g'].distance(m))
    e['w']=max(5.6,min(e['w'],best-.9))
# DEM
z=np.load('dem.npz');h1,h2=z['h1'],z['h2'];GX,GZ,ST=-2200,-3600,40
def H(h,x,y):
    u=(x-GX)/ST;v=(y-GZ)/ST;i=int(u);j=int(v);u-=i;v-=j
    return (h[j,i]*(1-u)+h[j,i+1]*u)*(1-v)+(h[j+1,i]*(1-u)+h[j+1,i+1]*u)*v
# ketinggian layang
for e in E:
    if e['lv'] and (e['c']>1 or not('Layang' in e['n'] or e['c']==0) ):e['lv']=0
adj=defaultdict(list)
for i,e in enumerate(E):
    if e['lv']:adj[e['a']].append((e['b'],e['L']));adj[e['b']].append((e['a'],e['L']))
ground={n for e in E if not e['lv'] and e['c']<7 for n in(e['a'],e['b'])}
D={n:0 for n in adj if n in ground};pq=[(0,n) for n in D]
while pq:
    d,n=heapq.heappop(pq)
    if d>D[n]:continue
    for m,l in adj[n]:
        if d+l<D.get(m,1e9):D[m]=d+l;heapq.heappush(pq,(d+l,m))
lay=[e for e in E if e['lv']];print('layang',len(lay),round(sum(e['L'] for e in lay)),'ramps',len([n for n in D if D[n]==0]),[tuple(map(round,NP[n])) for n in D if D[n]==0])
for e in lay:
    n=max(2,int(e['L']/6)+1);P2=[e['g'].interpolate(i/(n-1),True) for i in range(n)];hs=[]
    for i,p in enumerate(P2):
        s=e['L']*i/(n-1);d=min(D.get(e['a'],999)+s,D.get(e['b'],999)+e['L']-s);t=min(1,d/170);t=t*t*(3-2*t)
        a,b=H(h1,p.x,p.y),H(h2,p.x,p.y);hs.append((a*(1-t)+max(b,a-2)*t)+10*t)
    e['p']=[(p.x,p.y) for p in P2];e['h']=hs
# bangunan
roadb=[e['g'].buffer(e['w']/2+(1.7 if e['c']<4 else .5),cap_style=2) for e in E if not e['lv'] and e['c']<7]
RT=STRtree(roadb);drv=[e for e in E if not e['lv'] and e['c']<6];DT=STRtree([e['g'] for e in drv])
ex=[box(770,-645,950,-420),box(-625,1545,-440,1700),box(-512,1565,-360,1712),box(770,-1600,890,-1430),box(-222,1500,-155,1590),box(-195,1518,-122,1600),box(-70,850,-4,882)]
sav=None;cik=[l for x in L('water') if nm(x)=='Ci Kapundung' for l in conv(x['geometry']) if l.geom_type=='LineString']
cikb=unary_union([l.buffer(6.5) for l in cik]);railb=unary_union([LineString([(a/10,b/10) for a,b in r]).buffer(3) for r in rails])
rec=[];pol=[];nb=0;nam=[]
ART=['Savoy','Preanger','DENIS','Majestic','Museum Konf','Kantor Pos','Bank Mandiri','Stasiun','Balai Kota','Gedung Pakuan','Museum Geologi','Bank Indonesia','Swarha']
occ=[]
for x in L('building'):
    for g in conv(x['geometry']):
        if not g.is_valid:g=g.buffer(0)
        if g.is_empty or not B.contains(g.centroid) or g.area<12:continue
        if any(q.intersects(g) for q in ex):continue
        a0=g.area;n=nm(x)
        cut=[roadb[k] for k in RT.query(g) if roadb[k].intersects(g)]
        if cut:g=g.difference(unary_union(cut))
        g=g.difference(cikb) if g.intersects(cikb) else g
        if g.intersects(railb):continue
        if isinstance(g,MultiPolygon):g=max(g.geoms,key=lambda q:q.area)
        if g.is_empty or g.geom_type!='Polygon' or g.area<14 or g.area<a0*.3:continue
        g=Polygon(g.exterior).simplify(.35)
        if g.geom_type!='Polygon' or len(g.exterior.coords)<4:continue
        c=g.centroid;k=DT.nearest(c);f=drv[k];dist=f['g'].distance(g)
        cen=c.y>900 and abs(c.x)<700
        lvl=x['num_floors'];r=random.random();A=g.area
        old=(-300<c.x<150 and 1100<c.y<1650) or any(q in n for q in ART)
        if f['c']<4 and dist<14:
            st=1 if A<700 else 2;fl=lvl or (random.choice([2,2,3,3,4]) if A<700 else random.choice([3,4,5,6,8]) if A<2500 else random.choice([3,4,5]))
            if c.y<900 and A<500 and r<.45 and f['c']>0:st=5;fl=lvl or random.choice([1,1,2])
        elif A>1200:st=2;fl=lvl or random.choice([2,3,4])
        elif A>420:st=2 if r<.35 else 5;fl=lvl or random.choice([1,2,2,3])
        else:
            st=0;fl=lvl or (1 if r<.5 else 2)
            if c.y<600 and A>150 and f['c']<5:st=5
        if old:st=3;fl=lvl or random.choice([2,2,3])
        if n in('Bandung Indah Plaza','Cihampelas Walk') or A>6000 and not old:st=4;fl=max(fl,4)
        ht=x['height'] or fl*(3.1 if st in(0,5) else 3.7)+(.6 if st else 0)
        if 'Savoy' in n:ht=17
        R=g.minimum_rotated_rectangle;nb+=1
        if R.geom_type=='Polygon' and A/R.area>.74 and A<900 and not(old and A>500):
            q=list(R.exterior.coords)[:4];cx,cy=R.centroid.x,R.centroid.y
            s=f['g'].project(c);pp=f['g'].interpolate(s);best=None
            for i in range(4):
                p,t=q[i],q[(i+1)%4];mx,my=(p[0]+t[0])/2,(p[1]+t[1])/2
                nx,ny=mx-cx,my-cy;l=math.hypot(nx,ny) or 1;sc=(nx*(pp.x-cx)+ny*(pp.y-cy))/l
                if best is None or sc>best[0]:best=(sc,math.atan2(nx,ny),math.hypot(p[0]-t[0],p[1]-t[1]),2*l)
            sh=.985*math.sqrt(A/R.area)
            rec+=[round(cx*10),round(cy*10),round(best[2]*sh*10),round(best[3]*sh*10),round(best[1]*5000),round(ht*10),st*10+(1 if dist<12 and f['c']<5 else 0)]
        else:
            q=[(round(a*10),round(b*10)) for a,b in list(g.exterior.coords)[:-1]]
            if Polygon(q).exterior.is_ccw:q=q[::-1]
            if len(q)>60:q=q[::2]
            pol+=[len(q),round(ht*10),st*10+(1 if dist<12 and f['c']<5 else 0)];pol+=[v for p in q for v in p]
        if n and A>250:nam.append([n,round(c.x),round(c.y)])
print('bangunan',nb,len(rec)//7)
# simpang APILL
arms=defaultdict(list)
for i,e in enumerate(E):
    if e['c']<4 and not e['lv']:arms[e['a']].append(i);arms[e['b']].append(i)
cand=[n for n in arms if len({E[i]['n'] or i for i in arms[n]})>=2 and len(arms[n])>=3 and sum(E[i]['c']<3 for i in arms[n])>=2];sig=[];used=set()
for n in cand:
    if n in used:continue
    c=[m for m in cand if m not in used and math.dist(NP[n],NP[m])<38];used|=set(c);sig.append(c)
print('simpang',len(sig))
# area
parks=[]
for x in L('land_use'):
    if x['subtype'] in('park','cemetery','golf','recreation') or x['class'] in('grass','pitch','track','forest','garden','flowerbed'):
        for g in conv(x['geometry']):
            if g.geom_type=='Polygon' and g.area>120 and B.intersects(g) and g.area<4e5:
                k=2 if x['class']=='track' else 1 if x['class']=='pitch' else 0
                parks.append([k,nm(x)]+[round(v) for p in g.simplify(1).exterior.coords[:-1] for v in p])
for x in L('land'):
    if nm(x).startswith('Kebun'):
        for g in conv(x['geometry']):parks.append([0,nm(x)]+[round(v) for p in g.simplify(1).exterior.coords[:-1] for v in p])
riv=[]
for l in cik:
    c=l.intersection(B)
    for q in getattr(c,'geoms',[c]):
        if q.length>5:riv.append([[round(v*10) for v in p] for p in q.simplify(.4).coords])
# trayek
g=defaultdict(list)
for i,e in enumerate(E):
    if e['c']>4 or e['lv']:continue
    w=e['L']*(1,1,1.1,1.4,4)[e['c']]
    g[e['a']].append((e['b'],w,i+1))
    if not e['ow']:g[e['b']].append((e['a'],w,-i-1))
use=set(g)
def near(p,c=3):return min((n for e in E if e['c']<=c and not e['lv'] for n in(e['a'],e['b'])),key=lambda n:math.dist(NP[n],p))
def path(s,t):
    D={s:0};pr={};q=[(0,s)]
    while q:
        d,n=heapq.heappop(q)
        if n==t:break
        if d>D[n]:continue
        for m,w,i in g[n]:
            if d+w<D.get(m,1e9):D[m]=d+w;pr[m]=(n,i);heapq.heappush(q,(d+w,m))
    o=[]
    while t!=s:
        if t not in pr:return None
        t,i=pr[t];o.append(i)
    return o[::-1]
def route(w):
    ns=[near(p) for p in w];o=[]
    for a,b in zip(ns,ns[1:]):
        q=path(a,b)
        if q is None:print('GAGAL',NP[a],NP[b]);continue
        o+=q
    l=[E[abs(i)-1]['n'] for i in o]
    print('trayek',round(sum(E[abs(i)-1]['L'] for i in o)),[k for j,k in enumerate(l) if j==0 or l[j-1]!=k][:50]);return o
KK=(-470,2240);SD=(385,-2480);BIP=(-60,170);LD=(-720,-2600)
trk=[dict(n='Kalapa - Dago',e=route([KK,(-60,250),SD,KK])),
 dict(n='Kalapa - Ledeng',e=route([KK,LD,KK])),
 dict(n='St. Hall - Gasibu',e=route([(-900,950),(850,-560),(-900,950)]))]
names=[''];ni={'':0};EO=[]
for e in E:
    if e['n'] not in ni:ni[e['n']]=len(names);names.append(e['n'])
    p=e['p'];fl=[e['a'],e['b'],e['c'],e['ow'],e['lv'],ni[e['n']],round(e['w']*10)];px=py=0;o=[]
    for a in p:
        x,y=round(a[0]*10),round(a[1]*10);o+=[x-px,y-py];px,py=x,y
    EO.append([fl,o]+([[round(v*10) for v in e['h']]] if e['lv'] else []))
b64=lambda a:base64.b64encode(np.array(a,'<i2').tobytes()).decode()
sky=np.load('sky.npy')
out=dict(names=names,nodes=[round(v*10) for p in NP for v in p],edges=EO,sig=sig,rails=rails,river=riv,parks=parks,routes=trk,named=nam,
 rec=b64(rec),pol=b64(pol),dem=dict(x=GX,z=GZ,s=ST,w=111,h=181,d=b64(np.round(h1*20))),sky=b64(np.round(sky*20000)))
open('/home/user/codes/halo-bandung/src/map.js','w').write('// Dibuat oleh tools/prep.py. Data: © kontributor OpenStreetMap & Overture Maps (ODbL)\nexport default '+json.dumps(out,separators=(',',':'),ensure_ascii=False)+'\n')
