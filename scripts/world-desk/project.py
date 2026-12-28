"""Where the markers and routes fall on the render, in globe radii from the middle of the picture (y down)."""
import numpy as np,json
from math import radians as R
E_=R(7);LON,LAT=-9.,33.;D=12
cam=np.array([0,-np.cos(E_),np.sin(E_)]);up=np.array([0,np.sin(E_),np.cos(E_)]);right=np.array([1.,0,0])
ball=lambda lo,la:np.array([np.cos(R(la))*np.cos(R(lo)),np.cos(R(la))*np.sin(R(lo)),np.sin(R(la))])
f=ball(LON,LAT);e=np.array([-np.sin(R(LON)),np.cos(R(LON)),0]);n=np.cross(f,e);M=np.stack([right,up,cam],1)@np.stack([e,n,f],0)
co=cam*D+np.array([0,0,-.02])
def pr(p):
    d=p-co;z=-(d@cam);k=np.sqrt(D*D-1);return (d@right)/z*k,-(d@up)/z*k   # units of globe radius, y down, from picture centre
P=dict(uae=(54.4,24.3),usa=(-77,39.2),uk=(-1.2,52.4))
out={k:pr(M@ball(*v)*1.013) for k,v in P.items()}
def arc(a,b,h):
    A,B=M@ball(*P[a]),M@ball(*P[b]);w=np.arccos(A@B);pts=[]
    for t in np.linspace(0,1,13):
        p=(np.sin((1-t)*w)*A+np.sin(t*w)*B)/np.sin(w)*(1.013+h*np.sin(np.pi*t));pts.append(pr(p))
    return pts
print(json.dumps(dict(pin={k:list(map(float,v)) for k,v in out.items()},us=[list(map(float,q)) for q in arc('uae','usa',.17)],gb=[list(map(float,q)) for q in arc('uae','uk',.10)]),indent=1))
