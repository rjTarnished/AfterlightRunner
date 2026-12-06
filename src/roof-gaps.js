import {districtReserved} from './district-transition.js';
import {SPEED,speedAt,BOOST_MULTIPLIER} from './pace.js';
import {onTransitConnector} from './environment.js';

function appendGapSlot(run,left,right,out,{x,w,id,paired}){
 const flight=2*760/2100;
 const second=x+Math.max(370,speedAt(x,run.baseSpeed??SPEED)*BOOST_MULTIPLIER*flight+50);
 const end=paired?second+w:x+w;
 if(x>right||end<left||run.transitions&&(onTransitConnector(x)||districtReserved(x-220)||districtReserved(end+220)))return;
 const gaps=[{x,w,id}];
 if(paired)gaps.push({x:second,w,id:id+':exit',island:true});
 for(const gap of gaps)if(gap.x+gap.w>=left&&gap.x<=right)out.push(gap);
}

export function gapsBetween(run,left,right){
 if(!run.gaps)return [];
 const out=[];
 appendGapSlot(run,left,right,out,{x:2480,w:105,id:'gap:opening',paired:true});
 for(let i=Math.max(0,Math.floor((left-10000)/6200));8800+i*6200<=right;i++){
  appendGapSlot(run,left,right,out,{x:8800+i*6200,w:[110,130,120][i%3],id:'gap:'+i,paired:i%4!==1});
 }
 return out;
}
export function nextGap(run){return gapsBetween(run,run.x-10,run.x+2000).find(g=>g.x+g.w>run.x+5)||null;}
