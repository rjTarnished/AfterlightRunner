// Generated sheets do not always keep equal row heights. Locate the six main
// connected silhouettes in each column instead of cutting through their feet.
export function locateSpriteFrames(rgba,width,height,columns=6,rows=6){
 const output=Array.from({length:rows},()=>[]);
 for(let col=0;col<columns;col++){
  const x0=Math.round(col*width/columns),x1=Math.round((col+1)*width/columns),cw=x1-x0;
  const seen=new Uint8Array(cw*height),queue=new Int32Array(cw*height),components=[];
  for(let y=0;y<height;y++)for(let x=x0;x<x1;x++){
   const local=y*cw+x-x0;if(seen[local]||rgba[(y*width+x)*4+3]<150)continue;
   let head=0,tail=1,area=0,left=x,right=x,top=y,bottom=y;queue[0]=local;seen[local]=1;
   while(head<tail){const n=queue[head++],py=Math.floor(n/cw),px=n%cw+x0;area++;left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
    for(const next of [n-1,n+1,n-cw,n+cw]){if(next<0||next>=seen.length||seen[next])continue;const ny=Math.floor(next/cw),nx=next%cw+x0;if(Math.abs(nx-px)+Math.abs(ny-py)!==1)continue;if(rgba[(ny*width+nx)*4+3]<150)continue;seen[next]=1;queue[tail++]=next;}
   }
   if(area>30)components.push({left,right,top,bottom,area});
  }
  const main=components.sort((a,b)=>b.area-a.area).slice(0,rows).sort((a,b)=>a.top-b.top);
  if(main.length!==rows)throw Error('Expected '+rows+' character silhouettes in column '+(col+1)+', found '+main.length);
  for(let row=0;row<rows;row++){const b=main[row],pad=2;const x=Math.max(x0,b.left-pad),y=Math.max(0,b.top-pad);output[row].push({x,y,w:Math.min(x1,b.right+pad+1)-x,h:Math.min(height,b.bottom+pad+1)-y,area:b.area});}
 }
 return output;
}
