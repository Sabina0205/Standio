export type ComparisonSize={width:number;height:number;row:number};
/** Fit the entire gallery into the point's available width AND height. */
export function comparisonLayout(ratios:number[],width:number,height:number,columns?:number):ComparisonSize[]{
 if(!ratios.length)return [];
 const gap=3,border=4,available=Math.max(5,width),budget=Math.max(5,height);
 const arrange=(count:number)=>{
  const rows=Math.ceil(ratios.length/count),rowHeight=(budget-(rows-1)*gap)/rows;
  const sizes:ComparisonSize[]=[];
  for(let start=0,row=0;start<ratios.length;start+=count,row++){
   const group=ratios.slice(start,start+count).map(r=>Math.max(.01,r));
   const h=Math.max(.1,Math.min(rowHeight-border,(available-(group.length-1)*gap-group.length*border)/group.reduce((a,b)=>a+b,0)));
   group.forEach(r=>sizes.push({width:r*h+border,height:h+border,row}));
  }
  return sizes;
 };
 if(columns)return arrange(Math.max(1,Math.min(6,columns)));
 let best:ComparisonSize[]=[],score=-1,area=-1;
 for(let count=1;count<=Math.min(6,ratios.length);count++){
  const candidate=arrange(count);
  const minimum=Math.min(...candidate.map(s=>Math.min(s.width-border,s.height-border)));
  const total=candidate.reduce((sum,s)=>sum+(s.width-border)*(s.height-border),0);
  if(minimum>score+.01||(Math.abs(minimum-score)<=.01&&total>area)){best=candidate;score=minimum;area=total}
 }
 return best;
}
