import test from 'node:test';
import assert from 'node:assert/strict';
import {characterScaleProfile} from '../src/character-scale.js';
test('reviewed face-area scale proxies stay near the original run at the user-reviewed midpoint without per-frame normalization',()=>{
 const run=8.2;
 for(const [file,measured] of [['shoulder-throw-pair-v2.png',8.6],['mantle-step-v2.png',9.63],['landing-glass-actions-v1.png',10.04],['hand-vault-v1.png',9.2],['traversal-actions-v1.png',8.9],['encounter-actions-v3.png',9.4]]){
  const corrected=measured*characterScaleProfile(file).factor;assert.ok(Math.abs(corrected-run)/run<.12,file);
 }
});
test('core run and reused run recovery frames retain their approved scale',()=>{
 for(const file of ['character-illustratedEDIT.png','character-pixel.png','wall-climb-reference-v1.png','unknown.png'])assert.equal(characterScaleProfile(file).factor,1);
});
