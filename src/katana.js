import {gapsBetween} from './roof-gaps.js';
import {groundAt,grounded,platformsBetween} from './traversal.js';
import {speedAt} from './pace.js';
import {ENVIRONMENT_DISTANCE} from './environment.js';

export const KATANA_WINDUP=.48,KATANA_DASH=.083,KATANA_RECOVERY=.56;
const WINDUP=KATANA_WINDUP,DASH=KATANA_DASH,RECOVERY=KATANA_RECOVERY;
export const KATANA_SLOWDOWN=.16;
export const KATANA_RANGE=520;
export const KATANA_MILESTONE=2*ENVIRONMENT_DISTANCE;
const COLLAPSE_BEAT=.40,ARRIVAL_SPEED=.22,EXIT_SPEED=.6;

export function grantKatanaMilestone(run){
 if(!run.katanaMilestone||run.katanaMilestoneGranted||run.state!=='running'||run.x<KATANA_MILESTONE)return;
 run.katanaMilestoneGranted=true;
 run.katanaCharges=(run.katanaCharges??0)+1;
 run.events.push({type:'katanaMilestone'});
}

export function katanaTarget(run){
 if(!run.katanaCharges||run.state!=='running'||run.intro||run.katana||run.takedown||run.districtTransition||
    run.slide||run.vault||run.roll||run.flowRoll||run.roughLanding||run.dodgeRoll||!grounded(run))return null;
 return run.officers?.actors.find(officer=>{
  const distance=officer.x-run.x;
  if(!['ready','windup'].includes(officer.phase)||distance<38||distance>KATANA_RANGE||officer.base!==run.y)return false;
  // Leave room to enter a jump or slide after the blink.
  const end=officer.x+62+Math.max(40,speedAt(officer.x,run.baseSpeed)*.10);
  return !gapsBetween(run,run.x,end).length&&
    !platformsBetween(run,run.x,end).some(p=>[p.x,p.x+p.w].some(edge=>edge>run.x&&edge<=end))&&
    !run.obstacles.some(o=>!o.cleared&&o.x+o.w>run.x+10&&o.x<end+15);
 })??null;
}

export function beginKatana(run){
 const target=katanaTarget(run);
 if(!target)return false;
 run.katanaCharges--;
 run.katana={target,elapsed:0,phase:'windup',start:run.x,end:target.x+62};
 run.buffer=null;run.vy=0;run.action='katana';run.actionTime=0;
 run.events.push({type:'katanaWindup'});
 return true;
}

export function tickKatana(run,dt){
 const move=run.katana,previous=run.x;
 move.elapsed+=dt;
 if(move.elapsed<WINDUP)run.x=Math.min(move.start+21,run.x+speedAt(run.x,run.baseSpeed)*dt*KATANA_SLOWDOWN);
 else if(move.elapsed<WINDUP+DASH){
  if(move.phase==='windup'){move.phase='dash';move.dashFrom=run.x;}
 }else{
  move.phase='recover';
  run.x=move.end;run.y=groundAt(run,run.x);
  run.action='run';run.actionTime=0;run.stun=0;
  run.slideReadyAt=Math.min(run.slideReadyAt,run.time);
  move.target.phase='down';move.target.katanaCut=true;move.target.elapsed=0;
  run.officers.knockdowns++;run.score+=180;
  run.lives=Math.min(run.maxLives,run.lives+1);
  run.events.push({type:'katanaSlash',x:move.target.x,y:move.target.base});
 }
 run.speed=move.phase==='recover'?speedAt(run.x,run.baseSpeed)*ARRIVAL_SPEED:Math.max(0,(run.x-previous)/dt);
 return move.phase==='windup'?dt*KATANA_SLOWDOWN:dt;
}

export function advanceKatanaRecovery(run,dt){
 const move=run.katana;
 if(move?.phase!=='recover')return 1;
 move.elapsed+=dt;
 const age=move.elapsed-WINDUP-DASH;
 if(age>=RECOVERY){run.katana=null;return 1;}
 if(move.freeMovement||run.action!=='run')return 1;
 return age<COLLAPSE_BEAT?ARRIVAL_SPEED:EXIT_SPEED;
}
