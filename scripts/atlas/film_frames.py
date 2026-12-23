import os,sys
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
O='public/film/v1'
def one(a):
    v,i,src,q=a; im=Image.open(src).convert('RGB')
    if v=='d' and '/c' in src:   # move the tower right of the text; the strip on the left sits under the text shade
        n=Image.new('RGB',im.size); n.paste(im.crop((0,0,330,900)).transpose(Image.FLIP_LEFT_RIGHT),(0,0)); n.paste(im,(330,0)); im=n
    im.save(f'{O}/{v}/{i:03d}.webp',quality=q,method=4)
def main():
    jobs=[]
    for v,q in (('d',56),('m',48)):
        os.makedirs(f'{O}/{v}',exist_ok=True)
        fr=[f'{v}/c{i:03d}.png' for i in range(1,61)]+[f'{v}/a{i:03d}.png' for i in range(1,91)]+[f'{v}/b{i:03d}.png' for i in range(1,46)]
        jobs+=[(v,i,f,q-(8 if '/a' in f else 0)) for i,f in enumerate(fr)]
    with ProcessPoolExecutor() as e: list(e.map(one,jobs,chunksize=8))
if __name__=='__main__': main()
