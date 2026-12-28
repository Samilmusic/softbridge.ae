"""The crystal Earth of the homepage, rendered with Blender Cycles from the real coastlines in earth.webp.
Usage: python globe.py out=x.png px=1000 spp=72 n=2000 ior=1.47 [globe=0 for the empty studio]"""
import bpy, os, sys, numpy as np, time
from math import radians as R
from PIL import Image
a=dict(x.split('=') for x in sys.argv[1:]); g=lambda k,d:type(d)(a.get(k,d))
OUT=g('out','t.png');PX=g('px',500);SPP=g('spp',96);IOR=g('ior',1.47);N=g('n',1400);GLOBE=g('globe',1);LON=g('lon',-9.);LAT=g('lat',33.)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES'
C=S.cycles;C.samples=SPP;C.use_denoising=True;C.caustics_refractive=True;C.caustics_reflective=True;C.max_bounces=40;C.transparent_max_bounces=32;C.transmission_bounces=40;C.glossy_bounces=24;C.sample_clamp_indirect=6;C.blur_glossy=.3
S.view_settings.view_transform='Raw' if a.get('raw') else 'Standard'
S.render.resolution_x=int(PX*1.3);S.render.resolution_y=int(PX*1.24)
def mat(n):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');return m,t,o
E_=R(7.)
cam=np.array([0,-np.cos(E_),np.sin(E_)]);up=np.array([0,np.sin(E_),np.cos(E_)]);right=np.array([1.,0,0])
def ball(lo,la): return np.stack([np.cos(la)*np.cos(lo),np.cos(la)*np.sin(lo),np.sin(la)],-1)
f=ball(R(LON),R(LAT));e=np.array([-np.sin(R(LON)),np.cos(R(LON)),0]);n=np.cross(f,e)
M=np.stack([right,up,cam],1)@np.stack([e,n,f],0)  # earth->world
def mesh(name,rad,nn,disp=None,flip=False):
    # poles at world +-Z ; seam at the back
    nv,nu=nn//2,nn
    th=(np.arange(1,nv)/nv)*np.pi;ph=np.arange(nu)/nu*2*np.pi+np.pi/2
    T,P=np.meshgrid(th,ph,indexing='ij');V=np.stack([np.sin(T)*np.cos(P),np.sin(T)*np.sin(P),np.cos(T)],-1).reshape(-1,3)
    V=np.concatenate([V,[[0,0,1.],[0,0,-1.]]]);land=np.zeros(len(V))
    r=np.full(len(V),rad)
    if disp:
        L=V@M;lo=np.degrees(np.arctan2(L[:,1],L[:,0]));la=np.degrees(np.arcsin(np.clip(L[:,2],-1,1)))
        from scipy.ndimage import map_coordinates
        im=np.asarray(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'earth.webp')).convert('RGB'))[...,0].astype(np.float32)
        sd=map_coordinates(im,[(90-la)/180*1440-.5,(lo+180)/360*2880-.5],order=1,mode='grid-wrap')/255*3-1.5
        k=np.clip((sd+.12)/.62,0,1);h=k*k*(3-2*k);l=np.clip((sd+.05)/.3,0,1)
        front=np.clip((V@cam-.12)/.3,0,1);h*=front;l=l*front
        r=rad+disp*h;land=l
    if flip:
        rng=np.random.default_rng(4);w=np.zeros(len(V))
        for _ in range(7):
            k=rng.normal(size=3);k/=np.linalg.norm(k);w+=np.sin(V@k*rng.uniform(2.5,6)+rng.uniform(0,6.3))
        r=r+g('wob',.022)*w/2.6
    V=V*r[:,None]
    i=np.arange((nv-1)*nu).reshape(nv-1,nu);j=np.roll(i,-1,1)
    q=np.stack([i[:-1],i[1:],j[1:],j[:-1]],-1).reshape(-1,4)
    top=np.stack([np.full(nu,len(V)-2),i[0],j[0]],-1);bot=np.stack([np.full(nu,len(V)-1),j[-1],i[-1]],-1)
    if flip:q=q[:,::-1];top=top[:,::-1];bot=bot[:,::-1]
    me=bpy.data.meshes.new(name);loops=np.concatenate([q.ravel(),top.ravel(),bot.ravel()]).astype(np.int32)
    nq,ntr=len(q),len(top)*2
    me.vertices.add(len(V));me.vertices.foreach_set('co',V.astype(np.float32).ravel());me.loops.add(len(loops));me.loops.foreach_set('vertex_index',loops)
    me.polygons.add(nq+ntr);me.polygons.foreach_set('loop_start',np.concatenate([np.arange(nq)*4,nq*4+np.arange(ntr)*3]).astype(np.int32))
    me.update(calc_edges=True);me.polygons.foreach_set('use_smooth',np.ones(nq+ntr,bool));at=me.attributes.new('land','FLOAT','POINT');at.data.foreach_set('value',land.astype(np.float32));me.update()
    ob=bpy.data.objects.new(name,me);S.collection.objects.link(ob);return ob
if GLOBE:
    m,t,o=mat('glass');N_=t.nodes.new;K=t.links.new
    at=N_('ShaderNodeAttribute');at.attribute_name='land'
    clear=N_('ShaderNodeBsdfGlass');clear.inputs['IOR'].default_value=IOR;clear.inputs['Roughness'].default_value=0;clear.inputs['Color'].default_value=(1,1,1,1)
    fr=N_('ShaderNodeBsdfGlass');fr.inputs['IOR'].default_value=IOR;fr.inputs['Roughness'].default_value=g('rough',.2);fr.inputs['Color'].default_value=(.93,.92,.985,1)
    tr=N_('ShaderNodeBsdfTranslucent');tr.inputs['Color'].default_value=(.93,.92,.99,1)
    mx=N_('ShaderNodeMixShader');mx.inputs[0].default_value=g('milk',.3);K(fr.outputs[0],mx.inputs[1]);K(tr.outputs[0],mx.inputs[2])
    nz=N_('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=5.;nz.inputs['Detail'].default_value=3;bp=N_('ShaderNodeBump');bp.inputs['Strength'].default_value=g('bump',.35);bp.inputs['Distance'].default_value=.05;K(nz.outputs[0],bp.inputs['Height']);K(bp.outputs[0],fr.inputs['Normal'])
    for sh,base in ((clear,(1,1,1,1)),(fr,(.93,.92,.985,1))):
        lw=N_('ShaderNodeLayerWeight');lw.inputs[0].default_value=.5;pw=N_('ShaderNodeMath');pw.operation='POWER';pw.inputs[1].default_value=g('rimp',3.5);K(lw.outputs['Facing'],pw.inputs[0])
        cm=N_('ShaderNodeMix');cm.data_type='RGBA';cm.inputs[6].default_value=base;cm.inputs[7].default_value=(.55,.51,.80,1);K(pw.outputs[0],cm.inputs[0]);K(cm.outputs[2],sh.inputs['Color'])
    m2=N_('ShaderNodeMixShader');K(at.outputs['Fac'],m2.inputs[0]);K(clear.outputs[0],m2.inputs[1]);K(mx.outputs[0],m2.inputs[2]);K(m2.outputs[0],o.inputs['Surface'])
    ob=mesh('outer',1.,N,g('disp',.013));ob.data.materials.append(m)
    inn=mesh('inner',g('inner',.80),700,flip=True);
    m3,t3,o3=mat('inner');c3=t3.nodes.new('ShaderNodeBsdfGlass');c3.inputs['IOR'].default_value=IOR;c3.inputs['Roughness'].default_value=0;c3.inputs['Color'].default_value=(.985,.98,1,1);t3.links.new(c3.outputs[0],o3.inputs[0]);inn.data.materials.append(m3)
# floor
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,-1.021));fl=bpy.context.object
m,t,o=mat('floor');d=t.nodes.new('ShaderNodeBsdfDiffuse');d.inputs[0].default_value=(.93,.925,.95,1);t.links.new(d.outputs[0],o.inputs[0]);fl.data.materials.append(m)
# studio
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;t=w.node_tree;bg=t.nodes['Background'];tc=t.nodes.new('ShaderNodeTexCoord');sp=t.nodes.new('ShaderNodeSeparateXYZ');cr=t.nodes.new('ShaderNodeValToRGB')
t.links.new(tc.outputs['Generated'],sp.inputs[0]);mr=t.nodes.new('ShaderNodeMapRange');mr.inputs['From Min'].default_value=-1;t.links.new(sp.outputs['Z'],mr.inputs[0]);t.links.new(mr.outputs[0],cr.inputs[0]);t.links.new(cr.outputs[0],bg.inputs[0])
el=cr.color_ramp.elements;el[0].position=.45;el[0].color=(.93,.925,.96,1);el[1].position=1;el[1].color=(.40,.37,.62,1);x=el.new(.60);x.color=(.95,.945,.98,1)
lp=t.nodes.new('ShaderNodeLightPath');mc=t.nodes.new('ShaderNodeMix');mc.data_type='RGBA'
t.links.new(lp.outputs['Is Diffuse Ray'],mc.inputs[0]);t.links.new(cr.outputs[0],mc.inputs[6]);mc.inputs[7].default_value=(1,.995,1.01,1);t.links.new(mc.outputs[2],bg.inputs[0])
def card(loc,size,col,s,name,cam_vis=False):
    bpy.ops.mesh.primitive_plane_add(size=1,location=loc);p=bpy.context.object;p.name=name;p.scale=(size[0],size[1],1)
    from mathutils import Vector
    p.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('Z','Y').to_euler()
    m,t,o=mat(name);e=t.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(*col,1);e.inputs[1].default_value=s;
    tc=t.nodes.new('ShaderNodeTexCoord');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Location'].default_value=(-1,-1,0);mp.inputs['Scale'].default_value=(2,2,0);gr=t.nodes.new('ShaderNodeTexGradient');gr.gradient_type='SPHERICAL';mr=t.nodes.new('ShaderNodeMapRange');mr.interpolation_type='SMOOTHSTEP';mr.inputs['From Max'].default_value=.55
    ts=t.nodes.new('ShaderNodeBsdfTransparent');mm=t.nodes.new('ShaderNodeMixShader');L=t.links.new;L(tc.outputs['Generated'],mp.inputs[0]);L(mp.outputs[0],gr.inputs[0]);L(gr.outputs['Color'],mr.inputs[0]);L(mr.outputs[0],mm.inputs[0]);L(ts.outputs[0],mm.inputs[1]);L(e.outputs[0],mm.inputs[2]);L(mm.outputs[0],o.inputs[0]);p.data.materials.append(m);p.visible_camera=False;p.visible_shadow=False;p.visible_diffuse=name=='key';return p
card((-6.2,-1.9,4.6),(1.7,4.6),(1,1,1),g('key',16.),'key')
card((6,-1.2,3.4),(.6,5),(.93,.90,1),7,'strip')
card((1.5,5.,3.6),(6,2.2),(1,1,1),2.6,'back')
card((5.6,1.2,.4),(3.4,5),(.40,.32,.78),1.,'violet')
card((-5.8,1.2,.2),(3.4,5),(.42,.36,.76),1.,'violet2')
card((0,-6,-.2),(9,.5),(.45,.42,.62),.5,'dark')
for x,sx,co_,st in ((-9,4.5,(.46,.40,.80),1.),(9,4.5,(.44,.37,.82),1.),(-4.4,.5,(.70,.67,.90),1.),(4.2,.4,(.66,.62,.92),1.)): card((x,9,1.5),(sx,9),co_,st,'bk')
S.view_settings.exposure=-.35
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);S.collection.objects.link(co);S.camera=co
D=12;co.location=cam*D+np.array([0,0,-.02]);co.rotation_euler=(R(90)-E_,0,0);c.sensor_fit='HORIZONTAL'
c.angle=2*np.arctan(1.3/np.sqrt(D*D-1));S.render.filepath=OUT;S.render.image_settings.color_depth='16'
S.render.threads_mode='FIXED';S.render.threads=4
s=time.time();bpy.ops.render.render(write_still=True);print('TIME',time.time()-s)
for k,(lo,la) in dict(uae=(54.4,24.3),usa=(-77,39.5),uk=(-1.5,52.6)).items():
    p=M@ball(R(lo),R(la));print(k,round(p@right,3),round(p@up,3),round(p@cam,3))
