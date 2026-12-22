import re, json, io, sys, concurrent.futures as cf
sys.path.insert(0,'scripts/atlas')
import scan
from scan import RF, B
import pyarrow.parquet as pq, pyarrow as pa, pyarrow.compute as pc
kind=sys.argv[1]
scan.BOX=BOX=(51.0,22.3,56.9,26.5)
keys=re.findall(r"<Key>([^<]*)</Key>", open(f'ovt/list_{kind}.xml').read())
hits={}
with cf.ThreadPoolExecutor(12) as ex:
    for k,h,n in ex.map(scan.scan,keys):
        if h: hits[k]=h
print('files',len(hits),sum(len(v) for v in hits.values()),flush=True)
def rd(a):
    k,g=a
    pf=pq.ParquetFile(io.BufferedReader(RF(B+k), buffer_size=8<<20))
    t=pf.read_row_group(g, columns=['subtype','class','geometry','bbox'])
    bb=t['bbox'].combine_chunks()
    m=pc.and_(pc.and_(pc.greater(pc.struct_field(bb,'xmax'),BOX[0]),pc.less(pc.struct_field(bb,'xmin'),BOX[2])),pc.and_(pc.greater(pc.struct_field(bb,'ymax'),BOX[1]),pc.less(pc.struct_field(bb,'ymin'),BOX[3])))
    return t.filter(m)
with cf.ThreadPoolExecutor(8) as ex: tabs=list(ex.map(rd,[(k,g) for k,gs in hits.items() for g in gs]))
t=pa.concat_tables(tabs); pq.write_table(t,f'ovt/uae_{kind}.parquet'); print(kind,t.num_rows)
import collections; print(collections.Counter(zip(t['subtype'].to_pylist(),t['class'].to_pylist())).most_common(14))
