/** Fit at most two images per row; wide or mismatched images receive their own row. */
export function comparisonLayout(ratios:number[],width:number,cap:number){
 const gap=3,border=4,available=Math.max(border+1,width),height=Math.max(1,cap-border);
 const sizes:{width:number;height:number;row:number}[]=[];let rowIndex=0;
 for(let i=0;i<ratios.length;){
  const first=Math.max(.01,ratios[i]),second=ratios[i+1];
  const pairHeight=second?(available-gap-2*border)/(first+second):0;
  const pair=!!second&&pairHeight>=height*.65&&Math.min(first,second)*pairHeight>=Math.min(96,available*.3);
  const row=pair?[first,second]:[first];
  const h=Math.min(height,(available-(row.length-1)*gap-row.length*border)/row.reduce((a,b)=>a+b,0));
  row.forEach(r=>sizes.push({width:r*Math.max(1,h)+border,height:Math.max(1,h)+border,row:rowIndex}));i+=row.length;rowIndex++;
 }
 return sizes;
}
