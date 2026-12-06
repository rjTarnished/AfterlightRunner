import {environmentAt,ENVIRONMENT_DISTANCE} from './environment.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function districtRegions(run,{px,w}){
 if(!run.transitions)return [{id:environmentAt(run.x).id,x:0,w}];
 const left=run.x-px,right=left+w,regions=[];
 for(let x=left;x<right;){
  const next=(Math.floor(x/ENVIRONMENT_DISTANCE)+1)*ENVIRONMENT_DISTANCE;
  const end=Math.min(next,right);
  regions.push({id:environmentAt(next-ENVIRONMENT_DISTANCE).id,x:x-left,w:end-x});
  x=end;
 }
 return regions;
}
export function entryView(run,{px,w}){
 const base=environmentAt(run.x).indoors;
 if(!run.transitions)return {indoorX:0,indoorW:base?w:0,fullyInside:base,outdoorVisible:!base,facade:null};
 const tr=run.districtTransition,b=tr?.boundary||run.nextDistrict,x=px+b-run.x;
 if(!tr&&(x>w+100||x< -40))return {indoorX:0,indoorW:base?w:0,fullyInside:base,outdoorVisible:!base,facade:null};
 const targetInside=environmentAt(b).indoors,broken=!!tr?.broken,edge=clamp(x,0,w);
 if(!targetInside&&!environmentAt(b-260).indoors)return {indoorX:0,indoorW:0,fullyInside:false,outdoorVisible:true,facade:null};
 // The far side is visible through the glazing before contact as well.
 const indoorX=targetInside?edge:0,indoorW=targetInside?w-edge:edge;
 return {indoorX,indoorW,fullyInside:indoorW>=w,outdoorVisible:indoorW<w,facade:{x,boundary:b,sealed:!broken,targetInside},revealed:broken};
}
