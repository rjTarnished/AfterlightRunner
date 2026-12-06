import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun,tick,request,groundAt,grounded,nextFace} from '../src/runner.js';
import {gapsBetween,nextGap} from '../src/roof-gaps.js';
import {walkwaySurfaces} from '../src/walkway-layout.js';
import {platformPanels} from '../src/platform-panels.js';
import {platformsBetween} from '../src/traversal.js';
import {speedAt,BOOST_MULTIPLIER} from '../src/pace.js';

test('a wall shaft requires contact with both faces and allows a retry',()=>{
 const run=createRun({terrain:true,gaps:true});run.x=7200;run.next=Infinity;
 const shaft=nextFace(run);
 const regularWall=platformsBetween(run,3400,7100).find(face=>face.kind==='wall'&&!face.shaft);
 assert.ok(regularWall?.kickDeck);
 assert.ok(shaft.h>regularWall.h);
 assert.ok(shaft.shaft.oppositeX<shaft.x-100);
 const advance=(until,limit=400)=>{
  for(let i=0;i<limit&&!until();i++)tick(run);
  assert.ok(until(),JSON.stringify(run.traversal));
 };
 const enter=()=>{
  advance(()=>shaft.x-run.x<85);
  request(run,'jump');
  advance(()=>run.traversal?.shaftSide==='entry');
 };
 enter();
 advance(()=>run.traversal?.shaftLeg==='retry');
 advance(()=>!run.traversal);
 assert.ok(run.x<shaft.x&&run.y===0);
 enter();
 const entryX=run.x,entryY=run.y;
 request(run,'jump');
 advance(()=>run.traversal?.shaftSide==='opposite');
 assert.ok(run.x<entryX-100&&run.y>entryY);
 request(run,'jump');
 advance(()=>!run.traversal&&run.x>shaft.x);
 assert.equal(run.y,shaft.h);
 assert.equal(run.events.filter(event=>event.type==='wallJump').length,2);
});

test('the early island and dedicated wall-kick deck each carry a reachable coin trail',()=>{
 const makeRun=x=>{
  const run=createRun({terrain:true,gaps:true,collectibles:true});run.x=x;run.next=Infinity;
  run.pickups.nextCoins=Infinity;run.pickups.nextBoost=Infinity;
  return run;
 };
 const island=makeRun(2360);
 const [entry,exit]=gapsBetween(island,2360,3200);
 assert.ok(exit.island&&entry.x<exit.x);
 for(let i=0;i<650&&island.state==='running'&&island.gapsCleared<2;i++){
  const gap=nextGap(island);
  if(gap&&gap.x-island.x>0&&gap.x-island.x<65&&grounded(island))request(island,'jump');
  tick(island);
 }
 assert.equal(island.gapsCleared,2);
 assert.equal(island.pickups.coins,3);

 const wall=makeRun(5240);
 const face=nextFace(wall);
 assert.ok(face.kickDeck&&face.w<800);
 for(let i=0;i<700&&wall.state==='running'&&wall.pickups.coins<3;i++){
  if(wall.traversal?.kind==='wall'||(face.x-wall.x>0&&face.x-wall.x<85&&grounded(wall)))request(wall,'jump');
  tick(wall);
 }
 assert.ok(wall.events.some(event=>event.type==='wallJump'));
 assert.equal(wall.y,face.h);
 assert.equal(wall.pickups.coins,3);
});

test('isolated decks require two grounded jumps at opening, late and boosted pace',()=>{
 for(const [x,boost] of [[8800,false],[70800,false],[70800,true]]){
  const r=createRun({terrain:true,gaps:true,collectibles:boost});r.x=x-60;r.next=Infinity;
  if(boost){r.pickups.nextCoins=Infinity;r.pickups.nextBoost=Infinity;r.pickups.remaining=100;r.pickups.strength=1;}
  const [first,second]=gapsBetween(r,x,x+1000);
  assert.equal(second.island,true);
  assert.ok(second.x-first.x>speedAt(x)*BOOST_MULTIPLIER*2*760/2100);
  const surfaces=walkwaySurfaces(r,x,x+1000);
  assert.ok(surfaces.some(p=>Math.abs(p.x-(first.x+first.w))<.01&&Math.abs(p.x+p.w-second.x)<.01));
  let jumps=0;
  for(let i=0;i<600&&r.state==='running'&&r.x<second.x+second.w+25;i++){
   const gap=nextGap(r);
   if(gap&&gap.x>r.x&&gap.x-r.x<65&&grounded(r)){request(r,'jump');jumps++;}
   tick(r);
  }
  assert.equal(r.state,'running');assert.equal(r.gapsCleared,2);assert.equal(jumps,2);
 }
});
test('roof gaps remove both the collider floor and rendered deck, with stable panel variants',()=>{
 const r=createRun({terrain:true,gaps:true});assert.equal(groundAt(r,8850),-240);assert.equal(groundAt(r,8750),0);
 assert.ok(walkwaySurfaces(r,8700,9100).every(p=>p.x+p.w<=8800||p.x>=8910));
 const a=platformPanels(r,8300,9400),b=platformPanels(r,8350,9450);assert.ok(new Set(a.map(p=>p.variant)).size>=2);
 for(const p of a)for(const q of b)if(p.index===q.index)assert.equal(p.variant,q.variant);
});
test('short gaps can be jumped at opening and maximum speed; missing one falls below the course',()=>{
 for(const x of [14960,64560]){const r=createRun({terrain:true,gaps:true});r.x=x;r.next=Infinity;request(r,'jump');for(let i=0;i<150;i++)tick(r);assert.equal(r.state,'running');assert.equal(r.gapsCleared,1);}
 const r=createRun({terrain:true,gaps:true});r.x=8770;r.next=Infinity;for(let i=0;i<180;i++)tick(r);assert.equal(r.state,'dead');assert.equal(r.gapFall,true);assert.ok(r.y< -115);assert.ok(r.events.some(e=>e.type==='hit'&&e.obstacle==='gap'));
});
test('gap slots stay outside authored glass crossings and course remains playable for two minutes',()=>{
 const r=createRun({terrain:true,chase:true,snipers:true,transitions:true,gaps:true});
 for(let i=0;i<14400&&r.state==='running';i++){
  const face=nextFace(r),gap=nextGap(r),roof=platformsBetween(r,r.x,r.x).find(p=>r.x>=p.x&&r.x<p.x+p.w),o=r.obstacles.find(o=>!o.cleared&&o.x+o.w>r.x);
  if(r.districtTransition){}
  else if(r.sniper.phase==='window')request(r,'slide');else if(r.sniper.phase==='aim'){}
  else if(r.traversal?.kind==='wall')request(r,'jump');
  else if(gap&&gap.x>r.x&&gap.x-r.x<55&&grounded(r))request(r,'jump');
  else if(roof&&roof.x+roof.w-r.x<70&&grounded(r)&&!r.slide)request(r,'slide');
  else if(face&&face.x>r.x&&face.x-r.x<r.speed*.2&&grounded(r))request(r,'jump');
  else if(o){const eta=(o.x-r.x)/r.speed;if(o.type==='vault'&&eta<.27&&!r.vault)request(r,'vault');if(o.type==='jump'&&eta<.35&&grounded(r))request(r,'jump');if(o.type==='slide'&&eta<.2&&!r.slide)request(r,'slide');}
  tick(r);
 }
 assert.equal(r.state,'running');assert.ok(r.x>36000);assert.ok(r.gapsCleared>=3);assert.ok(r.events.filter(e=>e.type==='districtExit').length>=2);
 for(const g of gapsBetween(r,11000,13600))assert.ok(g.x+g.w<11000||g.x>13600);
});
test('a shallow missed landing can catch the far lip rather than teleporting onto the roof',()=>{
 const r=createRun({terrain:true,gaps:true,chase:true});r.x=64560;r.next=Infinity;
 let caught=false;for(let i=0;i<220&&r.state==='running';i++){tick(r);caught||=r.events.some(e=>e.type==='gapCatch');if(caught&&!r.traversal)break;}
 assert.ok(caught);assert.equal(r.state,'running');assert.equal(r.y,0);assert.ok(r.events.some(e=>e.type==='grab'));assert.equal(r.pursuit.lastMistake,'gap');
});
