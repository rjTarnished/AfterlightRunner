// Measured gutters and runner pivots for the shoulder-flip sheet.
// Both bodies stay together; the lower row has a different painted floor baseline.
export function judoLayout(width,height){
 const sx=width/1774,sy=height/887,rows=[[0,354.8,709.6,1064.4,1419.2,1774],[0,340,697,1046,1402,1774]];
 const roots=[112,510,875,1256,1623,227.5,608.5,947,1315,1688];
 return roots.map((root,i)=>{const row=Math.floor(i/5),col=i%5,x=rows[row][col],w=rows[row][col+1]-x;return {x:x*sx,y:row*443.5*sy,w:w*sx,h:443.5*sy,anchor:{x:(root-x)/w,y:row?(838-443.5)/443.5:433/443.5}};});
}
