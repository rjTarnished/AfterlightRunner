import test from 'node:test';
import assert from 'node:assert/strict';
import {SPEED,MAX_SPEED,speedAt,difficultyAt,densityAt,recoveryScaleAt} from '../src/pace.js';
import {obstaclePitch,obstacleMinimumPitch} from '../src/encounter-rhythm.js';

test('scene changes compound ten percent twice then fifteen percent with a late safety cap',()=>{
 assert.equal(speedAt(0),SPEED);
 assert.equal(difficultyAt(-100),0);
 assert.equal(speedAt(11965),SPEED);
 assert.equal(speedAt(11966),SPEED*1.1);
 assert.ok(Math.abs(speedAt(24000)-SPEED*1.1**2)<.0001);
 assert.ok(Math.abs(speedAt(36000)-SPEED*1.1**2*1.15)<.0001);
 assert.equal(speedAt(18000),speedAt(12000));
 assert.equal(speedAt(360000),MAX_SPEED);
});

test('later runs tighten matching rhythm sections while preserving recovery floors',()=>{
 for(const previous of ['vault','jump','slide'])for(const next of ['vault','jump','slide']){
  assert.ok(densityAt(36000)<densityAt(0));
  for(let i=0;i<100;i++){
   const b=obstaclePitch(17,i,96000,330,previous,next);
   assert.ok(b>=obstacleMinimumPitch(previous,next,96000));
   assert.ok(b>=obstacleMinimumPitch(previous,next)*recoveryScaleAt(96000));
  }
 }
});
