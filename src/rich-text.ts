/** Plain strings remain authoritative; optional ranges add presentation without storing HTML. */
export type TextFormat = {start:number;end:number;bold?:boolean;color?:string};
export type TextFormats = Record<string,TextFormat[]>;
export type FormattedFields = {textFormats?:TextFormats};
export function updateFormats(current:TextFormats|undefined,key:string,ranges:TextFormat[]){const next={...current};if(ranges.length)next[key]=ranges;else delete next[key];return Object.keys(next).length?next:undefined}

export function textParts(text:string,formats:TextFormat[]=[]){
 const parts:{text:string;bold?:boolean;color?:string}[]=[];let offset=0;
 for(const f of formats){if(f.start>offset)parts.push({text:text.slice(offset,f.start)});parts.push({text:text.slice(f.start,f.end),bold:f.bold,color:f.color});offset=f.end}
 if(offset<text.length)parts.push({text:text.slice(offset)});return parts;
}
export function validateTextFormats(value:unknown,fields:Record<string,unknown>,allowed:readonly string[]){
 if(value===undefined)return;
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Neplatné formátovanie textu.');
 for(const [key,ranges] of Object.entries(value)){
  if(!allowed.includes(key)||typeof fields[key]!=='string'||!Array.isArray(ranges)||ranges.length>20000)throw Error('Neplatné formátovanie textu.');
  let end=0;for(const f of ranges){if(!f||!Number.isInteger(f.start)||!Number.isInteger(f.end)||f.start<end||f.end<=f.start||f.end>(fields[key] as string).length||(f.bold!==undefined&&typeof f.bold!=='boolean')||(f.color!==undefined&&(typeof f.color!=='string'||!/^#[0-9a-f]{6}$/i.test(f.color)))||(f.bold===undefined&&f.color===undefined))throw Error('Neplatné formátovanie textu.');end=f.end}
 }
}
/** Preserve ranges around a plain-text change, e.g. an edited CSV cell. */
export function rebaseFormats(before:string,after:string,formats:TextFormat[]=[]):TextFormat[]{
 if(before===after)return formats;
 let start=0;while(start<before.length&&start<after.length&&before[start]===after[start])start++;
 let oldEnd=before.length,newEnd=after.length;while(oldEnd>start&&newEnd>start&&before[oldEnd-1]===after[newEnd-1]){oldEnd--;newEnd--}
 const delta=newEnd-oldEnd;
 return formats.flatMap(f=>{
  const left=f.start<start?[{...f,end:Math.min(f.end,start)}]:[];
  const right=f.end>oldEnd?[{...f,start:Math.max(f.start,oldEnd)+delta,end:f.end+delta}]:[];
  return [...left,...right];
 });
}
export function rebaseFields(before:Record<string,unknown>&FormattedFields,after:Record<string,unknown>&FormattedFields){
 if(!after.textFormats)return;
 after.textFormats=Object.fromEntries(Object.entries(after.textFormats).map(([key,ranges])=>[key,rebaseFormats(String(before[key]??''),String(after[key]??''),ranges)]).filter(([,ranges])=>(ranges as TextFormat[]).length));
 if(!Object.keys(after.textFormats||{}).length)delete after.textFormats;
}
