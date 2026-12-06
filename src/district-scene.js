export function drawDistrictBuilding(g,run,{w,h,ground,view}){
 g.clear();const wall=view?.facade;if(!wall||wall.x< -300||wall.x>w+100)return;
 const x=wall.x,box=(a,b,c,d,color,alpha=1)=>{if(c>0&&d>0)g.rect(a,b,c,d).fill({color,alpha});};
 // Full-height glass curtain wall; the far-side scene remains visible through it.
 if(wall.sealed){
  box(x,0,w-x+60,h,0x79b1c7,.17);
  for(let a=x+20;a<w+60;a+=145){box(a,0,8,h,0x3e4a56);box(a+3,0,2,h,0x62707a);for(let y=45;y<h;y+=110){box(a+15,y,118,2,0x15202e);box(a+24,y+12,3,3,0x728087);box(a+116,y+12,3,3,0x728087);}}
  for(let a=x+35;a<w+60;a+=145)g.poly([a,0,a+22,0,a+95,h,a+76,h]).fill({color:0xbbe8ec,alpha:.1});
 }
 box(x-11,0,15,h,0x52626e);box(x-8,0,3,h,0x93b0b6);
 if(wall.sealed){
  box(x-3,ground-280,11,225,0x94ccda,.9);box(x+8,ground-280,10,225,0x314d5d);
  for(let i=0;i<4;i++)g.moveTo(x-3,ground-255+i*46).lineTo(x+10,ground-270+i*46).stroke({color:0xd5f6f5,width:2,alpha:.8});
 }else{
  box(x-3,ground-280,7,45,0x94ccda,.7);box(x-3,ground-90,7,35,0x94ccda,.7);
  g.poly([x-3,ground-236,x+10,ground-222,x+4,ground-254]).fill({color:0xb6e7ee,alpha:.8});
  const age=Math.max(0,(run.x-(wall.boundary-34))/Math.max(1,run.speed));
  if(age<1.1)for(let i=0;i<24;i++){const vx=45+i*43%180,vy=-150+i*67%300,ax=x+vx*age,ay=Math.min(ground-12,ground-175+(i%7-3)*18+vy*age+260*age*age),s=3+i%5;g.poly([ax,ay,ax+s,ay+s*1.7,ax-s,ay+s]).fill({color:i%2?0xc0edf5:0x6ba8c0,alpha:Math.max(0,.8-age*.65)});}
 }
}
