import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun} from '../src/runner.js';
import {createPickups,collectPickups,tickPickupTimers,boostedSpeed,populatePickups,COIN_POINTS,BOOST_DURATION,BOOST_CAP,coinArc,BOOST_SPACING_MIN,pickupRouteSafe,reserveBoostSite} from '../src/pickups.js';
import {groundAt} from '../src/traversal.js';
import {gapsBetween} from '../src/roof-gaps.js';
import {districtReserved} from '../src/district-transition.js';
test('coin sweep collects once, awards points without combo changes and cannot tunnel at speed',()=>{
 const r=createRun({collectibles:true});r.pickups.items=[{id:1,type:'coin',x:500,y:34}];r.x=1000;collectPickups(r,0,0);assert.equal(r.pickups.coins,1);assert.equal(r.score,COIN_POINTS);assert.equal(r.combo,0);collectPickups(r,0,0);assert.equal(r.score,COIN_POINTS);assert.equal(r.events.length,1);
});
test('pickup collision follows airborne height and crouching body, with no remote collection after defeat',()=>{
 const r=createRun({collectibles:true});r.x=100;r.y=140;r.pickups.items=[{id:1,type:'coin',x:100,y:34}];collectPickups(r,90,140);assert.equal(r.pickups.coins,0);
 r.y=0;r.slide=.5;collectPickups(r,90,0);assert.equal(r.pickups.coins,1);r.state='falling';r.pickups.items=[{id:2,type:'boost',x:100,y:34}];collectPickups(r,90,0);assert.equal(r.pickups.boosts,0);
});
test('speed boost refreshes instead of stacking, ramps smoothly, respects its cap and expires',()=>{
 const r=createRun({collectibles:true});r.x=100;r.pickups.items=[{id:1,type:'boost',x:100,y:40}];collectPickups(r,90,0);assert.equal(r.pickups.remaining,BOOST_DURATION);assert.equal(boostedSpeed(r,440),440);
 tickPickupTimers(r,1/120);assert.ok(boostedSpeed(r,440)>440&&boostedSpeed(r,440)<450);
 for(let i=0;i<240;i++)tickPickupTimers(r,1/120);assert.ok(Math.abs(boostedSpeed(r,440)-440*1.18)<.001);assert.equal(boostedSpeed(r,1000),BOOST_CAP);
 r.pickups.items=[{id:2,type:'boost',x:100,y:40}];collectPickups(r,90,0);assert.equal(r.pickups.remaining,BOOST_DURATION);assert.equal(r.pickups.boosts,2);
 for(let i=0;i<1000;i++)tickPickupTimers(r,1/120);assert.equal(r.pickups.remaining,0);assert.equal(r.pickups.strength,0);assert.equal(boostedSpeed(r,440),440);
});
test('disabled simulation and a new run have no leftover coins or boost state',()=>{
 assert.equal(createRun().pickups,null);const old=createRun({collectibles:true});old.pickups.coins=5;old.pickups.remaining=6;const fresh=createRun({collectibles:true});assert.equal(fresh.pickups.coins,0);assert.equal(fresh.pickups.remaining,0);assert.notEqual(old.pickups.items,fresh.pickups.items);
});
test('generated pickups replay by seed, stay off gaps/transitions/solid props and have bounded history',()=>{
 const sample=seed=>{
  const r=createRun({collectibles:true,terrain:true,gaps:true,transitions:true,seed});r.obstacles=[{x:2000,w:110,h:105,type:'slide',base:0,cleared:false}];const out=[];let sawArc=false;
  for(let x=0;x<36000;x+=300){r.x=x;populatePickups(r);assert.ok(r.pickups.items.length<50);
   for(const p of r.pickups.items){assert.equal(gapsBetween(r,p.x,p.x).length,0);assert.equal(districtReserved(p.x),false);if(p.path==='arc'){sawArc=true;assert.ok(p.y>=groundAt(r,p.x)+120&&p.y<=groundAt(r,p.x)+215);}else assert.equal(p.y,groundAt(r,p.x)+(p.type==='coin'?34:40));assert.ok(!(p.x>1972&&p.x<2138));}
   out.push(...r.pickups.items.map(p=>[p.id,p.type,p.x,p.y]));
  }assert.ok(sawArc);return out;
 };
 assert.deepEqual(sample(31),sample(31));assert.notDeepEqual(sample(31),sample(98));
});
test('pickup timers stay unchanged when simulation is paused',()=>{
 const s=createPickups();s.remaining=4;s.strength=.9;const r={pickups:s};tickPickupTimers(r,0);assert.equal(s.remaining,4);assert.equal(s.strength,.9);
});

import {tick,request,grounded,nextFace,populate} from '../src/runner.js';
import {platformsBetween} from '../src/traversal.js';
import {nextGap} from '../src/roof-gaps.js';
test('fifteen complete boosted courses retain playable obstacles, enemies and transitions',()=>{
 for(const seed of [17,31,98,127,65535,...Array.from({length:10},(_,i)=>(i+1)*7919)]){
 let boostedFrames=0;const r=createRun({terrain:true,chase:true,snipers:true,transitions:true,gaps:true,officers:true,seed,intro:true,collectibles:true});
 // Cover the opening, scene speed increases and sustained late-run boosts.
 for(let i=0;i<120*184&&r.state==='running';i++){
  const face=nextFace(r),roof=platformsBetween(r,r.x,r.x).find(p=>r.x>=p.x&&r.x<p.x+p.w),o=r.obstacles.find(o=>!o.cleared&&o.x+o.w>r.x),e=r.officers.actors.find(e=>e.phase==='windup'),gap=nextGap(r);
  assert.ok(!(['aim','window'].includes(r.sniper.phase)&&r.officers.actors.some(e=>['arriving','ready','windup'].includes(e.phase))));
  if(r.sniper.phase==='window')request(r,'slide');
  else if(r.sniper.phase==='aim'){}
  else if(r.traversal?.kind==='wall')request(r,'jump');
  else if(gap&&gap.x>r.x&&gap.x-r.x<85&&grounded(r))request(r,'jump');
  else if(e&&e.x-r.x<140&&grounded(r)&&r.slide===0)request(r,'slide');
  else if(roof&&roof.x+roof.w-r.x<70&&grounded(r)&&r.slide===0)request(r,'slide');
  else if(face&&face.x>r.x&&face.x-r.x<r.speed*.2&&grounded(r))request(r,'jump');
  else if(o){const eta=(o.x-r.x)/r.speed;if(o.type==='vault'&&eta<.27&&!r.vault)request(r,'vault');if(o.type==='jump'&&eta<.35&&grounded(r))request(r,'jump');if(o.type==='slide'&&eta<.2&&!r.slide)request(r,'slide');}
  tick(r);if(r.pickups.strength>.5&&r.speed>440)boostedFrames++;assert.ok(r.pickups.items.length<50);
 }
 assert.equal(r.state,'running',JSON.stringify({seed,x:r.x,events:r.events.slice(-5)}));assert.ok(r.x>45000);assert.ok(r.pickups.coins>20);assert.ok(r.pickups.boosts>1);assert.ok(boostedFrames>100);assert.ok(r.score>=r.pickups.coins*10);
 }
});

test('airborne coin curves require jumping and all seven coins fit a normal boosted jump',()=>{
 for(const jump of [false,true]){
  const r=createRun({collectibles:true});r.next=Infinity;r.pickups.nextCoins=Infinity;r.pickups.nextBoost=Infinity;r.pickups.items=[{id:1,type:'boost',x:200,y:40},...coinArc(520,0).map((p,i)=>({id:i+2,type:'coin',path:'arc',...p}))];let jumped=false;
  while(r.x<900){if(jump&&!jumped&&r.x>=485){request(r,'jump');jumped=true;}tick(r);}
  assert.equal(r.pickups.coins,jump?7:0);
 }
});
test('speed pickups leave a substantial unboosted gap between effects',()=>{
 const r=createRun({collectibles:true});r.x=1200;populatePickups(r);const first=r.pickups.items.find(p=>p.type==='boost');assert.ok(first.x>=2400);assert.ok(r.pickups.nextBoost-first.x>=BOOST_SPACING_MIN);assert.ok(BOOST_SPACING_MIN>BOOST_CAP*BOOST_DURATION*2);
});

test('unboosted jumps can collect the entire curve at starting and top pace',()=>{
 for(const baseSpeed of [380,440]){
  const r=createRun({collectibles:true,baseSpeed});r.next=Infinity;r.pickups.nextCoins=Infinity;r.pickups.nextBoost=Infinity;r.pickups.items=coinArc(520,0).map((p,i)=>({id:i,type:'coin',path:'arc',...p}));let jumped=false;
  while(r.x<900){if(!jumped&&r.x>=490){request(r,'jump');jumped=true;}tick(r);}assert.equal(r.pickups.coins,7);
 }
});

test('missed coins survive behind the player until outside the rear viewport margin',()=>{
 const r=createRun({collectibles:true});r.pickups.nextCoins=Infinity;r.pickups.nextBoost=Infinity;r.pickups.items=[{id:1,type:'coin',x:100,y:150}];
 r.x=230;populatePickups(r);collectPickups(r,225,0);assert.equal(r.pickups.coins,0);assert.equal(r.pickups.items.length,1);
 r.x=600;populatePickups(r);assert.equal(r.pickups.items.length,1);r.x=800;populatePickups(r);assert.equal(r.pickups.items.length,0);
});
test('boost placements reserve the whole coin trail including its empty center',()=>{
 const r=createRun({collectibles:true});r.x=1200;r.pickups.nextCoins=Infinity;r.pickups.nextBoost=2320;r.pickups.items=[{id:1,type:'coin',x:2200,y:120},{id:2,type:'coin',x:2440,y:120}];r.pickups.coinRanges=[{start:2115,end:2525}];populatePickups(r);
 const boost=r.pickups.items.find(p=>p.type==='boost');assert.ok(boost.x>2525);assert.ok(r.pickups.items.filter(p=>p.type==='coin').every(p=>Math.abs(p.x-boost.x)>=85));
});
test('newly generated coin trails also avoid a previously planned boost',()=>{
 const r=createRun({collectibles:true});r.pickups.nextCoins=900;r.pickups.coinGroups=1;r.pickups.nextBoost=Infinity;r.pickups.items=[{id:1,type:'boost',x:1000,y:40}];populatePickups(r);
 assert.ok(r.pickups.items.some(p=>p.type==='coin'));assert.ok(r.pickups.items.filter(p=>p.type==='coin').every(p=>Math.abs(p.x-1000)>=85));assert.ok(r.pickups.coinRanges.every(p=>1000<p.start||1000>p.end));
});

test('pickup routes reject jump landings, close officers, rise edges and mandatory slide hazards',()=>{
 const r=createRun({collectibles:true});r.obstacles=[{x:400,w:52,h:76,type:'jump',base:0}];assert.equal(pickupRouteSafe(r,560,30,'boost'),false);assert.equal(pickupRouteSafe(r,550,152,'ground'),false);
 r.obstacles=[{x:770,w:110,h:105,type:'slide',base:0}];assert.equal(pickupRouteSafe(r,400,240,'arc'),false);r.obstacles=[];assert.equal(pickupRouteSafe(r,400,240,'arc'),true);
 const roof=createRun({collectibles:true,terrain:true});assert.equal(pickupRouteSafe(roof,3450,30,'boost'),false);assert.equal(pickupRouteSafe(roof,4500,152,'ground'),false);
 const enemy=createRun({collectibles:true,officers:true});enemy.officers.next=900;assert.equal(pickupRouteSafe(enemy,650,30,'boost'),false);assert.equal(pickupRouteSafe(enemy,400,240,'arc'),false);
});
test('a future obstacle cannot enter an already offered coin jump corridor',()=>{
 const r=createRun({collectibles:true});r.pickups.nextCoins=Infinity;r.pickups.nextBoost=Infinity;r.pickups.routes=[{kind:'arc',start:800,end:1500}];r.next=1000;populate(r);assert.ok(r.obstacles.every(o=>o.x>=1500||o.x+o.w<=800));
});

test('a runner following generated airborne coin trails can collect them and survive the full course',()=>{
 for(const seed of [17,31,98,127,65535]){
 let boostedFrames=0,lastArc=-1;const attempted=[];const r=createRun({terrain:true,chase:true,snipers:true,transitions:true,gaps:true,officers:true,seed,intro:true,collectibles:true});
 // Cover the opening, scene speed increases and sustained late-run boosts.
 for(let i=0;i<120*184&&r.state==='running';i++){
  const face=nextFace(r),roof=platformsBetween(r,r.x,r.x).find(p=>r.x>=p.x&&r.x<p.x+p.w),o=r.obstacles.find(o=>!o.cleared&&o.x+o.w>r.x),e=r.officers.actors.find(e=>e.phase==='windup'),gap=nextGap(r);
  assert.ok(!(['aim','window'].includes(r.sniper.phase)&&r.officers.actors.some(e=>['arriving','ready','windup'].includes(e.phase))));
  const arc=r.pickups.items.find(p=>p.path==='arc'&&p.group!==lastArc&&p.x>r.x-25);
  if(arc&&arc.x-r.x<25&&grounded(r)&&!r.slide&&!r.flowRoll&&!r.roughLanding&&!r.vault){lastArc=arc.group;attempted.push({start:arc.groupStart,end:arc.groupEnd,launch:r.x,y:r.y,speed:r.speed,phase:r.sniper.phase,floor:groundAt(r,arc.groupStart)});request(r,'jump');}
  else if(r.sniper.phase==='window')request(r,'slide');
  else if(r.sniper.phase==='aim'){}
  else if(r.traversal?.kind==='wall')request(r,'jump');
  else if(gap&&gap.x>r.x&&gap.x-r.x<85&&grounded(r))request(r,'jump');
  else if(e&&e.x-r.x<140&&grounded(r)&&r.slide===0)request(r,'slide');
  else if(roof&&roof.x+roof.w-r.x<70&&grounded(r)&&r.slide===0)request(r,'slide');
  else if(face&&face.x>r.x&&face.x-r.x<r.speed*.2&&grounded(r))request(r,'jump');
  else if(o){const eta=(o.x-r.x)/r.speed;if(o.type==='vault'&&eta<.27&&!r.vault)request(r,'vault');if(o.type==='jump'&&eta<.35&&grounded(r))request(r,'jump');if(o.type==='slide'&&eta<.2&&!r.slide)request(r,'slide');}
  tick(r);if(r.pickups.strength>.5&&r.speed>440)boostedFrames++;assert.ok(r.pickups.items.length<50);
 }
 assert.equal(r.state,'running',JSON.stringify({seed,x:r.x,events:r.events.slice(-6)}));assert.ok(attempted.length>0,'available safe jump trails');for(const route of attempted.filter(route=>route.end<r.x-30))assert.equal(r.events.filter(e=>e.type==='coinPickup'&&e.x>=route.start-.01&&e.x<=route.end+.01&&e.y>=route.floor+119).length,7,JSON.stringify({seed,route,picked:r.events.filter(e=>e.type==='coinPickup'&&e.x>=route.start-.01&&e.x<=route.end+.01).map(e=>[e.x,e.y])}));
 }
});

import {reserveOfficerSite,officerSiteSafe} from '../src/officers.js';
import {reserveSniperSite} from '../src/sniper.js';
test('late enemy plans respect a coin route that has already been offered',()=>{
 const officer=createRun({collectibles:true,officers:true});officer.pickups.routes=[{kind:'arc',start:800,end:1600}];officer.officers.next=1000;assert.equal(officerSiteSafe(officer,1200),false);reserveOfficerSite(officer);assert.ok(officer.officers.next-54>=1600);
 const sniper=createRun({collectibles:true,snipers:true});sniper.pickups.routes=[{kind:'arc',start:800,end:1600}];sniper.sniper.next=1000;reserveSniperSite(sniper);assert.ok(sniper.sniper.next>=1600);
});
