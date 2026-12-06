// Face registration prevents swinging hands, feet and ponytails from moving the
// torso horizontally when each pose has a different transparent bounding box.
export function faceRegistration(rgba,width,frame){
 let sx=0,sy=0,count=0;
 for(let y=frame.y;y<frame.y+frame.h*.36;y++)for(let x=frame.x;x<frame.x+frame.w;x++){
  const i=(Math.floor(y)*width+x)*4,r=rgba[i],g=rgba[i+1],b=rgba[i+2];
  if(rgba[i+3]>180&&r>145&&g>100&&b>65&&r>g*1.04&&g>b*1.02){sx+=x;sy+=y;count++;}
 }
 return {x:count?sx/count:frame.x+frame.w*.65,y:count?sy/count:frame.y+frame.h*.2};
}
export function registeredRunAnchors(rgba,width,frames){
 const faces=frames.map(frame=>faceRegistration(rgba,width,frame));
 const contacts=frames.map((frame,i)=>frame.y+frame.h-faces[i].y).sort((a,b)=>a-b);
 const headToFloor=contacts[Math.floor((contacts.length-1)*.9)];
 return frames.map((frame,i)=>({x:(faces[i].x-frame.x)/frame.w,y:(faces[i].y-frame.y+headToFloor)/frame.h}));
}
