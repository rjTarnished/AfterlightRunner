import {assetUrl} from './asset-url.js';
import {updatePixelNumber} from './pixel-number.js';
import {createAirThreatScene} from './air-threat-scene.js';
import {createAirThreats} from './air-threats.js';
import {createGameMusic} from './game-music.js';
import {CUE_SECONDS,CUE_TIME_SCALE,nextTutorial} from './tutorials.js';
import {createGameAudio} from './game-audio.js';
import {openingActorOffset} from './runner-opening.js';
import {createGrindSparks} from './grind-sparks.js';
import {createPickups,coinArc,BOOST_DURATION} from './pickups.js';
import {createPickupScene} from './pickup-scene.js';
import {createObstacleScene} from './obstacle-scene.js';
import {characterScaleProfile} from './character-scale.js';
import {createPixelFinish} from './pixel-finish.js';
import {REFERENCE_CLIMB_STOPS,REFERENCE_CLIMB_CONTACTS} from './reference-climb.js';
import {judoLayout} from './judo-layout.js';
import {createOfficers,officerCounterState} from './officers.js';
import {createOfficerScene} from './officer-scene.js';
import {OFFICER_COLLAPSE_CELL} from './officer-animation.js';
import {findPoseFeet,poseFeetWorld} from './pose-feet.js';
import {walkwaySurfaces} from './walkway-layout.js';
import {districtRegions,entryView} from './entry-view.js';
import {nextGap} from './roof-gaps.js';
import {createIndoorDistrict} from './indoor-scene.js';
import {drawDistrictBuilding} from './district-scene.js';
import {actionContact,alignContact} from './action-contact.js';
import {environmentAt,ENVIRONMENT_DISTANCE} from './environment.js';
import {drawSniperEncounter,measureRoofAnchors,measureRoofSupports,setSniperRoofAnchors} from './sniper-scene.js';
import {platformsBetween} from './traversal.js';
import {DISTRICT_BALCONIES} from './district-layout.js';
import {drawSuspendedWalkways} from './suspended-walkways.js';
import { Application, Assets, BlurFilter, Container, Graphics, ImageSource, Sprite, Texture, Rectangle } from 'pixi.js';
import { createRun, request, tick, STEP, SPEED, groundAt,grounded,nextFace } from './runner.js';
import {drawRooftops,drawObstacles,drawStreetDeck} from './rooftops.js';
import {createCityLife} from './city-life.js';
import {createMotionTrail} from './motion-trail.js';
import {createTrailWallet,mountTrailShop} from './trail-shop.js';
import {TRAIL_STYLES} from './trail-styles.js';
import {createStepEffects,drawSoleLight,STEP_STYLES} from './step-effects.js';
import {katanaTarget,KATANA_MILESTONE,KATANA_WINDUP,KATANA_DASH,KATANA_SLOWDOWN} from './katana.js';
import {drawKatana,paintKatanaBlade,paintKatanaIcon,paintKatanaSheath} from './katana-scene.js';
import {KATANA_CELL,KATANA_POSES} from './katana-pose.js';
import {createPursuit} from './pursuit.js';
import {createDroneSquad} from './drone-squad.js';
import {createCatwalkFacade} from './catwalk-facade.js';
import {drawReferenceAtmosphere} from './reference-atmosphere.js';
import { actionPose } from './animation.js';
import { locateSpriteFrames } from './sprite-layout.js';
import { registeredRunAnchors, faceRegistration } from './sprite-registration.js';
import { createReferenceScenery, trimSceneryTexture } from './reference-scenery.js';
import { sizeCalibration } from './sprite-size.js';
const $=id=>document.getElementById(id);
const app=new Application();
const originalCharacter=new URLSearchParams(location.search).get('character')==='original';
const practice=new URLSearchParams(location.search).has('practice');
const classic=new URLSearchParams(location.search).has('classic');
const training=new URLSearchParams(location.search).get('training');
const androidShell=location.hostname==='127.0.0.1'&&location.port==='17642';
const legacyEncounters=new URLSearchParams(location.search).get('encounters')==='legacy';
const referenceClimb=new URLSearchParams(location.search).get('climb')==='reference'||training==='climbref';
const selectedBaseSpeed=new URLSearchParams(location.search).get('pace')==='old'?330:SPEED;
const art=new URLSearchParams(location.search).get('art')||'pixel';
// Generated restyles changed the character identity; keep them opt-in for comparison.
const pixelActionTrial=new URLSearchParams(location.search).get('actionArt')==='pixel-trial';
const codexArt=!originalCharacter&&art!=='model';
const pixelArt=codexArt&&art==='pixel';
const districtCity=pixelArt&&!new URLSearchParams(location.search).has('legacyCity');
const newHeroine=pixelArt&&new URLSearchParams(location.search).get('heroine')==='new';
const calibratedModel=pixelArt&&!newHeroine&&new URLSearchParams(location.search).get('modelScale')!=='source';
const pixelFinishEnabled=pixelArt&&!newHeroine&&new URLSearchParams(location.search).get('pixelFinish')!=='off';
const pixelCourier=newHeroine&&new URLSearchParams(location.search).get('courier')==='pixel-experiment';
const normalizeSize=pixelArt&&!newHeroine&&new URLSearchParams(location.search).get('size')==='corrected';
const experimentalMotion=pixelArt&&!newHeroine&&new URLSearchParams(location.search).get('motion')==='experimental';
const redrawnMotion=pixelArt&&!newHeroine&&new URLSearchParams(location.search).get('motion')==='pixelod-redrawn';
const pixelodMotion=pixelArt&&!newHeroine&&(redrawnMotion||new URLSearchParams(location.search).get('motion')==='pixelod');
const pixelodColors=new URLSearchParams(location.search).get('colors')==='32'?32:48;
const useEditedSheet=pixelArt&&!newHeroine&&!experimentalMotion&&new URLSearchParams(location.search).get('sheet')!=='original';
document.body.classList.toggle('cyberpunk',codexArt);
document.body.classList.toggle('pixel-art',pixelArt);
const tutorialsEnabled = new URLSearchParams(location.search).get('tutorials') !== 'off';
const tutorialDialog = $('tutorial');
const tutorialStorageKey = 'afterlight-tutorial-popups';
const tutorialSeen = new Set();
let currentTutorial = null;
let movementCue = null;
const movementHint = $('movement-hint');

function rememberTutorial(key) {
 tutorialSeen.add(key);
 try { localStorage.setItem(tutorialStorageKey, JSON.stringify([...tutorialSeen])); } catch {}
}

function clearMovementCue() {
 movementCue = null;
 movementHint.hidden = true;
}
try {
 const saved = JSON.parse(localStorage.getItem(tutorialStorageKey) || '[]');
 if (Array.isArray(saved)) for (const key of saved) tutorialSeen.add(key);
} catch {}

function showTutorial(lesson) {
 if (!lesson || tutorialDialog.open) return;
 if (lesson.action) {
  if (movementCue) return;
  movementCue = {...lesson, remaining: CUE_SECONDS};
  rememberTutorial(lesson.key);
  $('movement-arrow').textContent = lesson.arrow;
  $('movement-label').textContent = lesson.label;
  movementHint.hidden = false;
  return;
 }
 currentTutorial = lesson.key;
 $('tutorial-title').textContent = lesson.title;
 $('tutorial-body').textContent = lesson.body;
 $('tutorial-controls').textContent = lesson.controls;
 $('tutorial-controls').hidden = !lesson.controls;
 pointer = null;
 setMode('tutorial');
 tutorialDialog.showModal();
}

tutorialDialog.addEventListener('close', () => {
 if (!currentTutorial) return;
 rememberTutorial(currentTutorial);
 currentTutorial = null;
 accumulator = 0;
 setMode(document.hidden ? 'paused' : 'running');
});

let contactSnapshot=null;
let recovery=null,displayedAnimation='run',displayedFrame=0,footstep=0,runPhase=0;
const motionTrail=createMotionTrail(),stepEffects=createStepEffects(),grindSparks=createGrindSparks(),sfx=createGameAudio();
const shopDialog=$('trail-shop');
let shopStorage;try{shopStorage=localStorage;}catch{}
const trailWallet=createTrailWallet(shopStorage);
mountTrailShop(shopDialog,trailWallet);
const music = createGameMusic($('music'));
const audioControls = $('audio-controls');
let modelScaleSnapshot=null;
function runSeed(){const query=new URLSearchParams(location.search);return training?17:query.has('seed')?Number(query.get('seed'))>>>0:Math.floor(Math.random()*4294967296);}
let run=createRun({seed:runSeed(),referenceClimb,baseSpeed:selectedBaseSpeed}),mode='menu',clock=0,accumulator=0,best=0,sound=false,toast=0,shake=0,particles=[],pointer=null,cameraHeight=0,warningBeep=0;
try{best=Number(localStorage.getItem('afterlight-best'))||0;}catch{}
$('best').textContent=Math.floor(best);
function updateSoundButton(){
 const button = $('sound');
 button.setAttribute('aria-label',sound?'Mute sound effects':'Enable sound effects');
 button.setAttribute('aria-pressed',String(sound));
 button.title=sound?'Sound effects on':'Sound effects off';
}
try{sound=localStorage.getItem('afterlight-sound')==='on';}catch{}updateSoundButton();

const toastElement=$('toast');
function message(text){toastElement.hidden=false;toastElement.textContent=text;toast=1.5;}
function setMode(next){
 clearMovementCue();mode=next;
 const audioParent=next==='menu'?$('menu'):document.querySelector('header');
 if(audioControls.parentElement!==audioParent)audioParent.append(audioControls);
 music.setMode(next);sfx.setActive(next==='running');for(const id of ['menu','result','paused'])$(id).hidden=next!==({menu:'menu',result:'dead',paused:'paused'}[id]);$('hud').hidden=next==='menu';$('pause').hidden=next!=='running';if(next!=='running')$('katana-item').hidden=true;$('run-messages').hidden=next!=='running';document.body.classList.toggle('playing',next!=='menu');}
function runCoins(){return (run.pickups?.coins??0)+(run.bonusCoins??0);}
function start(){if(!bootReady)return;sfx.stop();void sfx.setEnabled(sound).then(ok=>{if(ok)sfx.play('start');});recovery=null;runPhase=0;cameraHeight=0;motionTrail.reset();stepEffects.reset();grindSparks.reset();warningBeep=0;footstep=0;run=createRun({collectibles:districtCity&&!practice&&!classic&&!training,intro:legacyEncounters&&districtCity&&!practice&&!classic&&!training,airThreats:!legacyEncounters&&districtCity&&!practice&&!classic&&!training,seed:runSeed(),referenceClimb,baseSpeed:selectedBaseSpeed,lives:legacyEncounters?1:2,officers:districtCity&&!practice&&!classic&&!training,terrain:!practice&&!classic,chase:legacyEncounters&&!practice&&!classic,snipers:legacyEncounters&&districtCity&&!practice&&!classic&&!training,transitions:districtCity&&!practice&&!classic&&!training,gaps:districtCity&&!practice&&!classic&&!training});if(!training&&!practice&&!classic){if(trailWallet.consume('heart')){run.maxLives++;run.lives++;}run.katanaCharges=trailWallet.state.inventory.katana;run.katanaMilestone=true;}if(training==='katanareward'){run.x=KATANA_MILESTONE-300;run.nextDistrict=KATANA_MILESTONE;run.transitions=true;run.terrain=false;run.next=Infinity;run.katanaMilestone=true;}if(training==='katana'){run.next=Infinity;run.terrain=false;run.katanaCharges=1;run.lives=1;run.officers=createOfficers();run.officers.next=Infinity;run.officers.actors=[{id:1,x:550,base:0,phase:'ready',elapsed:0}];}if(practice)run.next=Infinity;if(['grenades','drone'].includes(training)){run.next=Infinity;run.terrain=false;run.airThreats=createAirThreats(training==='drone'?'drone':'grenade',800);}if(training==='dronepair'){run.x=5500;run.next=Infinity;run.terrain=false;run.airThreats=createAirThreats('drone',6250);}if(training==='ledge'||training==='wall'){run.x=training==='wall'?5200:3100;run.next=Infinity;run.terrain=true;run.pursuit=createPursuit();}if(training==='drop'){run.x=4320;run.y=108;run.terrain=true;run.next=Infinity;cameraHeight=108;}if(training==='sniper'){run.next=Infinity;run.terrain=false;run.sniper={next:0,encounters:0,phase:'idle',elapsed:0,duration:0,dodges:0};run.x=1800;}if(training==='officer'){run.next=Infinity;run.terrain=false;run.pursuit=null;run.officers=createOfficers();run.officers.next=750;}if(training==='step'){run.x=7390;run.terrain=true;run.next=Infinity;run.pursuit=null;}if(training==='slowclimb'||training==='climbref'){run.x=5420;run.next=Infinity;run.terrain=true;}if(['islands','wallspot','shaft'].includes(training)){run.x=training==='islands'?2250:training==='shaft'?7120:5180;run.next=Infinity;run.gaps=true;run.pickups=createPickups();run.pickups.nextCoins=Infinity;run.pickups.nextBoost=Infinity;}if(training==='platforms'){run.x=8620;run.gaps=true;run.terrain=true;run.pursuit=null;run.next=Infinity;}if(training==='indoor'){run.x=ENVIRONMENT_DISTANCE+2200;run.nextDistrict=ENVIRONMENT_DISTANCE*2;run.transitions=true;run.terrain=false;run.pursuit=null;run.next=Infinity;}if(training==='env2'){run.x=ENVIRONMENT_DISTANCE+450;run.terrain=false;run.next=Infinity;}if(training==='env3'){run.x=2*ENVIRONMENT_DISTANCE+450;run.nextDistrict=3*ENVIRONMENT_DISTANCE;run.transitions=true;run.gaps=true;run.pursuit=null;run.next=run.x+600;}if(['glass','envboundary','envreturn'].includes(training)){run.x=(training==='envreturn'?2:1)*ENVIRONMENT_DISTANCE-300;run.nextDistrict=(training==='envreturn'?2:1)*ENVIRONMENT_DISTANCE;run.transitions=true;run.terrain=true;run.pursuit=null;run.next=Infinity;}if(training==='coins'){run.next=Infinity;run.terrain=false;run.pursuit=null;run.pickups=createPickups();run.pickups.nextCoins=Infinity;run.pickups.nextBoost=Infinity;run.pickups.items=[{id:1,type:'boost',x:200,y:40},...coinArc(520,0).map((p,i)=>({id:i+2,type:'coin',path:'arc',...p}))];}if(training==='pickups'){run.next=Infinity;run.terrain=false;run.pursuit=null;run.pickups=createPickups();run.pickups.nextCoins=Infinity;run.pickups.nextBoost=Infinity;run.pickups.items=[200,240,280,320,360].map((x,i)=>({id:i+1,x,y:34,type:'coin'}));run.pickups.items.push({id:6,x:480,y:40,type:'boost'});}if(training==='pressure'){run.next=Infinity;run.terrain=false;run.pursuit=null;run.officers=createOfficers();run.officers.next=Infinity;run.officers.sequence=2;run.officers.actors=[900,1460].map((x,i)=>({id:i+1,x,base:0,phase:'arriving',elapsed:0}));run.obstacles=[{x:380,w:110,h:105,type:'slide',base:0,cleared:false}];}if(training==='props'){run.next=Infinity;run.terrain=false;run.pursuit=null;run.obstacles=[{x:300,w:70,h:48,type:'vault',base:0,cleared:false},{x:600,w:52,h:76,type:'jump',base:0,cleared:false},{x:900,w:110,h:105,type:'slide',base:0,cleared:false}];}if(training==='vault'){run.next=Infinity;run.terrain=false;run.obstacles=[450,1000].map(x=>({x,w:70,h:48,type:'vault',base:0,cleared:false}));}particles=[];accumulator=0;shake=0;setMode('running');message(run.intro?'DRONE FIRE / BREAK AWAY':run.pursuit?'TARGET SCAN / BREAK CONTACT':'FIND YOUR RHYTHM');}
function pause(){if(mode==='running'){setMode('paused');run.buffer=null;pointer=null;}else if(mode==='paused'){accumulator=0;setMode('running');}}
function input(action){if(mode!=='running')return;if(request(run,action)&&action==='katana'&&!training)trailWallet.consume('katana');if(movementCue?.action===action)clearMovementCue();}
let bootReady=false;
const playButton=$('start');
function playFromMenu(){if(mode==='menu')start();}
playButton.addEventListener('click',playFromMenu);
playButton.addEventListener('pointerup',event=>{
 if(event.pointerType==='touch'&&event.isPrimary&&!playButton.disabled){
  const bounds=playButton.getBoundingClientRect();
  if(event.clientX>=bounds.left&&event.clientX<=bounds.right&&event.clientY>=bounds.top&&event.clientY<=bounds.bottom)playFromMenu();
 }
});
$('retry').onclick=start;$('restart').onclick=start;$('resume').onclick=pause;$('pause').onclick=pause;$('home').onclick=()=>setMode('menu');
$('sound').onclick=async()=>{sound=!sound;updateSoundButton();try{localStorage.setItem('afterlight-sound',sound?'on':'off');}catch{}const ok=await sfx.setEnabled(sound);if(ok)sfx.play('start',{preview:true});};
paintKatanaIcon($('katana-item').querySelector('canvas'));
$('katana-item').addEventListener('click',()=>input('katana'));
window.addEventListener('keydown',e=>{if(shopDialog.open||mode==='tutorial'||(e.code==='Space'&&e.target===$('katana-item'))||(mode==='menu'&&e.code==='Space'&&e.target instanceof HTMLButtonElement))return;const actions={Space:'jump',ArrowUp:'jump',KeyW:'jump',ArrowDown:'slide',KeyS:'slide',ArrowRight:'vault',KeyD:'vault',KeyV:'vault',KeyK:'katana'};if(actions[e.code]||['Escape','KeyP','KeyR'].includes(e.code))e.preventDefault();if(e.repeat)return;if(e.code==='Escape'||e.code==='KeyP')pause();else if(e.code==='KeyR')start();else if(actions[e.code]){if(mode==='menu'||mode==='dead'){if(actions[e.code]!=='katana')start();}else input(actions[e.code]);}});
if(!androidShell)window.addEventListener('blur',()=>{if(mode==='running')pause();});
window.addEventListener('afterlight:pause',()=>{if(mode==='running')pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='running')pause();});
const boot=window.afterlightBoot;
const fetchAsset=path=>fetch(assetUrl(path));
const localTextures=new Map();
function loadTexture(path){
 if(!androidShell&&!globalThis.afterlightAssetUrl)return Assets.load(path);
 boot.stage('Loading '+path.slice(path.lastIndexOf('/')+1));
 if(!localTextures.has(path)){
  localTextures.set(path,new Promise((resolve,reject)=>{
   const image=new Image();
   const timer=setTimeout(()=>reject(Error('Image load timed out')),12000);
   image.onload=()=>{
    clearTimeout(timer);
    try{resolve(new Texture({source:new ImageSource({resource:image,label:path})}));}
    catch(error){reject(error);}
   };
   image.onerror=()=>{clearTimeout(timer);reject(Error('Could not read '+path));};
   image.src=assetUrl(path);
  }));
 }
 return localTextures.get(path);
}
try{
boot.stage('Starting the graphics renderer');
await app.init({resizeTo:window,antialias:!androidShell,autoDensity:true,resolution:Math.min(devicePixelRatio,androidShell?1.5:2),background:0x142337,preference:'webgl'});
$('canvas').append(app.canvas);
app.canvas.addEventListener('pointerdown',e=>{pointer={id:e.pointerId,x:e.clientX,y:e.clientY,used:false};app.canvas.setPointerCapture(e.pointerId);});
app.canvas.addEventListener('pointermove',e=>{if(!pointer||pointer.id!==e.pointerId||pointer.used)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;input(Math.abs(dy)>Math.abs(dx)?dy<0?'jump':'slide':dx>0?'vault':'slide');pointer.used=true;});
function clearPointer(event) {
  if (pointer?.id === event.pointerId) pointer = null;
}
app.canvas.addEventListener('pointerup', clearPointer);
app.canvas.addEventListener('pointercancel', clearPointer);
boot.stage('Reading runner settings');
const config=originalCharacter?await (await fetchAsset('Assets/Sprites/animations.json')).json():null;
const clips={};
for(const key of originalCharacter?['run','jump','vault']:[]){
 const sheet=await loadTexture('Assets/Sprites/'+config.animations[key].image);
 const c=document.createElement('canvas');c.width=sheet.width;c.height=sheet.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(sheet.source.resource,0,0);const pixels=ctx.getImageData(0,0,c.width,c.height).data;
 const frames=[];let maxHeight=1;
 for(let i=0;i<36;i++){const x0=Math.round(i%6*c.width/6),x1=Math.round((i%6+1)*c.width/6),y0=Math.round(Math.floor(i/6)*c.height/6),y1=Math.round((Math.floor(i/6)+1)*c.height/6);let l=x1,r=x0,t=y1,b=y0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(pixels[(y*c.width+x)*4+3]>150){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}if(l>r)throw Error('Empty '+key+' frame '+i);frames.push(new Texture({source:sheet.source,frame:new Rectangle(l,t,r-l+1,b-t+1)}));maxHeight=Math.max(maxHeight,b-t+1);}
 clips[key]={frames,maxHeight};
}
if(!originalCharacter&&!codexArt){
 for(const key of ['run','jump','land','slide','recover']){
  const meta=await (await fetchAsset('Assets/Sprites/rendered/'+key+'.json')).json();
  const sheet=await loadTexture('Assets/Sprites/rendered/'+meta.image);
  const frames=Array.from({length:meta.frameCount},(_,i)=>new Texture({source:sheet.source,frame:new Rectangle(i%meta.columns*meta.frameWidth,Math.floor(i/meta.columns)*meta.frameHeight,meta.frameWidth,meta.frameHeight)}));
  clips[key]={frames,maxHeight:meta.displayHeight,fps:meta.fps,anchor:meta.anchor};
 }
 clips.vault=clips.jump;
}
let cityTexture,sceneryTextures;
const pursuitTexture=trimSceneryTexture(await loadTexture('CodexAsset/pursuer-drone-v2.png'));pursuitTexture.source.scaleMode='nearest';
if(codexArt){
 if(pixelCourier){
  const base='CodexAsset/courier-pixel-v2/';
  const [meta,display]=await Promise.all([fetchAsset(base+'courier-pixel-v2.sheet.json').then(r=>r.json()),fetchAsset(base+'display.json').then(r=>r.json())]);
  const sheet=await loadTexture(base+'courier-pixel-v2.sheet.png');sheet.source.scaleMode='nearest';
  for(const tag of meta.meta.frameTags){
   const frames=meta.frames.slice(tag.from,tag.to+1).map(({frame:b})=>new Texture({source:sheet.source,frame:new Rectangle(b.x,b.y,b.w,b.h)}));
   clips[tag.name]={frames,maxHeight:display.displayHeight,fps:tag.name==='run'?display.runFps:11,anchor:display.anchor};
  }
 }else{
 const sheet=await loadTexture('CodexAsset/'+(pixelArt?(newHeroine?'character-courier-v1.png':experimentalMotion?'character-pixel-actions-v2.png':useEditedSheet?'character-illustratedEDIT.png':'character-pixel.png'):'character-illustrated.png'));
 if(pixelArt)sheet.source.scaleMode='nearest';
 const canvas=document.createElement('canvas');canvas.width=sheet.width;canvas.height=sheet.height;const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(sheet.source.resource,0,0);const rgba=context.getImageData(0,0,canvas.width,canvas.height).data;
 const layout=locateSpriteFrames(rgba,sheet.width,sheet.height,experimentalMotion?8:6,experimentalMotion?5:6);
 const referenceHeight=Math.max(...layout[experimentalMotion?2:0].map(b=>b.h));
 const calibration=normalizeSize&&!experimentalMotion?sizeCalibration(rgba,sheet.width,layout):null;
 const rows=experimentalMotion?['jump','slide','recover','roll','fall']:['run','jump','slide','recover','roll','fall'];
 for(let row=0;row<rows.length;row++){
  const frames=layout[row].map(b=>new Texture({source:sheet.source,frame:new Rectangle(b.x,b.y,b.w,b.h)}));
  clips[rows[row]]={frames,maxHeight:referenceHeight,fps:11,anchor:{x:.5,y:1}};
  if(calibration){clips[rows[row]].anchors=calibration[row].map(c=>c.anchor);clips[rows[row]].scales=calibration[row].map(c=>c.scale);clips[rows[row]].calibration=calibration[row];}
  if(experimentalMotion&&['jump','slide','recover'].includes(rows[row]))clips[rows[row]].anchors=layout[row].map(b=>({x:(faceRegistration(rgba,sheet.width,b).x-b.x)/b.w,y:1}));
 }
 for(const clip of Object.values(clips))clip.maxHeight=referenceHeight;
 if(experimentalMotion){
  const runSheet=await loadTexture('CodexAsset/character-pixel-run-v2.png');runSheet.source.scaleMode='nearest';
  const c=document.createElement('canvas');c.width=runSheet.width;c.height=runSheet.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(runSheet.source.resource,0,0);const pixels=ctx.getImageData(0,0,c.width,c.height).data;
  const bounds=locateSpriteFrames(pixels,c.width,c.height,8,2).flat();
  clips.run={frames:bounds.map(b=>new Texture({source:runSheet.source,frame:new Rectangle(b.x,b.y,b.w,b.h)})),anchors:registeredRunAnchors(pixels,c.width,bounds),maxHeight:Math.max(...bounds.map(b=>b.h)),fps:24,anchor:{x:.65,y:1}};
 }
 if(pixelodMotion){
  const base='CodexAsset/pixelod/run-'+(redrawnMotion?'redrawn':pixelodColors);
  const [meta,display]=await Promise.all([fetchAsset(base+'.sheet.json').then(r=>r.json()),fetchAsset(base+'-display.json').then(r=>r.json())]);
  const texture=await loadTexture(base+'.sheet.png');texture.source.scaleMode='nearest';
  clips.run={frames:meta.frames.map(({frame:b})=>new Texture({source:texture.source,frame:new Rectangle(b.x,b.y,b.w,b.h)})),maxHeight:display.displayHeight,fps:display.fps||11,anchor:{x:.5,y:1}};
 }
 }
 clips.land={...clips.jump,frames:clips.jump.frames.slice(-2),anchors:clips.jump.anchors?.slice(-2),scales:clips.jump.scales?.slice(-2),calibration:clips.jump.calibration?.slice(-2)};clips.vault=clips.jump;
 cityTexture=await loadTexture('CodexAsset/'+(districtCity?'district-mid-v2.png':pixelArt?'background-pixel.png':'background-illustrated.png'));
 if(pixelArt)cityTexture.source.scaleMode='nearest';
 sceneryTextures={};
 for(const [kind,file] of Object.entries({car:'scenery-car-v1.png',drone:'scenery-drone-v1.png',ad:'scenery-ad-tower-v1.png'})){
  const texture=await loadTexture('CodexAsset/'+file);if(pixelArt)texture.source.scaleMode='nearest';sceneryTextures[kind]=trimSceneryTexture(texture);
 }
}
if(pixelArt&&!newHeroine){
const actionSheet=await loadTexture('CodexAsset/traversal-actions-v1.png');actionSheet.source.scaleMode='nearest';
const actionCanvas=document.createElement('canvas');actionCanvas.width=actionSheet.width;actionCanvas.height=actionSheet.height;const actionCtx=actionCanvas.getContext('2d',{willReadFrequently:true});actionCtx.drawImage(actionSheet.source.resource,0,0);
const actionLayout=locateSpriteFrames(actionCtx.getImageData(0,0,actionCanvas.width,actionCanvas.height).data,actionCanvas.width,actionCanvas.height,6,3);
const traversalHeight=Math.max(...actionLayout.flat().map(b=>b.h));
for(const [row,key] of ['wallJump','hang','climb'].entries())clips[key]={frames:actionLayout[row].map(b=>new Texture({source:actionSheet.source,frame:new Rectangle(b.x,b.y,b.w,b.h)})),maxHeight:traversalHeight,fps:12,anchor:{x:.5,y:1}};
clips.wall={...clips.wallJump,frames:clips.wallJump.frames.slice(1,3)};
}else{clips.wall=clips.jump;clips.wallJump=clips.jump;clips.hang=clips.jump;clips.climb=clips.recover||clips.jump;}
if(pixelArt&&!newHeroine){
 const texture=await loadTexture('CodexAsset/hand-vault-v1.png');texture.source.scaleMode='nearest';
 const c=document.createElement('canvas');c.width=texture.width;c.height=texture.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(texture.source.resource,0,0);
 const bounds=locateSpriteFrames(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height,6,1)[0];
 clips.handVault={frames:bounds.map(b=>new Texture({source:texture.source,frame:new Rectangle(b.x,b.y,b.w,b.h)})),maxHeight:Math.max(...bounds.map(b=>b.h)),anchor:{x:.5,y:1},anchors:[.5,.75,.22,.18,.5,.5].map(x=>({x,y:1}))};
}
if(pixelArt&&!newHeroine){
 const texture=await loadTexture('CodexAsset/encounter-actions-v3.png');texture.source.scaleMode='nearest';
 const c=document.createElement('canvas');c.width=texture.width;c.height=texture.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(texture.source.resource,0,0);
 const layout=locateSpriteFrames(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height,6,3),reference=Math.max(...layout[0].map(b=>b.h));
 for(const [row,key] of ['slowClimb','dodgeRoll','shotFall'].entries())clips[key]={frames:layout[row].map(b=>new Texture({source:texture.source,frame:new Rectangle(b.x,b.y,b.w,b.h)})),maxHeight:reference,anchor:{x:.5,y:1}};
}
if(clips.handVault&&clips.roll){const roll=clips.roll,hv=clips.handVault;clips.boxRoll={...roll,frames:[hv.frames[0],hv.frames[1],...roll.frames.slice(2)],scales:[roll.maxHeight/hv.maxHeight,roll.maxHeight/hv.maxHeight,1,1,1,1],anchor:{x:.5,y:1}};}
clips.landingRoll=clips.roll||clips.jump;
const residentTextures=[];
if(codexArt){const texture=await loadTexture('CodexAsset/balcony-residents-v1.png');texture.source.scaleMode='nearest';const c=document.createElement('canvas');c.width=texture.width;c.height=texture.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(texture.source.resource,0,0);const layout=locateSpriteFrames(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height,3,2);for(const b of layout.flat())residentTextures.push(new Texture({source:texture.source,frame:new Rectangle(b.x,b.y,b.w,b.h)}));}
const scene=new Container(),sky=new Graphics(),city=new Graphics(),world=new Graphics(),fx=new Graphics(),actor=new Sprite(clips.run.frames[0]),slideActor=new Graphics(),silhouette=new Sprite(clips.run.frames[0]),pursuer=new Sprite(pursuitTexture);pursuer.anchor.set(.5);actor.anchor.set(.5,1);silhouette.tint=0x060917;scene.addChild(sky,city,world,silhouette,pursuer,fx,actor,slideActor);app.stage.addChild(scene);
const characterFinish=pixelFinishEnabled?createPixelFinish():null;if(characterFinish)actor.filters=[characterFinish.filter];
const injury=new Graphics();scene.addChild(injury);
let paintedCity;
const districtFar=districtCity?await loadTexture('CodexAsset/env1-far-v3.png'):null;
const farCity=new Container();if(districtFar){districtFar.source.scaleMode='nearest';for(let i=0;i<4;i++)farCity.addChild(new Sprite(districtFar));scene.addChildAt(farCity,2);}
if(cityTexture){paintedCity=new Container();for(let i=0;i<4;i++)paintedCity.addChild(new Sprite(cityTexture));scene.addChildAt(paintedCity,districtCity?3:2);}
const alternateCity=new Container(),alternateFar=new Container();
const alternateTextures=districtCity?await Promise.all(['env2-far-v3.png','env2-mid-v3.png'].map(f=>loadTexture('CodexAsset/'+f))):[];
if(districtCity){for(const [j,layer] of [alternateFar,alternateCity].entries()){alternateTextures[j].source.scaleMode='nearest';for(let i=0;i<4;i++)layer.addChild(new Sprite(alternateTextures[j]));}scene.addChildAt(alternateFar,scene.getChildIndex(paintedCity));scene.addChildAt(alternateCity,scene.getChildIndex(world));}
if(districtCity){const anchors=[cityTexture,alternateTextures[1]].map(texture=>{const c=document.createElement('canvas');c.width=texture.width;c.height=texture.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(texture.source.resource,0,0);const data=ctx.getImageData(0,0,c.width,c.height).data;return {roofs:measureRoofAnchors(data,c.width,c.height),supports:measureRoofSupports(data,c.width,c.height)};});setSniperRoofAnchors(anchors[0].roofs,anchors[1].roofs,anchors[0].supports,anchors[1].supports);}
const livingCity=sceneryTextures?createReferenceScenery(sceneryTextures):null;if(livingCity)scene.addChildAt(livingCity.layer,scene.getChildIndex(paintedCity||world));
const cityLife=residentTextures.length?createCityLife(residentTextures,{places:districtCity?DISTRICT_BALCONIES:undefined,weatherMode:new URLSearchParams(location.search).get('weather'),seed:Math.floor(Math.random()*0x7fffffff)}):null;if(cityLife)scene.addChildAt(cityLife.layer,scene.getChildIndex(world));
const gardensBackdrop=new Container(),gardensMask=new Graphics();
const gardensTexture=districtCity?await loadTexture('CodexAsset/env3-garden-rooftops.png'):null;
if(gardensTexture){
 gardensTexture.source.scaleMode='nearest';
 for(let i=0;i<4;i++)gardensBackdrop.addChild(new Sprite(gardensTexture));
 gardensBackdrop.mask=gardensMask;
 scene.addChildAt(gardensBackdrop,scene.getChildIndex(world));
 scene.addChildAt(gardensMask,scene.getChildIndex(world));
}
function updateGardensBackdrop(region,{w,h,scroll}){
 gardensBackdrop.visible=!!gardensTexture&&!!region;
 if(!gardensBackdrop.visible)return;
 const size=Math.max(w/gardensTexture.width,h/gardensTexture.height);
 const tileWidth=gardensTexture.width*size,offset=scroll*.19,first=Math.floor(offset/tileWidth);
 const y=h-gardensTexture.height*size;
 gardensMask.clear().rect(region.x,0,region.w,h).fill(0xffffff);
 for(const [i,sprite] of gardensBackdrop.children.entries()){
  const tile=first+i-1,flip=Math.abs(tile%2)===1;
  sprite.scale.set(flip?-size:size,size);
  sprite.position.set(tile*tileWidth-offset+(flip?tileWidth:0),y);
 }
}
const [sniperTexture,sniperDownTexture]=await Promise.all(['sniper-connected-v2.png','sniper-connected-down-v2.png'].map(async file=>{const texture=trimSceneryTexture(await loadTexture('CodexAsset/'+file));texture.source.scaleMode='nearest';return texture;}));
const officerTexture=await loadTexture('CodexAsset/baton-officer-actions-v1.png');officerTexture.source.scaleMode='nearest';
const officerCanvas=document.createElement('canvas');officerCanvas.width=officerTexture.width;officerCanvas.height=officerTexture.height;
const officerContext=officerCanvas.getContext('2d',{willReadFrequently:true});officerContext.drawImage(officerTexture.source.resource,0,0);
const officerPixels=officerContext.getImageData(0,0,officerCanvas.width,officerCanvas.height).data;
const officerLayout=locateSpriteFrames(officerPixels,officerCanvas.width,officerCanvas.height,6,3),officerAtlas={referenceHeight:Math.max(...officerLayout[0].map(b=>b.h))};
const officerPivots=officerLayout[0].map(b=>{let left=b.x+b.w,right=b.x;for(let y=b.y+b.h-12;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++)if(officerPixels[(y*officerCanvas.width+x)*4+3]>180){left=Math.min(left,x);right=Math.max(right,x);}return (left+right)/2;});
for(const [row,key] of ['ready','attack','down'].entries())officerAtlas[key]={frames:officerLayout[row].map(b=>new Texture({source:officerTexture.source,frame:new Rectangle(b.x,b.y,b.w,b.h)})),anchors:officerLayout[row].map((b,col)=>({x:(officerPivots[col]-b.x)/b.w,y:1}))};
let batFrames=null;
if(!legacyEncounters){
 const base='CodexAsset/pixelod/bat-officer-fullbody.sheet';
 const [batSheet,batData]=await Promise.all([loadTexture(base+'.png'),fetchAsset(base+'.json').then(response=>response.json())]);
 batSheet.source.scaleMode='nearest';
 batFrames=Object.values(batData.frames).map(({frame})=>new Texture({
  source:batSheet.source,frame:new Rectangle(frame.x,frame.y,frame.w,frame.h),
 }));
}
const airThreatScene=createAirThreatScene(pursuitTexture,officerAtlas);
scene.addChildAt(airThreatScene.layer,scene.getChildIndex(actor));
const collapseTexture=await loadTexture('CodexAsset/officer-katana-collapse-v1.png');
collapseTexture.source.scaleMode='nearest';
const collapseCell=OFFICER_COLLAPSE_CELL;
const collapseFrames=Array.from({length:6},(_,i)=>new Texture({
 source:collapseTexture.source,frame:new Rectangle(i%3*collapseCell,Math.floor(i/3)*collapseCell,collapseCell,collapseCell),
}));
const officerScene=createOfficerScene(officerAtlas,batFrames,collapseFrames);scene.addChildAt(officerScene.layer,scene.getChildIndex(actor));
const sniperActor=new Sprite(sniperTexture);sniperActor.visible=false;scene.addChildAt(sniperActor,scene.getChildIndex(world));
const sniperMask=new Graphics();scene.addChildAt(sniperMask,scene.getChildIndex(world));sniperActor.mask=sniperMask;
const sniperScene=new Graphics();scene.addChildAt(sniperScene,scene.getChildIndex(world));
const atmosphere=new Graphics();scene.addChildAt(atmosphere,scene.getChildIndex(world));
let catwalk=null;
if(!districtCity){
const facadeSource=await loadTexture('CodexAsset/wet-catwalk-facade-v1.png');facadeSource.source.scaleMode='nearest';
const facadeFrame=await(await fetchAsset('CodexAsset/wet-catwalk-facade-v1.json')).json();
catwalk=createCatwalkFacade(new Texture({source:facadeSource.source,frame:new Rectangle(facadeFrame.x,facadeFrame.y,facadeFrame.w,facadeFrame.h)}));scene.addChildAt(catwalk.layer,scene.getChildIndex(silhouette));
}
const droneSquad=createDroneSquad(pursuitTexture,pursuer);scene.addChildAt(droneSquad.layer,scene.getChildIndex(fx));
if(!clips.roll)clips.roll=clips.jump;
if(!clips.fall)clips.fall=clips.recover||clips.jump;
if(pixelArt&&!newHeroine){
 const texture=await loadTexture('CodexAsset/landing-glass-actions-v1.png');texture.source.scaleMode='nearest';const c=document.createElement('canvas');c.width=texture.width;c.height=texture.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(texture.source.resource,0,0);
 const layout=locateSpriteFrames(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height,6,3),reference=Math.max(...layout.flat().map(b=>b.h));
 for(const [row,key] of ['roofFall','roughLanding','glassLeap'].entries())clips[key]={frames:layout[row].map(b=>new Texture({source:texture.source,frame:new Rectangle(b.x,b.y,b.w,b.h)})),maxHeight:reference,anchor:{x:.5,y:1}};
}else{clips.roofFall=clips.jump;clips.roughLanding=clips.recover||clips.jump;clips.glassLeap=clips.jump;}
const propAtlas=districtCity&&new URLSearchParams(location.search).get('props')!=='old'?await loadTexture('CodexAsset/runner-props-v1.png'):null;
const matchPropPalette=new URLSearchParams(location.search).get('propPalette')!=='source';
const obstacleScene=propAtlas?createObstacleScene(propAtlas,{matchPalette:matchPropPalette}):null;if(obstacleScene)scene.addChildAt(obstacleScene.layer,scene.getChildIndex(world)+1);
const pickupScene=createPickupScene();scene.addChildAt(pickupScene.layer,scene.getChildIndex(actor));
const labTextures=districtCity?await Promise.all(['indoor-lab-back-v2.png','indoor-lab-mid-v2.png','indoor-lab-props-v3.png'].map(file=>loadTexture('CodexAsset/'+file))):null;
if(labTextures&&propAtlas)labTextures.push(propAtlas);
const indoorDistrict=createIndoorDistrict(labTextures,{matchPalette:matchPropPalette}),indoorScene=indoorDistrict.layer;scene.addChildAt(indoorScene,scene.getChildIndex(world));
const interiorMask=new Graphics();indoorScene.mask=interiorMask;scene.addChildAt(interiorMask,scene.getChildIndex(world));
if(pixelArt&&!newHeroine){
 const texture=await loadTexture('CodexAsset/'+(pixelActionTrial?'mantle-step-pixel-v3.png':'mantle-step-v2.png'));texture.source.scaleMode='nearest';const c=document.createElement('canvas');c.width=texture.width;c.height=texture.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(texture.source.resource,0,0);const layout=locateSpriteFrames(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height,6,2),reference=Math.max(layout[0][5].h,layout[1][5].h);
 for(const [row,key] of ['slowClimb','stepUp'].entries())clips[key]={frames:layout[row].map(b=>new Texture({source:texture.source,frame:new Rectangle(b.x,b.y,b.w,b.h)})),maxHeight:reference,anchor:{x:.5,y:1},frameStops:key==='slowClimb'?[0,.15,.32,.52,.72,.9]:[0,.14,.32,.5,.72,.88]};
}
if(pixelArt&&!newHeroine&&pixelActionTrial){
 const texture=await loadTexture('CodexAsset/encounter-actions-pixel-v4.png');texture.source.scaleMode='nearest';const c=document.createElement('canvas');c.width=texture.width;c.height=texture.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(texture.source.resource,0,0);
 const layout=locateSpriteFrames(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height,6,3);
 clips.shotFall={frames:layout[2].map(b=>new Texture({source:texture.source,frame:new Rectangle(b.x,b.y,b.w,b.h)})),maxHeight:Math.max(...layout[0].map(b=>b.h)),anchor:{x:.5,y:1}};
}
if(pixelArt&&!newHeroine){
 const throwArt=legacyEncounters?'shoulder-throw-pair-v2.png':'shoulder-throw-bat-officer.png';
 const texture=await loadTexture('CodexAsset/'+throwArt);texture.source.scaleMode='nearest';
 const layout=judoLayout(texture.width,texture.height);
 const reference=texture.height*.267;
 clips.judo={frames:[...layout.map(b=>new Texture({source:texture.source,frame:new Rectangle(b.x,b.y,b.w,b.h)})),...clips.run.frames.slice(0,2)],maxHeight:reference,scales:[...Array(10).fill(1),reference/clips.run.maxHeight,reference/clips.run.maxHeight],anchor:{x:.3,y:.95},anchors:[...layout.map(b=>b.anchor),clips.run.anchors?.[0]||clips.run.anchor||{x:.5,y:1},clips.run.anchors?.[1]||clips.run.anchor||{x:.5,y:1}],frameStops:[0,.07,.14,.21,.29,.37,.45,.54,.63,.72,.82,.92]};
}
if(pixelArt&&!newHeroine&&referenceClimb){
 const texture=await loadTexture('CodexAsset/wall-climb-reference-v1.png');texture.source.scaleMode='nearest';
 const c=document.createElement('canvas');c.width=texture.width;c.height=texture.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(texture.source.resource,0,0);
 const layout=locateSpriteFrames(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height,5,2).flat();
 const frames=layout.map(b=>new Texture({source:texture.source,frame:new Rectangle(b.x,b.y,b.w,b.h)}));
 const common={frames,maxHeight:Math.max(layout[4].h,layout[9].h),anchor:{x:.5,y:1},referenceContacts:REFERENCE_CLIMB_CONTACTS,frameStops:REFERENCE_CLIMB_STOPS};
 clips.slowClimb={...common};clips.climb={...common};clips.hang={...common,frames:frames.slice(1,3),referenceContacts:REFERENCE_CLIMB_CONTACTS.slice(1,3),frameStops:[0,.4]};
}
if(pixelArt&&!newHeroine&&new URLSearchParams(location.search).get('boostArt')!=='run'){
 const texture=await loadTexture('CodexAsset/boost-skate-v1.png');texture.source.scaleMode='nearest';const c=document.createElement('canvas');c.width=texture.width;c.height=texture.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(texture.source.resource,0,0);
 const layout=locateSpriteFrames(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height,6,1)[0];
 clips.skate={frames:layout.map(b=>new Texture({source:texture.source,frame:new Rectangle(b.x,b.y,b.w,b.h)})),maxHeight:Math.max(...layout.map(b=>b.h))/.8,anchors:layout.map((b,i)=>({x:((i+.5)*texture.width/6-b.x)/b.w,y:1})),fps:8};
}
if(clips.roll)clips.faceoff={frames:[clips.roll.frames.at(-1)],maxHeight:clips.roll.maxHeight,anchor:clips.roll.anchors?.at(-1)||clips.roll.anchor,scales:[clips.roll.scales?.at(-1)||1],fps:1};
if(pixelArt&&!newHeroine){
 const sheet=await loadTexture('CodexAsset/katana-courier-actions-v1.png');
 sheet.source.scaleMode='nearest';
 clips.katana={
  frames:KATANA_POSES.map((_,i)=>new Texture({source:sheet.source,frame:new Rectangle(i%3*KATANA_CELL,Math.floor(i/3)*KATANA_CELL,KATANA_CELL,KATANA_CELL)})),
  anchors:KATANA_POSES.map(({pivot:[x,y]})=>({x:x/KATANA_CELL,y:y/KATANA_CELL})),
  maxHeight:87,
 };
}
const shoeLandmarks=new WeakMap();
for(const clip of Object.values(clips))for(const texture of clip.frames||[]){if(shoeLandmarks.has(texture))continue;const f=texture.frame,c=document.createElement('canvas');c.width=f.width;c.height=f.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(texture.source.resource,f.x,f.y,f.width,f.height,0,0,c.width,c.height);shoeLandmarks.set(texture,findPoseFeet(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height));}
const actorMask=new Graphics();scene.addChild(actorMask);actor.mask=actorMask;
const districtScene=new Graphics();scene.addChildAt(districtScene,scene.getChildIndex(silhouette));
const skyline=new Container(),scenery=scene.children.slice(0,scene.getChildIndex(world));
scene.addChildAt(skyline,0);
const skylineShade=new Graphics();
skyline.addChild(...scenery,skylineShade);
const skylineBlur=new BlurFilter({strengthX:14,strengthY:0,quality:1,kernelSize:5,resolution:.65});
const speedEcho=new Container(),echoBlur=new BlurFilter({strengthX:7,strengthY:0,quality:1,kernelSize:5});
const echoes=Array.from({length:4},()=>new Sprite(clips.run.frames[0]));
speedEcho.addChild(...echoes);speedEcho.filters=[echoBlur];speedEcho.visible=false;
scene.addChildAt(speedEcho,scene.getChildIndex(actor));
const katanaBlade=new Graphics(),katanaSheath=new Graphics();
paintKatanaBlade(katanaBlade);
paintKatanaSheath(katanaSheath);
katanaBlade.scale.set(.72);
katanaSheath.scale.set(.72);
katanaBlade.visible=katanaSheath.visible=false;
scene.addChildAt(katanaBlade,scene.getChildIndex(actor)+1);
scene.addChildAt(katanaSheath,scene.getChildIndex(actor));
const skylineArea=new Rectangle();skyline.filterArea=skylineArea;
function updateKatanaBlur(move,w,h,hidden){
 const age=move?move.elapsed-KATANA_WINDUP-KATANA_DASH:Infinity;
 const strength=move?.phase==='dash'?1:move?.phase==='recover'?Math.max(0,1-age/.092):0;
 const shade=move?.phase==='windup'?.16*Math.min(1,move.elapsed/KATANA_WINDUP)
  :move?.phase==='dash'?.66:move?.phase==='recover'?.66*Math.max(0,1-age/.22):0;
 skylineShade.clear();
 if(shade)skylineShade.rect(0,0,w,h).fill({color:0x040611,alpha:shade});
 if(strength){
  skylineArea.width=w;skylineArea.height=h;skylineBlur.strengthX=5+strength*14;
  if(!skyline.filters?.length)skyline.filters=[skylineBlur];
 }else if(skyline.filters?.length)skyline.filters=null;
 speedEcho.visible=strength>0;
 if(!strength)return;
 for(const [i,echo] of echoes.entries()){
  echo.texture=actor.texture;echo.anchor.copyFrom(actor.anchor);echo.scale.copyFrom(actor.scale);
  echo.rotation=actor.rotation;echo.position.set(actor.x-(i+1)*18,actor.y);
  echo.alpha=strength*(hidden?.11-i*.02:.34-i*.065);echo.tint=i%2?0xffac59:0xedcba5;
 }
}

function rect(g,x,y,w,h,color,alpha=1){g.rect(x,y,w,h).fill({color,alpha});}
function drawWallShafts(g,run,{px,w,ground,scroll}){
 for(const face of platformsBetween(run,scroll-px,scroll-px+w+240)){
  if(!face.shaft)continue;
  const {oppositeX,bottom,top,width}=face.shaft;
  const left=px+oppositeX-scroll,right=px+face.x-scroll;
  const ceiling=ground-top,opening=ground-bottom;
  // The contact panel hangs from a service gantry with uprights behind the route.
  for(const x of [left-width-151,left-width-82]){
   rect(g,x,ceiling-18,15,ground-ceiling+18,0x132635);
   rect(g,x+3,ceiling-17,3,ground-ceiling+17,0x2d4852);
   rect(g,x-7,ground-8,28,8,0x1c3545);
  }
  rect(g,left-width-169,ceiling-30,width+173,29,0x152939);
  rect(g,left-width-169,ceiling-30,width+173,4,0x486a71);
  rect(g,left-width-165,ceiling-8,width+165,7,0x0c1a2b);
  for(let x=left-width-152;x<left-10;x+=24)rect(g,x,ceiling-20,9,4,0x37535d);
  rect(g,left-width,ceiling,width,opening-ceiling,0x162c40);
  rect(g,left-width+6,ceiling+8,width-17,opening-ceiling-18,0x223e51);
  rect(g,left-width-4,opening-8,width+7,8,0x101f31);
  rect(g,left-3,ceiling,3,opening-ceiling,0x5ea6a8);
  for(let y=ceiling+18;y<opening-4;y+=34){
   rect(g,left-width+8,y,width-18,2,0x4b7883);
   rect(g,left-7,y,7,7,0xa2e5d1);
  }
  const rooftop=ground-face.h;
  for(let x=right+27;x+78<right+face.w;x+=99){
   rect(g,x,rooftop+176,76,167,0x202c40);
   rect(g,x+5,rooftop+182,66,157,0x303c50);
   for(let row=0;row<4;row++)rect(g,x+11,rooftop+197+row*35,54,3,0x202c40);
  }
  for(let y=rooftop+18;y<opening+64;y+=34)rect(g,right,y,7,7,0xa2e5d1);
 }
}
function line(g,x,y,xx,yy,color,width=2,alpha=1){g.moveTo(x,y).lineTo(xx,yy).stroke({color,width,alpha,cap:'round'});}
function dimensions(){const portrait=app.screen.width<app.screen.height;const scale=Math.min(app.screen.width/(portrait?760:1050),app.screen.height/620);return {scale,w:app.screen.width/scale,h:app.screen.height/scale,ground:app.screen.height/scale*(portrait?.69:.73),px:portrait?145:195};}
function burst(n=7){for(let i=0;i<n;i++)particles.push({x:run.x-10,y:run.y+2,vx:-70-Math.random()*140,vy:30+Math.random()*100,life:.4+Math.random()*.2});}
function pickupBurst(e,color){for(let i=0;i<5;i++)particles.push({x:e.x,y:e.y,vx:-50+Math.random()*100,vy:35+Math.random()*60,life:.45,color});}
function events(){for(const e of run.events){sfx.event(e);if(e.type==='coinPickup'){if(!training&&!practice&&!classic)trailWallet.earn();pickupBurst(e,0xffdfa0);}if(e.type==='boostPickup'){pickupBurst(e,0x93ffed);}if(e.type==='grenadeBlast'){shake=Math.max(4,shake);}if(e.type==='lifeLost'){shake=Math.max(8,shake);burst(9);}if(e.type==='droneStomp'){if(!training&&!practice&&!classic)trailWallet.earn(e.coins);pickupBurst(e,0xffdfa0);pickupBurst(e,0xffdfa0);shake=Math.max(9,shake);}if(e.type==='katanaSlash'){shake=Math.max(7,shake);}if(e.type==='katanaMilestone'&&!training){trailWallet.grantKatana();}if(e.type==='katanaWindup'){recovery=null;motionTrail.reset();}if(e.type==='openingShot'){shake=5;}if(e.type==='openingImpact'){shake=Math.max(shake,3);}if(e.type==='openingEnd'){recovery=null;runPhase=0;message('BREAK CONTACT / RUN');}if(e.type==='judoStart'){recovery=null;motionTrail.reset();message('PERFECT COUNTER / SHOULDER THROW');}if(e.type==='judoImpact'){shake=8;message('SHOULDER THROW / +250');}if(e.type==='judoEnd'){runPhase=0;}if(e.type==='counterMiss'){message('COUNTER MISSED / SLIDE TO ESCAPE');}if(e.type==='officerDown'){message('OFFICER DOWN / +120');shake=Math.max(shake,3);}if(e.type==='officerEvaded'){message('OFFICER EVADED');}if(e.type==='districtLeap'){recovery=null;motionTrail.reset();message('CROSSING / BRACE FOR GLASS');}if(e.type==='glassBreak'){message('GLASS BREAK / KEEP MOVING');shake=11;}if(e.type==='districtLand'){recovery=null;}if(e.type==='districtExit'){message(e.indoors?'INDOOR DISTRICT / KEEP MOVING':'BACK OUTSIDE / KEEP MOVING');}if(e.type==='stepUp'){message('BRACE / STEP UP');recovery=null;}if(e.type==='slowClimb'){message('HARD CLIMB / LOSING MOMENTUM');recovery=null;}if(e.type==='sniperAim'){message('SNIPER LOCK / PREPARE TO SWIPE DOWN');}if(e.type==='sniperWindow'){message('SWIPE DOWN NOW / DODGE');}if(e.type==='sniperDodge'){message('SHOT EVADED / KEEP MOVING');}if(e.type==='roughLanding'){message('HARD LANDING / MOMENTUM LOST');recovery=null;}if(e.type==='roughRecover'){runPhase=0;recovery=null;}if(e.type==='landingRoll'){message('FLOW LANDING / KEEP YOUR PACE');}if(e.type==='grab'){message('LEDGE CAUGHT / PULL UP');}if(e.type==='wallContact'&&!run.traversal?.face.shaft){message('JUMP AGAIN / WALL KICK');}if(e.type==='wallJump'&&!run.traversal?.face.shaft){message('WALL KICK');}if(e.type==='wallMiss'&&!run.traversal?.face.shaft){message(run.pursuit?'MOMENTUM LOST / DRONE CLOSING':'MOMENTUM LOST');} if(['jump','slide','vault','dive','roll','hit','grab','climb','wallJump','wallContact','landingRoll'].includes(e.type))recovery=null;if(e.type==='land')recovery={kind:'land',elapsed:0,duration:.18};if(e.type==='recover')recovery={kind:'recover',elapsed:0,duration:.24};if(e.type==='dead')setMode('dead');if(e.type==='roll'){message('STUMBLE / KEEP MOVING');burst(9);}if(e.type==='vault'){message(e.style==='hand'?'HAND VAULT / BONUS LEAD':'HOP VAULT / BONUS LEAD');}if(e.type==='land'){burst();}if(['land','landingRoll','roughLanding','districtLand'].includes(e.type))footstep=0;if(e.type==='clear'){message(`${run.combo} CLEAN / +${100+Math.min(run.combo,10)*10+(e.vaultBonus||0)}`);}if(e.type==='hit'){motionTrail.reset();message(e.obstacle==='droneShot'?'DRONE SHOT':e.obstacle==='grenade'?'GRENADE BLAST':e.obstacle==='officer'?'BATON HIT':e.obstacle==='gap'?'GAP MISSED':e.obstacle==='sniper'?'SNIPER HIT':e.obstacle==='drone'?'CAUGHT BY THE DRONE':e.obstacle==='slide'?'HEAD IMPACT':'HARD HIT');shake=12;burst(20);const distance=run.x/12;best=Math.max(best,distance);try{localStorage.setItem('afterlight-best',String(best));}catch{}$('best').textContent=Math.floor(best);$('result-label').textContent=e.obstacle==='droneShot'?'DRONE SHOT':e.obstacle==='grenade'?'GRENADE BLAST':e.obstacle==='officer'?'BATON HIT':e.obstacle==='sniper'?'SNIPER HIT':e.obstacle==='drone'?'PURSUIT ENDED':'FIND THE NEXT OPENING';$('result-copy').textContent=`${Math.floor(distance)} m · ${runCoins()} coins, ${run.cleared} clean clears · ${run.score} points. ${e.obstacle==='droneShot'?'Jump over low shots or slide under high shots.':e.obstacle==='grenade'?'Jump over the glowing blast marker.':e.obstacle==='officer'?'Slide into the officer before the baton swing lands.':e.obstacle==='gap'?'Jump before the rooftop edge to clear the gap.':e.obstacle==='sniper'?'Swipe down during the sniper timing window to roll clear.':e.obstacle==='drone'?'The pursuer caught up. Clean vaults and well-timed wall jumps keep your lead.':e.obstacle==='slide'?'Slide under the amber barriers.':e.obstacle==='vault'?'Vault the low teal crates, or jump over them.':'Jump over the tall orange blocks.'}`;$('katana-item').hidden=true;}}
 run.events.length=0;
}

app.ticker.add(ticker=>{
 const frameSeconds=Math.min(.05,ticker.deltaMS/1000);
 const dt=frameSeconds*(movementCue?CUE_TIME_SCALE:1);
 if(movementCue){
  movementCue.remaining-=frameSeconds;
  if(movementCue.remaining<=0)clearMovementCue();
 }
const animate=mode==='menu'||mode==='running';if(animate)clock+=dt*(run.katana?.phase==='windup'?KATANA_SLOWDOWN:1);if(mode==='menu'||(mode==='running'&&grounded(run)&&run.slide===0&&!run.vault&&!run.roll&&!run.roughLanding&&!run.flowRoll&&run.state==='running'))runPhase+=dt*(mode==='menu'?1:run.speed/330);toast=Math.max(0,toast-dt);toastElement.hidden=toast===0;toastElement.style.opacity=String(Math.min(1,toast*3));
 let plantedStep=false;
 if(mode==='running'){if(recovery){recovery.elapsed+=dt;if(recovery.elapsed>=recovery.duration){recovery=null;runPhase=0;}}accumulator+=dt;while(accumulator>=STEP&&(run.state==='running'||run.state==='falling')){tick(run);events();accumulator-=STEP;}if(grounded(run)&&run.slide===0&&!run.vault&&!run.roll&&!run.roughLanding&&!run.flowRoll&&run.state==='running'&&!run.intro&&!run.katana&&!run.traversal&&!run.takedown&&!run.districtTransition&&!run.dodgeRoll&&!(run.pickups?.remaining>0&&run.pickups.strength>.25)){footstep+=dt;if(footstep>Math.max(.16,.22*run.baseSpeed/Math.max(1,run.speed))){footstep=0;plantedStep=true;sfx.footstep();}}}
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy-=400*dt;p.life-=dt;}particles=particles.filter(p=>p.life>0);
 const {scale,w,h,ground:baseGround,px}=dimensions(),scroll=mode==='menu'?clock*65:run.x;
 const cameraTarget=mode==='menu'?0:run.traversal?Math.max(0,run.y):Math.max(0,groundAt(run,run.x));if(animate)cameraHeight+=(cameraTarget-cameraHeight)*(1-Math.exp(-dt*5));const ground=baseGround+cameraHeight;
 const environment=environmentAt(mode==='menu'?0:run.x),mix=0;
 cityLife?.update(dt,{active:animate,w,h,baseGround:districtCity?h:baseGround,cameraHeight,scroll,sourceWidth:cityTexture?.width||1774,sourceHeight:cityTexture?.height||887,runnerX:px,populationAlpha:1-mix});
 livingCity?.update(dt,{w,ground:baseGround+cameraHeight*.18,scroll,pixel:pixelArt,active:animate});
 scene.scale.set(scale);if(animate)shake*=Math.exp(-dt*10);scene.position.set(Math.sin(clock*81)*shake,Math.cos(clock*69)*shake*.35);
 sky.clear();city.clear();world.clear();fx.clear();injury.clear();slideActor.clear();
 if(catwalk)catwalk.update(run,{px,w,h,ground});
 if(districtFar){const size=Math.max(w/districtFar.width,h/districtFar.height),tw=districtFar.width*size,offset=scroll*.055,first=Math.floor(offset/tw);for(let i=0;i<4;i++){const sp=farCity.children[i],n=first+i-1,flip=Math.abs(n%2)===1;sp.scale.set(flip?-size:size,size);sp.position.set(n*tw-offset+(flip?tw:0),h-districtFar.height*size+cameraHeight*.06);}}drawReferenceAtmosphere(atmosphere,{w,ground:baseGround,time:clock,rain:cityLife?.snapshot().weather.intensity||0});
 if(paintedCity){
  const cityBottom=districtCity?h:baseGround,bgScale=Math.max(cityBottom/cityTexture.height,w/cityTexture.width*.65),tileWidth=cityTexture.width*bgScale,offset=scroll*.22,first=Math.floor(offset/tileWidth);for(let i=0;i<4;i++){const sprite=paintedCity.children[i],index=first+i-1,mirrored=Math.abs(index%2)===1;sprite.scale.set(mirrored?-bgScale:bgScale,bgScale);sprite.position.set(index*tileWidth-offset+(mirrored?tileWidth:0),cityBottom-cityTexture.height*bgScale+cameraHeight*.18);}paintedCity.alpha=1-mix;
 }
 if(districtCity){farCity.alpha=1-mix;alternateFar.alpha=mix;alternateCity.alpha=mix;
  for(const [j,layer] of [alternateFar,alternateCity].entries()){
   const texture=alternateTextures[j],size=j?Math.max(h/texture.height,w/texture.width*.65):Math.max(h/texture.height,w/texture.width),tw=texture.width*size,offset=scroll*(j?.22:.055),first=Math.floor(offset/tw);
   for(let i=0;i<4;i++){const sp=layer.children[i],n=first+i-1,flip=Math.abs(n%2)===1;sp.scale.set(flip?-size:size,size);sp.position.set(n*tw-offset+(flip?tw:0),h-texture.height*size+cameraHeight*(j?.18:.06));}
  }
 }
 const counterState=officerCounterState(run);$('officer-alert').hidden=mode!=='running'||!counterState;
 if(counterState){$('officer-alert').classList.toggle('ready',counterState.open);$('officer-title').textContent=counterState.attempted?'SLIDE TO ESCAPE':counterState.open?'THROW NOW':'COUNTER / WAIT';$('officer-count').textContent=counterState.open?Math.max(0,counterState.eta).toFixed(2)+'s':Math.max(0,counterState.eta-counterState.width).toFixed(1)+'s';$('officer-fill').style.width=(Math.max(0,Math.min(1,1-counterState.eta/.6))*100)+'%';}
 const sniperActive=mode==='running'&&['aim','window'].includes(run.sniper?.phase);
 $('sniper-alert').hidden=!sniperActive;
 if(sniperActive){const ready=run.sniper.phase==='window';$('sniper-alert').classList.toggle('ready',ready);$('sniper-title').textContent=ready?'SWIPE DOWN NOW':'SNIPER LOCKING ON';$('sniper-help').textContent=ready?'ROLL TO EVADE / DOWN OR S':'GET READY TO ROLL';$('sniper-count').textContent=Math.max(0,run.sniper.duration-run.sniper.elapsed).toFixed(1)+'s';$('sniper-fill').style.width=(Math.max(0,1-run.sniper.elapsed/run.sniper.duration)*100)+'%';}
 const view=entryView(run,{px,w}),indoorAmount=districtCity&&view.indoorW>0?1:0,fullyInside=districtCity&&view.fullyInside;
 indoorDistrict.update({w,h,ground,scroll,amount:indoorAmount,cameraHeight});
 interiorMask.clear();interiorMask.rect(view.indoorX,0,Math.max(0,view.indoorW),h).fill(0xffffff);
 for(const layer of [sky,city,farCity,paintedCity,alternateFar,alternateCity,livingCity?.layer,cityLife?.layer,atmosphere,sniperScene])if(layer)layer.visible=!fullyInside;
 const regions=districtRegions(run,{px,w});
 updateGardensBackdrop(regions.find(region=>region.id==='gardens'),{w,h,scroll});
 document.querySelector('footer span').textContent=environment.name.toUpperCase();
 drawDistrictBuilding(districtScene,run,{w,h,ground,view});
 drawSniperEncounter(sniperScene,run,{w,h,ground,px,cameraHeight,scroll,commercial:mix,sprite:sniperActor,mask:sniperMask,textures:{level:sniperTexture,down:sniperDownTexture}});
 const palette=codexArt?[0x070d21,0x10162b,0x19213b,0x193341,0x27414b,0x273b48]:[0x142337,0x1d3045,0x344458,0x675f6b,0xa37a78,0xe3a17c];for(let i=0;i<72;i++){const f=i/71*5,a=palette[Math.floor(f)],b=palette[Math.min(5,Math.floor(f)+1)],t=f%1;let color=0;for(const shift of [16,8,0])color|=Math.round(((a>>shift)&255)*(1-t)+((b>>shift)&255)*t)<<shift;rect(sky,0,i*h/72,w,h/72+1,color);}if(!codexArt)sky.circle(w*.8,h*.31,64).fill({color:0xffd4a2,alpha:.12});if(!codexArt)sky.circle(w*.8,h*.31,44).fill(0xffd4a2);
 if(!codexArt)for(let layer=0;layer<3;layer++){const unit=layer===0?100:layer===1?135:185,offset=scroll*(.07+layer*.13),base=ground+layer*35;for(let i=-1;i<w/unit+2;i++){const n=i+Math.floor(offset/unit),x=i*unit-offset%unit,seed=Math.abs(Math.sin(n*12.989+layer*78.3)),bh=60+seed*(180+layer*25),bw=unit*.85,col=[0x77717d,0x465367,0x26394e][layer];rect(city,x,base-bh,bw,bh,col);rect(city,x+8,base-bh-6,bw-16,6,col);for(let row=0;row<bh/24-1;row++)for(let k=0;k<bw/22-1;k++)if(Math.sin(n*9+row*7+k*3)>.1)rect(city,x+10+k*22,base-bh+16+row*24,5,8,0xffd3a0,.13+layer*.06);}}
 if(!districtCity){rect(world,0,ground,w,h-ground,0x101d2c);rect(world,0,ground,w,5,(codexArt?0x78e5dc:0xffc28a));rect(world,0,ground+5,w,11,0x4c515d);for(let i=-1;i<w/150+2;i++){const x=i*150-scroll%150;rect(world,x,ground+27,120,3,0x263b4d);line(world,x,ground+17,x-60,h,0x243548,2);}
 if(codexArt){for(let i=0;i<14;i++){const rx=((i*193-scroll*.9)%(w+180)+w+180)%(w+180)-90;line(world,rx,ground+25+i%4*13,rx+45+i%3*20,ground+25+i%4*13,i%2?0x6bd8dc:0xd977b0,1,.15);}}
 }
 const next=run.obstacles.find(o=>!o.cleared&&o.x+o.w>run.x-10);
 if(districtCity){
  for(const region of regions)drawSuspendedWalkways(world,run,{px,w,h,ground,indoor:region.id==='exchange',start:region.x,end:region.x+region.w});
 }else{drawStreetDeck(world,run,{px,w,h,ground});drawRooftops(world,run,{px,w,h,ground});}if(obstacleScene)obstacleScene.update(run,{px,w,ground,indoor:environment.indoors});else drawObstacles(world,run,{px,w,ground});
 drawWallShafts(world,run,{px,w,ground,scroll});
 officerScene.update(run,{px,scroll,ground,w});pickupScene.update(run,{px,w,ground,time:clock});
 const isMenu=mode==='menu',x=isMenu?w*.76:px,lift=isMenu?0:run.y;


 for(const p of particles)fx.circle(px+p.x-run.x,ground-p.y,2*p.life).fill({color:p.color||0xffd1a0,alpha:p.life});
 const selected=originalCharacter?{clip:run.action==='vault'?clips.vault:run.y>0?clips.jump:clips.run,key:run.y>0?'jump':'run'}:actionPose(run,recovery,runPhase,clips,isMenu);
 const clip=selected.clip;
 const progress=run.vault?run.vault.t:Math.max(0,Math.min(1,run.actionTime/(2*760/2100)));
 const frame=originalCharacter?(clip===clips.run?Math.floor(runPhase*26)%clip.frames.length:Math.min(clip.frames.length-1,Math.floor(progress*clip.frames.length))):selected.frame;
 displayedAnimation=selected.key;displayedFrame=frame;
 actor.texture=clip.frames[frame];const anchor=clip.anchors?.[frame]||clip.anchor;actor.anchor.set(anchor?.x??.5,anchor?.y??1);const modelProfile=calibratedModel?characterScaleProfile(actor.texture.source.label):{family:'source',factor:1};const size=117/clip.maxHeight*(clip.scales?.[frame]||1)*modelProfile.factor;modelScaleSnapshot={...modelProfile,scale:size,viewportScale:scale};const squash=run.landing>0&&(!calibratedModel||selected.key==='run')?Math.sin(run.landing/.16*Math.PI)*.07:0;const facingLeft=!isMenu&&(run.traversal?.shaftSide==='opposite'||run.traversal?.shaftLeg==='opposite');actor.scale.set((facingLeft?-1:1)*size*(1+squash),size*(1-squash));actor.position.set(x+(run.intro?openingActorOffset(run.intro.elapsed):0),ground-lift+2);

 actor.rotation=selected.key==='katana'?0:run.katana?.phase==='windup'?-.14:run.katana?.phase==='dash'?.23:0;
 const contact=pixelArt&&!newHeroine?actionContact(run,selected.key,frame,{feet:shoeLandmarks.get(actor.texture),referenceContacts:clip.referenceContacts}):null,aligned=alignContact({x:actor.x,y:actor.y},actor.anchor,actor.texture.width,actor.texture.height,actor.scale.x,actor.scale.y,contact,{px,scroll:run.x,ground});actor.position.set(aligned.x,aligned.y);contactSnapshot=aligned.contact;
 const shoes=shoeLandmarks.get(actor.texture)||[{x:.5,y:.99}];
 if(!run.takedown&&!run.traversal&&!run.roll&&!run.vault&&!run.districtTransition&&run.state==='running'&&run.y<=groundAt(run,run.x)+.01){const lowest=Math.max(...shoes.map(p=>actor.y+(p.y-actor.anchor.y)*actor.texture.height*actor.scale.y));actor.y-=Math.max(0,lowest-(ground-groundAt(run,run.x)));}
 const settling=run.traversal&&((run.traversal.kind==='stepUp'&&run.traversal.t>.74)||(run.traversal.kind==='slowClimb'&&(clip.referenceContacts?frame>=8:frame===5))||(run.traversal.kind==='climb'&&run.traversal.t>.85));
 if(settling){const feet=poseFeetWorld(shoes,{x:actor.x,y:actor.y,anchor:actor.anchor,width:actor.texture.width,height:actor.texture.height,scaleX:actor.scale.x,scaleY:actor.scale.y},{px,scroll:run.x,ground}),front=feet.reduce((a,b)=>a.x>b.x?a:b);if(front.x>=run.traversal.face.x){const lift=Math.max(0,run.traversal.face.h-front.y);actor.y-=lift;if(contactSnapshot)contactSnapshot.actualY-=lift;}}
 actorMask.clear();actorMask.rect(-200,-200,w+400,h+600).fill(0xffffff);
 for(const p of walkwaySurfaces(run,run.x-px-200,run.x-px+w+200)){
  const sx=px+p.x-run.x,sy=ground-p.h+1;
  actorMask.rect(sx,sy,p.w,Math.max(1,h+400-sy)).cut();
 }
 const displayedFeet=poseFeetWorld(shoes,{x:actor.x,y:actor.y,anchor:actor.anchor,width:actor.texture.width,height:actor.texture.height,scaleX:actor.scale.x,scaleY:actor.scale.y},{px,scroll:run.x,ground});
 sfx.update(run,{running:mode==='running',skating:selected.key==='skate'&&grounded(run)});
 grindSparks.update(dt,{active:mode==='running',skating:selected.key==='skate'&&run.state==='running'&&grounded(run),feet:displayedFeet,floorAt:fx=>groundAt(run,fx)});grindSparks.draw(fx,{px,scroll:run.x,ground});
 const stepStyle=STEP_STYLES[trailWallet.state.equippedSteps];
 if(stepStyle.highlight&&mode==='running'&&run.state==='running'&&selected.key==='run'&&grounded(run)){
  const planted=displayedFeet.reduce((lowest,foot)=>foot.y<lowest.y?foot:lowest);
  const floor=groundAt(run,planted.x);
  const contact=Math.max(0,1-Math.abs(planted.y-floor)/9);
  if(contact)drawSoleLight((x,y,w,h,color,alpha)=>rect(fx,x,y,w,h,color,alpha),stepStyle.highlight,px+planted.x-scroll,ground-floor,contact*.85);
  if(plantedStep)stepEffects.plant(stepStyle,{x:planted.x,y:floor});
 }
 stepEffects.draw(fx,mode==='running'?dt:0,{px,scroll:run.x,ground});
 const trailStyle=trailWallet.state.equipped;
 motionTrail.update(dt,run,mode==='running'&&!isMenu,displayedFeet,trailStyle!=='violet');motionTrail.draw(fx,{px,scroll:run.x,ground,style:TRAIL_STYLES[trailStyle]});
 if(run.shot&&!isMenu){const t=Math.min(1,run.fallTime/.75);actor.x+=52*t*t*(3-2*t);}
 if(run.shot&&run.fallTime<.32){const t=run.fallTime,alpha=1-t/.32;injury.circle(actor.x+8,actor.y-66,3).fill({color:0x923b54,alpha});for(let i=0;i<5;i++)injury.rect(actor.x+8-t*(12+i*9),actor.y-65+t*t*90+i*3,2,3).fill({color:0xa64056,alpha});}
 const katanaArt=selected.key==='katana'?KATANA_POSES[frame]:null;
 const grip=katanaArt&&{
  x:actor.x+(katanaArt.grip[0]-katanaArt.pivot[0])*actor.scale.x,
  y:actor.y+(katanaArt.grip[1]-katanaArt.pivot[1])*actor.scale.y,
  angle:katanaArt.angle,
 };
 drawKatana(fx,katanaBlade,katanaSheath,run.katana,{px,ground,scroll,y:run.y,grip,hidden:selected.hidden??run.katana?.phase==='dash'});
 updateKatanaBlur(run.katana,w,h,selected.hidden);
 characterFinish?.update({x:actor.x*scale+scene.x,y:actor.y*scale+scene.y,scale});
 silhouette.texture=actor.texture;silhouette.anchor.copyFrom(actor.anchor);
 const airHeight=Math.max(0,lift-groundAt(run,run.x));silhouette.position.set(actor.x+10+airHeight*.35,ground-groundAt(run,run.x)+7);silhouette.scale.set(size*(1+airHeight*.001),-size*.32);silhouette.skew.set(-.8,0);silhouette.alpha=Math.max(.12,.42-airHeight*.0013);silhouette.visible=actor.visible;actor.visible=!selected.hidden&&(!originalCharacter||run.slide===0||isMenu);actor.alpha=!run.katana&&run.time<run.invulnerableUntil&&!isMenu?(Math.floor(run.time*14)%2?.52:1):1;silhouette.visible=actor.visible&&!run.gapFall;
 if(originalCharacter&&run.slide>0&&!isMenu){const y=ground;line(slideActor,x-27,y-12,x+8,y-23,0x2cb5bd,14);slideActor.circle(x+24,y-30,8).fill(0x172434);line(slideActor,x-23,y-9,x+5,y-5,0x172434,10);line(slideActor,x+1,y-16,x+29,y-8,0x172434,9);line(slideActor,x+17,y-7,x+36,y-7,0xffad78,5);line(slideActor,x-10,y-24,x+12,y-22,0xe2ecdf,2);if(Math.random()<dt*40)burst(1);}
 airThreatScene.update(mode==='menu'?null:run.airThreats?.active,{px,scroll,ground,clock});
 droneSquad.update(run,{clock,px,w,ground,fx,visible:mode!=='menu',dt:mode==='running'?dt:0});
 if(run.pursuit?.warning&&mode==='running'){warningBeep+=dt;if(warningBeep>.6){warningBeep=0;sfx.play('warning');}for(const side of [-1,1]){fx.moveTo(x+side*21,ground-lift-84).lineTo(x+side*27,ground-lift-84).lineTo(x+side*27,ground-lift-72).stroke({color:0xff505c,width:1,alpha:.42});}}
 $('pursuit').hidden=!run.pursuit||mode==='menu';if(run.pursuit){$('lead').textContent=Math.max(0,Math.round(run.pursuit.gap/12));$('lead-fill').style.width=Math.max(0,Math.min(100,run.pursuit.gap/(run.pursuit.gap+220)*100))+'%';$('pursuit').classList.toggle('danger',run.pursuit.warning);$('pursuit-status').textContent=run.intro?'DRONE FIRE':run.pursuit.scanTime>0?'TARGET SCAN':run.pursuit.warning?'DRONE CLOSING':run.pursuit.catchupDebt>1?'CLOSING THE GAP':run.pursuit.gap>700?'SIGNAL FADING':'PURSUIT DISTANCE';}
 if(mode==='running'){
 updatePixelNumber($('coin-count'),$('coin-digits'),runCoins(),'#ffe183');$('pickup-hud').hidden=!run.pickups&&!run.bonusCoins;$('boost-status').hidden=!(run.pickups&&(run.pickups.remaining>0||run.pickups.strength>.03));$('boost-seconds').textContent=(run.pickups?.remaining||0).toFixed(1);$('boost-meter').style.width=((run.pickups?.remaining||0)/BOOST_DURATION*100)+'%';
 updatePixelNumber($('distance'),$('distance-digits'),Math.floor(run.x/12),'#e8fff8');
 $('lives').setAttribute('aria-label',run.lives===1?'1 life':run.lives+' lives');
 const livesHud=$('lives');
 while(livesHud.children.length<run.maxLives){const heart=document.createElement('i');heart.className='life';livesHud.append(heart);}
 while(livesHud.children.length>run.maxLives)livesHud.lastElementChild.remove();
 for(const [index,heart] of [...livesHud.children].entries())heart.classList.toggle('spent',index>=run.lives);
 const katanaButton=$('katana-item');
 katanaButton.hidden=mode!=='running'||!!run.intro||!run.katanaCharges;
 if(!katanaButton.hidden){katanaButton.classList.toggle('ready',!!katanaTarget(run));$('katana-count').textContent=run.katanaCharges;}
$('pace').textContent=`${Math.round(run.speed/run.baseSpeed*100)}% pace / ${run.score} pts`;
 const face=nextFace(run);
 const counter=officerCounterState(run);
 if(tutorialsEnabled&&run.state==='running'){
  showTutorial(nextTutorial(run,tutorialSeen,{next,face,counter,grounded:grounded(run)}));
 }
 }
});
setMode('menu');bootReady=true;playButton.disabled=false;$('shop-open').disabled=false;boot.complete();
// Read-only snapshot for repeatable browser QA; gameplay still goes through real input.
window.runnerSnapshot=()=>({mode,equippedTrail:trailWallet.state.equipped,equippedSteps:trailWallet.state.equippedSteps,stepEffects:stepEffects.snapshot(),coins:runCoins(),katana:run.katana?.phase??null,katanaBlur:!!skyline.filters?.length,katanaBodyVisible:actor.visible,katanaCharges:run.katanaCharges??0,lives:run.lives,maxLives:run.maxLives,audio:sfx.snapshot(),music:music.snapshot(),airThreats:run.airThreats,actorFacing:actor.scale.x<0?'left':'right',grindSparks:grindSparks.snapshot(),skateFrameCount:clips.skate?.frames.length||0,pickups:run.pickups?{...run.pickups,items:run.pickups.items.map(p=>({...p}))}:null,pickupPlacements:pickupScene.snapshot(),intro:run.intro?{...run.intro}:null,courseSeed:run.courseSeed,obstacleProps:obstacleScene?.snapshot()||null,characterScale:modelScaleSnapshot,pixelFinish:characterFinish?.snapshot()||null,referenceClimb,baseSpeed:run.baseSpeed,counter:officerCounterState(run),takedown:run.takedown?{...run.takedown}:null,officers:run.officers?{...run.officers,actors:run.officers.actors.map(e=>({...e}))}:null,officerPlacements:officerScene.snapshot(),actionArt:pixelActionTrial?'pixel-trial':'previous',impactShake:shake,poseFeet:poseFeetWorld(shoeLandmarks.get(actor.texture)||[{x:.5,y:.99}],{x:actor.x,y:actor.y,anchor:actor.anchor,width:actor.texture.width,height:actor.texture.height,scaleX:actor.scale.x,scaleY:actor.scale.y},{px:dimensions().px,scroll:run.x,ground:dimensions().ground+cameraHeight}),terrainMask:true,entryView:entryView(run,dimensions()),gaps:run.gaps,upcomingGap:nextGap(run),gapsCleared:run.gapsCleared,indoorScene:{...indoorDistrict.snapshot(),visible:indoorScene.visible,amount:indoorScene.alpha,outdoorVisible:!!paintedCity?.visible},transitions:run.transitions,nextDistrict:run.nextDistrict,districtTransition:run.districtTransition?{...run.districtTransition}:null,actorX:actor.x,shotFrameCount:clips.shotFall?.frames.length,contact:contactSnapshot,environment:environmentAt(run.x),sniperPlacement:sniperScene.sniperPlacement,sniper:run.sniper?{...run.sniper}:null,dodgeRoll:run.dodgeRoll?{...run.dodgeRoll}:null,shot:run.shot,tutorials:[...tutorialSeen],tutorialOpen:currentTutorial,movementCue:movementCue?.key??null,district:districtCity?{layers:2,parallax:[.055,.22],openWalkways:true,adsBehindBuildings:!livingCity||skyline.getChildIndex(livingCity.layer)<skyline.getChildIndex(paintedCity),farX:farCity.children.map(s=>s.x),midX:paintedCity.children.map(s=>s.x)}:null,terrain:run.terrain,groundHeight:groundAt(run,run.x),traversal:run.traversal?{kind:run.traversal.kind,t:run.traversal.t,face:run.traversal.face,shaftSide:run.traversal.shaftSide,shaftLeg:run.traversal.shaftLeg}:null,pursuit:run.pursuit?{...run.pursuit}:null,upcomingFace:nextFace(run),cameraHeight,time:run.time,x:run.x,y:run.y,vy:run.vy,diving:run.diving,slide:run.slide,slideReadyAt:run.slideReadyAt,action:run.action,cleared:run.cleared,score:run.score,speed:run.speed,next:run.obstacles.find(o=>!o.cleared),loaded:true,character:originalCharacter?'original':codexArt?'codex-'+art:'ludo-3d',runFrame:Math.floor(runPhase*(clips.run.fps||26))%clips.run.frames.length,practice,roll:run.roll?{t:run.roll.t,duration:run.roll.duration}:null,flowRoll:run.flowRoll?{...run.flowRoll}:null,edgeSlide:run.edgeSlide,vault:run.vault?{style:run.vault.style,t:run.vault.t}:null,trail:motionTrail.snapshot(),cityLife:cityLife?.snapshot(),droneHeight:52,droneSquad:droneSquad.snapshot(),roughLanding:run.roughLanding?{...run.roughLanding}:null,roofDrop:run.roofDrop?{...run.roofDrop}:null,state:run.state,fallTime:run.fallTime,shadowUsesActorTexture:silhouette.texture===actor.texture,art,heroine:pixelCourier?'courier-pixel-v2':newHeroine?'courier-v1':'previous',editedSheet:useEditedSheet,sizeNormalized:normalizeSize&&!experimentalMotion,sizeCalibration:clips.run.calibration?.map(c=>({scale:c.scale,anchor:c.anchor,headHeight:c.head?.h,correctedHeadHeight:c.head?c.head.h*c.scale:null})),motion:redrawnMotion?'pixelod-redrawn':pixelodMotion?'pixelod':experimentalMotion?'experimental':'original',pixelodColors:pixelodMotion?pixelodColors:null,animationFrames:clips[displayedAnimation]?.frames.length||clips.run.frames.length,runFrameCount:clips.run.frames.length,city:livingCity?.snapshot(),animation:displayedAnimation,animationFrame:displayedFrame});
}catch(error){console.error(error);boot.fail(error);}







