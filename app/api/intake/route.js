import { catalogs } from '../../../lib/catalog.mjs';
import { DemoQuotaExceeded } from '../../../lib/demo-quota.mjs';
import { intake } from '../../../lib/intake.mjs';

export async function POST(request){
 let input;
 try{input=await request.json();}catch{return Response.json({error:'อ่านข้อมูลไม่ได้'},{status:400});}
 if(!input || typeof input!=='object')return Response.json({error:'อ่านข้อมูลไม่ได้'},{status:400});
 try{
  const sample=input.sample==='catalog-quote'&&input.message===undefined
   ?catalogs.find(c=>c.id===input.catalog)?.samples[0]:null;
  if(input.sample!==undefined&&!sample)return Response.json({error:'ไม่พบตัวอย่างนี้'},{status:400});
  const result=sample?await intake(sample,input.catalog,'fixture'):await intake(input.message,input.catalog);
  if(result.invalid)return Response.json({error:'เลือกแคตตาล็อกและกรอกข้อความไม่เกิน 500 ตัวอักษร'},{status:400});
  return Response.json(sample?{...result,sampleMessage:sample}:result);
 }catch(error){
  if(error instanceof DemoQuotaExceeded)return Response.json({code:'demo_quota',error:'เดโมใช้โควตา AI ครบแล้ว ยังดูผลตัวอย่างได้โดยไม่ต้องล็อกอิน'},{status:429,headers:{'Retry-After':String(error.retryAfter)}});
  return Response.json({error:'อ่านคำขอไม่สำเร็จ ลองใหม่ได้โดยไม่เปลี่ยนร่างเดิม'},{status:502});
 }
}
