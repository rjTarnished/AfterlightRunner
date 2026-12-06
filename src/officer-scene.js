import {OFFICER_ENTRY} from './officers.js';
import {Container,Graphics,Sprite} from 'pixi.js';
import {batOfficerFrame,officerPose,officerCollapseFrame,OFFICER_COLLAPSE_ANCHORS,OFFICER_COLLAPSE_CELL} from './officer-animation.js';
export function createOfficerScene(atlas,batFrames=null,collapseFrames=null){
 const layer=new Container(),pool=[];let placements=[];
 for(let i=0;i<4;i++){
  const shadow=new Graphics(),sprite=new Sprite(atlas.ready.frames[0]),warning=new Graphics();
  layer.addChild(shadow,sprite,warning);pool.push({sprite,shadow,warning});
 }
 return {layer,update(run,{px,scroll,ground,w}){
  placements=[];for(const p of pool){p.sprite.visible=false;p.shadow.clear();p.warning.clear();}
  let index=0;
  for(const source of run.officers?.actors||[]){
   const recovery=source.phase==='throw'&&run.takedown&&run.takedown.elapsed/run.takedown.duration>=.82;
   if(source.phase==='throw'&&!recovery)continue; // Paired grip/throw draws both actors.
   const e=recovery?{...source,phase:'down',elapsed:.53,x:run.takedown.endX-88}:source;
   const entry=e.phase==='arriving'?Math.max(0,1-e.elapsed/OFFICER_ENTRY):0;
   const x=px+e.x-scroll+220*entry*entry,y=ground-e.base;if(x< -180||x>w+180)continue;
   const p=pool[index++];if(!p)break;const pose=officerPose(e,run.x),clip=atlas[pose.clip],anchor=clip.anchors[pose.frame];
   p.sprite.visible=true;p.sprite.texture=clip.frames[pose.frame];p.sprite.anchor.set(anchor.x,1);
   p.sprite.scale.set(108/atlas.referenceHeight);p.sprite.position.set(x+12*pose.fall,y+1);p.sprite.rotation=0;
   let frame=pose.frame;
   if(batFrames){
    frame=batOfficerFrame(e,run.x,pose.progress);
    p.sprite.texture=batFrames[frame];
    p.sprite.anchor.set(37/66,55/58);
    const size=106/49;
    p.sprite.scale.set(e.phase==='down'&&e.countered?-size:size,size);
   }
   const collapse=e.katanaCut&&collapseFrames;
   if(collapse){
    frame=officerCollapseFrame(e.elapsed);
    const [ax,ay]=OFFICER_COLLAPSE_ANCHORS[frame];
    p.sprite.texture=collapseFrames[frame];
    p.sprite.anchor.set(ax/OFFICER_COLLAPSE_CELL,ay/OFFICER_COLLAPSE_CELL);
    p.sprite.scale.set(106/55);
    p.sprite.position.set(x,y+1);
    drawSlashBlood(p.warning,x,y,e.elapsed);
   }
   p.shadow.ellipse(x+15*pose.fall,y+1,23+pose.fall*20,4).fill({color:0x050c19,alpha:.45*(1-entry*.7)});
   if(e.phase==='windup'){
    p.warning.rect(x-30,y-137,60,8).fill(0x13212f);p.warning.rect(x-28,y-135,56*pose.progress,4).fill(pose.progress>.7?0xff697c:0xffce8d);
    p.warning.moveTo(x-24,y+3).lineTo(x+22,y+3).stroke({color:0xffae75,width:3,alpha:.7});
   }
   placements.push({id:e.id,x,baseY:y,rootY:y,entry,phase:e.phase,progress:pose.progress,rotation:p.sprite.rotation,fall:pose.fall,base:e.base,clip:collapse?'collapse':pose.clip,frame,frameCount:collapseFrames&&collapse?collapseFrames.length:batFrames?.length||clip.frames.length,asset:collapse?'officer-katana-collapse-v1.png':batFrames?'bat-officer-fullbody.sheet.png':'baton-officer-actions-v1.png'});
  }
 },snapshot:()=>placements};
}

function drawSlashBlood(g,x,y,age){
 if(age>.7)return;
 const alpha=Math.max(0,1-age/.65);
 if(age<.16)g.rect(x-12+age*42,y-48,12+age*46,3).fill({color:0xe6394e,alpha});
 for(let i=0;i<9;i++){
  const dx=age*(68+i*21)-8;
  const dy=Math.min(-2,-52+(i*7%15)-age*(26+i*8)+age*age*290);
  const size=i%3===0?4:2;
  g.rect(Math.round(x+dx),Math.round(y+dy),size+(i%2),size)
   .fill({color:i%3===0?0xe12b49:0xa72044,alpha:.95*alpha});
 }
 if(age>.28)g.rect(x+16,y-3,11,2).fill({color:0x8f233d,alpha:Math.min(.65,alpha*1.8)});
}
