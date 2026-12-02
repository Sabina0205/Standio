import React,{useEffect,useRef,useState} from 'react';
import {type Photo} from './model';
import {Picture} from './Picture';
import {comparisonLayout} from './comparison-layout';
/** Readable rows share the available width without stretching or adding a crop. */
export function ComparisonGallery({photos}:{photos:Photo[]}){
 const root=useRef<HTMLDivElement>(null);const [sizes,S]=useState<ReturnType<typeof comparisonLayout>>([]);
 useEffect(()=>{const el=root.current;if(!el)return;const images=Array.from(el.querySelectorAll('img'));const calculate=()=>{
  const width=el.getBoundingClientRect().width;const cap=parseFloat(getComputedStyle(el).getPropertyValue('--comparison-photo-cap'))||58;
  const ratios=images.map((img,i)=>img.naturalWidth&&img.naturalHeight?(img.naturalWidth/img.naturalHeight)*(photos[i]?.crop?photos[i].crop!.width/photos[i].crop!.height:1):1);
  const next=comparisonLayout(ratios,width,cap*96/25.4);S(old=>JSON.stringify(old)===JSON.stringify(next)?old:next);
 };const densityObserver=new MutationObserver(calculate);const density=el.closest('[data-density]');if(density)densityObserver.observe(density,{attributes:true,attributeFilter:['data-density']});const observer=new ResizeObserver(calculate);observer.observe(el);images.forEach(img=>img.addEventListener('load',calculate));calculate();return()=>{observer.disconnect();densityObserver.disconnect();images.forEach(img=>img.removeEventListener('load',calculate))};},[photos]);
 const rows:Photo[][]=[];photos.forEach((photo,i)=>(rows[sizes[i]?.row??i]??=[]).push(photo));let index=0;
 return <div className="comparison-gallery" ref={root}>{rows.map((row,r)=><div className="comparison-gallery-row" key={r}>{row.map(photo=>{const size=sizes[index++];return <div className="comparison-gallery-item" key={photo.id} style={{width:size?.width||0,height:size?.height||0}}><Picture photo={photo}/></div>})}</div>)}{!photos.length&&<p className="muted">Bez príkladov</p>}</div>;
}
