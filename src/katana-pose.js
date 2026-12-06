import {KATANA_WINDUP,KATANA_DASH} from './katana.js';

export const KATANA_CELL=96;
// Cell-space pivots keep the planted shoe at the same world position through the stance.
export const KATANA_POSES=[
 {pivot:[46,88],grip:[38,52],angle:2.98},
 {pivot:[50,88],grip:[44,54],angle:3.02},
 {pivot:[46,88],grip:[47,61],angle:3.03},
 {pivot:[46,87],grip:[35,51],angle:3.03},
 {pivot:[57,87],grip:[29,55],angle:3.04},
 {pivot:[47,87],grip:[32,52],angle:3.02},
];

export function katanaPose(move){
 const {phase,elapsed}=move;
 if(phase==='windup')return {frame:elapsed<.10?0:elapsed<.24?1:2,hidden:false};
 if(phase==='dash')return {frame:3,hidden:elapsed>=KATANA_WINDUP+.023};
 return {frame:elapsed<KATANA_WINDUP+KATANA_DASH+.18?4:5,hidden:false};
}
