import {Container,TilingSprite,Graphics} from 'pixi.js';
import {platformsBetween} from './traversal.js';
export function createCatwalkFacade(texture){
 const layer=new Container(),panels=[];for(let i=0;i<5;i++){const s=new TilingSprite({texture,width:100,height:100});s.tileScale.set(180/texture.height);s.alpha=.9;panels.push(s);layer.addChild(s);}const steel=new Graphics();layer.addChild(steel);
 return {layer,update(run,{px,w,h,ground}){
  steel.clear();const surfaces=[{x:0,y:ground+17,w,worldX:run.x-px},...platformsBetween(run,run.x-px,run.x+w).map(p=>({x:px+p.x-run.x+18,y:ground-p.h+19,w:p.w-19,worldX:p.x+18}))];
  panels.forEach((sprite,i)=>{const p=surfaces[i];sprite.visible=!!p&&p.y<h;if(!sprite.visible)return;sprite.position.set(p.x,p.y);sprite.width=p.w;sprite.height=h-p.y+6;sprite.tilePosition.set(-p.worldX,0);});
  for(const p of surfaces){if(p.y>h)continue;const left=Math.max(-180,p.x),right=Math.min(w+180,p.x+p.w),origin=p.x-((p.worldX%144)+144)%144,first=Math.floor((left-origin)/144)*144+origin;
   for(let x=first;x<right;x+=144){const y=p.y,ax=Math.max(x,p.x),bx=Math.min(x+144,p.x+p.w),span=bx-ax;if(span<=0)continue;steel.rect(ax,y,span,6).fill(0x192b36);steel.moveTo(ax,y+7).lineTo(ax+span/2,y+46).lineTo(bx,y+7).stroke({color:0x40515b,width:4,alpha:.8});steel.moveTo(ax,y+43).lineTo(bx,y+43).stroke({color:0x263b46,width:5});if(span>124)steel.moveTo(ax+92,y+6).bezierCurveTo(ax+100,y+38,ax+120,y+38,ax+124,y+6).stroke({color:0x94694f,width:3,alpha:.8});}
  }
 }};
}
