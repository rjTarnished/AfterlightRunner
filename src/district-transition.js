import {environmentAt,ENVIRONMENT_DISTANCE} from './environment.js';
export const GLASS_APPROACH=260,GLASS_LANDING=200,BUILDING_EXIT=760;
export function districtReserved(x){const b=Math.floor((x+1050)/ENVIRONMENT_DISTANCE)*ENVIRONMENT_DISTANCE;return b>0&&x<=b+1500;}
export function trimDistrictPlatforms(platforms,left,right){
 let pieces=platforms;
 for(let b=Math.max(ENVIRONMENT_DISTANCE,Math.ceil((left-1250)/ENVIRONMENT_DISTANCE)*ENVIRONMENT_DISTANCE);b<right+900;b+=ENVIRONMENT_DISTANCE){
  const lo=b-900,hi=b+1250,next=[];
  for(const p of pieces){const end=p.x+p.w;if(end<=lo||p.x>=hi){next.push(p);continue;}if(p.x<lo)next.push({...p,w:lo-p.x});if(end>hi)next.push({...p,x:hi,w:end-hi,id:p.id+':exit'});}
  pieces=next;
 }
 return pieces;
}
export function beginDistrict(run){
 if(!run.transitions||run.districtTransition||run.x<run.nextDistrict-GLASS_APPROACH)return false;
 const boundary=run.nextDistrict;
 if(run.x>boundary+BUILDING_EXIT){run.nextDistrict=(Math.floor(run.x/ENVIRONMENT_DISTANCE)+1)*ENVIRONMENT_DISTANCE;return false;}
 if(!environmentAt(boundary-260).indoors&&!environmentAt(boundary).indoors){
  if(run.x>=boundary-34){
   run.previousDistrict=boundary;run.nextDistrict=boundary+ENVIRONMENT_DISTANCE;
   run.events.push({type:'districtExit',indoors:false});
  }
  return false;
 }
 run.districtTransition={boundary,startX:run.x,startY:run.y,phase:'leap',progress:0,broken:false,landed:false,elapsed:0};
 run.buffer=null;run.vy=0;run.slide=0;run.diving=false;run.vault=null;run.roll=null;run.flowRoll=null;run.roughLanding=null;run.roofDrop=null;run.edgeSlide=false;run.traversal=null;run.action='glassLeap';run.actionTime=0;
 run.events.push({type:'districtLeap'});return true;
}
export function advanceDistrict(run,dt,speed){
 const tr=run.districtTransition;tr.elapsed+=dt;run.x+=speed*dt;run.speed=speed;run.actionTime+=dt;
 const landing=tr.boundary+GLASS_LANDING,u=Math.max(0,Math.min(1,(run.x-tr.startX)/(landing-tr.startX)));
 tr.progress=u;
 if(run.x<landing){run.y=tr.startY*(1-u)+115*Math.sin(Math.PI*u);tr.phase=run.x<tr.boundary?'leap':'fall';run.action='glassLeap';}
 else{run.y=0;run.action='run';tr.phase=run.x<tr.boundary+BUILDING_EXIT-110?'inside':'exit';if(!tr.landed){tr.landed=true;run.landing=.12;run.events.push({type:'districtLand'});}}
 if(!tr.broken&&run.x>=tr.boundary-34){tr.broken=true;run.events.push({type:'glassBreak'});}
 if(run.x>=tr.boundary+BUILDING_EXIT){run.previousDistrict=tr.boundary;run.districtTransition=null;run.nextDistrict=tr.boundary+ENVIRONMENT_DISTANCE;run.action='run';run.actionTime=0;run.y=0;run.events.push({type:'districtExit',indoors:environmentAt(tr.boundary).indoors});}
}
