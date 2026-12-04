import {catalogs} from './catalog.mjs';
import {displaySku,displayUnit as localizedUnit} from './locale.mjs';
import {englishUnits,englishNumbers} from './measurements.mjs';
import {toArabicDigits} from './digits.mjs';

const compact=s=>toArabicDigits(s).normalize('NFKC').toLowerCase().replace(/\s+/gu,'');
const clean=s=>typeof s==='string'?toArabicDigits(s).trim().slice(0,120)||null:null;
const numberWords=new Map('หนึ่ง สอง สาม สี่ ห้า หก เจ็ด แปด เก้า สิบ'.split(' ').map((w,i)=>[w,i+1]));
const units=new Map(Object.entries({ream:'รีม',reams:'รีม',roll:'ม้วน',rolls:'ม้วน',...englishUnits}));
const quantities=s=>{const n=numberWords.get(s)??englishNumbers[s.toLowerCase()]??(/^\d{1,6}(?:\.\d{1,3})?$/u.test(s)?Number(s):null);return n>0&&n<=100000?n:null;};
const phone=s=>typeof s==='string'&&/^[0-9 ()-]+$/u.test(s)&&/^000\d{7}$/u.test(s.replace(/\D/gu,''))?s.replace(/\D/gu,''):null;
const displayUnit=s=>units.get(compact(s))??s;
const stripEnding=s=>s.replace(/(?:\s*(?:ครับ|ค่ะ|นะครับ|นะคะ)[.!?]*)$/u,'').trim();
const unrelated=s=>/^(?:โอเค|ขอบคุณ|ผ่าน|ไม่ทราบ|ไม่รู้|ไม่แน่ใจ|รับทราบ|ครับ|ค่ะ|ok|thanks|yes|no)[.!?]*$/iu.test(s)||/^(?:ขอ(?:ใบเสนอ)?ราคา|อยากทราบราคา|how much|quote\b)/iu.test(s);

function priceLine(catalog, fields){
 const product=clean(fields.product);
 const quantity=typeof fields.quantity==='number'&&fields.quantity>0&&fields.quantity<=100000?fields.quantity:null;
 const unitText=clean(fields.unit), unit=unitText?displayUnit(unitText):null;
 const matches=product?(catalogs.find(x=>x.id===catalog)?.skus??[]).filter(sku=>
  [sku[0],sku[1],...sku[4]].some(alias=>compact(alias)===compact(product))):[];
 const catalogMatch=matches.length===1?matches[0]:null;
 const sku=fields.unverifiedProduct?null:catalogMatch;
 const unitPrice=sku&&unit&&compact(sku[2])===compact(unit)?sku[3]:null;
 return {product,quantity,unit,unverifiedProduct:fields.unverifiedProduct===true,sku:sku?.[0]??null,name:sku?.[1]??product,expectedUnit:sku?.[2]??null,
  unitPrice,lineTotal:unitPrice!=null&&quantity!=null?Math.round(unitPrice*quantity*100)/100:null};
}

export function beginDraft(result){
 const items=result.items?.length?result.items:[{}];
 return {intent:'quote',catalog:result.catalog,mode:result.mode,customer:clean(result.customer),phone:phone(clean(result.phone)),
  items:items.map(item=>priceLine(result.catalog,{...item,unverifiedProduct:Object.hasOwn(item,'sku')&&item.sku===null})),confirmed:false};
}

export function missingFields(draft,locale='th'){
 if(locale==='en')return englishMissingFields(draft);
 if(!draft||draft.confirmed)return [];
 const fields=[];
 for(const [index,line] of draft.items.entries()){
  const label=line.name??'รายการ '+(index+1);
  if(!line.product)fields.push({key:'line:'+index+':product',label:'สินค้า '+(index+1),question:'รายการ '+(index+1)+' คือสินค้าอะไรครับ'});
  if(line.quantity==null)fields.push({key:'line:'+index+':quantity',label:'จำนวน · '+label,question:line.unit?'ต้องการ '+label+' กี่'+line.unit+'ครับ':'ต้องการ '+label+' จำนวนเท่าไรครับ'});
  if(!line.unit||(line.expectedUnit&&compact(line.unit)!==compact(line.expectedUnit))){
   fields.push({key:'line:'+index+':unit',label:'หน่วย · '+label,question:'หน่วยของ '+label+' คืออะไรครับ'+(line.expectedUnit?' แคตตาล็อกใช้หน่วย '+line.expectedUnit:' เช่น รีม หรือ กล่อง')});
  }
 }
 if(!draft.customer)fields.push({key:'customer',label:'ชื่อหรือบริษัท',question:'ขอชื่อลูกค้าหรือบริษัทสมมติครับ'});
 if(!draft.phone)fields.push({key:'phone',label:'เบอร์ตัวอย่าง',question:'ขอเบอร์สมมติที่ขึ้นต้นด้วย 000 เช่น 000-000-0002 ครับ'});
 return fields;
}

function englishMissingFields(draft){
 return missingFields(draft).map(field=>{
  if(field.key==='customer')return {...field,label:'Name or company',question:'What sample customer or company name should we use?'};
  if(field.key==='phone')return {...field,label:'Sample phone',question:'What sample phone number should we use? Start with 000, e.g. 000-000-0002.'};
  const [,index,type]=field.key.split(':');
  const line=draft.items[Number(index)], number=Number(index)+1;
  const label=displaySku(line.sku,line.name,'en')??'item '+number;
  if(type==='product')return {...field,label:'Product '+number,question:'What product is item '+number+'?'};
  if(type==='quantity')return {...field,label:'Quantity · '+label,question:'What quantity do you need for '+label+'?'};
  return {...field,label:'Unit · '+label,question:'What is the unit for '+label+'?'+(line.expectedUnit?' The catalog uses '+localizedUnit(line.expectedUnit,'en')+'.':' For example, ream or box.')};
 });
}

export function answerDraft(draft,key,answer){
 const question=missingFields(draft).find(q=>q.key===key);
 const unchanged={ok:false,draft};
 const input=stripEnding(clean(answer)??'');
 if(!question||!input||unrelated(input))return unchanged;
 if(key==='phone'){
  const value=phone(input.replace(/^(?:เบอร์(?:โทร)?|โทร|phone)\s*[:=]?\s*/iu,''));
  return value?{ok:true,draft:{...draft,phone:value}}:unchanged;
 }
 if(key==='customer'){
  const value=input.replace(/^(?:ชื่อลูกค้า|ชื่อติดต่อ|ชื่อ|customer(?:\s+name)?|company(?:\s+name)?|name)(?=\s|[:=]|$|[ก-๙])\s*[:=]?\s*/iu,'').trim();
  return /\p{L}/u.test(value)?{ok:true,draft:{...draft,customer:value}}:unchanged;
 }
 const [,index,field]=key.split(':');
 const existing=draft.items[Number(index)];
 let value;
 if(field==='quantity')value=quantities(input.replace(/^(?:จำนวน|เอา|quantity)\s*[:=]?\s*/iu,''));
 if(field==='product'){
  const product=input.replace(/^(?:สินค้า|product)\s*[:=]?\s*/iu,'').trim();
  value=/\p{L}/u.test(product)?product:null;
 }
 if(field==='unit'){
  const unit=input.replace(/^(?:หน่วย|unit)\s*[:=]?\s*/iu,'').trim();
  value=/^\p{L}[\p{L}\p{M}]{0,17}$/u.test(unit)?displayUnit(unit):null;
  if(value&&existing.expectedUnit&&compact(value)!==compact(existing.expectedUnit))value=null;
 }
 if(value==null)return unchanged;
 const items=draft.items.map((line,i)=>i===Number(index)?priceLine(draft.catalog,{...line,[field]:value,unverifiedProduct:field==='product'?false:line.unverifiedProduct}):line);
 return {ok:true,draft:{...draft,items}};
}

export function canConfirmDraft(draft){
 return !!draft?.items?.length&&!missingFields(draft).length&&draft.items.every(line=>line.lineTotal!==null);
}

export function confirmDraft(draft){
 return !draft?.confirmed&&canConfirmDraft(draft)?{...draft,confirmed:true}:draft;
}

export function reviewDraft(draft,action){
 const unchanged={ok:false,draft};
 if(draft?.intent!=='quote')return unchanged;
 const saved=changes=>({ok:true,draft:{...draft,...changes,confirmed:false}});
 const same={ok:true,draft};

 if(action.kind==='customer'){
  const customer=clean(action.value);
  if(!customer||!/\p{L}/u.test(customer))return unchanged;
  return customer===draft.customer?same:saved({customer});
 }
 const index=action.index;
 const line=Number.isInteger(index)&&index>=0?draft.items[index]:null;
 if(!line)return unchanged;
 if(action.kind==='remove')return saved({items:draft.items.filter((_,i)=>i!==index)});
 if(action.kind!=='line'||typeof action.quantity!=='string')return unchanged;

 const entry=toArabicDigits(action.quantity).trim();
 const quantity=entry?quantities(entry):null;
 if(entry&&quantity===null)return unchanged;
 const sku=catalogs.find(c=>c.id===draft.catalog)?.skus.find(([code])=>code===action.sku);
 if(action.sku!==''&&!sku)return unchanged;

 const next=sku?priceLine(draft.catalog,{product:sku[0],unit:sku[2],quantity})
  :priceLine(draft.catalog,{...line,quantity});
 if(next.sku===line.sku&&next.quantity===line.quantity&&next.unit===line.unit)return same;
 return saved({items:draft.items.map((item,i)=>i===index?next:item)});
}

export function resolveDraftChoice(current, incoming, choice){
 if(current?.intent!=='quote'||incoming?.intent!=='quote'||current.catalog!==incoming.catalog)return current;
 if(choice==='replace')return beginDraft(incoming);
 if(choice!=='append')return current;
 const addition=beginDraft(incoming);
 const items=[];
 const positions=new Map();
 for(const line of [...current.items,...addition.items]){
  const key=line.sku&&line.unit&&line.lineTotal!==null?JSON.stringify([line.sku,compact(line.unit)]):null;
  if(!key||!positions.has(key)){
   if(key)positions.set(key,items.length);
   items.push(line);
   continue;
  }
  const index=positions.get(key);
  const previous=items[index];
  const quantity=Number((previous.quantity+line.quantity).toPrecision(15));
  if(quantity>100000){
   positions.set(key,items.length);
   items.push(line);
   continue;
  }
  items[index]=priceLine(current.catalog,{...previous,quantity});
 }
 return {...current,items,confirmed:false};
}
