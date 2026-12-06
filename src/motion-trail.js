import {groundAt} from './traversal.js';
import {drawTrailSegment,TRAIL_STYLES} from './trail-styles.js';
export function createMotionTrail(){
 let samples=[],timer=0,heads=null;
 return {reset(){samples=[];timer=0;heads=null;},update(dt,run,active,feet=null,showRunning=false){
  if(!active)return;timer+=dt;for(const s of samples)s.life-=dt;samples=samples.filter(s=>s.life>0);
  const kind=run.state==='running'&&!run.katana&&(!run.traversal||run.traversal.kind==='wallJump')&&!run.roll&&!run.vault&&!run.roughLanding&&!run.dodgeRoll?(run.slide>0?'slide':run.y>groundAt(run,run.x)+2?'air':showRunning&&run.action==='run'?'run':null):null;
  if(!kind){heads=null;return;}
  let points=feet?.length?feet.map(p=>({...p})):[{x:run.x,y:run.y+2}];
  const prev=samples.at(-1);
  if(prev?.points.length===2&&points.length===2){const cost=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;if(cost(prev.points[0],points[1])+cost(prev.points[1],points[0])<cost(prev.points[0],points[0])+cost(prev.points[1],points[1]))points.reverse();}
  heads={points,kind,life:.25};
  if(timer>=1/60){timer=0;samples.push(heads);if(samples.length>24)samples.shift();}
 },draw(g,{px,scroll,ground,style=TRAIL_STYLES.violet}){
  const list=heads&&samples.at(-1)!==heads?[...samples,heads]:samples;
  const stroke=(x,y,toX,toY,color,width,alpha)=>g.moveTo(x,y).lineTo(toX,toY).stroke({color,width,alpha});
  for(let i=1;i<list.length;i++){const a=list[i-1],b=list[i];if(a.kind!==b.kind)continue;const alpha=Math.min(a.life,b.life)/.25*(a.kind==='run'?.56:1);
   for(let k=0;k<Math.min(a.points.length,b.points.length);k++){
    const p=a.points[k],q=b.points[k];if(Math.abs(p.x-q.x)>80||Math.abs(p.y-q.y)>80)continue;
    const x1=px+p.x-scroll,y1=ground-p.y,x2=px+q.x-scroll,y2=ground-q.y;
    drawTrailSegment(stroke,style,x1,y1,x2,y2,alpha,a.kind==='slide',i);
   }
  }
 },snapshot:()=>({count:samples.length,oldestLife:samples[0]?.life||0,newestKind:heads?.kind||samples.at(-1)?.kind||null,feet:heads?.points.map(p=>({...p}))||[]})};
}
