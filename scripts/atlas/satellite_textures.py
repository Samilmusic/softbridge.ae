import numpy as np, re
from PIL import Image
from scipy import ndimage as ndi
src=open('dem/bake2.py').read(); exec(src[:src.index("out='/home/user")])   # reuse land/water rasters and sea depth
OUT='src/assets/atlas/'
def srgb(x): x=np.clip(x,0,1); return np.where(x<=.0031308,12.92*x,1.055*x**(1/2.4)-.055)
def tone(name,b,w,h,mina):
    W,E,S,N=b; R=np.load(f'sat/{name}.npy')/10000.
    R=np.maximum(R-np.array([.012,.016,.024]),0)               # thin haze
    lf=np.clip(raster(LAND,b,w,h)-raster(WATER,b,w,h,mina),0,1); land=lf>.5
    x=1-np.exp(-R*2.3); L=x.mean(2,keepdims=True); x=np.clip(L+(x-L)*1.12,0,1); x=x*.92
    # shallow water as photographed (lifted), open sea eases into one even depth-graded blue so scene edges vanish
    kx=(E-W)*101.4/w; ky=(N-S)*110.57/h; dist=ndi.distance_transform_edt(~land,sampling=(ky,kx))
    H=sample(b,w,h); dep=ndi.gaussian_filter(np.clip(-H,0,4000),4)
    lin=lambda c:(np.array([int(c[i:i+2],16) for i in(1,3,5)])/255.)**2.2
    xs=[0,10,30,80,3000]; cs=np.stack([lin(c) for c in('#2f7f95','#1f6485','#164f74','#103d63','#0a2a4c')])
    sea=np.stack([np.interp(dep,xs,cs[:,i]) for i in range(3)],-1)
    wet=np.clip(1-np.exp(-R*7.5),0,1); k=np.clip((dist-2)/9,0,1); k=(k*k*(3-2*k))[...,None]
    wet[...,0]=np.minimum(wet[...,0],wet[...,1]*.8); wet=np.maximum(wet,sea*.8); w2=wet*(1-k)+sea*k
    a=np.clip(lf,0,1)[...,None]; out=srgb(x*a+w2*(1-a))
    return Image.fromarray((out*255).astype(np.uint8))
im=tone('full',FULL,4096,3184,.05); im.save(OUT+'relief-4k.webp',quality=80,method=5); im.resize((2048,1592),Image.LANCZOS).save(OUT+'relief-2k.webp',quality=82)
o=Image.new('RGB',(2400,700)); t=im.copy(); t.thumbnail((800,700)); o.paste(t,(0,0))
for i,(n,b) in enumerate((('dubai',(54.88,55.68,24.88,25.52)),('abudhabi',(54.15,54.85,24.2,24.76)))):
    im=tone(n,b,3200,2791,.004); im.save(OUT+f'inset-{n}.webp',quality=74,method=5); im.thumbnail((800,700)); o.paste(im,((i+1)*800,0))
o.save('film/look.jpg')
