// Pixelod import/export on a fixed native pixel grid. Sources remain untouched.
import {createCanvas,loadImage} from './vendor/pixelod/node_modules/@napi-rs/canvas/index.js';
import {importImage} from './vendor/pixelod/lib/importer.js';
import {createDocument,saveDocument} from './vendor/pixelod/lib/document.js';
import {locateSpriteFrames} from '../src/sprite-layout.js';
import {mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const work='tools/pixelod-work/courier-pixel-v2',out='CodexAsset/courier-pixel-v2',cell=96;
await mkdir(work,{recursive:true});await mkdir(out,{recursive:true});
const packed=createCanvas(cell*6,cell*7),ctx=packed.getContext('2d');ctx.imageSmoothingEnabled=false;
const measurements=[];
for(const [kind,rows,offset,uprightRow] of [['run',2,0,0],['actions',5,2,2]]){
 const image=await loadImage(`CodexAsset/courier-${kind}-pixel-source-v2.png`),src=createCanvas(image.width,image.height),s=src.getContext('2d');s.drawImage(image,0,0);
 const bounds=locateSpriteFrames(s.getImageData(0,0,src.width,src.height).data,src.width,src.height,6,rows);
 const reference=kind==='run'?bounds.flat():bounds[uprightRow];
 const scale=Math.min(64/Math.max(...reference.map(b=>b.h)),88/Math.max(...bounds.flat().map(b=>b.w)));
 bounds.forEach((row,r)=>row.forEach((b,c)=>{
  const lift=kind==='run'&&[4,10].includes(r*6+c)&&Number(process.argv[3]||1)>=3?2:0;
  const w=Math.round(b.w*scale),h=Math.round(b.h*scale),x=c*cell+Math.round((cell-w)/2),y=(offset+r)*cell+cell-4-h-lift;
  ctx.drawImage(image,b.x,b.y,b.w,b.h,x,y,w,h);
 }));measurements.push({kind,width:src.width,height:src.height,scale,bounds});
}
const input=work+'/packed.png';await writeFile(input,packed.toBuffer('image/png'));
const colors=Number(process.argv[2]||32),round=Number(process.argv[3]||1);
const imported=await importImage(input,{grid:576,gridHeight:672,colors,resample:'nearest',name:'courier-pixel-v2'});
const doc=createDocument({name:'courier-pixel-v2',width:cell,height:cell,palette:imported.palette,frames:42});
for(let f=0;f<42;f++){
 doc.frames[f].duration=f<12?45:91;
 doc.frames[f].layers[0].grid=imported.frames[0].layers[0].grid.slice(Math.floor(f/6)*cell,(Math.floor(f/6)+1)*cell).map(row=>row.slice(f%6*cell,(f%6+1)*cell));
}
// Delete only detached one/two-pixel alpha specks, not same-color details inside the body.
let removedSpecks=0;
if(round>=3)for(const frame of doc.frames){
 const grid=frame.layers[0].grid,seen=new Set();
 for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
  const start=y*cell+x;if(grid[y][x]==='.'||seen.has(start))continue;
  const queue=[start];seen.add(start);
  for(let q=0;q<queue.length;q++){
   const n=queue[q],ny=Math.floor(n/cell),nx=n%cell;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const xx=nx+dx,yy=ny+dy,k=yy*cell+xx;
    if(xx<0||xx>=cell||yy<0||yy>=cell||seen.has(k)||grid[yy][xx]==='.')continue;
    seen.add(k);queue.push(k);
   }
  }
  if(queue.length<=2){for(const n of queue)grid[Math.floor(n/cell)][n%cell]='.';removedSpecks+=queue.length;}
 }
}
doc.tags=[{name:'run',from:0,to:11},...['jump','slide','recover','roll','fall'].map((name,i)=>({name,from:12+i*6,to:17+i*6}))];
const file=work+'/courier-pixel-v2.pixel.json';saveDocument(doc,file);
const cli=args=>execFileSync(process.execPath,['tools/vendor/pixelod/pixelart.js',...args],{encoding:'utf8'});
console.log(cli(['render',file,'--all','--tag','run','--scale','4','--out',out+`/run-review-${round}.png`]));
cli(['render',file,'--frame','4','--onion','--scale','5','--out',out+'/run-onion.png']);
cli(['render',file,'--all','--scale','2','--out',out+`/all-review-${round}.png`]);
console.log(cli(['export',file,'--format','sheet','--cols','6','--scale','1','--out',out]));
cli(['export',file,'--format','gif','--tag','run','--scale','4','--out',out]);
await writeFile(out+'/lint.json',cli(['lint',file,'--max-colors',String(colors),'--json']));
await writeFile(out+'/display.json',JSON.stringify({cell,displayHeight:64,anchor:{x:.5,y:92/96},runFps:22,colors,round,removedSpecks,measurements},null,2));
