# python3 textures.py  ->  public/media/simulator/tex-*.webp. Tileable surfaces, 512 px, made from noise. Each covers a stated number of metres (materials.ts).
import numpy as np, os
from PIL import Image, ImageFilter
N=512; rng=np.random.default_rng(4); OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../public/media/simulator/")
yy,xx=np.mgrid[0:N,0:N]/N
def noise(fx,fy,seed):
    r=np.random.default_rng(seed); g=r.random((fy,fx)); X=xx*fx; Y=yy*fy; x0=X.astype(int); y0=Y.astype(int); u=X-x0; v=Y-y0; u=u*u*(3-2*u); v=v*v*(3-2*v)
    a=g[y0%fy,x0%fx]; b=g[y0%fy,(x0+1)%fx]; c=g[(y0+1)%fy,x0%fx]; d=g[(y0+1)%fy,(x0+1)%fx]; return (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v
def fbm(fx,fy,seed,o=5,g=.5): 
    s=0;a=1;t=0
    for i in range(o): s=s+a*noise(fx*2**i,fy*2**i,seed+i*17); t+=a; a*=g
    return s/t
def save(n,rgb,q=80): Image.fromarray((np.clip(rgb,0,1)*255).astype(np.uint8)).save(OUT+f"tex-{n}.webp",quality=q,method=6)
def tone(v,a,b): v=v[...,None]; return np.array(a)*(1-v)+np.array(b)*v
def warpv(f,dy,dx): 
    Y=((yy+dy)*N).astype(int)%N; X=((xx+dx)*N).astype(int)%N; return f[Y,X]
# timber: grain runs along u (x)
def timber(seed,dark,light,contrast=1):
    w=(fbm(2,5,seed)-.5)*.10; rings=np.abs(np.sin((yy+w)*np.pi*22+fbm(1,6,seed+3)*9)); fine=warpv(fbm(3,96,seed+5,3),w,0); pores=(warpv(noise(20,256,seed+9),w,0)>.86)*fbm(8,20,seed+11)
    v=.5+contrast*(.26*(rings**.6-.6)+.55*(fine-.5)+.35*(fbm(2,8,seed+13)-.5)-.28*pores); return tone(np.clip(v,0,1),dark,light)
save("wood",timber(1,(.42,.42,.42),(1,1,1),1))   # tinted per material
# oak floor: 6 boards across, staggered joints
t=timber(21,(.42,.42,.42),(1,1,1),.9); o=np.zeros_like(t); K=6
for k in range(K):
    y0,y1=k*N//K,(k+1)*N//K; sh=rng.integers(0,N); cut=rng.integers(0,N); L=np.roll(np.roll(t,sh,1),rng.integers(0,N),0)[y0:y1].copy(); L2=np.roll(np.roll(t,rng.integers(0,N),1),rng.integers(0,N),0)[y0:y1]
    a,b=rng.uniform(.80,1.06,2); L*=a; m=(np.arange(N)-cut)%N<N//2; L[:,m]=L2[:,m]*b; L[:2]*=.45; L[-1:]*=.6; L[:,[cut,(cut+N//2)%N]]*=.45; o[y0:y1]=L
save("boards",o)
# plaster / concrete / stone
p=fbm(3,3,40,6,.55); save("plaster",tone(np.clip(.5+(p-.5)*.55+(rng.random((N,N))-.5)*.05,0,1),(.80,.80,.80),(1,1,1)),76)
c=.55*fbm(2,2,50,6,.62)+.45*fbm(5,5,60,4); pits=noise(120,120,70)>.965
cc=tone(np.clip(.5+(c-.5)*1.5,0,1),(.62,.62,.63),(1,1,1)); cc[pits]*=.86; save("concrete",cc,76)
w=(fbm(3,3,80)-.5)*.16; tr=warpv(fbm(2,26,82,4),w,0); holes=(warpv(noise(26,130,84),w,0)>.9)*(fbm(6,10,86)>.5)
tt=tone(np.clip(.5+(tr-.5)*1.7,0,1),(.80,.77,.74),(1,1,.99)); tt[holes]*=.80
for i in (0,N//2): tt[i:i+2]*=.78; tt[:,i:i+2]*=.78
save("travertine",tt)
def veins(seed,f,k): q=fbm(f,f,seed,5)+.45*(xx*0); return np.exp(-np.abs(q-.5)*k)
wx=(fbm(3,3,90)-.5)*.35; m=.62*warpv(veins(92,2,60),wx,wx.T)+.4*warpv(veins(95,4,90),wx.T,wx)+.18*fbm(3,3,97)
save("marble",tone(np.clip(m,0,1),(1,1,1),(.52,.51,.55)))
# woven cloth
u=np.sin(xx*np.pi*2*64); v=np.sin(yy*np.pi*2*64); chk=((xx*64).astype(int)+(yy*64).astype(int))%2
cl=.5+.22*np.where(chk,u,v)+.6*(fbm(24,24,110,3)-.5)+.12*(rng.random((N,N))-.5); save("cloth",tone(np.clip(cl,0,1),(.70,.70,.70),(1,1,1)),72)
# bouclé / rug
r=noise(90,90,120)*.6+noise(170,170,121)*.4; save("rug",tone(np.clip((r-.2)*1.5,0,1),(.62,.62,.62),(1,1,1)),70)
# leather
l=fbm(50,50,130,3); save("leather",tone(np.clip(.5+(l-.5)*1.6+.5*(fbm(3,3,133)-.5),0,1),(.66,.64,.62),(1,1,1)),72)
# small glazed tiles, running bond (u 6 x v 12)
s=np.ones((N,N)); TX,TY=6,16
for j in range(TY):
    for i in range(TX):
        x0=int((i+(.5 if j%2 else 0))*N/TX); y0,y1=j*N//TY,(j+1)*N//TY; xs=np.arange(x0,x0+N//TX+1)%N; s[np.ix_(range(y0,y1),xs)]=rng.uniform(.86,1); s[y0:y0+2]=.66; s[y0:y1,x0%N]=.66; s[y0:y1,(x0+1)%N]=.66
save("tile",np.repeat(s[...,None],3,2),80)
# framed art: three quiet abstract prints in the brand violets, side by side
A=np.zeros((512,1536,3)); Y,X=np.mgrid[0:512,0:1536]; 
def disc(cx,cy,r,col,soft=1.5): 
    d=np.hypot(X-cx,(Y-cy)); a=np.clip((r-d)/soft,0,1)[...,None]; A[:]=A*(1-a)+np.array(col)*a
A[:]=(.92,.89,.85); A[:,512:1024]=(.86,.84,.93); A[:,1024:]=(.90,.88,.86)
disc(230,200,120,(.44,.36,.80)); disc(300,300,95,(.86,.66,.62)); disc(190,350,60,(.16,.13,.36))
for k in range(9): 
    y=int(90+k*38+0); A[y:y+13,600:936]=np.array((.36,.29,.72))*(1-k/14)+np.array((.93,.78,.74))*(k/14)
disc(1210,330,150,(.80,.62,.56)); disc(1330,210,110,(.36,.29,.70)); A[330:,1024:]=A[330:,1024:]*.0+np.array((.17,.15,.34)); disc(1210,330,70,(.95,.90,.84))
g=(rng.random((512,1536,1))-.5)*.05; Image.fromarray((np.clip(A+g,0,1)*255).astype(np.uint8)).resize((768,256),Image.LANCZOS).save(OUT+"tex-art.webp",quality=82)
