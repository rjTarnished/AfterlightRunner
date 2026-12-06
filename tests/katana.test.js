import assert from 'node:assert/strict';
import test from 'node:test';
import {createRun,request,tick} from '../src/runner.js';
import {katanaPose} from '../src/katana-pose.js';
import {officerCollapseFrame} from '../src/officer-animation.js';
import {KATANA_MILESTONE} from '../src/katana.js';
import {nextTutorial} from '../src/tutorials.js';

test('katana needs a clear officer target, consumes one charge and restores one heart',()=>{
 const run=createRun({lives:2,officers:true});
 run.next=Infinity;
 run.lives=1;run.katanaCharges=1;
 assert.equal(request(run,'katana'),false);
 const officer={id:1,x:521,phase:'windup',elapsed:0,base:0};
 run.officers.actors=[officer];
 assert.equal(request(run,'katana'),false);
 officer.x=490;
 run.obstacles=[{x:160,w:60,type:'vault'}];
 assert.equal(request(run,'katana'),false);
 assert.equal(run.katanaCharges,1);
 run.obstacles=[];
 assert.equal(request(run,'katana'),true);
 assert.equal(run.katanaCharges,0);
 assert.equal(request(run,'katana'),false);
 for(let i=0;i<24;i++)tick(run);
 assert.equal(run.katana.phase,'windup');
 assert.ok(run.time<.06&&run.x<24);
 assert.equal(run.lives,1);
 const windupFrames=new Set([0,katanaPose(run.katana).frame]);
 while(run.katana.phase==='windup'){
  windupFrames.add(katanaPose(run.katana).frame);
  tick(run);
 }
 assert.deepEqual([...windupFrames],[0,1,2]);
 const launchX=run.x;
 let hidden=false;
 while(run.katana.phase==='dash'){
  assert.equal(run.x,launchX);
  hidden||=katanaPose(run.katana).hidden;
  tick(run);
 }
 assert.equal(hidden,true);
 assert.equal(run.x,officer.x+62);
 assert.deepEqual(katanaPose(run.katana),{frame:4,hidden:false});
 const collapseFrames=new Set();
 for(let i=0;i<90&&run.katana;i++){
  collapseFrames.add(officerCollapseFrame(officer.elapsed));
  tick(run);
 }
 assert.deepEqual([...collapseFrames],[0,1,2,3,4,5]);
 assert.equal(officer.phase,'down');
 assert.equal(officer.katanaCut,true);
 assert.equal(run.lives,2);
 assert.equal(run.officers.knockdowns,1);
 assert.equal(run.events.filter(event=>event.type==='katanaSlash').length,1);
});

test('the 2 km crossing grants exactly one charge and queues a one-time lesson after glass',()=>{
 const run=createRun({transitions:true});
 run.x=KATANA_MILESTONE-40;run.nextDistrict=KATANA_MILESTONE;run.next=Infinity;
 run.katanaMilestone=true;run.katanaCharges=2;
 while(run.x<KATANA_MILESTONE){
  assert.equal(run.katanaCharges,2);
  tick(run);
 }
 assert.equal(run.katanaCharges,3);
 assert.equal(nextTutorial(run,new Set(),{}),null);
 while(run.districtTransition&&!run.districtTransition.landed)tick(run);
 assert.equal(nextTutorial(run,new Set(),{}).key,'katana');
 assert.equal(nextTutorial(run,new Set(['katana']),{}),null);
 assert.equal(run.events.filter(event=>event.type==='katanaMilestone').length,1);
 assert.equal(run.katanaCharges,3);
});

test('jump and slide work immediately after a katana slash with an obstacle directly ahead',()=>{
 for(const action of ['jump','slide']){
  const run=createRun({lives:2,officers:true});
  run.next=Infinity;run.officers.next=Infinity;run.katanaCharges=1;run.slideReadyAt=3;
  run.officers.actors=[{id:1,x:300,phase:'ready',elapsed:0,base:0}];
  const obstacle={x:430,w:action==='jump'?52:110,h:action==='jump'?76:105,type:action,base:0};
  run.obstacles=[obstacle];
  assert.equal(request(run,'katana'),true);
  for(let i=0;i<120&&run.katana.phase!=='recover';i++)tick(run);
  assert.equal(run.katana.phase,'recover');
  request(run,action);
  tick(run);
  assert.equal(run.action,action);
  assert.equal(run.katana.phase,'recover');
  for(let i=0;i<120&&!obstacle.cleared;i++)tick(run);
  assert.equal(obstacle.cleared,true);
  assert.equal(run.lives,2);
 }
});
