export function damageRunner(run, obstacle, {duration=.65, action='fall'}={}){
 if(run.state!=='running'||(run.katana&&run.katana.phase!=='recover')||run.time<(run.invulnerableUntil??0))return false;
 run.lives=Math.max(0,(run.lives??1)-1);
 run.combo=0;
 if(run.lives>0){
  run.invulnerableUntil=run.time+1.2;
  run.stun=Math.max(run.stun??0,.19);
  run.events.push({type:'lifeLost',obstacle});
  return false;
 }
 run.state='falling';
 run.fallTime=0;
 run.fallDuration=duration;
 run.action=action;
 run.actionTime=0;
 run.buffer=null;
 run.slide=0;
 run.diving=false;
 run.roll=null;
 run.vault=null;
 run.flowRoll=null;
 run.edgeSlide=false;
 run.roughLanding=null;
 run.roofDrop=null;
 run.dodgeRoll=null;
 run.traversal=null;
 run.katana=null;
 run.events.push({type:'hit',obstacle});
 return true;
}
