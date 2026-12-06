import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun,tick,request,groundAt,grounded,nextFace} from '../src/runner.js';
import {tickSniper,SNIPER_WARNING,SNIPER_WINDOW} from '../src/sniper.js';
import {environmentAt} from '../src/environment.js';
import {platformsBetween} from '../src/traversal.js';
import {measureRoofAnchors} from '../src/sniper-scene.js';
const steps=(r,n)=>{for(let i=0;i<n;i++)tick(r);};
test('background roof measurement rejects thin cables and obstructing rooftop equipment',()=>{
 const w=480,h=160,data=new Uint8ClampedArray(w*h*4);
 const fill=(left,top,right,bottom)=>{for(let y=top;y<bottom;y++)for(let x=left;x<right;x++)data[(y*w+x)*4+3]=255;};
 fill(0,100,w,h);fill(45,50,67,100);fill(120,35,210,37);
 const anchors=measureRoofAnchors(data,w,h);assert.ok(anchors.length>0);
 for(const p of anchors){assert.equal(p.y,100);assert.ok(p.x<25||p.x>85);}
});
function encounter(){const r=createRun({snipers:true});r.x=1800;r.next=Infinity;r.sniper.next=0;tick(r);return r;}
test('sniper focus slows player and drone together without charging lost momentum',()=>{
 const r=createRun({snipers:true,chase:true});r.x=1800;r.next=Infinity;r.sniper.next=0;tick(r);const gap=r.pursuit.gap;
 steps(r,100);assert.equal(r.sniper.phase,'aim');assert.ok(r.speed<180);assert.ok(r.pursuit.gap>=gap-2);assert.equal(r.pursuit.mistakes,0);
 assert.equal(r.sniper.duration,SNIPER_WARNING);
});
test('sniper early/wrong input cannot dodge, timed slide rolls clear and cannot be spammed',()=>{
 const r=encounter();assert.equal(r.sniper.phase,'aim');request(r,'slide');assert.equal(r.dodgeRoll,null);
 steps(r,Math.ceil(SNIPER_WARNING*120)+1);assert.equal(r.sniper.phase,'window');request(r,'jump');assert.equal(r.dodgeRoll,null);
 request(r,'slide');assert.equal(r.sniper.phase,'dodged');assert.ok(r.dodgeRoll);const start=r.x;
 steps(r,20);const elapsed=r.dodgeRoll.elapsed;request(r,'slide');assert.equal(r.dodgeRoll.elapsed,elapsed);
 steps(r,100);assert.equal(r.state,'running');assert.equal(r.dodgeRoll,null);assert.equal(r.sniper.dodges,1);assert.ok(r.x-start>230);assert.ok(r.sniper.next>r.x+3000);
});
test('missing a sniper window plays a distinct defeat before results, rejects recovery input',()=>{
 const r=encounter();steps(r,Math.ceil((SNIPER_WARNING+SNIPER_WINDOW)*120)+3);assert.equal(r.state,'falling');assert.equal(r.shot,true);assert.equal(r.action,'shotFall');assert.equal(r.sniper.phase,'shot');request(r,'slide');assert.equal(r.dodgeRoll,null);steps(r,140);assert.equal(r.state,'dead');
});
test('sniper defers on stairs, during movement actions, and near an obstacle',()=>{
 for(const setup of [r=>{r.terrain=true;r.x=3300;},r=>{r.vault={};},r=>{r.obstacles=[{x:1850,w:70,h:48,type:'vault',cleared:false}];}]){
  const r=createRun({snipers:true});r.x=1800;r.next=Infinity;r.sniper.next=0;setup(r);
  // Exercise encounter scheduler directly without fabricating full vault state.
  tickSniper(r,1/120);assert.equal(r.sniper.phase,'idle');
 }
});
test('district identity switches at glass contact without a global crossfade',()=>{
 assert.equal(environmentAt(11965).commercial,0);assert.equal(environmentAt(11966).commercial,1);assert.equal(environmentAt(12000).commercial,1);assert.equal(environmentAt(23966).commercial,0);
});
test('running into a wall attempts a slow climb, reaches its top, and cannot restart through spam',()=>{
 const r=createRun({terrain:true,chase:true});r.x=5478;r.next=Infinity;
 for(let i=0;i<40&&!r.traversal;i++)tick(r);
 assert.equal(r.traversal.kind,'slowClimb');const y=r.y;steps(r,30);assert.ok(r.y>y);const t=r.traversal.t;
 request(r,'jump');request(r,'slide');assert.equal(r.traversal.t,t);steps(r,290);
 assert.equal(r.traversal,null);assert.equal(r.y,285);assert.equal(r.events.filter(e=>e.type==='slowClimb').length,1);assert.ok(r.pursuit.gap<340);
});
test('sniper slots remain playable with terrain, obstacles and pursuit for two simulated minutes',()=>{
 const r=createRun({terrain:true,chase:true,snipers:true});
 for(let i=0;i<120*120&&r.state==='running';i++){
  const face=nextFace(r),roof=platformsBetween(r,r.x,r.x).find(p=>r.x>=p.x&&r.x<p.x+p.w),o=r.obstacles.find(o=>!o.cleared&&o.x+o.w>r.x);
  if(r.sniper.phase==='window')request(r,'slide');
  else if(r.sniper.phase==='aim'){} // Wait for the actual timing window.
  else if(r.traversal?.kind==='wall')request(r,'jump');
  else if(roof&&roof.x+roof.w-r.x<70&&grounded(r)&&r.slide===0)request(r,'slide');
  else if(face&&face.x>r.x&&face.x-r.x<r.speed*.2&&grounded(r))request(r,'jump');
  else if(o){const eta=(o.x-r.x)/r.speed;if(o.type==='vault'&&eta<.27&&!r.vault)request(r,'vault');if(o.type==='jump'&&eta<.35&&grounded(r))request(r,'jump');if(o.type==='slide'&&eta<.2&&!r.slide)request(r,'slide');}
  tick(r);
 }
 assert.equal(r.state,'running');assert.ok(r.x>38000);assert.ok(r.sniper.dodges>=3);assert.equal(r.sniper.encounters,r.sniper.dodges+(r.sniper.phase==='aim'?1:0));
});
