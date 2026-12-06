import {Container,Graphics,Sprite} from 'pixi.js';
import {runnerPropFrames,PROP_LIGHTING} from './prop-atlas.js';
export function createObstacleScene(atlas,{matchPalette=true}={}){
 const layer=new Container(),shadows=new Graphics(),sprites=new Container();layer.addChild(shadows,sprites);
 const frames=runnerPropFrames(atlas);let placements=[];
 return {layer,update(run,{px,w,ground,indoor=false}){
  shadows.clear();for(const sp of sprites.children)sp.visible=false;placements=[];let used=0;
  for(const o of run.obstacles){
   const x=px+o.x-run.x,base=ground-(o.base||0);if(x>w+130||x+o.w< -50)continue;
   const index={vault:0,jump:1,slide:2}[o.type];if(index===undefined)continue;
   let sp=sprites.children[used++];if(!sp){sp=new Sprite();sprites.addChild(sp);}
   sp.texture=frames[index];sp.visible=true;sp.anchor.set(0,1);sp.position.set(x,base);sp.width=o.w;sp.height=o.h;sp.tint=matchPalette?PROP_LIGHTING[indoor?'indoor':'outdoor']:0xffffff;
   shadows.rect(x-2,base-2,o.w+4,4).fill({color:0x020b15,alpha:.75});
   placements.push({type:o.type,x,base,top:base-o.h,width:sp.width,height:sp.height,worldX:o.x,tint:sp.tint});
  }
 },snapshot:()=>placements};
}
