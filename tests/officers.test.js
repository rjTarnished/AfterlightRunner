import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun,tick,request,populate,grounded,nextFace} from '../src/runner.js';
import {platformsBetween} from '../src/traversal.js';
import {nextGap} from '../src/roof-gaps.js';
import {createOfficers,spawnOfficers,officerSiteSafe} from '../src/officers.js';
import {tickSniper} from '../src/sniper.js';
const steps=(r,n)=>{for(let i=0;i<n;i++)tick(r);};
function setup(){const r=createRun({officers:true});r.next=Infinity;r.officers.next=750;while(!r.officers.actors.length)tick(r);return r;}
function approach(r,dx){while(r.state==='running'&&r.officers.actors[0].x-r.x>dx)tick(r);}
test('a grounded slide sweeps an officer once, rewards flow and preserves forward speed',()=>{
 const r=setup(),e=r.officers.actors[0];approach(r,140);request(r,'slide');
 while(e.phase!=='down'&&r.state==='running')tick(r);
 assert.equal(e.phase,'down');assert.equal(r.state,'running');assert.equal(r.officers.knockdowns,1);assert.equal(r.score,120);assert.ok(r.slide>0);assert.ok(r.speed>330);
 const x=r.x;steps(r,40);assert.ok(r.x>x+100);assert.equal(r.score,120);assert.ok(e.elapsed>0);assert.equal(r.events.filter(e=>e.type==='officerDown').length,1);
});
test('ignoring or sliding too early fails the telegraphed baton attack without a recovery exploit',()=>{
 for(const early of [false,true]){
  const r=setup();approach(r,early?430:150);if(early)request(r,'slide');
  while(r.state==='running')tick(r);assert.equal(r.events.at(-1).obstacle,'officer');assert.equal(r.officers.knockdowns,0);request(r,'slide');steps(r,90);assert.equal(r.state,'dead');
 }
});
test('jumping clears the officer but an aerial dive does not knock them down remotely',()=>{
 const r=setup();approach(r,130);request(r,'jump');while(r.officers.evaded===0&&r.state==='running')tick(r);
 assert.equal(r.state,'running');assert.equal(r.officers.evaded,1);assert.equal(r.officers.knockdowns,0);
 const d=setup();approach(d,150);d.y=110;d.vy=-30;request(d,'slide');steps(d,10);assert.equal(d.officers.knockdowns,0);assert.equal(d.diving,true);
});
test('placement defers near obstacles, across roof changes, glass crossings and sniper encounters',()=>{
 for(const configure of [r=>{r.obstacles=[{x:750,w:70,cleared:false}];},r=>{r.terrain=true;r.x=3200;r.officers.next=3450;},r=>{r.transitions=true;r.x=11200;r.officers.next=11800;},r=>{r.sniper={phase:'window'};}]){
  const r=createRun({officers:true});r.x=100;r.next=Infinity;r.officers.next=750;configure(r);assert.equal(officerSiteSafe(r,r.officers.next),false);const next=r.officers.next;spawnOfficers(r);assert.equal(r.officers.actors.length,0);assert.ok(r.officers.next>next);
 }
 const r=createRun({officers:true,terrain:true});r.x=3300;r.y=0;r.next=Infinity;r.officers.next=3800;spawnOfficers(r);assert.equal(r.officers.actors[0].base,108);
});
test('officers reserve clear obstacle space and never overlap a rooftop sniper window',()=>{
 const r=createRun({officers:true,snipers:true});r.x=1950;r.next=Infinity;r.sniper.next=0;r.officers.next=2600;spawnOfficers(r);assert.equal(r.officers.actors.length,1);tickSniper(r,1/120);assert.equal(r.sniper.phase,'idle');
 const normal=createRun({officers:true});normal.x=1950;normal.officers.next=2600;normal.next=2200;populate(normal);spawnOfficers(normal);assert.ok(normal.officers.sequence>0);for(const e of normal.officers.actors)assert.ok(!normal.obstacles.some(o=>o.x+o.w>e.x-300&&o.x<e.x+180));
});
test('disabled modes have no officers and repeated successful encounters stay playable',()=>{
 assert.equal(createRun().officers,null);
 const r=createRun({officers:true,chase:true});r.next=Infinity;
 for(let i=0;i<120*75&&r.state==='running';i++){
  const e=r.officers.actors.find(e=>e.phase==='windup');if(e&&e.x-r.x<135&&r.slide===0)request(r,'slide');tick(r);
 }
 assert.equal(r.state,'running');assert.ok(r.officers.knockdowns>=7);assert.ok(r.pursuit.gap>340);
});
test('the full two-minute course allows officers, rooftop snipers, gaps and district crossings together',()=>{
 const r=createRun({terrain:true,chase:true,snipers:true,transitions:true,gaps:true,officers:true});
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
 assert.equal(r.state,'running');assert.ok(r.x>40000);assert.ok(r.officers.knockdowns>=3);assert.ok(r.sniper.dodges>=2,JSON.stringify({encounters:r.sniper.encounters,dodges:r.sniper.dodges}));assert.equal(r.sniper.encounters,r.sniper.dodges+(r.sniper.phase==='aim'||r.sniper.phase==='window'?1:0));assert.ok(r.gapsCleared>=6);
});
