import {useEffect,useRef,useState} from 'react';
import {type Photo} from './model';
import {Picture} from './Picture';
import {positionLayout} from './position-layout';

export function PositionGallery({photos,height=36*96/25.4-8}:{photos:Photo[];height?:number}){
 const root=useRef<HTMLDivElement>(null),[sizes,setSizes]=useState<ReturnType<typeof positionLayout>>([]);
 useEffect(()=>{
  const el=root.current;if(!el)return;
  const calculate=()=>{
   const box=el.getBoundingClientRect();if(box.width<=0||box.height<=0)return;
   const ratios=Array.from(el.querySelectorAll('img')).map((img,i)=>img.naturalWidth&&img.naturalHeight?(img.naturalWidth/img.naturalHeight)*(photos[i]?.crop?photos[i].crop!.width/photos[i].crop!.height:1):1);
   const next=positionLayout(ratios,box.width,box.height);setSizes(old=>JSON.stringify(old)===JSON.stringify(next)?old:next);
  };
  const observer=new ResizeObserver(calculate);observer.observe(el);
  el.addEventListener('load',calculate,true);calculate();
  return()=>{observer.disconnect();el.removeEventListener('load',calculate,true)};
 },[photos,height]);
 return <div className="position-photos position-gallery" ref={root} style={{height}}>{photos.map((photo,i)=><div className="position-gallery-item" key={photo.id} style={sizes[i]||{width:0,height:0}}><Picture photo={photo}/></div>)}</div>;
}
