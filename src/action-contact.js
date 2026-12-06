import {referenceClimbContact} from './reference-climb.js';
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
// Landmarks are normalized within trimmed temporary textures, never artwork edits.
const grips={
 hang:[[.94,.05],[.92,.035],[.85,.025],[.84,.025],[.95,.3],[.97,.59]],
 climb:[[.84,.035],[.88,.035],[.78,.51],[.80,.58],[.69,.81],null],
 slowClimb:[[.91,.045],[.92,.04],[.92,.12],[.84,.50],[.80,.95],null],
 stepUp:[[.92,.46],[.82,.54],[.60,.57],[.75,.60],[.85,.99],null],
 handVault:[null,[.74,.98],[.19,.98],null,null,null],
 boxRoll:[[.94,.65],[.74,.98],[.5,.98],[.5,.98],null,null],
};
export function actionContact(run,key,frame,options={}){
 if(options.referenceContacts&&run.traversal)return referenceClimbContact(run.traversal,key,options.referenceContacts[frame],options.feet);
 let point=grips[key]?.[frame];if(!point)return null;
 const tr=run.traversal;
 if(tr&&['slowClimb','stepUp'].includes(key)){
  const foot=key==='stepUp'?frame>=2:frame>=4;if(foot&&options.feet?.length){const p=options.feet.reduce((a,b)=>a.x>b.x?a:b);point=[p.x,p.y];}
  const release=key==='stepUp'?.76:.82,weight=key==='stepUp'?(1-smooth((tr.t-release)/(1-release)))*smooth(tr.t/.12):1-smooth((tr.t-release)/(1-release));
  let y=tr.face.h;if(key==='slowClimb'&&tr.t<.28)y=tr.startY+115+(tr.face.h-tr.startY-115)*smooth(tr.t/.28);
  return {point,x:tr.face.x+(foot?24:3),y,weight,kind:foot?'foot':'ledge'};
 }
 if(tr&&['hang','climb'].includes(key)){
  const weight=key==='hang'?1:1-smooth((tr.t-(key==='slowClimb'?.85:.65))/(key==='slowClimb'?.15:.3));
  let y=tr.face.h;
  if(key==='slowClimb'&&tr.t<.32)y=tr.startY+110+(tr.face.h-tr.startY-110)*smooth(tr.t/.32);
  return {point,x:tr.face.x+3,y,weight,kind:'ledge'};
 }
 if(key==='handVault'&&run.vault){const box=run.vault.target;return {point,x:box.x+14,y:(box.base||0)+box.h,weight:1,kind:'palm'};}
 if(key==='boxRoll'&&run.roll){
  const r=run.roll,box=r.target,weight=frame<2?smooth(r.t/.09):1;
  const x=frame<2?box.x+10:box.x+14+(box.w-26)*clamp((r.t-.32)/.34);
  return {point,x,y:(box.base||0)+box.h,weight,kind:frame<2?'palm':'body'};
 }
 return null;
}
export function alignContact(origin,anchor,width,height,scaleX,scaleY,contact,view){
 if(!contact||contact.weight<=0)return {...origin,contact:null};
 const targetX=view.px+contact.x-view.scroll,targetY=view.ground-contact.y;
 const pinnedX=targetX-(contact.point[0]-anchor.x)*width*scaleX;
 const pinnedY=targetY-(contact.point[1]-anchor.y)*height*scaleY;
 const weight=contact.weight;
 return {x:origin.x+(pinnedX-origin.x)*weight,y:origin.y+(pinnedY-origin.y)*weight,contact:{kind:contact.kind,weight,targetX,targetY,actualX:origin.x+(pinnedX-origin.x)*weight+(contact.point[0]-anchor.x)*width*scaleX,actualY:origin.y+(pinnedY-origin.y)*weight+(contact.point[1]-anchor.y)*height*scaleY}};
}
