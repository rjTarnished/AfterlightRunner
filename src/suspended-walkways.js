import {platformPanels} from './platform-panels.js';
import {gapsBetween} from './roof-gaps.js';
export function drawSuspendedWalkways(g,run,{px,w,h,ground,indoor=false,start=-16,end=w+16}){
 const left=run.x-px+start,right=run.x-px+end;
 const box=(x,y,a,b,color)=>{if(a>0&&b>0)g.rect(x,y,a,b).fill(color);};
 const line=(x,y,a,b,color,width=2)=>g.moveTo(x,y).lineTo(a,b).stroke({color,width});
 for(const gap of gapsBetween(run,left,right)){
  const x=px+gap.x-run.x;
  if(indoor){box(x,ground+3,gap.w,h-ground,0x080f1a);line(x+5,ground+28,x+5,h,0x334250,3);line(x+gap.w-5,ground+28,x+gap.w-5,h,0x334250,3);}
 }
 for(const p of platformPanels(run,left,right)){
  const x=px+p.x-run.x,y=ground-p.h,end=x+p.w,bridge=p.variant===2&&p.h<100;
  const depth=bridge?48:Math.max(120,Math.min(h-y+45,p.h+155+(p.variant===1?35:0)));
  const face=indoor?0x26313b:0x292b43,shadow=indoor?0x101e29:0x171c30;
  box(x,y,p.w,depth,shadow);box(x,y+15,p.w,bridge?16:depth-15,face);
  box(x,y,p.w,4,0x809797);box(x,y+4,p.w,9,0x46545e);box(x,y+13,p.w,5,0x111b2a);
  if(!bridge){
   box(x,y+24,p.w,45,indoor?0x323d45:0x34334e);box(x,y+69,p.w,5,0x111b2a);
   box(x,y+83,p.w,4,0x495160);box(x,y+depth-9,p.w,9,0x121c2b);
  }else{box(x,y+42,p.w,6,0x344756);}
  const origin=p.index*420;
  for(let world=origin+25;world<origin+420;world+=70){
   if(world<p.x+5||world+36>p.x+p.w-5)continue;
   const sx=px+world-run.x;
   box(sx,y+7,28,2,0x253340);box(sx+3,y+22,22,25,0x1b2637);box(sx+6,y+25,16,16,0x465263);box(sx+8,y+28,5,5,0x2d364a);
   if(!bridge){
    box(sx,y+91,32,24,0x111e30);box(sx+7,y+98,13,10,p.variant===1?0xd3a16f:0x62b8c7);box(sx+10,y+100,6,4,p.variant===1?0xf1c394:0x9fdfdf);
   }else{
    line(sx-10,y+18,sx+14,y+40,0x586879,3);line(sx+14,y+40,sx+38,y+18,0x586879,3);
   }
  }
  if(!bridge){
   line(x,y+121,end,y+121,0x47505d,2);
   if(p.w>95){box(x+18,y+129,p.w-36,Math.min(18,depth-143),0x1b2838);box(x+24,y+135,p.w-48,2,0x577282);}
  }
  if(bridge)for(let world=Math.ceil(p.x/280)*280;world<p.x+p.w;world+=280){const sx=px+world-run.x;box(sx,y+48,9,h-y,0x1b2a3b);box(sx+2,y+48,2,h-y,0x3e5665);}
  if(p.face&&p.h){box(x,y,9,Math.max(p.h+20,depth),0x435463);box(x,y,2,p.h+20,0x8ec5c0);}
 }
}
