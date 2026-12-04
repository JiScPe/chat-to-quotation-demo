import {test} from 'node:test';
import assert from 'node:assert/strict';
import {beginDraft,canConfirmDraft,confirmDraft,reviewDraft} from '../lib/quote-draft.mjs';

const customer='บริษัทตัวอย่าง';
const intake={intent:'quote',catalog:'office',customer,phone:'0000000002',
 items:[{product:'กระดาษพิเศษ',sku:null,quantity:2,unit:'โหล',unitPrice:1,lineTotal:2}]};
const lineEdit=(sku,quantity)=>({kind:'line',index:0,sku,quantity});

test('the original unmatched product stays visible and unpriced until reviewed',()=>{
 const draft=beginDraft(intake);
 assert.equal(draft.items[0].name,'กระดาษพิเศษ');
 assert.equal(draft.items[0].sku,null);
 assert.equal(draft.items[0].unitPrice,null);
 assert.equal(draft.items[0].lineTotal,null);
 assert.equal(canConfirmDraft(draft),false);
 assert.equal(confirmDraft(draft).confirmed,false);
 const changed=reviewDraft(draft,lineEdit('','3')).draft;
 assert.equal(changed.items[0].quantity,3);
 assert.equal(changed.items[0].sku,null);
 assert.equal(changed.items[0].lineTotal,null);
});

test('staff selects an exact catalog SKU and the catalog supplies unit and price',()=>{
 const draft=beginDraft(intake);
 const {draft:changed}=reviewDraft(draft,{...lineEdit('OF-A480','๓'),unitPrice:1,unit:'โหล'});
 assert.equal(changed.items[0].sku,'OF-A480');
 assert.equal(changed.items[0].unit,'รีม');
 assert.equal(changed.items[0].unitPrice,129);
 assert.equal(changed.items[0].lineTotal,387);
 assert.equal(confirmDraft(changed).confirmed,true);
});

test('other catalogs, invalid quantities, and invalid row numbers leave the draft unchanged',()=>{
 const draft=beginDraft(intake);
 for(const action of [lineEdit('PK-TAPE','2'),lineEdit('OF-A480','0'),lineEdit('OF-A480','-2'),
  lineEdit('OF-A480','100001'),lineEdit('OF-A480','2e3'),{...lineEdit('OF-A480','2'),index:2},
  {kind:'customer',value:' '}]) {
  const result=reviewDraft(draft,action);
  assert.equal(result.ok,false);
  assert.equal(result.draft,draft);
 }
});

test('editing the customer or quantity after confirmation requires confirmation again',()=>{
 let draft=beginDraft({...intake,items:[{product:'แฟ้ม A4',quantity:3,unit:'เล่ม'}]});
 draft=confirmDraft(draft);
 assert.equal(draft.confirmed,true);
 const renamed=reviewDraft(draft,{kind:'customer',value:'บริษัทใหม่'}).draft;
 assert.equal(renamed.customer,'บริษัทใหม่');
 assert.equal(renamed.phone,'0000000002');
 assert.equal(renamed.confirmed,false);
 draft=confirmDraft(renamed);
 const repriced=reviewDraft(draft,lineEdit('OF-FILE','5')).draft;
 assert.equal(repriced.items[0].lineTotal,240);
 assert.equal(repriced.confirmed,false);
});

test('staff can remove an unmatched line and cannot confirm a draft without any items',()=>{
 const draft=beginDraft({...intake,items:[...intake.items,{product:'แฟ้ม A4',quantity:3,unit:'เล่ม'}]});
 const clean=reviewDraft(draft,{kind:'remove',index:0}).draft;
 assert.deepEqual(clean.items.map(item=>item.sku),['OF-FILE']);
 assert.equal(confirmDraft(clean).confirmed,true);
 const empty=reviewDraft(clean,{kind:'remove',index:0}).draft;
 assert.equal(empty.items.length,0);
 assert.equal(canConfirmDraft(empty),false);
 assert.equal(confirmDraft(empty).confirmed,false);
});
