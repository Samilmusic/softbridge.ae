# Cloud-free composite: per-pixel median of raw reflectance over several dates, tile by tile.
import json,sys,os,time,numpy as np,rasterio
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_bounds
from rasterio.windows import from_bounds as wfb
from rasterio.warp import transform_bounds
from concurrent.futures import ThreadPoolExecutor
H='https://sentinel-cogs.s3.us-west-2.amazonaws.com/'; SC=json.load(open('sat/scenes.json'))
ENV=dict(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MAX_RETRY='4',GDAL_HTTP_RETRY_DELAY='1',GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES',GDAL_CACHEMAX=256)
BOX=dict(full=((51.0,56.9,22.3,26.5),4096,3184,16,4),dubai=((54.88,55.68,24.88,25.52),3200,2791,2,4),abudhabi=((54.15,54.85,24.2,24.76),3200,2791,2,4))
name=sys.argv[1]; PART=int(sys.argv[2]) if len(sys.argv)>2 else 0; NP=int(sys.argv[3]) if len(sys.argv)>3 else 1; b,w,h,F,N=BOX[name]; W,E,S,Nn=b; T=from_bounds(W,S,E,Nn,w,h)
def band(p,k):
    for t in range(3):
        try:
            with rasterio.Env(**ENV), rasterio.open(H+p+f'{k}.tif') as src:
                bb=transform_bounds('EPSG:4326',src.crs,W,S,E,Nn); sb=src.bounds
                l,bo,r,to=max(bb[0]-500,sb[0]),max(bb[1]-500,sb[1]),min(bb[2]+500,sb[2]),min(bb[3]+500,sb[3])
                if l>=r or bo>=to: return None
                win=wfb(l,bo,r,to,src.transform).round_offsets().round_lengths()
                hh,ww=max(1,int(win.height//F)),max(1,int(win.width//F))
                a=src.read(1,window=win,out_shape=(hh,ww),resampling=Resampling.average)
                tr=src.window_transform(win)*rasterio.Affine.scale(win.width/ww,win.height/hh); return a,tr,src.crs
        except Exception as e: err=e; time.sleep(1)
    print('ERR',p,k,str(err)[:80],flush=True); return None
acc=np.zeros((h,w,3),np.float32); wt=np.zeros((h,w),np.float32)
from scipy import ndimage as ndi
def tile(c):
    fp=f'sat/cache/{name}_{c.split("/")[1]}{c.split("/")[3]}.npz'
    if os.path.exists(fp): z=np.load(fp); return z['x'],z['y'],z['m'].astype(np.float32)
    s=[x for x in SC[c] if x[3][0]<E and x[3][2]>W and x[3][1]<Nn and x[3][3]>S]
    if not s: return None
    s=sorted(s,key=lambda x:round(x[1]/10)*10+x[0])
    # mix satellite tracks: one track alone can leave part of a tile unseen
    gr={}
    for q in s: gr.setdefault(q[2].split('_')[-4][:0]+str(round(q[3][0],1))+str(round(q[3][2],1)),[]).append(q)
    gl=sorted(gr.values(),key=lambda g:min(x[1] for x in g)); s=gl[0][:3]+[q for g in gl[1:] for q in g[:2]]
    bb=s[0][3]; x0=max(0,int((min(q[3][0] for q in s)-W)/(E-W)*w)-2); x1=min(w,int((max(q[3][2] for q in s)-W)/(E-W)*w)+3)
    y0=max(0,int((Nn-max(q[3][3] for q in s))/(Nn-S)*h)-2); y1=min(h,int((Nn-min(q[3][1] for q in s))/(Nn-S)*h)+3)
    dt=T*rasterio.Affine.translation(x0,y0); st=[]
    for q in s:
        im=np.zeros((y1-y0,x1-x0,3),np.float32); ok=True
        for i,k in enumerate(('B04','B03','B02')):
            r=band(q[2],k)
            if r is None: ok=False;break
            a,tr,crs=r; o=np.zeros((y1-y0,x1-x0),np.float32)
            reproject(a.astype(np.float32),o,src_transform=tr,src_crs=crs,dst_transform=dt,dst_crs='EPSG:4326',src_nodata=0,dst_nodata=0,resampling=Resampling.bilinear); im[...,i]=o
        if ok: im[(im<=0).any(2)]=np.nan; st.append(im)
    if not st: return None
    a=np.sort(np.stack(st),axis=0); n=(~np.isnan(a)).sum(0); m=np.take_along_axis(a,np.clip(np.round((n-1)*.4).astype(int),0,None)[None],0)[0]
    np.savez(fp,x=x0,y=y0,m=np.nan_to_num(m).astype(np.uint16)); print(name,c[20:],len(st),flush=True)
    return x0,y0,np.nan_to_num(m)
os.makedirs('sat/cache',exist_ok=True)
use=[c for c,s in SC.items() if any(x[3][0]<E and x[3][2]>W and x[3][1]<Nn and x[3][3]>S for x in s)]
if NP>1: use=use[PART::NP]
with ThreadPoolExecutor(6 if name=='full' else 3) as ex:
    for r in ex.map(tile,use):
        if r is None: continue
        x0,y0,m=int(r[0]),int(r[1]),r[2]; ok=(m>0).all(2)
        d=np.minimum(ndi.distance_transform_edt(np.pad(ok,1))[1:-1,1:-1],60)*ok   # feather tile overlaps
        acc[y0:y0+m.shape[0],x0:x0+m.shape[1]]+=m*d[...,None]; wt[y0:y0+m.shape[0],x0:x0+m.shape[1]]+=d
if NP==1: np.save(f'sat/{name}.npy',(acc/np.maximum(wt,1e-6)[...,None]).astype(np.float32)); print(name,'DONE empty%',float((wt==0).mean()*100),flush=True)
