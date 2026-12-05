import assert from 'node:assert/strict';
import test from 'node:test';
import {catalogs} from '../lib/catalog.mjs';
import {catalogCopy,displaySku,displayUnit} from '../lib/locale.mjs';
import {intake} from '../lib/intake.mjs';
import {answerDraft,beginDraft,confirmDraft,missingFields} from '../lib/quote-draft.mjs';

test('English samples for every catalog use real SKUs and canonical units',async()=>{
 for(const catalog of catalogs){
  for(const sample of catalogCopy(catalog,'en').samples){
   const result=await intake(sample,catalog.id,'fixture');
   assert.equal(result.intent,'quote');
   assert.ok(result.items.length);
   for(const item of result.items){
    const sku=catalog.skus.find(([code])=>code===item.sku);
    assert.ok(sku, sample);
    assert.equal(item.unit,sku[2]);
    assert.equal(item.lineTotal,sku[3]*item.quantity);
    assert.notEqual(displaySku(item.sku,item.name,'en'),item.name);
    assert.notEqual(displayUnit(item.unit,'en',item.quantity),item.unit);
   }
  }
 }
});

test('English natural input and short replies use the same draft validation as Thai',async()=>{
 for(const [request,quantity,unit] of [['Could you quote 2 reams of A4 paper 80 gsm?','two','reams'],['ขอราคา กระดาษ A4 80 แกรม 2 รีม','สอง','รีม']]){
  let draft=beginDraft(await intake(request,'office','fixture'));
  assert.equal(draft.items[0].lineTotal,258);
  assert.equal(missingFields(draft,'en')[0].key,missingFields(draft)[0].key);
  assert.equal(confirmDraft(draft),draft);
  assert.equal(answerDraft(draft,'phone','081-000-0002').ok,false);
  draft=answerDraft(draft,'customer','North Star Demo').draft;
  draft=answerDraft(draft,'phone','000-000-0002').draft;
  assert.equal(confirmDraft(draft).confirmed,true);
  draft={...draft,items:[{...draft.items[0],unit:null,quantity:null,lineTotal:null}]};
  draft=answerDraft(draft,'line:0:quantity',quantity).draft;
  assert.equal(answerDraft(draft,'line:0:unit','meters').ok,false);
  draft=answerDraft(draft,'line:0:unit',unit).draft;
  assert.equal(draft.items[0].lineTotal,258);
 }
 assert.equal((await intake('Is A4 paper in stock?','office','fixture')).intent,'other');
});

test('the fixed quota sample displays the same quote in Thai and English for every catalog',async()=>{
 for(const catalog of catalogs){
  const [thai,english]=await Promise.all(['th','en'].map(locale=>intake(catalogCopy(catalog,locale).samples[0],catalog.id,'fixture')));
  const line=({sku,unit,quantity,lineTotal})=>({sku,unit,quantity,lineTotal});
  assert.ok(thai.items.length>0);
  assert.deepEqual(english.items.map(line),thai.items.map(line),catalog.id);
 }
});
