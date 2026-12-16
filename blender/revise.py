"""Revise an existing chapter. Run in Blender with the chapter slug after --."""
import bpy, math, json, sys
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
import numpy as np

root=Path(__file__).resolve().parents[1]
group=sys.argv[-1]
out=root/'blender'/group
scene=next(s for s in bpy.data.scenes if s.name.startswith('Maison Aurelle'))
bpy.context.window.scene=scene
materials={slot.material for ob in scene.objects if ob.type=='MESH' for slot in ob.material_slots if slot.material}
spec={'Walnut':('natural_walnut_veneer',2048),'Marble':('marble_01',2048),'Plaster':('white_plaster_02',2048),'Boucle':('fabric_pattern_07',2048),'Linen':('fabric_pattern_07',2048 if group=='bedroom' else 1024),'Velvet':('fabric_pattern_07',1024),'Wool':('fabric_pattern_07',1024),'Brass':('metal_plate_02',1024),'Terrazzo':('terrazzo_tiles',1024),'Parchment':('fabric_pattern_07',1024),'Ceramic':('white_plaster_02',1024),'Glass':('metal_plate_02',1024)}
records={}
def texture(source,channel,size):
    name=f'{source}__{channel}__{size}'
    image=bpy.data.images.get(name)
    if image:return image
    path=root/'blender/scans'/source/(('undyed' if source=='fabric_pattern_07' and channel=='diffuse' else channel)+'.jpg')
    image=bpy.data.images.load(str(path),check_existing=False);image.name=name
    if channel!='diffuse':image.colorspace_settings.name='Non-Color'
    if tuple(image.size)!=(size,size):image.scale(size,size)
    image.pack()
    return image
for m in materials:
    family=m.name.split(' |')[0]
    source,size=spec[family]
    if group=='maquette':size=1024
    nt=m.node_tree
    bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    records[m.name]={'source':'Poly Haven','asset':source,'url':'https://polyhaven.com/a/'+source,'resolution':size,'channels':{'albedo':'col_1' if source=='fabric_pattern_07' else 'Diffuse','roughness':'Rough','normal':'nor_gl','occlusion':'AO'}}
    if source=='fabric_pattern_07':records[m.name]['albedoProcessing']='Scan luminance high-pass over neutral yarn; original check dye removed'
    for n in nt.nodes:
        if n.type!='TEX_IMAGE':continue
        target=n.outputs['Color'].links[0].to_socket
        channel={'Base Color':'diffuse','Roughness':'rough','Color':'nor_gl','Occlusion':'ao'}[target.name]
        n.image=texture(source,channel,size)
        if channel=='diffuse' and family in ('Brass','Ceramic','Velvet','Wool','Linen','Boucle','Glass','Parchment'):
            tint={'Brass':(.88,.50,.19),'Ceramic':(.12,.061,.034),'Velvet':(.29,.38,.16),'Wool':(.65,.50,.34),'Linen':(.94,.83,.67),'Boucle':(.98,.89,.71),'Glass':(.9,.99,.94),'Parchment':(.98,.83,.54)}[family]
            mix=nt.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
            mix.inputs[2].default_value=(*tint,1);nt.links.new(n.outputs['Color'],mix.inputs[1]);nt.links.new(mix.outputs[0],bs.inputs['Base Color'])
            records[m.name]['linearTint']=tint
        if family=='Glass' and channel=='nor_gl':target.node.inputs['Strength'].default_value=.009
    if family=='Brass':records[m.name]['finish']='Brass-coloured metal plate scan; alloy unverified'

def tube(name,paths,radius,material):
    curve=bpy.data.curves.new(name,'CURVE');curve.dimensions='3D';curve.bevel_depth=radius;curve.bevel_resolution=1
    for pts in paths:
        sp=curve.splines.new('POLY');sp.points.add(len(pts)-1)
        for pt,co in zip(sp.points,pts):pt.co=(*co,1)
    ob=bpy.data.objects.new(name,curve);scene.collection.objects.link(ob);curve.materials.append(material)
    bpy.context.view_layer.objects.active=ob;ob.select_set(True);bpy.ops.object.convert(target='MESH');ob.select_set(False)

if group=='hero':
    couch=scene.objects['Sofa_Seat']
    def seam(t):
        u=math.copysign(abs(cos(t))**.44,cos(t));v=math.copysign(abs(sin(t))**.44,sin(t))
        return (-.85+1.42*.967*u,.78+.475*.967*v+.19*u*u,.552+.0018*sin(9*t))
    tube('Sofa_Seat_Welt',[[seam(i*2*pi/512) for i in range(513)]],.006,couch.active_material)
    pts=[Vector(seam(i*2*pi/2400)) for i in range(2401)]
    stitches=[];distance=0
    for a,b in zip(pts,pts[1:]):
        distance+=(b-a).length
        if distance>.017:
            d=(b-a).normalized()*.0037;lift=Vector((0,0,.006))
            stitches.append([a-d+lift,a+d+lift]);distance=0
    tube('Sofa_Saddle_Stitches',stitches,.00145,couch.active_material)
    for ob in list(scene.objects):
        if ob.name.startswith('Sofa_'):
            if ob.name.startswith(('Sofa_Arm','Sofa_Crescent','Sofa_Main','Sofa_Seat')) and 'Welt' not in ob.name:
                for vert in ob.data.vertices:
                    x,y,z=vert.co
                    vert.co.y+=.007*sin(31*x+13*z)*cos(4*x)*sin(z*14)
                    vert.co.z+=.005*cos(15*x+.8*sin(6*x))*sin(11*y)
        elif ob.name.startswith('Curtain_Pleated'):
            for vert in ob.data.vertices:
                x,y,z=vert.co;v=max(0,min(1,z/3.22))
                vert.co.x+=.056*(1-v)**1.5*sin(y*11+2.3*z)+.027*sin(y*19-z)*sin(pi*v)
                vert.co.y+=.075*sin(pi*v)*cos(3*y)
            mod=ob.modifiers.new('Rounded cloth ridges','SUBSURF');mod.levels=1;mod.render_levels=1
        elif ob.name.startswith('Plant_Olive_Leaf'):
            for v in ob.data.vertices:v.co.z+=.015*sin(8*v.co.x+5*v.co.y)
            mod=ob.modifiers.new('Blade taper','SUBSURF');mod.levels=1
            mod=ob.modifiers.new('Leaf thickness','SOLIDIFY');mod.thickness=.0015
        elif ob.name.startswith('Gallery_Walnut_Reed'):
            bevel=ob.modifiers.get('Machined edge');bevel.width=.021;bevel.segments=5
    for ob in scene.objects:
        if ob.name.startswith('Parquet_Board'):
            for loop in ob.data.uv_layers.active.data:loop.uv=(loop.uv.y*.35+ob.location.x*.17,loop.uv.x*.65)
    # Gently rake the upholstery from the garden side and retain a cool shadow fill.
    scene.objects['Window dusk'].data.energy=400
    scene.objects['Entry bounce'].data.energy=110
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.render.resolution_x=1280;scene.render.resolution_y=800;scene.render.resolution_percentage=100
scene.camera.data.lens=24 if group=='hero' else scene.camera.data.lens
bpy.context.preferences.filepaths.save_version=0
scene.render.filepath=str(out/'wide.png')
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(out/(group+'-revision.blend')))
bpy.ops.export_scene.gltf(filepath=str(root/'public/models'/(group+'.glb')),use_active_scene=True,export_apply=True,export_draco_mesh_compression_enable=True)
(out/'texture-sources.json').write_text(json.dumps(records,indent=2))
bpy.ops.render.render(write_still=True)
eye,target,lens={'hero':((-.08,-1.38,1.13),(-1.50,.72,.55),50),'lab':((.12,-.73,.62),(-.27,.05,.16),39),'kitchen':((-3.02,-1.43,1.29),(-1.64,.3,.88),38),'bedroom':((1.24,-1.75,1.05),(.29,-.15,.63),42),'maquette':((-.80,-.85,.70),(-.31,.06,.12),45)}[group]
scene.camera.location=eye;scene.camera.rotation_euler=(Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler();scene.camera.data.lens=lens
scene.render.filepath=str(out/'close.png');bpy.ops.render.render(write_still=True)
