import {writeFile} from 'node:fs/promises';
const port=process.env.CHROME_DEBUG_PORT||9224,target=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const pending=new Map(),errors=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params);};
const send=(method,params={})=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Timeout '+method)),15000);pending.set(++id,m=>{clearTimeout(timer);if(m.error)reject(Error(JSON.stringify(m.error)));else resolve(m.result);});ws.send(JSON.stringify({id,method,params}));});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
 await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:'http://127.0.0.1:3000/?tutorials=off&practice=1'});
 for(let i=0;i<150;i++){if(await evaluate('!!window.runnerSnapshot'))break;await sleep(100);}
 const ready=await evaluate('runnerSnapshot()');if(ready.art!=='pixel'||ready.runFrameCount!==6||ready.motion!=='original')throw Error('Default pixel / restored original motion missing');
 if(!ready.editedSheet)throw Error('Edited sheet was not selected');
 if(ready.sizeNormalized||ready.sizeCalibration)throw Error('Default must retain uncorrected animation');
 await evaluate("document.getElementById('start').click()");await sleep(300);
 const before=await evaluate('runnerSnapshot()');if(before.city.cars!==2||before.city.drones!==2||before.city.holograms!==2||before.city.independentMotion!==false||!before.city.generatedProps)throw Error('Missing background objects');
 await sleep(500);const after=await evaluate('runnerSnapshot()');if(JSON.stringify(before.city.carPositions)===JSON.stringify(after.city.carPositions))throw Error('Scenery parallax is static');
 await evaluate("document.getElementById('pause').click()");const paused=await evaluate('runnerSnapshot()');await sleep(250);const still=await evaluate('runnerSnapshot()');if(paused.city.time!==still.city.time||paused.animationFrame!==still.animationFrame)throw Error('Paused city or actor advanced');
 await evaluate("document.getElementById('paused').hidden=true");await writeFile('CodexAsset/preview-pixel-living-city.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
 await evaluate("document.getElementById('resume').click()");
 await send('Input.dispatchKeyEvent',{type:'keyDown',code:'Space',key:' '});await send('Input.dispatchKeyEvent',{type:'keyUp',code:'Space',key:' '});await sleep(100);const jump=await evaluate('runnerSnapshot()');if(jump.animation!=='jump'||jump.animationFrames!==6)throw Error('Original jump missing');
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await sleep(800);await writeFile('CodexAsset/preview-pixel-polished-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
 if(errors.length)throw Error(JSON.stringify(errors));console.log('Polish QA passed: default pixel, restored 6-frame run/jump, generated scenery, reference exclusion, parallax-only movement, pause freeze, desktop/mobile screenshots.');
}finally{ws.close();await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`);}
