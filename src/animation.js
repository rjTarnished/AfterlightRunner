import {openingPose} from './runner-opening.js';
import {katanaPose} from './katana-pose.js';
import { SLIDE_DURATION,groundAt } from './runner.js';
﻿// Select sprite playback without changing the collision or movement simulation.
export function actionPose(run,recovery,runPhase,clips,menu=false){
 let key='run',progress=0;
 if(!menu){
  if(run.state==='falling'||run.state==='dead'){key=run.shot?'shotFall':run.gapFall?'roofFall':'fall';progress=run.fallTime/run.fallDuration;}
  else if(run.intro){const pose=openingPose(run.intro.elapsed);key=pose.key;progress=pose.progress;}
  else if(run.katana&&clips.katana&&(run.katana.phase!=='recover'||
     (!run.katana.freeMovement&&run.action==='run'&&run.y<=groundAt(run,run.x)+.01))){
   const pose=katanaPose(run.katana);
   return {key:'katana',clip:clips.katana,...pose};
  }
  else if(run.katana&&!run.katana.freeMovement&&run.katana.phase!=='recover'){key='jump';progress=run.katana.phase==='windup'?0:.35;}
  else if(run.takedown){key='judo';progress=run.takedown.elapsed/run.takedown.duration;}
  else if(run.districtTransition&&run.action==='glassLeap'){key='glassLeap';progress=run.districtTransition.progress;}
  else if(run.traversal){key=run.traversal.shaftLeg==='retry'?'jump':run.traversal.kind;progress=key==='wall'?.5:key==='hang'?.2+run.traversal.t*.3:(run.traversal.startPose||0)+(1-(run.traversal.startPose||0))*run.traversal.t;}
  else if(run.dodgeRoll){key='dodgeRoll';progress=run.dodgeRoll.elapsed/run.dodgeRoll.duration;}
  else if(run.roughLanding){key='roughLanding';progress=run.roughLanding.elapsed/run.roughLanding.duration;}
  else if(run.flowRoll){key='landingRoll';progress=run.flowRoll.elapsed/run.flowRoll.duration;}
  else if(run.roll){key=clips.boxRoll?'boxRoll':'roll';progress=run.roll.t;}
  else if(run.vault){key=run.vault.style==='hand'?'handVault':'jump';progress=run.vault.t;}
  else if(run.roofDrop?.unprepared&&run.y>groundAt(run,run.x)+.01){key='roofFall';progress=.1+.9*Math.min(1,(run.roofDrop.height-run.y+groundAt(run,run.x))/run.roofDrop.height);}
  else if(run.y>groundAt(run,run.x)+.01){key='jump';progress=run.vy>=0?(1-run.vy/760)*.45:.45+Math.min(1,-run.vy/760)*.55;}
  else if(run.slide>0){key='slide';progress=Math.min(1,run.actionTime/SLIDE_DURATION);}
  else if(recovery){key=recovery.kind;progress=recovery.elapsed/recovery.duration;}
  else if(run.pickups?.remaining>0&&run.pickups.strength>.25&&clips.skate){key='skate';}
 }
 const clip=clips[key]||(key==='slowClimb'||key==='stepUp'?clips.climb:key==='dodgeRoll'?clips.roll:key==='shotFall'?clips.fall:null)||(key==='landingRoll'||key==='roughLanding'?clips.roll:key==='roofFall'?clips.fall:key==='handVault'?clips.jump:null)||clips.run;
 const stops=clip.frameStops;
 const frame=stops&&key!=='run'?Math.max(0,stops.filter(t=>progress>=t).length-1):(key==='run'||key==='skate')?Math.floor(runPhase*(clip.fps||26))%clip.frames.length:Math.min(clip.frames.length-1,Math.floor(Math.max(0,Math.min(1,progress))*(clip.frames.length-1)));
 return {key,clip,frame};
}
