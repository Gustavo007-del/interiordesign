from pathlib import Path
import bpy

base=Path(r'C:/Users/91906/Desktop/interiordesign')
source=(base/'blender/hero/build.py').read_text(encoding='utf8')
exec(source[:source.index("slab('Floor_Travertine'")])
scene.name='Maison Aurelle - '+chapter
glass=finish('Glass | clear green edge',(.84,.95,.90),.085)
shader=next(n for n in glass.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
shader.inputs['Transmission Weight'].default_value=.97
shader.inputs['IOR'].default_value=1.5
def fabric(name,x,y,z,w,d,m,drop=0,fold=.018):
    nx,ny=(40,30) if chapter=='lab' else (56,44)
    verts=[];faces=[]
    for j in range(ny+1):
        v=j/ny
        for i in range(nx+1):
            u=i/nx
            edge=max(0,(abs(2*u-1)-.84)/.16,(.10-v)/.1)
            xx=(u-.5)*w
            if drop:xx=math.copysign(min(abs(xx),w*.42)+max(0,abs(xx)-w*.42)*.35,xx)
            verts.append((x+xx,y+(v-.5)*d,z-drop*edge**1.4+fold*(sin(32*u+4*v+sin(v*7))+.52*sin(43*v+3*u))*(.4+edge)))
    for j in range(ny):
        for i in range(nx):
            a=j*(nx+1)+i;faces.append((a,a+1,a+nx+2,a+nx+1))
    ob=mesh(name,verts,faces,m)
    for p in ob.data.polygons:p.use_smooth=True
    mod=ob.modifiers.new('Hem thickness','SOLIDIFY');mod.thickness=.004
    return ob
def room():
    slab('Floor_Oak',(0,0,-.065),(7,6,.13),wood)
    slab('Wall_Polished_Plaster',(0,2.96,1.55),(7,.08,3.1),wall)
    slab('Wall_Entry_Return',(-3.46,.0,1.55),(.08,6,3.1),wall)
def tumbler(name,x,y,z):
    return lathe(name,(x,y,z),[(0,.043),(.009,.048),(.105,.052),(.11,.05),(.11,.047),(.012,.042)],glass)
def lab():
    terrazzo=finish('Terrazzo | shell and chalk',(.58,.49,.38),.43)
    nodes=terrazzo.node_tree.nodes
    img=next(n.image for n in nodes if n.type=='TEX_IMAGE' and '.diffuse' in n.image.name)
    a=np.empty((256,256,4),np.float32);img.pixels.foreach_get(a.ravel())
    rng=np.random.default_rng(916)
    yy,xx=np.mgrid[:256,:256]
    for k in range(1000):
        x,y=rng.integers(256,size=2);r=rng.uniform(.8,4);sk=rng.uniform(-1,1)
        mask=abs(xx-x+sk*(yy-y))/r+abs(yy-y)/(r*.72)<1
        a[mask,:3]=[(.18,.14,.12),(.85,.77,.65),(.50,.30,.20)][k%3]
    img.pixels.foreach_set(a.ravel());img.pack()
    for i,(label,m) in enumerate([('Marble',stone),('Walnut',wood),('Brass',brass),('Velvet',sage),('Linen',linen),('Terrazzo',terrazzo),('Glass',glass)]):
        x=(i%4-1.5)*.52+(.25 if i>=4 else 0);y=(0 if i<4 else .50);z=.14+.05*cos(i)
        if i in (3,4):fabric('Sample_'+label,x,y,z,.43,.33,m,.055)
        elif i in (2,6):lathe('Sample_'+label,(x,y,z),[(0,.16),(.012,.18),(.065,.18),(.078,.164),(.078,.085),(.06,.077),(.01,.075)],m)
        else:pad('Sample_'+label,(x,y,z),.42,.31,.065,m,.25,angle=.09*(-1)**i)
    return (1.02,-2.35,1.8),(0,.20,.16)
def kitchen():
    room()
    for i in range(8):
        x=-2.88+.72*i
        slab('Cabinet_Front_%02d'%i,(x,2.42,.45),(.70,.65,.84),wood)
        slab('Cabinet_Finger_Pull_%02d'%i,(x,2.087,.80),(.38,.022,.018),brass)
    slab('Counter_Back_Run',(-.36,2.42,.91),(5.8,.74,.075),stone)
    slab('Backsplash_Honed_Slab',(-.36,2.88,1.26),(5.8,.06,.67),stone)
    pad('Island_Reeded_Core',(-1.10,.54,.05),2.62,1.06,.84,wood,.17)
    for j in range(39):slab('Island_Reed_%02d'%j,(-2.34+j*.065,-.002,.48),(.034,.055,.76),wood)
    slab('Island_Waterfall_Top',(-1.10,.54,.94),(2.86,1.18,.084),stone,.018)
    for s in [-1,1]:slab('Waterfall_Return_'+str(s),(-1.10+s*1.392,.54,.46),(.076,1.18,.92),stone,.015)
    for i,x in enumerate([-1.87,-.43]):
        stem('Pendant_Cable_'+str(i),(x,.54,2.12),(x,.54,3.08),.006,dark)
        lathe('Pendant_Brushed_Brass_'+str(i),(x,.54,1.87),[(0,.21),(.018,.22),(.08,.18),(.19,.09),(.25,.036)],brass)
        pad('Pendant_Diffuser_'+str(i),(x,.54,1.865),.394,.394,.012,glow,1)
    pad('Dining_Table_Oval',(1.75,-.30,.72),1.23,2.18,.065,wood,.76)
    for y in [-.86,.27]:lathe('Dining_Pedestal_'+str(y),(1.75,y,0),[(0,.225),(.035,.24),(.63,.12),(.72,.23)],wood)
    for j in range(6):
        t=j*pi/3;cx=1.75+.79*cos(t);cy=-.3+1.22*sin(t)
        pad('Dining_Chair_Seat_'+str(j),(cx,cy,.44),.48,.48,.09,cloth,.52)
        pad('Dining_Chair_Back_'+str(j),(cx+.19*cos(t),cy+.19*sin(t),.50),.51,.098,.32,wood,.57,-.06,t+pi/2)
        for k in range(4):
            a=t+k*pi/2;stem(f'Chair_{j}_Leg_{k}',(cx+.22*cos(a),cy+.22*sin(a),0),(cx+.14*cos(a),cy+.14*sin(a),.45),.022,wood)
        tumbler('Glassware_'+str(j),1.75+.37*cos(t),-.30+.68*sin(t),.785)
    return (4.3,-6.3,2.78),(-.15,.45,1.1)
def bedroom():
    room()
    pad('Rug_Handloom',(0,.05,.005),3.65,3.84,.03,rug,.18)
    pad('Bed_Walnut_Base',(0,.38,.08),2.16,2.40,.31,wood,.21)
    pad('Mattress_Linen',(0,.38,.36),2.10,2.34,.24,linen,.21)
    for j in range(9):
        x=(j-4)*.275
        pad('Headboard_Channel_'+str(j),(x,1.62,.21),.30,.18,1.17+.23*cos(x*1.95),cloth,.58)
    fabric('Bed_Linen_Duvet',0,.07,.66,2.45,1.96,linen,.31,.025)
    fabric('Bed_Olive_Coverlet',0,-.51,.705,2.48,.57,sage,.32,.014)
    for s in [-1,1]:
        pad('Pillow_Linen_'+str(s),(s*.52,1.18,.58),.94,.54,.18,linen,.44,angle=s*.06)
        lathe('Nightstand_Turned_Base_'+str(s),(s*1.68,1.33,.02),[(0,.28),(.04,.30),(.15,.23),(.32,.14),(.45,.22),(.48,.29)],wood)
        pad('Nightstand_Stone_Top_'+str(s),(s*1.68,1.33,.50),.74,.68,.052,stone,.69)
        stem('Sconce_Brass_Arm_'+str(s),(s*1.68,2.89,1.65),(s*1.68,2.50,1.65),.023,brass)
        lathe('Sconce_Alabaster_'+str(s),(s*1.68,2.52,1.33),[(0,.09),(.04,.12),(.31,.12),(.34,.09)],glow)
    for j in range(4):slab('Window_Mullion_'+str(j),(3.44,-2.8+j*1.82,1.5),(.07,.05,3),brass)
    for j in range(2):
        vs=[];fs=[]
        for k in range(7):
            for i in range(97):
                u=i/96;vs.append((3.29+.075*cos(u*14*pi),-2.1+j*3.36+1.3*u,.045+k*.49+.015*cos(u*14*pi)))
        for k in range(6):
            for i in range(96):
                a=k*97+i;fs.append((a,a+1,a+98,a+97))
        ob=mesh('Window_Sheer_'+str(j),vs,fs,linen)
        for p in ob.data.polygons:p.use_smooth=True
    return (2.58,-4.28,1.65),(0,.72,1.00)
def maquette():
    pad('Discover_Cutaway_Plinth',(0,0,0),1.62,1.04,.042,wood,.12)
    slab('Discover_Floor_Plan',(0,0,.049),(1.52,.95,.014),stone,.003)
    for j,(x,y,w,d) in enumerate([(0,.45,1.48,.024),(-.73,0,.024,.91),(.73,.16,.024,.61),(.12,.31,.022,.27),(.12,-.26,.022,.33),(.43,.04,.56,.022)]):
        slab('Design_Wall_%02d'%j,(x,y,.16),(w,d,.21),wall,.003)
    pad('Craft_Salon_Sofa',(-.4,.20,.061),.42,.17,.052,cloth,.39,.028)
    pad('Craft_Salon_Curved_Back',(-.4,.254,.09),.42,.052,.067,cloth,.48,-.053)
    pad('Craft_Salon_Rug',(-.40,-.042,.057),.52,.28,.005,rug,.22)
    pad('Craft_Salon_Table',(-.40,-.03,.079),.23,.105,.029,stone,.76)
    pad('Craft_Salon_Armchair',(-.1,.08,.061),.135,.15,.08,sage,.52)
    pad('Craft_Bed_Frame',(.44,.28,.06),.29,.26,.07,wood,.25)
    pad('Craft_Bed_Quilt',(.44,.27,.121),.29,.25,.023,linen,.34)
    pad('Craft_Bed_Pillows',(.44,.36,.141),.24,.058,.016,cloth,.54)
    slab('Craft_Kitchen_Island',(.57,-.15,.115),(.23,.12,.115),stone,.005)
    pad('Craft_Dining_Table',(.31,-.27,.12),.18,.12,.018,wood,.75)
    for i in range(4):
        a=i*pi/2;pad('Craft_Dining_Chair_'+str(i),(.31+.11*cos(a),-.27+.09*sin(a),.065),.060,.065,.048,sage,.55)
    for j,x in enumerate([-.52,-.23,.36,.57]):
        lathe('Deliver_Luminaire_'+str(j),(x,.427,.212),[(0,.012),(.004,.014),(.022,.012)],glow)
    return (1.12,-1.8,1.42),(0,0,.09)

eye,target=globals()[chapter]()
directory=base/'blender'/chapter;directory.mkdir(exist_ok=True)
cam=bpy.data.cameras.new(chapter+' review lens')
camera=bpy.data.objects.new('Review_Camera',cam);scene.collection.objects.link(camera)
camera.location=eye;camera.rotation_euler=(Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
cam.lens=36;scene.camera=camera
distance=(Vector(target)-Vector(eye)).length
for j,(offset,energy,color) in enumerate([((-.55,-.6,.9),65,(1,.84,.67)),((.7,.1,.55),45,(.81,.9,1))]):
    light=bpy.data.lights.new('Review_Softbox_'+str(j),'AREA');light.energy=energy*distance**2;light.color=color;light.size=distance*.45
    obj=bpy.data.objects.new(light.name,light);scene.collection.objects.link(obj);obj.location=Vector(target)+Vector(offset)*distance
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
scene.render.resolution_x=1080;scene.render.resolution_y=720;scene.render.resolution_percentage=100
scene.render.engine='CYCLES';scene.cycles.samples=10;scene.cycles.use_denoising=True
scene.display.shading.color_type='MATERIAL';scene.display.shading.show_cavity=True
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':area.spaces.active.region_3d.view_perspective='CAMERA'
scene.render.filepath=str(directory/'viewport.png')
bpy.ops.render.opengl(write_still=True,view_context=False)
bpy.ops.file.pack_all()
bpy.data.libraries.write(str(directory/(chapter+'.blend')),{scene},fake_user=True,compress=True)
bpy.ops.export_scene.gltf(filepath=str(base/'public/models'/(chapter+'.glb')),use_active_scene=True,export_apply=True,export_draco_mesh_compression_enable=True)
