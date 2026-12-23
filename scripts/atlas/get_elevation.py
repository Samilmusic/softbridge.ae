import math, os, concurrent.futures as cf, requests
Z=10; W,E,S,N=51.0,56.9,22.3,26.5
def xt(lon): return int((lon+180)/360*2**Z)
def yt(lat): return int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**Z)
s=requests.Session()
def get(xy):
    x,y=xy; p=f'dem/{Z}_{x}_{y}.png'
    if os.path.exists(p) and os.path.getsize(p)>500: return
    r=s.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',timeout=120); r.raise_for_status(); open(p,'wb').write(r.content)
tiles=[(x,y) for x in range(xt(W),xt(E)+1) for y in range(yt(N),yt(S)+1)]
print(len(tiles),xt(W),xt(E),yt(N),yt(S))
with cf.ThreadPoolExecutor(10) as ex: list(ex.map(get,tiles))
print('ok')
