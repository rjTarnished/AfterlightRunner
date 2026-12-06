export const STEP_STYLES={
 noSteps:{name:'Off'},
 neonSteps:{name:'Neon',highlight:0xaaf7ff,light:0x39e5fd},
 dustSteps:{name:'Dust',highlight:0xffd8af,color:0xdbaf86},
 sparkSteps:{name:'Sparks',highlight:0xfff2bf,light:0xffa137,color:0xffe48c},
};

const DURATION=.38;

export function drawSoleLight(fill,color,x,y,intensity){
 const left=Math.round(x-11),top=Math.round(y-5);
 fill(left-4,top,30,7,color,.25*intensity);
 fill(left,top+2,22,4,color,.82*intensity);
 fill(left+3,top+3,16,2,0xfff8eb,intensity);
}

// fill receives pixel rectangles in screen coordinates.
export function drawStepBurst(fill,style,x,y,age,seed=0){
 if(age>=DURATION||!style.highlight)return;
 const fade=1-age/DURATION;
 const contact=Math.max(0,1-age/.17);
 if(contact)drawSoleLight(fill,style.highlight,x,y,contact);
 if(style.light){
  const width=Math.round(13+age*38),flash=fade*fade;
  fill(Math.round(x-width/2),Math.round(y-4),width,4,style.light,.27*flash);
  fill(Math.round(x-width*.33),Math.round(y-3),Math.round(width*.66),2,style.light,.8*flash);
 }
 if(!style.color)return;
 for(let i=0;i<6;i++){
  const index=i+seed*5,dx=(index*53%69-50)*age+(i%3-1)*4;
  const speed=style.light?58:33;
  const dy=Math.max(0,age*(speed+index*13%45)-155*age*age);
  const size=style.light?i%3===0?3:2:3+(i%3);
  fill(Math.round(x+dx),Math.round(y-3-dy),size,style.light?2:size,style.color,(style.light?.9:.57)*fade);
 }
}

export function createStepEffects(){
 const pulses=[];
 let sequence=0;
 return {
  reset(){pulses.length=0;sequence=0;},
  plant(style,{x,y}){
   if(!style.light&&!style.color)return;
   pulses.push({style,x,y,age:0,seed:sequence++});
  },
  draw(g,dt,{px,scroll,ground}){
   const fill=(x,y,w,h,color,alpha)=>g.rect(x,y,w,h).fill({color,alpha});
   for(const pulse of pulses){
    drawStepBurst(fill,pulse.style,px+pulse.x-scroll,ground-pulse.y,pulse.age,pulse.seed);
    pulse.age+=dt;
   }
   while(pulses[0]?.age>=DURATION)pulses.shift();
  },
  snapshot:()=>({planted:sequence,active:pulses.length}),
 };
}
