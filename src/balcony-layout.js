// Measured floor positions on the unchanged 1774x887 city panorama.
export const BALCONIES=[
 {x:95,y:574,kind:'smoke',frame:0,left:52,right:151},
 {x:407,y:552,kind:'water',frame:1,left:357,right:456},
 {x:763,y:622,kind:'watch',frame:2,left:718,right:816},
 {x:977,y:354,kind:'water',frame:4,left:930,right:1026},
 {x:1275,y:436,kind:'watch',frame:5,left:1228,right:1324},
 {x:1559,y:620,kind:'smoke',frame:3,left:1510,right:1611}
];
export function balconyPosition(place,{index,tileW,offset,scale,top,sourceWidth}){
 const mirrored=Math.abs(index%2)===1;
 return {x:index*tileW-offset+(mirrored?sourceWidth-place.x:place.x)*scale,y:top+place.y*scale,mirrored};
}
