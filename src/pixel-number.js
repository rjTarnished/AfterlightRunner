const digits = [
 '111 101 101 101 111','010 110 010 010 111','111 001 111 100 111',
 '111 001 111 001 111','101 101 111 001 001','111 100 111 001 111',
 '111 100 111 101 111','111 001 010 010 010','111 101 111 101 111',
 '111 101 111 001 111',
].map(digit=>digit.split(' '));

export function updatePixelNumber(output,canvas,value,color){
 const text=String(value);
 if(output.textContent===text&&canvas.dataset.value===text)return;
 output.textContent=text;
 canvas.dataset.value=text;
 canvas.width=text.length*4;
 canvas.style.width=text.length*12+'px';
 const context=canvas.getContext('2d');
 context.fillStyle='#101724';
 [...text].forEach((symbol,i)=>digits[symbol].forEach((row,y)=>[...row].forEach((pixel,x)=>{
  if(pixel==='1')context.fillRect(i*4+x+1,y+1,1,1);
 })));
 context.fillStyle=color;
 [...text].forEach((symbol,i)=>digits[symbol].forEach((row,y)=>[...row].forEach((pixel,x)=>{
  if(pixel==='1')context.fillRect(i*4+x,y,1,1);
 })));
}
