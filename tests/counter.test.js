import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun,tick,request} from '../src/runner.js';
import {officerCounterState,COUNTER_WINDOW,THROW_DURATION} from '../src/officers.js';
import {actionPose} from '../src/animation.js';
const steps=(r,n)=>{for(let i=0;i<n;i++)tick(r);};
function setup(){const r=createRun({officers:true,chase:true});r.next=Infinity;r.officers.next=750;while(!r.officers.actors.length)tick(r);return r;}
test('perfect counter has an unbuffered 250ms gate at both normal and late-run speed',()=>{
 assert.equal(COUNTER_WINDOW,.25);
 for(const speed of [380,440]){
  const r=setup(),e=r.officers.actors[0];e.phase='windup';r.speed=speed;
  r.x=e.x-30-speed*(COUNTER_WINDOW+.005);assert.equal(officerCounterState(r).open,false);
  r.x=e.x-30-speed*.09;assert.equal(officerCounterState(r).open,true);
  r.x=e.x-29;assert.equal(officerCounterState(r).open,false);
 }
});
test('timed vault starts one paired throw, freezes chase debt, rewards impact once and returns to running',()=>{
 const r=setup();while(!officerCounterState(r)?.open)tick(r);const x=r.x,gap=r.pursuit.gap;
 request(r,'vault');assert.ok(r.takedown);assert.equal(r.action,'judo');const t=r.takedown;request(r,'vault');request(r,'slide');assert.equal(r.takedown,t);
 let oldX=x;for(let i=0;i<50;i++){tick(r);assert.ok(r.x>=oldX);assert.equal(r.y,t.base);oldX=r.x;assert.equal(r.pursuit.gap,gap);}
 assert.equal(r.score,0);steps(r,40);assert.equal(r.score,250);assert.equal(r.officers.counters,1);assert.equal(r.officers.knockdowns,1);assert.equal(r.pursuit.gap,gap+40);
 steps(r,50);assert.equal(r.takedown,null);assert.equal(r.action,'run');assert.equal(r.officers.actors[0].phase,'down');assert.ok(r.speed>330);assert.equal(r.score,250);assert.equal(r.events.filter(e=>e.type==='judoImpact').length,1);
});
test('early counter cannot be retried or buffered into a success, but slide fallback remains available',()=>{
 const r=setup(),e=r.officers.actors[0];while(e.x-r.x>160)tick(r);request(r,'vault');assert.equal(e.counterTried,true);assert.equal(r.takedown,undefined);
 while(!officerCounterState(r)||officerCounterState(r).eta>.13)tick(r);request(r,'vault');assert.equal(r.takedown,undefined);request(r,'slide');while(e.phase!=='down'&&r.state==='running')tick(r);
 assert.equal(e.phase,'down');assert.equal(r.officers.counters,0);assert.equal(r.score,120);
 const b=setup();request(b,'vault');while(!officerCounterState(b)?.open)tick(b);assert.equal(b.takedown,undefined);assert.equal(b.score,0);
});
test('airborne, sliding and failed encounters cannot enter the standing throw',()=>{
 for(const configure of [r=>{r.y=30;},r=>{r.slide=.2;},r=>{r.state='falling';}]){
  const r=setup();while(!officerCounterState(r)?.open)tick(r);configure(r);request(r,'vault');assert.equal(r.takedown,undefined);
 }
});
test('paired animation overrides running and visits twelve poses without changing core clips',()=>{
 const run={frames:[0,1,2,3,4,5]},judo={frames:Array.from({length:12},(_,i)=>i),frameStops:[0,.07,.14,.21,.29,.37,.45,.54,.63,.72,.82,.92]},clips={run,judo};
 const r=createRun();r.takedown={elapsed:0,duration:THROW_DURATION};const frames=[];
 for(const t of judo.frameStops){r.takedown.elapsed=(t+.001)*THROW_DURATION;const p=actionPose(r,null,0,clips);assert.equal(p.key,'judo');frames.push(p.frame);}
 assert.deepEqual(frames,judo.frames);assert.equal(clips.run.frames.length,6);
});
