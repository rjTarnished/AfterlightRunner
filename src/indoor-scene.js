import {Container,Graphics,Sprite,Texture,Rectangle} from 'pixi.js';
import {indoorFloor,indoorBays} from './indoor-layout.js';
import {propFrames,runnerPropFrames,PROP_LIGHTING} from './prop-atlas.js';
export function createIndoorDistrict(textures,{matchPalette=true}={}){
 const layer=new Container(),base=new Graphics(),back=new Container(),floor=new Graphics(),mid=new Container(),details=new Graphics();layer.addChild(base,back,floor,mid,details);
 const props=textures?.[2]?propFrames(textures[2]):[];
 const extras=textures?.[3]?runnerPropFrames(textures[3]).slice(3):[];
 const crops=textures?[[550,265,480,511],[1160,250,530,526],[90,130,210,646]].map(([x,y,w,h])=>new Texture({source:textures[1].source,frame:new Rectangle(x,y,w,h)})):[];
 if(textures){for(const t of textures)t.source.scaleMode='nearest';for(let k=0;k<5;k++)back.addChild(new Sprite(textures[0]));for(let k=0;k<12;k++)mid.addChild(new Sprite(crops[0]));}
 let state={style:'industrial-lab',assets:!!textures,matchedProps:props.length===4,referenceProps:extras.length===3,depths:[.13,.22]};
 return {layer,update({w,h,ground,scroll,amount,cameraHeight=0}){
  layer.alpha=amount;layer.visible=amount>.001;if(!layer.visible)return;
  base.clear();floor.clear();details.clear();base.rect(0,0,w,h).fill(0x111a23);
  const floorY=indoorFloor(ground,cameraHeight),bays=indoorBays(scroll,w);
  const ceiling=Math.max(0,floorY-815*Math.min(h,820)/887);
  if(ceiling>60){
   base.rect(0,ceiling-45,w,32).fill(0x23313b);base.rect(0,ceiling-41,w,3).fill(0x45515a);
   for(const bay of bays){const x=bay.x;for(let j=0;j<3;j++)base.rect(x+30,ceiling-125+j*19,290,10).fill(j===1?0x3a4248:0x27353f);base.rect(x+70,ceiling-132,9,76).fill(0x49505a);base.rect(x+280,ceiling-132,9,76).fill(0x49505a);}
  }
  if(textures){
   const texture=textures[0],scale=Math.max(Math.min(h,820)/texture.height,w/texture.width*.68),tw=texture.width*scale,offset=scroll*.13,first=Math.floor(offset/tw);
   for(let k=0;k<back.children.length;k++){const sp=back.children[k];sp.scale.set(scale);sp.position.set((first+k-1)*tw-offset,floorY-815*scale);}
  }
  // Continuous maintenance deck supports the machinery, independently of foreground roofs.
  floor.rect(0,floorY,w,Math.max(1,h-floorY)).fill(0x101e29);floor.rect(0,floorY-1,w,5).fill(0x51616a);floor.rect(0,floorY+4,w,13).fill(0x293b47);
  for(const sp of mid.children)sp.visible=false;
  const fixtures=[];let used=0;
  const box=(x,y,a,b,color)=>{if(a>0&&b>0)details.rect(Math.round(x),Math.round(y),a,b).fill(color);};
  for(const bay of bays){
   const x=bay.x,v=bay.variant;
   box(x,0,10,floorY,0x25333e);box(x+3,0,2,floorY,0x46515a);box(x+12,45,365,7,0x2c3c46);
   box(x+110,52,75+v*8,5,0x99a69a);box(x+130,57,2,28,0x1b2933);
   const asset={coolant:0,cabinet:1,column:2}[bay.kind];
   const prop={door:0,storage:1,vents:2,service:3}[bay.kind];
   if(props.length&&prop!==undefined){
    const sp=mid.children[used++];sp.texture=extras.length&&bay.kind==='service'?extras[v%3]:props[prop];sp.visible=true;sp.anchor.set(.5,1);
    const height={door:225,storage:104,vents:172,service:153}[bay.kind];
    sp.scale.set(height/sp.texture.height);sp.position.set(x+190,floorY);sp.tint=extras.includes(sp.texture)&&matchPalette?PROP_LIGHTING.indoor:0xaebbc2;
    fixtures.push({id:bay.id,kind:bay.kind,soleY:sp.y,floorY,x:sp.x,textured:true,width:sp.width,height:sp.height});
   }else if(textures&&asset!==undefined){
    const sp=mid.children[used++];sp.texture=extras.length&&bay.kind==='cabinet'&&v%2?extras[1]:crops[asset];sp.visible=true;sp.anchor.set(.5,1);sp.scale.set(.43);sp.position.set(x+190,floorY);sp.tint=extras.includes(sp.texture)&&matchPalette?PROP_LIGHTING.indoor:0xaebbc2;
    fixtures.push({id:bay.id,kind:bay.kind,soleY:sp.y,floorY,x:sp.x});
   }else if(bay.kind==='door'){
    const dy=floorY-211;box(x+100,dy,180,211,0x34434d);box(x+108,dy+8,164,203,0x152530);box(x+115,dy+15,70,188,0x293b48);box(x+190,dy+15,74,188,0x30414b);
    box(x+185,dy+13,4,195,0x0e1b23);box(x+130,dy+35,32,5,0x477a85);box(x+206,dy+35,32,5,0x477a85);box(x+282,dy+72,17,40,0x354c55);box(x+286,dy+78,8,10,0x66a7a8);box(x+108,floorY-6,164,6,0x657278);
   }else if(bay.kind==='storage'){
    for(let j=0;j<2+v%2;j++){const by=floorY-44*(j+1);box(x+100+j%2*14,by,135,44,0x35434b);box(x+107+j%2*14,by+6,120,2,0x5b6263);box(x+120+j%2*14,by+14,28,15,0x24333c);box(x+214+j%2*14,by+10,5,20,0x9c8053);}
   }else if(bay.kind==='vents'){
    box(x+93,floorY-183,194,168,0x23333d);for(let j=0;j<8;j++)box(x+108,floorY-170+j*18,163,8,0x42505a);
    box(x+114,floorY-15,13,15,0x46525a);box(x+252,floorY-15,13,15,0x46525a);
   }else{
    box(x+120,floorY-155,145,145,0x2c3c46);box(x+132,floorY-143,121,83,0x152630);for(let j=0;j<4;j++)box(x+143,floorY-129+j*15,72+j*7,3,0x4c7d83);
    box(x+115,floorY-60,155,12,0x4c5c63);box(x+131,floorY-48,12,48,0x344851);box(x+246,floorY-48,12,48,0x344851);
   }
   if(asset===undefined&&!(props.length&&prop!==undefined))fixtures.push({id:bay.id,kind:bay.kind,soleY:floorY,floorY,x:x+190});
   box(x+8,floorY+17,8,Math.max(0,h-floorY-17),0x314652);
  }
  state={...state,visible:true,amount,floorY,fixtures,bayKinds:bays.map(b=>b.kind),mirrored:false};
 },snapshot:()=>state};
}
