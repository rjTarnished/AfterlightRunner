import {airThreatReserved} from './air-threats.js';
import {groundAt,platformsBetween} from './traversal.js';
import {officerReserved} from './officers.js';
import {gapsBetween} from './roof-gaps.js';
import {districtReserved} from './district-transition.js';
import {encounterRandom} from './encounter-rhythm.js';
export {BOOST_CAP,BOOST_MULTIPLIER} from './pace.js';
import {BOOST_CAP,BOOST_MULTIPLIER,speedAt,recoveryScaleAt} from './pace.js';
export const COIN_POINTS=10,BOOST_DURATION=6;
export const BOOST_SPACING_MIN=9600,BOOST_SPACING_SPREAD=3600;
export const PICKUP_RETENTION=640,PICKUP_SEPARATION=85;
export function coinArc(x,floor,speed=380){return Array.from({length:7},(_,i)=>{
 const t=(i*40+20)/speed,reach=760*t-1050*t*t+85;
 const height=Math.min(215,120+95*Math.sin(Math.PI*i/6)+Math.max(0,speed-480)*.2*(i/6)**4);
 return {x:x+i*40,y:floor+(speed>480&&i>0?Math.max(120,Math.min(height,reach)):height)};
});}
export function createPickups(offset=0){return {coins:0,boosts:0,remaining:0,strength:0,nextCoins:offset+180,nextBoost:offset+2400,nextArc:offset+1300,arcGroups:0,coinGroups:0,boostGroups:0,serial:0,coinRanges:[],routes:[],items:[]};}
export function boostedSpeed(run,base){return run.pickups?Math.min(BOOST_CAP,base*(1+(BOOST_MULTIPLIER-1)*run.pickups.strength)):base;}
export function tickPickupTimers(run,dt){
 const s=run.pickups;if(!s)return;s.remaining=Math.max(0,s.remaining-dt);
 s.strength+=((s.remaining>0?1:0)-s.strength)*(1-Math.exp(-dt*9));if(s.remaining===0&&s.strength<.001)s.strength=0;
}
function siteSafe(run,x,w){
 const floor=groundAt(run,x);if(floor<0||gapsBetween(run,x-50,x+w+50).length)return false;
 if(run.transitions&&(districtReserved(x)||districtReserved(x+w)))return false;
 for(let a=x-30;a<=x+w+30;a+=15)if(groundAt(run,a)!==floor)return false;
 return true;
}
function free(run,x,y){
 if(run.officers&&Math.abs(run.officers.next-x)<80)return false;
 if(run.obstacles.some(o=>!o.cleared&&x>o.x-28&&x<o.x+o.w+28&&y<(o.base||0)+o.h+25))return false;
 return !run.officers?.actors.some(e=>!['down','passed'].includes(e.phase)&&Math.abs(e.x-x)<70);
}
// Reserve enough supported route for the action, not just room for the icon.
export function pickupRouteSafe(run,x,width,kind){
 const arc=kind==='arc',boost=kind==='boost',before=arc?80:100,after=arc?200:boost?260:100;
 if(airThreatReserved(run,x-before,x+width+after)||!siteSafe(run,x-before,width+before+after))return false;
 if(gapsBetween(run,x-(arc?360:boost?300:250),x+width+(arc?250:after)).length)return false;
 const recovery=(arc?650:500)*recoveryScaleAt(x),jumpRecovery=speedAt(x,run.baseSpeed)*BOOST_MULTIPLIER*1.1;
 if(platformsBetween(run,x-recovery,x+width).some(p=>(x>=p.x&&x<p.x+Math.max(arc?360:300,jumpRecovery*.75))||(x>=p.x+p.w&&x<p.x+p.w+recovery)))return false;
 if(officerReserved(run,x,width,arc?Math.max(360,jumpRecovery):boost?300:160,arc?340:boost?320:160))return false;
 if((arc||boost)&&run.sniper){
  const start=run.sniper.phase==='idle'?run.sniper.next:run.sniper.startX??run.sniper.next;
  const span=Math.max(1200,speedAt(start,run.baseSpeed)*2.2+40);
  if(x+width+320>start-300&&x-80<start+span)return false;
 }
 return !run.obstacles.some(o=>{
  const left=arc?Math.max(100,jumpRecovery):boost?320:o.type==='slide'?80:260,right=arc?320:boost?340:o.type==='slide'?100:200;
  return o.x+o.w>x-left&&o.x<x+width+right;
 });
}
export function reserveArcSite(run){
 const s=run.pickups;if(!s||run.intro||!Number.isFinite(s.nextCoins)||s.plannedArc===s.nextArc)return;
 if(run.x<(s.arcSearchAfter||0))return;
 for(let x=Math.max(s.nextArc,run.x+300);x<s.nextArc+26000;x+=40)if(!(s.coinRanges||[]).some(r=>r.start<x+325&&r.end>x-85)&&pickupRouteSafe(run,x,240,'arc')&&!s.items.some(p=>p.type==='boost'&&p.x>x-85&&p.x<x+325)){s.nextArc=x;s.plannedArc=x;return;}
 s.arcSearchAfter=run.x+400;
}
export function reserveBoostSite(run){
 const s=run.pickups;if(!s||run.intro||!Number.isFinite(s.nextBoost)||s.plannedBoost===s.nextBoost)return;
 if(run.x<(s.boostSearchAfter||0))return;
 const start=Math.max(s.nextBoost,run.x+300);
 for(let x=start;x<start+26000;x+=80)if(!(s.plannedArc===s.nextArc&&x>s.nextArc-85&&x<s.nextArc+325)&&pickupRouteSafe(run,x,30,'boost')&&!(s.coinRanges||[]).some(r=>x>=r.start&&x<=r.end)){s.nextBoost=x;s.plannedBoost=x;return;}
 s.boostSearchAfter=run.x+400;
}

function populateTerrainCoins(run,end){
 const s=run.pickups;
 if(!run.gaps||run.x<(s.terrainScanAt??-Infinity))return;
 s.terrainScanAt=run.x+320;
 s.terrainGroups=(s.terrainGroups||[]).filter(group=>group.x>run.x-PICKUP_RETENTION);
 const islands=gapsBetween(run,run.x,end).filter(gap=>gap.island)
  .map(gap=>({id:gap.id,x:gap.x-128,y:34}));
 const walls=platformsBetween(run,run.x,end).filter(platform=>platform.kickDeck&&platform.w>=300)
  .map(platform=>({id:'wall:'+platform.id,x:platform.x+100,y:platform.h+34}));
 for(const group of [...islands,...walls]){
  if(group.x<run.x||s.terrainGroups.some(site=>site.id===group.id))continue;
  s.terrainGroups.push(group);
  for(let i=0;i<3;i++){
   const x=group.x+i*32;
   s.items.push({id:++s.serial,type:'coin',path:'terrain',x,y:group.y});
  }
 }
}
export function populatePickups(run){
 const s=run.pickups;if(!s||run.intro)return;const end=run.x+2000;
 while(Number.isFinite(s.nextCoins)&&s.nextArc<end){
  const x=s.nextArc;
  if(s.coinRanges.some(r=>r.kind!=='arc'&&r.start<x+325&&r.end>x-85)||!pickupRouteSafe(run,x,240,'arc')||s.items.some(p=>p.type==='boost'&&p.x>x-85&&p.x<x+325)){s.nextArc+=80;continue;}
  for(const point of coinArc(x,groundAt(run,x),speedAt(x,run.baseSpeed)*BOOST_MULTIPLIER))s.items.push({id:++s.serial,type:'coin',path:'arc',group:'arc:'+s.arcGroups,groupStart:x,groupEnd:x+240,...point});
  s.routes.push({kind:'arc',start:x-300,end:x+560});s.coinRanges.push({kind:'arc',start:x-85,end:x+325});
  s.nextArc=x+3200+encounterRandom(run.courseSeed,s.arcGroups++,9)*1600;
 }
 while(s.nextCoins<end){
  const x=s.nextCoins,width=152;
  if(!pickupRouteSafe(run,x,width,'ground')){s.nextCoins+=80;continue;}
  const conflict=s.items.find(p=>p.type==='boost'&&p.x>x-85&&p.x<x+width+85)||(s.plannedBoost===s.nextBoost&&s.nextBoost>x-85&&s.nextBoost<x+width+85?{x:s.nextBoost}:null);
  if(conflict){s.nextCoins=conflict.x+86;continue;}
  const arc=(s.coinRanges||[]).find(r=>r.kind==='arc'&&x+width>r.start&&x<r.end)||(s.plannedArc===s.nextArc&&x+width>s.nextArc-85&&x<s.nextArc+325?{end:s.nextArc+325}:null);
  if(arc){s.nextCoins=arc.end+1;continue;}
  const points=Array.from({length:5},(_,i)=>({x:x+i*38,y:groundAt(run,x+i*38)+34}));
  for(const point of points)if(free(run,point.x,point.y))s.items.push({id:++s.serial,type:'coin',path:'ground',group:s.coinGroups,groupStart:x,groupEnd:x+width,...point});
  s.routes.push({kind:'ground',start:x-260,end:x+width+200});s.coinRanges.push({start:x-85,end:x+width+85});
  s.nextCoins=x+570+encounterRandom(run.courseSeed,s.coinGroups++,7)*330;
 }
 while(s.nextBoost<end){
  const x=s.nextBoost,y=groundAt(run,x)+40;
  if(!pickupRouteSafe(run,x,30,'boost')||!free(run,x,y)||s.items.some(p=>p.type==='coin'&&Math.abs(p.x-x)<85)||s.coinRanges.some(r=>x>=r.start&&x<=r.end)){s.nextBoost+=80;continue;}
  s.routes.push({kind:'boost',start:x-320,end:x+370});s.items.push({id:++s.serial,type:'boost',x,y});s.nextBoost=x+BOOST_SPACING_MIN+encounterRandom(run.courseSeed,s.boostGroups++,8)*BOOST_SPACING_SPREAD;
 }
 populateTerrainCoins(run,end);
 s.items=s.items.filter(p=>!p.collected&&p.x>run.x-PICKUP_RETENTION);s.routes=s.routes.filter(r=>r.end>run.x-PICKUP_RETENTION);s.coinRanges=s.coinRanges.filter(r=>r.end>run.x-PICKUP_RETENTION);
}
export function collectPickups(run,previousX,previousY){
 const s=run.pickups;if(!s||run.state!=='running'||run.intro||run.traversal||run.takedown||run.districtTransition)return;
 const height=run.slide>0||run.dodgeRoll||run.flowRoll||run.roughLanding?31:100;
 for(const p of s.items){
  if(p.collected||p.x<Math.min(previousX,run.x)-25||p.x>Math.max(previousX,run.x)+25)continue;
  const t=Math.max(0,Math.min(1,(p.x-previousX)/Math.max(.001,run.x-previousX))),feet=previousY+(run.y-previousY)*t;
  if(p.y+10<feet+4||p.y-10>feet+height)continue;
  p.collected=true;
  if(p.type==='coin'){s.coins++;run.score+=COIN_POINTS;run.events.push({type:'coinPickup',x:p.x,y:p.y});}
  else{s.boosts++;s.remaining=BOOST_DURATION;run.events.push({type:'boostPickup',x:p.x,y:p.y});}
 }
 s.items=s.items.filter(p=>!p.collected&&p.x>run.x-PICKUP_RETENTION);
 s.routes=(s.routes||[]).filter(r=>r.end>run.x-PICKUP_RETENTION);
 s.coinRanges=(s.coinRanges||[]).filter(r=>r.end>run.x-PICKUP_RETENTION);
}
