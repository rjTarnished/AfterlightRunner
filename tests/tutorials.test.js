import assert from 'node:assert/strict';
import test from 'node:test';
import {nextTutorial} from '../src/tutorials.js';

test('only combat lessons open pop-ups and their history survives the movement cue change', () => {
  const run = {x: 100, speed: 400, time: 2};
  const obstacle = {next: {type: 'slide', x: 200}, grounded: true};
  const counter = {open: false};
  const aiming = {...run, sniper: {phase: 'aim'}};
  assert.equal(nextTutorial(aiming, new Set(), {...obstacle, counter}).key, 'sniper');
  assert.equal(nextTutorial(run, new Set(), {...obstacle, counter}).key, 'officer');
  assert.equal(nextTutorial(run, new Set(['officer']), {...obstacle, counter}), null);
  assert.equal(nextTutorial(aiming, new Set(['sniper']), obstacle), null);
  const drone = {...run, airThreats: {active: {kind: 'drone', phase: 'shot', shot: {x: 500}}}};
  assert.equal(nextTutorial(drone, new Set(), {grounded: true}).key, 'drone-shot');
  assert.equal(nextTutorial(drone, new Set(['drone-shot']), {grounded: true}), null);
  assert.equal(nextTutorial(run, new Set(), {grounded: true, next: {type: 'jump', x: 200}}), null);
});

test('movement cues use the correct direction and appear at actionable distances', () => {
  const run = {x: 100, speed: 400, time: 2, slideReadyAt: 0};
  const scene = {grounded: true};
  const get = (changes, info, seen = []) => nextTutorial({...run, ...changes}, new Set(seen), {...scene, ...info});
  assert.equal(get({}, {next: {type: 'vault', x: 220}}, ['vault']).arrow, '\u2192');
  assert.equal(get({}, {next: {type: 'vault', x: 240}}), null);
  assert.equal(get({}, {next: {type: 'slide', x: 200}}).arrow, '\u2193');
  assert.equal(get({slideReadyAt: 3}, {next: {type: 'slide', x: 200}}), null);
  assert.equal(get({}, {next: {type: 'slide', x: 200}}, ['cue-slide']), null);
  assert.equal(get({}, {face: {x: 200}}).arrow, '\u2191');
  assert.equal(get({traversal: {kind: 'wall'}}, {grounded: false}).key, 'cue-kick');
});
