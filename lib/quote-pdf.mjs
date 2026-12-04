import {catalogs} from './catalog.mjs';
import {toArabicDigits} from './digits.mjs';

export const pdfCopy={
 th:{download:'ดาวน์โหลด PDF ตัวอย่าง',working:'กำลังสร้าง PDF…',blocked:'ยืนยันร่างที่มีข้อมูลและ SKU ครบก่อนดาวน์โหลด',failure:'สร้าง PDF ไม่สำเร็จ ลองดาวน์โหลดใหม่ได้',
  title:'ใบเสนอราคา',sample:'ตัวอย่างสำหรับสาธิตเท่านั้น',shop:'ร้าน',customer:'ลูกค้า',phone:'เบอร์โทร',date:'วันที่',columns:['รายการ','จำนวน','ราคาต่อหน่วย','รวม'],total:'ยอดรวม (บาท)'},
 en:{download:'Download sample PDF',working:'Creating PDF…',blocked:'Confirm the draft with complete details and matched SKUs to download.',failure:'The PDF could not be created. Try downloading again.',
  title:'Quotation',sample:'Sample for demonstration only',shop:'Shop',customer:'Customer',phone:'Phone',date:'Date',columns:['Item','Quantity','Unit price','Amount'],total:'Total (THB)'}
};

const currency=n=>n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const round=n=>Math.round(n*100)/100;

export function prepareQuotePdf(draft,locale='th',now=new Date()){
 if(draft?.intent!=='quote'||draft.confirmed!==true||!Array.isArray(draft.items)||!draft.items.length||
  typeof draft.customer!=='string'||!draft.customer.trim()||typeof draft.phone!=='string'||!/^000\d{7}$/.test(draft.phone))return null;

 const catalog=catalogs.find(c=>c.id===draft.catalog);
 if(!catalog)return null;
 const items=[];
 for(const line of draft.items){
  if(!line||!line.product||!Number.isFinite(line.quantity)||line.quantity<=0||line.quantity>100000||!line.unit||line.unverifiedProduct)return null;
  const sku=catalog.skus.find(([sku])=>sku===line.sku);
  if(!sku||sku[2]!==line.expectedUnit||line.unitPrice!==sku[3]||line.lineTotal!==round(line.quantity*sku[3]))return null;
  items.push({sku:sku[0],name:sku[1],unit:sku[2],quantity:line.quantity,unitPrice:sku[3],amount:round(line.quantity*sku[3])});
 }
 const lang=locale==='en'?'en':'th';
 const date=new Intl.DateTimeFormat(lang==='en'?'en-GB':'th-TH-u-ca-gregory-nu-latn',{
  timeZone:'Asia/Bangkok',year:'numeric',month:'short',day:'numeric'
 }).format(now);

 return {copy:pdfCopy[lang],shop:lang==='en'?catalog.subtitle:catalog.title,
  customer:toArabicDigits(draft.customer.trim()),phone:draft.phone.replace(/^(\d{3})(\d{3})(\d{4})$/,'$1-$2-$3'),
  date,items,total:items.reduce((sum,line)=>sum+Math.round(line.amount*100),0)/100};
}

export function drawQuotePdf(doc,quote,font){
 const ink='#142c38', muted='#526572', rule='#d7e3e7', brand='#066a5d';
 const x=48, right=doc.page.width-x, w=right-x;
 const cols=[x+10, right-207, right-135, right-63], widths=[w-218,62,62,53];
 doc.font(font);
 const splitSaraAm=value=>value.replaceAll('\u0e33','\u0e4d\u0e32');
 const text=(value,left,top,width,options={})=>doc.text(splitSaraAm(value),left,top,{width,...options});

 function header(){
  doc.fillColor(brand).fontSize(27);
  text(quote.copy.title,x,48,w);
  doc.fillColor(muted).fontSize(11);
  text(quote.copy.sample,x,86,w);
  doc.moveTo(x,109).lineTo(right,109).strokeColor(rule).stroke();
  return 124;
 }
 function tableHeader(y){
  doc.roundedRect(x,y,w,27,5).fill('#e8f6f1');
  doc.fillColor(ink).fontSize(10);
  quote.copy.columns.forEach((column,index)=>text(column,cols[index],y+7,widths[index],{align:index?'right':'left'}));
  return y+33;
 }

 let y=header();
 doc.fillColor(ink).fontSize(11);
 for(const [label,value] of [[quote.copy.shop,quote.shop],[quote.copy.customer,quote.customer],[quote.copy.phone,quote.phone],[quote.copy.date,quote.date]]){
  text(label+': '+value,x,y,w);
  y=doc.y+4;
 }
 y=tableHeader(y+12);
 for(const line of quote.items){
  const values=[line.name+' · '+line.sku,line.quantity.toLocaleString('en-US',{maximumFractionDigits:8})+' '+line.unit,currency(line.unitPrice),currency(line.amount)];
  doc.fontSize(10);
  const height=Math.max(...values.map((value,i)=>doc.heightOfString(splitSaraAm(value),{width:widths[i]})))+14;
  if(y+height>doc.page.height-64){
   doc.addPage();
   y=tableHeader(header());
  }
  doc.fillColor(ink).fontSize(10);
  values.forEach((value,i)=>text(value,cols[i],y+4,widths[i],{align:i?'right':'left'}));
  y+=height;
  doc.moveTo(x,y-2).lineTo(right,y-2).strokeColor(rule).stroke();
 }
 if(y+50>doc.page.height-48){doc.addPage();y=header();}
 doc.roundedRect(x,y+10,w,32,5).fill('#163446');
 doc.fillColor('#fff').fontSize(12);
 text(quote.copy.total,x+10,y+18,w-20);
 text(currency(quote.total),right-146,y+18,136,{align:'right'});
}
