import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import PDFDocument from 'pdfkit';
import {beginDraft,confirmDraft,resolveDraftChoice,reviewDraft} from '../lib/quote-draft.mjs';
import {drawQuotePdf,prepareQuotePdf} from '../lib/quote-pdf.mjs';

const intake={intent:'quote',catalog:'office',customer:'บริษัทสมมติ ๒',phone:'0000000002',items:[
 {product:'กระดาษ A4 80 แกรม',quantity:2,unit:'รีม'},
 {product:'ปากกาลูกลื่นสีน้ำเงิน',quantity:6,unit:'ด้าม'}
]};
const date=new Date('2026-12-04T18:00:00Z');
const draft=confirmDraft(beginDraft(intake));
const font=readFileSync(new URL('../public/fonts/NotoSansThai.ttf',import.meta.url));

test('sample PDF is not available before confirmation or for incomplete, untrusted or edited drafts',()=>{
 const wrongSku={...draft.items[0],sku:'PK-TAPE'};
 for(const blocked of [beginDraft(intake),{...draft,items:[]},{...draft,customer:''},{...draft,phone:'0812345678'},
  {...draft,items:[wrongSku]},{...draft,items:[{...draft.items[0],sku:null}]},
  {...draft,items:[{...draft.items[0],unitPrice:1}]},{...draft,items:[{...draft.items[0],lineTotal:1}]},
  reviewDraft(draft,{kind:'customer',value:'บริษัทสมมติใหม่'}).draft]) {
  assert.equal(prepareQuotePdf(blocked,'th',date),null);
 }
});

test('the PDF snapshot uses canonical catalog prices, Arabic digits and the Bangkok date',()=>{
 const quote=prepareQuotePdf({...draft,items:[{...draft.items[0],name:'ชื่อที่ไม่ได้มาจากแคตตาล็อก'},draft.items[1]]},'th',date);
 assert.deepEqual(quote.items.map(({name,unit,quantity,unitPrice,amount})=>[name,unit,quantity,unitPrice,amount]),
  [['กระดาษ A4 80 แกรม','รีม',2,129,258],['ปากกาลูกลื่นสีน้ำเงิน','ด้าม',6,12,72]]);
 assert.equal(quote.total,330);
 assert.equal(quote.shop,'เครื่องเขียน');
 assert.equal(quote.customer,'บริษัทสมมติ 2');
 assert.equal(quote.phone,'000-000-0002');
 assert.match(quote.date,/^5 .*2026$/);
 assert.equal(prepareQuotePdf(draft,'en',date).copy.title,'Quotation');
});

test('combined fractional quantities recalculate the displayed and PDF line amount from the catalog',()=>{
 const fractional={...intake,items:[{product:'กระดาษ A4 70 แกรม',quantity:.001,unit:'รีม'}]};
 const combined=confirmDraft(resolveDraftChoice(beginDraft(fractional),fractional,'append'));
 assert.equal(combined.items[0].quantity,.002);
 assert.equal(combined.items[0].lineTotal,.21);
 assert.equal(prepareQuotePdf(combined,'th',date).total,.21);
});

test('adding the same SKU never creates an editable or exportable row above the normal quantity limit',()=>{
 const paper={product:'กระดาษ A4 80 แกรม',unit:'รีม'};
 const many={...intake,items:[{...paper,quantity:60000}]};
 const more={...intake,items:[{...paper,quantity:50000}]};
 const result=confirmDraft(resolveDraftChoice(beginDraft(many),more,'append'));
 assert.deepEqual(result.items.map(row=>row.quantity),[60000,50000]);
 assert.equal(prepareQuotePdf(result,'th',date).total,14190000);
});

test('the generated file contains font and text data and paginates a longer quote',async()=>{
 const quote=prepareQuotePdf({...draft,items:Array.from({length:40},()=>draft.items[0])},'th',date);
 const doc=new PDFDocument({size:'A4',margin:48,info:{Title:quote.copy.title}});
 const chunks=[];
 const output=new Promise((resolve,reject)=>{
  doc.on('data',chunk=>chunks.push(chunk));
  doc.on('error',reject);
  doc.on('end',()=>resolve(Buffer.concat(chunks).toString('latin1')));
 });
 drawQuotePdf(doc,quote,font);
 doc.end();
 const content=await output;
 assert.match(content,/^%PDF-/);
 assert.match(content,/\/FontFile2\b/);
 assert.match(content,/\/ToUnicode\b/);
 assert.ok((content.match(/\/Type \/Page\b/g)??[]).length>1);
 assert.match(content,/%%EOF/);
});
