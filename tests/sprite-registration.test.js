import {test} from 'node:test';
import assert from 'node:assert/strict';
import {faceRegistration,registeredRunAnchors} from '../src/sprite-registration.js';
test('face registration keeps torso steady despite changing sprite bounds',()=>{
 const width=80,rgba=new Uint8ClampedArray(width*100*4);
 const skin=(x,y)=>{for(let yy=y;yy<y+5;yy++)for(let xx=x;xx<x+5;xx++){const p=(yy*width+xx)*4;rgba.set([235,190,150,255],p);}};
 skin(20,10);skin(55,20);
 const frames=[{x:0,y:0,w:35,h:80},{x:40,y:10,w:35,h:65}];
 const anchors=registeredRunAnchors(rgba,width,frames);
 const face=frames.map(f=>faceRegistration(rgba,width,f));
 const projected=frames.map((f,i)=>({x:face[i].x-f.x-anchors[i].x*f.w,y:face[i].y-f.y-anchors[i].y*f.h}));
 assert.ok(Math.abs(projected[0].x)<1e-8);assert.ok(Math.abs(projected[1].x)<1e-8);assert.ok(Math.abs(projected[0].y-projected[1].y)<1e-8);
});
test('face registration has finite fallback for a fully masked or dark pose',()=>{const a=registeredRunAnchors(new Uint8ClampedArray(40*40*4),40,[{x:0,y:0,w:40,h:40}])[0];assert.ok(Number.isFinite(a.x)&&Number.isFinite(a.y));});
