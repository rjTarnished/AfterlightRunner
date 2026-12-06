import {Container,Graphics,Text} from 'pixi.js';
const wrap=(x,span)=>((x%span)+span)%span;
function box(g,x,y,w,h,color,alpha=1){g.rect(x,y,w,h).fill({color,alpha});}
function stroke(g,x,y,xx,yy,color,width=1,alpha=1){g.moveTo(x,y).lineTo(xx,yy).stroke({color,width,alpha});}
// Static geometry is built once. The frame loop changes only transforms/alpha.
export function createLivingCity(){
 const layer=new Container(),cars=[],drones=[],ads=[],lights=[];
 for(let i=0;i<8;i++){
  const c=new Container(),g=new Graphics(),glow=new Graphics(),direction=i%2?1:-1;
  const accent=[0x79e5de,0xec8ac2,0xffc183][i%3];
  box(glow,-25,5,40,5,accent,.045);box(glow,-18,4,31,2,accent,.1);
  box(g,-24,-4,46,7,0x101c30);box(g,-16,-10,27,6,0x1b3044);box(g,-11,-9,17,4,accent,.7);box(g,-29,1,7,2,accent,.75);box(g,21,-2,4,2,0xffdcb6,.9);box(g,-18,4,9,2,accent,.65);box(g,12,4,8,2,accent,.65);
  c.addChild(glow,g);layer.addChild(c);cars.push({node:c,glow,direction,depth:.12+i%3*.065,speed:22+i%4*12,seed:i*211});
 }
 for(let i=0;i<3;i++){
  const node=new Container(),body=new Graphics(),rotors=new Graphics(),lamp=new Graphics();
  box(body,-6,-3,12,7,0x142b40);box(body,-2,-1,4,3,0x9fe0e1,.8);stroke(body,-13,-2,13,-2,0x56768b,2);
  stroke(rotors,-20,-5,-9,-5,0x91b2c2,1);stroke(rotors,9,-5,20,-5,0x91b2c2,1);
  box(lamp,-1,4,2,2,0xffb68c,.9);lamp.moveTo(0,7).lineTo(-15,40).lineTo(15,40).closePath().fill({color:0x8fe8df,alpha:.045});
  node.addChild(body,rotors,lamp);layer.addChild(node);drones.push({node,rotors,lamp,seed:i*391});
 }
 const labels=[['KITE','NIGHT DELIVERY'],['SYNTH','AFTER HOURS'],['SKYLINE','TRANSIT / 24']];
 for(let i=0;i<3;i++){
  const node=new Container(),panel=new Graphics(),scan=new Graphics(),emblem=new Graphics(),color=[0x78e3de,0xe69dc8,0xa0c9f0][i];
  box(panel,-68,-37,136,74,0x08192e,.75);panel.rect(-68,-37,136,74).stroke({color,width:1,alpha:.65});
  stroke(panel,-74,-29,-74,22,color,1,.5);stroke(panel,74,-20,74,28,color,1,.4);
  for(let row=0;row<16;row++)stroke(panel,-65,-33+row*4,65,-33+row*4,color,1,.055);
  box(scan,-65,0,130,1,color,.3);
  emblem.poly([-10,-7,10,-7,0,9]).stroke({color,width:1,alpha:.9});emblem.position.set(-44,-10);
  const title=new Text({text:labels[i][0],style:{fontFamily:'monospace',fontSize:16,fontWeight:'bold',fill:color,letterSpacing:2}});title.position.set(-24,-20);
  const sub=new Text({text:labels[i][1],style:{fontFamily:'monospace',fontSize:6,fill:color,letterSpacing:1}});sub.position.set(-24,6);
  node.addChild(panel,scan,emblem,title,sub);layer.addChild(node);ads.push({node,scan,emblem,color,seed:i*563});
 }
 for(let i=0;i<16;i++){
  const node=new Graphics(),color=i%3===0?0xe28ab9:0x6ce1d5;
  box(node,-2,-12,4,24,color,.08);box(node,-.5,-10,1,20,color,.75);layer.addChild(node);lights.push({node,seed:i*173});
 }
 let elapsed=0,lastPositions=[];
 return {layer,update(dt,{w,ground,scroll,pixel,active}){
  if(active)elapsed+=dt;
  const snap=value=>pixel?Math.round(value):value;
  for(const [i,c] of cars.entries()){
   const span=w+240,x=wrap(c.seed+elapsed*c.speed*c.direction-scroll*c.depth,span)-120,y=Math.min(ground-180,ground*(.24+(i%4)*.115))+Math.sin(elapsed*.7+i)*3;
   c.node.position.set(snap(x),snap(y));const scale=.8+(i%3)*.2;c.node.scale.set(scale*c.direction,scale);c.node.alpha=.48+i%3*.08;c.glow.alpha=.7+Math.sin(elapsed*3+i)*.2;
  }
  for(const [i,d] of drones.entries()){
   d.node.position.set(snap(wrap(d.seed+elapsed*(i%2?-24:19)-scroll*.29,w+180)-90),snap(Math.min(ground-155,ground*(.38+i*.12))+Math.sin(elapsed*1.2+i*3)*9));d.node.alpha=.65;d.rotors.scale.x=.65+Math.abs(Math.sin(elapsed*32+i))*.45;d.lamp.alpha=.65+Math.sin(elapsed*1.7+i)*.2;
  }
  for(const [i,a] of ads.entries()){
   a.node.position.set(snap(wrap(w*[.72,.35,.88][i]-scroll*.07+w*2,w+200)-60),snap(ground*[.4,.58,.67][i]+Math.sin(elapsed*.5+i)*3));a.node.scale.set(.85+i*.1);a.node.alpha=.62+Math.sin(elapsed*.55+i)*.055;a.scan.y=Math.sin(elapsed*.6+i)*31;a.emblem.rotation=Math.sin(elapsed*.5+i)*.12;
  }
  for(const [i,l] of lights.entries()){
   l.node.position.set(snap(wrap(l.seed-scroll*.22,w+220)-110),snap(ground*(.24+(i%5)*.12)));l.node.alpha=.25+(Math.sin(elapsed*.7+i*2)+1)*.22;
  }
  lastPositions=cars.map(c=>[c.node.x,c.node.y]);
 },snapshot:()=>({time:elapsed,cars:cars.length,drones:drones.length,holograms:ads.length,lights:lights.length,carPositions:lastPositions,hologramPositions:ads.map(a=>[a.node.x,a.node.y,a.node.alpha])})};
}
