import math, json, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
import pyarrow.parquet as pq
from shapely import wkb
Z=10; W0,E0,S0,N0=51.0,56.9,22.3,26.5; X0,X1,Y0,Y1=657,673,433,446
mos=np.zeros(((Y1-Y0+1)*256,(X1-X0+1)*256),np.float32)
for x in range(X0,X1+1):
    for y in range(Y0,Y1+1):
        a=np.asarray(Image.open(f'dem/{Z}_{x}_{y}.png').convert('RGB')).astype(np.float32)
        mos[(y-Y0)*256:(y-Y0+1)*256,(x-X0)*256:(x-X0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
# single-pixel spikes on the flat coast are towers or data faults, not terrain
_med=ndi.median_filter(mos,7); mos=np.where((_med<60)&(np.abs(mos-_med)>12),_med,mos)
def sample(b,w,h):
    W,E,S,N=b
    lon=W+(np.arange(w)+.5)/w*(E-W); lat=N-(np.arange(h)+.5)/h*(N-S)
    px=(lon+180)/360*2**Z*256-X0*256-.5; py=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*2**Z*256-Y0*256-.5
    yy,xx=np.meshgrid(py,px,indexing='ij')
    return ndi.map_coordinates(mos,[yy,xx],order=3 if w/(E-W)>1000 else 1,mode='nearest').astype(np.float32)
geoms={}
def load(k,ok):
    out=[]
    for r in pq.read_table(f'ovt/uae_{k}.parquet').to_pylist():
        if ok(r):
            g=wkb.loads(r['geometry'])
            out+= list(g.geoms) if g.geom_type=='MultiPolygon' else [g] if g.geom_type=='Polygon' else []
    return out
LAND=load('land',lambda r:r['subtype']=='land')
WATER=load('water',lambda r:r['subtype'] in('water','lake','river','canal','reservoir','ocean','lagoon') and r['class'] not in('stream','drain','ditch'))
emir=json.load(open('src/data/uae-geo.json'))['emirates']
SS=2
def raster(ps,b,w,h,mina=0):
    W,E,S,N=b; im=Image.new('L',(w*SS,h*SS),0); d=ImageDraw.Draw(im)
    f=lambda c:[((x-W)/(E-W)*w*SS,(N-y)/(N-S)*h*SS) for x,y in c]
    for p in ps:
        x0,y0,x1,y1=p.bounds
        if x1<W or x0>E or y1<S or y0>N or p.area*11100<mina: continue
        d.polygon(f(p.exterior.coords),fill=255)
        for i in p.interiors: d.polygon(f(i.coords),fill=0)
    return np.asarray(im.resize((w,h),Image.BOX)).astype(np.float32)/255
hexc=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)],np.float32)
def ramp(v,st):
    xs=[s[0] for s in st]; return np.stack([np.interp(v,xs,[hexc(s[1])[i] for s in st]) for i in range(3)],-1).astype(np.float32)
# UAE mask once, coarse, then resampled
def uaemask(b,w,h):
    W,E,S,N=b; im=Image.new('L',(w,h),0); d=ImageDraw.Draw(im)
    for e in emir:
        for r in e['rings']: d.polygon([((x-W)/(E-W)*w,(N-y)/(N-S)*h) for x,y in r],fill=255)
    return np.asarray(im)>0
FULL=(W0,E0,S0,N0); MW,MH=2048,1592
def full_mask():
    land=raster(LAND,FULL,MW,MH)>.5; ins=uaemask(FULL,MW,MH)
    near=ndi.binary_dilation(ins,iterations=8)
    u=land&ins
    lab,n=ndi.label(land&~ins); sz=np.bincount(lab.ravel(),minlength=n+1)
    far=ndi.binary_dilation(ins,iterations=70)
    touch=np.unique(lab[near&(lab>0)])
    lon=W0+(ndi.center_of_mass(np.ones_like(lab),lab,range(1,n+1)) and np.array([c[1] for c in ndi.center_of_mass(np.ones_like(lab),lab,range(1,n+1))]))/MW*(E0-W0)
    for i in range(1,n+1):
        if sz[i]<9000 and lon[i-1]>51.75 and lon[i-1]<56.05 and (far&(lab==i)).any(): u|=lab==i
    return u,land
U,L=full_mask()
# grow UAE label into water so any-resolution land near it is coloured consistently
idx=ndi.distance_transform_edt(~L,return_distances=False,return_indices=True)
UG=U[idx[0],idx[1]]
def uae_at(b,w,h):
    W,E,S,N=b
    x=((W+(np.arange(w)+.5)/w*(E-W))-W0)/(E0-W0)*MW-.5; y=(N0-(N-(np.arange(h)+.5)/h*(N-S)))/(N0-S0)*MH-.5
    yy,xx=np.meshgrid(y,x,indexing='ij')
    return ndi.map_coordinates(UG.astype(np.float32),[yy,xx],order=1,mode='nearest')>.5
def bake(b,w,h,mina):
    W,E,S,N=b; H=sample(b,w,h)
    lf=np.clip(raster(LAND,b,w,h)-raster(WATER,b,w,h,mina),0,1); land=lf>.5; uae=uae_at(b,w,h)
    hz=np.where(land,np.maximum(H,1),0); hz=ndi.gaussian_filter(hz,.8)
    kx=(E-W)*101.4/w*1000; ky=(N-S)*110.57/h*1000
    gy,gx=np.gradient(np.maximum(ndi.gaussian_filter(H,1),0)*4,ky,kx)
    az,al=math.radians(315),math.radians(42); sl=np.arctan(np.hypot(gx,gy)); asp=np.arctan2(-gx,gy)
    sh=np.clip((np.sin(al)*np.cos(sl)+np.cos(al)*np.sin(sl)*np.cos(az-asp))/np.sin(al),.62,1.45)
    # built-up coastal plain: elevation noise there is buildings, not relief, so keep its shading gentle
    flat=np.clip((60-hz)/40,0,1); sh=sh*(1-flat)+np.clip(sh,.9,1.08)*flat
    rng=np.random.default_rng(7); no=ndi.gaussian_filter(rng.random((h,w)).astype(np.float32),1.4); no=(no-no.mean())/no.std()
    lc=ramp(hz,[(0,'#B9AEE6'),(60,'#AEA1DF'),(250,'#9A8AD4'),(700,'#7E6CBF'),(1400,'#5F4F9C'),(2600,'#F1EDFF')])*(sh*(1+.022*no))[...,None]
    fc=ramp(hz,[(0,'#3A3560'),(400,'#322C54'),(1500,'#4A4474')])*(.7+.3*sh)[...,None]
    # sea: depth-graded blue, brightening over the shallows near shore
    px_km=kx/1000; dist=ndi.distance_transform_edt(~land)*px_km
    dep=ndi.gaussian_filter(np.clip(-H,0,4000),3)
    sc=ramp(dep,[(0,'#2E6FC4'),(8,'#2459AE'),(25,'#1A4394'),(60,'#123078'),(200,'#0C2260'),(3000,'#07143F')])
    k=(np.exp(-dist/1.3)*.55)[...,None]; sc=sc*(1-k)+hexc('#63C3E6')*k
    a=lf[...,None]; rgb=np.where(uae[...,None],lc,fc)*a+sc*(1-a)
    orm=np.zeros((h,w,3),np.uint8); orm[...,0]=lf*255; orm[...,1]=150+95*lf; orm[...,2]=uae*255
    return Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)),orm,land
out='src/assets/atlas/'
for f in os.listdir(out): os.remove(out+f)
im,orm,land=bake(FULL,4096,3184,.05)
im.save(out+'relief-4k.webp',quality=80,method=6); im.resize((2048,1592),Image.LANCZOS).save(out+'relief-2k.webp',quality=82,method=6)
Image.fromarray(orm).resize((2048,1592),Image.BILINEAR).save(out+'surface.webp',lossless=True)
HW,HH=1024,796
hh=sample(FULL,HW,HH); lm=np.asarray(Image.fromarray((land*255).astype(np.uint8)).resize((HW,HH),Image.BILINEAR))>127
md=ndi.gaussian_filter(ndi.median_filter(hh,7),1.5); lowk=np.clip((60-md)/40,0,1); hh=hh*(1-lowk)+md*lowk
hh=np.where(lm,np.clip(hh,1,3200),0); q=(hh*10).astype(np.uint16); hp=np.zeros((HH,HW,3),np.uint8); hp[...,0]=q>>8; hp[...,1]=q&255
Image.fromarray(hp).save(out+'height.png',optimize=True)
for n,b in (('dubai',(54.88,55.68,24.88,25.52)),('abudhabi',(54.15,54.85,24.2,24.76))):
    w=2560; h=round(w*(b[3]-b[2])*110.57/((b[1]-b[0])*101.4))
    im,_,_=bake(b,w,h,.004); im.save(out+f'inset-{n}.webp',quality=78,method=6);  print(n,b,w,h)
