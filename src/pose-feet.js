// Inspect immutable sprite pixels to locate cyan shoes/white soles. No art edits.
export function findPoseFeet(data,w,h){
 const seen=new Uint8Array(w*h),parts=[],queue=[];
 const cyan=(x,y)=>{const p=(y*w+x)*4,r=data[p],g=data[p+1],b=data[p+2];return data[p+3]>150&&g>80&&b>80&&r<155&&g>r*1.15&&b>r*1.05;};
 for(let y=Math.floor(h*.55);y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;if(seen[i]||!cyan(x,y))continue;queue.length=0;queue.push(i);seen[i]=1;let left=x,right=x,bottom=y,area=0;
  for(let q=0;q<queue.length;q++){const n=queue[q],py=Math.floor(n/w),px=n%w;area++;left=Math.min(left,px);right=Math.max(right,px);bottom=Math.max(bottom,py);for(const [nx,ny] of [[px-1,py],[px+1,py],[px,py-1],[px,py+1]]){const k=ny*w+nx;if(nx<0||nx>=w||ny<h*.55||ny>=h||seen[k]||!cyan(nx,ny))continue;seen[k]=1;queue.push(k);}}
  if(area>=3)parts.push({left,right,bottom,area});
 }
 const feet=parts.sort((a,b)=>b.area*(.5+b.bottom/h)-a.area*(.5+a.bottom/h)).slice(0,2).map(p=>{
  let sole=p.bottom;for(let y=p.bottom;y<Math.min(h,p.bottom+13);y++)for(let x=p.left;x<=p.right;x++)if(data[(y*w+x)*4+3]>150)sole=Math.max(sole,y);
  return {x:(p.left+p.right+1)/(2*w),y:(sole+1)/h};
 }).sort((a,b)=>a.x-b.x);
 return feet.length?feet:[{x:.5,y:.99}];
}
export function poseFeetWorld(points,{x,y,anchor,width,height,scaleX,scaleY},{px,scroll,ground}){
 return points.map(p=>({x:scroll+x-px+(p.x-anchor.x)*width*scaleX,y:ground-y-(p.y-anchor.y)*height*scaleY}));
}
