import {test,expect,type Locator} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {importBundle} from '../src/bundle';

async function checkPositions(gallery:Locator,count:number){
 const area=(await gallery.boundingBox())!;
 const boxes=await gallery.locator('.picture').evaluateAll(els=>els.map(el=>{const b=el.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}}));
 expect(boxes).toHaveLength(count);
 for(const b of boxes){expect(b.w).toBeGreaterThan(4);expect(b.h).toBeGreaterThan(4);expect(b.x).toBeGreaterThanOrEqual(area.x-1);expect(b.y).toBeGreaterThanOrEqual(area.y-1);expect(b.x+b.w).toBeLessThanOrEqual(area.x+area.width+1);expect(b.y+b.h).toBeLessThanOrEqual(area.y+area.height+1)}
 if(count===2){expect(boxes[0].x).toBeCloseTo(area.x,0);expect(boxes[0].y).toBeCloseTo(area.y,0);expect(boxes[1].x+boxes[1].w).toBeCloseTo(area.x+area.width,0);expect(boxes[1].y+boxes[1].h).toBeCloseTo(area.y+area.height,0)}
 if(count===3){expect(boxes[0].y).toBeCloseTo(area.y,0);expect(boxes[1].y).toBeCloseTo(area.y,0);expect(boxes[1].x).toBeGreaterThan(boxes[0].x+boxes[0].w);expect(boxes[2].x+boxes[2].w/2).toBeCloseTo(area.x+area.width/2,0);expect(boxes[2].y).toBeGreaterThanOrEqual(Math.max(boxes[0].y+boxes[0].h,boxes[1].y+boxes[1].h))}
 if(count===4){expect(boxes[0].x+boxes[0].w).toBeLessThan(boxes[1].x);expect(boxes[2].x+boxes[2].w).toBeLessThan(boxes[3].x);expect(Math.max(boxes[0].y+boxes[0].h,boxes[1].y+boxes[1].h)).toBeLessThanOrEqual(Math.min(boxes[2].y,boxes[3].y))}
}

for(const paperSize of ['A3','A4'])test('poloha 1 až 4 a zoskupenie OK/NOK v náhľade a PDF '+paperSize,async({page},testInfo)=>{
 await page.goto('/');
 const sources=await page.evaluate(()=>[[800,400],[240,600],[600,400],[900,300]].map(([w,h],i)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d')!;ctx.fillStyle=['#bddbfa','#f9d1b3','#c6e9ce','#e2c5ef'][i];ctx.fillRect(0,0,w,h);ctx.fillStyle='#153326';ctx.font='bold 64px Arial';ctx.fillText('P'+(i+1),w*.25,h*.5);return c.toDataURL()}));
 const steps=[1,2,3,4].map(count=>{
  // Deliberately interleave categories, including legacy photos without purpose.
  const positions=sources.slice(0,count).map((src,i)=>({id:`position-${count}-${i}`,name:`p${i+1}.png`,src,status:'',marks:[{id:`mark-${count}-${i}`,type:'arrow',x:10,y:15,ex:55,ey:55,color:'#ff0000',n:1}],...(i===2?{crop:{x:10,y:10,width:80,height:70}}:{})}));
  const comparisons=['NOK','OK','NOK','OK'].map((status,i)=>({id:`comparison-${count}-${i}`,name:`example-${i}.png`,src:sources[i],status,marks:[],...(i===1?{crop:{x:10,y:10,width:60,height:80}}:{})}));
  return {id:'step-'+count,title:count+' fotografie polohy',description:'Kontrola polohy a vizuálnych príkladov.',rowHeight:44,status:'',time:count,photos:[comparisons[0],...positions,comparisons[1],comparisons[2],comparisons[3]]};
 });
 await page.locator('input[type=file]').first().setInputFiles({name:'legacy-photos.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,id:'photo-layout-'+paperSize,paperSize,maxPages:1,bottomEnabled:[false,false],title:'Fotografie polohy',product:'TEST',process:'Kontrola',revision:'01',author:'Test',date:'2026-12-07',updated:1,steps}))});
 await page.getByRole('button',{name:'Náhľad '+paperSize,exact:true}).click();
 const document=page.locator('.preview-area .document-pages');await expect(document).toHaveAttribute('data-ready','true');await expect(document).toHaveAttribute('data-fits','true');await expect(document.locator('.paper')).toHaveCount(1);
 const check=async()=>{
  const table=(await document.locator('.instruction-table').boundingBox())!;expect(table.width).toBeCloseTo((paperSize==='A4'?190:277)*96/25.4,0);
  for(let count=1;count<=4;count++){
   const row=document.locator(`tr[data-step-id="step-${count}"]`);expect((await row.boundingBox())!.height).toBeCloseTo(44*96/25.4,0);
   await expect.poll(async()=>await row.locator('.position-gallery-item').first().evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(4);
   await checkPositions(row.locator('.position-gallery'),count);
   if(count===2){
    const area=(await row.locator('.position-gallery').boundingBox())!,photos=await row.locator('.position-gallery .picture').evaluateAll(els=>els.map(el=>{const b=el.getBoundingClientRect();return {width:b.width,height:b.height}}));
    expect(photos[0].width).toBeGreaterThan(area.width*.6);expect(photos[1].height).toBeGreaterThan(area.height*.9);
    expect(photos.reduce((sum,b)=>sum+b.width*b.height,0)).toBeGreaterThan(area.width*area.height*.55);
   }
   expect(await row.locator('.comparison-gallery .photo-status').allTextContents()).toEqual(['OK','OK','NOK','NOK']);
   const photos=steps[count-1].photos;
   const ratios=await row.locator('.picture').evaluateAll(els=>els.map(el=>{const b=el.getBoundingClientRect(),img=el.querySelector('img')!;return {ratio:(b.width-4)/(b.height-4),natural:img.naturalWidth/img.naturalHeight,name:img.alt}}));
   for(const r of ratios){const crop=photos.find(p=>p.name===r.name)!.crop;expect(r.ratio).toBeCloseTo(r.natural*(crop?crop.width/crop.height:1),1)}
  }
 };
 await check();await page.emulateMedia({media:'print'});await check();
 await page.pdf({path:testInfo.outputPath('photo-layout-'+paperSize+'.pdf'),preferCSSPageSize:true,printBackground:true});
 await page.emulateMedia({media:'screen'});
 // Display grouping must never rewrite the imported photo arrays or their contents.
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Uložiť celú návodku (ZIP)',exact:false}).click();const zipPath=testInfo.outputPath('preserved.zip');await(await download).saveAs(zipPath);
 const saved=importBundle(new Uint8Array(readFileSync(zipPath)));expect(saved.steps).toEqual(steps);
 await page.reload();await page.getByRole('button',{name:'Otvoriť →',exact:true}).click();await page.getByRole('button',{name:'Náhľad '+paperSize,exact:true}).click();await expect(document).toHaveAttribute('data-ready','true');await check();
});

test('viacnásobné nahrávanie polohy a preradenie OK/NOK aktualizuje rozloženie editora',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Nová návodka',exact:false}).click();await page.locator('.step-select').first().click();
 const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=400;c.height=200;return c.toDataURL().split(',')[1]});
 const photo=(name:string)=>({name,mimeType:'image/png',buffer:Buffer.from(png,'base64')});const upload=page.getByLabel('Pridať fotografie polohy',{exact:true});const positions=page.locator('.point-position-preview .position-gallery');
 await upload.setInputFiles([photo('first.png'),photo('second.png')]);await expect(positions.locator('.picture')).toHaveCount(2);await checkPositions(positions,2);
 await upload.setInputFiles(photo('third.png'));await expect(positions.locator('.picture')).toHaveCount(3);await checkPositions(positions,3);
 await upload.setInputFiles(photo('fourth.png'));await expect(positions.locator('.picture')).toHaveCount(4);await checkPositions(positions,4);
 const gallery=page.locator('.point-comparison-preview .comparison-gallery');
 await page.getByLabel('Pridať fotografie NOK',{exact:true}).setInputFiles(photo('nok-first.png'));await page.getByLabel('Pridať fotografie OK',{exact:true}).setInputFiles(photo('ok-later.png'));
 await expect(gallery.locator('.photo-status')).toHaveText(['OK','NOK']);
 await page.getByLabel('Zaradenie second.png',{exact:true}).selectOption('NOK');await expect(positions.locator('.picture')).toHaveCount(3);await checkPositions(positions,3);await expect(gallery.locator('.photo-status')).toHaveText(['OK','NOK','NOK']);
 await page.getByLabel('Zaradenie nok-first.png',{exact:true}).selectOption('OK');await expect(gallery.locator('.photo-status')).toHaveText(['OK','OK','NOK']);
});
