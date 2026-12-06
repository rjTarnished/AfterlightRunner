import {damageRunner} from './damage.js';
import {pickupRouteReserved} from './pickup-routing.js';
import {speedAt} from './pace.js';
import {enemyInterval} from './encounter-rhythm.js';
import {gapsBetween} from './roof-gaps.js';
import {districtReserved} from './district-transition.js';
import {ENVIRONMENT_DISTANCE,environmentAt} from './environment.js';
import {groundAt,grounded,platformsBetween} from './traversal.js';
export const SNIPER_WARNING=1.0,SNIPER_WINDOW=.9,SNIPER_FOCUS=.45;
export function createSniper(){return {next:4200,encounters:0,phase:'idle',elapsed:0,duration:0,dodges:0};}
// Reserve a real flat firing corridor before obstacle lookahead fills it.
export function reserveSniperSite(run){
 const s=run.sniper;if(!s||s.phase!=='idle'||!Number.isFinite(run.next))return;
 if(run.x<(s.searchAfter||0))return;
 if(s.plannedSite===s.next&&run.x<=s.next+240)return;
 let start=s.next;
 if(run.x>s.next+240)start=run.x+2400;
 const safe=x=>{
  if(run.transitions&&(environmentAt(x).indoors||districtReserved(x)||districtReserved(x+1100)))return false;
  if(x%ENVIRONMENT_DISTANCE<220||x%ENVIRONMENT_DISTANCE>ENVIRONMENT_DISTANCE-1400)return false;
  const span=Math.max(800,speedAt(x,run.baseSpeed)*2.2+40),floor=groundAt(run,x);
  if(pickupRouteReserved(run,x,span,['arc','boost']))return false;
  if(platformsBetween(run,x-620,x+span+20).some(p=>(x>=p.x&&x<p.x+100)||(x>=p.x+p.w&&x<p.x+p.w+620)))return false;
  if(gapsBetween(run,x-60,x+span).length)return false;
  for(let a=x;a<=x+span;a+=20)if(groundAt(run,a)!==floor)return false;
  return true;
 };
 if(start===s.next&&safe(start)){s.plannedSite=s.next;return;}
 for(let x=start;x<start+26000;x+=40)if(safe(x)){s.next=x;s.plannedSite=x;return;}
 s.searchAfter=run.x+400;
}
export function sniperRetreat(s){
 if(!s||!['shot','dodged'].includes(s.phase))return {active:false,t:0,x:0,y:0,hidden:false};
 const t=Math.max(0,Math.min(1,(s.elapsed-.12)/.55));
 return {active:true,t,x:36*t,y:-170*t+320*t*t,hidden:t>=1};
}
export function sniperInput(run,action){
 const s=run.sniper;if(!s||!['aim','window'].includes(s.phase))return false;
 if(action==='slide'&&s.phase==='window'){
  s.phase='dodged';s.elapsed=0;s.duration=.95;s.dodges++;
  run.dodgeRoll={elapsed:0,duration:.7};run.buffer=null;run.slide=0;run.action='dodgeRoll';run.actionTime=0;
  run.events.push({type:'sniperDodge'});
 }
 return true;
}
export function tickSniper(run,dt){
 const s=run.sniper;if(!s)return;
 // Defeat still advances the attacker's retreat, but never schedules another shot.
 if(s.phase==='shot'){s.elapsed+=dt;return;}
 if(s.phase==='idle'){
  if(run.x<(run.enemyReadyAt||0))return;
  if(run.officers?.actors.some(e=>['arriving','ready','windup'].includes(e.phase)))return;
  if(run.transitions&&environmentAt(run.x).indoors)return;
  if(run.districtTransition||(run.transitions&&districtReserved(run.x)))return;
  if(run.x%ENVIRONMENT_DISTANCE<220||run.x%ENVIRONMENT_DISTANCE>ENVIRONMENT_DISTANCE-1400)return;
  if(run.x<s.next||!grounded(run)||run.traversal||run.roll||run.vault||run.flowRoll||run.roughLanding||run.slide)return;
  const span=Math.max(800,run.speed*2.2+40),floor=groundAt(run,run.x);
  if(pickupRouteReserved(run,run.x,span,['arc','boost']))return;
  if(gapsBetween(run,run.x-60,run.x+span).length)return;
  for(let x=run.x;x<=run.x+span;x+=30)if(groundAt(run,x)!==floor)return;
  if(run.obstacles.some(o=>!o.cleared&&o.x+o.w>run.x-40&&o.x<run.x+span))return;
  s.phase='aim';s.elapsed=0;s.duration=SNIPER_WARNING;s.encounters++;s.startX=run.x;
  run.buffer=null;run.events.push({type:'sniperAim'});return;
 }
 s.elapsed+=dt;
 if(s.phase==='aim'&&s.elapsed>=s.duration){s.phase='window';s.elapsed=0;s.duration=SNIPER_WINDOW;run.events.push({type:'sniperWindow'});}
 else if(s.phase==='window'&&s.elapsed>=s.duration){
  const fatal=damageRunner(run,'sniper',{duration:1.15,action:'shotFall'});
  s.phase=fatal?'shot':'dodged';s.elapsed=0;s.duration=fatal?1.15:.95;
  if(fatal){run.shot=true;run.vy=0;}
 }else if(s.phase==='dodged'&&s.elapsed>=s.duration){s.phase='idle';s.next=run.x+enemyInterval('sniper',run.x,s.encounters,run.courseSeed);run.enemyReadyAt=run.x+500;s.elapsed=0;}
}
