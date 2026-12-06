import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overlaps, nextRoof, speedAt, GRAVITY, JUMP_SPEED } from '../src/physics.js';
test('collision distinguishes a sliding runner from a standing runner under a beam',()=>{const beam={x:100,y:414,w:105,h:30};assert.equal(overlaps({x:120,y:431,w:24,h:65},beam),true);assert.equal(overlaps({x:120,y:472,w:24,h:25},beam),false);});
test('generated gaps can be cleared at both minimum and maximum speed',()=>{const flight=-2*JUMP_SPEED/GRAVITY;for(const rng of [()=>0,()=>.999]){const roof=nextRoof({x:0,w:900,y:500},rng);assert.ok(roof.gap<speedAt(0)*flight-50);assert.ok(roof.w>speedAt(100000)*flight);assert.equal(roof.y,500);}});
test('pace rises gradually and is capped',()=>{assert.equal(speedAt(0),285);assert.ok(speedAt(500)>285);assert.equal(speedAt(100000),470);});
