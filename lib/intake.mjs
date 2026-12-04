import {catalogs} from './catalog.mjs';
const key = v => v.toLowerCase().normalize('NFKC').replace(/\s+/gu,'');
const unitMap={ream:'รีม',reams:'รีม',roll:'ม้วน',rolls:'ม้วน',sheet:'แผ่น',sheets:'แผ่น'};
const clean = s => typeof s==='string' ? s.trim().slice(0,180) || null : null;
const digits = s => s.replace(/[๐-๙]/g,c=>String(c.charCodeAt(0)-3664));
const thaiNumbers = Object.fromEntries('หนึ่ง สอง สาม สี่ ห้า หก เจ็ด แปด เก้า สิบ'.split(' ').map((v,i)=>[v,i+1]));
const unitPattern = 'รีม|ด้าม|เล่ม|แผ่น|ใบ|ม้วน|เมตร|อัน|ชิ้น|กล่อง|reams?|rolls?|sheets?';
const qtyPattern = '(\\d+(?:\\.\\d+)?|หนึ่ง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ)';
function fixture(text,catalog){
 const t=digits(text);
 if (/ไม่(?:ต้อง|ขอ).{0,10}(?:ราคา|ใบเสนอราคา)|ตามใบเสนอราคา|ไม่เอาแล้ว/u.test(t)) return {intent:'other',items:[]};
 if (!/ขอ.{0,8}ราคา|ตีราคา|เสนอราคา|เท่าไหร่|กี่บาท|\bquote\b/iu.test(t))
  return {intent:/มีของไหม|พร้อมส่ง|สั่ง|\bin stock\b/iu.test(t)?'other':'ambiguous',items:[]};
 const parts=t.replace(/^(?:ขอ(?:ใบเสนอ)?ราคา|ช่วยตีราคา)\s*/u,'').split(/\s+และ\s*|\s*กับ\s*|[,;\n]/u).map(s=>s.trim()).filter(Boolean).slice(0,15);
 const items=parts.map(part=>{
  const aliases=catalog.skus.flatMap(s=>s[4]).sort((a,b)=>b.length-a.length);
  const product=aliases.find(x=>key(part).startsWith(key(x)));
  const re=new RegExp('(?:^|\\s)'+qtyPattern+'\\s*('+unitPattern+')\\s*(?:ครับ|ค่ะ|หน่อย)?$','iu');
  const both=part.match(re);
  let rest=both?part.slice(0,both.index).trim():part;
  let quantity=both?(thaiNumbers[both[1]]??Number(both[1])):null;
  let unit=both?(unitMap[both[2].toLowerCase()]??both[2]):null;
  if (!both && product) {
   const only=part.slice(product.length).trim().match(new RegExp('^'+qtyPattern+'$','u'));
   if(only){quantity=thaiNumbers[only[1]]??Number(only[1]);rest=product;}
  }
  return {product:clean(rest),quantity,unit};
 });
 return {intent:'quote',items:items.length?items:[{product:null,quantity:null,unit:null}]};
}
const itemFields={product:{type:['string','null']},quantity:{type:['number','null']},unit:{type:['string','null']}};
const schema={type:'object',required:['intent','items'],additionalProperties:false,properties:{intent:{enum:['quote','other','ambiguous']},items:{type:'array',items:{type:'object',required:Object.keys(itemFields),additionalProperties:false,properties:itemFields}}}};
function parseOutput(out){
 const parsed=JSON.parse(out);
 if (!parsed || !schema.properties.intent.enum.includes(parsed.intent)||!Array.isArray(parsed.items)||parsed.items.length>15||
    parsed.items.some(i=>!i||Object.keys(itemFields).some(k=>!Object.hasOwn(i,k))||
     (i.product!==null&&typeof i.product!=='string')||(i.unit!==null&&typeof i.unit!=='string')||
     (i.quantity!==null&&(typeof i.quantity!=='number'||!Number.isFinite(i.quantity)||i.quantity<=0||i.quantity>100000)))) throw Error('Unexpected model response');
 if(parsed.intent==='quote' && !parsed.items.length) return {intent:'quote',items:[{product:null,quantity:null,unit:null}]};
 return parsed;
}
async function fromModel(text,mode){
 const messages=[{role:'system',content:'Classify this latest Thai or English message for a quote demo. A request for price or quotation is quote. Stock-only, purchasing-only, and following up an existing quote are other. Unclear is ambiguous. Extract only products explicitly requested, with specification in product name, numeric quantity and unit. Leave missing fields null; never guess a unit, SKU, product or price. Do not extract personal details. Return only one JSON object conforming to '+JSON.stringify(schema)},{role:'user',content:text}];
 const payload={stream:false,messages};
 let url, headers={'content-type':'application/json'};
 if(mode==='ollama'){
  url=process.env.OLLAMA_URL||'http://localhost:11434/api/chat';
  Object.assign(payload,{model:process.env.OLLAMA_MODEL||'iapp/chinda-qwen3-4b',think:false,format:schema,options:{temperature:0,num_predict:384}});
 }else if(mode==='typhoon'){
  if(!process.env.TYPHOON_API_KEY) throw Error('Missing provider key');
  url='https://api.opentyphoon.ai/v1/chat/completions';
  headers.authorization='Bearer '+process.env.TYPHOON_API_KEY;
  Object.assign(payload,{model:process.env.TYPHOON_MODEL||'typhoon-v2.5-30b-a3b-instruct',temperature:0,max_tokens:384});
 }else throw Error('Invalid extractor mode');
 const response=await fetch(url,{method:'POST',headers,body:JSON.stringify(payload),signal:AbortSignal.timeout(25000),redirect:'error',cache:'no-store'});
 if(!response.ok) throw Error('Provider unavailable');
 const data=await response.json();
 return parseOutput(mode==='ollama'?data.message?.content:data.choices?.[0]?.message?.content);
}
export async function intake(text,catalogId,mode=process.env.QUOTE_EXTRACTOR||'fixture'){
 const catalog=catalogs.find(c=>c.id===catalogId);
 if(!catalog||typeof text!=='string'||!text.trim()||text.length>500)return {invalid:true};
 const result=mode==='fixture'?fixture(text.trim(),catalog):await fromModel(text.trim(),mode);
 return {intent:result.intent,mode,catalog:catalog.id,items:result.intent!=='quote'?[]:result.items.map(item=>{
  const product=clean(item.product),unit=clean(item.unit);
  const quantity=Number.isFinite(item.quantity)&&item.quantity>0&&item.quantity<=100000?item.quantity:null;
  const candidates=product?catalog.skus.filter(s=>[s[0],s[1],...s[4]].some(a=>key(a)===key(product))):[];
  const sku=candidates.length===1?candidates[0]:null;
  const compatible=!!(sku&&unit&&key(unit)===key(sku[2]));
  return {product,quantity,unit,sku:sku?.[0]??null,name:sku?.[1]??product,unitPrice:compatible?sku[3]:null,lineTotal:compatible&&quantity!==null?Math.round(quantity*sku[3]*100)/100:null};
 })};
}
