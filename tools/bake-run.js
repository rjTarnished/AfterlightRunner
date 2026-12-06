import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
try {
const gltf=await new GLTFLoader().loadAsync('../Assets/Sprites/3D/model-animated.glb');
const model=gltf.scene,clip=gltf.animations.find(a=>a.name==='run_start');
if(!clip)throw Error('run_start clip missing');
const mixer=new THREE.AnimationMixer(model);mixer.clipAction(clip).play();
const root=model.getObjectByName('spine');if(!root)throw Error('spine missing');
const meshes=[];model.traverse(o=>{if(o.isMesh){meshes.push(o);o.frustumCulled=false;}});
const bones=[];model.traverse(o=>{if(o.isBone&&!/index|middle|ring|pinky|thumb/i.test(o.name))bones.push(o);});
function pose(t){model.position.set(0,0,0);mixer.setTime(t);model.updateMatrixWorld(true);const p=root.getWorldPosition(new THREE.Vector3());model.position.x=-p.x;model.position.z=-p.z;model.updateMatrixWorld(true);meshes.forEach(m=>m.skeleton?.update());}
function rotations(t){pose(t);return bones.map(b=>b.quaternion.clone());}
// run_start contains acceleration and forward travel. Find a repeatable full-stride
// interval in the settled latter portion, avoiding the initial start pose.
let best={error:Infinity};
for(let start=1.2;start<2.65;start+=1/30){const a=rotations(start);for(let length=.5;length<=.95;length+=1/30){if(start+length>clip.duration-.03)continue;const b=rotations(start+length);const error=a.reduce((sum,q,i)=>sum+q.angleTo(b[i])**2,0)/a.length;if(error<best.error)best={start,length,error};}}
const count=32,size=256,columns=8,rows=4;
const scene=new THREE.Scene();scene.add(model);scene.add(new THREE.HemisphereLight(0xeaf5ff,0x777085,2.6));const key=new THREE.DirectionalLight(0xffe0c3,3);key.position.set(-2,3,3);scene.add(key);const fill=new THREE.DirectionalLight(0xb4d8ff,1.2);fill.position.set(2,1,-2);scene.add(fill);
const begin=rotations(best.start),end=rotations(best.start+best.length);
function loopPose(t){pose(best.start+t*best.length);for(let i=0;i<bones.length;i++){const correction=end[i].clone().invert().multiply(begin[i]);bones[i].quaternion.multiply(new THREE.Quaternion().slerp(correction,t));}model.updateMatrixWorld(true);meshes.forEach(m=>m.skeleton?.update());}
const bounds=new THREE.Box3();const v=new THREE.Vector3();
for(let f=0;f<count;f++){loopPose(f/count);for(const m of meshes){for(let i=0;i<m.geometry.attributes.position.count;i++){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);bounds.expandByPoint(v);}}}
const height=Math.max(bounds.max.y-bounds.min.y,bounds.max.z-bounds.min.z)*1.18,centerY=(bounds.min.y+bounds.max.y)/2,centerZ=(bounds.min.z+bounds.max.z)/2;
const camera=new THREE.OrthographicCamera(-height/2,height/2,height/2,-height/2,.1,20);camera.position.set(-3,centerY,centerZ);camera.lookAt(0,centerY,centerZ);
const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(size,size);renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.append(renderer.domElement);
const atlas=document.createElement('canvas');atlas.width=columns*size;atlas.height=rows*size;const ctx=atlas.getContext('2d');
// A small endpoint correction closes the extracted cycle without duplicating its last frame.
for(let f=0;f<count;f++){const t=f/count;loopPose(t);renderer.render(scene,camera);ctx.drawImage(renderer.domElement,f%columns*size,Math.floor(f/columns)*size);}
const baseline=(.5+(centerY-bounds.min.y)/height)*size;
window.bakedRun={png:atlas.toDataURL('image/png'),meta:{image:'run.png',source:'../3D/model-animated.glb',sourceClip:clip.name,frameCount:count,columns,rows,frameWidth:size,frameHeight:size,fps:count/best.length,loopStart:best.start,loopDuration:best.length,poseError:best.error,anchor:{x:.5,y:baseline/size},displayHeight:(bounds.max.y-bounds.min.y)/height*size,worldHeight:height,characterHeight:bounds.max.y-bounds.min.y,rootMotionRemoved:true}};
document.getElementById('status').textContent=JSON.stringify(window.bakedRun.meta);document.body.append(atlas);
}catch(e){window.bakeError=e.stack;document.getElementById('status').textContent=e.stack;console.error(e);}
