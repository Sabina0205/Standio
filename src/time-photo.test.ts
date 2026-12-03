import 'fake-indexeddb/auto';
import {it,expect} from 'vitest';
import {newProject,parseProject,saveProject,listProjects,removeProject,createRevision,duplicateStep} from './model';
import {exportBundle,importBundle} from './bundle';

it('fotografia pod časom sa zachová pri uložení, JSON, ZIP, revízii a kópii bodu',async()=>{
 const p=newProject();p.steps[0].timePhoto='data:image/png;base64,AQIDBA==';
 expect(parseProject(JSON.stringify(p))).toEqual(p);
 expect(importBundle(exportBundle(p))).toEqual(p);
 expect(createRevision(p,'02').steps[0].timePhoto).toBe(p.steps[0].timePhoto);
 expect(duplicateStep(p.steps[0]).timePhoto).toBe(p.steps[0].timePhoto);
 await saveProject(p);
 expect((await listProjects()).find(x=>x.id===p.id)).toEqual(p);
 delete p.steps[0].timePhoto;await saveProject(p);
 expect((await listProjects()).find(x=>x.id===p.id)?.steps[0].timePhoto).toBeUndefined();
 await removeProject(p.id);
});

it('staršia návodka bez fotografie pod časom zostáva nezmenená',()=>{
 const p=newProject();expect(parseProject(JSON.stringify(p))).toEqual(p);expect(importBundle(exportBundle(p))).toEqual(p);
});

it('fotografia pod časom povoľuje iba podporované vložené obrázky',()=>{
 for(const timePhoto of [null,42,'','javascript:alert(1)','https://example.com/photo.png','data:image/svg+xml;base64,AQIDBA==']){
  const p=newProject();Object.assign(p.steps[0],{timePhoto});expect(()=>parseProject(JSON.stringify(p))).toThrow('fotografia pod časom');
 }
 for(const type of ['png','jpeg','webp']){
  const p=newProject();p.steps[0].timePhoto=`data:image/${type};base64,AQIDBA==`;expect(parseProject(JSON.stringify(p))).toEqual(p);
 }
});
