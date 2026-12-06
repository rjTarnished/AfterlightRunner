// One camera transform owns the rear floor and every fixture's base.
export function indoorFloor(ground,cameraHeight){return ground-cameraHeight+54+cameraHeight*.22;}
export function indoorBays(scroll,w){
 const span=390,offset=scroll*.22,first=Math.floor(offset/span),out=[];
 const kinds=['coolant','door','vents','cabinet','service','door','column','storage','vents','coolant','storage'];
 for(let n=first-1;n<=first+Math.ceil(w/span)+1;n++){
  const index=((n%kinds.length)+kinds.length)%kinds.length;
  out.push({id:n,x:n*span-offset,kind:kinds[index],variant:((n*7%5)+5)%5});
 }
 return out;
}
