import {drawTrailSegment,TRAIL_STYLES} from './trail-styles.js';
import {drawStepBurst,STEP_STYLES} from './step-effects.js';

const SHOP_KEY='afterlight-trail-shop';
const PRICE_VERSION=2,COSMETIC_MIN=22,COSMETIC_MAX=46;
const cosmetics={...TRAIL_STYLES,...STEP_STYLES};
const free=id=>id==='violet'||id==='noSteps';
const gear={
 heart:{name:'Extra Heart',price:35,description:'Adds one heart for your next run.'},
 katana:{name:'Katana Charge',price:80,description:'Dash through an officer and recover one heart. Press K or tap the Katana button.'},
};

export function createTrailWallet(storage,random=Math.random){
 let saved;
 try{saved=JSON.parse(storage?.getItem(SHOP_KEY));}catch{}
 const coins=Number.isSafeInteger(saved?.coins)&&saved.coins>0?saved.coins:0;
 const savedOwned=Array.isArray(saved?.owned)?saved.owned:[];
 const owned=Object.keys(cosmetics).filter(id=>free(id)||savedOwned.includes(id));
 const prices=Object.fromEntries(Object.keys(cosmetics).filter(id=>!free(id)).map(id=>{
  const previous=saved?.prices?.[id];
  const price=Number.isSafeInteger(previous)?previous+(saved.priceVersion===PRICE_VERSION?0:10):0;
  return [id,price>=COSMETIC_MIN&&price<=COSMETIC_MAX?price:
   COSMETIC_MIN+Math.floor(random()*(COSMETIC_MAX-COSMETIC_MIN+1))];
 }));
 const inventory=Object.fromEntries(Object.keys(gear).map(id=>{
  const count=saved?.inventory?.[id];
  return [id,Number.isSafeInteger(count)&&count>0?count:0];
 }));
 const equipped=owned.includes(saved?.equipped)&&Object.hasOwn(TRAIL_STYLES,saved.equipped)?saved.equipped:'violet';
 const equippedSteps=owned.includes(saved?.equippedSteps)&&Object.hasOwn(STEP_STYLES,saved.equippedSteps)?saved.equippedSteps:'noSteps';
 const state={coins,owned,prices,priceVersion:PRICE_VERSION,inventory,equipped,equippedSteps};
 function save(){try{storage?.setItem(SHOP_KEY,JSON.stringify(state));}catch{}}
 save();
 return {
  state,
  earn(amount=1){state.coins+=amount;save();},
  grantKatana(){inventory.katana++;save();},
  buyGear(id){
   if(!Object.hasOwn(gear,id)||inventory[id]>=99||state.coins<gear[id].price)return false;
   state.coins-=gear[id].price;inventory[id]++;save();return true;
  },
  consume(id){
   if(!Object.hasOwn(gear,id)||inventory[id]<=0)return false;
   inventory[id]--;save();return true;
  },
  select(id){
   if(!Object.hasOwn(cosmetics,id))return false;
   if(!state.owned.includes(id)){
    if(state.coins<prices[id])return false;
    state.coins-=prices[id];
    state.owned.push(id);
   }
   if(Object.hasOwn(STEP_STYLES,id))state.equippedSteps=id;
   else state.equipped=id;
   save();return true;
  },
 };
}

export function mountTrailShop(dialog,wallet){
 const {state}=wallet;
 const open=document.getElementById('shop-open');
 const groups={
  trails:{list:dialog.querySelector('.trail-options'),entries:TRAIL_STYLES},
  steps:{list:dialog.querySelector('.step-options'),entries:STEP_STYLES},
  items:{list:dialog.querySelector('.gear-options'),entries:gear},
 };
 const tabs=[...dialog.querySelectorAll('[data-shop-category]')];
 const buy=document.getElementById('trail-buy'),canvas=dialog.querySelector('canvas');
 const description=dialog.querySelector('.shop-description');
 const ctx=canvas.getContext('2d');
 let category='trails',selected=state.equipped,frame=0;
 const buttons=Object.values(groups).flatMap(({list,entries})=>Object.entries(entries).map(([id,entry])=>{
  const button=document.createElement('button');
  button.type='button';button.textContent=entry.name;
  button.addEventListener('click',()=>{selected=id;refresh();});
  list.append(button);
  return {id,button};
 }));
 function chooseCategory(next){
  category=next;
  selected=next==='trails'?state.equipped:next==='steps'?state.equippedSteps:'heart';
  for(const [id,{list}] of Object.entries(groups))list.hidden=id!==next;
  for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.shopCategory===next));
  refresh();
 }
 for(const tab of tabs)tab.addEventListener('click',()=>chooseCategory(tab.dataset.shopCategory));
 function refresh(){
  document.getElementById('shop-balance').textContent=state.coins;
  buttons.forEach(({id,button})=>button.setAttribute('aria-pressed',String(id===selected)));
  const item=gear[selected];
  canvas.hidden=!!item;
  description.hidden=!item;
  if(item){
   description.textContent=`${item.description} Owned: ${state.inventory[selected]}.`;
   buy.textContent=`Buy for ${item.price}`;
   buy.disabled=state.coins<item.price||state.inventory[selected]>=99;
   return;
  }
  const owned=state.owned.includes(selected),equipped=state.equipped===selected||state.equippedSteps===selected;
  buy.textContent=equipped?'Equipped':owned?'Equip':`Buy for ${state.prices[selected]}`;
  buy.disabled=equipped||(!owned&&state.coins<state.prices[selected]);
 }
 function draw(time){
  frame=requestAnimationFrame(draw);
  if(canvas.hidden)return;
  ctx.globalAlpha=1;ctx.clearRect(0,0,canvas.width,canvas.height);
  if(category==='steps'){
   drawStepPreview(ctx,STEP_STYLES[selected],time);
   return;
  }
  const style=TRAIL_STYLES[selected],stroke=(x,y,toX,toY,color,width,alpha)=>{
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(toX,toY);
   ctx.strokeStyle=`#${color.toString(16).padStart(6,'0')}`;ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.stroke();
  };
  const curve=x=>40+12*Math.sin(x*.027-time/330)+5*Math.sin(x*.051-time/180);
  for(let i=1;i<=56;i++){
   const x=10+i*5.2;
   drawTrailSegment(stroke,style,x-5.2,curve(x-5.2),x,curve(x),i/56,false,i);
  }
  ctx.globalAlpha=1;ctx.fillStyle='#e8fff2';ctx.fillRect(300,Math.round(curve(301.2))-3,7,7);
 }
 open.addEventListener('click',()=>{chooseCategory('trails');dialog.showModal();frame=requestAnimationFrame(draw);});
 buy.addEventListener('click',()=>{if(gear[selected])wallet.buyGear(selected);else wallet.select(selected);refresh();});
 dialog.addEventListener('close',()=>{cancelAnimationFrame(frame);open.focus();});
}

function drawStepPreview(ctx,style,time){
 const fill=(x,y,w,h,color,alpha)=>{
  ctx.globalAlpha=alpha;ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(x,y,w,h);
 };
 fill(14,54,292,2,0x385664,1);
 for(let i=0;i<5;i++){
  const age=time/1000%1.25+i*.25,phase=age%1.25;
  const x=290-phase*205;
  drawStepBurst(fill,style,x,55,phase,Math.floor(time/1250)+i);
  fill(Math.round(x)-4,51,8,2,0x86afaa,Math.max(0,1-phase));
 }
 ctx.globalAlpha=1;
}
