import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun,tick,request,grounded,nextFace,populate} from '../src/runner.js';
import {platformsBetween} from '../src/traversal.js';
import {nextGap} from '../src/roof-gaps.js';
import {rhythmAt,obstacleInterval,enemyInterval,obstacleChoice,obstaclePitch} from '../src/encounter-rhythm.js';
import {tickSniper} from '../src/sniper.js';
test('active cadence keeps contrast between sections without long quiet intervals',()=>{
 for(let i=0;i<100;i++){
  const roll=i/100;assert.ok(obstacleInterval(6000,roll)>=1.6);assert.ok(obstacleInterval(0,roll)<=2.25);assert.ok(obstacleInterval(0,roll)>obstacleInterval(6000,roll)+.3);
  for(const kind of ['officer','sniper'])assert.ok(enemyInterval(kind,0,i,17)>enemyInterval(kind,6000,i,17));
 }
 assert.deepEqual([0,3000,6000,9000,12000].map(rhythmAt),['breather','flow','pressure','release','breather']);
});
test('course and enemy intervals replay with the same seed and vary with another',()=>{
 const course=seed=>{const r=createRun({seed});for(let x=0;x<25000;x+=800){r.x=x;populate(r);}return r.obstacles.map(o=>[o.x,o.type]);};
 assert.deepEqual(course(31),course(31));assert.notDeepEqual(course(31),course(98));
 const intervals=seed=>Array.from({length:8},(_,i)=>enemyInterval('officer',4000,i,seed));assert.deepEqual(intervals(31),intervals(31));assert.ok(new Set(intervals(31)).size>4);assert.notDeepEqual(intervals(31),intervals(98));
});
test('sniper waits for the post-enemy recovery distance',()=>{
 const r=createRun({snipers:true});r.x=1800;r.next=Infinity;r.sniper.next=0;r.enemyReadyAt=2200;tickSniper(r,1/120);assert.equal(r.sniper.phase,'idle');r.x=2250;tickSniper(r,1/120);assert.equal(r.sniper.phase,'aim');
});
test('varied course seeds keep the complete course playable without overlapping enemy prompts',()=>{
 for(const seed of [17,31,98,127,65535,...Array.from({length:10},(_,i)=>(i+1)*7919)]){
 const r=createRun({terrain:true,chase:true,snipers:true,transitions:true,gaps:true,officers:true,seed,intro:true});
 // Include the opening, the complete distance ramp and sustained capped-speed play.
 for(let i=0;i<120*184&&r.state==='running';i++){
  const face=nextFace(r),roof=platformsBetween(r,r.x,r.x).find(p=>r.x>=p.x&&r.x<p.x+p.w),o=r.obstacles.find(o=>!o.cleared&&o.x+o.w>r.x),e=r.officers.actors.find(e=>e.phase==='windup'),gap=nextGap(r);
  assert.ok(!(['aim','window'].includes(r.sniper.phase)&&r.officers.actors.some(e=>['arriving','ready','windup'].includes(e.phase))));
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
 assert.equal(r.state,'running',JSON.stringify({seed,x:r.x,events:r.events.slice(-6),boost:r.pickups?.remaining,time:r.time,slideReadyAt:r.slideReadyAt,y:r.y,speed:r.speed,officers:r.officers.actors}));assert.ok(r.x>40000);assert.ok(r.cleared>=16,JSON.stringify({seed,cleared:r.cleared}));assert.ok(r.officers.knockdowns>=12,JSON.stringify({seed,officers:r.officers.knockdowns}));assert.ok(r.sniper.dodges>=2,JSON.stringify({encounters:r.sniper.encounters,dodges:r.sniper.dodges}));assert.equal(r.sniper.encounters,r.sniper.dodges+(r.sniper.phase==='aim'||r.sniper.phase==='window'?1:0));assert.ok(r.gapsCleared>=6);assert.ok(r.cleared+r.officers.knockdowns+r.sniper.dodges>=34,JSON.stringify({seed,clears:r.cleared,officers:r.officers.knockdowns,snipers:r.sniper.dodges}));
 }
});

test('blocked obstacle slots search nearby safe roof space rather than discarding the encounter',()=>{
 const r=createRun({terrain:true});r.x=2500;r.next=3390;populate(r);
 assert.ok(r.obstacles.length);assert.equal(r.obstacles[0].type,'vault');assert.ok(r.obstacles[0].x>3700&&r.obstacles[0].x<4000);
});

test('action choices include repeats and every transition without fixed looping lists or triples',()=>{
 for(const seed of [17,31,98,127,65535]){
  let recent=[],types=[];
  for(let i=0;i<240;i++){const type=obstacleChoice(seed,i,recent);types.push(type);recent=[...recent,type].slice(-4);}
  const pairs=new Set(types.slice(1).map((t,i)=>types[i]+':'+t));assert.equal(pairs.size,9);
  for(let i=2;i<types.length;i++)assert.ok(!(types[i]===types[i-1]&&types[i]===types[i-2]));
  assert.ok(types.slice(1).filter((t,i)=>t===types[i]).length>15,'repeats prevent predictable alternation');
 }
});
test('spacing varies materially while guarding recovery for each outgoing action',()=>{
 for(const previous of ['vault','jump','slide'])for(const next of ['vault','jump','slide']){
  const pitches=Array.from({length:100},(_,i)=>obstaclePitch(17,i,6000,380,previous,next));
  assert.ok(Math.max(...pitches)-Math.min(...pitches)>200);
  const min=previous==='slide'?600:previous==='jump'&&next==='slide'?580:previous==='jump'?490:450;
  assert.ok(Math.min(...pitches)>=min);
 }
});

test('the first three placements vary by seed rather than prescribing vault/jump/slide',()=>{
 const openings=[];
 for(let seed=0;seed<24;seed++){const r=createRun({seed});populate(r);openings.push(r.obstacles.slice(0,3).map(o=>o.type).join(','));}
 assert.ok(new Set(openings).size>=10);assert.equal(new Set(openings.map(s=>s.split(',')[0])).size,3);
});
