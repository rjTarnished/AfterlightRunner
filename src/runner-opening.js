// Face-off, three dodges and recovery, then acceleration into the chase.
export const OPENING_DURATION=3.4;
export const openingDistance=baseSpeed=>82+baseSpeed*(OPENING_DURATION-2.16)/2;
export const openingExit=t=>Math.max(0,Math.min(1,(t-2.16)/(OPENING_DURATION-2.16)));
export function openingActorOffset(t){return t<.78?-14*Math.sin(t/.78*Math.PI):t<1.4?-10*Math.sin((t-.78)/.62*Math.PI):t<2.16?25*Math.sin((t-1.4)/.76*Math.PI):0;}
export function openingPose(elapsed){
 if(elapsed<.26)return {key:'faceoff',progress:0};
 if(elapsed<.78)return {key:'slide',progress:Math.min(.7,(elapsed-.26)/.3)};
 if(elapsed<1.4)return {key:'jump',progress:(elapsed-.78)/.62};
 if(elapsed<2.16)return {key:'dodgeRoll',progress:(elapsed-1.4)/.76};
 if(elapsed<2.4)return {key:'recover',progress:(elapsed-2.16)/.24};
 return {key:'run',progress:0};
}
export function tickOpening(run,dt){
 const s=run.intro,previous=s.elapsed;s.elapsed=Math.min(s.duration,s.elapsed+dt);run.time+=dt;run.buffer=null;
 const beats=[.35,1.05,1.7];
 while(s.shots<beats.length&&s.elapsed>=beats[s.shots]){s.lastShot=beats[s.shots];run.events.push({type:'openingShot',shot:++s.shots});}
 for(const beat of beats)if(previous<beat+.28&&s.elapsed>=beat+.28)run.events.push({type:'openingImpact'});
 run.y=s.elapsed>=.78&&s.elapsed<1.4?58*Math.sin((s.elapsed-.78)/.62*Math.PI):0;run.vy=0;
 const roll=Math.max(0,Math.min(1,(s.elapsed-1.4)/.76)),exit=openingExit(s.elapsed);
 run.x=82*roll*roll*(3-2*roll)+run.baseSpeed*(OPENING_DURATION-2.16)*exit*exit/2;run.speed=run.baseSpeed*exit;
 if(run.pursuit)run.pursuit.scanTime=1.6;
 if(s.elapsed>=s.duration){run.intro=null;run.y=0;run.action='run';run.speed=run.baseSpeed;run.pursuit&&(run.pursuit.scanTime=0);run.events.push({type:'openingEnd'});}
}
