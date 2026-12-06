import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRun,request,tick,STEP,LANDING_ROLL_DURATION,LANDING_ROLL_JUMP_LOCK} from '../src/runner.js';
import {createWeather} from '../src/weather.js';
import {createMotionTrail} from '../src/motion-trail.js';
function step(r,n){for(let i=0;i<n;i++)tick(r);}
test('slide off a rooftop becomes a full-speed landing roll, not a stumble',()=>{
 const r=createRun({terrain:true,chase:true});r.x=4390;r.y=108;r.next=Infinity;request(r,'slide');
 for(let i=0;i<180&&!r.flowRoll;i++)tick(r);
 assert.ok(r.flowRoll);assert.equal(r.y,0);assert.equal(r.roll,null);assert.equal(r.diving,false);assert.equal(r.slide,0);assert.ok(r.speed>=330);assert.equal(r.action,'landingRoll');
 const start=r.x;for(let i=0;i<30;i++){request(r,'slide');request(r,'jump');tick(r);}assert.ok(r.x-start>80);assert.equal(r.events.filter(e=>e.type==='landingRoll').length,1);
 step(r,Math.ceil(LANDING_ROLL_DURATION/STEP));assert.equal(r.flowRoll,null);assert.equal(r.state,'running');assert.equal(r.buffer,null);
});
test('ordinary roof drop and jumping off a roof do not arm a slide landing roll',()=>{
 for(const jump of [false,true]){const r=createRun({terrain:true});r.x=4390;r.y=108;r.next=Infinity;if(jump)request(r,'jump');step(r,190);assert.equal(r.flowRoll,null);assert.ok(!r.events.some(e=>e.type==='landingRoll'));assert.equal(r.y,0);}
});
test('a buffered jump exits the landing roll in time to clear a nearby gap',()=>{
 const r=createRun({gaps:true});r.x=2410;r.next=Infinity;
 r.action='landingRoll';r.flowRoll={elapsed:0,duration:LANDING_ROLL_DURATION};
 request(r,'jump');
 step(r,Math.floor(LANDING_ROLL_JUMP_LOCK/STEP));
 assert.ok(r.flowRoll);assert.equal(r.y,0);
 tick(r);
 assert.equal(r.flowRoll,null);assert.equal(r.action,'jump');assert.ok(r.x<2480);
 for(let i=0;i<120&&r.x<2590;i++)tick(r);
 assert.equal(r.gapsCleared,1);assert.equal(r.state,'running');
});
test('landing rolls still collide with boxes and clear their state on a hit or capture',()=>{
 for(const type of ['vault','jump']){
  const r=createRun();r.next=Infinity;r.flowRoll={elapsed:0,duration:.44};r.obstacles=[{x:35,w:70,h:type==='vault'?48:76,type,cleared:false}];for(let i=0;i<30&&!r.roll&&r.state==='running';i++)tick(r);assert.equal(r.flowRoll,null);assert.equal(type==='vault'?!!r.roll:r.state==='falling',true);
 }
 const caught=createRun({chase:true});caught.next=Infinity;caught.flowRoll={elapsed:0,duration:.44};caught.pursuit.gap=30.5;caught.stun=.3;tick(caught);assert.equal(caught.state,'falling');assert.equal(caught.flowRoll,null);
});
test('a slide that just finished at the edge still receives its landing roll',()=>{
 const r=createRun({terrain:true});r.x=4448;r.y=108;r.next=Infinity;r.slideReadyAt=r.time+.2;tick(r);assert.ok(r.edgeSlide);for(let i=0;i<120&&!r.flowRoll;i++)tick(r);assert.ok(r.flowRoll);
});
test('vault styles alternate, accept earlier input, and award more than simply jumping a box',()=>{
 const styles=[];
 for(const initialCount of [0,1]){const r=createRun({chase:true});r.next=Infinity;r.vaultCount=initialCount;r.obstacles=[{x:130,w:70,h:48,type:'vault',cleared:false}];request(r,'vault');tick(r);assert.ok(r.vault,'early vault accepted');styles.push(r.vault.style);for(let i=0;i<120;i++)tick(r);assert.equal(r.state,'running');assert.equal(r.cleared,1);assert.equal(r.score,170);assert.ok(r.events.some(e=>e.type==='clear'&&e.vaultBonus===60));}
 assert.deepEqual(styles,['hop','hand']);
 const jump=createRun();jump.next=Infinity;jump.obstacles=[{x:110,w:70,h:48,type:'vault',cleared:false}];request(jump,'jump');step(jump,120);assert.equal(jump.score,110);
});
test('random rain cycles are reproducible, vary over time and freeze when paused',()=>{
 const a=createWeather(19),b=createWeather(19),seen=new Set();
 for(let i=0;i<1800;i++){a.update(.1);b.update(.1);assert.deepEqual(a.snapshot(),b.snapshot());seen.add(a.snapshot().phase);}
 assert.deepEqual([...seen].sort(),['dry','rain']);const before=a.snapshot();a.update(10,false);assert.deepEqual(a.snapshot(),before);
 const forced=createWeather(19,'rain');forced.update(1);assert.equal(forced.snapshot().intensity,1);assert.equal(forced.snapshot().phase,'rain');
});
test('motion trails attach to jump/slide movement and freeze with the game',()=>{
 const r=createRun();r.next=Infinity;const t=createMotionTrail();request(r,'jump');for(let i=0;i<10;i++){tick(r);t.update(STEP,r,true);}assert.equal(t.snapshot().newestKind,'air');const paused=t.snapshot();t.update(1,r,false);assert.deepEqual(t.snapshot(),paused);t.reset();assert.equal(t.snapshot().count,0);
 const slide=createRun();slide.next=Infinity;request(slide,'slide');step(slide,3);t.update(.03,slide,true);assert.equal(t.snapshot().newestKind,'slide');
});
