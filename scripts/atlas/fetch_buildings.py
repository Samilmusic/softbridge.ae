import json, io, sys
sys.path.insert(0,'scripts/atlas')
from scan import RF, B, BOX
import pyarrow.parquet as pq, pyarrow as pa, pyarrow.compute as pc
hits=json.load(open('ovt/hits.json')); tabs=[]
for k,gs in hits.items():
    pf=pq.ParquetFile(io.BufferedReader(RF(B+k), buffer_size=8<<20))
    for g in gs:
        t=pf.read_row_group(g, columns=['height','num_floors','names','geometry','bbox','class'])
        bb=t['bbox'].combine_chunks()
        m=pc.and_(pc.and_(pc.greater(pc.struct_field(bb,'xmin'),BOX[0]),pc.less(pc.struct_field(bb,'xmax'),BOX[2])),pc.and_(pc.greater(pc.struct_field(bb,'ymin'),BOX[1]),pc.less(pc.struct_field(bb,'ymax'),BOX[3])))
        t=t.filter(m); print(k[-50:-40],g,t.num_rows,flush=True); tabs.append(t)
t=pa.concat_tables(tabs); pq.write_table(t,'ovt/uae_buildings.parquet'); print('total',t.num_rows)
h=t['height'].combine_chunks(); f=t['num_floors'].combine_chunks()
print('with height',pc.sum(pc.is_valid(h)).as_py(),'>=35m',pc.sum(pc.greater_equal(h.fill_null(0),35)).as_py(),'floors>=10',pc.sum(pc.greater_equal(f.fill_null(0),10)).as_py())
