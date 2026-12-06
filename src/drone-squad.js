import {Container,Sprite} from 'pixi.js';
import {followDrone} from './drone-motion.js';
import {openingExit} from './runner-opening.js';
const lerp=(a,b,t)=>a+(b-a)*t;
export function createDroneSquad(texture,main){
 const layer=new Container();layer.addChild(main);const escorts=[[-33,-28,26],[-57,21,24],[-80,-5,23]].map(([dx,dy,size],i)=>{const sprite=new Sprite(texture);sprite.anchor.set(.5);sprite.tint=i===1?0xb9b8e8:0xb1d1d8;layer.addChild(sprite);return {sprite,dx,dy,size};});
 let view=null,owner=null,state={followers:3,scanning:false,screenX:0,screenY:0,projectiles:[]};
 return {layer,update(run,{clock,px,w=1066,ground,fx,visible,dt=1/60}){
  layer.visible=visible&&!!run.pursuit;if(!layer.visible)return;
  const p=run.pursuit,scan=p.scanTime>0,farX=px-60-(p.gap-100)*.3,exit=run.intro?openingExit(run.intro.elapsed):1;
  const ahead=px+Math.min(180,w-px-60),blend=exit*exit*(3-2*exit);
  const crossing=run.intro?exit>0:view?.x>px+25;
  const target={x:run.intro?lerp(ahead,farX,blend):scan?lerp(farX,px-55,Math.min(1,p.scanTime/.4)):farX,y:ground-(run.intro?0:run.y)-(crossing?230:145)+Math.sin(clock*4)*3};
  if(owner!==run){owner=run;view=null;}view=followDrone(view,target,dt);const {x,y}=view,facing=x>px+25?-1:1;
  const age=run.intro?run.intro.elapsed-run.intro.lastShot:10,recoil=age>=0&&age<.16?8*(1-age/.16):0;
  main.position.set(x-facing*recoil,y);main.scale.set(facing*52/texture.height,52/texture.height);main.rotation=Math.sin(clock*2)*.025-facing*recoil*.012;
  for(const [i,e] of escorts.entries()){e.sprite.position.set(x+facing*e.dx,y+e.dy+Math.sin(clock*2.1+i)*3);e.sprite.scale.set(facing*e.size/texture.height,e.size/texture.height);e.sprite.alpha=run.intro?0.75:0.95;}
  const projectiles=[],impacts=[];
  if(run.intro){
   const muzzle={x:ahead-25,y:ground-145};
   if(age>=0&&age<.10){const a=1-age/.10;fx.poly([muzzle.x+4,muzzle.y-4,muzzle.x-18*a,muzzle.y-10*a,muzzle.x-10*a,muzzle.y,muzzle.x-22*a,muzzle.y+8*a,muzzle.x+4,muzzle.y+4]).fill({color:0xffb363,alpha:a});fx.rect(muzzle.x-9,muzzle.y-3,8,6).fill({color:0xfff6cb,alpha:a});}
   for(const [index,beat] of [.35,1.05,1.7].entries()){
    const elapsed=run.intro.elapsed-beat;if(elapsed<0||elapsed>(index===1?.62:.44))continue;
    const end={x:px-(index===1?28:110),y:ground-(index===1?2:index===2?65:75)},t=Math.min(1,elapsed/.28);
    const bx=lerp(muzzle.x,end.x,t),by=lerp(muzzle.y,end.y,t);
    if(elapsed<.28){const tail=Math.max(0,t-.12);fx.moveTo(lerp(muzzle.x,end.x,tail),lerp(muzzle.y,end.y,tail)).lineTo(bx,by).stroke({color:0xff8cbd,width:5,alpha:.45});fx.moveTo(lerp(muzzle.x,end.x,tail),lerp(muzzle.y,end.y,tail)).lineTo(bx,by).stroke({color:0xffefbe,width:2});fx.rect(Math.round(bx)-2,Math.round(by)-2,4,4).fill(0xffffff);projectiles.push({x:bx,y:by,shot:index+1});}
    else{const t=elapsed-.28,a=1-t/(index===1?.34:.16);
     if(index===1){impacts.push({kind:'metal',x:end.x,y:ground-2,sparks:12});const floor=ground-2;fx.rect(end.x-8,floor,16,2).fill({color:0xffbb65,alpha:a});fx.circle(end.x,floor-1,5*a).fill({color:0xfff3b0,alpha:a});for(let i=0;i<12;i++){const direction=(i%2?-1:1),speed=45+i*10,sx=end.x+direction*speed*t,sy=floor-(55+i%4*24)*t+180*t*t;fx.moveTo(sx-direction*4,sy+2).lineTo(sx,sy).stroke({color:i%3?0xffc16d:0xffffff,width:2,alpha:a});}}
     else for(let i=0;i<6;i++){const angle=i*Math.PI/3,dist=(1-a)*24;fx.rect(end.x+Math.cos(angle)*dist,end.y+Math.sin(angle)*dist,3,2).fill({color:i%2?0xffd58d:0xff8e9c,alpha:a});}
    }
   }
  }else if(scan){const actorY=ground-run.y,sy=actorY-112+(1-p.scanTime/1.6)*108;fx.moveTo(x+24,y).lineTo(px,sy).stroke({color:0xe875bb,width:1,alpha:.3});}
  else if(p.warning)fx.poly([x+24,y,px-5,ground-run.y-95,px-5,ground-run.y-35]).fill({color:0xff5a53,alpha:.05});
  state={followers:3,scanning:scan,screenX:x,screenY:y,gap:p.gap,facing:facing<0?'left':'right',projectiles,impacts,recoil};
 },snapshot:()=>({...state})};
}
