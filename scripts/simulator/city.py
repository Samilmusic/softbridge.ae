# python3 city.py  ->  public/data/simulator/city-<emirate>.bin
# Cuts the skyline around each emirate's centre out of the Business Atlas building data (Overture Maps footprints and heights). Same record layout.
import struct, os, math, re, numpy as np
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../"); D=R+"public/data/atlas/"; O=R+"public/data/simulator/"; os.makedirs(O,exist_ok=True)
KX=111.32*math.cos(math.radians(24.4)); KZ=110.57
# centre lon, lat, radius km, most low buildings kept. Mirrors CITY in src/components/simulator/city.ts
C={"dubai":(55.2790,25.2045,4.8,1100),"abu-dhabi":(54.3500,24.4800,3.8,900),"sharjah":(55.3850,25.3250,3.4,900),"ajman":(55.4380,25.4060,3.2,900),"umm-al-quwain":(55.5600,25.5700,4.2,900),"ras-al-khaimah":(55.9500,25.7850,4.2,900),"fujairah":(56.3380,25.1250,4.0,900)}
def read(f):
    b=open(D+f,"rb").read(); o=0; out=[]
    while o<len(b): x,z,h,n=struct.unpack_from("<iiHB",b,o); s=11+n*4; out.append((x/1000,z/1000,h/10,b[o:o+s],n)); o+=s
    return out
T,B=read("towers.bin"),read("blocks.bin")
def area(rec):
    p=np.frombuffer(rec[3][11:],dtype="<i2").reshape(-1,2)/2; x,y=p[:,0],p[:,1]; return abs(np.dot(x,np.roll(y,1))-np.dot(y,np.roll(x,1)))/2
for k,(lo,la,r,m) in C.items():
    cx,cz=(lo-54)*KX,-(la-24.4)*KZ; near=lambda a:[q for q in a if math.hypot(q[0]-cx,q[1]-cz)<r]
    t,l=near(T),sorted(near(B),key=lambda q:-area(q)*(1.2-math.hypot(q[0]-cx,q[1]-cz)/r))[:m]
    open(O+f"city-{k}.bin","wb").write(b"".join(q[3] for q in t+l)); print(k,"towers",len(t),"low",len(l),"tallest",max([q[2] for q in t] or [0]),os.path.getsize(O+f"city-{k}.bin")//1024,"kB")
