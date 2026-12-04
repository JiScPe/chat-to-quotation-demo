import {test} from 'node:test';
import assert from 'node:assert/strict';
import {beginDraft, missingFields, answerDraft, confirmDraft} from '../lib/quote-draft.mjs';

const intake={intent:'quote',catalog:'office',mode:'typhoon',customer:null,phone:null,
 items:[{product:'กระดาษ A4 80 แกรม',quantity:null,unit:'รีม'}]};

test('short replies fill only the asked field and keep the original draft',()=>{
 const first=beginDraft(intake);
 assert.deepEqual(missingFields(first).map(x=>x.key),['line:0:quantity','customer','phone']);
 const next=answerDraft(first,'line:0:quantity','2 ครับ').draft;
 assert.equal(next.items[0].quantity,2);
 assert.equal(next.items[0].lineTotal,258);
 assert.equal(next.items[0].unit,'รีม');
 assert.equal(first.items[0].quantity,null);
 assert.equal(confirmDraft(next).confirmed,false);
});

test('missing fields may be answered out of order and confirmation unlocks only when complete',()=>{
 let draft=beginDraft(intake);
 assert.equal(confirmDraft(draft).confirmed,false);
 draft=answerDraft(draft,'phone','000-000-0002').draft;
 draft=answerDraft(draft,'customer','บริษัทตัวอย่าง').draft;
 draft=answerDraft(draft,'line:0:quantity','สอง').draft;
 assert.deepEqual(missingFields(draft),[]);
 assert.equal(draft.phone,'0000000002');
 assert.equal(draft.customer,'บริษัทตัวอย่าง');
 assert.equal(confirmDraft(draft).confirmed,true);
});

test('invalid and unrelated replies cannot overwrite a customer field',()=>{
 const draft=beginDraft(intake);
 for(const answer of ['087-123-4567','ผ่านครับ']){
  const after=answerDraft(draft,'phone',answer);
  assert.equal(after.ok,false);assert.equal(after.draft,draft);
 }
 const other=answerDraft(draft,'line:1:unit','รีม');
 assert.equal(other.ok,false);
 assert.equal(other.draft,draft);
});

test('product and unit are only filled by replies to their own questions',()=>{
 let d=beginDraft({...intake,items:[{product:null,quantity:3,unit:null}]});
 d=answerDraft(d,'line:0:product','แฟ้ม A4').draft;
 assert.equal(d.items[0].unit,null);
 assert.equal(d.items[0].lineTotal,null);
 d=answerDraft(d,'line:0:unit','เล่มครับ').draft;
 assert.equal(d.items[0].lineTotal,144);
});

test('changing missing information never trusts a price carried in the intake response',()=>{
 const d=beginDraft({...intake,items:[{product:'กระดาษ A4 80 แกรม',quantity:2,unit:'รีม',lineTotal:1,unitPrice:1}]});
 assert.equal(d.items[0].lineTotal,258);
});

test('a later quantity reply never prices a SKU the server could not verify',()=>{
 let draft=beginDraft({...intake,items:[{...intake.items[0],sku:null}]});
 draft=answerDraft(draft,'line:0:quantity','2').draft;
 assert.equal(draft.items[0].sku,null);
 assert.equal(draft.items[0].lineTotal,null);
});
