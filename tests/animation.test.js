import {test} from 'node:test';
import assert from 'node:assert/strict';
import {actionPose} from '../src/animation.js';
import {createRun,request,tick,STEP} from '../src/runner.js';
const clips=Object.fromEntries(['run','jump','slide','land','recover'].map(k=>[k,{frames:Array(32),fps:30}]));
test('jump playback follows ascent and descent, including fast landing',()=>{
 const run=createRun();run.next=Infinity;request(run,'jump');tick(run);assert.equal(actionPose(run,null,0,clips).key,'jump');
 const first=actionPose(run,null,0,clips).frame;for(let i=0;i<40;i++)tick(run);assert.ok(actionPose(run,null,0,clips).frame>first);
 request(run,'slide');const before=actionPose(run,null,0,clips).frame;tick(run);assert.equal(actionPose(run,null,0,clips).key,'jump');assert.ok(actionPose(run,null,0,clips).frame-before<=2,'drop does not snap to the last jump frame');
 while(run.y>0)tick(run);assert.equal(actionPose(run,{kind:'land',elapsed:0,duration:.18},0,clips).key,'slide');
});
test('slide transitions to recovery without extending its collision advantage',()=>{
 const run=createRun();run.next=Infinity;request(run,'slide');tick(run);assert.equal(actionPose(run,null,0,clips).key,'slide');
 for(let t=0;t<.8;t+=STEP)tick(run);assert.equal(run.slide,0);assert.ok(run.events.some(e=>e.type==='recover'));
 assert.equal(actionPose(run,{kind:'recover',elapsed:.1,duration:.24},0,clips).key,'recover');
 request(run,'jump');tick(run);assert.equal(actionPose(run,{kind:'recover',elapsed:.1,duration:.24},0,clips).key,'jump');
});
test('land playback completes at final frame and menu always runs',()=>{const r=createRun();assert.equal(actionPose(r,{kind:'land',elapsed:.18,duration:.18},0,clips).frame,31);assert.equal(actionPose(r,{kind:'land',elapsed:.1,duration:.18},0,clips,true).key,'run');});

test('stumble roll and head-impact fall override ordinary jump and landing poses',()=>{const r=createRun();r.y=40;r.roll={t:.5};assert.equal(actionPose(r,null,0,clips).key,'roll');r.roll=null;r.state='falling';r.fallTime=.3;assert.equal(actionPose(r,null,0,clips).key,'fall');});
test('traversal plays dedicated poses and a raised roof returns to run rather than jump',()=>{
 const r=createRun({terrain:true});r.x=3500;r.y=108;assert.equal(actionPose(r,null,0,clips).key,'run');
 for(const kind of ['wall','wallJump','hang','climb']){r.traversal={kind,t:.5};assert.equal(actionPose(r,null,0,clips).key,kind);}
 r.state='falling';assert.equal(actionPose(r,null,0,clips).key,'fall');
});
test('hand vault and flowing landing roll select their own animation timelines',()=>{
 const r=createRun();r.vault={t:.5,style:'hand'};assert.equal(actionPose(r,null,0,clips).key,'handVault');r.vault=null;r.flowRoll={elapsed:.2,duration:.44};assert.equal(actionPose(r,null,0,clips).key,'landingRoll');
});
