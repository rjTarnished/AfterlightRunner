import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun,tick} from '../src/runner.js';
import {referenceClimbPath,REFERENCE_CLIMB_CONTACTS} from '../src/reference-climb.js';
import {actionContact} from '../src/action-contact.js';
test('reference climb pauses for the foot brace, rises continuously and delays crossing the lip',()=>{
 const tr={t:0,startX:5484,startY:0,face:{x:5500,h:285}};let previous=referenceClimbPath(tr);
 for(let i=1;i<=200;i++){tr.t=i/200;const p=referenceClimbPath(tr);assert.ok(p.x>=previous.x&&p.y>=previous.y);assert.ok(p.y>=0&&p.y<=285);assert.ok(p.y-previous.y<8);if(tr.t<=.72)assert.equal(p.x,tr.startX);previous=p;}
 assert.equal(previous.x,5540);assert.equal(previous.y,285);
 tr.t=.2;const braceStart=referenceClimbPath(tr).y;tr.t=.32;assert.ok(referenceClimbPath(tr).y-braceStart<8);
});
test('reference poses anchor the palms before transferring support to the front foot',()=>{
 const r=createRun();r.traversal={t:.5,startY:0,face:{x:5500,h:285}};
 let contact=actionContact(r,'slowClimb',4,{referenceContacts:REFERENCE_CLIMB_CONTACTS});assert.equal(contact.kind,'ledge');assert.equal(contact.y,285);assert.equal(contact.x,5503);
 r.traversal.t=.85;contact=actionContact(r,'slowClimb',8,{referenceContacts:REFERENCE_CLIMB_CONTACTS,feet:[{x:.2,y:.98},{x:.85,y:.96}]});assert.equal(contact.kind,'foot');assert.equal(contact.x,5530);assert.deepEqual(contact.point,[.85,.96]);
 assert.equal(actionContact(r,'slowClimb',9,{referenceContacts:REFERENCE_CLIMB_CONTACTS}),null);
});
test('reference trial reaches the wall top safely while normal runs retain the old path',()=>{
 assert.equal(createRun().referenceClimb,false);
 const r=createRun({terrain:true,referenceClimb:true});r.x=5420;r.next=Infinity;let climbed=false;
 for(let i=0;i<400;i++){tick(r);climbed||=r.traversal?.kind==='slowClimb';assert.ok(r.y>=0);}
 assert.ok(climbed);assert.equal(r.state,'running');assert.equal(r.traversal,null);assert.equal(r.y,285);
});
