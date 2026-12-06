// Render-only spark particles, emitted exclusively at grounded shoe contacts.
export function createGrindSparks(){
 let particles=[],contacts=[],budget=0,emitting=false;
 return {reset(){particles=[];contacts=[];budget=0;emitting=false;},update(dt,{active,skating,feet=[],floorAt}){
  if(!active)return;
  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy-=380*dt;p.life-=dt;}particles=particles.filter(p=>p.life>0);
  contacts=skating?feet.filter(p=>Math.abs(p.y-floorAt(p.x))<4).map(p=>({x:p.x,y:floorAt(p.x)})):[];
  emitting=contacts.length>0;if(!emitting){budget=0;return;}budget+=dt*90;
  while(budget>=1){budget--;const shoe=contacts[Math.floor(Math.random()*contacts.length)];particles.push({x:shoe.x,y:shoe.y+1,vx:-140-Math.random()*180,vy:30+Math.random()*60,life:.18+Math.random()*.14});}
  if(particles.length>80)particles=particles.slice(-80);
 },draw(g,{px,scroll,ground}){if(emitting)for(const shoe of contacts){const x=Math.round(px+shoe.x-scroll),y=Math.round(ground-shoe.y);g.rect(x-7,y-1,12,2).fill(0xffb568);g.rect(x-2,y-2,4,2).fill(0xfff1ba);}for(const p of particles){const x=Math.round(px+p.x-scroll),y=Math.round(ground-p.y);g.rect(x,y,2+Math.round(p.life*8),1).fill({color:p.life>.18?0xffedb0:0xffa258,alpha:Math.min(1,p.life*5)});}},snapshot:()=>({emitting,contacts:contacts.map(p=>({...p})),count:particles.length})};
}
