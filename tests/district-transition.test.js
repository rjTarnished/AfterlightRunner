import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun,tick,request,groundAt,grounded,nextFace} from '../src/runner.js';
import {platformsBetween} from '../src/traversal.js';
import {districtReserved} from '../src/district-transition.js';
import {districtRegions,entryView} from '../src/entry-view.js';
import {environmentAt} from '../src/environment.js';
import {tickSniper} from '../src/sniper.js';
test('district previews use the same scenery before and after the crossing',()=>{
 const run=createRun({transitions:true});
 run.nextDistrict=24000;
 const viewport={px:195,w:1050};
 for(const [x,split] of [[23700,495],[24040,155]]){
  run.x=x;
  assert.deepEqual(districtRegions(run,viewport),[
   {id:'exchange',x:0,w:split},{id:'gardens',x:split,w:1050-split},
  ]);
  assert.equal(entryView(run,viewport).indoorW,split);
 }
});
test('outdoor districts alternate with an Exchange crossing between them',()=>{
 const route=[0,12000,24000,36000,48000,60000,72000];
 assert.deepEqual(route.map(x=>environmentAt(x).id),[
  'transit','exchange','gardens','exchange','transit','exchange','gardens',
 ]);
 const run=createRun({terrain:true,transitions:true});
 const viewport={px:195,w:1050};
 for(const [boundary,from,to] of [[36000,'gardens','exchange'],[48000,'exchange','transit']]){
  run.x=boundary-40;
  run.nextDistrict=boundary;
  assert.deepEqual(districtRegions(run,viewport),[{id:from,x:0,w:235},{id:to,x:235,w:815}]);
  assert.equal(entryView(run,viewport).facade.targetInside,to==='exchange');
  run.events.length=0;
  for(let i=0;i<500&&run.nextDistrict===boundary;i++)tick(run);
  assert.equal(run.nextDistrict,boundary+12000);
  assert.equal(environmentAt(run.x).id,to);
  assert.equal(run.events.filter(event=>event.type==='glassBreak').length,1);
 }
});
test('the full indoor district persists beyond entry until the next kilometre crossing',()=>{
 for(const x of [13000,14500,18000,23500]){assert.equal(environmentAt(x).indoors,true);assert.equal(environmentAt(x).indoorAmount,1);}
 assert.equal(environmentAt(24400).indoors,false);assert.equal(environmentAt(24400).indoorAmount,0);
 const r=createRun({snipers:true,transitions:true});r.x=14500;r.sniper.next=0;tickSniper(r,1/120);assert.equal(r.sniper.phase,'idle');
});
test('authored crossing leaps, breaks once, lands inside, exits and resumes control',()=>{
 const r=createRun({terrain:true,transitions:true});r.x=11740;r.next=Infinity;const phases=new Set();
 for(let i=0;i<450;i++){request(r,'slide');tick(r);if(r.districtTransition){phases.add(r.districtTransition.phase);assert.equal(r.buffer,null);assert.ok(r.y>=0);if(r.districtTransition.phase==='inside')assert.equal(r.y,0);}}
 assert.deepEqual([...phases],['leap','fall','inside','exit']);assert.equal(r.events.filter(e=>e.type==='glassBreak').length,1);assert.equal(r.events.filter(e=>e.type==='districtExit').length,1);assert.equal(r.nextDistrict,24000);assert.equal(r.districtTransition,null);assert.equal(r.state,'running');
});
test('crossing has no solid roof walls or generated obstacles in its reserved corridor',()=>{
 const r=createRun({terrain:true,transitions:true});r.x=10800;
 for(let i=0;i<600;i++)tick(r);
 for(let x=11100.1;x<13250;x+=31)assert.equal(groundAt(r,x),0);
 assert.ok(r.obstacles.every(o=>!districtReserved(o.x)));
});
test('two-minute route combines authored transitions, terrain, obstacles and sniper encounters',()=>{
 const r=createRun({terrain:true,chase:true,snipers:true,transitions:true});
 for(let i=0;i<14400&&r.state==='running';i++){
  const face=nextFace(r),roof=platformsBetween(r,r.x,r.x).find(p=>r.x>=p.x&&r.x<p.x+p.w),o=r.obstacles.find(o=>!o.cleared&&o.x+o.w>r.x);
  if(r.districtTransition){}
  else if(r.sniper.phase==='window')request(r,'slide');else if(r.sniper.phase==='aim'){}
  else if(r.traversal?.kind==='wall')request(r,'jump');
  else if(roof&&roof.x+roof.w-r.x<70&&grounded(r)&&!r.slide)request(r,'slide');
  else if(face&&face.x>r.x&&face.x-r.x<r.speed*.2&&grounded(r))request(r,'jump');
  else if(o){const eta=(o.x-r.x)/r.speed;if(o.type==='vault'&&eta<.27&&!r.vault)request(r,'vault');if(o.type==='jump'&&eta<.35&&grounded(r))request(r,'jump');if(o.type==='slide'&&eta<.2&&!r.slide)request(r,'slide');}
  tick(r);
 }
 assert.equal(r.state,'running');assert.ok(r.x>36000);assert.ok(r.events.filter(e=>e.type==='districtExit').length>=2);assert.ok(r.sniper.dodges>=2);
});
