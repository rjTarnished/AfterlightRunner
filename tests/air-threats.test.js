import assert from 'node:assert/strict';
import test from 'node:test';
import {createAirThreats,droneTop,tickAirThreat} from '../src/air-threats.js';
import {createRun, request, tick} from '../src/runner.js';

function playEncounter(kind, action, sequence = 0) {
  const run = createRun();
  run.next = Infinity;
  run.airThreats = createAirThreats(kind, 800);
  run.airThreats.sequence = sequence;
  const events = [];
  let acted = false;
  for (let i = 0; i < 800 && run.state === 'running'; i++) {
    const threat = run.airThreats.active;
    const timely = kind === 'drone' ? threat?.shot && (threat.shot.x - run.x) / (run.speed + 335) < 0.24
      : threat && threat.x - run.x < run.speed * 0.29;
    if (timely && !acted && action) {
      request(run, action);
      acted = true;
    }
    tick(run);
    events.push(...run.events);
    run.events.length = 0;
    if (run.airThreats.sequence > sequence) break;
  }
  return {run, events};
}

test('traveling drone shots use physical jump and slide clearance', () => {
  const missed = playEncounter('drone');
  assert.equal(missed.run.state, 'falling');
  assert.ok(missed.events.some(event => event.type === 'hit' && event.obstacle === 'droneShot'));
  for (const action of ['jump', 'slide']) {
    const {run, events} = playEncounter('drone', action);
    assert.equal(run.airThreats.sequence, 1);
    assert.equal(run.airThreats.kind, 'grenade');
    assert.ok(events.some(event => event.type === action));
  }
  assert.equal(playEncounter('drone', 'slide', 2).run.state, 'falling');
  assert.equal(playEncounter('drone', 'jump', 2).run.airThreats.sequence, 3);
});

test('grenades follow a throw, fuse and blast, with a jumpable contact area', () => {
  const missed = playEncounter('grenade');
  assert.deepEqual(missed.events.map(event => event.type), ['grenadeThrow', 'grenadeBlast', 'grenadeGraze']);
  assert.equal(missed.run.state, 'running');
  const cleared = playEncounter('grenade', 'jump');
  assert.ok(!cleared.events.some(event => event.type === 'grenadeGraze'));
  assert.equal(cleared.run.airThreats.sequence, 1);
  assert.equal(cleared.run.airThreats.kind, 'drone');
});

test('the drone shot moves ahead of the runner and a descending stomp bounces once', () => {
  const run = createRun();
  run.next = Infinity;
  run.airThreats = createAirThreats('drone', 800);
  let dodged = false, jumped = false, previousShotX = Infinity;
  for (let i = 0; i < 700 && run.state === 'running'; i++) {
    const threat = run.airThreats.active;
    if (threat?.shot) {
      assert.ok(threat.shot.x < previousShotX);
      previousShotX = threat.shot.x;
      if (!dodged && (threat.shot.x - run.x) / (run.speed + 335) < 0.24) {
        request(run, 'slide');
        dodged = true;
      }
    }
    if (dodged && !jumped && threat.sourceX - run.x < run.speed * 0.56) {
      request(run, 'jump');
      jumped = true;
    }
    run.events.length = 0;
    tick(run);
    if (run.events.some(event => event.type === 'droneStomp')) break;
  }
  assert.ok(jumped);
  assert.equal(run.state, 'running');
  assert.equal(run.airThreats.active.phase, 'destroyed');
  assert.ok(run.vy > 0);
  assert.equal(run.score, 120);
  tick(run);
  assert.equal(run.score, 120);
});

test('jump interrupts a low roll near a marked grenade', () => {
  const run = createRun();
  run.x = 600;
  run.y = 18;
  run.roll = {target: {x: 590, h: 30}};
  run.airThreats = {active: {kind: 'grenade', phase: 'fuse', x: 720}};
  request(run, 'jump');
  assert.equal(run.roll, null);
  assert.equal(run.action, 'jump');
  assert.ok(run.vy > 0);
});

test('later pairs fire close together in opposite lanes and allow both movement orders',()=>{
 for(const [x,sequence] of [[7000,0],[7000,2],[60000,0],[60000,2]]){
  const run=createRun();
  run.x=x;run.next=Infinity;run.airThreats=createAirThreats('drone',x+650);
  run.airThreats.sequence=sequence;
  const acted=new Set(),actions=[];
  for(let i=0;i<800&&run.state==='running'&&run.airThreats.sequence===sequence;i++){
   const threat=run.airThreats.active;
   for(const drone of [threat,threat?.followup]){
    if(!drone?.shot||acted.has(drone)||(drone.shot.x-run.x)/(run.speed+335)>.24)continue;
    const action=drone.y>40?'slide':'jump';
    acted.add(drone);actions.push(action);request(run,action);
   }
   tick(run);
  }
  assert.equal(run.state,'running');
  assert.deepEqual(actions,sequence===0?['slide','jump']:['jump','slide']);
  assert.equal(run.events.filter(event=>event.type==='airShot').length,2);
  for(const action of actions)assert.ok(run.events.some(event=>event.type===action));
 }
});

test('an airborne shot keeps moving during a failed ledge climb',()=>{
 const run=createRun({terrain:true});
 run.x=5484;run.next=Infinity;
 run.traversal={kind:'slowClimb',face:{x:5500,h:285},t:0,duration:1,startX:run.x,startY:0};
 run.airThreats=createAirThreats();
 run.airThreats.active={kind:'drone',phase:'shot',elapsed:0,x:5800,end:6280,y:68,sourceX:5965,shot:{x:5800,y:68}};
 for(let i=0;i<12;i++)tick(run);
 assert.equal(run.traversal.kind,'slowClimb');
 assert.ok(Math.abs(run.airThreats.active.shot.x-(5800-33.5))<.01);
});

test('an edge stomp destroys the drone and grants 16 coins once',()=>{
 const run=createRun();
 const drone={kind:'drone',x:800,sourceX:965,end:1300,y:68,phase:'shot',elapsed:0};
 run.airThreats={active:drone};
 run.x=drone.sourceX+44;
 run.vy=-100;
 run.y=droneTop(drone)-1;
 tickAirThreat(run,1/120,run.x,droneTop(drone)+1);
 assert.equal(drone.phase,'destroyed');
 assert.equal(run.bonusCoins,16);
 tickAirThreat(run,1/120,run.x);
 assert.equal(run.bonusCoins,16);
 assert.equal(run.events.filter(event=>event.type==='droneStomp').length,1);
});
