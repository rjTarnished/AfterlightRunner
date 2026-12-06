import {damageRunner} from './damage.js';
import {districtReserved} from './district-transition.js';
import {encounterRandom} from './encounter-rhythm.js';
import {pickupRouteReserved} from './pickup-routing.js';
import {environmentAt} from './environment.js';
import {gapsBetween} from './roof-gaps.js';
import {groundAt, platformsBetween} from './traversal.js';
import {speedAt} from './pace.js';

const JUMP_APPROACH = 0.58;
const CLEARANCE = 240;
const LEAD = 620;
const GRENADE_RADIUS = 34;
const BLAST_HEIGHT = 48;
const BLAST_SECONDS = 0.32;
const SHOT_SPEED = 335;
const PAIRS_START = 6000;
export const DRONE_HEIGHT = 48;
export const DRONE_STOMP_COINS = 16;
export const droneTop = threat => threat.y + DRONE_HEIGHT / 2;

export function createAirThreats(first = 'drone', next = 1850) {
  return {next, kind: first, sequence: 0, active: null, searchAfter: 0};
}

export function airThreatReserved(run, x, end) {
  const threat = run.airThreats?.active;
  return !!threat && end > threat.start && x < threat.end;
}

function findSite(run, first, kind) {
  for (let x = first; x <= first + 3800; x += 40) {
    const speed = speedAt(x, run.baseSpeed);
    const pair = kind === 'drone' && x >= PAIRS_START;
    const spacing = pair ? Math.round(speed * .88) : 0;
    const start = x - Math.max(360, speed * 1.18 * JUMP_APPROACH);
    const end = x + spacing + (kind === 'drone' ? 480 : CLEARANCE);
    if (run.transitions && (districtReserved(start) || districtReserved(end) || environmentAt(x).indoors)) continue;
    if (pickupRouteReserved(run, start, end - start)) continue;
    if (run.officers && (run.officers.next > start - 500 && run.officers.next < end + 460 ||
        run.officers.actors.some(officer => officer.x > start - 450 && officer.x < end + 340))) continue;
    if (run.obstacles.some(obstacle => !obstacle.cleared && obstacle.x + obstacle.w > start && obstacle.x < end)) continue;
    if (gapsBetween(run, start, end).length) continue;
    if (platformsBetween(run, start, end).some(p => [p.x, p.x + p.w].some(edge => edge > start && edge < end))) continue;
    const base = groundAt(run, x);
    const high = run.airThreats.sequence % 4 === 0;
    const threat = {kind, x, start, end, base, y: base + (high ? 68 : 26),
      phase: 'approach', elapsed: 0, sourceX: x + (kind === 'drone' ? 165 : 110)};
    if (pair) threat.followup = {kind, x:x+spacing, base, y:base+(high?26:68),
      phase:'approach', elapsed:0, sourceX:x+spacing+165};
    return threat;
  }
  return null;
}

export function planAirThreat(run) {
  const state = run.airThreats;
  if (!state || state.active || run.x < state.searchAfter || run.x + 2250 < state.next) return;
  state.active = findSite(run, Math.max(state.next, run.x + LEAD), state.kind);
  if (!state.active) state.searchAfter = run.x + 240;
}

export function grenadePosition(threat) {
  const progress = Math.min(1, threat.elapsed / 0.62);
  return {
    x: threat.sourceX + (threat.x - threat.sourceX) * progress,
    y: threat.base + 214 * (1 - progress) + 88 * Math.sin(Math.PI * progress),
  };
}

export function canJumpOutOfGrenadeRoll(run) {
  const threat = run.airThreats?.active;
  return threat?.kind === 'grenade' && ['thrown', 'fuse', 'blast'].includes(threat.phase) &&
    threat.x > run.x && threat.x - run.x <= run.speed * 0.65 &&
    run.y <= groundAt(run, run.x) + 48;
}

function tickDrone(run, threat, dt, previousX, previousY) {
  if (threat.phase !== 'shot') return;
  const top = droneTop(threat);
  if (!run.traversal && run.vy < 0 && previousY >= top && run.y < top) {
    const fraction = (previousY - top) / (previousY - run.y);
    const contactX = previousX + (run.x - previousX) * fraction;
    if (Math.abs(contactX - threat.sourceX) <= 46) {
      threat.phase = 'destroyed';
      threat.elapsed = 0;
      threat.shot = null;
      run.y = top;
      run.vy = 370;
      run.diving = false;
      run.action = 'jump';
      run.actionTime = 0;
      run.score += 120;
      run.bonusCoins=(run.bonusCoins??0)+DRONE_STOMP_COINS;
      run.events.push({type:'droneStomp',x:threat.sourceX,y:top,coins:DRONE_STOMP_COINS});
      return;
    }
  }
  const shot = threat.shot;
  if (!shot) return;

  const from = shot.x - previousX;
  shot.x -= SHOT_SPEED * dt;
  const to = shot.x - run.x;
  const height = run.slide > 0 || run.flowRoll || run.dodgeRoll ? 31 : 100;
  if (from > -21 && to < 21 && run.y < shot.y + 8 && run.y + height > shot.y - 8) {
    damageRunner(run,'droneShot');
    threat.shot=null;
  } else if (to < -120) threat.shot = null;
}

function tickGrenade(run, threat, distance, previousX) {
  if (threat.phase === 'thrown' && threat.elapsed >= 0.62) {
    threat.phase = 'fuse';
    threat.elapsed = 0;
  }
  if (threat.phase === 'fuse' && distance < GRENADE_RADIUS + 23) {
    threat.phase = 'blast';
    threat.elapsed = 0;
    run.events.push({type: 'grenadeBlast'});
  }
  if (threat.phase === 'blast' && threat.elapsed < BLAST_SECONDS && !threat.grazed &&
      run.x + 11 > threat.x - GRENADE_RADIUS && previousX - 11 < threat.x + GRENADE_RADIUS &&
      run.y < threat.base + BLAST_HEIGHT) {
    threat.grazed = true;
    if(run.maxLives>1){damageRunner(run,'grenade');return;}
    if (run.slide > 0) {
      run.action = 'run';
      run.actionTime = 0;
    }
    run.slide = 0;
    run.stun = Math.max(run.stun, 0.27);
    run.combo = 0;
    run.events.push({type: 'grenadeGraze'});
  }
}

function tickThreat(run, threat, dt, previousX, previousY) {
  const distance = threat.x - run.x;
  threat.elapsed += dt;
  if (threat.phase === 'approach' && distance <= LEAD) {
    threat.elapsed = 0;
    threat.phase = threat.kind === 'drone' ? 'shot' : 'thrown';
    if (threat.kind === 'drone') threat.shot = {x: threat.sourceX - 22, y: threat.y};
    run.events.push({type: threat.kind === 'drone' ? 'airShot' : 'grenadeThrow'});
  }

  if (threat.kind === 'drone') tickDrone(run, threat, dt, previousX, previousY);
  else tickGrenade(run, threat, distance, previousX);
}

export function tickAirThreat(run, dt, previousX, previousY = run.y) {
  const state = run.airThreats;
  const threat = state?.active;
  if (!threat || run.state !== 'running') return;
  tickThreat(run, threat, dt, previousX, previousY);
  if (threat.followup && run.state === 'running') tickThreat(run, threat.followup, dt, previousX, previousY);
  if (run.state !== 'running') return;
  if (run.x > threat.end) {
    state.active = null;
    state.sequence++;
    state.kind = state.kind === 'drone' ? 'grenade' : 'drone';
    state.next = run.x + 1650 + encounterRandom(run.courseSeed, state.sequence, 8) * 700;
  }
}
