import {test,expect,type Locator} from '@playwright/test';

async function checkPhoto(photo:Locator,width:number,height:number){
 await expect(photo).toBeVisible();
 const size=await photo.evaluate((el:HTMLImageElement)=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,complete:el.complete&&el.naturalWidth>0}));
 expect(size.complete).toBe(true);expect(size.width).toBeLessThanOrEqual(40);expect(size.height).toBeLessThanOrEqual(40);
 expect(size.width/size.height).toBeCloseTo(width/height,2);
}

for(const paperSize of ['A3','A4'])test('voliteľná fotografia pod časom: uloženie, rozmery a PDF '+paperSize,async({page},testInfo)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');
 const photos=await page.evaluate(()=>[[160,80],[80,160],[20,20]].map(([width,height])=>{const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d')!;ctx.fillStyle='#176451';ctx.fillRect(0,0,width,height);ctx.fillStyle='#ff0000';ctx.fillRect(0,0,width/2,height/2);return c.toDataURL('image/png').split(',')[1]}));
 await page.getByLabel('Formát novej návodky').selectOption(paperSize);
 await page.getByRole('button',{name:'Nová návodka',exact:false}).click();await page.locator('.step-select').first().click();
 const upload=page.getByLabel('Fotografia pod časom kontrolného bodu',{exact:true});
 const photo=page.locator('.control-point-time .control-point-photo');
 await expect(photo).toHaveCount(0);await page.getByLabel('CT (sekundy)',{exact:true}).fill('25');
 await upload.setInputFiles({name:'landscape.png',mimeType:'image/png',buffer:Buffer.from(photos[0],'base64')});await checkPhoto(photo,160,80);
 const timeBounds=(await page.getByLabel('CT (sekundy)',{exact:true}).boundingBox())!;expect((await photo.boundingBox())!.y).toBeGreaterThanOrEqual(timeBounds.y+timeBounds.height);
 await expect(page.locator('.photo-card')).toHaveCount(0);
 await page.getByRole('button',{name:'Pridať krok',exact:false}).click();await expect(photo).toHaveCount(0);await page.locator('.step-select').first().click();await checkPhoto(photo,160,80);
 await expect(page.getByText('Uložené v tomto prehliadači',{exact:true})).toBeVisible();await page.reload();await page.getByRole('button',{name:'Otvoriť',exact:false}).click();await page.locator('.step-select').first().click();await checkPhoto(photo,160,80);await expect(page.getByLabel('CT (sekundy)',{exact:true})).toHaveValue('25');
 await upload.setInputFiles({name:'portrait.png',mimeType:'image/png',buffer:Buffer.from(photos[1],'base64')});await checkPhoto(photo,80,160);
 await page.getByRole('button',{name:'Náhľad '+paperSize,exact:true}).click();const document=page.locator('.preview-area .document-pages');await expect(document).toHaveAttribute('data-ready','true');await expect(document).toHaveAttribute('data-fits','true');
 const printedPhoto=document.locator('.doc-step .control-point-photo');await expect(printedPhoto).toHaveCount(1);await checkPhoto(printedPhoto,80,160);
 const time=document.locator('.doc-step small').first();const printedTimeBounds=(await time.boundingBox())!;expect((await printedPhoto.boundingBox())!.y).toBeGreaterThanOrEqual(printedTimeBounds.y+printedTimeBounds.height);
 await page.emulateMedia({media:'print'});await checkPhoto(printedPhoto,80,160);
 await page.pdf({path:testInfo.outputPath('time-photo-'+paperSize+'.pdf'),printBackground:true,preferCSSPageSize:true});
 await page.emulateMedia({media:'screen'});await document.locator('.paper').first().screenshot({path:testInfo.outputPath('time-photo-'+paperSize+'.png')});
 await page.getByRole('button',{name:'Editor návodky',exact:true}).click();await page.locator('.step-select').first().click();await page.getByRole('button',{name:'Odstrániť fotografiu',exact:true}).click();await expect(photo).toHaveCount(0);
 await upload.setInputFiles({name:'small.png',mimeType:'image/png',buffer:Buffer.from(photos[2],'base64')});await checkPhoto(photo,20,20);await page.getByRole('button',{name:'Odstrániť fotografiu',exact:true}).click();
 await page.getByRole('button',{name:'Náhľad '+paperSize,exact:true}).click();await expect(document).toHaveAttribute('data-ready','true');await expect(document.locator('.control-point-photo')).toHaveCount(0);expect(errors).toEqual([]);
});
