import test from 'node:test';
import assert from 'node:assert/strict';
import {entryView} from '../src/entry-view.js';
import {createRun,tick} from '../src/runner.js';
import {createMotionTrail} from '../src/motion-trail.js';
import {findPoseFeet,poseFeetWorld} from '../src/pose-feet.js';
test('full-height glass shows the far side before impact, without a fade',()=>{
 const r=createRun({transitions:true});r.x=11700;
 const ctx={px:195,w:1100};let v=entryView(r,ctx);assert.equal(v.facade.sealed,true);assert.equal(v.indoorX,495);assert.equal(v.indoorW,605);
 r.x=11966;r.districtTransition={boundary:12000,broken:true};v=entryView(r,ctx);assert.equal(v.indoorX,229);assert.equal(v.indoorW,871);assert.equal(v.outdoorVisible,true);
 r.x=12200;v=entryView(r,ctx);assert.equal(v.indoorW,1100);assert.equal(v.outdoorVisible,false);
 r.x=24000;r.districtTransition={boundary:24000,broken:true};v=entryView(r,ctx);assert.equal(v.indoorW,195);assert.equal(v.outdoorVisible,true);
});
test('low ledge step-up never drops below the floor or crosses the lip before lifting',()=>{
 const r=createRun({terrain:true});r.x=7420;r.next=Infinity;let stepped=false;
 for(let i=0;i<240;i++){tick(r);stepped||=r.traversal?.kind==='stepUp';assert.ok(r.y>=0);if(r.traversal?.kind==='stepUp'&&r.x+11>7450)assert.ok(r.y>=74-.01);}
 assert.ok(stepped);assert.equal(r.state,'running');assert.equal(r.y,74);
});
test('shoe detection ignores hair and maps visible soles through the actual sprite transform',()=>{
 const w=40,h=50,data=new Uint8ClampedArray(w*h*4);
 const shoe=(x,y)=>{for(let yy=y;yy<y+4;yy++)for(let xx=x;xx<x+7;xx++){const p=(yy*w+xx)*4;data[p]=40;data[p+1]=180;data[p+2]=185;data[p+3]=255;}};
 shoe(2,2);shoe(5,44);shoe(27,39);const feet=findPoseFeet(data,w,h);assert.equal(feet.length,2);assert.ok(feet.every(p=>p.y>.8));
 const points=poseFeetWorld(feet,{x:200,y:350,anchor:{x:.5,y:1},width:40,height:50,scaleX:2,scaleY:2},{px:195,scroll:1000,ground:400});assert.ok(points.every(p=>p.x>960&&p.x<1050));
 const r=createRun();r.y=50;r.vy=300;const trail=createMotionTrail();trail.update(.02,r,true,points);assert.deepEqual(trail.snapshot().feet,points);const paused=trail.snapshot();trail.update(1,r,false,[{x:0,y:0}]);assert.deepEqual(trail.snapshot(),paused);
});
