import json, pyarrow.parquet as pq, shapely
from shapely import wkb
from shapely.ops import unary_union
from shapely.geometry import Polygon, box
B=box(51.4,22.5,56.6,26.3)
def load(k,ok,mina=0):
    return [g for g in (shapely.make_valid(wkb.loads(r['geometry'])) for r in pq.read_table(f'ovt/uae_{k}.parquet').to_pylist() if ok(r)) if g.area>mina and g.geom_type in('Polygon','MultiPolygon') and g.intersects(B)]
land=unary_union([shapely.intersection(g,B) for g in load('land',lambda r:r['subtype']=='land')])
water=unary_union(load('water',lambda r:r['subtype'] in('water','lake','river','canal','ocean','lagoon') and r['class'] not in('stream','drain','ditch'),4e-6))
land=shapely.make_valid(land.difference(water))
em=json.load(open('src/data/uae-geo.json'))['emirates']
P={e['name']:unary_union([shapely.make_valid(Polygon(r)) for r in e['rings']]) for e in em}
allp=unary_union(list(P.values()))
gulf=box(51.4,22.5,56.02,25.93).difference(box(55.5,22.5,56.1,25.2)).difference(box(51.4,22.5,51.62,26))
extra=land.difference(allp).intersection(gulf).intersection(allp.buffer(.2))
extra=unary_union([g for g in shapely.get_parts(extra) if g.geom_type=='Polygon' and g.centroid.y>24.0+max(0,(g.centroid.x-51.6))*0])
used=None; out={}
parts={n:[] for n in P}
for g in shapely.get_parts(extra):
    if g.geom_type!='Polygon' or g.area<1e-6: continue
    n=min(P,key=lambda k:P[k].distance(g.representative_point())); parts[n].append(g)
for n in P:
    g=unary_union([P[n].intersection(land)]+parts[n]).buffer(0.0004).buffer(-0.0004).simplify(0.0009)
    rings=[]
    for p in shapely.get_parts(g):
        if p.geom_type!='Polygon' or p.area<4e-6: continue
        rings.append([[round(x,4),round(y,4)] for x,y in p.exterior.coords[:-1]])
        rings+=[[[round(x,4),round(y,4)] for x,y in i.coords[:-1]] for i in p.interiors if Polygon(i).area>6e-6]
    out[n]=rings
f='public/data/atlas/coast.json'; json.dump(out,open(f,'w'),separators=(',',':')); import os; print(os.path.getsize(f),{k:(len(v),sum(map(len,v))) for k,v in out.items()})
