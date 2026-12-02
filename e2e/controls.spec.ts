import {test,expect,type Locator} from '@playwright/test';

async function selectWord(field:Locator,start:number,end:number){
 await field.evaluate((el,{start,end})=>{(el as HTMLElement).focus();const nodes:Text[]=[];const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);while(walker.nextNode())nodes.push(walker.currentNode as Text);let offset=0;const range=document.createRange();for(const node of nodes){if(start>=offset&&start<=offset+node.length)range.setStart(node,start-offset);if(end>=offset&&end<=offset+node.length){range.setEnd(node,end-offset);break}offset+=node.length}const selection=getSelection()!;selection.removeAllRanges();selection.addRange(range);el.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}))},{start,end});
}

test('výber farby zostane ovládateľný aj keď natívny dialóg zruší výber v texte',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Nová návodka',exact:false}).click();await page.locator('.step-select').first().click();
 const field=page.getByRole('textbox',{name:'Popis postupu / kontrolné kritériá',exact:true});await field.fill('Prvý druhý tretí');await selectWord(field,5,10);
 const toolbar=field.locator('..').getByRole('group');const picker=toolbar.getByLabel('Farba vybraného textu',{exact:true});
 await expect(toolbar.getByRole('button',{name:'Použiť farbu',exact:true})).toBeEnabled();await picker.focus();
 // Native color dialogs can collapse the DOM selection while the color control owns focus.
 await field.evaluate(el=>getSelection()!.collapse(el.firstChild,0));
 await expect(picker).toBeEnabled();await picker.fill('#0055ff');await expect(picker).toBeFocused();
 await expect(toolbar.getByRole('button',{name:'Použiť farbu',exact:true})).toBeEnabled();await toolbar.getByRole('button',{name:'Použiť farbu',exact:true}).click();
 await expect(field).toHaveText('Prvý druhý tretí');const word=field.locator('font,span').filter({hasText:'druhý'}).last();await expect(word).toHaveCSS('color','rgb(0, 85, 255)');
 await selectWord(field,5,10);await picker.focus();await field.evaluate(el=>getSelection()!.collapse(el.firstChild,0));await picker.fill('#000000');await toolbar.getByRole('button',{name:'Použiť farbu',exact:true}).click();await expect(field.locator('font,span').filter({hasText:'druhý'}).last()).toHaveCSS('color','rgb(0, 0, 0)');
});

test('farba sa nezačína červenou a formátovanie sa zobrazuje pri aktívnom poli',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Nová návodka',exact:false}).click();
 expect(await page.locator('[data-editor-section=header]').getByLabel('Farba vybraného textu',{exact:true}).evaluateAll(els=>els.every(el=>(el as HTMLInputElement).value==='#000000'))).toBe(true);
 const field=page.getByRole('textbox',{name:'Názov návodky',exact:true});const toolbar=field.locator('..').getByRole('group');await expect(toolbar).toBeHidden();await field.focus();await expect(toolbar).toBeVisible();await expect(toolbar.getByLabel('Farba vybraného textu',{exact:true})).toBeEnabled();
});

for(const paperSize of ['A3','A4'])test('fotografie sa zmestia do výšky bodu '+paperSize,async({page})=>{
 await page.goto('/');const sources=await page.evaluate(()=>[[600,400],[200,600],[900,150],[600,400],[200,600]].map(([w,h])=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.toDataURL()}));
 const project={version:1,id:'height-'+paperSize,paperSize,maxPages:1,product:'A',process:'B',revision:'01',author:'C',date:'2026-12-02',updated:1,steps:[{id:'step',title:'Krok',description:'Popis',rowHeight:36,photoColumns:3,status:'',time:0,photos:sources.map((src,i)=>({id:'photo-'+i,name:'diel-'+i+'.png',src,status:i%2?'NOK':'OK',marks:[]}))}]};
 await page.locator('input[type=file]').first().setInputFiles({name:'body.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});await page.locator('.step-select').first().click();
 await expect(page.getByLabel('Výška kontrolného bodu (mm)',{exact:true})).toHaveValue('36');await page.getByLabel('Výška kontrolného bodu (mm)',{exact:true}).fill('');await page.getByLabel('Výška kontrolného bodu (mm)',{exact:true}).pressSequentially('50');await expect(page.getByLabel('Výška kontrolného bodu (mm)',{exact:true})).toHaveValue('50');await page.getByLabel('Fotografie vedľa seba',{exact:true}).selectOption('2');
 const preview=page.locator('.point-comparison-preview .comparison-gallery');await expect(preview.locator('.picture')).toHaveCount(5);
 await page.getByRole('button',{name:'Náhľad '+paperSize,exact:true}).click();const document=page.locator('.preview-area .document-pages');await expect(document).toHaveAttribute('data-ready','true');await expect(document).toHaveAttribute('data-fits','true');
 const check=async()=>{const row=document.locator('.instruction-table>tbody>tr').first();const bounds=(await row.boundingBox())!;expect(bounds.height).toBeCloseTo(50*96/25.4,0);const gallery=row.locator('.comparison-gallery');const area=(await gallery.boundingBox())!;const photos=await gallery.locator('.picture').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect(),img=el.querySelector('img')!;return{x:r.x,y:r.y,w:r.width,h:r.height,ratio:img.naturalWidth/img.naturalHeight}}));for(const p of photos){expect(p.x).toBeGreaterThanOrEqual(area.x-1);expect(p.y).toBeGreaterThanOrEqual(area.y-1);expect(p.x+p.w).toBeLessThanOrEqual(area.x+area.width+1);expect(p.y+p.h).toBeLessThanOrEqual(area.y+area.height+1);expect((p.w-4)/(p.h-4)).toBeCloseTo(p.ratio,1)}};
 await check();await page.emulateMedia({media:'print'});await check();await page.emulateMedia({media:'screen'});await document.locator('.paper').first().screenshot({path:'test-results/point-height-'+paperSize+'.png'});
 await page.getByRole('button',{name:'Editor návodky',exact:true}).click();await page.locator('.step-select').first().click();await page.getByLabel('Výška kontrolného bodu (mm)',{exact:true}).fill('30');await page.getByRole('button',{name:'Náhľad '+paperSize,exact:true}).click();await expect(document).toHaveAttribute('data-ready','true');expect((await document.locator('.instruction-table>tbody>tr').first().boundingBox())!.height).toBeCloseTo(30*96/25.4,0);await page.getByRole('button',{name:'Editor návodky',exact:true}).click();await page.locator('.step-select').first().click();await page.getByRole('textbox',{name:'Popis postupu / kontrolné kritériá',exact:true}).fill(Array.from({length:14},(_,i)=>'Kontrola '+i).join('\n'));await page.getByRole('button',{name:'Náhľad '+paperSize,exact:true}).click();await expect(document).toHaveAttribute('data-ready','true');const expanded=(await document.locator('.instruction-table>tbody>tr').first().boundingBox())!;expect(expanded.height).toBeGreaterThan(30*96/25.4);const expandedGallery=(await document.locator('.comparison-gallery').first().boundingBox())!;expect(expandedGallery.height).toBeGreaterThan(30*96/25.4-8);expect(expandedGallery.y+expandedGallery.height).toBeLessThan(expanded.y+expanded.height+1);
});
