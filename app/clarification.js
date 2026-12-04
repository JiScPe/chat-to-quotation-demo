'use client';
import {useState} from 'react';
import {answerDraft,confirmDraft,missingFields} from '../lib/quote-draft.mjs';
import {toArabicDigits} from '../lib/digits.mjs';

export default function Clarification({draft,onChange}){
 const [selected,setSelected]=useState(''),[reply,setReply]=useState(''),[turns,setTurns]=useState([]),[error,setError]=useState('');
 const fields=missingFields(draft);
 const current=fields.find(q=>q.key===selected)??fields[0];

 function send(e){
  e.preventDefault();
  if(!current||!reply.trim())return;
  const result=answerDraft(draft,current.key,reply);
  if(!result.ok){setError('คำตอบยังใช้กับช่องนี้ไม่ได้ ลองตอบคำถามเดิมหรือเลือกช่องที่ต้องการเติม');return;}
  setTurns(old=>[...old,{question:current.question,answer:toArabicDigits(reply.trim())}]);
  setSelected('');setReply('');setError('');
  onChange(result.draft);
 }

 return <section className="clarification" aria-labelledby="clarification-title">
  <h3 id="clarification-title">เติมข้อมูลในร่างเดิม</h3>
  <dl className="draft-contact"><div><dt>ลูกค้า</dt><dd>{draft.customer??'ยังไม่ระบุ'}</dd></div><div><dt>เบอร์ตัวอย่าง</dt><dd>{draft.phone??'ยังไม่ระบุ'}</dd></div></dl>
  {turns.length>0&&<ol className="clarification-turns" aria-label="คำตอบในร่างนี้">{turns.map((turn,index)=><li key={index}><span>{turn.question}</span><strong>{turn.answer}</strong></li>)}</ol>}
  {current&&<>
   <p id="clarification-question" role="status">{current.question}</p>
   {fields.length>1&&<div className="field-choices" aria-label="เลือกข้อมูลที่ยังขาด">{fields.map(q=><button type="button" key={q.key} aria-pressed={q.key===current.key} onClick={()=>{setSelected(q.key);setReply('');setError('');}}>{q.label}</button>)}</div>}
   <form className="followup-form" onSubmit={send}>
    <label htmlFor="clarification-answer">คำตอบสั้น ๆ</label>
    <input id="clarification-answer" autoComplete="off" maxLength={120} aria-describedby="clarification-question" value={reply} onChange={e=>setReply(e.target.value)} />
    <button type="submit" disabled={!reply.trim()}>ส่งคำตอบ</button>
   </form>
  </>}
  {error&&<p role="alert" className="warning">{error}</p>}
  {draft.confirmed?<p role="status" className="confirmation-result">ยืนยันข้อมูลร่างแล้ว ยังไม่ได้ออกใบเสนอราคา</p>:<>
   {!current&&<p role="status">ข้อมูลครบแล้ว ตรวจร่างก่อนยืนยันได้ครับ</p>}
   <button className="confirm-draft" type="button" disabled={!!current} onClick={()=>onChange(confirmDraft(draft))}>ยืนยันข้อมูลร่าง</button>
  </>}
 </section>;
}
