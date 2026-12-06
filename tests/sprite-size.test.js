import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sizeCalibration} from '../src/sprite-size.js';
test('size correction uses head height without stretching crouches to standing height',()=>{
 const width=140,height=100,pixels=new Uint8ClampedArray(width*height*4);
 function face(x,y,w,h){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)pixels.set([235,185,140,255],(yy*width+xx)*4);}
 face(20,8,10,20);face(88,8,11,22);face(20,65,10,20);face(88,65,10,20);
 const layout=[[{x:0,y:0,w:60,h:60},{x:70,y:0,w:60,h:60}],[{x:0,y:60,w:60,h:35},{x:70,y:60,w:60,h:35}]];
 const c=sizeCalibration(pixels,width,layout);
 assert.ok(Math.abs(c[0][0].scale*20-21)<1e-8);assert.ok(Math.abs(c[0][1].scale*22-21)<1e-8);
 for(const row of c)for(const f of row)assert.equal(f.anchor.y,1,'feet stay grounded');
 assert.ok(c[1][0].scale*35<c[0][0].scale*60,'crouch remains shorter');
 const offset=(row,i)=>{const frame=layout[row][i],f=c[row][i];return (f.head.x+f.head.w/2-f.anchor.x*frame.w)*f.scale;};
 assert.ok(Math.abs(offset(0,0)-offset(0,1))<1e-8,'horizontal head offset is stable');
});
test('ambiguous rotated frames are left untouched and corrections are bounded',()=>{
 const pixels=new Uint8ClampedArray(30*50*4);for(let y=1;y<21;y++)for(let x=8;x<18;x++)pixels.set([235,185,140,255],(y*30+x)*4);
 const layout=Array.from({length:6},()=>[{x:0,y:0,w:30,h:50}]);const c=sizeCalibration(pixels,30,layout);
 for(const row of c)assert.ok(row[0].scale>=.88&&row[0].scale<=1.15);
 assert.equal(c[4][0].scale,1);assert.deepEqual(c[4][0].anchor,{x:.5,y:1});assert.equal(c[5][0].scale,1);
});
