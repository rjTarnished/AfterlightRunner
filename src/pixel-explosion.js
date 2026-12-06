const dronePalette=[0x302741,0x883857,0xcc593d,0xffb95a,0xc9fff0];
const grenadePalette=[0x772b25,0xa33923,0xda531d,0xffa323,0xfff3a5];
const lobes=[[-.57,.01,.49],[.51,.05,.55],[-.26,-.49,.57],[.35,-.45,.44],[.04,.47,.55],[0,0,.79]];

export function drawPixelExplosion(g,x,y,age,drone){
 const t=age/(drone ? .46 : .40);
 if(t>=1)return;
 const palette=drone?dronePalette:grenadePalette;
 const size=(drone?37:46)*(.4+.76*Math.min(1,t*3));
 const cell=4,rx=size*(drone?1:1.17),ry=size*(drone?1:.88);
 const lift=drone?0:size*.69;
 const alpha=Math.min(1,(1-t)*2.5),rise=t*11;
 const cols=Math.ceil(rx*1.2/cell),rows=Math.ceil(ry*1.2/cell);
 for(let i=-cols;i<=cols;i++){
  for(let j=-rows;j<=rows;j++){
   const dx=i*cell,dy=j*cell;
   if(!drone&&dy>lift+rise)continue;
   const grain=((i*i*17+j*j*7+i*j*13)%11+11)%11;
   let density=0;
   for(const [cx,cy,r] of lobes)density=Math.max(density,1-Math.hypot(dx/rx-cx,dy/ry-cy)/r);
   if(density<.04+grain*.009+t*.14)continue;
   const heat=Math.min(4,Math.max(0,Math.floor(density*5.6+grain*.08-t*2.5)));
   g.rect(Math.round(x)+dx,Math.round(y-lift-rise)+dy,cell,cell).fill({color:palette[heat],alpha});
  }
 }
 for(let i=0;i<(drone?12:9);i++){
  const angle=drone?i*Math.PI/6:i*Math.PI/8,speed=70+(i*47)%115;
  const sx=x+Math.cos(angle)*(8+age*speed);
  const sy=y+(drone?Math.sin(angle):-Math.sin(angle))*(10+age*speed)+age*age*(drone?130:48);
  if(!drone&&sy>y+2)continue;
  g.rect(Math.round(sx),Math.round(sy),drone&&i%3===0?7:3,3).fill({color:palette[i%3===0?4:3],alpha});
 }
}
