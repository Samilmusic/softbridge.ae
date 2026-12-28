"""A country as a small piece of violet glass, from its real border.
Usage: python country.py <uae|usa|uk> <px> <samples> <1, or 0 for the empty studio> <out.png> <countries-50m.json>"""
import bpy,sys,json,numpy as np
from math import radians as R
K=sys.argv[1];PX=int(sys.argv[2]);SPP=int(sys.argv[3]);GL=int(sys.argv[4]);OUT=sys.argv[5]
topo=json.load(open(sys.argv[6]))
(sx,sy),(tx,ty)=topo['transform']['scale'],topo['transform']['translate'];arcs=[np.cumsum(np.array(a,float),0)*(sx,sy)+(tx,ty) for a in topo['arcs']]
ID=dict(uae='784',usa='840',uk='826')[K];polys=[]
for g in topo['objects']['countries']['geometries']:
    if g.get('id')!=ID: continue
    for p in ([g['arcs']] if g['type']=='Polygon' else g['arcs']):
        r=np.concatenate([(arcs[i] if i>=0 else arcs[~i][::-1])[1 if k else 0:] for k,i in enumerate(p[0])]);polys.append(r)
area=lambda r:abs(np.dot(r[:-1,0],r[1:,1])-np.dot(r[1:,0],r[:-1,1]))/2
if K=='usa': polys=[r for r in polys if r[:,0].min()>-130 and r[:,1].min()>24]
big=max(map(area,polys));polys=[r for r in polys if area(r)>big*(.004 if K!='uae' else .02)]
al=np.concatenate(polys);la0=np.radians((al[:,1].min()+al[:,1].max())/2);lo0=(al[:,0].min()+al[:,0].max())/2
if K=='usa':  # Albers conic
    p1,p2=R(29.5),R(45.5);n=(np.sin(p1)+np.sin(p2))/2;c=np.cos(p1)**2+2*n*np.sin(p1)
    pj=lambda q:np.stack([np.sqrt(c-2*n*np.sin(np.radians(q[:,1])))/n*np.sin(n*np.radians(q[:,0]-lo0)),-np.sqrt(c-2*n*np.sin(np.radians(q[:,1])))/n*np.cos(n*np.radians(q[:,0]-lo0))],1)
else: pj=lambda q:np.stack([(q[:,0]-lo0)*np.cos(la0),q[:,1]],1)
polys=[pj(r) for r in polys];al=np.concatenate(polys);mn,mx=al.min(0),al.max(0);sc=1.8/max(mx-mn);polys=[(r-(mn+mx)/2)*sc for r in polys]
from PIL import Image,ImageDraw;from scipy.ndimage import gaussian_filter,distance_transform_edt as edt
G=700;im=Image.new('L',(G*2,G*2));d=ImageDraw.Draw(im)
for r in polys:d.polygon([((x/2.3+.5)*G*2,(.5-y/2.3)*G*2) for x,y in r],fill=255)
m=gaussian_filter(np.asarray(im.resize((G,G),Image.BOX),float)/255,3.2);ins=m>.5   # rounded coast
D=edt(ins)*2.3/G;b=.085;q=np.clip(D/b,0,1);H=np.sqrt(np.clip(1-(1-q)**2,0,1))*.10
H=gaussian_filter(H,1.2)*ins
# solid by marching the height field: top z=+H, bottom z=-H, sharing the rim
vid=-np.ones((G,G),int);yy,xx=np.nonzero(ins);vid[yy,xx]=np.arange(len(yy));X=(xx+.5)/G*2.3-1.15;Y=1.15-(yy+.5)/G*2.3;Z=H[yy,xx]
a=vid[:-1,:-1];b_=vid[1:,:-1];c_=vid[1:,1:];e=vid[:-1,1:];ok=(a>=0)&(b_>=0)&(c_>=0)&(e>=0);F=np.stack([a,b_,c_,e],-1)[ok];n=len(yy)
V=np.concatenate([np.stack([X,Y,Z+.002],1),np.stack([X,Y,-Z-.002],1)]);
ed=np.concatenate([F[:,[i,(i+1)%4]] for i in range(4)]);key=np.sort(ed,1);_,ix,ct=np.unique(key[:,0]*n+key[:,1],return_index=True,return_counts=True);bd=ed[ix[ct==1]]
F=np.concatenate([F,F[:,::-1]+n,np.stack([bd[:,1],bd[:,0],bd[:,0]+n,bd[:,1]+n],1)])
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';C=S.cycles;C.samples=SPP;C.use_denoising=True;C.max_bounces=24;C.transmission_bounces=24;C.sample_clamp_indirect=6;C.caustics_refractive=True
S.render.resolution_x=S.render.resolution_y=PX;S.view_settings.view_transform='Standard';S.view_settings.exposure=-.35;S.render.threads_mode='FIXED';S.render.threads=4
def mat(nm):
    m=bpy.data.materials.new(nm);m.use_nodes=True;t=m.node_tree;t.nodes.clear();return m,t,t.nodes.new('ShaderNodeOutputMaterial')
m,t,o=mat('g');N_=t.nodes.new;L=t.links.new;g1=N_('ShaderNodeBsdfGlass');g1.inputs['IOR'].default_value=1.47;g1.inputs["Roughness"].default_value=.02
lw=N_('ShaderNodeLayerWeight');lw.inputs[0].default_value=.5;pw=N_('ShaderNodeMath');pw.operation='POWER';pw.inputs[1].default_value=2.2;L(lw.outputs['Facing'],pw.inputs[0]);cm=N_('ShaderNodeMix');cm.data_type='RGBA';cm.inputs[6].default_value=(.86,.81,1,1);cm.inputs[7].default_value=(.42,.28,.95,1);L(pw.outputs[0],cm.inputs[0]);L(cm.outputs[2],g1.inputs['Color'])
tr=N_('ShaderNodeBsdfTranslucent');tr.inputs[0].default_value=(.80,.75,.99,1);mx=N_('ShaderNodeMixShader');mx.inputs[0].default_value=.10;L(g1.outputs[0],mx.inputs[1]);L(tr.outputs[0],mx.inputs[2]);L(mx.outputs[0],o.inputs[0])
if GL:
    me=bpy.data.meshes.new('c');me.vertices.add(len(V));me.vertices.foreach_set('co',V.astype(np.float32).ravel());me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.ravel().astype(np.int32));me.polygons.add(len(F));me.polygons.foreach_set('loop_start',(np.arange(len(F))*4).astype(np.int32));me.update(calc_edges=True);me.polygons.foreach_set('use_smooth',np.ones(len(F),bool));me.update()
    ob=bpy.data.objects.new('c',me);S.collection.objects.link(ob);me.materials.append(m);ob.location=(0,0,.24)
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,0));fl=bpy.context.object;m,t,o=mat('f');d=t.nodes.new('ShaderNodeBsdfDiffuse');d.inputs[0].default_value=(.93,.925,.95,1);t.links.new(d.outputs[0],o.inputs[0]);fl.data.materials.append(m)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.93,.92,.98,1);w.node_tree.nodes['Background'].inputs[1].default_value=.8
from mathutils import Vector
def card(loc,sz,col,s):
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc);p=bpy.context.object;p.scale=(*sz,1);p.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('Z','Y').to_euler();m,t,o=mat('k');e=t.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(*col,1);e.inputs[1].default_value=s;t.links.new(e.outputs[0],o.inputs[0]);p.data.materials.append(m);p.visible_camera=False
card((-2.2,3.4,3.4),(2.6,.7),(1,1,1),16);card((3.6,1.4,2.4),(.4,3),(1,1,1),8);card((4,-3,2),(3,3),(.40,.30,.85),.8)
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);S.collection.objects.link(co);S.camera=co;c.type='ORTHO';c.ortho_scale=2.5;co.location=(0,-3.2,9.5);co.rotation_euler=(Vector((0,0,.05))-co.location).to_track_quat('-Z','Y').to_euler()
S.render.filepath=OUT;bpy.ops.render.render(write_still=True)
