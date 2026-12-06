import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRun,request,tick,STEP,SLIDE_DURATION,SLIDE_RECOVERY,ROLL_DURATION,FALL_DURATION} from '../src/runner.js';
function advance(r,seconds){for(let t=0;t<seconds&&r.state==='running';t+=STEP)tick(r);}
test('small-box collision rolls over slowly and resumes instead of losing',()=>{
 const r=createRun();r.next=Infinity;r.obstacles=[{x:100,w:70,h:48,type:'vault',cleared:false}];r.combo=4;
 while(!r.roll)tick(r);const start=r.x;assert.equal(r.state,'running');assert.equal(r.combo,0);
 request(r,'jump');tick(r);assert.equal(r.action,'roll');assert.ok(r.speed<SPEED_FOR_TEST);
 for(let i=0;i<160&&r.roll;i++)tick(r);
 assert.equal(r.roll,null);assert.equal(r.state,'running');assert.equal(r.y,0);assert.ok(r.x>start+70);assert.equal(r.score,0);assert.equal(r.cleared,1);
 tick(r);assert.ok(r.speed>=330);
});
const SPEED_FOR_TEST=330;
test('overhead collision plays a fall before game over and ignores input',()=>{
 const r=createRun();r.next=Infinity;r.obstacles=[{x:70,w:110,h:105,type:'slide',cleared:false}];
 while(r.state==='running')tick(r);assert.equal(r.state,'falling');assert.equal(r.action,'fall');assert.equal(r.fallTime,0);
 request(r,'jump');tick(r);assert.equal(r.buffer,null);assert.equal(r.state,'falling');
 for(let i=0;i<120&&r.state==='falling';i++)tick(r);assert.equal(r.state,'dead');assert.ok(r.events.some(e=>e.type==='dead'));
});
test('tall blocks remain fatal instead of getting low-box recovery',()=>{
 const r=createRun();r.next=Infinity;r.obstacles=[{x:70,w:52,h:76,type:'jump',cleared:false}];while(r.state==='running')tick(r);assert.equal(r.state,'falling');assert.equal(r.roll,null);
});
test('contextual vault clears its target at early and late accepted timings',()=>{for(const lead of [105,45,15]){const r=createRun();r.next=Infinity;r.obstacles=[{x:950,w:70,h:48,type:'vault',base:0,cleared:false}];while(950-r.x>lead)tick(r);request(r,'vault');advance(r,1);assert.equal(r.state,'running');assert.ok(r.cleared>=1);assert.equal(r.y,0);}});
test('jump clears a tall block and buffered jump launches on landing',()=>{const r=createRun();r.next=10000;r.obstacles=[{x:110,w:52,h:76,type:'jump',cleared:false}];request(r,'jump');advance(r,.62);assert.equal(r.state,'running');request(r,'jump');advance(r,.15);assert.equal(r.action,'jump');assert.ok(r.y>0);assert.equal(r.cleared,1);});
test('slide clears an overhead barrier',()=>{const r=createRun();r.next=10000;r.obstacles=[{x:70,w:110,h:105,type:'slide',cleared:false}];request(r,'slide');advance(r,.7);assert.equal(r.state,'running');assert.equal(r.cleared,1);});
test('air slide accelerates gradually and lands into a full slide',()=>{
 const r=createRun();r.next=Infinity;request(r,'jump');advance(r,.18);
 const beforeVy=r.vy,beforeY=r.y;request(r,'slide');tick(r);
 assert.ok(r.vy>0,'input does not instantly reverse upward velocity');assert.ok(r.vy<beforeVy);assert.ok(r.y>beforeY);
 advance(r,.2);assert.ok(r.y>0,'drop is slower than the old instant dive');
 for(let i=0;i<120&&r.y>0;i++)tick(r);
 assert.equal(r.y,0);assert.equal(r.diving,false);assert.equal(r.action,'slide');assert.ok(r.slide>SLIDE_DURATION-STEP*2);
 assert.equal(r.events.filter(e=>e.type==='dive').length,1);assert.equal(r.events.filter(e=>e.type==='slide').length,1);
 assert.ok(r.events.some(e=>e.type==='land'&&e.intoSlide));
});
test('spamming slide cannot extend a slide or skip recovery',()=>{
 const r=createRun();r.next=Infinity;request(r,'slide');tick(r);
 for(let t=0;t<SLIDE_DURATION+SLIDE_RECOVERY-.05;t+=STEP){request(r,'slide');tick(r);}
 assert.equal(r.slide,0);assert.equal(r.events.filter(e=>e.type==='slide').length,1);assert.equal(r.buffer,null);
 advance(r,.1);assert.equal(r.slide,0,'rejected taps are not queued');request(r,'slide');tick(r);assert.ok(r.slide>0);
});
test('air slide spam matches a single press and cannot refresh on touchdown',()=>{
 const once=createRun(),spam=createRun();for(const r of [once,spam]){r.next=Infinity;request(r,'jump');advance(r,.18);request(r,'slide');tick(r);}
 for(let i=0;i<100;i++){request(spam,'slide');tick(spam);tick(once);assert.equal(spam.y,once.y);assert.equal(spam.vy,once.vy);assert.equal(spam.slide,once.slide);}
 assert.equal(spam.events.filter(e=>e.type==='dive').length,1);assert.equal(spam.events.filter(e=>e.type==='slide').length,1);
});
test('air slide lands soon enough to duck a barrier on the landing frame',()=>{
 const r=createRun();r.next=Infinity;request(r,'jump');advance(r,.18);request(r,'slide');
 while(!r.diving||r.y+r.vy*STEP>0)tick(r);
 r.obstacles=[{x:r.x+15,w:100,h:105,type:'slide',cleared:false}];tick(r);
 assert.equal(r.y,0);assert.ok(r.slide>0);assert.equal(r.state,'running');
});
test('jump cancellation does not bypass slide lockout or erase buffered jump',()=>{
 const r=createRun();r.next=Infinity;request(r,'slide');tick(r);request(r,'jump');request(r,'slide');tick(r);
 assert.equal(r.action,'jump');assert.ok(r.y>0);request(r,'slide');tick(r);assert.equal(r.diving,false);
});

test('course remains playable across speed ramp with real action windows',()=>{const r=createRun();for(let i=0;i<120*100&&r.state==='running';i++){const o=r.obstacles.find(o=>!o.cleared&&o.x+o.w>r.x);if(o){const eta=(o.x-r.x)/r.speed;if(o.type==='vault'&&eta<.27&&!r.vault)request(r,'vault');if(o.type==='jump'&&eta<.35&&r.y===0)request(r,'jump');if(o.type==='slide'&&eta<.2&&r.slide===0)request(r,'slide');}tick(r);}assert.equal(r.state,'running');assert.ok(r.cleared>35);assert.ok(r.speed>380);});

