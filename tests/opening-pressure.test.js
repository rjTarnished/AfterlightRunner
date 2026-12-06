import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun,tick,request,grounded,populate} from '../src/runner.js';
import {openingPose,OPENING_DURATION,openingDistance} from '../src/runner-opening.js';
import {followDrone} from '../src/drone-motion.js';
import {spawnOfficers,OFFICER_ENTRY} from '../src/officers.js';
test('opening fires three shots through distinct dodges, locks inputs and hands off to normal running',()=>{
 const r=createRun({intro:true,chase:true,officers:true,snipers:true,seed:31});const keys=new Set();let previousX=0;
 while(r.intro){keys.add(openingPose(r.intro.elapsed).key);request(r,'slide');request(r,'jump');assert.equal(r.buffer,null);tick(r);assert.ok(r.x>=previousX);assert.ok(r.speed>=0&&r.speed<=r.baseSpeed);previousX=r.x;assert.equal(r.state,'running');assert.equal(r.score,0);assert.equal(r.officers.actors.length,0);}
 assert.equal(r.events.filter(e=>e.type==='openingShot').length,3);assert.equal(r.events.filter(e=>e.type==='openingEnd').length,1);assert.equal(r.events.filter(e=>e.type==='openingImpact').length,3);assert.deepEqual([...keys],['faceoff','slide','jump','dodgeRoll','recover','run']);assert.ok(Math.abs(r.time-OPENING_DURATION)<.02);assert.equal(r.y,0);assert.equal(r.speed,r.baseSpeed);assert.ok(Math.abs(r.x-openingDistance(r.baseSpeed))<.01);assert.ok(r.next-r.x>=650-.01);assert.ok(r.officers.next-r.x>=1400-.01);
 const x=r.x;tick(r);assert.ok(r.x>x);assert.ok(r.obstacles.length>0);assert.equal(createRun().intro,null);
});
test('drone view bounds each frame of a sudden lead/height change and freezes when paused',()=>{
 for(const rate of [30,60,120]){
  let view={x:160,y:200};const target={x:-600,y:550};
  for(let i=0;i<rate*5;i++){const next=followDrone(view,target,1/rate);assert.ok(Math.abs(next.x-view.x)<=180/rate+1e-8);assert.ok(Math.abs(next.y-view.y)<=200/rate+1e-8);view=next;}
  assert.ok(Math.abs(view.x-target.x)<5);assert.ok(Math.abs(view.y-target.y)<5);assert.deepEqual(followDrone(view,{x:999,y:-999},0),view);
 }
});
test('officers arrive before becoming combat-ready and cannot hit during their entry',()=>{
 const r=createRun({officers:true});r.next=Infinity;r.officers.next=750;spawnOfficers(r);const e=r.officers.actors[0];assert.equal(e.phase,'arriving');
 for(let t=0;t<OFFICER_ENTRY-.02;t+=1/120)tick(r);assert.equal(e.phase,'arriving');assert.equal(r.state,'running');for(let i=0;i<5;i++)tick(r);assert.equal(e.phase,'ready');
});
test('slide barrier followed by two officers has a narrow but playable response chain',()=>{
 const r=createRun({officers:true});r.next=Infinity;r.officers.next=Infinity;r.officers.actors=[900,1460].map((x,i)=>({id:i+1,x,base:0,phase:'arriving',elapsed:0}));r.obstacles=[{x:380,w:110,h:105,type:'slide',base:0,cleared:false}];
 for(let i=0;i<900&&r.state==='running';i++){
  const e=r.officers.actors.find(e=>e.phase==='windup'),o=r.obstacles.find(o=>!o.cleared&&o.x+o.w>r.x);
  if(e&&e.x-r.x<140&&grounded(r)&&r.slide===0)request(r,'slide');else if(o&&(o.x-r.x)/r.speed<.2&&!r.slide)request(r,'slide');tick(r);
 }
 assert.equal(r.state,'running');assert.equal(r.cleared,1);assert.equal(r.officers.knockdowns,2);
});

test('seeded live scheduling creates occasional officer pairs with reserved approach space',()=>{
 let pairs=0,singles=0;
 for(let seed=0;seed<24;seed++){
  const r=createRun({officers:true,seed});populate(r);spawnOfficers(r);const actors=r.officers.actors;
  if(actors.length===2){pairs++;assert.equal(actors[1].x-actors[0].x,560);}else {singles++;assert.equal(actors.length,1);}
  for(const e of actors)assert.ok(!r.obstacles.some(o=>o.x+o.w>e.x-(o.type==='slide'?420:o.type==='jump'?300:270)&&o.x<e.x+(o.type==='slide'?450:300)));
 }
 assert.ok(pairs>0&&singles>0);
});
