"""Capture CLI stdout and audit the exact GLBs associated with the review."""
import json, struct, hashlib, subprocess, sys
from pathlib import Path
from PIL import Image

root=Path(__file__).resolve().parents[1]
files=root/'public/models'
report=[]
for scene in ('hero','lab','kitchen','bedroom','maquette'):
    p=files/(scene+'.glb')
    raw=p.read_bytes()
    doc=json.loads(raw[20:20+struct.unpack_from('<I',raw,12)[0]])
    manifest=json.loads((files/(scene+'.manifest.json')).read_text())
    assert len(raw)==manifest['bytes']<8_000_000
    assert {'KHR_texture_basisu','KHR_draco_mesh_compression'}<=set(doc['extensionsRequired'])
    assert all(im['mimeType']=='image/ktx2' for im in doc['images'])
    assert all(im['width']==im['height'] and im['width'] in (512,1024,2048) for im in manifest['images'])
    assert all(m.get('asset') for m in manifest['materialSlots'])
    for view in ('wide','close'):
        with Image.open(root/'blender'/scene/(view+'.png')) as im:assert im.size==(1280,800)
    if 'architecturalAO' in manifest:
        with Image.open(files/(scene+'.ao.png')) as im:assert im.size==(2048,2048)
    proc=subprocess.run(['node',sys.argv[1],'inspect',str(p)],capture_output=True,encoding='utf8',check=True)
    report.extend([f'$ gltf-transform inspect {p.name}',f'SHA256 {hashlib.sha256(raw).hexdigest()}',proc.stdout,proc.stderr])
    print(scene,len(raw),manifest['triangles'],manifest['materials'],flush=True)
(root/'blender/gltf-inspect.txt').write_text('\n'.join(report),encoding='utf8')
