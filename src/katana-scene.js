import {KATANA_WINDUP,KATANA_DASH} from './katana.js';

function hiltPixels(fill){
 fill(-24,-4,22,8,0x23303c);
 fill(-22,-5,20,3,0x8b9da9);
 fill(-22,2,20,2,0x4e6674);
 for(let x=-20;x<-3;x+=6)fill(x,-2,4,4,0x0e1720);
 fill(-4,-7,7,14,0x82919b);
 fill(-2,-6,3,12,0x282e3a);
}

function katanaPixels(fill){
 hiltPixels(fill);
 fill(2,-4,11,8,0x722e2d);
 fill(11,-4,42,8,0x7c382a);
 fill(53,-5,10,7,0x7c382a);
 fill(63,-7,7,6,0x7c382a);
 fill(69,-9,4,5,0xcd4d2c);
 fill(10,-6,43,3,0xff842a);
 fill(53,-7,10,3,0xffad40);
 fill(63,-9,7,3,0xffae42);
 fill(69,-10,4,2,0xffdf86);
 fill(11,-6,40,1,0xffdf86);
}

export function paintKatanaIcon(canvas){
 const ctx=canvas.getContext('2d');
 ctx.translate(14,36);ctx.rotate(-Math.PI/4);ctx.scale(.42,.62);
 katanaPixels((x,y,w,h,color)=>{ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(x,y,w,h);});
}

export function paintKatanaBlade(g){
 katanaPixels((x,y,w,h,color)=>g.rect(x,y,w,h).fill(color));
}

export function paintKatanaSheath(g){
 const fill=(x,y,w,h,color)=>g.rect(x,y,w,h).fill(color);
 hiltPixels(fill);
 fill(3,-4,67,8,0x1f2634);
 fill(5,-4,65,2,0x536574);
 fill(67,-3,6,5,0x374553);
 fill(4,-4,6,8,0x9d562d);
}

export function drawKatana(g,blade,sheath,move,{px,ground,scroll,y,grip,hidden}){
 const sheathed=move&&(move.phase!=='recover'||move.elapsed>=KATANA_WINDUP+KATANA_DASH+.18);
 blade.visible=!!move&&!sheathed&&!hidden&&!move.freeMovement;
 sheath.visible=!!sheathed&&!hidden&&!move.freeMovement;
 if(!move)return;
 const hand=ground-(move.phase==='recover'?move.target.base:y)-49;
 const line=(x1,y1,x2,y2,color,width,alpha)=>g.moveTo(x1,y1).lineTo(x2,y2).stroke({color,width,alpha});
 const origin=px+(move.dashFrom??move.start)-scroll,target=px+move.target.x-scroll;
 poseBlade(sheathed?sheath:blade,grip,px-11,hand,3.02);
 if(move.phase==='windup'){
  const t=Math.min(1,move.elapsed/KATANA_WINDUP);
  const seamX=sheath.x+7*Math.cos(sheath.rotation),seamY=sheath.y+7*Math.sin(sheath.rotation);
  g.rect(seamX-2,seamY-4,4,8).fill({color:0xff9a37,alpha:t*t*.86});
  return;
 }
 const age=Math.max(0,move.elapsed-KATANA_WINDUP-KATANA_DASH);
 const alpha=1-Math.min(1,age/.17);
 const lead=target+78;
 if(move.phase==='dash'&&!hidden)return;
 line(origin,hand,lead,hand,0xef581f,12,alpha*.36);
 line(origin,hand,lead,hand,0xffa336,4,alpha*.85);
 line(origin,hand,lead,hand,0xfff3ba,2,alpha);
 if(move.phase==='recover'){
  for(let i=0;i<10;i++){
   const sx=target+(i*17%76)-34+age*(i%2?165:-170),sy=hand+(i*11%24)-12-age*48;
   g.rect(sx,sy,i%3?3:8,3).fill({color:i%2?0xffb14d:0xffeeb1,alpha});
  }
 }
}

function poseBlade(blade,grip,x,y,angle){
 blade.rotation=grip?.angle??angle;
 const mount=grip?13*blade.scale.x:0;
 blade.position.set((grip?.x??x)+mount*Math.cos(blade.rotation),(grip?.y??y)+mount*Math.sin(blade.rotation));
}
