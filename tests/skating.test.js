import test from 'node:test';
import assert from 'node:assert/strict';
import {createGrindSparks} from '../src/grind-sparks.js';
import {actionPose} from '../src/animation.js';
import {createRun} from '../src/runner.js';
test('skating loops only on boosted running, preserving jump, slide and defeat animations',()=>{
 const r=createRun({collectibles:true});r.pickups.remaining=6;r.pickups.strength=1;
 const clip={frames:[1,2,3,4,5,6],fps:8},clips={run:clip,skate:clip,jump:clip,slide:clip,fall:clip};
 assert.equal(actionPose(r,null,0,clips).key,'skate');assert.notEqual(actionPose(r,null,.15,clips).frame,0);
 r.y=20;r.vy=50;assert.equal(actionPose(r,null,0,clips).key,'jump');r.y=0;r.slide=.5;assert.equal(actionPose(r,null,0,clips).key,'slide');r.slide=0;r.state='falling';assert.equal(actionPose(r,null,0,clips).key,'fall');
 r.state='running';r.pickups.remaining=0;assert.equal(actionPose(r,null,0,clips).key,'run');
});
test('grind sparks emit only from supported shoes, freeze with pause and stop emitting in air',()=>{
 const sparks=createGrindSparks(),floorAt=()=>108;
 sparks.update(.05,{active:true,skating:true,feet:[{x:100,y:108},{x:125,y:130}],floorAt});let s=sparks.snapshot();assert.equal(s.emitting,true);assert.deepEqual(s.contacts,[{x:100,y:108}]);assert.ok(s.count>0);
 sparks.update(.05,{active:false,skating:false,feet:[],floorAt});assert.deepEqual(sparks.snapshot(),s);
 sparks.update(.05,{active:true,skating:true,feet:[{x:100,y:150}],floorAt});assert.equal(sparks.snapshot().emitting,false);
 sparks.reset();assert.equal(sparks.snapshot().count,0);
});
