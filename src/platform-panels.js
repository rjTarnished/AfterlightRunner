import {walkwaySurfaces} from './walkway-layout.js';
export function platformPanels(run,left,right){
 const out=[];
 for(const p of walkwaySurfaces(run,left,right))for(let index=Math.floor(p.x/420);index*420<p.x+p.w;index++){
  const x=Math.max(p.x,index*420),end=Math.min(p.x+p.w,(index+1)*420);
  if(end>x)out.push({...p,x,w:end-x,variant:((index%3)+3)%3,index,face:p.face&&x===p.x});
 }
 return out;
}
