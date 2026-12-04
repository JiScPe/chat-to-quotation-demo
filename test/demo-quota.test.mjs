import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../app/api/intake/route.js';

const message='ขอราคา กระดาษ A4 80 แกรม 2 รีม';
const post=(input,extraHeaders={})=>POST(new Request('http://localhost/api/intake',{
 method:'POST',
 headers:{'Content-Type':'application/json',...extraHeaders},
 body:JSON.stringify({catalog:'office',...input}),
}));

test('the live quota gates provider traffic but leaves the fixed example available',async t=>{
 process.env.QUOTE_EXTRACTOR='typhoon';
 process.env.TYPHOON_API_KEY='test-only';
 process.env.DEMO_AI_MAX_CALLS_PER_HOUR='2';
 const provider=t.mock.method(globalThis,'fetch',async()=>Response.json({choices:[{
  finish_reason:'stop',
  message:{content:JSON.stringify({intent:'quote',items:[{product:'กระดาษ A4 80 แกรม',quantity:2,unit:'รีม'}]})},
 }]}));
 assert.equal((await post({message:''})).status,400);
 assert.equal((await post({message:'กระดาษ A4 มีของไหมครับ'})).status,200);
 assert.equal(provider.mock.callCount(),0);

 const requests=await Promise.all([post({message}),post({message}),post({message,mode:'fixture'},{'X-Forwarded-For':'198.51.100.1'})]);
 assert.deepEqual(requests.map(r=>r.status),[200,200,429]);
 assert.equal((await requests[0].json()).mode,'typhoon');
 assert.equal((await requests[2].json()).code,'demo_quota');
 assert.ok(Number(requests[2].headers.get('Retry-After'))>0);
 assert.equal(provider.mock.callCount(),2);
 assert.equal((await post({sample:'catalog-quote',message})).status,400);
 assert.equal((await post({sample:'arbitrary-input'})).status,400);

 const example=await post({sample:'catalog-quote'});
 assert.equal(example.status,200);
 const result=await example.json();
 assert.equal(result.mode,'fixture');
 assert.match(result.sampleMessage,/80 แกรม/);
 assert.deepEqual(result.items.map(i=>i.lineTotal),[258,72]);
 assert.equal(provider.mock.callCount(),2);

 const afterReset=Date.now()+3_600_001;
 t.mock.method(Date,'now',()=>afterReset);
 assert.equal((await post({message})).status,200);
 assert.equal(provider.mock.callCount(),3);
});
