import assert from 'node:assert/strict';
import test from 'node:test';
import {createStepEffects,drawStepBurst,STEP_STYLES} from '../src/step-effects.js';

test('step cosmetics produce distinct light and particle bursts that expire',()=>{
 const draw=style=>{
  const rects=[];
  drawStepBurst((...rect)=>rects.push(rect),style,0,0,.05);
  return rects;
 };
 assert.deepEqual(draw(STEP_STYLES.noSteps),[]);
 assert.equal(draw(STEP_STYLES.neonSteps).length,5);
 assert.equal(draw(STEP_STYLES.dustSteps).length,9);
 assert.equal(draw(STEP_STYLES.sparkSteps).length,11);
 assert.deepEqual(draw(STEP_STYLES.dustSteps)[2].slice(0,5),[-8,-2,16,2,0xfff8eb]);
 const effects=createStepEffects(),g={rect(){return {fill(){}};}};
 effects.plant(STEP_STYLES.noSteps,{x:10,y:0});
 assert.equal(effects.snapshot().active,0);
 effects.plant(STEP_STYLES.sparkSteps,{x:10,y:0});
 effects.draw(g,.4,{px:0,scroll:0,ground:0});
 assert.deepEqual(effects.snapshot(),{planted:1,active:0});
});
