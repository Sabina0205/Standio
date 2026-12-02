import {useEffect,useState} from 'react';

/** Keep incomplete typing local, so entering e.g. 50 does not clamp its first digit to 20. */
export function PointHeightInput({value,onChange}:{value?:number;onChange:(value:number|undefined)=>void}){
 const [draft,setDraft]=useState(value===undefined?'':String(value));
 useEffect(()=>setDraft(value===undefined?'':String(value)),[value]);
 return <input aria-label="Výška kontrolného bodu (mm)" type="number" min="20" max="160" placeholder="Automaticky (36 mm pri fotkách)" value={draft} onChange={e=>{const raw=e.target.value;setDraft(raw);if(raw===''){onChange(undefined);return}const number=Number(raw);if(Number.isFinite(number)&&number>=20&&number<=160)onChange(number)}} onBlur={()=>{if(draft==='')return;const number=Math.max(20,Math.min(160,Number(draft)||36));setDraft(String(number));onChange(number)}}/>;
}
