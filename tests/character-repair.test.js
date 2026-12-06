import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
function glb(name){const b=readFileSync(new URL('../Assets/Sprites/3D/'+name,import.meta.url));assert.equal(b.readUInt32LE(8),b.length);const n=b.readUInt32LE(12);return {json:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n)};}
test('repair candidate preserves all animations and textures and writes proposed weights',()=>{
 const original=glb('model-animated.glb'),fixed=glb('model-animated-repair-candidate.glb');
 const report=JSON.parse(readFileSync(new URL('../Assets/Sprites/3D/repair-report.json',import.meta.url)));
 assert.deepEqual(fixed.json.animations,original.json.animations);
 assert.deepEqual(fixed.json.skins,original.json.skins);
 assert.deepEqual(fixed.json.images,original.json.images);
 for(const image of original.json.images){const view=original.json.bufferViews[image.bufferView];assert.deepEqual(fixed.bin.subarray(view.byteOffset,view.byteOffset+view.byteLength),original.bin.subarray(view.byteOffset,view.byteOffset+view.byteLength));}
 const p=fixed.json.meshes[0].primitives[0];assert.equal(fixed.json.accessors[p.indices].count,(report.originalFaces-report.removedFaces)*3);
 for(const edit of report.weightEdits){for(const attr of ['JOINTS_0','WEIGHTS_0']){const a=fixed.json.accessors[p.attributes[attr]],v=fixed.json.bufferViews[a.bufferView],bytes={5121:1,5123:2,5126:4}[a.componentType],off=(v.byteOffset||0)+(a.byteOffset||0)+edit.vertex*(v.byteStride||4*bytes);for(let k=0;k<4;k++){const value=a.componentType===5126?fixed.bin.readFloatLE(off+k*bytes):a.componentType===5123?fixed.bin.readUInt16LE(off+k*bytes):fixed.bin.readUInt8(off+k);assert.equal(value,k===0?(attr==='JOINTS_0'?edit.joint:1):0);}}}
});
