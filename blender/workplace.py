"""Create a three-bay commercial floor from the approved material library."""
import bpy, math, json
from math import sin, cos, pi
from mathutils import Vector
from pathlib import Path

root=Path(__file__).resolve().parents[1]
folder=root/'blender/office'
folder.mkdir(exist_ok=True)
scene=bpy.data.scenes.new('Maison Aurelle - Workplace')
bpy.context.window.scene=scene
scene.unit_settings.system='METRIC'
helpers=(root/'blender/hero/build.py').read_text()
exec(helpers[helpers.index('def mesh'):helpers.index("slab('Floor_Travertine'")].replace('m,64,exp','m,32,exp').replace('],m,48)','],m,20)'))
def finish(name):
    return next(m for m in bpy.data.materials if m.name.startswith(name))
wood,stone,textile,metal,dark,glow,wall,olive=map(finish,['Walnut','Marble','Boucle','Brass','Ceramic','Parchment','Plaster','Velvet'])
slab('Discover_Floor',(0,0,-.09),(17.4,8,.18),stone)
slab('Design_Wall',(0,3.98,1.76),(17.4,.14,3.52),wall)
slab('Roof_Ceiling',(0,0,3.6),(17.4,8,.18),wall)
for i in range(13):
    slab(f'Design_Window_Frame_{i}',(-8.55+i*1.42,-3.95,1.75),(.05,.08,3.5),dark)
for i in range(16):
    slab(f'Design_Louvre_{i}',(-8.55,3.74-i*.25,1.75),(.21,.11,3.5),wood,.026)
for i in range(49):
    slab(f'Design_Flute_{i}',(-8.4+i*.103,3.82,1.75),(.092,.15,3.5),wood,.032)
for x in [-3,3]:
    for i in range(12):
        slab(f'Design_Fin_{x}_{i}',(x,3.7-i*.235,1.75),(.17,.075,3.5),wood,.022)
    slab(f'Design_Pier_{x}',(x,-3.5,1.75),(.36,.8,3.5),stone,.06)
for x in [-6,0,6]:
    for j in [-1,1]:
        slab(f'Deliver_Recess_{x}_{j}',(x,j*1.75,3.48),(4.8,.034,.03),glow)
    slab(f'Design_Base_{x}',(x,3.86,.075),(5.9,.09,.15),metal)
pad('Craft_Reception_Base',(-5.93,.7,.03),3.65,.88,.97,stone,.23)
pad('Deliver_Reception_Toe',(-5.93,.7,.002),3.55,.83,.055,glow,.23)
pad('Craft_Reception_Cap',(-5.93,.7,1),3.7,.90,.043,stone,.24)
for j in range(3):
    x=-6.6+j*.7
    lathe(f'Design_Emblem_{j}',(x,3.68,2),[(0,.08),(.03,.27),(.055,.28),(.08,.23)],metal).rotation_euler.x=pi/2
lathe('Craft_Flower_Pot',(-4.55,.6,1.04),[(0,.13),(.12,.18),(.32,.085),(.37,.09)],metal)
for j in range(10):
    theta=j*2.4
    x=-4.55+.32*cos(theta);y=.6+.24*sin(theta)
    stem(f'Craft_Spray_{j}',(-4.55,.6,1.33),(x,y,1.76+.2*sin(j)),.005,dark)
    pad(f'Craft_Leaf_{j}',(x,y,1.76+.2*sin(j)),.2,.064,.022,olive,.95,angle=theta)
def chair(x,y,angle,index):
    pad(f'Craft_Seat_{index}',(x,y,.43),.56,.53,.115,olive,.52,angle=angle)
    pad(f'Craft_Back_{index}',(x-.22*sin(angle),y+.22*cos(angle),.48),.57,.13,.47,olive,.47,-.084,angle)
    lathe(f'Craft_Swivel_{index}',(x,y,0),[(0,.2),(.025,.23),(.065,.12),(.096,.032),(.41,.032),(.44,.13)],dark)
pad('Craft_Conference_Oval',(0,.4,.73),3.92,1.46,.08,wood,.60)
for x in [-1.12,1.12]:
    lathe('Craft_Trumpet_'+str(x),(x,.4,0),[(0,.32),(.045,.36),(.25,.18),(.68,.145),(.74,.29)],metal)
    stem('Deliver_Drop_'+str(x),(x,.4,2.09),(x,.4,3.49),.008,dark)
slab('Deliver_Bar',(0,.4,2.095),(3.36,.068,.065),glow)
for j in range(8):
    chair(-1.41+(j%4)*.94,.4+(1 if j<4 else -1),0 if j<4 else pi,j)
slab('Craft_Display',(0,3.85,1.73),(2.54,.09,1.43),dark,.044)
for row in range(2):
    y=row*2.1-.13
    slab('Craft_Bench_'+str(row),(5.97,y,.742),(4.16,.76,.068),wood,.025)
    for x in [4.08,7.86]:
        slab('Craft_Support_'+str((row,x)),(x,y,.37),(.086,.66,.74),metal)
    for j in range(3):
        x=4.68+j*1.31
        chair(x,y-.66,pi,8+row*3+j)
        slab('Craft_Screen_'+str((row,j)),(x,y+.15,1.15),(.74,.046,.43),dark,.018)
        stem('Craft_Riser_'+str((row,j)),(x,y+.15,.77),(x,y+.15,1.11),.023,metal)
        pad('Craft_Keyboard_'+str((row,j)),(x,y-.14,.779),.41,.14,.025,dark,.22)
# Batch by finish and assembly stage for the web scene.
from collections import defaultdict
buckets=defaultdict(list)
for ob in scene.objects:
    buckets[(ob.name.split('_')[0],ob.active_material.name)].append(ob)
for (stage,mat),obs in buckets.items():
    bpy.ops.object.select_all(action='DESELECT')
    for ob in obs:ob.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]
    bpy.ops.object.convert(target='MESH')
    if len(obs)>1:bpy.ops.object.join()
    obj=bpy.context.object
    obj.name=stage+'_'+mat.split(' ')[0]
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.data.libraries.write(str(folder/'office.blend'),{scene},compress=True,fake_user=True)
(folder/'texture-sources.json').write_text((root/'blender/hero/texture-sources.json').read_text())
bpy.ops.export_scene.gltf(filepath=str(root/'public/models/office.glb'),use_active_scene=True,export_apply=True,export_draco_mesh_compression_enable=True)
