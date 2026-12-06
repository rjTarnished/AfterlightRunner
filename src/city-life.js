import {Container,Sprite,Graphics} from 'pixi.js';
import {createWeather} from './weather.js';
import {BALCONIES,balconyPosition} from './balcony-layout.js';
export function createCityLife(textures,{weatherMode=null,seed=171,places=BALCONIES}={}){
 const layer=new Container(),residents=new Container(),details=new Graphics(),rain=new Graphics();layer.addChild(residents,details,rain);
 // Source-space balcony floor positions in the existing 1774x887 panorama.

 const citizens=[];for(let tile=0;tile<4;tile++)for(const [placeIndex,place] of places.entries()){const sprite=new Sprite(textures[place.frame]);sprite.anchor.set(.5,1);sprite.alpha=.88;residents.addChild(sprite);citizens.push({sprite,tile,place,placeIndex});}
 const weather=createWeather(seed,weatherMode);let time=0,visible=0,groundedResidents=[];
 const rect=(x,y,w,h,c,a=1)=>details.rect(x,y,w,h).fill({color:c,alpha:a});
 return {layer,update(dt,{active,w,h,baseGround,cameraHeight,scroll,sourceWidth,sourceHeight,runnerX,populationAlpha=1}){
  residents.alpha=populationAlpha;details.alpha=populationAlpha;
  if(active)time+=dt;weather.update(dt,active);details.clear();rain.clear();visible=0;groundedResidents=[];
  const scale=Math.max(baseGround/sourceHeight,w/sourceWidth*.65),tileW=sourceWidth*scale,offset=scroll*.22,first=Math.floor(offset/tileW),top=baseGround-sourceHeight*scale+cameraHeight*.18;
  for(const {sprite,tile,place,placeIndex} of citizens){
   const index=first+tile-1,{x,y,mirrored}=balconyPosition(place,{index,tileW,offset,scale,top,sourceWidth});
   const size=74*scale/sprite.texture.height,look=place.kind==='watch'?(runnerX<x?-1:1)*(place.frame===5?-1:1):mirrored?-1:1;
   sprite.position.set(Math.round(x),Math.round(y)+2*size);sprite.scale.set(size*look,size);const occupied=((index*5+3)%places.length+places.length)%places.length===placeIndex;sprite.visible=occupied&&x> -70&&x<w+70;if(!sprite.visible)continue;visible++;
   const floorY=Math.round(y),soleY=sprite.y-2*size;groundedResidents.push({x:sprite.x,soleY,floorY,kind:place.kind,tile:index});
   const deckWidth=(place.right-place.left)*scale;
   rect(x-deckWidth/2,floorY,deckWidth,5*scale,0x1d3544);rect(x-deckWidth/2,floorY,deckWidth,scale,0x79918e);
   for(const side of [-1,1]){rect(x+side*(deckWidth/2-5*scale),floorY,2*scale,12*scale,0x112b39);}
   // Foreground rails re-occlude lower torsos so residents sit inside balconies.
   rect(x-deckWidth/2,y-37*scale,deckWidth,3*scale,0x102b35);rect(x-deckWidth/2,y-38*scale,deckWidth,scale,0x537e81);
   for(const side of [-.45,0,.45])rect(x+side*deckWidth,y-36*scale,1.4*scale,37*scale,0x112d37);
   if(place.kind==='smoke'){
    const phase=(time*.27+place.x*.01)%1,sx=x+12*scale,sy=y-57*scale;
    for(let k=0;k<3;k++){const t=(phase+k*.29)%1;details.circle(sx+Math.sin(t*5+time*.2)*4*scale,sy-t*25*scale,(1+t*3)*scale).fill({color:0xc8d8d6,alpha:(1-t)*.18});}rect(sx,sy,2*scale,scale,0xffa168,.8);
   }else if(place.kind==='water'){
    const phase=(time*.8+place.x)%1,flip=look;
    for(let k=0;k<4;k++){const f=(phase+k*.24)%1;rect(x+flip*(18+f*5)*scale,y-(26-f*17)*scale,scale,2*scale,0x95e1e0,.65);}
    rect(x+flip*29*scale-4*scale,y-9*scale,8*scale,9*scale,0x995f55);rect(x+flip*29*scale-6*scale,y-15*scale,12*scale,5*scale,0x418967);
   }
  }
  const weatherState=weather.snapshot(),amount=weatherState.intensity;
  if(amount>.01){
   const count=Math.round(130*amount);
   for(let i=0;i<count;i++){const depth=i%3,x=((i*97.31-time*(23+depth*13))%(w+40)+w+40)%(w+40)-20,y=((i*61.73+time*(200+depth*60))%(baseGround+80)+baseGround+80)%(baseGround+80)-40;rain.moveTo(x,y).lineTo(x-4-depth,y+12+depth*5).stroke({color:depth?0x9ab9d4:0x63899b,width:depth===2?1.3:1,alpha:(.08+depth*.035)*amount});}
  }
 },snapshot:()=>({time,residents:citizens.length,visible,activities:['smoke','water','watch'],groundedResidents,weather:weather.snapshot()})};
}
