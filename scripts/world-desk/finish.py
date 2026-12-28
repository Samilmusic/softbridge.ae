"""Turns the raw renders in this folder into the pictures of public/media/desk: the studio is divided out, so the
shadows lie on the page itself. Reads FR, FG, FB, F0 (globe) and I_uae, I_usa, I_uk, I_0 (countries), all .png."""
import numpy as np
from PIL import Image
lin=lambda x:np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4);srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.clip(x,0,9)**(1/2.4)-.055)
bg=lin(np.array([0xFA,0xF9,0xFE])/255)
rd=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255
B=lin(rd('F0.png'));A=np.stack([lin(rd(f'F{k}.png'))[...,i] for i,k in enumerate('RGB')],-1)
c=np.clip(srgb(A/np.clip(B,.05,9)*bg),0,1);H,W,_=c.shape;b=srgb(bg)
yy,xx=np.mgrid[:H,:W];r=np.hypot(xx+.5-W/2,yy+.5-H/2+.0199*W/2.6)/(W/2.6)
inside=np.clip(srgb(bg)*(c/srgb(bg))**1.28,0,1)
a=np.clip((1-c/b).max(-1)-.006,0,1);u=np.clip((c-(1-a[...,None])*b)/np.maximum(a[...,None],1e-3),0,1);a2=np.clip(a*1.8,0,1);u2=np.clip(b-(b-c)/np.maximum(a2[...,None],1e-3),0,1)
R0=W/2.6;q=np.hypot((xx+.5-W/2)/R0/1.27,np.maximum(0,(yy+.5-H/2)/R0-.9)/.33);e=np.clip((1-q)/.55,0,1);a2=a2*(e*e*(3-2*e))
k=np.clip((1.004-r)/.006,0,1);al=k+(1-k)*a2;col=(inside*k[...,None]+u2*((1-k)*a2)[...,None])/np.maximum(al[...,None],1e-4)
o=Image.fromarray((np.dstack([np.clip(col,0,1),al])*255+.5).astype(np.uint8));o.save('globe.webp',quality=90,method=6,alpha_quality=95);o.resize((760,725),1).save('globe-s.webp',quality=88,method=6)
# The three countries
B=lin(rd('I_0.png'));b=srgb(bg)
for name in('uae','usa','uk'):
    c=np.clip(srgb(lin(rd(f'I_{name}.png'))/np.clip(B,.05,9)*bg),0,1);d=np.abs(b-c);sat=c.max(-1)-c.min(-1);k=np.clip((sat-.035)/.05,0,1);a=np.clip(np.maximum(k,(d.max(-1)-.012)*1.15),0,1);ys,xs=np.nonzero(k>.8);cx=(xs.min()+xs.max())//2;cy=(ys.min()+ys.max())//2;a=a[...,None];u=np.clip(b-(b-c)/np.maximum(a,1e-3),0,1)
    im=Image.fromarray((np.dstack([u,a])*255+.5).astype(np.uint8));h=int(max(np.ptp(xs),np.ptp(ys))*.56);im=im.crop((cx-h,cy-h,cx+h,cy+h)).resize((240,240),3);A=np.asarray(im).copy();y,x=np.mgrid[:240,:240];q=np.minimum(np.minimum(x,239-x),np.minimum(y,239-y))/26.;A[...,3]=(A[...,3]*np.clip(q,0,1)).astype(np.uint8);im=Image.fromarray(A);im.save(f'{name}.webp',quality=86,method=6,alpha_quality=80)
