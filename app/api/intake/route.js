import { intake } from '../../../lib/intake.mjs';
export async function POST(request){
 let input;
 try{input=await request.json();}catch{return Response.json({error:'ข้อมูลไม่ถูกต้อง'},{status:400});}
 if(!input || typeof input!=='object')return Response.json({error:'ข้อมูลไม่ถูกต้อง'},{status:400});
 try{
  const result=await intake(input.message,input.catalog);
  if(result.invalid)return Response.json({error:'เลือกแคตตาล็อกและพิมพ์ข้อความไม่เกิน 500 ตัวอักษร'},{status:400});
  return Response.json(result);
 }catch{return Response.json({error:'อ่านคำขอไม่สำเร็จ ลองใหม่ได้โดยไม่เปลี่ยนร่างเดิม'},{status:502});}
}
