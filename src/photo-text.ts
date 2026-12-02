import type {Photo} from './model';
import {textParts,type TextFormat} from './rich-text';
export type PhotoCrop={x:number;y:number;width:number;height:number};
export const fullCrop:PhotoCrop={x:0,y:0,width:100,height:100};
export function validateCrop(crop:Photo['crop']){if(crop===undefined)return;if(!crop||!['x','y','width','height'].every(k=>Number.isFinite(crop[k as keyof PhotoCrop]))||crop.x<0||crop.y<0||crop.width<1||crop.height<1||crop.x+crop.width>100.00001||crop.y+crop.height>100.00001)throw Error('Neplatný orez fotografie.');}
export function cropFromPoints(a:{x:number;y:number},b:{x:number;y:number}):PhotoCrop{return{x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.abs(a.x-b.x),height:Math.abs(a.y-b.y)}}
let context:CanvasRenderingContext2D|null=null;
function measure(text:string,size:number,bold:boolean){if(typeof document!=='undefined'){context||=document.createElement('canvas').getContext('2d');if(context){context.font=(bold?'bold ':'')+size+'px Arial';return context.measureText(text).width}}return text.length*size*.6}
export function layoutAnnotationText(text:string,width:number,height:number,requestedSize:number,bold=false,formats:TextFormat[]=[]){
 const slice=(start:number,end:number)=>formats.filter(f=>f.start<end&&f.end>start).map(f=>({...f,start:Math.max(start,f.start)-start,end:Math.min(end,f.end)-start}));
 const measureRange=(start:number,end:number,size:number)=>textParts(text.slice(start,end),slice(start,end)).reduce((sum,p)=>sum+measure(p.text,size,p.bold??bold),0);
 const wrap=(size:number)=>{
  const ranges:{start:number;end:number}[]=[];let offset=0;
  for(const paragraph of text.split('\n')){
   const limit=offset+paragraph.length;if(!paragraph)ranges.push({start:offset,end:offset});
   let start=offset;
   while(start<limit){let end=start,lastSpace=-1;
    while(end<limit){const next=end+String.fromCodePoint(text.codePointAt(end)!).length;if(end>start&&measureRange(start,next,size)>width)break;end=next;if(/\s/.test(text[end-1]))lastSpace=end}
    if(end<limit&&lastSpace>start)end=lastSpace;
    ranges.push({start,end});start=end;
   }
   offset=limit+1;
  }
  return ranges;
 };
 let size=requestedSize,ranges=wrap(size);while(size>8&&ranges.length*size*1.2>height){size=Math.max(8,size-1);ranges=wrap(size)}
 return{lines:ranges.map(r=>text.slice(r.start,r.end)),formats:ranges.map(r=>slice(r.start,r.end)),size,fits:width>0&&height>0&&ranges.length*size*1.2<=height};
}
