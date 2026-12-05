'use client';
import {useEffect,useRef,useState} from 'react';
import {toast} from 'sonner';
import {ArrowRight} from 'lucide-react';
import {Alert,AlertDescription} from '@/components/ui/alert';
import {Badge} from '@/components/ui/badge';
import {Button} from '@/components/ui/button';
import {Card,CardContent,CardDescription,CardFooter,CardHeader,CardTitle} from '@/components/ui/card';
import {Empty,EmptyDescription,EmptyHeader,EmptyMedia,EmptyTitle} from '@/components/ui/empty';
import {Field,FieldGroup,FieldLabel} from '@/components/ui/field';
import {Textarea} from '@/components/ui/textarea';
import {ToggleGroup,ToggleGroupItem} from '@/components/ui/toggle-group';
import {catalogs,noQuoteExample} from '../lib/catalog.mjs';
import {toArabicDigits} from '../lib/digits.mjs';
import {beginDraft,resolveDraftChoice} from '../lib/quote-draft.mjs';
import Clarification from './clarification.js';
import QuoteReview from './quote-review.js';
import QuotePdf from './quote-pdf.js';
const undoMs=5000;
const money=n=>new Intl.NumberFormat('th-TH',{style:'currency',currency:'THB',numberingSystem:'latn'}).format(n);
export default function Page(){
 const [shop,setShop]=useState(catalogs[0]),[message,setMessage]=useState(''),[submitted,setSubmitted]=useState(''),[result,setResult]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [pending,setPending]=useState(null),[notice,setNotice]=useState(''),[draftVersion,setDraftVersion]=useState(0);
 const [undo,setUndo]=useState(null);
 const [quotaMessage,setQuotaMessage]=useState('');
 const [quotaSample,setQuotaSample]=useState(null);
 const input=useRef(null), request=useRef(null), undoRef=useRef(null), draft=result?.intent==='quote';
 useEffect(()=>{
  if(!undo)return;
  const duration=Math.max(0,undo.until-Date.now());
  const id=toast(undo.label,{
   description:'ย้อนกลับได้ภายใน 5 วินาที',
   action:{label:'ย้อนกลับ',onClick:()=>undoLast(undo)},
   duration,
   testId:'quote-undo',
  });
  const timer=setTimeout(()=>{
   if(undoRef.current===undo){undoRef.current=null;setUndo(null);}
   toast.dismiss(id);
  },duration);
  return ()=>{clearTimeout(timer);toast.dismiss(id);};
 },[undo]);
 const amounts=draft?result.items.map(x=>x.lineTotal).filter(n=>n!==null):[];
 function remember(label,restoreMessage=false){
  const entry={label,until:Date.now()+undoMs,shop,message,restoreMessage,submitted,result,error,pending,notice,draftVersion};
  undoRef.current=entry;
  setUndo(entry);
 }
 function undoLast(undo){
  if(undoRef.current!==undo||Date.now()>=undo.until)return;
  undoRef.current=null;
  request.current?.abort();request.current=null;setBusy(false);
  setShop(undo.shop);setSubmitted(undo.submitted);setResult(undo.result);
  if(undo.restoreMessage)setMessage(undo.message);
  setError(undo.error);setPending(undo.pending);setNotice(undo.notice);setDraftVersion(undo.draftVersion);
  setUndo(null);
 }
 function applyDraftChange(next){
  if(next===result)return;
  remember(next.confirmed?'ยืนยันร่างแล้ว':'อัปเดตร่างแล้ว');
  setResult(next);
 }
 function useSample(sample){
  const next=toArabicDigits(sample);
  if(next!==message){remember('ใส่ข้อความตัวอย่างแล้ว',true);setMessage(next);}
  input.current?.focus();
 }
 function selectShop(c){if(c.id!==shop.id){remember('เปลี่ยนแคตตาล็อกแล้ว',true);setShop(c);setMessage('');setSubmitted('');setResult(null);setError('');setPending(null);setNotice('');setQuotaSample(null);}}
 function openDraft(data,snapshot){setResult(beginDraft(data));setSubmitted(snapshot);setDraftVersion(v=>v+1);}
 function chooseDraft(choice){
  remember({append:'เพิ่มรายการในใบเดิมแล้ว',replace:'เริ่มใบใหม่แล้ว',cancel:'ยกเลิกคำขอใหม่แล้ว'}[choice]);
  const next=resolveDraftChoice(result,pending.data,choice);
  if(next!==result){
   setResult(next);setSubmitted(pending.snapshot);
   if(choice==='replace')setDraftVersion(v=>v+1);
  }
  setPending(null);
 }
 async function submit(e,sample=false){
  e.preventDefault();if(busy||pending||(!sample&&!message.trim()))return;
  const snapshot=message.trim();
  const controller=new AbortController();
  request.current=controller;setBusy(true);setError('');setNotice('');
  try{
   const r=await fetch('/api/intake',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(sample?{sample:'catalog-quote',catalog:shop.id}:{message:snapshot,catalog:shop.id}),signal:controller.signal});
   const data=await r.json();
   if(request.current!==controller)return;
   if(r.status===429&&data.code==='demo_quota'){setQuotaMessage(data.error);return;}
   if(!r.ok)throw Error(data.error||'อ่านคำขอไม่สำเร็จ');
   if(sample){setQuotaSample(data);return;}
   setQuotaMessage('');setQuotaSample(null);
   remember('อ่านคำขอแล้ว');
   if(draft){
    if(data.intent==='quote')setPending({data,snapshot});
    else setNotice('ข้อความล่าสุดไม่เริ่มร่างใหม่ ร่างเดิมยังอยู่');
   }else if(data.intent==='quote'){openDraft(data,snapshot);}
   else{setResult(data);setSubmitted(snapshot);}
  }catch{if(request.current===controller)setError('อ่านคำขอไม่สำเร็จ ลองใหม่ได้โดยไม่เปลี่ยนร่างเดิม');}
  finally{if(request.current===controller){request.current=null;setBusy(false);}}
 }
 return <>
 <header><div className="shell bar"><div className="brand"><span className="mark" aria-hidden="true">▤</span><div>Quote<span>Desk</span><small>FASTWORK PORTFOLIO</small></div></div><Badge variant="secondary">เดโม · ข้อมูลสมมติ</Badge></div></header>
 <main className="shell">
  <section className="intro"><div className="eyebrow">▰ &nbsp; QUOTE INTAKE / STEP 01</div><h1>จากข้อความ <span>สู่ร่างใบเสนอราคา</span></h1><p>เลือกแคตตาล็อก พิมพ์ขอราคา แล้วดูข้อมูลที่ระบบอ่านได้ก่อนส่งให้ฝ่ายขายตรวจ</p></section>
  <section aria-labelledby="catalogTitle" className="catalog"><div className="sectionTitle"><h2 id="catalogTitle">เลือกแคตตาล็อกตัวอย่าง</h2><span className="eyebrow aux">03 CATALOGS</span></div>
   <ToggleGroup type="single" variant="outline" spacing={2} value={shop.id} disabled={busy||!!pending} aria-labelledby="catalogTitle" className="choices" onValueChange={id=>{
    if(id)selectShop(catalogs.find(c=>c.id===id));
   }}>
    {catalogs.map(c=><ToggleGroupItem key={c.id} value={c.id} className="catalog-choice"><span className="tile" aria-hidden="true">{c.icon}</span><span><strong>{c.title}</strong><small>{c.subtitle}</small></span><i aria-hidden="true"/></ToggleGroupItem>)}
   </ToggleGroup>
  </section>
  <div className="panels">
   <section aria-labelledby="inputTitle">
    <Card className="panel h-full gap-0 py-0">
     <CardHeader className="panelHead">
      <span className="tile">01</span>
      <div><CardTitle><h2 id="inputTitle">ข้อความขอราคา</h2></CardTitle><CardDescription>พิมพ์เหมือนคุยกับร้านได้เลย</CardDescription></div>
     </CardHeader>
     <CardContent>
      <form onSubmit={submit}>
       <FieldGroup className="gap-3">
        <Field data-disabled={busy||!!pending}>
         <FieldLabel htmlFor="message">ข้อความของลูกค้า</FieldLabel>
         <Textarea id="message" ref={input} maxLength={500} value={message} onChange={e=>setMessage(e.target.value)} placeholder="เช่น ขอราคากระดาษ A4 80 แกรม 2 รีม..." disabled={busy||!!pending} className="min-h-24"/>
         <div className="hint"><span>ใช้ข้อมูลสมมติเท่านั้น</span><span>{message.length} / 500</span></div>
        </Field>
        <div className="samples"><span>ลองข้อความตัวอย่าง</span><div>
         <Button type="button" variant="outline" size="sm" disabled={busy||!!pending} onClick={()=>useSample(shop.samples[0])}>ขอราคาหลายรายการ</Button>
         <Button type="button" variant="outline" size="sm" disabled={busy||!!pending} onClick={()=>useSample(shop.samples[1])}>ขอราคารายการเดียว</Button>
         <Button type="button" variant="outline" size="sm" disabled={busy||!!pending} onClick={()=>useSample(noQuoteExample)}>ถามสต็อก</Button>
        </div></div>
        <Button className="primary w-full justify-between" disabled={busy||!!pending||!message.trim()}>{busy?'กำลังอ่าน…':'อ่านคำขอราคา'}<ArrowRight data-icon="inline-end" aria-hidden="true"/></Button>
        {quotaMessage&&<Alert role="status" className="warning" data-demo-quota><AlertDescription>{quotaMessage}<Button type="button" variant="outline" size="sm" className="mt-2" disabled={busy||!!pending} onClick={e=>submit(e,true)}>ดูผลตัวอย่าง (ไม่เรียก AI)</Button></AlertDescription></Alert>}
        {error&&<Alert variant="destructive" className="warning"><AlertDescription>{error}</AlertDescription></Alert>}
       </FieldGroup>
      </form>
     </CardContent>
    </Card>
   </section>
   <section aria-labelledby="outputTitle">
    <Card className="panel h-full gap-0 py-0">
     <CardHeader className="panelHead">
      <span className="tile">02</span>
      <div><CardTitle><h2 id="outputTitle">ผลการอ่าน</h2></CardTitle><CardDescription>ข้อมูลพร้อมตรวจ ไม่ใช่ออเดอร์จริง</CardDescription></div>
      {result&&<Badge variant="outline" className="mode ml-auto">{result.mode==='fixture'?'ตัวอ่านจำลอง':result.mode==='typhoon'?'Typhoon':'โมเดลจริง'}</Badge>}
     </CardHeader>
     <CardContent aria-live="polite" className="results">
      {quotaSample&&<Alert role="status" data-quota-sample><AlertDescription><strong>ผลตัวอย่าง · ตัวอ่านจำลอง</strong><p>{quotaSample.sampleMessage}</p><ul>{quotaSample.items.map((item,i)=><li key={i}>{item.name} · {item.quantity} {item.unit} · {money(item.lineTotal)}</li>)}</ul><p>ยอดรวม {money(quotaSample.items.reduce((sum,item)=>sum+item.lineTotal,0))}</p></AlertDescription></Alert>}
      {notice&&<Alert role="status" className="warning"><AlertDescription>{notice}</AlertDescription></Alert>}
      {pending&&<Alert role="status" className="warning draft-choice" aria-labelledby="draft-choice-title">
       <AlertDescription id="draft-choice-title"><strong>มีคำขอราคาใหม่ ร่างเดิมยังไม่เปลี่ยน</strong></AlertDescription>
       <p className="source">{toArabicDigits(pending.snapshot)}</p>
       <div className="flex flex-wrap gap-2">
        <Button size="sm" type="button" onClick={()=>chooseDraft('append')}>เพิ่มรายการในใบเดิม</Button>
        <Button size="sm" variant="outline" type="button" onClick={()=>chooseDraft('replace')}>เริ่มใบใหม่แทนใบเดิม</Button>
        <Button size="sm" variant="ghost" type="button" onClick={()=>chooseDraft('cancel')}>ยกเลิกคำขอใหม่</Button>
       </div>
      </Alert>}
      {draft?<><div className="resultBanner"><div><strong>ร่างใบเสนอราคา</strong><small>{shop.title} · {result.items.length} รายการ</small></div><Badge variant="secondary">{result.confirmed?'ยืนยันข้อมูลแล้ว':'ฉบับร่าง'}</Badge></div><ul className="items">{result.items.map((item,i)=><li key={i}><div><strong><span className="line-no">{i+1}.</span> {item.name||'ยังไม่ระบุสินค้า'}</strong><small>{item.sku||'ยังไม่จับคู่ SKU'} · {item.quantity??'ไม่ระบุจำนวน'} {item.unit||'ไม่ระบุหน่วย'}</small></div><div className="prices"><strong>{item.lineTotal!==null?money(item.lineTotal):'ยังไม่คิดราคา'}</strong>{item.unitPrice!==null&&<small>{money(item.unitPrice)} / {item.unit}</small>}</div></li>)}</ul><div className="sum"><span>รวมรายการที่คิดราคาได้</span><strong>{amounts.length?money(amounts.reduce((a,b)=>a+b,0)):'—'}</strong></div>{result.items.some(x=>x.lineTotal===null)&&<Alert variant="destructive" className="warning"><AlertDescription>บางรายการยังไม่คิดราคา เพราะข้อมูลไม่ครบหรือไม่ตรงแคตตาล็อก</AlertDescription></Alert>}</>
      :<Empty className="empty min-h-48 border border-dashed"><EmptyHeader><EmptyMedia variant="icon"><span aria-hidden="true">▤</span></EmptyMedia><EmptyTitle>{result?(result.intent==='other'?'ไม่ใช่คำขอราคา':'ยังไม่ชัดว่าเป็นคำขอราคา'):'ยังไม่มีร่างใบเสนอราคา'}</EmptyTitle><EmptyDescription>{result?'ยังไม่เปิดร่างใบเสนอราคาจากข้อความนี้':'ส่งข้อความเพื่อดูเจตนา รายการสินค้า และราคาจากแคตตาล็อก'}</EmptyDescription></EmptyHeader></Empty>}
     </CardContent>
     {draft&&<div hidden={busy||!!pending}><Clarification key={draftVersion} draft={result} onChange={applyDraftChange}/></div>}
     {draft&&!pending&&!busy&&<QuoteReview key={draftVersion} draft={result} shop={shop} onChange={applyDraftChange}/>}
     {draft&&!pending&&!busy&&<QuotePdf key={draftVersion} draft={result}/>}
     {submitted&&<CardFooter><p className="source">ข้อความต้นทาง: {toArabicDigits(submitted)}</p></CardFooter>}
    </Card>
   </section>
  </div>
  <footer><span>● ราคามาจากแคตตาล็อกตัวอย่าง ไม่ได้ให้โมเดลตั้งราคา</span><span>QUOTE DESK / PROTOTYPE</span></footer>
 </main></>;
}
