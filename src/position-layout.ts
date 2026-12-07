export type PositionSize={left:number;top:number;width:number;height:number};

/** Enlarge diagonal photos until the available width or height is used up. */
function diagonalPair(ratios:number[],width:number,height:number):PositionSize[]{
 const gap=3,border=4,units=ratios.map(r=>({width:Math.max(1,r),height:Math.max(1,1/r)}));
 const arrange=(horizontal:boolean)=>{
  const scale=Math.max(0,horizontal
   ?Math.min((width-2*border-gap)/(units[0].width+units[1].width),(height-border-gap)/Math.max(...units.map(u=>u.height)))
   :Math.min((height-2*border-gap)/(units[0].height+units[1].height),(width-border-gap)/Math.max(...units.map(u=>u.width))));
  const lengths=units.map(u=>(horizontal?u.width:u.height)*scale+border);
  const limits=ratios.map(r=>horizontal?r*(height-border-gap)+border:(width-border-gap)/r+border);
  let remaining=(horizontal?width:height)-gap-lengths[0]-lengths[1];
  // If one photo has reached the opposite edge, give the remaining space to the other.
  for(let pass=0;pass<2&&remaining>.01;pass++){
   const growing=lengths.map((length,i)=>limits[i]>length+.01?i:-1).filter(i=>i>=0);
   if(!growing.length)break;
   const share=remaining/growing.length;
   for(const i of growing){const extra=Math.min(share,limits[i]-lengths[i]);lengths[i]+=extra;remaining-=extra}
  }
  return lengths.map((length,i)=>{
   const w=horizontal?length:(length-border)*ratios[i]+border,h=horizontal?(length-border)/ratios[i]+border:length;
   return {left:i===0?0:width-w,top:i===0?0:height-h,width:w,height:h};
  });
 };
 const candidates=[arrange(true),arrange(false)];
 const score=(boxes:PositionSize[])=>Math.min(...boxes.map(b=>Math.min(b.width-border,b.height-border)));
 const area=(boxes:PositionSize[])=>boxes.reduce((sum,b)=>sum+(b.width-border)*(b.height-border),0);
 return candidates.sort((a,b)=>score(b)-score(a)||area(b)-area(a))[0];
}

/** Fit photos without changing their crop or aspect ratio. Coordinates are in pixels. */
export function positionLayout(ratios:number[],width:number,height:number):PositionSize[]{
 if(!ratios.length)return [];
 if(ratios.length===2)return diagonalPair(ratios.map(r=>Math.max(.01,r)),width,height);
 const gap=3,border=4,count=ratios.length;
 const columns=count===1?1:count<=4?2:Math.ceil(Math.sqrt(count*width/height));
 const cols=Math.max(1,Math.min(count,columns)),rows=Math.ceil(count/cols);
 const cellWidth=(width-gap*(cols-1))/cols,cellHeight=(height-gap*(rows-1))/rows;
 return ratios.map((ratio,i)=>{
  const column=i%cols,row=Math.floor(i/cols);
  const centeredLast=count===3&&i===2;
  const areaWidth=centeredLast?width:cellWidth;
  const r=Math.max(.01,ratio),h=Math.max(0,Math.min(cellHeight-border,(areaWidth-border)/r));
  const w=r*h+border,photoHeight=h+border;
  let left=column*(cellWidth+gap)+(areaWidth-w)/2,top=row*(cellHeight+gap)+(cellHeight-photoHeight)/2;
  if(count===3){left=centeredLast?(width-w)/2:i===0?0:width-w;top=centeredLast?height-photoHeight:0}
  return {left,top,width:w,height:photoHeight};
 });
}
