import test from 'node:test';
import assert from 'node:assert/strict';
import {batOfficerFrame,officerPose,OFFICER_FALL_TIME} from '../src/officer-animation.js';
import {OFFICER_STRIKE} from '../src/officers.js';
test('standing guard cycles six poses and windup holds overhead anticipation until the swing',()=>{
 const e={x:750,phase:'ready',elapsed:0};assert.equal(officerPose(e,100).clip,'ready');
 const frames=new Set();for(let i=0;i<6;i++){e.elapsed=(i+.1)/7;frames.add(officerPose(e,100).frame);}assert.equal(frames.size,6);
 e.phase='windup';assert.equal(officerPose(e,530).frame,0);assert.equal(officerPose(e,560).frame,1);assert.equal(officerPose(e,650).frame,2);assert.equal(officerPose(e,715).frame,3);
 e.phase='hit';e.elapsed=0;assert.equal(officerPose(e,720).frame,3);e.elapsed=.12;assert.equal(officerPose(e,720).frame,4);e.elapsed=.3;assert.equal(officerPose(e,720).frame,5);
});
test('a swept officer articulates through six collapse poses then holds the grounded final frame',()=>{
 const e={x:750,phase:'down',elapsed:0},frames=[];
 for(const elapsed of [0,.1,.2,.31,.43,.53]){e.elapsed=elapsed;const p=officerPose(e,700);assert.equal(p.clip,'down');frames.push(p.frame);}
 assert.deepEqual(frames,[0,1,2,3,4,5]);e.elapsed=3;assert.equal(officerPose(e,1100).frame,5);assert.equal(officerPose(e,1100).fall,1);assert.equal(OFFICER_FALL_TIME,.52);
 const frozen=officerPose(e,1100);assert.deepEqual(officerPose(e,1100),frozen);
});

test('the redrawn baton pose stays raised until contact and follows through after a miss',()=>{
 const officer={x:750,phase:'windup',elapsed:.5};
 const contact=officer.x-OFFICER_STRIKE;
 function frame(x){return batOfficerFrame(officer,x,officerPose(officer,x).progress);}
 assert.equal(frame(contact-1),4);
 assert.equal(frame(contact),5);
 assert.equal(frame(officer.x+10),6);
 officer.phase='hit';officer.elapsed=0;
 assert.equal(frame(contact),5);
 officer.phase='down';officer.elapsed=.2;
 assert.equal(frame(contact),16);
});
