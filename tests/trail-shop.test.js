import assert from 'node:assert/strict';
import test from 'node:test';
import {createTrailWallet} from '../src/trail-shop.js';

test('the trail shop persists balance, randomized prices, purchases and equipped style',()=>{
 let data;
 const storage={getItem:()=>data,setItem:(_,value)=>{data=value;}};
 const wallet=createTrailWallet(storage,()=>.4);
 const price=wallet.state.prices.ion;
 assert.equal(wallet.select('ion'),false);
 for(let i=0;i<price+3;i++)wallet.earn();
 assert.equal(wallet.select('unknown'),false);
 assert.equal(wallet.select('ion'),true);
 assert.equal(wallet.state.coins,3);
 const restored=createTrailWallet(storage,()=>.8);
 assert.equal(restored.state.equipped,'ion');
 assert.equal(restored.state.prices.ion,price);
 assert.equal(restored.select('violet'),true);
 assert.equal(restored.select('ion'),true);
 assert.equal(restored.state.coins,3);
});

test('run items are purchased and consumed separately from equipped trails',()=>{
 let data;
 const storage={getItem:()=>data,setItem:(_,value)=>{data=value;}};
 const wallet=createTrailWallet(storage);
 assert.equal(wallet.consume('katana'),false);
 wallet.earn(115);
 assert.equal(wallet.buyGear('heart'),true);
 assert.equal(wallet.buyGear('katana'),true);
 assert.equal(wallet.buyGear('heart'),false);
 const restored=createTrailWallet(storage);
 assert.deepEqual(restored.state.inventory,{heart:1,katana:1});
 assert.equal(restored.consume('heart'),true);
 restored.grantKatana();
 assert.equal(createTrailWallet(storage).state.inventory.katana,2);
 assert.equal(restored.consume('katana'),true);
 assert.equal(restored.consume('katana'),true);
 assert.equal(restored.consume('katana'),false);
 assert.equal(restored.state.coins,0);
});

test('trails and footstep cosmetics can be equipped separately and restored',()=>{
 let data;
 const storage={getItem:()=>data,setItem:(_,value)=>{data=value;}};
 const wallet=createTrailWallet(storage,()=>0);
 assert.equal(wallet.state.equippedSteps,'noSteps');
 wallet.earn(44);
 assert.equal(wallet.select('ion'),true);
 assert.equal(wallet.select('neonSteps'),true);
 assert.equal(wallet.state.coins,0);
 const restored=createTrailWallet(storage,()=>.8);
 assert.equal(restored.state.equipped,'ion');
 assert.equal(restored.state.equippedSteps,'neonSteps');
 assert.equal(restored.select('noSteps'),true);
 assert.equal(restored.state.equipped,'ion');
 assert.equal(restored.select('neonSteps'),true);
 assert.equal(restored.state.coins,0);
});

test('older randomized prices increase once without changing owned items or balance',()=>{
 let data=JSON.stringify({coins:30,owned:['violet','ion'],prices:{ion:16,neonSteps:22},equipped:'ion'});
 const storage={getItem:()=>data,setItem:(_,value)=>{data=value;}};
 const wallet=createTrailWallet(storage);
 assert.equal(wallet.state.prices.ion,26);
 assert.equal(wallet.state.prices.neonSteps,32);
 assert.equal(wallet.state.coins,30);
 assert.equal(wallet.state.equipped,'ion');
 assert.deepEqual(createTrailWallet(storage).state.prices,wallet.state.prices);
});
