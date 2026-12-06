import {Graphics} from 'pixi.js';
export function createPickupScene(){
 const layer=new Graphics();let visible=[];
 return {layer,update(run,{px,w,ground,time}){
  layer.clear();visible=[];
  for(const p of run.pickups?.items||[]){
   const x=Math.round(px+p.x-run.x),y=Math.round(ground-p.y+Math.sin(time*4+p.id)*2);if(x< -30||x>w+30)continue;
   if(p.type==='coin'){
    const shine=Math.round(Math.sin(time*4+p.id*.3)*2);
    layer.circle(x,y,9).fill(0x34233f);
    layer.circle(x,y,8).fill(0xf6cc79);
    layer.circle(x,y+1,6).fill(0xc58a4e);
    layer.circle(x,y,5).fill(0xe7ac61);
    layer.rect(x+shine-1,y-5,3,1).fill(0xffecb0);
    layer.rect(x-1,y-3,2,6).fill(0xffd48a);
   }else{
    layer.poly([x-7,y-14,x+7,y-14,x+13,y-7,x+13,y+7,x+7,y+14,x-7,y+14,x-13,y+7,x-13,y-7]).fill(0x18283f).stroke({color:0x73ede3,width:2});
    layer.poly([x+2,y-10,x-6,y+1,x,y+1,x-2,y+10,x+7,y-2,x+1,y-2]).fill(0xb7fff3);
    layer.rect(x-8,y+18,16,2).fill({color:0x6bbdcc,alpha:.45});
   }
   visible.push({id:p.id,type:p.type,x,y});
  }
 },snapshot:()=>visible};
}
