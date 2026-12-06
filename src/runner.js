import {damageRunner} from './damage.js';
import {advanceKatanaRecovery,beginKatana,grantKatanaMilestone,tickKatana} from './katana.js';
import {airThreatReserved,canJumpOutOfGrenadeRoll,createAirThreats,planAirThreat,tickAirThreat} from './air-threats.js';
import {pickupRouteReserved} from './pickup-routing.js';
import {createPickups,reserveArcSite,reserveBoostSite,populatePickups,tickPickupTimers,collectPickups,boostedSpeed} from './pickups.js';
import {tickOpening,OPENING_DURATION,openingDistance} from './runner-opening.js';
import {obstacleChoice,obstaclePitch,obstacleMinimumPitch} from './encounter-rhythm.js';
import {SPEED,speedAt,courseSpacingAt} from './pace.js';
export {SPEED} from './pace.js';
import {gapsBetween} from './roof-gaps.js';
import {createOfficers,reserveOfficerSite,officerReserved,officerSlideRecoveryAt,slideToOfficerAt,tickOfficers,spawnOfficers,officerCounterInput,tickTakedown} from './officers.js';
import {ENVIRONMENT_DISTANCE} from './environment.js';
import {beginDistrict,advanceDistrict,districtReserved} from './district-transition.js';
import {createSniper,reserveSniperSite,sniperInput,tickSniper,SNIPER_FOCUS} from './sniper.js';
import {createPursuit,rewardPursuit,pursuitMistake} from './pursuit.js';
import {groundAt,grounded,terrainSafeObstacle,tickTraversal,resolveTerrain,tickPursuit,beginHang} from './traversal.js';
export {groundAt,grounded,nextFace} from './traversal.js';
export const STEP = 1 / 120;
export const GRAVITY = 2100;
export const IMPULSE = 760;
export const BUFFER = .18;
export const SLIDE_DURATION = .78;
export const SLIDE_RECOVERY = .24;
export const DIVE_GRAVITY_SCALE = 1.6;
export const DIVE_MAX_SPEED = 600;
export const ROLL_DURATION = .95;
export const FALL_DURATION = .65;
export const LANDING_ROLL_DURATION=.44;
export const LANDING_ROLL_JUMP_LOCK=.12;
export function createRun({terrain=false,chase=false,snipers=false,transitions=false,gaps=false,officers=false,baseSpeed=SPEED,referenceClimb=false,seed=17,intro=false,collectibles=false,airThreats=false,lives=1}={}) {
  const openingOffset=intro?openingDistance(baseSpeed):0,officerState=officers?createOfficers():null;
  if(officerState)officerState.next+=openingOffset;
  return { lives,maxLives:lives,invulnerableUntil:0,airThreats:airThreats?createAirThreats():null,pickups:collectibles?createPickups(openingOffset):null,intro:intro?{elapsed:0,duration:OPENING_DURATION,shots:0,lastShot:-10}:null,courseSeed:seed>>>0,enemyReadyAt:0,referenceClimb,baseSpeed,officers:officerState,gaps,gapsCleared:0,gapFall:false,transitions,nextDistrict:ENVIRONMENT_DISTANCE,previousDistrict:null,districtTransition:null,sniper:snipers?createSniper():null,dodgeRoll:null,shot:false,terrain, pursuit:chase?createPursuit():null, traversal:null,wallLocked:null,stun:0,flowRoll:null,edgeSlide:false,roughLanding:null,roofDrop:null,vaultCount:0, x:0, y:0, vy:0, time:0, speed:baseSpeed, state:'running', fallTime:0,fallDuration:FALL_DURATION,roll:null, action:'run', actionTime:0, slide:0, slideReadyAt:0, diving:false, buffer:null, combo:0, cleared:0, score:0, events:[], obstacles:[], next:650+openingOffset, index:0, recentObstacles:[],seed:seed>>>0, vault:null, landing:0 };
}
export function request(run, action) {
  if(action==='katana')return beginKatana(run);
  if(run.intro||run.takedown||(run.katana&&run.katana.phase!=='recover'))return;
  if(run.state==='running'&&officerCounterInput(run,action))return;
  if(run.districtTransition)return;
  if(run.state==='running'&&sniperInput(run,action))return;
  if(run.state==='running'&&action==='jump'&&(run.roll||run.flowRoll)&&canJumpOutOfGrenadeRoll(run)){
    run.roll=null;run.flowRoll=null;run.edgeSlide=false;run.buffer=null;
    run.vy=IMPULSE;run.action='jump';run.actionTime=0;
    event(run,'jump');return;
  }
  if(run.state==='running'&&action==='jump'&&['slowClimb','stepUp'].includes(run.traversal?.kind)&&run.traversal.t<.06){run.x=run.traversal.face.x-20;run.traversal=null;run.vy=IMPULSE;run.action='jump';run.actionTime=0;run.events.push({type:'jump'});return;}
  if(run.state !== 'running'||run.dodgeRoll||run.roll||(run.flowRoll&&action!=='jump')||run.roughLanding||(run.traversal&&run.traversal.kind!=='wall')) return;
  // Rejected taps must not overwrite another buffered action or queue a new slide.
  if(action==='slide'&&(run.diving||run.slide>0||run.time<run.slideReadyAt))return;
  if(run.katana)run.katana.freeMovement=true;
  run.buffer={action,until:run.time+BUFFER};
}
export function populate(run) {
  reserveSniperSite(run);reserveOfficerSite(run);reserveArcSite(run);reserveBoostSite(run);planAirThreat(run);
  while(run.next<run.x+2400) {
    const preferred=obstacleChoice(run.courseSeed,run.index,run.recentObstacles),previous=run.obstacles.at(-1);
    const safe=type=>!airThreatReserved(run,run.next,run.next+(type==='slide'?110:type==='jump'?52:70))&&!pickupRouteReserved(run,run.next,type==='slide'?110:type==='jump'?52:70)&&(!previous||run.next-previous.x>=obstacleMinimumPitch(previous.type,type,run.next))&&!officerReserved(run,run.next,type==='slide'?110:type==='jump'?52:70,type==='slide'?officerSlideRecoveryAt(run.next,run.baseSpeed):300,type==='slide'?slideToOfficerAt(run.next,run.baseSpeed):type==='jump'?300:270)&&(!run.transitions||!districtReserved(run.next))&&(!run.sniper||run.next<run.sniper.next-500||run.next>run.sniper.next+1250)&&terrainSafeObstacle(run,run.next,type==='slide'?110:70);
    const candidates=[preferred,...['vault','jump','slide'].filter(t=>t!==preferred)].filter(t=>!(run.recentObstacles.at(-1)===t&&run.recentObstacles.at(-2)===t));
    const type=candidates.find(safe);
    // Use another viable action when a preferred prop cannot fit a pressure sequence.
    if(!type){run.next+=80;continue;}
    run.obstacles.push({base:groundAt(run,run.next),x:run.next,w:type==='slide'?110:type==='jump'?52:70,h:type==='slide'?105:type==='jump'?76:48,type,cleared:false});
    run.recentObstacles.push(type);run.recentObstacles=run.recentObstacles.slice(-4);run.index++;
    const nextType=obstacleChoice(run.courseSeed,run.index,run.recentObstacles);
    // Mix short pairs with longer beats, bounded by the outgoing/incoming actions.
    run.next+=obstaclePitch(run.courseSeed,run.index,run.next,courseSpacingAt(run.next),type,nextType);

  }
  populatePickups(run);
}
function event(run,type,extra={}) { run.events.push({type,...extra}); }
function beginSlide(run, fromLanding = false) {
  run.diving=false;run.slide=SLIDE_DURATION;run.action='slide';run.actionTime=0;
  run.landing=0;run.slideReadyAt=run.time+SLIDE_DURATION+SLIDE_RECOVERY;
  event(run,'slide',{fromLanding});
}
function beginLandingRoll(run){
 run.flowRoll={elapsed:0,duration:LANDING_ROLL_DURATION};run.edgeSlide=false;run.slide=0;run.diving=false;run.buffer=null;run.action='landingRoll';run.actionTime=0;run.slideReadyAt=Math.max(run.slideReadyAt,run.time+LANDING_ROLL_DURATION+.16);event(run,'landingRoll');
}
function beginRoughLanding(run){
 run.roughLanding={elapsed:0,duration:.9};run.roofDrop=null;run.flowRoll=null;run.slide=0;run.diving=false;run.buffer=null;run.combo=0;run.action='roughLanding';run.actionTime=0;run.slideReadyAt=Math.max(run.slideReadyAt,run.time+.9);pursuitMistake(run,'drop');event(run,'roughLanding');
}
export function tick(run,dt=STEP) {
  advanceRun(run,dt);
  grantKatanaMilestone(run);
}
function advanceRun(run,dt) {
  if(run.state==='falling'){tickOfficers(run,dt);if(run.shot)tickSniper(run,dt);run.time+=dt;run.fallTime+=dt;run.vy-=GRAVITY*dt;run.y=run.gapFall?run.y+run.vy*dt:Math.max(groundAt(run,run.x),run.y+run.vy*dt);run.x+=run.speed*dt;run.speed*=Math.exp(-dt*6);if(run.fallTime>=run.fallDuration){run.state='dead';event(run,'dead');}return;}
  if(run.state!=='running')return;
  if(run.intro){tickOpening(run,dt);return;}
  const previousX=run.x,previousY=run.y,oldGround=groundAt(run,run.x);
  if(run.katana&&run.katana.phase!=='recover'){
    const elapsed=tickKatana(run,dt);
    tickPickupTimers(run,elapsed);
    run.time+=elapsed;
    tickAirThreat(run,elapsed,previousX,previousY);
    populate(run);
    return;
  }
  const katanaRecoverySpeed=advanceKatanaRecovery(run,dt);
  tickPickupTimers(run,dt);
  // A successful paired counter reserves its safe platform space; chase lead freezes briefly.
  if(run.takedown){run.time+=dt;tickTakedown(run,dt);tickAirThreat(run,dt,previousX,previousY);populate(run);return;}
  if(run.districtTransition||beginDistrict(run)){run.time+=dt;advanceDistrict(run,dt,speedAt(run.x,run.baseSpeed));tickPursuit(run,dt,previousX);tickAirThreat(run,dt,previousX,previousY);populate(run);return;}
  if(run.traversal){run.time+=dt;run.actionTime+=dt;tickTraversal(run,dt);run.speed=Math.max(0,(run.x-previousX)/dt);tickPursuit(run,dt,previousX);tickAirThreat(run,dt,previousX,previousY);populate(run);return;}
  if(run.roughLanding){run.roughLanding.elapsed+=dt;if(run.roughLanding.elapsed>=run.roughLanding.duration){run.roughLanding=null;run.action='run';event(run,'roughRecover');}}
  if(run.dodgeRoll){run.dodgeRoll.elapsed+=dt;if(run.dodgeRoll.elapsed>=run.dodgeRoll.duration){run.dodgeRoll=null;run.action='run';}}
  run.stun=Math.max(0,run.stun-dt);
  if(run.flowRoll){run.flowRoll.elapsed+=dt;if(run.flowRoll.elapsed>=run.flowRoll.duration){run.flowRoll=null;run.action='run';event(run,'flowRecover');}}
  run.time+=dt;run.speed=run.roll?(run.roll.end-run.roll.start)/run.roll.duration:boostedSpeed(run,speedAt(run.x,run.baseSpeed));if(['aim','window'].includes(run.sniper?.phase))run.speed*=SNIPER_FOCUS;if(run.dodgeRoll)run.speed*=1.18;if(run.stun>0)run.speed*=.25;if(run.roughLanding)run.speed*=.42+.58*(run.roughLanding.elapsed/run.roughLanding.duration);run.speed*=katanaRecoverySpeed;run.x+=run.speed*dt;
  const floor=groundAt(run,run.x),landingFloor=floor<=previousY+.01?floor:oldGround;
  if(oldGround>floor+1&&previousY<=oldGround+.01&&(run.slide>0||run.time<run.slideReadyAt-SLIDE_RECOVERY+.12)&&!run.vault&&!run.roll)run.edgeSlide=true;
  if(oldGround>floor+40&&previousY<=oldGround+.01&&run.vy<=0&&!run.vault&&!run.roll&&!run.flowRoll&&run.buffer?.action!=='jump')run.roofDrop={height:oldGround-floor,unprepared:!run.edgeSlide};
  run.actionTime+=dt;run.landing=Math.max(0,run.landing-dt);populate(run);tickSniper(run,dt);if(run.state!=='running')return;
  if(run.buffer&&run.buffer.until<run.time)run.buffer=null;
  if(run.buffer&&!run.roll&&(!run.flowRoll||run.flowRoll.elapsed>=LANDING_ROLL_JUMP_LOCK)) {
    const kind=run.buffer.action;
    if(kind==='slide'&&(run.diving||run.slide>0||run.time<run.slideReadyAt)){run.buffer=null;}
    else if(kind==='slide'&&run.y>oldGround+.01&&!run.vault) {run.diving=true;run.buffer=null;event(run,'dive');}
    else if(run.y<=oldGround+.01&&run.vy<=0&&!run.vault) {
      if(kind==='jump') {run.flowRoll=null;run.roofDrop=null;run.edgeSlide=false;run.diving=false;run.vy=IMPULSE;run.action='jump';run.actionTime=0;run.slide=0;run.buffer=null;event(run,'jump');}
      if(kind==='slide') {beginSlide(run);run.buffer=null;}
      if(kind==='vault') {
        const target=run.obstacles.find(o=>!o.cleared&&o.type==='vault'&&o.x+o.w>run.x&&o.x-run.x<=run.speed*.42);
        if(target){const style=run.vaultCount%2===0?'hop':'hand';run.vaultCount++;target.vaulted=true;run.vault={target,style,start:run.x,end:target.x+target.w+38,t:0};run.action='vault';run.actionTime=0;run.slide=0;run.buffer=null;event(run,'vault',{style});}
      }
    }
  }
  if(run.roll){
    const r=run.roll;r.t=Math.min(1,(run.x-r.start)/(r.end-r.start));
    const smooth=t=>t*t*(3-2*t);
    const base=r.target.base||0,top=base+r.target.h;
    run.y=r.t<.28?r.fromY+(top-r.fromY)*smooth(r.t/.28):r.t>.68?base+(top-base)*(1-smooth((r.t-.68)/.32)):top;
    if(r.t>=1){run.roll=null;run.y=groundAt(run,run.x);run.action='run';run.actionTime=0;run.landing=.14;event(run,'land');}
  }else if(run.vault) {
    const v=run.vault;v.t=Math.min(1,(run.x-v.start)/(v.end-v.start));
    // Lift onto the obstacle before contact, hold clearance, then ease into landing.
    const enter=Math.max(.08,(v.target.x-20-v.start)/(v.end-v.start));
    const exit=(v.target.x+v.target.w+18-v.start)/(v.end-v.start);
    const envelope=v.t<enter?Math.sin(v.t/enter*Math.PI/2):v.t>exit?Math.cos((v.t-exit)/(1-exit)*Math.PI/2):1;
    run.y=(v.target.base||0)+(v.target.h+(v.style==='hand'?3:22))*envelope;
    if(v.style==='hop'&&v.t>=enter&&v.t<=exit)run.y+=10*Math.sin((v.t-enter)/(exit-enter)*Math.PI);
    if(v.t>=1){run.vault=null;run.y=groundAt(run,run.x);run.action='run';run.landing=.14;event(run,'land');}
  }else {
    if(run.y>landingFloor||run.vy>0){
      const previousVy=run.vy;
      run.vy-=GRAVITY*(run.diving?DIVE_GRAVITY_SCALE:1)*dt;
      // Ease into the drop through acceleration, without snapping velocity or
      // abruptly slowing a jump that was already falling faster than the cap.
      if(run.diving)run.vy=Math.max(run.vy,-Math.max(DIVE_MAX_SPEED,-previousVy));
      run.y=Math.max(landingFloor,run.y+run.vy*dt);
      if(run.y===landingFloor){
        const intoSlide=run.diving;run.vy=0;run.action='run';run.landing=.16;
        event(run,'land',{intoSlide:intoSlide&&!run.edgeSlide&&!run.roofDrop?.unprepared});if(run.edgeSlide)beginLandingRoll(run);else if(run.roofDrop?.unprepared)beginRoughLanding(run);else if(intoSlide)beginSlide(run,true);run.roofDrop=null;
      }
    }
    if(run.slide>0){run.slide=Math.max(0,run.slide-dt);if(run.slide===0){run.action='run';event(run,'recover',{action:'slide'});}}
  }
  if(run.gaps){
   const gap=gapsBetween(run,previousX-5,run.x+5).find(g=>run.x>=g.x&&previousX<=g.x+g.w);
   if(gap&&previousX<gap.x+gap.w&&run.x>=gap.x+gap.w){
    if(run.y<0&&run.y> -85){run.roofDrop=null;run.edgeSlide=false;run.flowRoll=null;run.x=gap.x+gap.w-16;pursuitMistake(run,'gap');beginHang(run,{x:gap.x+gap.w,w:300,h:0,kind:'ledge',id:gap.id});event(run,'gapCatch');}
    else if(run.y>=0){run.gapsCleared++;run.score+=30;rewardPursuit(run,16);event(run,'gapClear');}
    else if(beginGapFall(run,gap))return;
   }else if(gap&&run.y< -115&&beginGapFall(run,gap))return;
   if(run.state!=='running')return;
  }
  resolveTerrain(run,previousX);
  if(run.wallLocked&&grounded(run)&&!run.traversal)run.wallLocked=null;
  tickPursuit(run,dt,previousX);
  if(run.state!=='running')return;
  if(run.traversal){tickAirThreat(run,dt,previousX,previousY);return;}
  tickOfficers(run,dt);if(run.state!=='running')return;
  tickAirThreat(run,dt,previousX,previousY);if(run.state!=='running')return;
  spawnOfficers(run);
  for(const o of run.obstacles) {
    const horizontal=run.x+11>o.x+5&&run.x-11<o.x+o.w-5;
    const bodyHeight=run.slide>0||run.dodgeRoll||run.flowRoll||run.roughLanding?31:100;
    const localY=run.y-(o.base||0);
    const hit=o.type==='slide'?localY+bodyHeight>54&&localY<o.h:localY<o.h-5;
    if(horizontal&&hit&&run.roll?.target!==o&&!(run.maxLives>1&&o.stumbled)){
      if(o.type==='vault'&&run.maxLives===1){
        run.flowRoll=null;run.edgeSlide=false;run.roughLanding=null;run.roofDrop=null;
        run.roll={target:o,start:run.x,end:o.x+o.w+38,fromY:run.y,t:0,duration:ROLL_DURATION};
        o.stumbled=true;run.combo=0;run.buffer=null;run.vault=null;run.slide=0;run.diving=false;run.vy=0;run.action='roll';run.actionTime=0;
        pursuitMistake(run,'box');event(run,'roll',{obstacle:o.type});return;
      }
      if(damageRunner(run,o.type))return;
      o.stumbled=true;
    }
    if(!o.cleared&&run.x-13>o.x+o.w) {o.cleared=true;run.cleared++;if(o.stumbled){event(run,'stumbleClear');}else{run.combo++;const bonus=o.vaulted?60:0;rewardPursuit(run,o.vaulted?40:12);run.score+=100+Math.min(run.combo,10)*10+bonus;event(run,'clear',{obstacle:o.type,vaultBonus:bonus});}}
  }
  collectPickups(run,previousX,previousY);
  run.obstacles=run.obstacles.filter(o=>o.x+o.w>run.x-250);
}

function beginGapFall(run,gap){
 if(damageRunner(run,'gap',{duration:.55})){run.gapFall=true;return true;}
 run.x=gap.x+gap.w+16;run.y=groundAt(run,run.x);run.vy=0;run.action='run';
 run.buffer=null;run.slide=0;run.diving=false;run.roofDrop=null;run.edgeSlide=false;run.flowRoll=null;
 return true;
}
