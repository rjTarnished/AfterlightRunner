export const TRAIL_STYLES={
 violet:{name:'Violet',glow:0x8e48ff,core:0xb477ff},
 ion:{name:'Ion',glow:0x1fb7d6,core:0x9affee,pattern:'dashes'},
 ember:{name:'Ember',glow:0xef482f,core:0xffbe62,pattern:'sparks'},
 glitch:{name:'Glitch',glow:0xdd387f,core:0xffa4e3,pattern:'steps'},
 frost:{name:'Frost',glow:0x677eff,core:0xe5fbff,pattern:'crystals'},
 acid:{name:'Acid',glow:0x4cb859,core:0xd7ff6b,pattern:'bubbles'},
 prism:{name:'Prism',glow:0xdf5c97,core:0xffee97,pattern:'prism'},
};

export function drawTrailSegment(stroke,style,x,y,toX,toY,alpha,slide,index){
 const {glow,core,pattern}=style;
 stroke(x,y,toX,toY,glow,slide?12:9,alpha*.12);
 if(pattern==='sparks'){
  stroke(x,y,toX,toY,core,2,alpha*.55);
  if(index%3===0)stroke(x,y,x-4,y+4,core,3,alpha*.8);
 }else if(pattern==='steps'){
  stroke(x,y,toX,y,core,3,alpha*.65);
  stroke(toX,y,toX,toY,glow,3,alpha*.7);
 }else if(pattern==='crystals'){
  stroke(x,y,toX,toY,core,2,alpha*.65);
  if(index%4===0){stroke(x-3,y-3,x+3,y+3,core,2,alpha*.82);stroke(x-3,y+3,x+3,y-3,core,2,alpha*.82);}
 }else if(pattern==='bubbles'){
  if(index%3===0){stroke(x,y,x+3,y-4,core,3,alpha*.82);stroke(x-3,y+5,x-1,y+5,core,2,alpha*.55);}
 }else if(pattern==='prism'){
  const colors=[0xff85b6,0xffee97,0x9affeb,0xa8a0ff];
  stroke(x,y,toX,toY,colors[Math.floor(index/3)%colors.length],3,alpha*.76);
 }else if(pattern!=='dashes'||index%4<2)stroke(x,y,toX,toY,core,slide?4:3,alpha*.65);
}
