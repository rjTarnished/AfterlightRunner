import test from 'node:test';
import assert from 'node:assert/strict';
import {indoorFloor,indoorBays} from '../src/indoor-layout.js';
import {sniperRetreat,SNIPER_WARNING,SNIPER_WINDOW} from '../src/sniper.js';
import {createRun,tick,request} from '../src/runner.js';
import {measureRoofSupports,setSniperRoofAnchors,drawSniperEncounter} from '../src/sniper-scene.js';
test('fallback housing measures a solid building rather than a wire and persists after retreat',()=>{
 const w=480,h=160,data=new Uint8ClampedArray(w*h*4);
 for(let y=100;y<h;y++)for(let x=0;x<w;x++)data[(y*w+x)*4+3]=255;
 for(let x=0;x<w;x++)data[(60*w+x)*4+3]=255;
 const points=measureRoofSupports(data,w,h);assert.ok(points.length);assert.ok(points.every(p=>p.y===100));
 setSniperRoofAnchors([],[],[{x:800,y:350}],[]);
 const g={rects:[],clear(){this.rects=[];return this;},rect(...args){this.rects.push(args);return this;}};
 for(const k of ['fill','moveTo','lineTo','stroke','circle','arc'])g[k]=()=>g;
 const r={sniper:{phase:'aim',encounters:1,elapsed:0,duration:1},y:0};
 const view={w:1100,h:720,ground:525,px:195,cameraHeight:0,scroll:1800,commercial:0};
 drawSniperEncounter(g,r,view);assert.equal(g.sniperPlacement.supportedHousing,true);assert.ok(g.sniperPlacement.baseY>g.sniperPlacement.roofY);assert.ok(g.rects.length>0);
 r.sniper.phase='idle';drawSniperEncounter(g,r,view);assert.equal(g.sniperPlacement,null);assert.ok(g.rects.length>0,'housing must remain after its occupant retreats');
});
test('indoor fixtures use a shared camera-relative floor and stable varied world bays',()=>{
 for(const camera of [0,74,108,285])assert.equal(indoorFloor(500+camera,camera),554+camera*.22);
 const a=indoorBays(14000,1300),b=indoorBays(14005,1300);
 assert.ok(new Set(a.map(p=>p.kind)).size>=4);
 for(const p of a){const q=b.find(q=>q.id===p.id);if(q){assert.equal(q.kind,p.kind);assert.ok(Math.abs(p.x-q.x-1.1)<1e-8);}}
});
test('sniper hops up then below roof occlusion after either outcome, while shot defeat advances it',()=>{
 assert.equal(SNIPER_WARNING,1);assert.equal(SNIPER_WINDOW,.9);
 for(const phase of ['shot','dodged']){
  assert.equal(sniperRetreat({phase,elapsed:.1}).y,0);
  assert.ok(sniperRetreat({phase,elapsed:.3}).y<0);
  assert.ok(sniperRetreat({phase,elapsed:.6}).y>78);
  assert.equal(sniperRetreat({phase,elapsed:.68}).hidden,true);
 }
 const r=createRun({snipers:true});r.x=1800;r.next=Infinity;r.sniper.next=0;
 while(!r.shot)tick(r);const x=r.x;for(let i=0;i<85;i++)tick(r);
 assert.equal(r.state,'falling');assert.ok(r.x>x);assert.equal(sniperRetreat(r.sniper).hidden,true);
 const d=createRun({snipers:true});d.x=1800;d.next=Infinity;d.sniper.next=0;
 while(d.sniper.phase!=='window')tick(d);request(d,'slide');for(let i=0;i<115;i++)tick(d);
 assert.equal(d.state,'running');assert.equal(d.sniper.phase,'idle');
});
