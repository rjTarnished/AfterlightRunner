// Reproducible Pixelod drawing commands: source head, hand-authored body/limb keys.
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const source=JSON.parse(await readFile('tools/pixelod-work/run-48.pixel.json','utf8'));
const out='CodexAsset/pixelod',name='run-redrawn',script='tools/pixelod-work/'+name+'.pixelscript';
const round=Number(process.argv[2]||1);
let lines=['canvas 115 115',...Object.entries(source.palette).map(([s,c])=>`palette add ${s} ${c}`),'frames 8','frame dur all 68','tag run 0 7'];
const cmd=s=>lines.push(s);
const poly=(color,pts)=>cmd(`poly ${color} ${pts.flat().map(Math.round).join(' ')}`);
const limb=(a,b,width,color)=>{
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),nx=-dy/len*width/2,ny=dx/len*width/2;
 poly(color,[[a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],[b[0]-nx,b[1]-ny],[a[0]-nx,a[1]-ny]]);
};
const segment=(a,b,w,shade)=>{limb(a,b,w+2,'a');limb(a,b,w,shade);};
const joint=(v,w,shade)=>{cmd(`ellipse ${Math.round(v[0]-w/2-1)} ${Math.round(v[1]-w/2-1)} ${w+2} ${w+2} a`);cmd(`ellipse ${Math.round(v[0]-w/2)} ${Math.round(v[1]-w/2)} ${w} ${w} ${shade}`);};
// Eight deliberately keyed poses: contact, recoil, passing, lift and recovery.
const knees=[[80,83],[72,88],[54,89],[45,84],[62,80],[78,79],[83,82],[85,84]];
const ankles=[[91,109],[72,111],[51,110],[37,99],[44,89],[65,96],[85,104],[95,108]];
const elbows=[[59,48],[59,52],[62,56],[68,56],[80,52],[83,47],[78,46],[66,46]];
const hands=[[55,57],[55,61],[64,62],[78,57],[91,46],[92,40],[84,37],[68,39]];
for(let f=0;f<8;f++){
 const bob=[0,1,0,-1,0,1,0,-1][f],p=(v)=>[v[0],v[1]+bob];
 cmd(`frame ${f}`);cmd('layer legs');
 for(const far of [true,false]){
  const phase=(f+(far?4:0))%8,hip=p([60+(far?-2:2),65]),k=p(knees[phase]),a=p([ankles[phase][0],ankles[phase][1]-(round>=2?3:0)]);
  if(round>=2)joint(k,8,far?'h':'n');
  segment(hip,k,11,far?'i':'l');segment(k,a,8,far?'h':'n');
  if(round>=3)cmd(`ellipse ${Math.round(k[0]-4)} ${Math.round(k[1]-4)} 8 8 ${far?'h':'n'}`);
  if(!far)limb([hip[0]-1,hip[1]+3],[k[0]-1,k[1]-3],2,'o');
  // Teal sneakers have the same dimensions on both legs in every pose.
  poly('a',[[a[0]-4,a[1]-3],[a[0]+3,a[1]-3],[a[0]+5,a[1]+1],[a[0]+11,a[1]+2],[a[0]+11,a[1]+5],[a[0]-5,a[1]+5]]);
  poly(far?'D':'H',[[a[0]-3,a[1]-2],[a[0]+2,a[1]-2],[a[0]+4,a[1]+2],[a[0]+10,a[1]+3],[a[0]+9,a[1]+4],[a[0]-4,a[1]+4]]);
  limb([a[0]-3,a[1]+4],[a[0]+9,a[1]+4],1,far?'I':'R');
 }
 cmd('layer far-arm');
 const rear=(f+4)%8;segment(p([73,40]),p(elbows[rear]),7,'h');segment(p(elbows[rear]),p(hands[rear]),6,'i');
 if(round>=2){joint(p(elbows[rear]),6,'i');joint(p(hands[rear]),5,'K');}
 else cmd(`ellipse ${hands[rear][0]-2} ${hands[rear][1]+bob-2} 5 5 K`);
 cmd('layer torso');
 poly('a',[[66,35+bob],[77,35+bob],[80,44+bob],[73,56+bob],[67,66+bob],[53,65+bob],[56,54+bob],[60,43+bob]]);
 poly('h',[[66,37+bob],[76,37+bob],[77,45+bob],[70,55+bob],[65,63+bob],[56,62+bob],[59,52+bob],[62,43+bob]]);
 // Stable narrow shirt panel rather than a white patch that changes size.
 poly('R',[[76,40+bob],[77,45+bob],[70,56+bob],[67,56+bob],[70,48+bob]]);
 limb(p([61,45]),p([57,59]),2,'l');
 segment(p([55,63]),p([67,65]),3,'k');
 cmd(`rect 62 ${63+bob} 3 2 J`);
 poly('a',[[52,61+bob],[58,62+bob],[57,71+bob],[50,70+bob]]);
 poly('n',[[52,63+bob],[56,64+bob],[55,69+bob],[51,68+bob]]);
 cmd('layer near-arm');
 segment(p([70,40]),p(elbows[f]),9,'l');segment(p(elbows[f]),p(hands[f]),7,'h');
 if(round>=2)joint(p(elbows[f]),7,'h');
 if(round>=3)cmd(`ellipse ${elbows[f][0]-3} ${elbows[f][1]+bob-3} 6 6 h`);
 cmd(`ellipse ${hands[f][0]-3} ${hands[f][1]+bob-3} 7 7 a`);
 cmd(`ellipse ${hands[f][0]-2} ${hands[f][1]+bob-2} 5 5 S`);
 if(round>=2){
  // Keep a single red shoulder badge on the same sleeve, independent of swing.
  limb(p([68,41]),p([66,45]),2,'E');cmd(`px 67 ${42+bob} G`);
  // Light upper arm edge without adding a changing block of highlights.
  const e=p(elbows[f]);limb(p([69,40]),[e[0],e[1]-1],1,'o');
 }
 cmd('layer head');
 // Fixed source head dimensions; no per-frame head scaling or registration guess.
 cmd(`blit 35 ${8+bob}`);
 for(let y=8;y<=36;y++)cmd(source.frames[0].layers[0].rows[y].slice(35,97));
 cmd('end');
}
await writeFile(script,lines.join('\n')+'\n');
const cli=args=>execFileSync(process.execPath,['tools/vendor/pixelod/pixelart.js',...args],{stdio:'pipe'});
console.log(cli(['build',script,'--dir','tools/pixelod-work','--force']).toString().slice(0,450));
const doc='tools/pixelod-work/'+name+'/'+name+'.pixel.json';
console.log(cli(['render',doc,'--all','--scale','3','--out',out+`/redraw-round-${round}.png`]).toString());
cli(['render',doc,'--frame','2','--onion','--scale','4','--out',out+'/redraw-onion.png']);
cli(['export',doc,'--format','sheet','--cols','8','--scale','1','--out',out]);
cli(['export',doc,'--format','gif','--scale','3','--out',out]);
await writeFile(out+'/'+name+'-lint.json',cli(['lint',doc,'--max-colors','48','--json']));
await writeFile(out+'/'+name+'-display.json',JSON.stringify({source:'hand-authored Pixelod body/limbs; head from character-illustratedEDIT.png',displayHeight:106.5,cell:115,frames:8,fps:8/(6/11),round},null,2));
