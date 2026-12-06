import assert from 'node:assert/strict';
import test from 'node:test';
import {damageRunner} from '../src/damage.js';
import {createAirThreats} from '../src/air-threats.js';
import {createRun,tick} from '../src/runner.js';

test('a grenade takes one life and the next hit after recovery ends the run', () => {
 const run=createRun({lives:2});
 run.next=Infinity;
 run.airThreats=createAirThreats('grenade',800);
 for(let i=0;i<800&&run.lives===2;i++)tick(run);
 assert.equal(run.lives,1);
 assert.equal(run.state,'running');
 assert.ok(run.events.some(event=>event.type==='lifeLost'&&event.obstacle==='grenade'));
 assert.equal(damageRunner(run,'jump'),false);
 assert.equal(run.lives,1);
 while(run.time<run.invulnerableUntil)tick(run);
 assert.equal(damageRunner(run,'jump'),true);
 assert.equal(run.lives,0);
 assert.equal(run.state,'falling');
});
