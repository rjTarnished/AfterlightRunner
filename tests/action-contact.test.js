import test from 'node:test';
import assert from 'node:assert/strict';
import {actionContact,alignContact} from '../src/action-contact.js';
test('gripping poses put their calibrated hand on the actual ledge at any camera height',()=>{
 for(const key of ['hang','climb','slowClimb'])for(let frame=0;frame<4;frame++){
  const run={traversal:{face:{x:5500,h:285},t:.4,startY:0}};
  const contact=actionContact(run,key,frame);assert.ok(contact);
  for(const ground of [400,700]){const result=alignContact({x:195,y:600},{x:.5,y:1},180,260,.45,.45,contact,{px:195,scroll:5484,ground});assert.ok(Math.abs(result.contact.actualX-result.contact.targetX)<1e-8);assert.ok(Math.abs(result.contact.actualY-result.contact.targetY)<1e-8);}
 }
});
test('hands release at the end of a climb and hand vaults target the box top',()=>{
 assert.equal(actionContact({traversal:{face:{x:3400,h:108},t:.98}},'climb',5),null);
 const c=actionContact({vault:{target:{x:450,w:70,h:48,base:108}}},'handVault',1);assert.equal(c.y,156);assert.equal(c.x,464);
});
test('stumble support travels across the box rather than hovering above its top',()=>{
 const run={roll:{target:{x:450,w:70,h:48,base:0},t:.35}};
 const a=actionContact(run,'boxRoll',2);run.roll.t=.65;const b=actionContact(run,'boxRoll',3);
 assert.equal(a.y,48);assert.equal(b.y,48);assert.ok(b.x>a.x);assert.ok(a.x>=450&&b.x<=520);
});
