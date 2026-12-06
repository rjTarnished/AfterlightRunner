import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRun,tick,request,STEP} from '../src/runner.js';
import {rewardPursuit,pursuitMistake} from '../src/pursuit.js';
import {actionPose} from '../src/animation.js';
import {BALCONIES,balconyPosition} from '../src/balcony-layout.js';
function step(r,n){for(let i=0;i<n&&r.state==='running';i++)tick(r);}
test('clean distance and clears build a lasting lead beyond the old cap',()=>{
 const r=createRun({chase:true});r.next=Infinity;step(r,120*60);assert.ok(r.pursuit.gap>900);const before=r.pursuit.gap;rewardPursuit(r,40);assert.equal(r.pursuit.cleanClears,1);assert.equal(r.pursuit.gap,before+40);assert.ok(r.pursuit.bestGap>900);
});
test('mistakes schedule progressive catch-up without resetting the earned gap',()=>{
 const r=createRun({chase:true});r.next=Infinity;const before=r.pursuit.gap;pursuitMistake(r,'box');assert.equal(r.pursuit.gap,before);assert.equal(r.pursuit.mistakes,1);const firstDebt=r.pursuit.catchupDebt;tick(r);assert.ok(r.pursuit.gap>before-1);assert.ok(r.pursuit.catchupDebt<firstDebt);pursuitMistake(r,'drop');assert.ok(r.pursuit.catchupDebt>firstDebt*2-1);assert.equal(r.state,'running');
});
test('past clean obstacles give room for a failed vault, with gradual closure during the roll',()=>{
 const remaining=[];
 for(const earned of [0,8]){const r=createRun({chase:true});r.next=Infinity;for(let i=0;i<earned;i++)rewardPursuit(r,40);r.obstacles=[{x:60,w:70,h:48,type:'vault',cleared:false}];while(!r.roll)tick(r);const atHit=r.pursuit.gap;tick(r);assert.ok(atHit-r.pursuit.gap<3);assert.equal(r.state,'running');for(let i=0;i<150&&r.roll;i++)tick(r);assert.equal(r.state,'running');assert.equal(r.pursuit.mistakes,1);assert.ok(r.pursuit.gap<atHit);remaining.push(r.pursuit.gap);}
 assert.ok(remaining[1]-remaining[0]>300);
});
test('unprepared roof drop falls, tumbles, recovers and penalizes speed without instant death',()=>{
 const r=createRun({terrain:true,chase:true});r.next=Infinity;r.x=4430;r.y=108;
 const clips=Object.fromEntries(['run','jump','fall','roofFall','roughLanding'].map(k=>[k,{frames:Array(6)}]));let falling=false;
 for(let i=0;i<120&&!r.roughLanding;i++){tick(r);if(r.roofDrop?.unprepared){falling=true;assert.equal(actionPose(r,null,0,clips).key,'roofFall');}}
 assert.ok(falling&&r.roughLanding);assert.equal(r.state,'running');assert.equal(actionPose(r,null,0,clips).key,'roughLanding');tick(r);assert.ok(r.speed<200);const lead=r.pursuit.gap;
 for(let i=0;i<120;i++){request(r,'jump');request(r,'slide');tick(r);if(!r.roughLanding)break;}
 assert.equal(r.events.filter(e=>e.type==='roughLanding').length,1);assert.equal(r.roughLanding,null);assert.equal(r.state,'running');tick(r);assert.ok(r.speed>=330);assert.ok(r.pursuit.gap<lead);
});
test('prepared slide and deliberate jump avoid rough landing penalty',()=>{
 for(const action of ['slide','jump']){const r=createRun({terrain:true,chase:true});r.x=4390;r.y=108;r.next=Infinity;request(r,action);step(r,200);assert.ok(!r.events.some(e=>e.type==='roughLanding'));assert.equal(r.pursuit.mistakes,0);}
});
test('balcony transforms share the background mirror/scale and keep feet on measured floors',()=>{
 for(const scale of [.4,.7,1.2])for(const index of [-1,0,1,2])for(const place of BALCONIES){assert.ok(place.x>place.left&&place.x<place.right);const sourceWidth=1774,tileW=sourceWidth*scale,offset=320,top=-90;const p=balconyPosition(place,{index,tileW,offset,scale,top,sourceWidth});assert.equal(p.y,top+place.y*scale);assert.equal(p.x,index*tileW-offset+(Math.abs(index%2)===1?sourceWidth-place.x:place.x)*scale);}
});
test('opening scan is time-based and ends while the chase continues',()=>{
 const r=createRun({chase:true});r.next=Infinity;assert.equal(r.pursuit.scanTime,1.6);step(r,120);assert.ok(r.pursuit.scanTime>0&&r.pursuit.scanTime<.7);step(r,80);assert.equal(r.pursuit.scanTime,0);assert.equal(r.state,'running');
});
