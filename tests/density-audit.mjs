import assert from 'node:assert/strict';
import {createRun,tick,request,grounded,nextFace,populate} from '../src/runner.js';
import {platformsBetween} from '../src/traversal.js';
import {nextGap} from '../src/roof-gaps.js';
import {rhythmAt,obstacleInterval,enemyInterval} from '../src/encounter-rhythm.js';
import {tickSniper} from '../src/sniper.js';
 for(const seed of [17,31,98,127,65535,...Array.from({length:10},(_,i)=>(i+1)*7919)]){
 const r=createRun({terrain:true,chase:true,snipers:true,transitions:true,gaps:true,officers:true,seed});
 for(let i=0;i<120*120&&r.state==='running';i++){
  const face=nextFace(r),roof=platformsBetween(r,r.x,r.x).find(p=>r.x>=p.x&&r.x<p.x+p.w),o=r.obstacles.find(o=>!o.cleared&&o.x+o.w>r.x),e=r.officers.actors.find(e=>e.phase==='windup'),gap=nextGap(r);
  assert.ok(!(['aim','window'].includes(r.sniper.phase)&&r.officers.actors.some(e=>['ready','windup'].includes(e.phase))));
  if(r.sniper.phase==='window')request(r,'slide');
  else if(r.sniper.phase==='aim'){}
  else if(r.traversal?.kind==='wall')request(r,'jump');
  else if(gap&&gap.x>r.x&&gap.x-r.x<85&&grounded(r))request(r,'jump');
  else if(e&&e.x-r.x<140&&grounded(r)&&r.slide===0)request(r,'slide');
  else if(roof&&roof.x+roof.w-r.x<70&&grounded(r)&&r.slide===0)request(r,'slide');
  else if(face&&face.x>r.x&&face.x-r.x<r.speed*.2&&grounded(r))request(r,'jump');
  else if(o){const eta=(o.x-r.x)/r.speed;if(o.type==='vault'&&eta<.27&&!r.vault)request(r,'vault');if(o.type==='jump'&&eta<.35&&grounded(r))request(r,'jump');if(o.type==='slide'&&eta<.2&&!r.slide)request(r,'slide');}
  tick(r);
 }
 console.log(JSON.stringify({seed,state:r.state,x:Math.round(r.x),cleared:r.cleared,officers:r.officers.knockdowns,snipers:r.sniper.dodges,...(r.state!=='running'?{events:r.events.slice(-8),next:r.obstacles.find(o=>!o.cleared&&o.x+o.w>r.x),slide:r.slide,ready:r.slideReadyAt,time:r.time}:{})}));
}
