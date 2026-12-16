import bpy, math, random, numpy as np
from math import sin, cos, pi
from mathutils import Vector
from pathlib import Path

root = Path(r"C:/Users/91906/Desktop/interiordesign")
out = root / "blender/hero"
tex = out / "textures"
random.seed(8)
scene = bpy.data.scenes.new("Maison Aurelle - Salon")
bpy.context.window.scene = scene
scene.unit_settings.system = 'METRIC'
scene.world = bpy.data.worlds.new("Dusk ambient")
scene.world.color = (.28,.24,.20)

def finish(name, rgb, rough=.5, metal=0, source='', kind='', emission=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    m.diffuse_color=(*rgb,1)
    nt=m.node_tree
    bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Emission Color'].default_value=(*rgb,1)
    bs.inputs['Emission Strength'].default_value=emission
    if kind=='weave': bs.inputs['Sheen Weight'].default_value=.34
    size=256
    y,x=np.mgrid[:size,:size]
    rng=np.random.default_rng(24)
    grit=rng.normal(0,.12,(size,size))
    h=grit+.4*np.sin(x*pi/2)*np.cos(y*pi/4) if kind=='weave' else grit+.2*np.sin(2*pi*(x/32+.2*np.sin(y*pi/64)))
    def sample(channel,data,noncolor):
        path=tex/f"{source}-{channel}.jpg"
        if source and path.exists(): img=bpy.data.images.load(str(path),check_existing=True)
        else:
            img=bpy.data.images.new(name+'.'+channel,width=size,height=size)
            if noncolor: img.colorspace_settings.name='Non-Color'
            arr=np.ones((size,size,4),dtype=np.float32)
            arr[:,:,:3]=np.clip(data,0,1)
            img.pixels.foreach_set(arr.ravel())
            img.pack()
        if noncolor: img.colorspace_settings.name='Non-Color'
        node=nt.nodes.new('ShaderNodeTexImage')
        node.image=img
        return node.outputs['Color']
    color=sample('diffuse',(1+.20*h[:,:,None])*np.array(rgb),False)
    nt.links.new(color,bs.inputs['Base Color'])
    nt.links.new(sample('rough', (rough+.07*h)[:,:,None],True),bs.inputs['Roughness'])
    normal=nt.nodes.new('ShaderNodeNormalMap')
    normal.inputs['Strength'].default_value=.32
    bump=np.stack([.5+.20*(np.roll(h,1,1)-h),.5+.20*(np.roll(h,1,0)-h),np.ones_like(h)],axis=2)
    nt.links.new(sample('nor_gl',bump,True),normal.inputs['Color'])
    nt.links.new(normal.outputs[0],bs.inputs['Normal'])
    group=bpy.data.node_groups.get('glTF Material Output')
    if not group:
        group=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree')
        group.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
    occ=nt.nodes.new('ShaderNodeGroup')
    occ.node_tree=group
    nt.links.new(sample('ao',(.97+.06*h)[:,:,None],True),occ.inputs['Occlusion'])
    return m

wood=finish('Walnut | open grain',(.22,.11,.06),source='wood_floor_deck')
stone=finish('Marble | honed slab',(.68,.61,.50),.34,source='marble_01')
cloth=finish('Boucle | oatmeal',(.78,.69,.53),.83,kind='weave')
sage=finish('Velvet | olive',(.27,.32,.19),.77,kind='weave')
linen=finish('Linen | flax',(.81,.75,.61),.86,source='fabric_pattern_07',kind='weave')
brass=finish('Brass | satin patina',(.60,.36,.15),.34,.82)
wall=finish('Plaster | mushroom',(.62,.53,.43),.89)
dark=finish('Ceramic | umber',(.16,.095,.055),.42)
rug=finish('Wool | sand rib',(.54,.45,.34),.9,kind='weave')
glow=finish('Parchment | lamp glow',(1,.65,.31),.68,emission=.85)

def mesh(name,verts,faces,m):
    me=bpy.data.meshes.new(name+' geometry');me.from_pydata(verts,[],faces);me.update()
    ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob);me.materials.append(m)
    uv=me.uv_layers.new(name='Surface metres')
    for p in me.polygons:
        axis=max(range(3),key=lambda k:abs(p.normal[k]))
        a,b=((1,2),(0,2),(0,1))[axis]
        for j in p.loop_indices:
            v=me.vertices[me.loops[j].vertex_index].co
            uv.data[j].uv=(v[a],v[b])
    return ob

# Closed horizontal ring profiles, measured from each object's local base.
def rings(name,pos,rows,m,n=64,expo=1,bend=0,angle=0):
    vs=[];fs=[]
    for z,rx,ry in rows:
        for i in range(n):
            t=i*2*pi/n
            u=math.copysign(abs(cos(t))**expo,cos(t));v=math.copysign(abs(sin(t))**expo,sin(t))
            vs.append((rx*u,ry*v+bend*u*u,z))
    for j in range(len(rows)-1):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n;fs.append((a,b,b+n,a+n))
    fs.extend([tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))])
    ob=mesh(name,vs,fs,m);ob.location=pos;ob.rotation_euler.z=angle
    for p in list(ob.data.polygons)[:-2]:p.use_smooth=True
    # Wrap side UVs by measured perimeter and meridian lengths.
    uv=ob.data.uv_layers.active
    u=[0.]
    for i in range(n):u.append(u[-1]+(Vector(vs[i])-Vector(vs[(i+1)%n])).length)
    for k,p in enumerate(list(ob.data.polygons)[:-2]):
        j,i=divmod(k,n)
        for l,coord in zip(p.loop_indices,[(u[i],rows[j][0]),(u[i+1],rows[j][0]),(u[i+1],rows[j+1][0]),(u[i],rows[j+1][0])]):uv.data[l].uv=coord
    return ob

def pad(name,pos,w,d,h,m,exp=.4,bend=0,angle=0):
    return rings(name,pos,[(h*z,w*r/2,d*r/2) for z,r in [(0,.86),(.08,.95),(.24,.993),(.5,1),(.76,.993),(.92,.95),(1,.86)]],m,64,exp,bend,angle)
def slab(name,pos,dims,m,bevel=.012):
    w,d,h=[v/2 for v in dims]
    ob=mesh(name,[(a*w,b*d,c*h) for c in (-1,1) for b in (-1,1) for a in (-1,1)],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],m)
    ob.location=pos
    mod=ob.modifiers.new('Machined edge','BEVEL');mod.width=bevel;mod.segments=3
    ob.modifiers.new('Face normals','WEIGHTED_NORMAL')
    return ob
def lathe(name,pos,profile,m):
    return rings(name,pos,[(z,r,r) for z,r in profile],m,48)
def stem(name,a,b,r,m):
    v=Vector(b)-Vector(a)
    ob=lathe(name,a,[(0,r*.9),(.01,r),(v.length-.01,r),(v.length,r*.85)],m)
    ob.rotation_euler=v.to_track_quat('Z','Y').to_euler()

slab('Floor_Travertine',(0,0,-.08),(8.4,7.6,.16),stone)
for i in range(28):
    slab(f'Parquet_Board_{i+1:02}',(i*.26-3.55,-.1,.009),(.258,6.85,.018),wood,.002)
slab('Wall_Gallery',(0,3.71,1.63),(8.4,.16,3.26),wall)
slab('Wall_Entry',(-4.13,0,1.63),(.14,7.6,3.26),wall)
slab('Ceiling_Plastershell',(0,0,3.36),(8.4,7.6,.12),wall)
for i in range(29):slab(f'Gallery_Walnut_Reed_{i:02}',(-4+i*.085,3.59,1.61),(.047,.075,3.22),wood)
slab('Cove_Bronze_Lip',(0,3.48,3.13),(8.25,.24,.08),brass)
slab('Cove_Indirect_Emissive',(0,3.46,3.19),(8.2,.09,.025),glow)
for i in range(4):slab(f'Window_Bronze_Mullion_{i}',(4.04,-3.45+2.3*i,1.62),(.09,.055,3.24),brass)
for s,cy in enumerate([-2.58,2.38]):
    verts=[];faces=[]
    for j in range(10):
        for i in range(121):
            u=i/120;v=j/9
            verts.append((3.81+.095*cos(u*pi*18)+.014*sin(v*5+u*6),cy+(u-.5)*(1.65-.22*v),.035+3.16*v+.024*cos(u*pi*18)*(1-v)))
    for j in range(9):
        for i in range(120):
            a=j*121+i;faces.append((a,a+1,a+122,a+121))
    o=mesh(f'Curtain_Pleated_{s+1}',verts,faces,linen)
    for p in o.data.polygons:p.use_smooth=True
pad('Rug_Bound_Wool',(.0,.25,.02),4.85,3.25,.024,rug,.17)
pad('Sofa_Recessed_Plinth',(-.85,.85,.05),2.76,.84,.15,wood,.29,.16)
pad('Sofa_Main',(-.85,.85,.17),3.08,1.03,.33,cloth,.43,.19)
pad('Sofa_Seat',(-.85,.78,.40),2.84,.95,.18,cloth,.44,.19)
pad('Sofa_Crescent_Back',(-.85,1.25,.35),3.05,.35,.53,cloth,.48,-.37)
for s in [-1,1]: pad('Sofa_Arm_'+str(s),(-.85+s*1.38,.91,.35),.34,.85,.38,cloth,.55,angle=-s*.19)
pad('Chair_Swivel_Base',(1.64,.98,.05),.67,.67,.17,brass,1)
pad('Chair_Sage_Seat',(1.64,.98,.21),.97,.93,.33,sage,.67,angle=.58)
back=pad('Chair_Scalloped_Back',(1.45,1.22,.39),1,.29,.53,sage,.54,-.24,.58)
for i,(x,y) in enumerate([(-.49,-.51),(.44,-.43)]):
    lathe(f'Table_Fluted_Foot_{i}',(x,y,.045),[(0,.15),(.02,.18),(.29,.13),(.32,.16)],dark)
pad('Table_Honed_Marble',(-.04,-.47,.35),1.77,.91,.092,stone,.76,angle=-.13)
lathe('Table_Trinket_Dish',(.35,-.42,.443),[(0,.08),(.017,.11),(.055,.14),(.058,.13),(.025,.075)],brass)
def vase(name,pos,s,m):
    lathe(name,pos,[(z*s,r*s) for z,r in [(0,.12),(.03,.15),(.15,.20),(.27,.17),(.34,.09),(.4,.074),(.41,.08),(.412,.062),(.34,.056)]],m)
vase('Table_Bud_Vase',(-.45,-.46,.443),.48,dark)
lathe('Lamp_Floor_Base',(2.65,1.81,.02),[(0,.25),(.028,.26),(.065,.22),(.075,.09)],stone)
stem('Lamp_Floor_Stem',(2.65,1.81,.09),(2.65,1.81,1.51),.022,brass)
lathe('Lamp_Floor_Emissive',(2.65,1.81,1.29),[(0,.29),(.015,.30),(.40,.19),(.414,.18)],glow)
pad('Console_Walnut_Top',(.05,3.17,.76),2.54,.49,.085,wood,.17)
for i in [-1,1]:pad(f'Console_Pier_{i}',(.05+i*.91,3.17,.02),.18,.43,.75,wood,.3)
vase('Console_Stoneware',(-.85,3.16,.845),.97,dark)
for j in range(2):
    slab(f'Shelf_Floating_{j}',(-2.75,3.37,1.05+j*.67),(1.75,.42,.045),wood)
    vase(f'Shelf_Ceramic_{j}',(-3.24+.19*j,3.36,1.073+j*.67),.76+.16*j,stone)
    for k in range(3):slab(f'Shelf_Folio_{j}_{k}',(-2.46,3.36,1.098+j*.67+k*.05),(.40-.025*k,.24,.047),[linen,sage,dark][k])
for j in range(2):
    x=-.45+j*.85
    slab(f'Artwork_Brass_Frame_{j}',(x,3.595,1.98),(.76,.055,1.13),brass)
    slab(f'Artwork_Linen_Ground_{j}',(x,3.555,1.98),(.72,.018,1.09),linen)
    motif=pad(f'Artwork_Relief_{j}',(x,3.54,1.98),.43,.74,.012,[dark,sage][j],.85)
    motif.rotation_euler=(pi/2,.22*(-1)**j,0)
vase('Plant_Courtyard_Pot',(2.99,2.88,.02),1.38,stone)
for j in range(10):
    a=j*2.4;r=.2+.33*random.random();z=1.18+.68*random.random()
    end=(2.99+r*cos(a),2.88+r*sin(a),z)
    stem(f'Plant_Branch_{j}',(2.99,2.88,.41),end,.009,wood)
    for k in range(8):
        f=.4+.6*k/7;u=a+(-1)**k*1.12
        cx=2.99+f*r*cos(a);cy=2.88+f*r*sin(a);cz=.41+f*(z-.41)
        dx=.19*cos(u);dy=.19*sin(u)
        mesh(f'Plant_Olive_Leaf_{j}_{k}',[(cx,cy,cz),(cx+dx*.5-dy*.18,cy+dy*.5+dx*.18,cz+.046),(cx+dx*.48,cy+dy*.48,cz+.061),(cx+dx*.5+dy*.18,cy+dy*.5-dx*.18,cz+.046),(cx+dx,cy+dy,cz+.028)],[(0,2,1),(2,4,1),(0,3,2),(3,4,2)],sage)
def aim(ob,target):ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
for name,pos,target,power,color,size in [('Window dusk',(3.67,-.92,2.68),(-.9,1,.45),520,(1,.81,.63),3),('Entry bounce',(-2,-2.5,2.64),(0,1.5,1),210,(.76,.83,1),3),('Lamp spill',(2.62,1.81,1.35),(2.55,2.7,.35),55,(1,.54,.25),.5),('Cove wash',(0,3.32,3.21),(0,2.8,3.29),100,(1,.70,.42),3)]:
    l=bpy.data.lights.new(name,'AREA');l.energy=power;l.color=color;l.shape='DISK';l.size=size
    o=bpy.data.objects.new(name,l);scene.collection.objects.link(o);o.location=pos;aim(o,target)
cam=bpy.data.cameras.new('Entry lens');o=bpy.data.objects.new('Camera_Entry',cam);scene.collection.objects.link(o)
o.location=(-1.94,-3.52,1.43);aim(o,(.1,1.21,1.22));cam.lens=25;scene.camera=o
scene.render.resolution_x=1280;scene.render.resolution_y=800;scene.render.resolution_percentage=100
scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=True
scene.render.filepath=str(out/'hero-lit.png')
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.overlay.show_overlays=False
        area.spaces.active.shading.color_type='MATERIAL'
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(out/'hero.blend'),copy=True)
models=root/'public/models';models.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(models/'hero.glb'),use_active_scene=True,export_apply=True,export_draco_mesh_compression_enable=True)
