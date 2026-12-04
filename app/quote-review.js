'use client';
import {useState} from 'react';
import {reviewDraft} from '../lib/quote-draft.mjs';
import styles from './quote-review.module.css';

export default function QuoteReview({draft,shop,onChange}){
 const [feedback,setFeedback]=useState(null);
 function apply(action,success,error){
  const result=reviewDraft(draft,action);
  if(!result.ok){setFeedback({text:error,error:true});return;}
  onChange(result.draft);
  setFeedback({text:result.draft===draft?'ไม่มีข้อมูลเปลี่ยน':success,error:false});
 }
 function saveCustomer(event){
  event.preventDefault();
  const fields=new FormData(event.currentTarget);
  apply({kind:'customer',value:fields.get('customer')},'บันทึกชื่อลูกค้าแล้ว','กรอกชื่อหรือบริษัทสมมติ');
 }
 function saveLine(event,index){
  event.preventDefault();
  const fields=new FormData(event.currentTarget);
  apply({kind:'line',index,sku:fields.get('sku'),quantity:fields.get('quantity')},
   'บันทึกรายการแล้ว','เลือก SKU ในแคตตาล็อกนี้และใส่จำนวนมากกว่า 0 ไม่เกิน 100,000');
 }

 return <details className={styles.panel} data-quote-review>
  <summary>ตรวจแก้ร่างสำหรับฝ่ายขาย</summary>
  <p>ใช้ชื่อลูกค้าสมมติ ราคาต่อหน่วยและหน่วยของ SKU มาจากแคตตาล็อก</p>
  <form key={draft.customer} onSubmit={saveCustomer} className={styles.customer}>
   <label>ชื่อลูกค้าหรือบริษัท <input name="customer" defaultValue={draft.customer??''} maxLength={120} required /></label>
   <button type="submit">บันทึกชื่อ</button>
  </form>
  {draft.items.map((line,index)=><form key={JSON.stringify([index,line.product,line.sku,line.quantity,line.unit])} onSubmit={event=>saveLine(event,index)}>
   <fieldset className={styles.row}>
    <legend>รายการ {index+1} · {line.name??'ยังไม่ระบุสินค้า'}</legend>
    <label>รหัสสินค้า
     <select name="sku" defaultValue={line.sku??''}>
      {!line.sku&&<option value="">ยังไม่จับคู่ SKU</option>}
      {shop.skus.map(([sku,name,unit])=><option key={sku} value={sku}>{sku} · {name} ({unit})</option>)}
     </select>
    </label>
    <label>จำนวน <input name="quantity" inputMode="decimal" defaultValue={line.quantity??''} maxLength={12} /></label>
    <div className={styles.actions}>
     <button type="submit">บันทึกรายการ</button>
     <button type="button" onClick={()=>apply({kind:'remove',index},'นำรายการออกแล้ว','ไม่พบรายการ')}>นำรายการออก</button>
    </div>
   </fieldset>
  </form>)}
  {feedback&&<p role={feedback.error?'alert':'status'} className={feedback.error?'warning':undefined}>{feedback.text}</p>}
 </details>;
}
