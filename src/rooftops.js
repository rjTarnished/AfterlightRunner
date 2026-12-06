import {platformsBetween} from './traversal.js';
const rect=(g,x,y,w,h,c,a=1)=>g.rect(x,y,w,h).fill({color:c,alpha:a});
const line=(g,x,y,xx,yy,c,width=1,a=1)=>g.moveTo(x,y).lineTo(xx,yy).stroke({color:c,width,alpha:a});
export function drawStreetDeck(g,run,{px,w,h,ground}){
 const unit=192,start=Math.floor((run.x-px)/unit);
 for(let k=start;k<start+w/unit+2;k++){
  const x=px+k*unit-run.x;
  rect(g,x+4,ground+18,184,Math.max(0,h-ground),0x0c1c2c,.8);
  line(g,x+4,ground+20,x+4,h,0x335365,2,.65);line(g,x+182,ground+20,x+182,h,0x172e40,2);
  rect(g,x+17,ground+29,62,13,0x142e40);for(let j=0;j<4;j++)rect(g,x+22+j*12,ground+33,8,3,0x476476);
  rect(g,x+127,ground+23,34,4,k%3===0?0x9360ad:0x3f9799,.6);
  if(k%2===0){
   rect(g,x+22,ground+69,43,58,0x071420);rect(g,x+25,ground+72,37,50,0x1f2541);rect(g,x+25,ground+72,2,50,0xa65db7,.8);rect(g,x+29,ground+78,28,4,0x438a9d);rect(g,x+31,ground+87,4,21,0xc77cb9,.8);rect(g,x+39,ground+89,13,3,0xc77cb9,.8);rect(g,x+42,ground+95,4,16,0xc77cb9,.8);rect(g,x+29,ground+116,25,2,0x67bcc0,.8);
   line(g,x+67,ground+104,x+88,ground+104,0x345766,3);line(g,x+88,ground+104,x+88,h,0x345766,3);
  }
  line(g,x+92,ground+55,x+166,ground+55,0x254459,3);line(g,x+166,ground+55,x+166,ground+116,0x254459,3);
  for(let yy=ground+94;yy<h;yy+=86){rect(g,x+21,yy,132,2,0x264254,.65);rect(g,x+28,yy+8,2,2,0x637786,.5);rect(g,x+145,yy+8,2,2,0x637786,.5);}
 }
}
export function drawRooftops(g,run,{px,w,h,ground}){
 for(const p of platformsBetween(run,run.x-px-300,run.x+w)){
  const x=px+p.x-run.x,top=ground-p.h,depth=h-top+70;
  rect(g,x,top,p.w,depth,0x091725);rect(g,x,top,p.w,8,0x526473);rect(g,x,top,p.w,3,0x91f1db);
  rect(g,x,top+8,p.w,11,0x263b4e);rect(g,x+8,top+23,p.w-16,depth,0x112536);
  for(let q=24;q<p.w;q+=112){rect(g,x+q,top+34,82,34,0x0a1b2b);line(g,x+q,top+34,x+q+82,top+34,0x355367,2);rect(g,x+q+7,top+44,21,3,0x336376);rect(g,x+q+7,top+52,46,2,0x243e51);}
  // Dense service facades, neon conduits, shuttered windows and circuit plaques.
  for(let q=24;q<p.w-80;q+=112){
   line(g,x+q-7,top+25,x+q-7,h+30,0x294455,3);
   for(let yy=top+88,row=0;yy<h+40;yy+=94,row++){
    const lit=(Math.floor(q/112)+row+Math.floor(p.x/100))%4===0;
    rect(g,x+q,yy,82,57,0x071623);rect(g,x+q+3,yy+3,76,51,lit?0x31273c:0x142b3e);
    for(let t=0;t<4;t++)rect(g,x+q+7,yy+9+t*10,68,3,lit?0x94577c:0x294456,lit?.7:1);
    rect(g,x+q+34,yy+3,3,51,0x0b1d2e);
    if(lit){rect(g,x+q+2,yy+52,78,2,0xc169a7,.7);rect(g,x+q+13,yy+13,6,4,0xd59b7d,.7);}
   }
  }
  for(let q=55;q<p.w;q+=336){line(g,x+q,top+76,x+q+184,top+76,0x2b5563,5);line(g,x+q,top+76,x+q+184,top+76,0x55b6ba,1,.5);rect(g,x+q+125,top+22,42,40,0x1c2e44);rect(g,x+q+129,top+26,34,28,0x142a37);line(g,x+q+136,top+42,x+q+144,top+34,0xc478d4,2);line(g,x+q+144,top+34,x+q+152,top+42,0xc478d4,2);}
  rect(g,x,top+4,10,depth,0x314b5c);rect(g,x+10,top+27,4,Math.min(p.h,140),0x1b9f9f);

 }
}
export function drawObstacles(g,run,{px,w,ground}){
 const next=run.obstacles.find(o=>!o.cleared&&o.x+o.w>run.x-10);
 for(const o of run.obstacles){
  const x=px+o.x-run.x,base=ground-(o.base||0),top=base-o.h;if(x>w+130||x+o.w< -50)continue;
  const accent=o.type==='vault'?0x85e3ce:0xffbc72;
  // Cast/contact shadow and metal feet keep props seated on their roof.
  rect(g,x-5,base-3,o.w+13,7,0x020b15,.8);
  if(o.type==='slide'){
   for(const xx of [x,x+o.w-9]){rect(g,xx,top,9,o.h,0x395064);rect(g,xx+2,top+9,2,o.h-16,0x617d8e);rect(g,xx-3,base-8,15,8,0x172b3d);}
   rect(g,x-8,top-4,o.w+16,48,0x121e2c);rect(g,x-8,top-4,o.w+16,5,0x5d6e7b);
   rect(g,x-4,top+5,o.w+8,27,0x263543);
   rect(g,x+o.w-19,top+8,12,14,0x4f1636);rect(g,x+o.w-16,top+11,6,3,0xff5d93);rect(g,x+o.w-16,top+17,6,2,0x9f6dbe);
   for(let q=0;q<o.w;q+=18){line(g,x+q,top+31,x+q+17,top+7,accent,6,.9);}
   rect(g,x-8,base-57,o.w+16,5,accent);rect(g,x+o.w/2-12,top+10,24,13,0x122130);
   line(g,x+o.w/2-5,top+15,x+o.w/2,top+20,0xf5d8a7,2);line(g,x+o.w/2,top+20,x+o.w/2+5,top+15,0xf5d8a7,2);
  }else{
   rect(g,x,top,o.w,o.h,0x31475b);rect(g,x+4,top+5,o.w-8,o.h-9,0x132738);
   rect(g,x,top,o.w,5,accent);rect(g,x+5,top+10,o.w-10,5,0x3b5368);
   rect(g,x+7,base-9,o.w-14,6,0x3b5368);
   if(o.type==='vault'){
    for(const xx of [x+7,x+o.w-12])rect(g,xx,top+18,5,o.h-29,0x4b6571);
    rect(g,x+o.w/2-10,top+19,20,10,0x223b4a);rect(g,x+o.w/2-6,top+22,12,3,accent);
    rect(g,x+3,top+5,4,o.h-10,0x3b8e8f);rect(g,x+o.w-7,top+5,4,o.h-10,0x725d96);rect(g,x+o.w/2-10,top+18,20,12,0x213447);for(let j=0;j<3;j++)rect(g,x+o.w/2-7+j*5,top+21,3,6,0x8ef2dd,.85);rect(g,x+o.w/2+13,top+20,3,8,0xc77dda,.8);
   }else{
    for(let yy=top+24;yy<base-10;yy+=9)rect(g,x+10,yy,o.w-20,3,0x4b6976);
    rect(g,x+o.w-10,top+10,4,11,accent);rect(g,x+o.w-10,top+24,4,3,0xff6a63);
    rect(g,x+3,top+18,4,o.h-28,0x68518a);rect(g,x+12,top+21,16,12,0x261c39);for(let i=0;i<3;i++)rect(g,x+15+i*4,top+25,2,5,0xbd7adc);rect(g,x+9,base-18,o.w-18,3,0x247c82);
   }
   for(const xx of [x+3,x+o.w-5])for(const yy of [top+7,base-7])rect(g,xx,yy,2,2,0x9fb4b8);
  }
  if(o===next){const cx=x+o.w/2,y=top-23;g.circle(cx,y,12).fill({color:0x071626,alpha:.9});if(o.type==='slide'){line(g,cx,y-5,cx,y+5,accent,2);line(g,cx-4,y+1,cx,y+5,accent,2);line(g,cx,y+5,cx+4,y+1,accent,2);}else{line(g,cx-4,y,cx,y-5,accent,2);line(g,cx,y-5,cx+4,y,accent,2);}}
 }
}
