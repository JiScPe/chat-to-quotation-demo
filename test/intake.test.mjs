import {test} from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../app/api/intake/route.js';
const req=(catalog,message)=>POST(new Request('http://localhost/api/intake',{method:'POST',body:JSON.stringify({catalog,message})}));
test('Thai free text prices two lines from the selected catalog', async()=>{
 const r=await req('office','ขอราคา กระดาษ A4 80 แกรม \u0e52 รีม และปากกาลูกลื่นสีน้ำเงิน หก ด้าม');
 assert.equal(r.status,200);
 const result=await r.json();
 assert.equal(result.intent,'quote');
 assert.deepEqual(result.items.map(x=>[x.sku,x.quantity,x.unit,x.unitPrice,x.lineTotal]),[['OF-A480',2,'รีม',129,258],['OF-PEN',6,'ด้าม',12,72]]);
});
test('same text in the wrong catalog never receives another shop price',async()=>{
 const x=await (await req('packaging','ขอราคา กระดาษ A4 80 แกรม 2 รีม')).json();
 assert.equal(x.items[0].sku,null);
 assert.equal(x.items[0].unitPrice,null);
});
test('switch catalog; new catalog sample has its own price',async()=>{
 const x=await (await req('packaging','ขอราคา กล่องไปรษณีย์เบอร์ B 5 ใบ')).json();
 assert.equal(x.items[0].lineTotal,90);
});
test('stock inquiry does not open a draft',async()=>{
 const x=await (await req('office','กระดาษ A4 ยังมีของไหมครับ')).json();
 assert.equal(x.intent,'other');
 assert.deepEqual(x.items,[]);
});
test('missing unit is not guessed or priced',async()=>{
 const x=await (await req('office','ขอราคา กระดาษ A4 80 แกรม สอง')).json();
 assert.equal(x.items[0].quantity,2);assert.equal(x.items[0].unit,null);assert.equal(x.items[0].lineTotal,null);
});
test('invalid catalog returns Bad Request',async()=>assert.equal((await req('bogus','ขอราคา')).status,400));
test('configured hosted provider failure is safe and not silently mislabeled',async()=>{
 const previous=process.env.QUOTE_EXTRACTOR;
 process.env.QUOTE_EXTRACTOR='typhoon';
 const prevKey=process.env.TYPHOON_API_KEY;
 delete process.env.TYPHOON_API_KEY;
 try{const r=await req('office','ขอราคา กระดาษ A4 80 แกรม 2 รีม');assert.equal(r.status,502);assert(!JSON.stringify(await r.json()).includes('TYPHOON'));}
 finally{if(previous===undefined)delete process.env.QUOTE_EXTRACTOR;else process.env.QUOTE_EXTRACTOR=previous;if(prevKey!==undefined)process.env.TYPHOON_API_KEY=prevKey;}
});
