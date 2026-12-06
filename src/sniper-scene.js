import {sniperRetreat} from './sniper.js';
const anchors=new WeakMap();
const housings=new WeakMap();
function drawHousing(g,x,baseY,scale){
 const y=baseY-92*scale;
 g.rect(x-36*scale,y,72*scale,baseY-y+4*scale).fill(0x263444);
 g.rect(x-39*scale,y-3*scale,78*scale,6*scale).fill(0x657480);
 g.rect(x-30*scale,y+10*scale,60*scale,64*scale).fill(0x1b2939);
 for(let j=0;j<5;j++)g.rect(x-25*scale,y+(18+j*10)*scale,50*scale,3*scale).fill(0x3b4d5a);
 g.rect(x-32*scale,baseY-5*scale,64*scale,7*scale).fill(0x475663);
}
let roofs=[],exchangeRoofs=[],supports=[],exchangeSupports=[];
export function measureRoofSupports(data,width,height){
 const out=[],solid=(x,y)=>data[(y*width+x)*4+3]>220;
 for(let x=48;x<width-48;x+=24)for(let y=55;y<height*.8;y++){
  let count=0,total=0;for(let dx=-36;dx<=36;dx+=6)for(let dy=0;dy<30;dy+=5){total++;if(solid(x+dx,y+dy))count++;}
  if(count/total>.98){out.push({x,y});break;}
 }
 return out;
}
export function measureRoofAnchors(data,width,height){
 const out=[],solid=(x,y)=>data[(y*width+x)*4+3]>220;
 for(let x=36;x<width-36;x+=12){
  let y=0;while(y<height&&!solid(x,y))y++;
  if(y<50||y>height*.8)continue;
  const rim=[];for(let dx=-32;dx<=32;dx+=4){let yy=0;while(yy<height&&!solid(x+dx,yy))yy++;rim.push(yy);}
  if(Math.max(...rim)-Math.min(...rim)>12)continue;
  y=Math.max(...rim); // Seat boots into a slightly uneven pixel roof, never above it.
  let floor=0,sky=0,totalFloor=0,totalSky=0;
  // Both boots need support, and the entire helmet/rifle needs clear air.
  for(let dx=-32;dx<=32;dx+=4){for(let dy=0;dy<8;dy+=2){totalFloor++;if(solid(x+dx,y+dy))floor++;}for(let dy=-82;dy<-12;dy+=4){totalSky++;if(y+dy<0||!solid(x+dx,y+dy))sky++;}}
  if(floor/totalFloor>.9&&sky/totalSky>.94)out.push({x,y});
 }
 return out;
}
export function setSniperRoofAnchors(normal,commercial,normalSupports=[],commercialSupports=[]){roofs=normal;exchangeRoofs=commercial;supports=normalSupports;exchangeSupports=commercialSupports;}
export function drawSniperEncounter(g,run,{w,h,ground,px,cameraHeight,scroll,commercial,sprite,textures,mask}){
 g.clear();if(sprite)sprite.visible=false;g.sniperPlacement=null;const s=run.sniper;if(!s)return;
 const scale=Math.max(h/887,w/1774*.65),tw=1774*scale,offset=scroll*.22,first=Math.floor(offset/tw),top=h-887*scale+cameraHeight*.18;
 const drawHousings=()=>{
  const kept=[];for(const a of housings.get(run)||[]){const flip=Math.abs(a.index%2)===1,x=a.index*tw-offset+(flip?1774-a.point.x:a.point.x)*scale;if(x< -100*scale)continue;kept.push(a);if(x<w+100*scale)drawHousing(g,x,top+a.point.y*scale,scale);}housings.set(run,kept);
 };
 if(s.phase==='idle'){drawHousings();return;}
 let anchor=anchors.get(run);
 if(!anchor||anchor.id!==s.encounters){
  const candidates=[],collect=(points,perch)=>{
   for(let index=first-1;index<=first+2;index++)for(const point of points){
    const mirrored=Math.abs(index%2)===1,x=index*tw-offset+(mirrored?1774-point.x:point.x)*scale;
    if(x>55*scale&&x<w-55*scale)candidates.push({point,index,id:s.encounters,x,perch});
   }
  };
  collect(commercial>.5?exchangeRoofs:roofs,false);
  if(!candidates.length)collect(commercial>.5?exchangeSupports:supports,true);
  anchor=candidates.sort((a,b)=>b.x-a.x)[0];if(!anchor){drawHousings();return;}anchors.set(run,anchor);
  if(anchor.perch){const existing=housings.get(run)||[];if(!existing.some(a=>a.index===anchor.index&&a.point.x===anchor.point.x))housings.set(run,[...existing,anchor]);}
 }
 drawHousings();
 const flip=Math.abs(anchor.index%2)===1,x=anchor.index*tw-offset+(flip?1774-anchor.point.x:anchor.point.x)*scale,baseY=top+anchor.point.y*scale,y=baseY-(anchor.perch?92*scale:0);
 const unit=Math.max(.85,scale*1.3),facing=px<x?-1:1;
 const box=(a,b,c,d,color)=>g.rect(x+(facing>0?a:-a-c)*unit,y+b*unit,c*unit,d*unit).fill(color);
 const target={x:px+7,y:ground-run.y-62};
 anchor.aimDown??=Math.atan2(target.y-(y-58*scale),Math.abs(target.x-x))>.27;
 const aimDown=anchor.aimDown;
 const retreat=sniperRetreat(s);mask?.clear();if(mask)mask.rect(-10000,-10000,20000,10000+y).fill(0xffffff);
 let muzzle;
 if(sprite){
  sprite.visible=!retreat.hidden;if(textures)sprite.texture=aimDown?textures.down:textures.level;const size=64*scale/sprite.texture.height,foot=aimDown?.33:.31;sprite.anchor.set(foot,1);sprite.scale.set(size*facing,size);sprite.position.set(x-facing*retreat.x*scale,y+retreat.y*scale);
  muzzle={x:x+((aimDown?.95:.985)-foot)*sprite.texture.width*size*facing,y:y-(1-(aimDown?.57:.255))*sprite.texture.height*size};
 }else{
  box(-10,-28,18,28,0x23384b);box(5,-26,12,3,0xec5b8c);box(7,-20,38,5,0x26465d);muzzle={x:x+45*unit*facing,y:y-18*unit};
 }
 g.sniperPlacement={x,y,roofAttached:true,supportedHousing:!!anchor.perch,baseY,retreat,visible:sprite?.visible??true,actorY:sprite?.y,roofY:y,asset:sprite?(aimDown?'sniper-connected-down-v2.png':'sniper-connected-v2.png'):null,facing:facing<0?'left':'right'};
 if(s.phase==='aim'||s.phase==='window'){
  g.moveTo(muzzle.x,muzzle.y).lineTo(target.x,target.y).stroke({color:0xe4586e,width:1,alpha:s.phase==='window'?.75:.45});
  g.circle(x+6*unit*facing,y-65*scale,15*scale).stroke({color:0xff7894,width:1.5,alpha:.65});
  if(s.phase==='window'){
   const t=1-s.elapsed/s.duration;g.circle(target.x,target.y,24).stroke({color:0xff627e,width:2,alpha:.7});
   g.moveTo(target.x,target.y-31).arc(target.x,target.y,31,-Math.PI/2,-Math.PI/2+Math.PI*2*t).stroke({color:0xffcb99,width:3,alpha:.9});
  }
 }else if((s.phase==='shot'?run.fallTime:s.elapsed)<.1){
  g.moveTo(muzzle.x,muzzle.y).lineTo(target.x+65,target.y-(s.phase==='dodged'?15:0)).stroke({color:0xffd6ad,width:2,alpha:.9});g.circle(muzzle.x,muzzle.y,5).fill(0xffd6ad);
 }
}
