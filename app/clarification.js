'use client';
import {useState} from 'react';
import {Alert,AlertDescription} from '@/components/ui/alert';
import {Button} from '@/components/ui/button';
import {Field,FieldGroup,FieldLabel} from '@/components/ui/field';
import {Input} from '@/components/ui/input';
import {ToggleGroup,ToggleGroupItem} from '@/components/ui/toggle-group';
import {answerDraft,canConfirmDraft,confirmDraft,missingFields} from '../lib/quote-draft.mjs';
import {localeCopy} from '../lib/locale.mjs';
import {toArabicDigits} from '../lib/digits.mjs';

export default function Clarification({draft,onChange,locale}){
 const t=localeCopy(locale).clarify;
 const [selected,setSelected]=useState(''),[reply,setReply]=useState(null),[error,setError]=useState('');
 const fields=missingFields(draft,locale), turns=draft.turns??[];
 const ready=canConfirmDraft(draft);
 const current=fields.find(q=>q.key===selected)??fields[0];
 const line=current?.key.startsWith('line:')?draft.items[Number(current.key.split(':')[1])]:null;
 const answer=reply&&reply.key===current?.key&&reply.line===line?reply.value:'';

 function send(e){
  e.preventDefault();
  if(!current||!answer.trim())return;
  const result=answerDraft(draft,current.key,answer);
  if(!result.ok){setError(true);return;}

  setSelected('');setReply(null);setError('');
  onChange({...result.draft,turns:[...turns,{questions:{th:missingFields(draft).find(q=>q.key===current.key).question,en:missingFields(draft,'en').find(q=>q.key===current.key).question},answer:toArabicDigits(answer.trim())}]});
 }

 return <section className="clarification" aria-labelledby="clarification-title">
  <h3 id="clarification-title">{t.title}</h3>
  <dl className="draft-contact"><div><dt>{t.customer}</dt><dd>{draft.customer??t.unset}</dd></div><div><dt>{t.phone}</dt><dd>{draft.phone??t.unset}</dd></div></dl>
  {turns.length>0&&<ol className="clarification-turns" aria-label={t.answers}>{turns.map((turn,index)=><li key={index}><span>{turn.questions?.[locale]??turn.question}</span><strong>{turn.answer}</strong></li>)}</ol>}
  {current&&<>
   <p id="clarification-question" role="status">{current.question}</p>
   {fields.length>1&&<ToggleGroup type="single" variant="outline" size="sm" spacing={2} value={current.key} className="field-choices" aria-label={t.selection} onValueChange={key=>{
    if(key){setSelected(key);setReply(null);setError('');}
   }}>{fields.map(q=><ToggleGroupItem key={q.key} value={q.key}>{q.label}</ToggleGroupItem>)}</ToggleGroup>}
   <form className="followup-form" onSubmit={send}>
    <FieldGroup className="gap-2">
     <Field data-invalid={!!error} className="gap-1">
      <FieldLabel htmlFor="clarification-answer">{t.shortReply}</FieldLabel>
      <div className="flex items-start gap-2">
       <Input id="clarification-answer" autoComplete="off" maxLength={120} aria-describedby="clarification-question" aria-invalid={!!error} value={answer} onChange={e=>setReply({key:current.key,line,value:e.target.value})}/>
       <Button type="submit" variant="outline" disabled={!answer.trim()}>{t.send}</Button>
      </div>
     </Field>
    </FieldGroup>
   </form>
  </>}
  {error&&<Alert variant="destructive" className="warning"><AlertDescription>{t.invalid}</AlertDescription></Alert>}
  {draft.confirmed?<p role="status" className="confirmation-result">{t.confirmed}</p>:<>
   {!current&&<p role="status">{ready?t.ready:draft.items.length
    ?t.unpriced
    :t.noItems}</p>}
   <Button className="confirm-draft mt-3" type="button" disabled={!ready} onClick={()=>onChange(confirmDraft(draft))}>{t.confirm}</Button>
  </>}
 </section>;
}
