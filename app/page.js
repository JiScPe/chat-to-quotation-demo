'use client';
import {useRef,useState} from 'react';
import {catalogs,noQuoteExample} from '../lib/catalog.mjs';
import {toArabicDigits} from '../lib/digits.mjs';
import {beginDraft,resolveDraftChoice} from '../lib/quote-draft.mjs';
import Clarification from './clarification.js';
const money=n=>new Intl.NumberFormat('th-TH',{style:'currency',currency:'THB',numberingSystem:'latn'}).format(n);
export default function Page(){
 const [shop,setShop]=useState(catalogs[0]),[message,setMessage]=useState(''),[submitted,setSubmitted]=useState(''),[result,setResult]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [pending,setPending]=useState(null),[notice,setNotice]=useState(''),[draftVersion,setDraftVersion]=useState(0);
 const input=useRef(null), draft=result?.intent==='quote';
 const amounts=draft?result.items.map(x=>x.lineTotal).filter(n=>n!==null):[];
 function useSample(sample){setMessage(toArabicDigits(sample));input.current?.focus();}
 function selectShop(c){if(c.id!==shop.id){setShop(c);setMessage('');setSubmitted('');setResult(null);setError('');setPending(null);setNotice('');}}
 function openDraft(data,snapshot){setResult(beginDraft(data));setSubmitted(snapshot);setDraftVersion(v=>v+1);}
 function chooseDraft(choice){
  const next=resolveDraftChoice(result,pending.data,choice);
  if(next!==result){
   setResult(next);setSubmitted(pending.snapshot);
   if(choice==='replace')setDraftVersion(v=>v+1);
  }
  setPending(null);
 }
 async function submit(e){
  e.preventDefault();if(busy||pending||!message.trim())return;
  const snapshot=message.trim();setBusy(true);setError('');setNotice('');
  try{
   const r=await fetch('/api/intake',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({message:snapshot,catalog:shop.id})});
   const data=await r.json();
   if(!r.ok)throw Error(data.error||'อ่านคำขอไม่สำเร็จ');
   if(draft){
    if(data.intent==='quote')setPending({data,snapshot});
    else setNotice('ข้อความล่าสุดไม่เริ่มร่างใหม่ ร่างเดิมยังอยู่');
   }else if(data.intent==='quote'){openDraft(data,snapshot);}
   else{setResult(data);setSubmitted(snapshot);}
  }catch{setError('อ่านคำขอไม่สำเร็จ ลองใหม่ได้โดยไม่เปลี่ยนร่างเดิม');}
  finally{setBusy(false);}
 }
 return <>
 <header><div className="shell bar"><div className="brand"><span className="mark" aria-hidden="true">▤</span><div>Quote<span>Desk</span><small>FASTWORK PORTFOLIO</small></div></div><span className="pill">● เดโม · ข้อมูลสมมติ</span></div></header>
 <main className="shell">
  <section className="intro"><div className="eyebrow">▰ &nbsp; QUOTE INTAKE / STEP 01</div><h1>จากข้อความ <span>สู่ร่างใบเสนอราคา</span></h1><p>เลือกแคตตาล็อก พิมพ์ขอราคา แล้วดูข้อมูลที่ระบบอ่านได้ก่อนส่งให้ฝ่ายขายตรวจ</p></section>
  <section aria-labelledby="catalogTitle" className="catalog"><div className="sectionTitle"><h2 id="catalogTitle">เลือกแคตตาล็อกตัวอย่าง</h2><span className="eyebrow aux">03 CATALOGS</span></div>
   <div className="choices">{catalogs.map(c=><button type="button" key={c.id} disabled={busy||!!pending} aria-pressed={shop.id===c.id} onClick={()=>selectShop(c)}><span className="tile" aria-hidden="true">{c.icon}</span><span><strong>{c.title}</strong><small>{c.subtitle}</small></span><i aria-hidden="true"/></button>)}</div>
  </section>
  <div className="panels">
   <section aria-labelledby="inputTitle" className="panel"><div className="panelHead"><span className="tile">01</span><div><h2 id="inputTitle">ข้อความขอราคา</h2><small>พิมพ์เหมือนคุยกับร้านได้เลย</small></div></div>
    <form onSubmit={submit}><label htmlFor="message">ข้อความของลูกค้า</label><textarea id="message" ref={input} maxLength={500} value={message} onChange={e=>setMessage(e.target.value)} placeholder="เช่น ขอราคากระดาษ A4 80 แกรม 2 รีม..." disabled={busy||!!pending}/><div className="hint"><span>ใช้ข้อมูลสมมติเท่านั้น</span><span>{message.length} / 500</span></div>
     <div className="samples"><span>ลองข้อความตัวอย่าง</span><div><button type="button" disabled={busy||!!pending} onClick={()=>useSample(shop.samples[0])}>ขอราคาหลายรายการ</button><button type="button" disabled={busy||!!pending} onClick={()=>useSample(shop.samples[1])}>ขอราคารายการเดียว</button><button type="button" disabled={busy||!!pending} onClick={()=>useSample(noQuoteExample)}>ถามสต็อก</button></div></div>
     <button className="primary" disabled={busy||!!pending||!message.trim()}>{busy?'กำลังอ่าน…':'อ่านคำขอราคา'}<span aria-hidden="true">→</span></button>
     {error&&<p role="alert" className="warning">{error}</p>}
    </form>
   </section>
   <section aria-labelledby="outputTitle" className="panel"><div className="panelHead"><span className="tile">02</span><div><h2 id="outputTitle">ผลการอ่าน</h2><small>ข้อมูลพร้อมตรวจ ไม่ใช่ออเดอร์จริง</small></div>{result&&<span className="mode">{result.mode==='fixture'?'ตัวอ่านจำลอง':result.mode==='typhoon'?'Typhoon':'โมเดลจริง'}</span>}</div>
    <div aria-live="polite" className="results">
    {notice&&<p className="warning">{notice}</p>}
    {pending&&<section className="warning draft-choice" aria-labelledby="draft-choice-title">
     <p id="draft-choice-title"><strong>มีคำขอราคาใหม่ ร่างเดิมยังไม่เปลี่ยน</strong></p>
     <p className="source">{toArabicDigits(pending.snapshot)}</p>
     <div>
      <button type="button" onClick={()=>chooseDraft('append')}>เพิ่มรายการในใบเดิม</button>
      <button type="button" onClick={()=>chooseDraft('replace')}>เริ่มใบใหม่แทนใบเดิม</button>
      <button type="button" onClick={()=>chooseDraft('cancel')}>ยกเลิกคำขอใหม่</button>
     </div>
    </section>}
    {draft?<><div className="resultBanner"><div><strong>ร่างใบเสนอราคา</strong><small>{shop.title} · {result.items.length} รายการ</small></div><span className="pill">{result.confirmed?'ยืนยันข้อมูลแล้ว':'ฉบับร่าง'}</span></div><ul className="items">{result.items.map((item,i)=><li key={i}><div><strong><span className="line-no">{i+1}.</span> {item.name||'ยังไม่ระบุสินค้า'}</strong><small>{item.sku||'ยังไม่จับคู่ SKU'} · {item.quantity??'ไม่ระบุจำนวน'} {item.unit||'ไม่ระบุหน่วย'}</small></div><div className="prices"><strong>{item.lineTotal!==null?money(item.lineTotal):'ยังไม่คิดราคา'}</strong>{item.unitPrice!==null&&<small>{money(item.unitPrice)} / {item.unit}</small>}</div></li>)}</ul><div className="sum"><span>รวมรายการที่คิดราคาได้</span><strong>{amounts.length?money(amounts.reduce((a,b)=>a+b,0)):'—'}</strong></div>{result.items.some(x=>x.lineTotal===null)&&<p className="warning">บางรายการยังไม่คิดราคา เพราะข้อมูลไม่ครบหรือไม่ตรงแคตตาล็อก</p>}</>
    :<div className="empty"><span aria-hidden="true">▤</span><strong>{result?(result.intent==='other'?'ไม่ใช่คำขอราคา':'ยังไม่ชัดว่าเป็นคำขอราคา'):'ยังไม่มีร่างใบเสนอราคา'}</strong><small>{result?'ยังไม่เปิดร่างใบเสนอราคาจากข้อความนี้':'ส่งข้อความเพื่อดูเจตนา รายการสินค้า และราคาจากแคตตาล็อก'}</small></div>}
    </div>
    {draft&&<div hidden={!!pending}><Clarification key={draftVersion} draft={result} onChange={setResult}/></div>}
    {submitted&&<p className="source">ข้อความต้นทาง: {toArabicDigits(submitted)}</p>}
   </section>
  </div>
  <footer><span>● ราคามาจากแคตตาล็อกตัวอย่าง ไม่ได้ให้โมเดลตั้งราคา</span><span>QUOTE DESK / PROTOTYPE</span></footer>
 </main></>;
}
