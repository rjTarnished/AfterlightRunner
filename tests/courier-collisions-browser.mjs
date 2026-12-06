import {writeFile} from 'node:fs/promises';
const port=process.env.CHROME_DEBUG_PORT||9224;
const target=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
const socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>socket.onopen=r);let id=0;const pending=new Map(),errors=[];
socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params);};
const send=(method,params={})=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Timeout '+method)),15000);pending.set(++id,m=>{clearTimeout(timer);if(m.error)reject(Error(JSON.stringify(m.error)));else resolve(m.result);});socket.send(JSON.stringify({id,method,params}));});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const key=async code=>{await send('Input.dispatchKeyEvent',{type:'keyDown',code,key:code});await send('Input.dispatchKeyEvent',{type:'keyUp',code,key:code});};
async function waitFor(fn,message,limit=1000){for(let i=0;i<limit;i++){const s=await evaluate('window.runnerSnapshot?.()');if(s&&fn(s))return s;await sleep(15);}throw Error(message+': '+JSON.stringify(await evaluate('window.runnerSnapshot?.()')));}
try{
 await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 for(const art of ['pixel']){
  await send('Page.navigate',{url:`http://127.0.0.1:3000/?tutorials=off&art=${art}&heroine=new`});await waitFor(s=>s.loaded&&s.art===art,'Load '+art);await evaluate("document.getElementById('start').click()");
  const assets=await evaluate("performance.getEntriesByType('resource').map(r=>r.name)");if(assets.some(url=>url.includes('REFERENCE!')))throw Error('Reference art used directly');
  const roll=await waitFor(s=>s.roll?.t>.35,'Automatic box roll');if(roll.speed>=250||roll.animation!=='roll'||!roll.shadowUsesActorTexture)throw Error('Invalid roll/shadow '+JSON.stringify(roll));
  await key('KeyP');await evaluate("document.getElementById('paused').hidden=true");await writeFile(`CodexAsset/courier-collision-${art}.png`,Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));const frozen=await evaluate('runnerSnapshot().roll.t');await sleep(100);if(await evaluate('runnerSnapshot().roll.t')!==frozen)throw Error('Roll advanced while paused');await key('KeyP');
  const recovered=await waitFor(s=>!s.roll&&s.cleared===1,'Roll recovery');if(recovered.state!=='running'||recovered.score!==0)throw Error('Roll should be nonfatal without clean score');
  await waitFor(s=>s.next?.type==='jump'&&(s.next.x-s.x)/s.speed<.35,'Approach tall block');await key('Space');await waitFor(s=>s.cleared===2,'Jump tall block');
  const fall=await waitFor(s=>s.state==='falling','Head strike');if(fall.animation!=='fall'||fall.mode==='dead')throw Error('Missing fall before results');
  await key('KeyP');await evaluate("document.getElementById('paused').hidden=true");await writeFile(`CodexAsset/courier-collision-${art}-fall.png`,Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));await key('KeyP');await waitFor(s=>s.mode==='dead'&&s.state==='dead','Fall completes');
  console.log(art+': generated frames, background, silhouette shadow, slow box roll, pause, tall jump and head-impact fall passed');
 }
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await send('Page.navigate',{url:'http://127.0.0.1:3000/?tutorials=off&art=pixel&heroine=new&practice=1'});await waitFor(s=>s.practice&&s.art==='pixel','Mobile pixel load');await evaluate("document.getElementById('start').click()");await sleep(200);await writeFile('CodexAsset/courier-collision-pixel-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
 if(errors.length)throw Error(JSON.stringify(errors));console.log('Cyberpunk browser QA passed with no runtime exceptions.');
}finally{socket.close();await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`);}
