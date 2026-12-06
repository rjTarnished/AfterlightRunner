import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
try {
const gltf=await new GLTFLoader().loadAsync('../Assets/Sprites/3D/model-animated.glb');
const model=gltf.scene,mixer=new THREE.AnimationMixer(model),root=model.getObjectByName('spine');
const meshes=[];model.traverse(m=>{if(m.isMesh){meshes.push(m);m.frustumCulled=false;}});
const scene=new THREE.Scene();scene.add(model);scene.add(new THREE.HemisphereLight(0xeaf5ff,0x777085,2.6));const key=new THREE.DirectionalLight(0xffe0c3,3);key.position.set(-2,3,3);scene.add(key);const fill=new THREE.DirectionalLight(0xb4d8ff,1.2);fill.position.set(2,1,-2);scene.add(fill);
const run=await(await fetch('../Assets/Sprites/rendered/run.json')).json();
const modelHeight=run.characterHeight||1.05,floor=-.53;
const definitions=[{key:'jump',clip:'jump_running',from:.28,to:1.22,count:32},{key:'land',clip:'jump_running',from:1.22,to:1.55,count:12},{key:'slide',clip:'run_slide_recover',from:.75,to:2.55,count:32},{key:'recover',clip:'run_slide_recover',from:2.55,to:3.08,count:16}];
const outputs={};const v=new THREE.Vector3();let action;
function pose(time){model.position.set(0,0,0);mixer.setTime(time);model.updateMatrixWorld(true);const p=root.getWorldPosition(new THREE.Vector3());model.position.set(-p.x,0,-p.z);model.updateMatrixWorld(true);meshes.forEach(m=>m.skeleton?.update());
 // Remove baked vertical travel as well: gameplay owns lift and the lowest
 // surface of each action is kept on the same baseline as the running sprite.
 let minY=Infinity;for(const m of meshes)for(let i=0;i<m.geometry.attributes.position.count;i++){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);minY=Math.min(minY,v.y);}model.position.y+=floor-minY;model.updateMatrixWorld(true);meshes.forEach(m=>m.skeleton?.update());
}
const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(256,256);renderer.setClearColor(0,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.append(renderer.domElement);
for(const def of definitions){mixer.stopAllAction();const clip=gltf.animations.find(c=>c.name===def.clip);if(!clip)throw Error('Missing '+def.clip);action=mixer.clipAction(clip);action.play();const bounds=new THREE.Box3();for(let f=0;f<def.count;f++){pose(def.from+(def.to-def.from)*f/(def.count-1));for(const m of meshes)for(let i=0;i<m.geometry.attributes.position.count;i++){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);bounds.expandByPoint(v);}}
 const height=Math.max(bounds.max.y-floor,bounds.max.z-bounds.min.z,modelHeight)*1.2,cy=floor+height*.47,cz=(bounds.min.z+bounds.max.z)/2;
 const camera=new THREE.OrthographicCamera(-height/2,height/2,height/2,-height/2,.1,20);camera.position.set(-3,cy,cz);camera.lookAt(0,cy,cz);
 const atlas=document.createElement('canvas');atlas.width=8*256;atlas.height=Math.ceil(def.count/8)*256;const ctx=atlas.getContext('2d');
 for(let f=0;f<def.count;f++){pose(def.from+(def.to-def.from)*f/(def.count-1));renderer.render(scene,camera);ctx.drawImage(renderer.domElement,f%8*256,Math.floor(f/8)*256);}
 outputs[def.key]={png:atlas.toDataURL('image/png'),meta:{image:def.key+'.png',source:'../3D/model-animated.glb',sourceClip:def.clip,sourceRange:[def.from,def.to],frameCount:def.count,columns:8,rows:Math.ceil(def.count/8),frameWidth:256,frameHeight:256,fps:(def.count-1)/(def.to-def.from),anchor:{x:.5,y:.97},displayHeight:modelHeight/height*256,rootMotionRemoved:true}};
 document.body.append(atlas);
}
window.bakedActions=outputs;document.getElementById('status').textContent='Jump, landing, slide and recovery ready';
}catch(e){window.bakeError=e.stack;console.error(e);document.getElementById('status').textContent=e.stack;}

