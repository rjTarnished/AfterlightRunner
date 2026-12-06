import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRun,tick,request,STEP,groundAt,grounded,nextFace} from '../src/runner.js';
import {platformsBetween,terrainSafeObstacle} from '../src/traversal.js';
const step=(r,n)=>{for(let i=0;i<n;i++)tick(r);};
test('height course has reachable ledges, mandatory tall walls and clear approaches',()=>{
 const r=createRun({terrain:true}),ps=platformsBetween(r,0,10000);assert.equal(ps[0].h,108);assert.equal(ps[1].kind,'wall');assert.ok(ps[1].h>760**2/(2*2100)+100);
 assert.equal(groundAt(r,3500),108);assert.equal(groundAt(r,5000),0);assert.equal(groundAt(r,5600),285);assert.equal(terrainSafeObstacle(r,3360,70),false);
});
test('jump catches a raised ledge, holds then climbs continuously onto its surface',()=>{
 const r=createRun({terrain:true});r.x=3370;r.next=Infinity;request(r,'jump');let hang=false,climb=false,lastY=0;
 for(let i=0;i<180;i++){tick(r);hang||=r.action==='hang';climb||=r.action==='climb';assert.ok(Math.abs(r.y-lastY)<20,'no vertical teleport');lastY=r.y;}
 assert.ok(hang&&climb);assert.equal(r.traversal,null);assert.equal(r.y,108);assert.ok(grounded(r));
 request(r,'slide');tick(r);assert.ok(r.slide>0,'slide works on elevated surface');
});
test('high wall requires a second jump, then plays kick, grab and climb',()=>{
 const r=createRun({terrain:true});r.x=5420;r.next=Infinity;request(r,'jump');let contact=false,kick=false,hang=false,climb=false;
 for(let i=0;i<250;i++){
  if(r.traversal?.kind==='wall'){contact=true;request(r,'jump');}
  tick(r);kick||=r.action==='wallJump';hang||=r.action==='hang';climb||=r.action==='climb';
 }
 assert.ok(contact&&kick&&hang&&climb);assert.equal(r.state,'running');assert.ok(r.x>5500);assert.equal(r.y,285);assert.ok(grounded(r));
});
test('wall input spam cannot restart a kick or a climb',()=>{
 const r=createRun({terrain:true});r.x=5420;r.next=Infinity;request(r,'jump');
 for(let i=0;i<250;i++){request(r,'jump');tick(r);}
 assert.equal(r.events.filter(e=>e.type==='wallJump').length,1);assert.equal(r.events.filter(e=>e.type==='climb').length,1);assert.ok(r.y>=285);
});
test('missing the wall window starts a slow difficult climb with progressive pursuit cost',()=>{
 const r=createRun({terrain:true,chase:true});r.x=5420;r.next=Infinity;request(r,'jump');step(r,150);
 assert.ok(r.events.some(e=>e.type==='slowClimb'));assert.equal(r.traversal.kind,'slowClimb');assert.ok(r.pursuit.gap<340);step(r,260);assert.equal(r.traversal,null);assert.equal(r.y,285);
});
test('dropping off a roof falls under gravity to the lower roof',()=>{
 const r=createRun({terrain:true});r.x=4448;r.y=108;r.next=Infinity;tick(r);assert.ok(r.y>100);assert.ok(r.vy<0);step(r,80);assert.equal(r.y,0);
});
test('obstacle collisions respect the elevated surface height',()=>{
 const r=createRun({terrain:true});r.x=3600;r.y=108;r.next=Infinity;r.obstacles=[{x:3660,w:110,h:105,base:108,type:'slide',cleared:false}];request(r,'slide');step(r,80);assert.equal(r.state,'running');assert.equal(r.cleared,1);assert.equal(r.y,108);
});
test('clean pace escapes, repeated slow rolls allow capture, practice has no pursuit',()=>{
 const clean=createRun({chase:true});clean.next=Infinity;step(clean,1200);assert.equal(clean.state,'running');assert.ok(clean.pursuit.gap>340);assert.equal(createRun().pursuit,null);
 const slow=createRun({chase:true});slow.next=Infinity;slow.obstacles=Array.from({length:10},(_,i)=>({x:60+i*220,w:70,h:48,type:'vault',cleared:false}));
 for(let i=0;i<2400&&slow.state==='running';i++)tick(slow);assert.equal(slow.state,'falling');assert.ok(slow.events.some(e=>e.type==='hit'&&e.obstacle==='drone'));
});
test('authored height sequence remains viable with a pursuer over multiple districts',()=>{
 const r=createRun({terrain:true,chase:true});r.next=Infinity;let climbed=0;
 for(let i=0;i<120*75&&r.state==='running';i++){
  const face=nextFace(r),roof=platformsBetween(r,r.x,r.x).find(p=>r.x>=p.x&&r.x<p.x+p.w);
  if(r.traversal?.kind==='wall')request(r,'jump');
  else if(roof&&roof.x+roof.w-r.x<70&&grounded(r)&&r.slide===0)request(r,'slide');
  else if(face&&face.x>r.x&&face.x-r.x<r.speed*.2&&grounded(r))request(r,'jump');
  tick(r);climbed=r.events.filter(e=>e.type==='climb').length;
 }
 assert.equal(r.state,'running');assert.ok(climbed>=8);assert.ok(r.pursuit.gap>30);
});
test('generated obstacles and roof transitions are jointly playable for two minutes',()=>{
 const r=createRun({terrain:true,chase:true});
 for(let i=0;i<120*120&&r.state==='running';i++){
  const face=nextFace(r),roof=platformsBetween(r,r.x,r.x).find(p=>r.x>=p.x&&r.x<p.x+p.w),o=r.obstacles.find(o=>!o.cleared&&o.x+o.w>r.x);
  if(r.traversal?.kind==='wall')request(r,'jump');
  else if(roof&&roof.x+roof.w-r.x<70&&grounded(r)&&r.slide===0)request(r,'slide');
  else if(face&&face.x>r.x&&face.x-r.x<r.speed*.2&&grounded(r))request(r,'jump');
  else if(o){const eta=(o.x-r.x)/r.speed;if(o.type==='vault'&&eta<.27&&!r.vault)request(r,'vault');if(o.type==='jump'&&eta<.35&&grounded(r))request(r,'jump');if(o.type==='slide'&&eta<.2&&!r.slide)request(r,'slide');}
  tick(r);
 }
 // Breather sections and terrain reservations intentionally reduce obstacle density.
 assert.equal(r.state,'running');assert.ok(r.x>39000);assert.ok(r.cleared>=8);assert.ok(r.events.filter(e=>e.type==='wallJump').length>4);assert.ok(r.pursuit.gap>30);
});
