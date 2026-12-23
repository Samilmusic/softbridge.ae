import re,json,urllib.request as u
from concurrent.futures import ThreadPoolExecutor
H='https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
def ls(p):
    try: t=u.urlopen(H+f'?list-type=2&prefix={p}&delimiter=/',timeout=20).read().decode()
    except Exception as e: return []
    return re.findall(r'<Prefix>([^<]+/)</Prefix>',t)
R='sentinel-s2-l2a-cogs/'
cand=[]
for z in (39,40):
    for b in ('Q','R'):
        for sq in ls(f'{R}{z}/{b}/'): cand.append(sq)
cols={39:'STUVWXYZ'[2:],40:'ABCDE'}
cand=[c for c in cand if len(c.split('/'))==5]
sel=[c for c in cand if c.split('/')[3][0] in ('UVWXY' if '/39/' in c else 'ABCDE')]
rows={'Q':'EFGHJKLMNPQRSTUV','R':'ABCDEFGHJKLMNPQRSTUV'}
def scenes(c):
    out=[]
    for ym in ('2026/11','2026/10'):
        for s in ls(c+ym+'/'):
            try: j=json.load(u.urlopen(H+s+s.split('/')[-2]+'.json',timeout=20))
            except Exception: continue
            b=j.get('bbox'); p=j['properties']
            out.append((p.get('eo:cloud_cover',99),p.get('s2:nodata_pixel_percentage',0),s,b))
    return out
def tilebbox(c):
    s=ls(c+'2026/11/') or ls(c+'2026/10/')
    if not s: return None
    try: return c,json.load(u.urlopen(H+s[-1]+s[-1].split('/')[-2]+'.json',timeout=20))['bbox']
    except Exception: return None
with ThreadPoolExecutor(24) as e:
    bb=[x for x in e.map(tilebbox,sel) if x]
    use=[c for c,b in bb if b[2]>50.9 and b[0]<57 and b[3]>22.2 and b[1]<26.6]
    print(len(sel),len(use),use)
    res=dict(zip(use,e.map(scenes,use)))
json.dump(res,open('sat/scenes.json','w'))
for c,s in res.items():
    s.sort(key=lambda x:(x[0]+max(0,x[1]-0)*1.0)); print(c[-7:], [(round(a,2),round(n)) for a,n,_,_ in s[:3]])
