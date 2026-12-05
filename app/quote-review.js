'use client';
import {useState} from 'react';
import {reviewDraft} from '../lib/quote-draft.mjs';
import {localeCopy,displaySku,displayUnit} from '../lib/locale.mjs';
import styles from './quote-review.module.css';

export default function QuoteReview({draft,shop,onChange,locale}){
 const {page,review:t}=localeCopy(locale);
 const [feedback,setFeedback]=useState(null);
 function apply(action,success,error){
  const result=reviewDraft(draft,action);
  if(!result.ok){setFeedback({text:error,error:true});return;}
  onChange(result.draft);
  setFeedback({text:result.draft===draft?'unchanged':success,error:false});
 }
 function saveCustomer(event){
  event.preventDefault();
  const fields=new FormData(event.currentTarget);
  apply({kind:'customer',value:fields.get('customer')},'savedName','invalidName');
 }
 function saveLine(event,index){
  event.preventDefault();
  const fields=new FormData(event.currentTarget);
  apply({kind:'line',index,sku:fields.get('sku'),quantity:fields.get('quantity')},
   'savedLine','invalidLine');
 }

 return <details className={styles.panel} data-quote-review>
  <summary>{t.title}</summary>
  <p>{t.note}</p>
  <form key={draft.customer} onSubmit={saveCustomer} className={styles.customer}>
   <label>{t.name} <input name="customer" defaultValue={draft.customer??''} maxLength={120} required /></label>
   <button type="submit">{t.saveName}</button>
  </form>
  {draft.items.map((line,index)=><form key={JSON.stringify([index,line.product,line.sku,line.quantity,line.unit])} onSubmit={event=>saveLine(event,index)}>
   <fieldset className={styles.row}>
    <legend>{t.line} {index+1} · {displaySku(line.sku,line.name,locale)??page.missingProduct}</legend>
    <label>{t.sku}
     <select name="sku" defaultValue={line.sku??''}>
      {!line.sku&&<option value="">{page.missingSku}</option>}
      {shop.skus.map(([sku,name,unit])=><option key={sku} value={sku}>{sku} · {displaySku(sku,name,locale)} ({displayUnit(unit,locale)})</option>)}
     </select>
    </label>
    <label>{t.quantity} <input name="quantity" inputMode="decimal" defaultValue={line.quantity??''} maxLength={12} /></label>
    <div className={styles.actions}>
     <button type="submit">{t.saveLine}</button>
     <button type="button" onClick={()=>apply({kind:'remove',index},'removed','missing')}>{t.remove}</button>
    </div>
   </fieldset>
  </form>)}
  {feedback&&<p role={feedback.error?'alert':'status'} className={feedback.error?'warning':undefined}>{t[feedback.text]}</p>}
 </details>;
}
