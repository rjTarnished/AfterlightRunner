import {damageRunner} from './damage.js';
import {speedAt} from './pace.js';
import {SNIPER_FOCUS} from './sniper.js';
// Pursuit progress is simulation-owned, independent of camera or drone artwork.
export function createPursuit(){return {gap:340,bestGap:340,warning:false,distance:0,cleanClears:0,mistakes:0,catchupDebt:0,scanTime:1.6};}
function prepare(p){p.cleanClears??=0;p.mistakes??=0;p.catchupDebt??=0;p.bestGap??=p.gap;p.scanTime??=0;}
export function rewardPursuit(run,amount=12){if(!run.pursuit)return;const p=run.pursuit;prepare(p);p.cleanClears++;p.gap+=amount;p.bestGap=Math.max(p.bestGap,p.gap);}
export function pursuitMistake(run,kind){if(!run.pursuit)return;const p=run.pursuit;prepare(p);p.mistakes++;p.lastMistake=kind;p.catchupDebt+=34+Math.min(8,p.mistakes)*9;}
export function tickPursuit(run,dt,previousX){
 if(!run.pursuit||run.state!=='running')return;
 const p=run.pursuit;prepare(p);const base=speedAt(run.x,run.baseSpeed),factor=run.traversal?run.traversal.kind==='wall'?.72:.2:.965;
 const focus=['aim','window'].includes(run.sniper?.phase)?SNIPER_FOCUS:1;
 const droneStep=base*factor*focus*dt,progress=run.x-previousX,delta=progress-droneStep;
 // A mistake closes only part of the gap physically, with the remaining pressure
 // paid smoothly over subsequent seconds. Existing earned lead is never reset.
 p.gap+=delta>=0?delta:delta*.48;
 const payment=Math.min(p.catchupDebt,36*dt);p.catchupDebt-=payment;p.gap-=payment;
 p.distance+=droneStep;p.scanTime=Math.max(0,p.scanTime-dt);p.warning=p.gap<135;p.bestGap=Math.max(p.bestGap,p.gap);
 if(p.gap<=30&&!damageRunner(run,'drone')){p.gap=180;p.catchupDebt=0;}
}
