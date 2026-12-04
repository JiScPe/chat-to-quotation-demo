import {test} from 'node:test';
import assert from 'node:assert/strict';
import {POST} from '../app/api/intake/route.js';

async function withTyphoon(reply, message, catalog='office') {
 const oldFetch=globalThis.fetch;
 const oldMode=process.env.QUOTE_EXTRACTOR;
 const oldKey=process.env.TYPHOON_API_KEY;
 process.env.QUOTE_EXTRACTOR='typhoon';
 process.env.TYPHOON_API_KEY='test-only';
 globalThis.fetch=async()=>Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(reply)}}]});
 try {
  const r=await POST(new Request('http://localhost/api/intake',{method:'POST',body:JSON.stringify({message,catalog})}));
  return {status:r.status,body:await r.json()};
 } finally {
  globalThis.fetch=oldFetch;
  if(oldMode===undefined)delete process.env.QUOTE_EXTRACTOR;else process.env.QUOTE_EXTRACTOR=oldMode;
  if(oldKey===undefined)delete process.env.TYPHOON_API_KEY;else process.env.TYPHOON_API_KEY=oldKey;
 }
}
const paper=(quantity,unit)=>({product:'กระดาษ A4 80 แกรม',quantity,unit});
const pen=(quantity,unit)=>({product:'ปากกาลูกลื่นสีน้ำเงิน',quantity,unit});
const quote=items=>({intent:'quote',customer:null,phone:null,items});

test('recovers a spoken unit omitted by Typhoon only when the matching line has explicit evidence',async()=>{
 const {status,body}=await withTyphoon(quote([paper(2,'รีม'),pen(6,null)]),'ขอราคา กระดาษ A4 80 แกรม 2 รีม และปากกาลูกลื่นสีน้ำเงิน หก ด้าม');
 assert.equal(status,200);
 assert.deepEqual(body.items.map(i=>[i.sku,i.quantity,i.unit,i.lineTotal]),[['OF-A480',2,'รีม',258],['OF-PEN',6,'ด้าม',72]]);
});
test('does not price a unit invented by the model',async()=>{
 const {body}=await withTyphoon(quote([paper(2,'รีม')]),'ขอราคา กระดาษ A4 80 แกรม 2');
 assert.equal(body.items[0].quantity,2);
 assert.equal(body.items[0].unit,null);
 assert.equal(body.items[0].lineTotal,null);
});
test('stock-only and quote follow-up cannot open a draft even when model says quote',async()=>{
 for(const message of ['กระดาษ A4 80 แกรม 2 รีม มีของไหมครับ','ตามใบเสนอราคา กระดาษ A4 80 แกรม 2 รีม ที่ส่งมาแล้วครับ']){
  const {body}=await withTyphoon(quote([paper(2,'รีม')]),message);
  assert.equal(body.intent,'other');
  assert.deepEqual(body.items,[]);
 }
});
test('an actual price question does not require a fixed wording',async()=>{
 const {body}=await withTyphoon(quote([paper(2,'รีม')]),'กระดาษ A4 80 แกรม สองรีม คิดเท่าไหร่ครับ มีของไหมด้วย');
 assert.equal(body.intent,'quote');
 assert.equal(body.items[0].lineTotal,258);
});
test('provider output cannot add prices or unknown fields to a result',async()=>{
 const {status}=await withTyphoon(quote([{...paper(2,'รีม'),unitPrice:1}]),'ขอราคา กระดาษ A4 80 แกรม 2 รีม');
 assert.equal(status,502);
});
test('the selected catalog never prices an item named only by the model',async()=>{
 const {body}=await withTyphoon(quote([paper(2,'รีม')]),'ขอราคา หมึกพิมพ์ 2 รีม');
 assert.equal(body.items[0].sku,null);
 assert.equal(body.items[0].lineTotal,null);
});
test('a model cannot attach the next product quantity to the previous line',async()=>{
 const {body}=await withTyphoon(quote([paper(6,'รีม'),pen(6,'ด้าม')]),'ขอราคา กระดาษ A4 80 แกรม และปากกาลูกลื่นสีน้ำเงิน 6 ด้าม');
 assert.equal(body.items[0].quantity,null);
 assert.equal(body.items[0].lineTotal,null);
 assert.equal(body.items[1].lineTotal,72);
});

test('known Typhoon field alias is normalized without trusting new values',async()=>{
 const {status,body}=await withTyphoon({type:'quote',items:[paper(2,'รีม')]},'ขอราคา กระดาษ A4 80 แกรม 2 รีม');
 assert.equal(status,200);assert.equal(body.items[0].lineTotal,258);
});
test('English quantity before an explicit catalog alias is priced',async()=>{
 const {body}=await withTyphoon(quote([{product:'กระดาษ A4 80 กรัม',quantity:2,unit:'reams'}]),'How much for 2 reams of A4 paper 80 gsm?');
 assert.equal(body.items[0].lineTotal,258);
});
test('ordering or same-as-before statements do not open a quote draft',async()=>{
 for(const message of ['เอาแบบเดิม 20 กล่องครับ','รับ 3 ม้วนเลย สั่งของได้ไหม']){
  const {body}=await withTyphoon(quote([paper(2,'รีม')]),message);
  assert.equal(body.intent,'other');assert.deepEqual(body.items,[]);
 }
});
