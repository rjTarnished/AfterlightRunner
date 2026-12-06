import {damageRunner} from './damage.js';
import {airThreatReserved} from './air-threats.js';
import {pickupRouteReserved} from './pickup-routing.js';
import {enemyInterval,encounterRandom} from './encounter-rhythm.js';
import {BOOST_MULTIPLIER,speedAt,recoveryScaleAt} from './pace.js';
import {groundAt,grounded,platformsBetween} from './traversal.js';
import {gapsBetween} from './roof-gaps.js';
import {districtReserved} from './district-transition.js';
import {rewardPursuit} from './pursuit.js';

export const OFFICER_NOTICE=220,OFFICER_CONTACT=54,OFFICER_STRIKE=30;
export const COUNTER_WINDOW=.25,THROW_DURATION=1.08,OFFICER_ENTRY=.65;
export const officerSlideRecoveryAt=(x,baseSpeed)=>Math.max(450,speedAt(x,baseSpeed)*BOOST_MULTIPLIER*.90);
export const slideToOfficerAt=(x,baseSpeed)=>Math.max(420,speedAt(x,baseSpeed)*.85);
const pairSpacing=(run,x)=>560*recoveryScaleAt(x);
const wantsPair=run=>Number.isFinite(run.next)&&encounterRandom(run.courseSeed,run.officers.sequence+1,6)<.4&&officerTerrainSafe(run,run.officers.next)&&officerTerrainSafe(run,run.officers.next+pairSpacing(run,run.officers.next))&&groundAt(run,run.officers.next)===groundAt(run,run.officers.next+pairSpacing(run,run.officers.next));
export function createOfficers(){return {next:1400,sequence:0,knockdowns:0,counters:0,evaded:0,actors:[]};}
export function officerCounterState(run){
 const e=run.officers?.actors.find(e=>e.phase==='windup');if(!e||run.state!=='running'||run.takedown||(run.katana&&run.katana.phase!=='recover'))return null;
 const eta=(e.x-run.x-OFFICER_STRIKE)/Math.max(1,run.speed);
 return {id:e.id,eta,attempted:!!e.counterTried,open:!e.counterTried&&eta>=0&&eta<=COUNTER_WINDOW&&grounded(run)&&!run.slide&&!run.roll&&!run.vault&&!run.flowRoll&&!run.roughLanding,width:COUNTER_WINDOW};
}
export function officerCounterInput(run,action){
 const q=officerCounterState(run);if(action!=='vault'||!q)return false;
 const e=run.officers.actors.find(e=>e.id===q.id);if(e.counterTried)return true;
 e.counterTried=true;run.buffer=null;
 if(!q.open){run.events.push({type:'counterMiss'});return true;}
 e.phase='throw';e.elapsed=0;e.countered=true;
 run.takedown={id:e.id,elapsed:0,duration:THROW_DURATION,startX:run.x,endX:e.x+96,base:e.base,impact:false};
 run.action='judo';run.actionTime=0;run.vy=0;run.diving=false;run.slide=0;run.landing=0;run.roofDrop=null;run.edgeSlide=false;
 run.events.push({type:'judoStart'});return true;
}
export function tickTakedown(run,dt){
 const t=run.takedown,e=run.officers.actors.find(e=>e.id===t.id),oldX=run.x;
 t.elapsed=Math.min(t.duration,t.elapsed+dt);const u=t.elapsed/t.duration;
 run.x=t.startX+(t.endX-t.startX)*(u*u*(3-2*u));run.y=t.base;run.speed=Math.max(0,(run.x-oldX)/dt);run.actionTime=t.elapsed;
 if(!t.impact&&u>=.54){t.impact=true;run.officers.knockdowns++;run.officers.counters++;run.score+=250;run.combo++;rewardPursuit(run,40);run.events.push({type:'judoImpact'});}
 if(u>=1){if(e){e.phase='down';e.elapsed=.53;e.x=run.x-88;}run.takedown=null;run.action='run';run.actionTime=0;run.speed=speedAt(run.x,run.baseSpeed);run.slideReadyAt=Math.max(run.slideReadyAt,run.time+.12);run.enemyReadyAt=run.x+500;run.events.push({type:'judoEnd'});}
}
export function officerReserved(run,x,width=0,recovery=240,approach=450){
 const s=run.officers;if(!s)return false;
 const reserved=site=>x+width>site-approach&&x<site+recovery;
 return reserved(s.next)||(wantsPair(run)&&reserved(s.next+pairSpacing(run,s.next)))||s.actors.some(e=>!['down','passed'].includes(e.phase)&&x+width>e.x-approach&&x<e.x+recovery);
}
function officerTerrainSafe(run,x){
 if(airThreatReserved(run,x-450,x+480))return false;
 const approach=Math.max(run.pickups?300:220,speedAt(x,run.baseSpeed)*1.18*.8);
 const floor=groundAt(run,x);if(floor<0||gapsBetween(run,x-Math.max(350,approach),x+260).length)return false;
 const dropRecovery=620*recoveryScaleAt(x);
 if(platformsBetween(run,x-dropRecovery-30,x+260).some(p=>x>=p.x+p.w&&x<p.x+p.w+dropRecovery))return false;
 for(let a=x-approach;a<=x+480;a+=20)if(groundAt(run,a)!==floor)return false;return true;
}
export function reserveOfficerSite(run){
 const s=run.officers;if(!s||!Number.isFinite(run.next))return;
 if(s.plannedSite===s.next&&run.x<s.next-400)return;
 const safe=x=>!pickupRouteReserved(run,x-54,108)&&officerTerrainSafe(run,x)&&(!run.transitions||(!districtReserved(x-300)&&!districtReserved(x+480)))&&(!run.sniper||x+480<=run.sniper.next-300||x-650>=run.sniper.next+1000);
 const start=run.x>s.next-400?run.x+2400:s.next;
 if(start===s.next&&safe(start)){s.plannedSite=s.next;return;}
 for(let x=start;x<start+26000;x+=40)if(safe(x)){s.next=x;s.plannedSite=x;return;}
}
export function officerSiteSafe(run,x){
 if(run.districtTransition||pickupRouteReserved(run,x-54,108))return false;
 if(run.sniper&&run.sniper.phase!=='idle')return false;
 if(run.sniper&&x+220>run.sniper.next-300&&x-650<run.sniper.next+1000)return false;
 if(run.transitions&&(districtReserved(x-300)||districtReserved(x+260)))return false;
 if(gapsBetween(run,x-350,x+260).length)return false;
 const floor=groundAt(run,x);if(floor<0||!officerTerrainSafe(run,x))return false;
 for(let a=x-(run.pickups?300:220);a<=x+480;a+=20)if(groundAt(run,a)!==floor)return false;
 return !run.obstacles.some(o=>!o.cleared&&o.x+o.w>x-(o.type==='slide'?slideToOfficerAt(x,run.baseSpeed):o.type==='jump'?300:270)&&o.x<x+(o.type==='slide'?officerSlideRecoveryAt(x,run.baseSpeed):300));
}
// Encounter lifecycle and contact remain independent of rendering.
export function tickOfficers(run,dt){
 const s=run.officers;if(!s)return;
 if(run.state!=='running'){for(const e of s.actors)if(['down','hit'].includes(e.phase))e.elapsed+=dt;return;}
 s.actors=s.actors.filter(e=>e.x>run.x-330);
 for(const e of s.actors){
  if(e.phase==='arriving'){e.elapsed+=dt;if(e.elapsed>=OFFICER_ENTRY){e.phase='ready';e.elapsed=0;}continue;}
  if(e.phase==='throw')continue;
  if(e.phase==='down'){e.elapsed+=dt;continue;}
  if(e.phase==='passed'||e.phase==='hit'){e.elapsed+=dt;continue;}
  const dx=e.x-run.x,localY=run.y-e.base;
  if(e.phase==='ready'&&dx<=OFFICER_NOTICE){e.phase='windup';e.elapsed=0;run.events.push({type:'officerWindup'});}
  if(e.phase==='ready'||e.phase==='windup')e.elapsed+=dt;
  // A grounded slide must actually meet the officer's legs; an aerial dive is insufficient.
  if(dx<=OFFICER_CONTACT&&dx>=-25&&run.slide>0&&localY>=-2&&localY<9&&!run.traversal){
   e.phase='down';e.elapsed=0;s.knockdowns++;run.score+=120;run.combo++;rewardPursuit(run,24);
   run.enemyReadyAt=run.x+500;run.events.push({type:'officerDown'});continue;
  }
  if(e.phase==='windup'&&dx<=OFFICER_STRIKE&&dx>=-28&&e.elapsed>=.28&&localY<82&&localY>-20){
   e.phase='hit';e.elapsed=0;
   if(damageRunner(run,'officer'))return;
  }
  if(dx< -40){e.phase='passed';e.elapsed=0;s.evaded++;run.enemyReadyAt=run.x+500;run.events.push({type:'officerEvaded'});}
 }
}
export function spawnOfficers(run){
 const s=run.officers;if(!s||run.state!=='running'||s.actors.some(e=>['arriving','ready','windup'].includes(e.phase))||run.x<s.next-1450)return;
 // Defer unsafe placements instead of putting a fighter across a climb, gap or glass leap.
 if(s.next-run.x<400||s.next<(run.enemyReadyAt||0)||!officerSiteSafe(run,s.next)){s.next=Math.max(s.next+80,run.x+650);return;}
 const x=s.next,pair=wantsPair(run)&&officerSiteSafe(run,x+pairSpacing(run,x));
 for(const site of pair?[x,x+pairSpacing(run,x)]:[x])s.actors.push({id:++s.sequence,x:site,base:groundAt(run,site),phase:'arriving',elapsed:0});
 s.next=x+(pair?pairSpacing(run,x):0)+enemyInterval('officer',x,s.sequence,run.courseSeed);run.events.push({type:'officerSpawn'});
}
