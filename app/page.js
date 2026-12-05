'use client';
import {useEffect,useRef,useState} from 'react';
import {toast} from 'sonner';
import {ArrowRight, FileText, Package, PenLine, Zap} from 'lucide-react';
import {Alert,AlertDescription} from '@/components/ui/alert';
import {Badge} from '@/components/ui/badge';
import {Button} from '@/components/ui/button';
import {Card,CardContent,CardDescription,CardFooter,CardHeader,CardTitle} from '@/components/ui/card';
import {Empty,EmptyDescription,EmptyHeader,EmptyMedia,EmptyTitle} from '@/components/ui/empty';
import {Field,FieldGroup,FieldLabel} from '@/components/ui/field';
import {Textarea} from '@/components/ui/textarea';
import {ToggleGroup,ToggleGroupItem} from '@/components/ui/toggle-group';
import {catalogs} from '../lib/catalog.mjs';
import {localeCopy,catalogCopy,displaySku,displayUnit,itemCount,money,stockExample} from '../lib/locale.mjs';
import {toArabicDigits} from '../lib/digits.mjs';
import {beginDraft,resolveDraftChoice} from '../lib/quote-draft.mjs';
import Clarification from './clarification.js';
import QuoteReview from './quote-review.js';
import QuotePdf from './quote-pdf.js';
const undoMs=5000;
const catalogIcons={office:PenLine,packaging:Package,electrical:Zap};

export default function Page(){
 const [locale,setLocale]=useState('th');
 const t=localeCopy(locale).page;
 const price=amount=>money(amount,locale);
 useEffect(()=>{document.documentElement.lang=locale;document.title=locale=== 'en'?'Quote Desk · Quotation demo':'Quote Desk · เดโมใบเสนอราคา';},[locale]);
 const [shop,setShop]=useState(catalogs[0]),[message,setMessage]=useState(''),[submitted,setSubmitted]=useState(''),[result,setResult]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [pending,setPending]=useState(null),[notice,setNotice]=useState(''),[draftVersion,setDraftVersion]=useState(0);
 const [undo,setUndo]=useState(null);
 const [quotaReached,setQuotaReached]=useState(false);
 const [quotaSample,setQuotaSample]=useState(null);
 const input=useRef(null), request=useRef(null), undoRef=useRef(null), draft=result?.intent==='quote';
 useEffect(()=>{
  if(!undo)return;
  const duration=Math.max(0,undo.until-Date.now());
  const id=toast(t[undo.label],{id:'quote-undo',
   description:t.undoHint,
   action:{label:t.undo,onClick:()=>undoLast(undo)},
   duration,
   testId:'quote-undo',
  });
  const timer=setTimeout(()=>{
   if(undoRef.current===undo){undoRef.current=null;setUndo(null);}
   toast.dismiss(id);
  },duration);
  return ()=>{clearTimeout(timer);toast.dismiss(id);};
 },[undo,t]);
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
  remember(next.confirmed?'draftConfirmed':'draftChanged');
  setResult(next);
 }
 function useSample(sample){
  const next=toArabicDigits(sample);
  if(next!==message){remember('sampleInserted',true);setMessage(next);}
  input.current?.focus();
 }
 function selectShop(c){if(c.id!==shop.id){remember('catalogChanged',true);setShop(c);setMessage('');setSubmitted('');setResult(null);setError('');setPending(null);setNotice('');setQuotaSample(null);}}
 function openDraft(data,snapshot){setResult(beginDraft(data));setSubmitted(snapshot);setDraftVersion(v=>v+1);}
 function chooseDraft(choice){
  remember({append:'appended',replace:'replaced',cancel:'canceled'}[choice]);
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
   if(r.status===429&&data.code==='demo_quota'){setQuotaReached(true);return;}
   if(!r.ok)throw Error('intakeError');
   if(sample){setQuotaSample({...data,catalog:shop.id});return;}
   setQuotaReached(false);setQuotaSample(null);
   remember('read');
   if(draft){
    if(data.intent==='quote')setPending({data,snapshot});
    else setNotice('draftUnchanged');
   }else if(data.intent==='quote'){openDraft(data,snapshot);}
   else{setResult(data);setSubmitted(snapshot);}
  }catch{if(request.current===controller)setError('intakeError');}
  finally{if(request.current===controller){request.current=null;setBusy(false);}}
 }
 return <>
 <header><div className="shell bar"><div className="brand"><span className="mark"><FileText aria-hidden="true"/></span><div>Quote<span>Desk</span><small>FASTWORK PORTFOLIO</small></div></div><div className="flex flex-wrap items-center justify-end gap-2"><Badge variant="secondary">{t.demo}</Badge><ToggleGroup type="single" variant="outline" size="sm" className="locale-switch" value={locale} aria-label={t.language} onValueChange={next=>{if(next)setLocale(next);}}><ToggleGroupItem value="th" lang="th">ไทย</ToggleGroupItem><ToggleGroupItem value="en" lang="en">English</ToggleGroupItem></ToggleGroup></div></div></header>
 <main className="shell">
  <section className="intro"><h1>{t.title} <span>{t.titleAccent}</span></h1><p>{t.intro}</p></section>
  <section aria-labelledby="catalogTitle" className="catalog"><div className="sectionTitle"><h2 id="catalogTitle">{t.catalogs}</h2><span className="aux">{t.catalogCount}</span></div>
   <ToggleGroup type="single" variant="outline" spacing={2} value={shop.id} disabled={busy||!!pending} aria-labelledby="catalogTitle" className="choices" onValueChange={id=>{
    if(id)selectShop(catalogs.find(c=>c.id===id));
   }}>
    {catalogs.map(c=>{const Icon=catalogIcons[c.id]??Package;return <ToggleGroupItem key={c.id} value={c.id} className="catalog-choice"><span className="tile"><Icon aria-hidden="true"/></span><span><strong>{catalogCopy(c,locale).title}</strong><small>{catalogCopy(c,locale).subtitle}</small></span><i aria-hidden="true"/></ToggleGroupItem>;})}
   </ToggleGroup>
  </section>
  <div className="panels">
   <section aria-labelledby="inputTitle">
    <Card className="panel h-full gap-0 py-0">
     <CardHeader className="panelHead">
      <span className="tile">01</span>
      <div><CardTitle><h2 id="inputTitle">{t.input}</h2></CardTitle><CardDescription>{t.inputHint}</CardDescription></div>
     </CardHeader>
     <CardContent>
      <form onSubmit={submit}>
       <FieldGroup className="gap-3">
        <Field data-disabled={busy||!!pending}>
         <FieldLabel htmlFor="message">{t.customerMessage}</FieldLabel>
         <Textarea id="message" ref={input} maxLength={500} value={message} onChange={e=>setMessage(e.target.value)} placeholder={t.placeholder} disabled={busy||!!pending} className="min-h-24"/>
         <div className="hint"><span>{t.synthetic}</span><span>{message.length} / 500</span></div>
        </Field>
        <div className="samples"><span>{t.examples}</span><div>
         <Button type="button" variant="outline" size="sm" disabled={busy||!!pending} onClick={()=>useSample(catalogCopy(shop,locale).samples[0])}>{t.multi}</Button>
         <Button type="button" variant="outline" size="sm" disabled={busy||!!pending} onClick={()=>useSample(catalogCopy(shop,locale).samples[1])}>{t.single}</Button>
         <Button type="button" variant="outline" size="sm" disabled={busy||!!pending} onClick={()=>useSample(stockExample(locale))}>{t.stock}</Button>
        </div></div>
        <Button className="primary w-full justify-between" disabled={busy||!!pending||!message.trim()}>{busy?t.reading:t.submit}<ArrowRight data-icon="inline-end" aria-hidden="true"/></Button>
        {quotaReached&&<Alert role="status" className="warning" data-demo-quota><AlertDescription><p>{t.quotaReached}</p><Button type="button" variant="outline" size="sm" className="mt-2" disabled={busy||!!pending} onClick={e=>submit(e,true)}>{t.quotaExample}</Button></AlertDescription></Alert>}
        {error&&<Alert variant="destructive" className="warning"><AlertDescription>{t[error]}</AlertDescription></Alert>}
       </FieldGroup>
      </form>
     </CardContent>
    </Card>
   </section>
   <section aria-labelledby="outputTitle">
    <Card className="panel h-full gap-0 py-0">
     <CardHeader className="panelHead">
      <span className="tile">02</span>
      <div><CardTitle><h2 id="outputTitle">{t.output}</h2></CardTitle><CardDescription>{t.outputHint}</CardDescription></div>
      {result&&<Badge variant="outline" className="mode ml-auto">{result.mode==='fixture'?t.fixture:result.mode==='typhoon'?'Typhoon':t.model}</Badge>}
     </CardHeader>
     <CardContent aria-live="polite" className="results">
      {quotaSample?.catalog===shop.id&&<Alert role="status" data-quota-sample><AlertDescription><strong>{t.quotaResult} · {t.fixture}</strong><p>{catalogCopy(shop,locale).samples[0]}</p><ul>{quotaSample.items.map((item,i)=><li key={i}>{displaySku(item.sku,item.name,locale)} · {item.quantity} {displayUnit(item.unit,locale,item.quantity)} · {price(item.lineTotal)}</li>)}</ul><p>{t.total} {price(quotaSample.items.reduce((sum,item)=>sum+item.lineTotal,0))}</p></AlertDescription></Alert>}
      {notice&&<Alert role="status" className="warning"><AlertDescription>{t[notice]}</AlertDescription></Alert>}
      {pending&&<Alert role="status" className="warning draft-choice" aria-labelledby="draft-choice-title">
       <AlertDescription id="draft-choice-title"><strong>{t.pending}</strong></AlertDescription>
       <p className="source">{toArabicDigits(pending.snapshot)}</p>
       <div className="flex flex-wrap gap-2">
        <Button size="sm" type="button" onClick={()=>chooseDraft('append')}>{t.append}</Button>
        <Button size="sm" variant="outline" type="button" onClick={()=>chooseDraft('replace')}>{t.replace}</Button>
        <Button size="sm" variant="ghost" type="button" onClick={()=>chooseDraft('cancel')}>{t.cancel}</Button>
       </div>
      </Alert>}
      {draft?<><div className="resultBanner"><div><strong>{t.draft}</strong><small>{catalogCopy(shop,locale).title} · {itemCount(result.items.length,locale)}</small></div><Badge variant="secondary">{result.confirmed?t.confirmed:t.draftStatus}</Badge></div><ul className="items">{result.items.map((item,i)=><li key={i}><div><strong><span className="line-no">{i+1}.</span> {displaySku(item.sku,item.name,locale)||t.missingProduct}</strong><small>{item.sku||t.missingSku} · {item.quantity??t.missingQuantity} {displayUnit(item.unit,locale,item.quantity)||t.missingUnit}</small></div><div className="prices"><strong>{item.lineTotal!==null?price(item.lineTotal):t.unpriced}</strong>{item.unitPrice!==null&&<small>{price(item.unitPrice)} / {displayUnit(item.unit,locale)}</small>}</div></li>)}</ul><div className="sum"><span>{t.total}</span><strong>{amounts.length?price(amounts.reduce((a,b)=>a+b,0)):'—'}</strong></div>{result.items.some(x=>x.lineTotal===null)&&<Alert variant="destructive" className="warning"><AlertDescription>{t.unpricedWarning}</AlertDescription></Alert>}</>
      :<Empty className="empty min-h-48 border border-dashed"><EmptyHeader><EmptyMedia variant="icon"><FileText aria-hidden="true"/></EmptyMedia><EmptyTitle>{result?(result.intent==='other'?t.other:t.ambiguous):t.empty}</EmptyTitle><EmptyDescription>{result?t.notOpened:t.emptyHint}</EmptyDescription></EmptyHeader></Empty>}
     </CardContent>
     {draft&&<div hidden={busy||!!pending}><Clarification key={draftVersion} draft={result} locale={locale} onChange={applyDraftChange}/></div>}
     {draft&&!pending&&!busy&&<QuoteReview key={`review-${draftVersion}`} draft={result} shop={shop} locale={locale} onChange={applyDraftChange}/>}
     {draft&&!pending&&!busy&&<QuotePdf key={`pdf-${draftVersion}`} draft={result} locale={locale}/> }
     {submitted&&<CardFooter><p className="source">{t.source}: {toArabicDigits(submitted)}</p></CardFooter>}
    </Card>
   </section>
  </div>
  <footer><span>{t.catalogPricing}</span><span>{t.prototype}</span></footer>
 </main></>;
}
