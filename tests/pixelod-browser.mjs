import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const endpoint='http://127.0.0.1:'+(process.env.CHROME_DEBUG_PORT||9224);
const target=await(await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();
const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pending=new Map(),errors=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params);};
const send=(method,params={})=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(method+' timeout')),15000);pending.set(++id,m=>{clearTimeout(timer);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result);});ws.send(JSON.stringify({id,method,params}));});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const key=async code=>{await send('Input.dispatchKeyEvent',{type:'keyDown',code,key:code});await send('Input.dispatchKeyEvent',{type:'keyUp',code,key:code});};
try{
 await send('Runtime.enable');await send('Page.enable');
 for(const colors of [32,48,'redrawn']){
  const motion=colors==='redrawn'?'pixelod-redrawn':'pixelod';
  const count=colors==='redrawn'?8:6;
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:`http://127.0.0.1:3000/?tutorials=off&art=pixel&motion=${motion}&colors=${colors}&practice=1`});
  for(let i=0;i<150&&!await evaluate('!!window.runnerSnapshot');i++)await sleep(100);
  const ready=await evaluate('runnerSnapshot()');assert.equal(ready.motion,motion);if(colors!=='redrawn')assert.equal(ready.pixelodColors,colors);assert.equal(ready.runFrameCount,count);
  await evaluate("document.getElementById('start').click()");
  const seen=new Set();for(let i=0;i<24;i++){seen.add((await evaluate('runnerSnapshot()')).runFrame);await sleep(45);}assert.equal(seen.size,count);
  await key('Space');await sleep(80);assert.equal((await evaluate('runnerSnapshot()')).animation,'jump');
  await sleep(1000);await key('ArrowDown');await sleep(80);assert.equal((await evaluate('runnerSnapshot()')).animation,'slide');
  await sleep(1200);await evaluate("document.getElementById('pause').click()");const paused=await evaluate('runnerSnapshot()');await sleep(180);assert.equal((await evaluate('runnerSnapshot()')).animationFrame,paused.animationFrame);assert.equal(paused.shadowUsesActorTexture,true);
  await evaluate("document.getElementById('paused').hidden=true");
  await writeFile(`CodexAsset/pixelod/preview-${colors}-desktop.png`,Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(150);
  await writeFile(`CodexAsset/pixelod/preview-${colors}-mobile.png`,Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
 }
 assert.equal(errors.length,0,JSON.stringify(errors));console.log('Pixelod browser QA passed: 32/48-color imports and eight-pose redraw, complete frame playback, jump/slide transitions, pause, silhouette shadow, desktop/mobile.');
}finally{ws.close();await fetch(endpoint+'/json/close/'+target.id);}
