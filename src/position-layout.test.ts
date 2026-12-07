import {it,expect} from 'vitest';
import {positionLayout} from './position-layout';

it('jedna fotografia využije dostupnú plochu a dve obsadia protiľahlé rohy',()=>{
 expect(positionLayout([2],204,104)).toEqual([{left:0,top:0,width:204,height:104}]);
 const [first,second]=positionLayout([2,.5],300,180);
 expect(first.left).toBe(0);expect(first.top).toBe(0);
 expect(second.left+second.width).toBeCloseTo(300);expect(second.top+second.height).toBeCloseTo(180);
 expect(first.left+first.width).toBeLessThan(second.left);expect(second.top).toBeGreaterThan(first.top);
});

it('dve fotografie vo veľkej širokej bunke využijú priestor namiesto malých štvrtín',()=>{
 const boxes=positionLayout([4/3,.8],522,230);
 for(const box of boxes){expect(box.height).toBeGreaterThan(220);expect(Math.min(box.width-4,box.height-4)).toBeGreaterThan(175)}
 expect(boxes[0].width).toBeGreaterThan(290);expect(boxes[1].width).toBeGreaterThan(175);
 expect(boxes.reduce((sum,b)=>sum+b.width*b.height,0)/(522*230)).toBeGreaterThan(.9);
});

it('dve fotografie využijú aj vysokú bunku a zvyšné miesto dostane fotografia, ktorá ešte môže rásť',()=>{
 const tall=positionLayout([.5,.5],200,500);
 expect(tall[0].width).toBeGreaterThan(120);expect(tall[1].height).toBeGreaterThan(240);
 const [wide,portrait]=positionLayout([2,.4],304,158);
 expect(wide.width).toBeGreaterThan(230);expect(portrait.height).toBeGreaterThan(150);
 expect(wide.left+wide.width+3).toBeCloseTo(portrait.left);
});

it('tri fotografie majú dve hore a tretiu dole uprostred cez dostupnú šírku',()=>{
 const [a,b,c]=positionLayout([1,1,4],300,180);
 expect(a.top).toBe(0);expect(b.top).toBe(0);expect(b.left).toBeGreaterThan(a.left);
 expect(c.left+c.width/2).toBeCloseTo(150);expect(c.top+c.height).toBeCloseTo(180);
 expect(c.top).toBeGreaterThanOrEqual(Math.max(a.top+a.height,b.top+b.height));
 expect(c.width).toBeGreaterThan(a.width);
});

it('štyri fotografie tvoria mriežku 2 × 2 v pôvodnom poradí',()=>{
 const [a,b,c,d]=positionLayout([1,1,1,1],300,180);
 expect(a.top).toBe(b.top);expect(c.top).toBe(d.top);expect(a.left).toBe(c.left);expect(b.left).toBe(d.left);
 expect(b.left).toBeGreaterThan(a.left);expect(c.top).toBeGreaterThan(a.top);
});

it('fotografie vrátane viac než štyroch zostanú v ploche bez deformácie a prekrývania',()=>{
 for(const width of [90,200,600])for(const height of [60,130,500])for(const count of [1,2,3,4,5,8,12]){
  const ratios=Array.from({length:count},(_,i)=>[.25,1,2,5][i%4]);const boxes=positionLayout(ratios,width,height);
  boxes.forEach((box,i)=>{
   expect(box.left).toBeGreaterThanOrEqual(0);expect(box.top).toBeGreaterThanOrEqual(0);
   expect(box.left+box.width).toBeLessThanOrEqual(width+.01);expect(box.top+box.height).toBeLessThanOrEqual(height+.01);
   expect((box.width-4)/(box.height-4)).toBeCloseTo(ratios[i]);
   for(const other of boxes.slice(i+1))expect(box.left+box.width<=other.left+.01||other.left+other.width<=box.left+.01||box.top+box.height<=other.top+.01||other.top+other.height<=box.top+.01).toBe(true);
  });
 }
 expect(positionLayout([],300,130)).toEqual([]);
});
