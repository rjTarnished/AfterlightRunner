export function skinComponents(rgba,width,frame){
 const fw=frame.w,fh=frame.h,seen=new Uint8Array(fw*fh),queue=new Int32Array(fw*fh),out=[];
 const skin=(x,y)=>{const i=((frame.y+y)*width+frame.x+x)*4,r=rgba[i],g=rgba[i+1],b=rgba[i+2];return rgba[i+3]>180&&r>145&&g>95&&b>60&&r>g*1.04&&g>b*1.02;};
 for(let y=0;y<fh;y++)for(let x=0;x<fw;x++){
  const start=y*fw+x;if(seen[start]||!skin(x,y))continue;let head=0,tail=1,left=x,right=x,top=y,bottom=y,area=0;seen[start]=1;queue[0]=start;
  while(head<tail){const n=queue[head++],ny=Math.floor(n/fw),nx=n%fw;area++;left=Math.min(left,nx);right=Math.max(right,nx);top=Math.min(top,ny);bottom=Math.max(bottom,ny);
   for(const next of [n-1,n+1,n-fw,n+fw]){if(next<0||next>=seen.length||seen[next])continue;const yy=Math.floor(next/fw),xx=next%fw;if(Math.abs(xx-nx)+Math.abs(yy-ny)!==1||!skin(xx,yy))continue;seen[next]=1;queue[tail++]=next;}
  }
  if(area>=6)out.push({x:left,y:top,w:right-left+1,h:bottom-top+1,area});
 }
 return out.sort((a,b)=>b.area-a.area);
}
const median=values=>{const a=[...values].sort((x,y)=>x-y),m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2;};
// Normalize an invariant anatomical landmark, not full sprite height: bent legs
// must not make a crouched or airborne character grow to standing height.
export function sizeCalibration(rgba,width,layout){
 const heads=layout.map((row,rowIndex)=>row.map(frame=>{
  if(rowIndex>=4)return null; // Rotated heads/hands cannot be inferred reliably.
  return skinComponents(rgba,width,frame).filter(c=>c.y+c.h/2<frame.h*.5).sort((a,b)=>b.area-a.area)[0]||null;
 }));
 const reference=median(heads[0].filter(Boolean).map(h=>h.h));
 if(!Number.isFinite(reference))throw Error('Cannot measure reference head height');
 return layout.map((row,r)=>{
  const scales=row.map((_,i)=>heads[r][i]?Math.max(.88,Math.min(1.15,reference/heads[r][i].h)):1);
  const offsets=row.map((f,i)=>heads[r][i]?(heads[r][i].x+heads[r][i].w/2-f.w/2)*scales[i]:0);
  const offset=median(offsets);
  return row.map((f,i)=>({scale:scales[i],anchor:{x:heads[r][i]?(heads[r][i].x+heads[r][i].w/2-offset/scales[i])/f.w:.5,y:1},head:heads[r][i],referenceHeadHeight:reference}));
 });
}
