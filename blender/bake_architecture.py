"""Bake static room-shell ambient visibility into projected AO atlases."""
import bpy, json, math, os, sys
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path

root=Path(__file__).resolve().parents[1]
group=sys.argv[-1]
scene=next(s for s in bpy.data.scenes if s.name.startswith('Maison Aurelle -'))
if group=='hero': scene=bpy.data.scenes['Maison Aurelle - Salon']
bpy.context.window.scene=scene
dg=bpy.context.evaluated_depsgraph_get()
vs=[];faces=[]
for ob in scene.objects:
    if ob.type!='MESH':continue
    evaluated=ob.evaluated_get(dg)
    me=evaluated.to_mesh();base=len(vs)
    vs.extend(evaluated.matrix_world@v.co for v in me.vertices)
    faces.extend(tuple(base+i for i in p.vertices) for p in me.polygons)
    evaluated.to_mesh_clear()
bvh=BVHTree.FromPolygons(vs,faces)
shell=[o for o in scene.objects if o.name.startswith(('Wall_','Floor_','Ceiling_','Parquet_Board'))]
# Split the atlas by surface area so narrow parquet boards have proportional texel density.
entries=[]
for ob in shell:
    bounds=np.array([list(ob.matrix_world@Vector(v)) for v in ob.bound_box])
    lo,hi=bounds.min(0),bounds.max(0);span=hi-lo
    axis=int(np.argmin(span));axes=[k for k in range(3) if k!=axis]
    sign=-1 if ('Ceiling' in ob.name or (axis==1 and ob.location.y>0)) else 1
    entries.append((ob,lo,hi,axis,axes,sign,float(np.prod(span[axes]))))
size=2048
pixels=np.ones((size,size,4),np.float32)
weights=sum(e[-1] for e in entries)
y0=0;meta={}
for idx,(ob,lo,hi,axis,axes,sign,weight) in enumerate(entries):
    y1=min(size-2*(len(entries)-idx-1),y0+max(2,round(size*weight/weights))) if idx<len(entries)-1 else size
    normal=Vector([sign if k==axis else 0 for k in range(3)])
    # Eight cosine-weighted rays per cell; closest blocking surfaces contribute most.
    directions=[]
    for i in range(8):
        r=math.sqrt((i+.5)/8);t=i*2.399963
        d=normal*math.sqrt(1-r*r);d[axes[0]]=r*math.cos(t);d[axes[1]]=r*math.sin(t)
        directions.append(d)
    for y in range(y0,y1,2):
        for x in range(0,size,2):
            p=Vector(lo);p[axis]=(hi[axis] if sign>0 else lo[axis])+sign*.002
            p[axes[0]]+=(hi-lo)[axes[0]]*(x+1)/size
            p[axes[1]]+=(hi-lo)[axes[1]]*(y-y0+1)/(y1-y0)
            hits=[bvh.ray_cast(p,d,.8)[3] for d in directions]
            ao=1-sum((1-h/.8) for h in hits if h is not None)/8
            pixels[y:min(y+2,y1),x:x+2,:3]=ao
    meta[ob.name]={'blenderWorldMin':lo.tolist(),'blenderWorldMax':hi.tolist(),'projectionAxes':axes,'normalAxis':axis,'normalSign':sign,'uvRect':[0,y0/size,1,y1/size]}
    y0=y1
directory=root/'public/models'
img=bpy.data.images.new(group+' static architectural AO',size,size,alpha=False)
img.colorspace_settings.name='Non-Color';img.pixels.foreach_set(pixels.ravel())
img.filepath_raw=str(directory/(group+'.ao.png'));img.file_format='PNG';img.save()
(directory/(group+'.ao.json')).write_text(json.dumps({'atlas':group+'.ao.png','size':[size,size],'projection':'Convert glTF world (x,y,z) to Blender (x,-z,y); normalize selected axes by bounds and remap into uvRect. Apply only to inward-facing plane.','surfaces':meta},indent=2))
print(group,len(meta),'baked shell surfaces')
