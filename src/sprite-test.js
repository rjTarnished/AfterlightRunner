import { Application, Assets, Sprite, Texture, Rectangle, Graphics } from 'pixi.js';
import { MOVES, flightTime, heightAt, frameAt } from './movement.js';
const $ = id => document.getElementById(id);
const app = new Application();
const useOriginals=new URLSearchParams(location.search).get('source')==='original';
document.getElementById(useOriginals?'source-original':'source-cleaned').setAttribute('aria-current','page');
$('source-description').textContent=useOriginals?'Original PNGs / full frame cells / watermarks and box retained.':'Edited copies / watermark removal / box removed.';

// Crop transparent padding; anchor the feet and keep one scale for each sequence.
function sliceSheet(sheet, columns, rows) {
  if(useOriginals) {
    const frames=[];
    for(let i=0;i<columns*rows;i++) {
      const x=Math.round(i%columns*sheet.width/columns),y=Math.round(Math.floor(i/columns)*sheet.height/rows);
      const right=Math.round((i%columns+1)*sheet.width/columns),bottom=Math.round((Math.floor(i/columns)+1)*sheet.height/rows);
      frames.push(new Texture({source:sheet.source,frame:new Rectangle(x,y,right-x,bottom-y)}));
    }
    return {frames,maxHeight:sheet.height/rows,width:sheet.width,height:sheet.height};
  }
  const canvas=document.createElement('canvas');
  canvas.width=sheet.width; canvas.height=sheet.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(sheet.source.resource,0,0);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const frames=[]; let maxHeight=1;
  for(let i=0;i<columns*rows;i++) {
    const x0=Math.round(i%columns*canvas.width/columns),x1=Math.round((i%columns+1)*canvas.width/columns);
    const y0=Math.round(Math.floor(i/columns)*canvas.height/rows),y1=Math.round((Math.floor(i/columns)+1)*canvas.height/rows);
    let left=x1,right=x0,top=y1,bottom=y0;
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(pixels[(y*canvas.width+x)*4+3]>120){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
    if(left>right)throw Error(`Empty animation frame ${i+1}`);
    left=Math.max(x0,left-1);top=Math.max(y0,top-1);right=Math.min(x1-1,right+1);bottom=Math.min(y1-1,bottom+1);
    maxHeight=Math.max(maxHeight,bottom-top+1);
    frames.push(new Texture({source:sheet.source,frame:new Rectangle(left,top,right-left+1,bottom-top+1)}));
  }
  return {frames,maxHeight,width:sheet.width,height:sheet.height};
}
try {
  await app.init({resizeTo:$('stage'),antialias:true,autoDensity:true,resolution:Math.min(devicePixelRatio,2),background:0x142c37,preference:'webgl'});
  $('stage').append(app.canvas);
  const response=await fetch(`Assets/Sprites/${useOriginals?'animations-original.json':'animations.json'}`,{cache:'no-store'});
  if(!response.ok)throw Error('Animation manifest unavailable');
  const config=await response.json();
  const animations=Object.fromEntries(await Promise.all(Object.entries(config.animations).map(async([key,entry])=>{
    const sheet=await Assets.load(`Assets/Sprites/${entry.image}?v=${config.version}`);
    return [key,{...entry,...sliceSheet(sheet,config.columns,config.rows)}];
  })));
  const background=new Graphics(),track=new Graphics(),shadow=new Graphics(),actor=new Sprite(animations.run.frames[0]);
  actor.anchor.set(.5,1);app.stage.addChild(background,track,shadow,actor);
  let mode='ready',distance=0,scroll=0,wantsAnimation=true,fps=config.fps;
  let obstacles=[],nextObstacle=600,active='run',currentFrame=0,animationTime=0;
  let action=null,actionTime=0,buffered=null,bufferTime=0,spawned=0;
  let width=0,height=0,ground=0,scale=1,pointer=null,passed=0;
  const rect=(g,x,y,w,h,color,alpha=1)=>g.rect(x,y,w,h).fill({color,alpha});
  const stroke=(g,x1,y1,x2,y2,color,width=1,alpha=1)=>g.moveTo(x1,y1).lineTo(x2,y2).stroke({color,width,alpha});
  function setFrame(n){currentFrame=Math.max(0,Math.min(animations[active].frames.length-1,n));actor.texture=animations[active].frames[currentFrame];}
  function selectAnimation(key){
    active=key;animationTime=0;setFrame(0);const a=animations[key];
    $('sheet-info').textContent=`${a.label} / ${a.width} x ${a.height} / ${a.frames.length} ${useOriginals?'untouched original':'cleaned'} frames.`;
    $('scrub').max=a.frames.length-1;
    for(const b of document.querySelectorAll('[data-animation]'))b.setAttribute('aria-pressed',String(b.dataset.animation===key));
  }
  function metrics(){
    width=app.screen.width;height=app.screen.height;scale=Math.min(1.25,Math.max(.72,width/760));ground=height*.79;
    actor.scale.set(156*scale/animations[active].maxHeight);
    actor.x=mode==='ready'?width*.79:Math.max(83,width*.24);
  }
  function freeze(value){wantsAnimation=!value;$('animate').textContent=value?'PLAY ANIMATION':'FREEZE ANIMATION';$('animate').setAttribute('aria-pressed',String(!value));}
  function requestMove(key){if(mode==='running'){buffered=key;bufferTime=.14;}}
  function start(){
    mode='running';distance=0;scroll=0;action=null;actionTime=0;passed=0;spawned=0;buffered=null;obstacles=[];nextObstacle=600;
    freeze(false);selectAnimation('run');$('message').hidden=true;$('move-controls').hidden=false;
    $('pause-game').textContent='PAUSE';$('status').textContent='HOP SMALL. JUMP HIGH.';$('meters').innerHTML='000<span>m</span>';metrics();
  }
  function pause(){if(mode==='running'){mode='paused';$('status').textContent='PAUSED';$('pause-game').textContent='RESUME';}else if(mode==='paused'){mode='running';$('pause-game').textContent='PAUSE';$('status').textContent='KEEP MOVING.';}}
  function fail(){
    mode='dead';$('message').hidden=false;$('message').querySelector('.tag').textContent='EVERY RUN IS PRACTICE';$('message').querySelector('h2').textContent='Another take?';
    $('message').querySelector('p').textContent=`${Math.floor(distance)} meters. ${passed} obstacles cleared. H: quick hop. V: hop over. Space: high jump.`;
    $('play').textContent='TRY AGAIN';$('move-controls').hidden=true;$('status').textContent='RUN COMPLETE.';
  }
  $('play').onclick=start;$('pause-game').onclick=pause;
  for(const b of document.querySelectorAll('[data-move]'))b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();requestMove(b.dataset.move);});
  for(const b of document.querySelectorAll('[data-animation]'))b.onclick=()=>{
    mode='ready';action=null;actionTime=0;obstacles=[];$('message').hidden=false;$('move-controls').hidden=true;
    $('message').querySelector('.tag').textContent='ANIMATION PREVIEW';$('message').querySelector('h2').textContent=animations[b.dataset.animation].label+' study.';
    $('message').querySelector('p').textContent='Inspect the full sequence below, or start a new run to test the moves together.';
    $('play').textContent='START RUN';$('pause-game').textContent='PAUSE';$('status').textContent='PREVIEW / '+animations[b.dataset.animation].label.toUpperCase();
    selectAnimation(b.dataset.animation);freeze(false);
  };
  $('animate').onclick=()=>freeze(wantsAnimation);
  $('fps').oninput=e=>{fps=Number(e.target.value);$('fps-value').value=`${fps} FPS`;};
  $('step').onclick=()=>{freeze(true);setFrame((currentFrame+1)%animations[active].frames.length);animationTime=currentFrame/fps;};
  $('scrub').oninput=e=>{freeze(true);setFrame(Number(e.target.value));animationTime=currentFrame/fps;};
  app.canvas.addEventListener('pointerdown',e=>{pointer={id:e.pointerId,x:e.clientX,y:e.clientY,used:false};app.canvas.setPointerCapture(e.pointerId);});
  app.canvas.addEventListener('pointermove',e=>{
    if(!pointer||pointer.id!==e.pointerId||pointer.used)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(dy < -25&&Math.abs(dy)>Math.abs(dx)){requestMove('jump');pointer.used=true;}else if(dx>30){requestMove('vault');pointer.used=true;}
  });
  app.canvas.addEventListener('pointerup',e=>{if(pointer&&pointer.id===e.pointerId&&!pointer.used)requestMove('hop');pointer=null;});
  app.canvas.addEventListener('pointercancel',()=>pointer=null);
  window.addEventListener('keydown',e=>{
    if(e.target instanceof HTMLInputElement||e.target instanceof HTMLButtonElement)return;
    if(['Space','ArrowUp','KeyW','KeyH','KeyV','ArrowRight','KeyP','Escape'].includes(e.code))e.preventDefault();if(e.repeat)return;
    if(['KeyP','Escape'].includes(e.code))pause();
    else if(['Space','ArrowUp','KeyW','KeyH','KeyV','ArrowRight'].includes(e.code)){if(mode==='ready'||mode==='dead')start();else requestMove(e.code==='KeyH'?'hop':['KeyV','ArrowRight'].includes(e.code)?'vault':'jump');}
  });
  window.addEventListener('blur',()=>{if(mode==='running')pause();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='running')pause();});
  function update(dt){
    if(mode==='paused'||mode==='dead')return;
    if(wantsAnimation&&!action){animationTime+=dt;setFrame(Math.floor(animationTime*fps)%animations[active].frames.length);}
    if(mode!=='running')return;
    const speed=Math.min(365,240+distance*.1);scroll+=speed*dt;distance+=speed*dt/15;
    if(buffered){bufferTime-=dt;if(bufferTime<=0)buffered=null;}
    if(buffered&&!action){action=buffered;actionTime=0;buffered=null;selectAnimation(action);$('status').textContent=MOVES[action].label;}
    if(action){actionTime+=dt;if(wantsAnimation)setFrame(frameAt(action,actionTime,animations[active].frames.length));if(actionTime>=flightTime(action)){action=null;actionTime=0;selectAnimation('run');}}
    if(scroll+width/scale>nextObstacle){const tall=spawned++%3===2;obstacles.push({x:nextObstacle,w:tall?35:42,h:tall?66:28,tall,cleared:false});nextObstacle+=460+Math.random()*160;}
    const lift=action?heightAt(action,actionTime):0;
    for(const o of obstacles){const dx=o.x-scroll;if(dx<13&&dx+o.w>-13&&lift<o.h-3){fail();return;}if(!o.cleared&&dx+o.w<-13){o.cleared=true;passed++;$('status').textContent=`CLEAN CLEAR / ${passed}`;}}
    obstacles=obstacles.filter(o=>o.x>scroll-width/scale);$('meters').innerHTML=`${String(Math.floor(distance)).padStart(3,'0')}<span>m</span>`;
  }
  function draw(){
    metrics();background.clear();track.clear();shadow.clear();
    for(let i=0;i<9;i++)rect(background,0,i*height/9,width,height/9+1,[0x142b37,0x17323e,0x1b3944,0x21414a,0x294b50,0x335758,0x3c6260,0x456b64,0x4a7168][i]);
    background.circle(width*.78,height*.23,35).fill({color:0xc3e4b3,alpha:.16});background.circle(width*.78,height*.23,24).fill(0xb2d5a6);
    for(let layer=0;layer<2;layer++){const unit=layer?95:65,offset=scroll*(layer?.2:.08)*scale;for(let i=-1;i<width/unit+2;i++){const n=i+Math.floor(offset/unit),x=i*unit-offset%unit,bh=40+Math.abs(Math.sin(n*3.16+layer*8))*110,top=ground-bh-25;rect(background,x,top,unit-8,bh+25,layer?0x203b42:0x365453);for(let j=0;j<5;j++)rect(background,x+12,top+15+j*15,4,5,0xb6d09b,.22);}}
    for(let i=0;i<width/60+1;i++)stroke(background,i*60,0,i*60,height,0xc5f6a1,1,.025);
    rect(track,0,ground,width,height-ground,0x10282e);rect(track,0,ground,width,3,0xb3d494);rect(track,0,ground+3,width,8,0x36594f);
    for(let i=-1;i<width/85+2;i++){const x=i*85-(scroll*scale)%85;stroke(track,x,ground+23,x+30,ground+23,0x7c9d81,2,.4);stroke(track,x,ground+40,x-20,height,0x24464a,1);}
    for(const o of obstacles){const x=actor.x+(o.x-scroll)*scale,w=o.w*scale,h=o.h*scale;rect(track,x,ground-h,w,h,o.tall?0x987e60:0x6d8670);rect(track,x,ground-h,w,4,o.tall?0xffbd85:0xc7e6a4);rect(track,x+4,ground-h+8,w-8,h-12,0x2c4b47);stroke(track,x+5,ground-4,x+w-5,ground-h+9,0xa9c28b,2);}
    const lift=action?heightAt(action,actionTime):0;actor.y=ground-lift*scale+2;
    shadow.ellipse(actor.x,ground+4,37*scale,5*scale).fill({color:0x06151c,alpha:Math.max(.08,.35-lift/700)});
    $('frame-number').textContent=`${active.toUpperCase()} ${String(currentFrame+1).padStart(2,'0')} / ${animations[active].frames.length}`;
    if(document.activeElement!==$('scrub'))$('scrub').value=currentFrame;
  }
  selectAnimation('run');metrics();$('play').disabled=false;$('play').textContent='START RUN';
  app.ticker.add(ticker=>{const dt=Math.min(.05,ticker.deltaMS/1000),count=Math.ceil(dt/(1/120));for(let i=0;i<count;i++)update(dt/count);draw();});
}catch(error){$('status').textContent='Could not load animations. Check the console and reload.';$('play').textContent='ASSET LOAD FAILED';$('play').disabled=true;console.error(error);}
