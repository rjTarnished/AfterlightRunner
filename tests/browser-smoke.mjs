// Optional local browser QA. Start a headless Chrome with remote debugging on 9222.
import { writeFile } from 'node:fs/promises';
const testUrl='http://localhost:3000/sprite-test.html'+(process.argv.includes('--original')?'?source=original':'');
const target=await (await fetch('http://127.0.0.1:9222/json/new?'+encodeURIComponent(testUrl),{method:'PUT'})).json();
const socket=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
let nextId=1;const pending=new Map(),errors=[];
socket.onmessage=event=>{const msg=JSON.parse(event.data);if(msg.id){const item=pending.get(msg.id);pending.delete(msg.id);if(msg.error)item.reject(Error(JSON.stringify(msg.error)));else item.resolve(msg.result);}else if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails);};
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=nextId++;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
try {
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.reload',{ignoreCache:true});
  let ready=false;
  for(let i=0;i<100;i++){await sleep(200);const status=await evaluate(`({ready:!document.getElementById('play')?.disabled,status:document.getElementById('status')?.textContent})`);if(status.ready){ready=true;break;}if(status.status?.includes('Could not'))throw Error(status.status);}
  if(!ready)throw Error('Animation loading timed out: '+await evaluate(`document.getElementById('status')?.textContent`));
  console.log('Animations loaded:',await evaluate(`document.getElementById('sheet-info').textContent`));
  for(const key of ['run','jump','hop','vault']) {
    await evaluate(`document.querySelector('[data-animation="${key}"]').click()`);await sleep(150);
    const label=await evaluate(`document.getElementById('frame-number').textContent`);
    if(!label.startsWith(key.toUpperCase()))throw Error('Incorrect preview '+label);
    console.log('Preview:',label);
  }
  await evaluate(`document.getElementById('animate').click();document.getElementById('step').click()`);
  await sleep(60);
  console.log('Frame step:',await evaluate(`document.getElementById('frame-number').textContent`));
  for(const code of ['KeyH','KeyV','Space']) {
    await evaluate(`document.querySelector('[data-animation="run"]').click();document.getElementById('play').click()`);await sleep(80);
    await send('Input.dispatchKeyEvent',{type:'keyDown',code,key:code==='Space'?' ':code.slice(-1).toLowerCase()});
    await send('Input.dispatchKeyEvent',{type:'keyUp',code,key:code==='Space'?' ':code.slice(-1).toLowerCase()});
    await sleep(110);
    const label=await evaluate(`document.getElementById('frame-number').textContent`);
    const expected=code==='KeyH'?'HOP':code==='KeyV'?'VAULT':'JUMP';
    if(!label.startsWith(expected))throw Error('Action failed: '+expected+' / '+label);
    console.log('Gameplay action:',label);
    await sleep(code==='KeyH'?480:code==='KeyV'?650:850);
  }
  await evaluate(`document.getElementById('pause-game').click()`);
  if(await evaluate(`document.getElementById('pause-game').textContent`)!=='RESUME')throw Error('Pause failed');
  await evaluate(`document.querySelector('[data-animation="run"]').click();document.getElementById('play').click()`);
  for(let i=0;i<300;i++){
    const meters=await evaluate(`parseInt(document.getElementById('meters').textContent)`);
    if(meters>=37)break;
    await sleep(15);
  }
  await send('Input.dispatchKeyEvent',{type:'keyDown',code:'KeyH',key:'h'});
  await send('Input.dispatchKeyEvent',{type:'keyUp',code:'KeyH',key:'h'});
  await sleep(650);
  const cleared=await evaluate(`({hidden:document.getElementById('message').hidden,status:document.getElementById('status').textContent})`);
  if(!cleared.hidden||!cleared.status.includes('CLEAN CLEAR'))throw Error('Obstacle clearance failed: '+JSON.stringify(cleared));
  console.log('Quick hop cleared a real course obstacle');
  await evaluate(`document.querySelector('[data-animation="run"]').click()`);
  await sleep(200);
  const desktop=await send('Page.captureScreenshot',{format:'png'});
  await writeFile('sprite-test-desktop.png',Buffer.from(desktop.data,'base64'));
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await sleep(300);
  const mobile=await send('Page.captureScreenshot',{format:'png'});
  await writeFile('sprite-test-mobile.png',Buffer.from(mobile.data,'base64'));
  await send('Emulation.setTouchEmulationEnabled',{enabled:true});
  await evaluate(`document.getElementById('play').click()`);
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:110,y:340}]});
  await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:110,y:280}]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await sleep(120);
  if(!(await evaluate(`document.getElementById('frame-number').textContent`)).startsWith('JUMP'))throw Error('Mobile swipe did not jump');
  const mobilePlay=await send('Page.captureScreenshot',{format:'png'});
  await writeFile('sprite-test-mobile-play.png',Buffer.from(mobilePlay.data,'base64'));
  if(errors.length)throw Error(JSON.stringify(errors));
  console.log('Browser QA passed: four previews, three moves, obstacle clearance, pause, mobile swipe, and screenshots.');
} finally {socket.close();await fetch('http://127.0.0.1:9222/json/close/'+target.id);}
