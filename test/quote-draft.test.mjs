import {test} from 'node:test';
import assert from 'node:assert/strict';
import {beginDraft, missingFields, answerDraft, confirmDraft, resolveDraftChoice} from '../lib/quote-draft.mjs';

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

const second={...intake,customer:'บริษัทใหม่',phone:'0000000003',
 items:[{product:'แฟ้ม A4',quantity:3,unit:'เล่ม',unitPrice:1}]};

test('a new quote does not change the active draft before a valid choice',()=>{
 const original=beginDraft(intake);
 for(const choice of [undefined,'cancel','unknown']){
  assert.equal(resolveDraftChoice(original,second,choice),original);
 }
 assert.equal(resolveDraftChoice(original,{...second,catalog:'other'},'append'),original);
 assert.equal(resolveDraftChoice(original,{...second,intent:'stock'},'replace'),original);
 assert.equal(original.items.length,1);
});

test('append preserves original contact and items, reprices new lines, and requires confirmation again',()=>{
 const original=confirmDraft(beginDraft({...intake,customer:'บริษัทเดิม',phone:'0000000002',
  items:[{...intake.items[0],quantity:2}]}));
 assert.equal(original.confirmed,true);
 const next=resolveDraftChoice(original,second,'append');
 assert.equal(next.items.length,2);
 assert.equal(next.items[0],original.items[0]);
 assert.equal(next.items[1].lineTotal,144);
 assert.equal(next.customer,'บริษัทเดิม');
 assert.equal(next.phone,'0000000002');
 assert.equal(next.confirmed,false);
 assert.equal(original.items.length,1);
});

test('replace starts a new unconfirmed draft without carrying old items or contacts',()=>{
 const original=beginDraft({...intake,customer:'บริษัทเดิม',phone:'0000000002'});
 const next=resolveDraftChoice(original,{...second,customer:null,phone:null},'replace');
 assert.equal(next.items.length,1);
 assert.equal(next.items[0].name,'แฟ้ม A4');
 assert.equal(next.customer,null);
 assert.equal(next.phone,null);
 assert.equal(next.confirmed,false);
});

test('adding the same verified SKU and unit adds quantities and line amounts without adding rows',()=>{
 const paper={...intake.items[0],quantity:2};
 const folder={...second.items[0]};
 const original=beginDraft({...intake,items:[paper,folder]});
 const next=resolveDraftChoice(original,{...intake,items:[{...paper,quantity:3,unit:'reams'}]},'append');
 assert.deepEqual(next.items.map(({sku,quantity,lineTotal})=>[sku,quantity,lineTotal]),
  [[original.items[0].sku,5,645],[original.items[1].sku,3,144]]);
 assert.equal(next.items[0].unit,'รีม');
 assert.equal(original.items[0].quantity,2);
});

test('a different unit and unmatched or incomplete rows are not combined',()=>{
 const row={...intake.items[0],quantity:2};
 const unknown={...row,sku:null};
 const original=beginDraft({...intake,items:[row,unknown,{...row,quantity:null}]});
 const next=resolveDraftChoice(original,{...intake,items:[{...row,unit:'แผ่น'},unknown]},'append');
 assert.deepEqual(next.items.map(({quantity,lineTotal})=>[quantity,lineTotal]),
  [[2,258],[2,null],[null,null],[2,null],[2,null]]);
 assert.equal(next.items[3].unit,'แผ่น');
});

test('canceling a valid request keeps the exact confirmed draft, contact, and total',()=>{
 const original=confirmDraft(beginDraft({...intake,customer:'บริษัทเดิม',phone:'0000000002',
  items:[{...intake.items[0],quantity:2}]}));
 assert.equal(original.confirmed,true);
 const result=resolveDraftChoice(original,second,'cancel');
 assert.equal(result,original);
 assert.equal(result.items[0].lineTotal,258);
 assert.equal(result.customer,'บริษัทเดิม');
 assert.equal(result.phone,'0000000002');
});
