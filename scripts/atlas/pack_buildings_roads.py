import re, math, struct, numpy as np, pyarrow.parquet as pq, shapely, json
from shapely import wkb
LON0,LAT0=54.0,24.4; KX=111.32*math.cos(math.radians(LAT0)); KZ=110.57
geo=open('src/data/geo.ts').read()
pts=np.array([(float(a),float(b)) for a,b in re.findall(r"\[(5[1-6]\.\d+),\s*(2[2-6]\.\d+)\]",geo)])
print('anchor points',len(pts))
t=pq.read_table('ovt/uae_buildings.parquet').to_pylist()
tall=[];low=[]
for r in t:
    h=r['height']; f=r['num_floors']
    H=h if h else (f*3.6 if f else None)
    g=wkb.loads(r['geometry'])
    if g.geom_type=='MultiPolygon': g=max(g.geoms,key=lambda p:p.area)
    if g.geom_type!='Polygon': continue
    c=np.asarray(g.exterior.coords); x=(c[:,0]-LON0)*KX*1000; z=-(c[:,1]-LAT0)*KZ*1000
    poly=shapely.Polygon(np.c_[x,z]).simplify(2.5)
    if poly.is_empty or poly.geom_type!='Polygon' or poly.area<60: continue
    rec=(poly, H, (r.get('names') or {}).get('primary') if r.get('names') else None)
    if H and H>=35: tall.append(rec)
    else:
        cx,cy=c[:,0].mean(),c[:,1].mean()
        d=np.hypot((pts[:,0]-cx)*KX,(pts[:,1]-cy)*KZ).min()
        if d<2.0 and poly.area>=350: low.append((poly,H or 9.0,None))
low.sort(key=lambda r:-r[0].area); low=low[:26000]
print('tall',len(tall),'low',len(low))
print('tallest',sorted([(round(r[1]),r[2]) for r in tall],key=lambda a:-a[0])[:14])
def pack(recs,path):
    out=bytearray()
    for poly,H,_ in recs:
        c=np.asarray(shapely.geometry.polygon.orient(poly,1.0).exterior.coords)[:-1]
        if len(c)>48: c=c[::math.ceil(len(c)/48)]
        ox,oz=c[:,0].mean(),c[:,1].mean(); d=np.clip(np.round((c-[ox,oz])*2),-32767,32767).astype(np.int16)
        out+=struct.pack('<iiHB',int(round(ox)),int(round(oz)),int(min(65535,round(H*10))),len(d))+d.tobytes()
    open(path,'wb').write(out); print(path,len(out))
D='public/data/atlas/'
import os; os.makedirs(D,exist_ok=True)
pack(tall,D+'towers.bin'); pack(low,D+'blocks.bin')
# roads
rt=pq.read_table('ovt/uae_roads.parquet').to_pylist(); out=bytearray(); n=0; km=0
CL={'motorway':0,'trunk':1,'primary':2}
for r in rt:
    g=wkb.loads(r['geometry'])
    if g.geom_type!='LineString': continue
    c=np.asarray(g.coords); x=(c[:,0]-LON0)*KX*1000; z=-(c[:,1]-LAT0)*KZ*1000
    ls=shapely.LineString(np.c_[x,z]).simplify(30 if r['class']!='primary' else 45)
    c=np.round(np.asarray(ls.coords)).astype(np.int64)
    if len(c)<2: continue
    d=np.diff(c,axis=0)
    if np.abs(d).max()>32000 or len(c)>255: continue
    out+=struct.pack('<BBii',CL[r['class']],len(c),int(c[0,0]),int(c[0,1]))+d.astype(np.int16).tobytes(); n+=1; km+=ls.length/1000
open(D+'roads.bin','wb').write(out); print('roads',n,round(km),'km',len(out))
