import re, sys, json, io, concurrent.futures as cf, requests, pyarrow.parquet as pq, pyarrow as pa
B="https://overturemaps-us-west-2.s3.amazonaws.com/"
keys=re.findall(r"<Key>([^<]*)</Key>", open('ovt/list.xml').read())
BOX=(54.2,24.15,56.45,25.9)
s=requests.Session()
class RF(io.RawIOBase):
    def __init__(self,url):
        self.url=url; self.pos=0; self.size=int(s.head(url,timeout=60).headers['Content-Length'])
    def seekable(self): return True
    def readable(self): return True
    def seek(self,o,w=0):
        self.pos = o if w==0 else self.pos+o if w==1 else self.size+o; return self.pos
    def tell(self): return self.pos
    def read(self,n=-1):
        if n<0: n=self.size-self.pos
        if n==0: return b''
        r=s.get(self.url,headers={'Range':f'bytes={self.pos}-{self.pos+n-1}'},timeout=300); r.raise_for_status()
        self.pos+=len(r.content); return r.content
    def readinto(self,b):
        d=self.read(len(b)); b[:len(d)]=d; return len(d)
def scan(k):
    f=RF(B+k); pf=pq.ParquetFile(io.BufferedReader(f, buffer_size=4<<20))
    md=pf.metadata; names=[md.schema.column(i).path for i in range(md.num_columns)]
    ix={n:names.index(n) for n in ('bbox.xmin','bbox.xmax','bbox.ymin','bbox.ymax')}
    hits=[]
    for g in range(md.num_row_groups):
        rg=md.row_group(g); st={n:rg.column(i).statistics for n,i in ix.items()}
        if st['bbox.xmin'] is None: hits.append(g); continue
        if st['bbox.xmax'].max<BOX[0] or st['bbox.xmin'].min>BOX[2] or st['bbox.ymax'].max<BOX[1] or st['bbox.ymin'].min>BOX[3]: continue
        hits.append(g)
    return k,hits,md.num_row_groups
if __name__=='__main__':
    out={}
    with cf.ThreadPoolExecutor(12) as ex:
        for i,(k,h,n) in enumerate(ex.map(scan,keys)):
            if h: out[k]=h; print(k[-60:],h,n,flush=True)
    json.dump(out,open('ovt/hits.json','w')); print('done',len(out))
