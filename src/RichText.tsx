import React,{createContext,useContext,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {textParts,type TextFormat} from './rich-text';

export const RichTextDisabled=createContext(false);
export function RichText({text,formats}:{text:string;formats?:TextFormat[]}){return <>{textParts(text,formats).map((part,i)=><span key={i} style={{fontWeight:part.bold===undefined?undefined:part.bold?700:400,color:part.color}}>{part.text}</span>)}</>}
const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function html(text:string,formats?:TextFormat[]){return textParts(text,formats).map(p=>`<span style="${p.bold===undefined?'':`font-weight:${p.bold?700:400};`}${p.color?`color:${p.color};`:''}">${escape(p.text)}</span>`).join('')}
function hex(color:string){if(/^#[0-9a-f]{6}$/i.test(color))return color.toLowerCase();const rgb=/^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)$/.exec(color);return rgb?'#'+rgb.slice(1).map(n=>Number(n).toString(16).padStart(2,'0')).join(''):undefined}
// Read only text, bold and color from browser editing commands; never persist pasted HTML.
function read(root:HTMLElement){
 let text='';const formats:TextFormat[]=[];
 const block=(node:Node|null)=>node instanceof HTMLElement&&['DIV','P'].includes(node.tagName);
 const trailing=(node:Node)=>{let current:Node|null=node;while(current&&current!==root){if(current.nextSibling)return false;current=current.parentNode}return true};
 const append=(value:string,style:{bold?:boolean;color?:string})=>{const start=text.length;text+=value;if(value&&(style.bold!==undefined||style.color)){const last=formats.at(-1);if(last&&last.end===start&&last.bold===style.bold&&last.color===style.color)last.end=text.length;else formats.push({start,end:text.length,...style})}};
 const visit=(node:Node,style:{bold?:boolean;color?:string})=>{
  if(node.nodeType===Node.TEXT_NODE){append(node.textContent||'',style);return}
  if(!(node instanceof HTMLElement))return;
  if(node.tagName==='BR'){if(!(block(node.parentNode)&&node.parentNode!.childNodes.length===1)&&!trailing(node))append('\n',style);return}
  const next={...style};if(['B','STRONG'].includes(node.tagName))next.bold=true;
  if(node.style.fontWeight)next.bold=node.style.fontWeight==='bold'||Number(node.style.fontWeight)>=600;
  const color=hex(node.style.color||node.getAttribute('color')||'');if(color)next.color=color;
  children(node,next);
 };
 const children=(parent:HTMLElement,style:{bold?:boolean;color?:string})=>parent.childNodes.forEach((child,i)=>{if(i>0&&(block(child)||block(child.previousSibling)))append('\n',style);visit(child,style)});
 children(root,{});return{text,formats};
}

export function RichTextEditor({label,value,formats,onChange,multiline=false,placeholder,maxLength,baseBold=false,baseColor}:{label:string;value:string;formats?:TextFormat[];onChange:(text:string,formats:TextFormat[])=>void;multiline?:boolean;placeholder?:string;maxLength?:number;baseBold?:boolean;baseColor?:string}){
 const disabled=useContext(RichTextDisabled),root=useRef<HTMLDivElement>(null),range=useRef<Range|null>(null),last=useRef(''),toolbarActive=useRef(false);
 const [color,setColor]=useState(baseColor||'#000000'),[selected,setSelected]=useState(false),[bold,setBold]=useState(false);
 useLayoutEffect(()=>{const el=root.current;if(!el)return;const data=JSON.stringify([value,formats||[]]);if(data!==last.current){el.innerHTML=html(value,formats);last.current=data;range.current=null;setSelected(false)}},[value,formats]);
 const remember=()=>{const sel=window.getSelection(),el=root.current;
  // Keep the text bookmark when a native color dialog collapses selection outside the editor.
  if(toolbarActive.current||document.activeElement!==el)return;
  if(sel?.rangeCount&&el?.contains(sel.anchorNode)&&el.contains(sel.focusNode)){range.current=sel.getRangeAt(0).cloneRange();setSelected(!sel.isCollapsed);setBold(document.queryCommandState('bold'));if(!sel.isCollapsed){const current=hex(document.queryCommandValue('foreColor'));if(current)setColor(current)}}};
 useEffect(()=>{document.addEventListener('selectionchange',remember);return()=>document.removeEventListener('selectionchange',remember)},[]);
 const emit=()=>{if(disabled||!root.current)return;toolbarActive.current=false;const next=read(root.current);last.current=JSON.stringify([next.text,next.formats]);onChange(next.text,next.formats);remember()};
 const restore=()=>{const el=root.current,r=range.current;if(disabled||!el||!r||r.collapsed||!el.contains(r.commonAncestorContainer))return false;toolbarActive.current=false;el.focus();const sel=window.getSelection();sel?.removeAllRanges();sel?.addRange(r);return true};
 // Native editing commands preserve the browser's undo history and the current selection.
 const format=(command:string,arg?:string)=>{if(!restore())return;document.execCommand(command,false,arg);emit()};
 const insert=(text:string)=>{if(disabled)return;const el=root.current!,sel=window.getSelection();let next=multiline?text.replaceAll('\r',''):text.replace(/[\r\n]+/g,' ');if(maxLength){const selectedLength=sel?.toString().length||0;next=next.slice(0,Math.max(0,maxLength-value.length+selectedLength))}el.focus();document.execCommand('insertText',false,next);emit()};
 return <div className="rich-text-field"><div ref={root} role="textbox" aria-label={label} aria-multiline={multiline} aria-disabled={disabled} aria-readonly={disabled} contentEditable={!disabled} suppressContentEditableWarning tabIndex={disabled?-1:0} style={{fontWeight:baseBold?700:400,color:baseColor}} className={'rich-text-editor'+(multiline?' multiline':'')} data-placeholder={placeholder} onInput={emit} onMouseUp={()=>{toolbarActive.current=false;remember()}} onKeyUp={remember} onPointerDown={()=>{toolbarActive.current=false}} onBlur={()=>{toolbarActive.current=true}} onPaste={e=>{e.preventDefault();insert(e.clipboardData.getData('text/plain'))}} onDrop={e=>e.preventDefault()} onBeforeInput={e=>{if(maxLength&&(e.nativeEvent as InputEvent).inputType==='insertText'&&value.length-(window.getSelection()?.toString().length||0)>=maxLength)e.preventDefault()}} onKeyDown={e=>{toolbarActive.current=false;if(e.key==='Enter'){e.preventDefault();if(multiline)insert('\n')}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='b'){e.preventDefault();remember();format('bold')}}}/><div className="rich-text-toolbar" onPointerDownCapture={()=>{toolbarActive.current=true}} onFocusCapture={()=>{toolbarActive.current=true}} role="group" aria-label="Formátovanie textu"><button type="button" title="Označte slovo a zapnite alebo vypnite tučné písmo (Ctrl+B)" aria-label="Tučné písmo" aria-pressed={bold} disabled={disabled||!selected} onMouseDown={e=>e.preventDefault()} onClick={()=>format('bold')}><b>B</b></button><input type="color" aria-label="Farba vybraného textu" title="Vyberte farbu a použite ju tlačidlom A" disabled={disabled} value={color} onChange={e=>setColor(e.target.value)}/><button type="button" aria-label="Použiť farbu" title="Použiť zvolenú farbu na vybraný text" disabled={disabled||!selected} onMouseDown={e=>e.preventDefault()} onClick={()=>format('foreColor',color)}><span style={{color,fontWeight:700}}>A</span></button><button type="button" aria-label="Zrušiť formátovanie" disabled={disabled||!selected} onMouseDown={e=>e.preventDefault()} onClick={()=>format('removeFormat')}>Zrušiť štýl</button></div></div>;
}
