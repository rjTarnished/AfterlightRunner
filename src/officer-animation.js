import {OFFICER_ENTRY, OFFICER_NOTICE, OFFICER_STRIKE} from './officers.js';
const clamp=v=>Math.max(0,Math.min(1,v));
export const OFFICER_FALL_TIME=.52;
export const OFFICER_COLLAPSE_CELL=80;
export const OFFICER_COLLAPSE_ANCHORS=[[43,71],[42,71],[44,71],[43,68],[46,69],[46,68]];
const COLLAPSE_STOPS=[0,.07,.15,.25,.40,.49];
export function officerCollapseFrame(elapsed){return COLLAPSE_STOPS.findLastIndex(start=>elapsed>=start);}
export function officerPose(officer,runnerX){
 const progress=clamp((OFFICER_NOTICE-(officer.x-runnerX))/(OFFICER_NOTICE-OFFICER_STRIKE));
 if(officer.phase==='down'){
  const stops=[0,.09,.19,.30,.42,.52],frame=Math.max(0,stops.filter(t=>officer.elapsed>=t).length-1);
  return {clip:'down',frame,fall:clamp(officer.elapsed/OFFICER_FALL_TIME),progress};
 }
 if(officer.phase==='windup')return {clip:'attack',frame:progress<.08?0:progress<.4?1:progress<.82?2:3,fall:0,progress};
 if(officer.phase==='hit')return {clip:'attack',frame:officer.elapsed<.1?3:officer.elapsed<.26?4:5,fall:0,progress:1};
 if(officer.phase==='passed'&&officer.elapsed<.34)return {clip:'attack',frame:officer.elapsed<.14?4:5,fall:0,progress:1};
 return {clip:'ready',frame:Math.floor(officer.elapsed*7)%6,fall:0,progress};
}

export function batOfficerFrame(officer, runnerX, progress) {
 if (officer.phase === 'arriving') {
  const remaining = Math.max(0, 1 - officer.elapsed / OFFICER_ENTRY);
  const distance = 220 * (1 - remaining ** 2);
  return remaining < 0.24 ? 0 : 10 + Math.floor(distance / 25) % 4;
 }
 if (officer.phase === 'windup') {
  const distance = officer.x - runnerX;
  if (distance <= OFFICER_STRIKE) return distance > 6 ? 5 : distance > -24 ? 6 : 7;
  return progress < 0.2 ? 1 : progress < 0.5 ? 2 : progress < 0.82 ? 3 : 4;
 }
 if (officer.phase === 'hit') {
  if (officer.elapsed < 0.055) return 5;
  if (officer.elapsed < 0.13) return 6;
  if (officer.elapsed < 0.23) return 7;
  if (officer.elapsed < 0.34) return 8;
  return officer.elapsed < 0.48 ? 9 : 0;
 }
 if (officer.phase === 'passed') {
  return officer.elapsed < 0.08 ? 7 : officer.elapsed < 0.19 ? 8 : officer.elapsed < 0.33 ? 9 : 0;
 }
 if (officer.phase === 'down') return officer.elapsed < 0.085 ? 14 : officer.elapsed < 0.195 ? 15 : 16;
 return 0;
}
