import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const group=process.argv[3] || 'hero';
const file='public/models/'+group+'.glb';
const src=fs.readFileSync(file);
const jsonLength=src.readUInt32LE(12);
const doc=JSON.parse(src.subarray(20,20+jsonLength));
const bin=src.subarray(28+jsonLength);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'aurelle-'));
const encoder=process.argv[2];
const blocks=doc.bufferViews.map(v=>bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength));
const srgb=new Set(doc.materials.map(m=>m.pbrMetallicRoughness.baseColorTexture.index));
const images=[];
for(const [i,img] of doc.images.entries()){
  const filename=path.join(temp,'texture'+i+(img.mimeType==='image/jpeg'?'.jpg':'.png'));
  fs.writeFileSync(filename,blocks[img.bufferView]);
  const color=doc.textures.some((t,j)=>t.source===i && srgb.has(j));
  const output=path.join(temp,i+'.ktx2');
  execFileSync(encoder,['-ktx2','-mipmap','-q','32','-max_threads','4',...(color?[]:['-linear']),'-file',filename,'-output_file',output],{stdio:'pipe'});
  const bytes=fs.readFileSync(output);
  images.push({name:img.name,width:bytes.readUInt32LE(20),height:bytes.readUInt32LE(24)});
  blocks[img.bufferView]=bytes;
  img.mimeType='image/ktx2';
}
for(const t of doc.textures){t.extensions={...t.extensions,KHR_texture_basisu:{source:t.source}};delete t.source;}
for(const k of ['extensionsRequired','extensionsUsed'])doc[k].push('KHR_texture_basisu');
let offset=0;
const packed=[];
blocks.forEach((b,i)=>{doc.bufferViews[i].byteOffset=offset;doc.bufferViews[i].byteLength=b.length;
  const pad=Buffer.alloc((4-b.length%4)%4);packed.push(b,pad);offset+=b.length+pad.length;});
doc.buffers[0].byteLength=offset;
const json=Buffer.from(JSON.stringify(doc));
const padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const header=Buffer.alloc(20),chunk=Buffer.alloc(8);
header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+padded.length+offset,8);
header.writeUInt32LE(padded.length,12);header.write('JSON',16);chunk.writeUInt32LE(offset);chunk.write('BIN',4);
const final=Buffer.concat([header,padded,chunk,...packed]);
const models=doc.nodes.filter(n=>n.mesh!==undefined).map(n=>({name:n.name,triangles:doc.meshes[n.mesh].primitives.reduce((sum,p)=>sum+doc.accessors[p.indices].count/3,0)}));
const manifest={file,bytes:final.length,triangles:models.reduce((n,m)=>n+m.triangles,0),meshes:models.length,materials:doc.materials.length,images,models};
const provenance=JSON.parse(fs.readFileSync('blender/'+group+'/texture-sources.json','utf8'));
manifest.materialSlots=doc.materials.map(m=>({name:m.name,...provenance[m.name],textures:Object.fromEntries(Object.entries({albedo:m.pbrMetallicRoughness.baseColorTexture,roughness:m.pbrMetallicRoughness.metallicRoughnessTexture,normal:m.normalTexture,occlusion:m.occlusionTexture}).map(([k,t])=>[k,images[doc.textures[t.index].extensions.KHR_texture_basisu.source].name]))}));
if(['hero','kitchen','bedroom'].includes(group))manifest.architecturalAO={file:group+'.ao.png',size:[2048,2048],source:'procedural-baked: ray-traced in Blender from room geometry',projection:group+'.ao.json'};
fs.writeFileSync(file,final);fs.writeFileSync('public/models/'+group+'.manifest.json',JSON.stringify(manifest,null,2));
console.log({bytes:manifest.bytes,triangles:manifest.triangles,meshes:models.length,materials:manifest.materials,sizes:images.reduce((s,i)=>(s[i.width]=(s[i.width]||0)+1,s),{})});
