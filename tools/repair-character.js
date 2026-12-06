import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
try {
const gltf=await new GLTFLoader().loadAsync('../Assets/Sprites/3D/model-animated.glb');
const model=gltf.scene,mixer=new THREE.AnimationMixer(model),root=model.getObjectByName('spine');
const meshes=[];model.traverse(o=>{if(o.isSkinnedMesh){meshes.push(o);o.frustumCulled=false;}});
if(meshes.length!==1)throw Error('Repair currently expects a single skinned mesh');
const mesh=meshes[0],geometry=mesh.geometry,index=geometry.index,positions=geometry.attributes.position;
const originalIndices=Array.from(index.array),base=Array.from({length:positions.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(positions,i));
let current;
function select(clip){mixer.stopAllAction();current=mixer.clipAction(clip);current.play();}
function pose(t){model.position.set(0,0,0);mixer.setTime(t);model.updateMatrixWorld(true);const p=root.getWorldPosition(new THREE.Vector3());model.position.x=-p.x;model.position.z=-p.z;model.updateMatrixWorld(true);mesh.skeleton.update();}
const deformed=base.map(()=>new THREE.Vector3()),bad=new Set(),clipStats=[];
const skinIndices=geometry.attributes.skinIndex,weights=geometry.attributes.skinWeight;
const dominant=base.map((_,i)=>{let slot=0;for(let k=1;k<4;k++)if(weights.getComponent(i,k)>weights.getComponent(i,slot))slot=k;return mesh.skeleton.bones[skinIndices.getComponent(i,slot)].name;});
const influences={};let maxStretch=0;
for(const clip of gltf.animations){select(clip);const clipBad=new Set();for(let s=0;s<=30;s++){pose(clip.duration*s/30*.9999);for(let i=0;i<positions.count;i++)mesh.getVertexPosition(i,deformed[i]);for(let f=0;f<index.count;f+=3){const ids=[originalIndices[f],originalIndices[f+1],originalIndices[f+2]];let broken=false;for(let e=0;e<3;e++){const a=ids[e],b=ids[(e+1)%3],rest=base[a].distanceTo(base[b]),length=deformed[a].distanceTo(deformed[b]);const ratio=length/Math.max(rest,.00001);maxStretch=Math.max(maxStretch,ratio);if(length>.12&&ratio>8)broken=true;}if(broken){bad.add(f/3);clipBad.add(f/3);}}}clipStats.push({name:clip.name,duration:clip.duration,stretchedFaces:clipBad.size});}
for(const face of bad){const names=[...new Set(originalIndices.slice(face*3,face*3+3).map(i=>dominant[i]))].sort().join(' / ');influences[names]=(influences[names]||0)+1;}
const originalWeights=weights.clone(),originalSkinIndices=skinIndices.clone();
// Asset-specific correction: the generated hands sit beside the thighs in the
// bind pose. Correct lower-body/head influences in those outer hand volumes.
// Red hair below the head also needs rigid head influence, not hand/thigh bones.
mixer.stopAllAction();model.position.set(0,0,0);mesh.skeleton.pose();model.updateMatrixWorld(true);mesh.skeleton.update();
const head=mesh.skeleton.bones.findIndex(b=>b.name==='spine006');
const bindBones=mesh.skeleton.bones.map(b=>b.getWorldPosition(new THREE.Vector3()).applyMatrix4(mesh.matrixWorld.clone().invert()));
const image=mesh.material.map.image,textureCanvas=document.createElement('canvas');textureCanvas.width=image.width;textureCanvas.height=image.height;const tc=textureCanvas.getContext('2d',{willReadFrequently:true});tc.drawImage(image,0,0);const pixels=tc.getImageData(0,0,image.width,image.height).data;
const weightEdits=[];let hairEdits=0,handEdits=0;
for(let i=0;i<base.length;i++){
 const p=base[i],uv=geometry.attributes.uv,x=Math.min(image.width-1,Math.max(0,Math.floor(uv.getX(i)*image.width))),y=Math.min(image.height-1,Math.max(0,Math.floor(uv.getY(i)*image.height))),off=(y*image.width+x)*4;
 const red=pixels[off]>40&&pixels[off]>pixels[off+1]*1.55&&pixels[off]>pixels[off+2]*1.4;
 let joint=-1;
 if(red&&p.y>-.25&&head>=0){joint=head;hairEdits++;}
 else if(Math.abs(p.x)>.095&&p.y>-.095&&p.y<.055&&/thigh|spine/.test(dominant[i])){
  const side=p.x<0?'R':'L';let best=Infinity;
  for(let k=0;k<bindBones.length;k++){if(!/hand|thumb|f_index|f_middle|f_ring|f_pinky/.test(mesh.skeleton.bones[k].name)||!mesh.skeleton.bones[k].name.endsWith(side))continue;
   const children=mesh.skeleton.bones[k].children.filter(b=>b.isBone);let distance=p.distanceToSquared(bindBones[k]);for(const child of children){const ci=mesh.skeleton.bones.indexOf(child);if(ci<0)continue;const line=new THREE.Line3(bindBones[k],bindBones[ci]);distance=Math.min(distance,p.distanceToSquared(line.closestPointToPoint(p,true,new THREE.Vector3())));}if(distance<best){best=distance;joint=k;}
  }if(joint>=0)handEdits++;
 }
 if(joint>=0){skinIndices.setXYZW(i,joint,0,0,0);weights.setXYZW(i,1,0,0,0);weightEdits.push({vertex:i,joint});}
}
const correctedWeights=weights.clone(),correctedSkinIndices=skinIndices.clone();
const badBefore=[...bad];bad.clear();
for(const clip of gltf.animations){select(clip);for(let s=0;s<=30;s++){pose(clip.duration*s/30*.9999);for(let i=0;i<positions.count;i++)mesh.getVertexPosition(i,deformed[i]);for(let f=0;f<index.count;f+=3){for(let e=0;e<3;e++){const a=originalIndices[f+e],b=originalIndices[f+(e+1)%3],rest=base[a].distanceTo(base[b]),length=deformed[a].distanceTo(deformed[b]);if(length>.12&&length/Math.max(rest,.00001)>8){bad.add(f/3);break;}}}}}
const kept=originalIndices.filter((_,i)=>!bad.has(Math.floor(i/3)));
const originalIndex=index.clone(),repairedIndex=new THREE.BufferAttribute(new Uint32Array(kept),1);
const scene=new THREE.Scene();scene.add(model);scene.add(new THREE.HemisphereLight(0xeaf5ff,0x777085,2.6));const key=new THREE.DirectionalLight(0xffe0c3,3);key.position.set(-2,3,3);scene.add(key);const fill=new THREE.DirectionalLight(0xb4d8ff,1.2);fill.position.set(2,1,-2);scene.add(fill);
const renderer=new THREE.WebGLRenderer({canvas:document.getElementById('stage'),alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(320,360);renderer.setClearColor(0x24364a,1);renderer.toneMapping=THREE.ACESFilmicToneMapping;
const camera=new THREE.OrthographicCamera(-.72,.72,.81,-.81,.1,30);camera.position.set(-3,0,0);camera.lookAt(0,0,0);
const sheet=document.createElement('canvas');sheet.width=1920;sheet.height=1440;const ctx=sheet.getContext('2d');ctx.fillStyle='#142337';ctx.fillRect(0,0,sheet.width,sheet.height);
for(let c=0;c<gltf.animations.length;c++){const clip=gltf.animations[c];select(clip);for(let k=0;k<3;k++){const t=clip.duration*[.2,.5,.8][k];pose(t);const bounds=new THREE.Box3();for(let i=0;i<positions.count;i++)bounds.expandByPoint(deformed[i].copy(mesh.getVertexPosition(i,new THREE.Vector3())).applyMatrix4(mesh.matrixWorld));const cy=(bounds.max.y+bounds.min.y)/2;camera.position.set(-3,cy,0);camera.lookAt(0,cy,0);for(let variant=0;variant<2;variant++){geometry.setAttribute('skinWeight',variant?correctedWeights:originalWeights);geometry.setAttribute('skinIndex',variant?correctedSkinIndices:originalSkinIndices);geometry.setIndex(variant?repairedIndex:originalIndex);renderer.render(scene,camera);const x=(k*2+variant)*320,y=c*360;ctx.drawImage(renderer.domElement,x,y);ctx.fillStyle='#fff';ctx.font='14px sans-serif';ctx.fillText(`${clip.name} ${t.toFixed(2)}s ${variant?'REPAIR':'ORIGINAL'}`,x+8,y+20);}}}
window.meshAudit={weightEdits,hairEdits,handEdits,stretchedFacesBefore:badBefore.length,badFaces:[...bad].sort((a,b)=>a-b),originalFaces:index.count/3,removedFaces:bad.size,clipStats,influences,maxStretch,png:sheet.toDataURL('image/png')};
const chooser=document.getElementById('clip');for(const clip of gltf.animations){const option=document.createElement('option');option.value=clip.name;option.textContent=clip.name;chooser.append(option);}chooser.value='run_start';select(gltf.animations.find(c=>c.name===chooser.value));
let repaired=true,paused=false,time=0;chooser.onchange=()=>{select(gltf.animations.find(c=>c.name===chooser.value));time=0;};document.getElementById('variant').onclick=()=>{repaired=!repaired;document.getElementById('variant').textContent=repaired?'Showing repaired candidate':'Showing original';};document.getElementById('pause').onclick=()=>{paused=!paused;document.getElementById('pause').textContent=paused?'Play':'Pause';};
document.getElementById('status').textContent=`${bad.size} of ${index.count/3} faces stretch more than 8× and exceed 12% of character height. Toggle the original to compare.`;
let lastTime=performance.now();
renderer.setAnimationLoop(()=>{const now=performance.now(),delta=Math.min(.05,(now-lastTime)/1000);lastTime=now;if(!paused)time+=delta;pose(time%current.getClip().duration);const p=root.getWorldPosition(new THREE.Vector3());camera.position.set(-3,p.y+.1,0);camera.lookAt(0,p.y+.1,0);geometry.setAttribute('skinWeight',repaired?correctedWeights:originalWeights);geometry.setAttribute('skinIndex',repaired?correctedSkinIndices:originalSkinIndices);geometry.setIndex(repaired?repairedIndex:originalIndex);renderer.render(scene,camera);});
}catch(e){window.auditError=e.stack;document.getElementById('status').textContent=e.stack;console.error(e);}
