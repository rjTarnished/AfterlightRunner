import {test} from 'node:test';
import assert from 'node:assert/strict';
import {locateSpriteFrames} from '../src/sprite-layout.js';
test('generated sprite bounds follow uneven pose rows instead of equal-cell cuts',()=>{
 const w=48,h=50,rgba=new Uint8ClampedArray(w*h*4);
 const fill=(x,y,ww,hh)=>{for(let yy=y;yy<y+hh;yy++)for(let xx=x;xx<x+ww;xx++)rgba[(yy*w+xx)*4+3]=255;};
 fill(4,1,9,10);fill(5,30,10,9);fill(28,5,9,10);fill(29,36,10,10);fill(20,24,1,1);
 const frames=locateSpriteFrames(rgba,w,h,2,2);
 assert.equal(frames.length,2);assert.equal(frames[0][0].area,90);assert.equal(frames[1][1].area,100);
 assert.ok(frames[0][0].y<frames[0][1].y);assert.ok(frames[1][0].y<frames[1][1].y);assert.equal(frames[1][1].h,14);
});
test('missing generated poses fail visibly instead of silently slicing empty cells',()=>{assert.throws(()=>locateSpriteFrames(new Uint8ClampedArray(40*40*4),40,40,2,2),/Expected 2 character silhouettes/);});
