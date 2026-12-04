'use client';
import {useState} from 'react';
import {Alert,AlertDescription} from '@/components/ui/alert';
import {Button} from '@/components/ui/button';
import {Field,FieldGroup,FieldLabel} from '@/components/ui/field';
import {Input} from '@/components/ui/input';
import {ToggleGroup,ToggleGroupItem} from '@/components/ui/toggle-group';
import {answerDraft,canConfirmDraft,confirmDraft,missingFields} from '../lib/quote-draft.mjs';
import {toArabicDigits} from '../lib/digits.mjs';

export default function Clarification({draft,onChange}){
 const [selected,setSelected]=useState(''),[reply,setReply]=useState(null),[error,setError]=useState('');
 const fields=missingFields(draft), turns=draft.turns??[];
 const ready=canConfirmDraft(draft);
 const current=fields.find(q=>q.key===selected)??fields[0];
 const line=current?.key.startsWith('line:')?draft.items[Number(current.key.split(':')[1])]:null;
 const answer=reply&&reply.key===current?.key&&reply.line===line?reply.value:'';

 function send(e){
  e.preventDefault();
  if(!current||!answer.trim())return;
  const result=answerDraft(draft,current.key,answer);
  if(!result.ok){setError('คำตอบยังใช้กับช่องนี้ไม่ได้ ลองตอบคำถามเดิมหรือเลือกช่องที่ต้องการเติม');return;}

  setSelected('');setReply(null);setError('');
  onChange({...result.draft,turns:[...turns,{question:current.question,answer:toArabicDigits(answer.trim())}]});
 }

 return <section className="clarification" aria-labelledby="clarification-title">
  <h3 id="clarification-title">เติมข้อมูลในร่างเดิม</h3>
  <dl className="draft-contact"><div><dt>ลูกค้า</dt><dd>{draft.customer??'ยังไม่ระบุ'}</dd></div><div><dt>เบอร์ตัวอย่าง</dt><dd>{draft.phone??'ยังไม่ระบุ'}</dd></div></dl>
  {turns.length>0&&<ol className="clarification-turns" aria-label="คำตอบในร่างนี้">{turns.map((turn,index)=><li key={index}><span>{turn.question}</span><strong>{turn.answer}</strong></li>)}</ol>}
  {current&&<>
   <p id="clarification-question" role="status">{current.question}</p>
   {fields.length>1&&<ToggleGroup type="single" variant="outline" size="sm" spacing={2} value={current.key} className="field-choices" aria-label="เลือกข้อมูลที่ยังขาด" onValueChange={key=>{
    if(key){setSelected(key);setReply(null);setError('');}
   }}>{fields.map(q=><ToggleGroupItem key={q.key} value={q.key}>{q.label}</ToggleGroupItem>)}</ToggleGroup>}
   <form className="followup-form" onSubmit={send}>
    <FieldGroup className="gap-2">
     <Field data-invalid={!!error} className="gap-1">
      <FieldLabel htmlFor="clarification-answer">คำตอบสั้น ๆ</FieldLabel>
      <div className="flex items-start gap-2">
       <Input id="clarification-answer" autoComplete="off" maxLength={120} aria-describedby="clarification-question" aria-invalid={!!error} value={answer} onChange={e=>setReply({key:current.key,line,value:e.target.value})}/>
       <Button type="submit" variant="outline" disabled={!answer.trim()}>ส่งคำตอบ</Button>
      </div>
     </Field>
    </FieldGroup>
   </form>
  </>}
  {error&&<Alert variant="destructive" className="warning"><AlertDescription>{error}</AlertDescription></Alert>}
  {draft.confirmed?<p role="status" className="confirmation-result">ยืนยันข้อมูลร่างแล้ว ยังไม่ได้ออกใบเสนอราคา</p>:<>
   {!current&&<p role="status">{ready?'ข้อมูลครบแล้ว ตรวจร่างก่อนยืนยันได้ครับ':draft.items.length
    ?'เลือก SKU หรือเอารายการที่ยังไม่คิดราคาออกก่อนยืนยันครับ'
    :'ต้องมีสินค้าอย่างน้อย 1 รายการก่อนยืนยันครับ'}</p>}
   <Button className="confirm-draft mt-3" type="button" disabled={!ready} onClick={()=>onChange(confirmDraft(draft))}>ยืนยันข้อมูลร่าง</Button>
  </>}
 </section>;
}
