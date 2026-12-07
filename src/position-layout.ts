export type PositionSize={left:number;top:number;width:number;height:number};

/** Fit photos without changing their crop or aspect ratio. Coordinates are in pixels. */
export function positionLayout(ratios:number[],width:number,height:number):PositionSize[]{
 if(!ratios.length)return [];
 const gap=3,border=4,count=ratios.length;
 const columns=count===1?1:count<=4?2:Math.ceil(Math.sqrt(count*width/height));
 const cols=Math.max(1,Math.min(count,columns)),rows=count===2?2:Math.ceil(count/cols);
 const cellWidth=(width-gap*(cols-1))/cols,cellHeight=(height-gap*(rows-1))/rows;
 return ratios.map((ratio,i)=>{
  const column=count===2?i:i%cols,row=count===2?i:Math.floor(i/cols);
  const centeredLast=count===3&&i===2;
  const areaWidth=centeredLast?width:cellWidth;
  const r=Math.max(.01,ratio),h=Math.max(0,Math.min(cellHeight-border,(areaWidth-border)/r));
  const w=r*h+border,photoHeight=h+border;
  let left=column*(cellWidth+gap)+(areaWidth-w)/2,top=row*(cellHeight+gap)+(cellHeight-photoHeight)/2;
  if(count===2){left=i===0?0:width-w;top=i===0?0:height-photoHeight}
  if(count===3){left=centeredLast?(width-w)/2:i===0?0:width-w;top=centeredLast?height-photoHeight:0}
  return {left,top,width:w,height:photoHeight};
 });
}
