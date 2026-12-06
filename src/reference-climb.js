const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
export const REFERENCE_CLIMB_STOPS=[0,.10,.19,.30,.41,.52,.63,.73,.84,.93];
export const REFERENCE_CLIMB_CONTACTS=[
 {point:[.92,.10],kind:'hand'}, {point:[.89,.028],kind:'hand'},
 {point:[.87,.036],kind:'hand'}, {point:[.88,.112],kind:'hand'},
 {point:[.86,.38],kind:'hand'}, {point:[.66,.57],kind:'hand'},
 {point:[.615,.642],kind:'hand'}, {point:[.67,.90],kind:'hand'},
 {point:[.65,.95],kind:'foot'}, null,
];
export function referenceClimbPath(tr){
 const t=clamp(tr.t),h=tr.face.h,hang=Math.max(tr.startY,h-130);
 const beats=[[0,tr.startY],[.18,hang],[.34,hang+Math.min(8,h-hang)],[.56,Math.max(hang,h-58)],[.72,Math.max(hang,h-28)],[.86,h],[1,h]];
 let y=h;for(let i=1;i<beats.length;i++)if(t<=beats[i][0]){const [a,from]=beats[i-1],[b,to]=beats[i];y=from+(to-from)*smooth((t-a)/(b-a));break;}
 return {x:tr.startX+(tr.face.x+40-tr.startX)*smooth((t-.72)/.28),y:Math.max(tr.startY,Math.min(h,y))};
}
export function referenceClimbContact(tr,key,mark,feet=[]){
 if(!mark)return null;const foot=mark.kind==='foot',point=foot&&feet.length?feet.reduce((a,b)=>a.x>b.x?a:b):{x:mark.point[0],y:mark.point[1]};
 const release=key==='hang'?1:1-smooth((tr.t-.86)/.14);
 let y=tr.face.h;if(key==='slowClimb'&&tr.t<.18)y=tr.startY+115+(tr.face.h-tr.startY-115)*smooth(tr.t/.18);
 return {point:[point.x,point.y],x:tr.face.x+(foot?30:tr.t>.63?12:3),y,weight:release,kind:foot?'foot':'ledge'};
}
