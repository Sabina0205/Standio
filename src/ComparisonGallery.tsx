import React,{useEffect,useMemo,useRef,useState} from 'react';
import {groupComparisonPhotos,type Photo} from './model';
import {Picture} from './Picture';
import {comparisonLayout} from './comparison-layout';

export function ComparisonGallery({photos,columns,height=36*96/25.4-8}:{photos:Photo[];columns?:number;height?:number}){
 const grouped=useMemo(()=>groupComparisonPhotos(photos),[photos]);
 const root=useRef<HTMLDivElement>(null);const [sizes,setSizes]=useState<ReturnType<typeof comparisonLayout>>([]);
 useEffect(()=>{
  const el=root.current;if(!el)return;
  const calculate=()=>{
   const images=Array.from(el.querySelectorAll('img')),box=el.getBoundingClientRect();
   if(box.width<=0||box.height<=0)return;
   const ratios=images.map((img,i)=>img.naturalWidth&&img.naturalHeight?(img.naturalWidth/img.naturalHeight)*(grouped[i]?.crop?grouped[i].crop!.width/grouped[i].crop!.height:1):1);
   const next=comparisonLayout(ratios,box.width,box.height,columns);setSizes(old=>JSON.stringify(old)===JSON.stringify(next)?old:next);
  };
  const observer=new ResizeObserver(calculate);observer.observe(el);
  // Regrouping can replace image elements; capture loads on the persistent root.
  el.addEventListener('load',calculate,true);calculate();
  return()=>{observer.disconnect();el.removeEventListener('load',calculate,true)};
 },[grouped,columns,height]);
 const rows:{photo:Photo;size:typeof sizes[number]|undefined}[][]=[];
 grouped.forEach((photo,i)=>(rows[sizes[i]?.row??i]??=[]).push({photo,size:sizes[i]}));
 return <div className="comparison-gallery" ref={root} style={{height}}>{rows.map((row,r)=><div className="comparison-gallery-row" key={r}>{row.map(({photo,size})=><div className="comparison-gallery-item" key={photo.id} style={{width:size?.width||0,height:size?.height||0}}><Picture photo={photo}/></div>)}</div>)}{!grouped.length&&<p className="muted">Bez príkladov</p>}</div>;
}
