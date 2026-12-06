import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flightTime, heightAt, frameAt } from '../src/movement.js';
test('moves take off and land at ground level and play their full sequence',()=>{
  for(const key of ['jump','hop','vault']){const t=flightTime(key);assert.equal(heightAt(key,0),0);assert.ok(heightAt(key,t)<1e-9);assert.equal(frameAt(key,0,36),0);assert.equal(frameAt(key,t,36),35);assert.ok(heightAt(key,t/2)>0);}
});
test('hop clears low objects while jump clears taller objects',()=>{
  const hop=heightAt('hop',flightTime('hop')/2),vault=heightAt('vault',flightTime('vault')/2),jump=heightAt('jump',flightTime('jump')/2);
  assert.ok(hop>28&&hop<66);assert.ok(vault>66);assert.ok(jump>vault);
});
test('quick-hop window spans a small obstacle at minimum speed',()=>{
  const t=flightTime('hop'),span=(42+26)/240;
  assert.ok(heightAt('hop',t/2-span/2)>28);assert.ok(heightAt('hop',t/2+span/2)>28);
});
