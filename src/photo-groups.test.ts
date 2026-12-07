import {it,expect} from 'vitest';
import {newProject,uid,photoGroup,groupComparisonPhotos,createRevision,parseProject} from './model';
import {exportBundle,importBundle,projectCsv,importCsv} from './bundle';
it('poloha a OK/NOK fotografie zachovajú zaradenie aj značky v zálohe a revízii',()=>{const p=newProject();p.steps[0].pointNumber='3a';p.steps[0].photos=(['position','position','OK','NOK'] as const).map(group=>({id:uid(),name:group+'.png',src:'data:image/png;base64,AQIDBA==',purpose:group==='position'?'position':'comparison',status:group==='position'?'':group,marks:[{id:uid(),type:'arrow',x:10,y:10,ex:60,ey:60,color:'#ff0000',n:1}]}));const copy=importBundle(exportBundle(p));expect(copy).toEqual(p);expect(copy.steps[0].photos.map(photoGroup)).toEqual(['position','position','OK','NOK']);expect(createRevision(copy,'02').steps[0].photos).toEqual(p.steps[0].photos);expect(importCsv(projectCsv(p)).steps[0].pointNumber).toBe('3a');});
it('staršie fotky sa zaradia podľa doterajšieho OK/NOK a neplatné zaradenie sa odmietne',()=>{const p=newProject();const photo={id:uid(),name:'x.png',src:'data:image/png;base64,AQIDBA==',status:'',marks:[]};expect(photoGroup(photo)).toBe('position');expect(photoGroup({...photo,status:'NOK'})).toBe('NOK');p.steps[0].photos=[{...photo,purpose:'comparison'}];expect(()=>parseProject(JSON.stringify(p))).toThrow('OK alebo NOK')});

it('OK a NOK sa zobrazia spolu aj zo striedaných starších dát bez zmeny uloženého poradia, orezov a značiek',()=>{
 const p=newProject();p.steps[0].photos=['NOK','','OK','NOK','OK'].map((status,i)=>({id:uid(),name:i+'.png',src:'data:image/png;base64,AQIDBA==',status,marks:[{id:uid(),type:'arrow',x:10,y:10,ex:60,ey:60,color:'#ff0000',n:1}],crop:{x:10,y:10,width:80,height:70}}));
 const original=structuredClone(p);const grouped=groupComparisonPhotos(p.steps[0].photos);
 expect(grouped.map(f=>f.name)).toEqual(['2.png','4.png','0.png','3.png']);
 expect(grouped[0]).toBe(p.steps[0].photos[2]);expect(p).toEqual(original);
 expect(parseProject(JSON.stringify(p))).toEqual(original);expect(importBundle(exportBundle(p))).toEqual(original);
 const changed=p.steps[0].photos.map((f,i)=>i===0?{...f,status:'OK'}:f);
 expect(groupComparisonPhotos(changed).map(f=>f.name)).toEqual(['0.png','2.png','4.png','3.png']);
});
