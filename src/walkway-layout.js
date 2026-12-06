import {gapsBetween} from './roof-gaps.js';
import {platformsBetween} from './traversal.js';

// Render exactly one walkable surface at each world x; no phantom lower deck.
export function walkwaySurfaces(run,left,right){
 const roofs=platformsBetween(run,left,right).sort((a,b)=>a.x-b.x),out=[];
 let cursor=left;
 for(const p of roofs){
  if(p.x>cursor)out.push({x:cursor,w:Math.min(right,p.x)-cursor,h:0,kind:'base'});
  const x=Math.max(left,p.x),end=Math.min(right,p.x+p.w);
  if(end>x)out.push({...p,x,w:end-x,face:p.x>=left&&p.x<right});
  cursor=Math.max(cursor,end);
 }
 if(cursor<right)out.push({x:cursor,w:right-cursor,h:0,kind:'base'});
 let result=out;
 for(const gap of gapsBetween(run,left,right)){const next=[];for(const p of result){const end=p.x+p.w;if(p.h||end<=gap.x||p.x>=gap.x+gap.w){next.push(p);continue;}if(p.x<gap.x)next.push({...p,w:gap.x-p.x});if(end>gap.x+gap.w)next.push({...p,x:gap.x+gap.w,w:end-gap.x-gap.w});}result=next;}
 return result;
}
