import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun} from '../src/runner.js';
import {groundAt} from '../src/traversal.js';
import {walkwaySurfaces} from '../src/walkway-layout.js';
test('suspended decks cover the viewport once and match collision height across roof boundaries',()=>{
 const run=createRun({terrain:true});
 for(let left=-300;left<18000;left+=137){
  const right=left+1500,parts=walkwaySurfaces(run,left,right);
  assert.equal(parts[0].x,left);assert.equal(parts.at(-1).x+parts.at(-1).w,right);
  parts.forEach((p,i)=>{assert.ok(p.w>0);assert.equal(groundAt(run,p.x+p.w/2),p.h);if(i)assert.equal(parts[i-1].x+parts[i-1].w,p.x);});
 }
});
