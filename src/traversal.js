import {gapsBetween} from './roof-gaps.js';
import {referenceClimbPath} from './reference-climb.js';
import {districtReserved,trimDistrictPlatforms} from './district-transition.js';
import {rewardPursuit,pursuitMistake} from './pursuit.js';
import {recoveryScaleAt,speedAt} from './pace.js';
import {onTransitConnector} from './environment.js';
export {tickPursuit} from './pursuit.js';
// World-height course and traversal simulation. No renderer dependencies.
export const TRAVERSAL_START=3400;
const WALL_HEIGHT=285,SHAFT_HEIGHT=385;
export function platformsBetween(run,left,right){
 if(!run.terrain)return [];
 const platforms=[];
 for(let cycle=Math.max(0,Math.floor((left-TRAVERSAL_START-4000)/6200));cycle<Math.ceil((right-TRAVERSAL_START)/6200)+1;cycle++){
  const start=TRAVERSAL_START+cycle*6200;
  for(const [offset,w,h,kind] of [[0,1050,108,'ledge'],[2100,1150,WALL_HEIGHT,'wall'],[4050,950,74,'ledge']]){
   // Mix elevated runs with open approaches instead of repeating all three rises.
   if((cycle%3===1&&kind==='wall')||(cycle%3===2&&offset===4050))continue;
   const x=start+offset;
   if(run.transitions&&onTransitConnector(x))continue;
   const shaft=run.gaps&&offset===4050&&cycle%4===0&&
    (!run.transitions||(!districtReserved(x-280)&&!districtReserved(x+620)));
   const kickDeck=!!shaft||(run.gaps&&kind==='wall');
   const p={x,w:kickDeck?620:w,h:shaft?SHAFT_HEIGHT:h,kind:shaft?'wall':kind,id:`${cycle}:${offset}`,kickDeck};
   if(shaft)p.shaft={oppositeX:x-164,bottom:132,top:p.h+26,width:62};
   if(p.x+p.w>=left&&p.x<=right)platforms.push(p);
  }
 }
 return run.transitions?trimDistrictPlatforms(platforms,left,right):platforms;
}
export function groundAt(run,x){return platformsBetween(run,x,x).find(p=>x>=p.x&&x<p.x+p.w)?.h||(gapsBetween(run,x,x).some(g=>x>=g.x&&x<g.x+g.w)?-240:0);}
export function grounded(run){return !run.traversal&&run.y<=groundAt(run,run.x)+.01&&run.vy<=0;}
export function nextFace(run){return platformsBetween(run,run.x-20,run.x+1800).find(p=>p.x>=run.x-16)||null;}
const emit=(run,type)=>run.events.push({type});
export function terrainSafeObstacle(run,x,w){
 const recovery=620*recoveryScaleAt(x),rise=Math.max(300,speedAt(x,run.baseSpeed)*1.18*.8),margin=380*recoveryScaleAt(x);
 return gapsBetween(run,x-margin,x+w+margin).length===0&&platformsBetween(run,x-recovery-30,x+w+330).every(p=>
  (x+w<p.x-280||x>p.x+rise)&&(x+w<p.x+p.w-280||x>p.x+p.w+recovery));
}
export function beginHang(run,face){
 const mantle=run.y>face.h-65;
 run.traversal={kind:mantle?'climb':'hang',face,t:0,duration:mantle?.42:.16,startPose:mantle?.4:0,startX:run.x,startY:run.y};
 run.vy=0;run.diving=false;run.slide=0;run.buffer=null;run.action=mantle?'climb':'hang';run.actionTime=0;emit(run,'grab');if(mantle)emit(run,'climb');
}
function beginShaftContact(run,face,shaftSide){
 run.traversal={kind:'wall',face,shaftSide,t:0,duration:.55};
 run.vy=0;run.buffer=null;run.action='wall';run.actionTime=0;
 emit(run,'wallContact');
}
function beginShaftFlight(run,face,shaftLeg){
 run.traversal={kind:'wallJump',face,shaftLeg,t:0,duration:shaftLeg==='retry'?.55:.42,startX:run.x,startY:run.y};
 run.buffer=null;run.action='wallJump';run.actionTime=0;run.vy=0;run.diving=false;run.slide=0;
 emit(run,shaftLeg==='retry'?'wallMiss':'wallJump');
}
function tickShaftFlight(run,tr,smooth){
 const {face,shaftLeg,t,startX,startY}=tr;
 const targetX=shaftLeg==='opposite'?face.shaft.oppositeX+20:face.x-(shaftLeg==='retry'?111:16);
 const targetY=shaftLeg==='opposite'?Math.min(face.h-109,Math.max(face.shaft.bottom+10,startY+150))
  :shaftLeg==='retry'?groundAt(run,targetX):face.h-48;
 run.x=startX+(targetX-startX)*smooth(t);
 run.y=startY+(targetY-startY)*t+Math.sin(Math.PI*t)*(shaftLeg==='retry'?0:28);
 if(t!==1)return;
 if(shaftLeg==='opposite')beginShaftContact(run,face,'opposite');
 else if(shaftLeg==='exit')beginHang(run,face);
 else{run.traversal=null;run.action='run';run.actionTime=0;}
}
export function tickTraversal(run,dt){
 const tr=run.traversal,face=tr.face;tr.t=Math.min(1,tr.t+dt/tr.duration);
 const smooth=t=>t*t*(3-2*t);
 if(tr.kind==='wall'){
  if(face.shaft){
   run.x=tr.shaftSide==='opposite'?face.shaft.oppositeX+20:face.x-16;
   if(run.buffer?.action==='jump')beginShaftFlight(run,face,tr.shaftSide==='opposite'?'exit':'opposite');
   else if(tr.t===1)beginShaftFlight(run,face,'retry');
   return;
  }
  run.x=face.x-16;run.y=Math.max(groundAt(run,run.x),run.y-42*dt);
  if(run.buffer?.action==='jump'){
   run.traversal={kind:'wallJump',face,t:0,duration:.48,startX:run.x,startY:run.y};run.buffer=null;run.wallLocked=face.id;run.action='wallJump';run.actionTime=0;emit(run,'wallJump');
  }else if(tr.t===1){beginSlowClimb(run,face);}
 }else if(tr.kind==='wallJump'){
  if(tr.shaftLeg){tickShaftFlight(run,tr,smooth);return;}
  run.x=tr.startX-44*Math.sin(tr.t*Math.PI);run.y=tr.startY+Math.min(175,face.h-98-tr.startY)*Math.sin(tr.t*Math.PI/2);
  if(tr.t===1){if(run.y+100>=face.h)beginHang(run,face);else{run.traversal=null;run.vy=-80;}}
 }else if(tr.kind==='hang'){
  run.x=tr.startX+(face.x-16-tr.startX)*smooth(tr.t);
  run.y=tr.startY+(face.h-102-tr.startY)*smooth(tr.t);
  if(tr.t===1){run.traversal={kind:'climb',face,t:0,duration:.56,startX:run.x,startY:run.y};run.action='climb';run.actionTime=0;emit(run,'climb');}
 }else if(tr.kind==='stepUp'){
  run.y=tr.startY+(face.h-tr.startY)*smooth(Math.min(1,tr.t/.75));
  run.x=tr.startX+(face.x+48-tr.startX)*smooth(Math.max(0,(tr.t-.70)/.30));
  if(tr.t===1){run.traversal=null;run.y=face.h;run.vy=0;run.action='run';run.wallLocked=null;run.landing=.12;emit(run,'land');}
 }else if(tr.kind==='slowClimb'){
  const t=tr.t,reach=smooth(Math.min(1,t/.28)),pull=smooth(Math.max(0,(t-.28)/.72)),hang=Math.max(tr.startY,face.h-102);
  run.x=tr.startX+(face.x+36-tr.startX)*smooth(Math.max(0,(t-.64)/.36));
  run.y=tr.startY+(hang-tr.startY)*reach+(face.h-hang)*pull;
  if(run.referenceClimb){const pose=referenceClimbPath(tr);run.x=pose.x;run.y=pose.y;}
  if(t===1){run.traversal=null;run.y=face.h;run.vy=0;run.action='run';run.wallLocked=null;run.landing=.14;emit(run,'land');}
 }else if(tr.kind==='climb'){
  run.x=tr.startX+(face.x+48-tr.startX)*smooth(tr.t);run.y=tr.startY+(face.h-tr.startY)*smooth(tr.t);
  if(tr.t===1){run.traversal=null;run.y=face.h;run.vy=0;run.action='run';run.landing=.12;run.wallLocked=null;rewardPursuit(run,32);emit(run,'land');}
 }
}
export function resolveTerrain(run,previousX){
 if(!run.terrain||run.traversal)return;
 const face=platformsBetween(run,previousX-20,run.x+20).find(p=>previousX<p.x&&run.x+16>=p.x&&run.x<p.x+30&&run.y<p.h-1);
 if(!face)return;
 run.x=face.x-16;
 if(face.shaft){
  if(run.y>groundAt(run,run.x)+8&&!run.diving)beginShaftContact(run,face,'entry');
  else beginShaftFlight(run,face,'retry');
  return;
 }
 if(run.y>groundAt(run,run.x)+8&&!run.diving){
  if(run.y+100>=face.h){beginHang(run,face);return;}
  if(face.kind==='wall'&&run.wallLocked!==face.id){run.traversal={kind:'wall',face,t:0,duration:.4};run.vy=0;run.action='wall';run.actionTime=0;emit(run,'wallContact');return;}
 }
 beginSlowClimb(run,face);
}

function beginSlowClimb(run,face){
 const floor=groundAt(run,run.x),low=face.h-floor<=115,kind=low?'stepUp':'slowClimb';
 run.traversal={kind,face,t:0,duration:low?.92:1.9,startX:face.x-16,startY:Math.max(floor,run.y),floor};run.vy=0;run.combo=0;run.buffer=null;run.wallLocked=null;run.slide=0;run.diving=false;run.action=kind;run.actionTime=0;pursuitMistake(run,'wall');emit(run,kind);
}
