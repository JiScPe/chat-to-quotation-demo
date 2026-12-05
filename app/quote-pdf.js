'use client';
import {useState} from 'react';
import {Download} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {drawQuotePdf,pdfCopy,prepareQuotePdf} from '../lib/quote-pdf.mjs';

export default function QuotePdf({draft,locale='th'}){
 const [working,setWorking]=useState(false),[failed,setFailed]=useState(false);
 const copy=pdfCopy[locale]??pdfCopy.th;
 const ready=prepareQuotePdf(draft,locale)!==null;

 async function download(){
  const quote=prepareQuotePdf(draft,locale);
  if(!quote||working)return;
  setWorking(true);setFailed(false);
  let url;
  try{
   const [module,fontResponse]=await Promise.all([
    import('pdfkit/js/pdfkit.standalone.js'),
    fetch('/fonts/NotoSansThai.ttf'),
   ]);
   if(!fontResponse.ok)throw new Error('Could not load font');
   const font=await fontResponse.arrayBuffer();
   const PdfDocument=module.default;
   const doc=new PdfDocument({size:'A4',margin:48,info:{Title:quote.copy.title,Subject:quote.copy.sample}});
   const file=await new Promise((resolve,reject)=>{
    const chunks=[];
    doc.on('data',chunk=>chunks.push(new Uint8Array(chunk)));
    doc.on('error',reject);
    doc.on('end',()=>resolve(new Blob(chunks,{type:'application/pdf'})));
    drawQuotePdf(doc,quote,font);
    doc.end();
   });
   url=URL.createObjectURL(file);
   const anchor=document.createElement('a');
   anchor.href=url;anchor.download='quotation-sample.pdf';
   document.body.append(anchor);anchor.click();anchor.remove();
  }catch{
   setFailed(true);
  }finally{
   if(url)setTimeout(()=>URL.revokeObjectURL(url),1000);
   setWorking(false);
  }
 }

 return <div className="quote-pdf-actions flex flex-col items-start gap-2">
  <Button type="button" onClick={download} disabled={working||!ready} aria-describedby={!ready?'quote-pdf-blocked':undefined} data-testid="quote-pdf-download">
   <Download data-icon="inline-start" aria-hidden="true"/>
   {working?copy.working:copy.download}
  </Button>
  {!ready&&<small id="quote-pdf-blocked">{copy.blocked}</small>}
  {failed&&<p role="alert" className="text-sm text-destructive">{copy.failure}</p>}
 </div>;
}
