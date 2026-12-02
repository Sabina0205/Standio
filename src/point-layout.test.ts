import {it,expect} from 'vitest';
import {newProject,parseProject,createRevision,duplicateStep} from './model';
import {exportBundle,importBundle,projectCsv,importCsv,readCsv} from './bundle';

it('výška bodu a počet fotiek zostanú v JSON, ZIP, CSV, revízii a kópii',()=>{
 const p=newProject();p.steps[0].rowHeight=50;p.steps[0].photoColumns=3;
 expect(parseProject(JSON.stringify(p))).toEqual(p);expect(importBundle(exportBundle(p))).toEqual(p);
 for(const step of [importCsv(projectCsv(p)).steps[0],createRevision(p,'02').steps[0],duplicateStep(p.steps[0])])expect([step.rowHeight,step.photoColumns]).toEqual([50,3]);
});
it('rozmery bodu majú platné hranice',()=>{
 for(const patch of [{rowHeight:19},{rowHeight:161},{rowHeight:'36'},{photoColumns:0},{photoColumns:7},{photoColumns:1.5}]){const p=newProject();Object.assign(p.steps[0],patch);expect(()=>parseProject(JSON.stringify(p))).toThrow()}
});
it('starší CSV s formátovaním sa načíta aj bez nastavení bodu',()=>{
 const p=newProject();p.steps[0].description='OK kus';p.steps[0].textFormats={description:[{start:0,end:2,bold:true,color:'#008800'}]};
 const old=readCsv(projectCsv(p)).map(row=>row.slice(0,31).map(v=>'"'+v.replaceAll('"','""')+'"').join(';')).join('\r\n');
 const copy=importCsv(old);expect(copy.steps[0].textFormats).toEqual(p.steps[0].textFormats);expect(copy.steps[0].rowHeight).toBeUndefined();
});
